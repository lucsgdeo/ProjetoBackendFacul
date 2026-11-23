import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma";

export function buscarPorEmail(email: string) {
  return prisma.usuario.findUnique({ where: { email } });
}

export function buscarPorId(id: number) {
  return prisma.usuario.findUnique({ where: { id } });
}

export function criarUsuario(dados: Prisma.UsuarioUncheckedCreateInput) {
  return prisma.usuario.create({ data: dados });
}

export function atualizarConsentimento(
  id: number,
  consentimentoLgpd: boolean,
  consentimentoFidelidade: boolean
) {
  return prisma.usuario.update({
    where: { id },
    data: {
      consentimentoLgpd,
      consentimentoFidelidade,
      consentimentoLgpdEm: consentimentoLgpd ? new Date() : null,
    },
  });
}
