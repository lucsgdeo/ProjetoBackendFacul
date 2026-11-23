import { Prisma, StatusPedido } from "@prisma/client";
import { prisma } from "../database/prisma";

export const includePedido = {
  itens: {
    include: {
      produto: true,
    },
  },
  pagamento: true,
  cliente: {
    select: {
      id: true,
      nome: true,
      email: true,
    },
  },
  unidade: true,
} satisfies Prisma.PedidoInclude;

export type PedidoComRelacoes = Prisma.PedidoGetPayload<{
  include: typeof includePedido;
}>;

export function buscarPorId(
  id: number,
  tx: Prisma.TransactionClient = prisma
) {
  return tx.pedido.findUnique({
    where: { id },
    include: includePedido,
  });
}

export function buscarPorChaveIdempotencia(chave: string) {
  return prisma.pedido.findUnique({
    where: { chaveIdempotencia: chave },
    include: includePedido,
  });
}

export function criarPedido(
  dados: Prisma.PedidoUncheckedCreateInput,
  tx: Prisma.TransactionClient
) {
  return tx.pedido.create({
    data: dados,
    include: includePedido,
  });
}

export function atualizarStatus(
  id: number,
  status: StatusPedido,
  tx: Prisma.TransactionClient
) {
  return tx.pedido.update({
    where: { id },
    data: { status },
    include: includePedido,
  });
}

export function listarPedidos(
  where: Prisma.PedidoWhereInput,
  skip: number,
  take: number
) {
  return prisma.pedido.findMany({
    where,
    include: includePedido,
    orderBy: { criadoEm: "desc" },
    skip,
    take,
  });
}

export function contarPedidos(where: Prisma.PedidoWhereInput) {
  return prisma.pedido.count({ where });
}

export function buscarPagamentoPorPedido(pedidoId: number) {
  return prisma.pagamento.findUnique({
    where: { pedidoId },
  });
}

export function atualizarPagamento(
  pedidoId: number,
  dados: Prisma.PagamentoUpdateInput,
  tx: Prisma.TransactionClient
) {
  return tx.pagamento.update({
    where: { pedidoId },
    data: dados,
  });
}
