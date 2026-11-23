import { Prisma } from "@prisma/client";
import { prisma } from "../database/prisma";

type ClienteBanco = Prisma.TransactionClient;

export function buscarEstoque(
  unidadeId: number,
  produtoId: number,
  tx: ClienteBanco = prisma
) {
  return tx.estoque.findUnique({
    where: {
      unidadeId_produtoId: {
        unidadeId,
        produtoId,
      },
    },
  });
}

export function listarPorUnidade(
  unidadeId: number,
  skip?: number,
  take?: number
) {
  return prisma.estoque.findMany({
    where: { unidadeId },
    include: { produto: true },
    orderBy: { produto: { nome: "asc" } },
    skip,
    take,
  });
}

export function contarPorUnidade(unidadeId: number) {
  return prisma.estoque.count({ where: { unidadeId } });
}

// Baixa o estoque em uma única instrução no banco, e só se houver saldo.
// Com "ler e depois gravar", dois pedidos simultâneos podiam vender a mesma
// unidade; aqui o próprio UPDATE confere o saldo e trava a linha.
export async function baixarSeDisponivel(
  unidadeId: number,
  produtoId: number,
  quantidade: number,
  tx: ClienteBanco = prisma
): Promise<boolean> {
  const resultado = await tx.estoque.updateMany({
    where: { unidadeId, produtoId, quantidade: { gte: quantidade } },
    data: { quantidade: { decrement: quantidade } },
  });

  return resultado.count === 1;
}

export function incrementarQuantidade(
  unidadeId: number,
  produtoId: number,
  quantidade: number,
  tx: ClienteBanco = prisma
) {
  return tx.estoque.upsert({
    where: {
      unidadeId_produtoId: {
        unidadeId,
        produtoId,
      },
    },
    update: {
      quantidade: { increment: quantidade },
    },
    create: {
      unidadeId,
      produtoId,
      quantidade,
    },
  });
}
