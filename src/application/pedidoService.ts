import {
  CanalPedido,
  FormaPagamento,
  Prisma,
  RoleUsuario,
  StatusPagamento,
  StatusPedido,
  TipoMovimentacaoFidelidade,
} from "@prisma/client";
import { arredondar } from "../domain/dinheiro";
import { AppError } from "../domain/errors/AppError";
import {
  calcularDescontoFidelidade,
  calcularPontosGanhos,
} from "../domain/fidelidadeRules";
import {
  statusComEstoqueBaixado,
  validarPerfilParaStatus,
  validarTransicaoDeStatus,
} from "../domain/pedidoRules";
import type { UsuarioToken } from "../domain/usuarioToken";
import { prisma } from "../infrastructure/database/prisma";
import { processarPagamentoMock } from "../infrastructure/payments/mockPaymentService";
import * as estoqueRepository from "../infrastructure/repositories/estoqueRepository";
import * as pedidoRepository from "../infrastructure/repositories/pedidoRepository";
import type { PedidoComRelacoes } from "../infrastructure/repositories/pedidoRepository";
import * as usuarioRepository from "../infrastructure/repositories/usuarioRepository";
import { registrarAuditoria } from "./auditoriaService";
import { resolverClienteId } from "./clienteHelper";

export interface ItemPedidoEntrada {
  produtoId: number;
  quantidade: number;
}

export interface CriarPedidoEntrada {
  clienteId: number | undefined;
  unidadeId: number;
  canalPedido: CanalPedido;
  formaPagamento: FormaPagamento;
  itens: ItemPedidoEntrada[];
  pontosFidelidade: number;
  simularPagamento: "APROVADO" | "RECUSADO";
  observacao: string | undefined;
}

export interface FiltrosPedido {
  canalPedido: CanalPedido | undefined;
  status: StatusPedido | undefined;
  page: number;
  limit: number;
}

function pedidoParaResposta(pedido: PedidoComRelacoes) {
  return {
    id: pedido.id,
    clienteId: pedido.clienteId,
    unidadeId: pedido.unidadeId,
    canalPedido: pedido.canalPedido,
    status: pedido.status,
    formaPagamento: pedido.formaPagamento,
    subtotal: Number(pedido.subtotal),
    descontoPromocao: Number(pedido.descontoPromocao),
    descontoFidelidade: Number(pedido.descontoFidelidade),
    total: Number(pedido.total),
    pontosUtilizados: pedido.pontosUtilizados,
    observacao: pedido.observacao,
    criadoEm: pedido.criadoEm,
    atualizadoEm: pedido.atualizadoEm,
    cliente: pedido.cliente,
    unidade: pedido.unidade,
    itens: pedido.itens.map((item) => ({
      id: item.id,
      produtoId: item.produtoId,
      nomeProduto: item.produto.nome,
      quantidade: item.quantidade,
      precoUnitario: Number(item.precoUnitario),
      percentualDesconto: item.percentualDesconto,
      subtotal: Number(item.subtotal),
    })),
    pagamento: pedido.pagamento
      ? {
          id: pedido.pagamento.id,
          status: pedido.pagamento.status,
          valor: Number(pedido.pagamento.valor),
          mensagem: pedido.pagamento.mensagem,
          transacaoId: pedido.pagamento.transacaoId,
          criadoEm: pedido.pagamento.criadoEm,
          atualizadoEm: pedido.pagamento.atualizadoEm,
        }
      : null,
  };
}

// Debita os pontos do resgate só se o saldo ainda cobrir o valor. A checagem
// fica no próprio UPDATE para que dois pedidos ao mesmo tempo não gastem os
// mesmos pontos.
async function debitarPontosResgatados(
  tx: Prisma.TransactionClient,
  clienteId: number,
  pedidoId: number,
  pontos: number
) {
  const resultado = await tx.usuario.updateMany({
    where: { id: clienteId, pontosFidelidade: { gte: pontos } },
    data: { pontosFidelidade: { decrement: pontos } },
  });

  if (resultado.count !== 1) {
    throw new AppError(
      409,
      "PONTOS_INSUFICIENTES",
      "O cliente não possui mais pontos suficientes para este resgate."
    );
  }

  await tx.movimentacaoFidelidade.create({
    data: {
      clienteId,
      pedidoId,
      tipo: TipoMovimentacaoFidelidade.DEBITO,
      pontos,
      descricao: `Resgate de pontos no pedido #${pedidoId}`,
    },
  });
}

