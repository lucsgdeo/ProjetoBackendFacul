import { TipoMovimentacaoEstoque } from "@prisma/client";
import { AppError } from "../domain/errors/AppError";
import type { UsuarioToken } from "../domain/usuarioToken";
import { prisma } from "../infrastructure/database/prisma";
import * as estoqueRepository from "../infrastructure/repositories/estoqueRepository";
import { registrarAuditoria } from "./auditoriaService";
import { montarPaginacao } from "./paginacao";
import { buscarProduto } from "./produtoService";
import { buscarUnidade } from "./unidadeService";

export async function listarEstoque(
  unidadeId: number,
  page = 1,
  limit = 10
) {
  await buscarUnidade(unidadeId);

  const skip = (page - 1) * limit;

  const [total, estoques] = await Promise.all([
    estoqueRepository.contarPorUnidade(unidadeId),
    estoqueRepository.listarPorUnidade(unidadeId, skip, limit),
  ]);

  return {
    data: estoques.map((estoque) => ({
      produtoId: estoque.produtoId,
      nome: estoque.produto.nome,
      quantidade: estoque.quantidade,
      preco: Number(estoque.produto.preco),
      atualizadoEm: estoque.atualizadoEm,
    })),
    paginacao: montarPaginacao(total, page, limit),
  };
}

export interface DadosMovimentacaoEstoque {
  unidadeId: number;
  produtoId: number;
  tipo: TipoMovimentacaoEstoque;
  quantidade: number;
  motivo: string;
}

export async function movimentarEstoque(
  dados: DadosMovimentacaoEstoque,
  usuario: UsuarioToken
) {
  await buscarUnidade(dados.unidadeId);
  await buscarProduto(dados.produtoId);

  const resultado = await prisma.$transaction(async (tx) => {
    // Entrada e saída são feitas direto no banco (increment / decrement
    // condicional), sem "ler e depois gravar", para não perder movimentações
    // feitas ao mesmo tempo.
    if (dados.tipo === TipoMovimentacaoEstoque.ENTRADA) {
      await estoqueRepository.incrementarQuantidade(
        dados.unidadeId,
        dados.produtoId,
        dados.quantidade,
        tx
      );
    } else {
      const baixou = await estoqueRepository.baixarSeDisponivel(
        dados.unidadeId,
        dados.produtoId,
        dados.quantidade,
        tx
      );

      if (!baixou) {
        const atual = await estoqueRepository.buscarEstoque(
          dados.unidadeId,
          dados.produtoId,
          tx
        );

        throw new AppError(
          409,
          "ESTOQUE_INSUFICIENTE",
          atual
            ? "A quantidade de saída é maior que o saldo disponível."
            : "Não existe saldo de estoque para este produto nesta unidade.",
          [
            {
              field: "quantidade",
              issue: `Disponível: ${atual?.quantidade ?? 0}`,
            },
          ]
        );
      }
    }

    const estoqueAtualizado = await estoqueRepository.buscarEstoque(
      dados.unidadeId,
      dados.produtoId,
      tx
    );

    if (!estoqueAtualizado) {
      throw new AppError(500, "ERRO_INTERNO", "Falha ao ler o saldo de estoque.");
    }

    const movimentacao = await tx.movimentacaoEstoque.create({
      data: {
        unidadeId: dados.unidadeId,
        produtoId: dados.produtoId,
        usuarioId: usuario.id,
        tipo: dados.tipo,
        quantidade: dados.quantidade,
        motivo: dados.motivo,
      },
    });

    return {
      movimentacao,
      saldoAtual: estoqueAtualizado.quantidade,
    };
  });

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "ESTOQUE_MOVIDO",
    entidade: "Estoque",
    entidadeId: `${dados.unidadeId}-${dados.produtoId}`,
    detalhes: {
      tipo: dados.tipo,
      quantidade: dados.quantidade,
      motivo: dados.motivo,
      saldoAtual: resultado.saldoAtual,
    },
  });

  return {
    id: resultado.movimentacao.id,
    unidadeId: dados.unidadeId,
    produtoId: dados.produtoId,
    tipo: dados.tipo,
    quantidade: dados.quantidade,
    motivo: dados.motivo,
    saldoAtual: resultado.saldoAtual,
    criadoEm: resultado.movimentacao.criadoEm,
  };
}
