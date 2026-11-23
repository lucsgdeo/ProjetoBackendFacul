import { AppError } from "../domain/errors/AppError";
import * as usuarioRepository from "../infrastructure/repositories/usuarioRepository";
import { registrarAuditoria } from "./auditoriaService";
import { removerSenha } from "./usuarioResposta";

export async function buscarPerfil(id: number) {
  const usuario = await usuarioRepository.buscarPorId(id);

  if (!usuario) {
    throw new AppError(404, "USUARIO_NAO_ENCONTRADO", "Usuário não encontrado.");
  }

  return removerSenha(usuario);
}

export async function atualizarConsentimento(
  id: number,
  consentimentoLgpd: boolean,
  consentimentoFidelidade: boolean
) {
  const usuario = await usuarioRepository.buscarPorId(id);

  if (!usuario) {
    throw new AppError(404, "USUARIO_NAO_ENCONTRADO", "Usuário não encontrado.");
  }

  const atualizado = await usuarioRepository.atualizarConsentimento(
    id,
    consentimentoLgpd,
    consentimentoFidelidade
  );

  await registrarAuditoria({
    usuarioId: id,
    acao: "CONSENTIMENTO_ATUALIZADO",
    entidade: "Usuario",
    entidadeId: String(id),
    detalhes: {
      consentimentoLgpd,
      consentimentoFidelidade,
    },
  });

  return removerSenha(atualizado);
}