async function buscarPromocaoAtiva(unidadeId: number, produtoId: number) {
  const agora = new Date();

  return prisma.promocao.findFirst({
    where: {
      ativo: true,
      inicio: { lte: agora },
      OR: [{ fim: null }, { fim: { gte: agora } }],
      AND: [
        { OR: [{ unidadeId: null }, { unidadeId }] },
        { OR: [{ produtoId: null }, { produtoId }] },
      ],
    },
    orderBy: { percentual: "desc" },
  });
}

async function prepararItens(
  itensEntrada: ItemPedidoEntrada[],
  unidadeId: number
) {
  const itens: Array<{
    produtoId: number;
    quantidade: number;
    precoUnitario: number;
    percentualDesconto: number;
    subtotal: number;
  }> = [];

  let subtotal = 0;
  let descontoPromocao = 0;

  for (let indice = 0; indice < itensEntrada.length; indice++) {
    const item = itensEntrada[indice];

    if (!item) {
      continue;
    }

    const produto = await prisma.produto.findUnique({
      where: { id: item.produtoId },
    });

    if (!produto || !produto.ativo) {
      throw new AppError(
        404,
        "PRODUTO_NAO_ENCONTRADO",
        `Produto ${item.produtoId} não encontrado.`,
        [
          {
            field: `itens[${indice}].produtoId`,
            issue: "Produto inexistente ou inativo.",
          },
        ]
      );
    }

    const estoque = await estoqueRepository.buscarEstoque(
      unidadeId,
      item.produtoId
    );

    const quantidadeDisponivel = estoque?.quantidade ?? 0;

    if (quantidadeDisponivel < item.quantidade) {
      throw new AppError(
        409,
        "ESTOQUE_INSUFICIENTE",
        "Não há quantidade suficiente para um ou mais itens.",
        [
          {
            field: `itens[${indice}].quantidade`,
            issue: `Disponível: ${quantidadeDisponivel}`,
          },
        ]
      );
    }

    const promocao = await buscarPromocaoAtiva(unidadeId, item.produtoId);
    const percentualDesconto = promocao?.percentual ?? 0;
    const precoUnitario = Number(produto.preco);
    const valorBruto = arredondar(precoUnitario * item.quantidade);
    const valorComDesconto = arredondar(
      valorBruto * (1 - percentualDesconto / 100)
    );
    const descontoDoItem = arredondar(valorBruto - valorComDesconto);

    subtotal = arredondar(subtotal + valorBruto);
    descontoPromocao = arredondar(descontoPromocao + descontoDoItem);

    itens.push({
      produtoId: item.produtoId,
      quantidade: item.quantidade,
      precoUnitario,
      percentualDesconto,
      subtotal: valorComDesconto,
    });
  }

  return { itens, subtotal, descontoPromocao };
}

