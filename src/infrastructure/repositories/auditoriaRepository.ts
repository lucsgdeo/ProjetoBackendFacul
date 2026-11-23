import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma";

type ClienteBanco = Prisma.TransactionClient;

export function registrar(
  dados: Prisma.LogAuditoriaUncheckedCreateInput,
  tx: ClienteBanco = prisma
) {
  return tx.logAuditoria.create({ data: dados });
}

export function listar(skip: number, take: number) {
  return prisma.logAuditoria.findMany({
    orderBy: { criadoEm: "desc" },
    skip,
    take,
    include: {
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
        },
      },
    },
  });
}

export function contar() {
  return prisma.logAuditoria.count();
}
