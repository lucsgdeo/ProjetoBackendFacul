import { AppError } from "../domain/errors/AppError";
import type { UsuarioToken } from "../domain/usuarioToken";
import { prisma } from "../infrastructure/database/prisma";
import * as usuarioRepository from "../infrastructure/repositories/usuarioRepository";
import { registrarAuditoria } from "./auditoriaService";
import { resolverClienteId } from "./clienteHelper";

export async function consultarSaldo(
  clienteIdSolicitado: number | undefined,
  usuario: UsuarioToken
) {
  const clienteId = resolverClienteId(clienteIdSolicitado, usuario);
  const cliente = await usuarioRepository.buscarPorId(clienteId);

  if (!cliente) {
    throw new AppError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente não encontrado.");
  }

  // Consultar pontos é acesso a dado sensível: registra quem consultou.
  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "SALDO_FIDELIDADE_CONSULTADO",
    entidade: "Usuario",
    entidadeId: String(clienteId),
    detalhes: { clienteId, viaEquipe: usuario.id !== clienteId },
  });

  if (!cliente.consentimentoFidelidade) {
    return {
      clienteId,
      pontos: 0,
      consentimentoFidelidade: false,
      mensagem:
        "O cliente não autorizou o uso dos dados para o programa de fidelidade.",
    };
  }

  return {
    clienteId,
    pontos: cliente.pontosFidelidade,
    consentimentoFidelidade: true,
    mensagem: "Saldo consultado com sucesso.",
  };
}

export async function listarHistorico(
  clienteIdSolicitado: number | undefined,
  usuario: UsuarioToken,
  page = 1,
  limit = 10
) {
  const clienteId = resolverClienteId(clienteIdSolicitado, usuario);
  const cliente = await usuarioRepository.buscarPorId(clienteId);

  if (!cliente) {
    throw new AppError(404, "CLIENTE_NAO_ENCONTRADO", "Cliente não encontrado.");
  }

  await registrarAuditoria({
    usuarioId: usuario.id,
    acao: "HISTORICO_FIDELIDADE_CONSULTADO",
    entidade: "Usuario",
    entidadeId: String(clienteId),
    detalhes: { clienteId, viaEquipe: usuario.id !== clienteId },
  });

  if (!cliente.consentimentoFidelidade) {
    return {
      clienteId,
      data: [],
      paginacao: { page, limit, total: 0, totalPaginas: 0 },
      mensagem:
        "O cliente não autorizou o uso dos dados para o programa de fidelidade.",
    };
  }

  const skip = (page - 1) * limit;

  const [total, movimentacoes] = await Promise.all([
    prisma.movimentacaoFidelidade.count({ where: { clienteId } }),
    prisma.movimentacaoFidelidade.findMany({
      where: { clienteId },
      orderBy: { criadoEm: "desc" },
      skip,
      take: limit,
    }),
  ]);
 
  return {
    clienteId,
    data: movimentacoes,
    paginacao: {
      page,
      limit,
      total,
      totalPaginas: Math.ceil(total / limit),
    },
  };
}