export async function criarPedido(
  dados: CriarPedidoEntrada,
  usuario: UsuarioToken,
  chaveIdempotencia: string | undefined
) {
  if (chaveIdempotencia) {
    const pedidoExistente =
      await pedidoRepository.buscarPorChaveIdempotencia(chaveIdempotencia);

    if (pedidoExistente) {
      if (
        usuario.role === RoleUsuario.CLIENTE &&
        pedidoExistente.clienteId !== usuario.id
      ) {
        throw new AppError(
          403,
          "SEM_PERMISSAO",
          "Um cliente só pode consultar os próprios pedidos."
        );
      }

      return pedidoParaResposta(pedidoExistente);
    }
  }

  const clienteId = resolverClienteId(dados.clienteId, usuario);
  const cliente = await usuarioRepository.buscarPorId(clienteId);

  if (!cliente) {
    throw new AppError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente não encontrado.");
  }

  const unidade = await prisma.unidade.findUnique({
    where: { id: dados.unidadeId },
  });

  if (!unidade || !unidade.ativo) {
    throw new AppError(
      404,
      "UNIDADE_NAO_ENCONTRADA",
      "Unidade não encontrada."
    );
  }

  const { itens, subtotal, descontoPromocao } = await prepararItens(
    dados.itens,
    dados.unidadeId
  );

  let descontoFidelidade = 0;
  let pontosUtilizados = 0;

  if (dados.pontosFidelidade > 0) {
    if (!cliente.consentimentoFidelidade) {
      throw new AppError(
        409,
        "CONSENTIMENTO_FIDELIDADE_NECESSARIO",
        "O cliente precisa autorizar o programa de fidelidade para resgatar pontos."
      );
    }

    const calculo = calcularDescontoFidelidade(
      dados.pontosFidelidade,
      cliente.pontosFidelidade,
      subtotal
    );

    descontoFidelidade = calculo.desconto;
    pontosUtilizados = calculo.pontos;
  }

  const total = arredondar(subtotal - descontoPromocao - descontoFidelidade);

  if (total < 0) {
    throw new AppError(
      422,
      "TOTAL_INVALIDO",
      "O total do pedido não pode ser negativo."
    );
  }

  // Registra a tentativa antes de chamar o gateway simulado.
  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "PAGAMENTO_TENTATIVA",
    entidade: "Pagamento",
    entidadeId: chaveIdempotencia ?? null,
    detalhes: {
      valor: total,
      formaPagamento: dados.formaPagamento,
      simulacao: dados.simularPagamento,
    },
  });

  const resultadoPagamento = processarPagamentoMock(
    total,
    dados.simularPagamento
  );

  const pagamentoAprovado = resultadoPagamento.status === "APROVADO";
  const statusPedido = pagamentoAprovado
    ? StatusPedido.CONFIRMADO
    : StatusPedido.PAGAMENTO_RECUSADO;
  const statusPagamento = pagamentoAprovado
    ? StatusPagamento.APROVADO
    : StatusPagamento.RECUSADO;

  let pedido: PedidoComRelacoes;

  try {
    pedido = await prisma.$transaction(async (tx) => {
      if (pagamentoAprovado) {
        for (const item of itens) {
          const baixou = await estoqueRepository.baixarSeDisponivel(
            dados.unidadeId,
            item.produtoId,
            item.quantidade,
            tx
          );

          if (!baixou) {
            throw new AppError(
              409,
              "ESTOQUE_INSUFICIENTE",
              "O estoque mudou enquanto o pedido era processado. Tente novamente."
            );
          }
        }
      }

      const novoPedido = await pedidoRepository.criarPedido(
        {
          clienteId,
          unidadeId: dados.unidadeId,
          canalPedido: dados.canalPedido,
          status: statusPedido,
          formaPagamento: dados.formaPagamento,
          subtotal,
          descontoPromocao,
          descontoFidelidade,
          total,
          pontosUtilizados,
          chaveIdempotencia: chaveIdempotencia ?? null,
          observacao: dados.observacao ?? null,
          itens: {
            create: itens.map((item) => ({
              produtoId: item.produtoId,
              quantidade: item.quantidade,
              precoUnitario: item.precoUnitario,
              percentualDesconto: item.percentualDesconto,
              subtotal: item.subtotal,
            })),
          },
          pagamento: {
            create: {
              status: statusPagamento,
              valor: total,
              mensagem: resultadoPagamento.mensagem,
              transacaoId: resultadoPagamento.transacaoId,
            },
          },
        },
        tx
      );

      // Os pontos só saem do saldo quando o pagamento é aprovado. Num pedido
      // recusado, o resgate fica reservado em pontosUtilizados e é debitado
      // se uma nova tentativa de pagamento for aprovada.
      if (pagamentoAprovado && pontosUtilizados > 0) {
        await debitarPontosResgatados(tx, clienteId, novoPedido.id, pontosUtilizados);
      }

      if (pagamentoAprovado && cliente.consentimentoFidelidade) {
        const pontosGanhos = calcularPontosGanhos(total);

        if (pontosGanhos > 0) {
          await tx.usuario.update({
            where: { id: clienteId },
            data: { pontosFidelidade: { increment: pontosGanhos } },
          });

          await tx.movimentacaoFidelidade.create({
            data: {
              clienteId,
              pedidoId: novoPedido.id,
              tipo: TipoMovimentacaoFidelidade.CREDITO,
              pontos: pontosGanhos,
              descricao: `Pontos ganhos no pedido #${novoPedido.id}`,
            },
          });
        }
      }

      return novoPedido;
    });
  } catch (erro) {
    // Se duas requisições usarem a mesma chave de idempotência ao mesmo tempo,
    // o banco bloqueia a segunda. Nesse caso, devolvemos o pedido já criado.
    if (
      chaveIdempotencia &&
      erro instanceof Prisma.PrismaClientKnownRequestError &&
      erro.code === "P2002"
    ) {
      const pedidoExistente =
        await pedidoRepository.buscarPorChaveIdempotencia(chaveIdempotencia);

      if (pedidoExistente) {
        if (
          usuario.role === RoleUsuario.CLIENTE &&
          pedidoExistente.clienteId !== usuario.id
        ) {
          throw new AppError(
            403,
            "SEM_PERMISSAO",
            "Um cliente só pode consultar os próprios pedidos."
          );
        }

        return pedidoParaResposta(pedidoExistente);
      }
    }

    throw erro;
  }

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "PEDIDO_CRIADO",
    entidade: "Pedido",
    entidadeId: String(pedido.id),
    detalhes: {
      canalPedido: pedido.canalPedido,
      status: pedido.status,
      total: Number(pedido.total),
      formaPagamento: pedido.formaPagamento,
    },
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: pagamentoAprovado ? "PAGAMENTO_APROVADO" : "PAGAMENTO_RECUSADO",
    entidade: "Pagamento",
    entidadeId: String(pedido.id),
    detalhes: {
      valor: total,
      mensagem: resultadoPagamento.mensagem,
      transacaoId: resultadoPagamento.transacaoId,
    },
  });

  return pedidoParaResposta(pedido);
}

export async function listarPedidos(
  filtros: FiltrosPedido,
  usuario: UsuarioToken
) {
  const where: Prisma.PedidoWhereInput = {};

  if (usuario.role === RoleUsuario.CLIENTE) {
    where.clienteId = usuario.id;
  }

  if (filtros.canalPedido) {
    where.canalPedido = filtros.canalPedido;
  }

  if (filtros.status) {
    where.status = filtros.status;
  }

  const skip = (filtros.page - 1) * filtros.limit;

  const [total, pedidos] = await Promise.all([
    pedidoRepository.contarPedidos(where),
    pedidoRepository.listarPedidos(where, skip, filtros.limit),
  ]);

  return {
    data: pedidos.map(pedidoParaResposta),
    paginacao: {
      page: filtros.page,
      limit: filtros.limit,
      total,
      totalPaginas: Math.ceil(total / filtros.limit),
    },
  };
}

export async function buscarPedidoPorId(id: number, usuario: UsuarioToken) {
  const pedido = await pedidoRepository.buscarPorId(id);

  if (!pedido) {
    throw new AppError(404, "PEDIDO_NAO_ENCONTRADO", "Pedido não encontrado.");
  }

  if (usuario.role === RoleUsuario.CLIENTE && pedido.clienteId !== usuario.id) {
    throw new AppError(
      403,
      "SEM_PERMISSAO",
      "Um cliente só pode consultar os próprios pedidos."
    );
  }

  return pedidoParaResposta(pedido);
}

export async function atualizarStatusDoPedido(
  id: number,
  novoStatus: StatusPedido,
  usuario: UsuarioToken
) {
  const pedido = await pedidoRepository.buscarPorId(id);

  if (!pedido) {
    throw new AppError(404, "PEDIDO_NAO_ENCONTRADO", "Pedido não encontrado.");
  }

  validarTransicaoDeStatus(pedido.status, novoStatus);
  validarPerfilParaStatus(novoStatus, usuario.role);

  const pedidoAtualizado = await prisma.$transaction(async (tx) => {
    if (
      novoStatus === StatusPedido.CANCELADO &&
      statusComEstoqueBaixado(pedido.status)
    ) {
      for (const item of pedido.itens) {
        await estoqueRepository.incrementarQuantidade(
          pedido.unidadeId,
          item.produtoId,
          item.quantidade,
          tx
        );
      }

      // Estorna os pontos ganhos e devolve os pontos que foram usados.
      const cliente = await tx.usuario.findUnique({
        where: { id: pedido.clienteId },
      });

      if (cliente) {
        const creditos = await tx.movimentacaoFidelidade.findMany({
          where: {
            pedidoId: id,
            tipo: TipoMovimentacaoFidelidade.CREDITO,
            descricao: { startsWith: "Pontos ganhos" },
          },
        });

        const pontosGanhos = creditos.reduce(
          (total, movimentacao) => total + movimentacao.pontos,
          0
        );
        const saldoFinal = Math.max(
          0,
          cliente.pontosFidelidade - pontosGanhos + pedido.pontosUtilizados
        );

        if (saldoFinal !== cliente.pontosFidelidade) {
          await tx.usuario.update({
            where: { id: cliente.id },
            data: { pontosFidelidade: saldoFinal },
          });
        }

        if (pontosGanhos > 0) {
          await tx.movimentacaoFidelidade.create({
            data: {
              clienteId: cliente.id,
              pedidoId: id,
              tipo: TipoMovimentacaoFidelidade.DEBITO,
              pontos: pontosGanhos,
              descricao: `Estorno dos pontos do pedido #${id}`,
            },
          });
        }

        if (pedido.pontosUtilizados > 0) {
          await tx.movimentacaoFidelidade.create({
            data: {
              clienteId: cliente.id,
              pedidoId: id,
              tipo: TipoMovimentacaoFidelidade.CREDITO,
              pontos: pedido.pontosUtilizados,
              descricao: `Devolução dos pontos usados no pedido #${id}`,
            },
          });
        }
      }
    }

    return pedidoRepository.atualizarStatus(id, novoStatus, tx);
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "STATUS_PEDIDO_ALTERADO",
    entidade: "Pedido",
    entidadeId: String(id),
    detalhes: {
      statusAnterior: pedido.status,
      statusNovo: novoStatus,
    },
  });

  if (novoStatus === StatusPedido.CANCELADO) {
    await registrarAuditoria({
      usuarioId: usuario.id,
      acao: "PEDIDO_CANCELADO",
      entidade: "Pedido",
      entidadeId: String(id),
      detalhes: {
        statusAnterior: pedido.status,
        estoqueDevolvido: statusComEstoqueBaixado(pedido.status),
      },
    });
  }

  return pedidoParaResposta(pedidoAtualizado);
}

export async function processarPagamentoDoPedido(
  pedidoId: number,
  usuario: UsuarioToken,
  simular: "APROVADO" | "RECUSADO"
) {
  const pedido = await pedidoRepository.buscarPorId(pedidoId);

  if (!pedido) {
    throw new AppError(404, "PEDIDO_NAO_ENCONTRADO", "Pedido não encontrado.");
  }

  if (usuario.role === RoleUsuario.CLIENTE && pedido.clienteId !== usuario.id) {
    throw new AppError(
      403,
      "SEM_PERMISSAO",
      "Um cliente só pode pagar os próprios pedidos."
    );
  }

  if (!pedido.pagamento) {
    throw new AppError(
      404,
      "PAGAMENTO_NAO_ENCONTRADO",
      "Este pedido não possui pagamento registrado."
    );
  }

  if (pedido.pagamento.status === StatusPagamento.APROVADO) {
    throw new AppError(
      409,
      "PAGAMENTO_JA_APROVADO",
      "Este pedido já foi pago."
    );
  }

  if (
    pedido.status !== StatusPedido.AGUARDANDO_PAGAMENTO &&
    pedido.status !== StatusPedido.PAGAMENTO_RECUSADO
  ) {
    throw new AppError(
      409,
      "PEDIDO_NAO_AGUARDA_PAGAMENTO",
      "Este pedido não está aguardando pagamento."
    );
  }

  const cliente = await usuarioRepository.buscarPorId(pedido.clienteId);

  if (!cliente) {
    throw new AppError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente não encontrado.");
  }

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "PAGAMENTO_TENTATIVA",
    entidade: "Pagamento",
    entidadeId: String(pedidoId),
    detalhes: {
      valor: Number(pedido.total),
      simulacao: simular,
    },
  });

  const resultadoPagamento = processarPagamentoMock(
    Number(pedido.total),
    simular
  );
  const pagamentoAprovado = resultadoPagamento.status === "APROVADO";
  const novoStatusPedido = pagamentoAprovado
    ? StatusPedido.CONFIRMADO
    : StatusPedido.PAGAMENTO_RECUSADO;

  const pedidoAtualizado = await prisma.$transaction(async (tx) => {
    if (pagamentoAprovado) {
      for (const item of pedido.itens) {
        const baixou = await estoqueRepository.baixarSeDisponivel(
          pedido.unidadeId,
          item.produtoId,
          item.quantidade,
          tx
        );

        if (!baixou) {
          throw new AppError(
            409,
            "ESTOQUE_INSUFICIENTE",
            "Não há estoque suficiente para confirmar este pagamento."
          );
        }
      }

      if (pedido.pontosUtilizados > 0) {
        await debitarPontosResgatados(
          tx,
          pedido.clienteId,
          pedido.id,
          pedido.pontosUtilizados
        );
      }
    }

    await pedidoRepository.atualizarPagamento(
      pedidoId,
      {
        status: pagamentoAprovado
          ? StatusPagamento.APROVADO
          : StatusPagamento.RECUSADO,
        mensagem: resultadoPagamento.mensagem,
        transacaoId: resultadoPagamento.transacaoId,
      },
      tx
    );

    if (pagamentoAprovado && cliente.consentimentoFidelidade) {
      const pontosGanhos = calcularPontosGanhos(Number(pedido.total));

      if (pontosGanhos > 0) {
        await tx.usuario.update({
          where: { id: pedido.clienteId },
          data: { pontosFidelidade: { increment: pontosGanhos } },
        });

        await tx.movimentacaoFidelidade.create({
          data: {
            clienteId: pedido.clienteId,
            pedidoId: pedido.id,
            tipo: TipoMovimentacaoFidelidade.CREDITO,
            pontos: pontosGanhos,
            descricao: `Pontos ganhos no pedido #${pedido.id}`,
          },
        });
      }
    }

    return pedidoRepository.atualizarStatus(pedidoId, novoStatusPedido, tx);
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: pagamentoAprovado ? "PAGAMENTO_APROVADO" : "PAGAMENTO_RECUSADO",
    entidade: "Pagamento",
    entidadeId: String(pedidoId),
    detalhes: {
      valor: Number(pedido.total),
      mensagem: resultadoPagamento.mensagem,
      transacaoId: resultadoPagamento.transacaoId,
    },
  });

  return pedidoParaResposta(pedidoAtualizado);
}

export async function buscarPagamentoDoPedido(
  pedidoId: number,
  usuario: UsuarioToken
) {
  const pedido = await pedidoRepository.buscarPorId(pedidoId);

  if (!pedido) {
    throw new AppError(404, "PEDIDO_NAO_ENCONTRADO", "Pedido não encontrado.");
  }

  if (usuario.role === RoleUsuario.CLIENTE && pedido.clienteId !== usuario.id) {
    throw new AppError(
      403,
      "SEM_PERMISSAO",
      "Um cliente só pode consultar os próprios pagamentos."
    );
  }

  if (!pedido.pagamento) {
    throw new AppError(
      404,
      "PAGAMENTO_NAO_ENCONTRADO",
      "Este pedido não possui pagamento registrado."
    );
  }

  return {
    pedidoId,
    status: pedido.pagamento.status,
    valor: Number(pedido.pagamento.valor),
    mensagem: pedido.pagamento.mensagem,
    transacaoId: pedido.pagamento.transacaoId,
    criadoEm: pedido.pagamento.criadoEm,
    atualizadoEm: pedido.pagamento.atualizadoEm,
  };
}
