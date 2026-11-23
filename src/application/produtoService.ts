import { AppError } from "../domain/errors/AppError";
import { prisma } from "../infrastructure/database/prisma";
import { registrarAuditoria } from "./auditoriaService";
import { paginarLista } from "./paginacao";

function produtoParaResposta(produto: {
  id: number;
  nome: string;
  descricao: string | null;
  preco: unknown;
  ativo: boolean;
  criadoEm: Date;
  atualizadoEm: Date;
}) {
  return {
    id: produto.id,
    nome: produto.nome,
    descricao: produto.descricao,
    preco: Number(produto.preco),
    ativo: produto.ativo,
    criadoEm: produto.criadoEm,
    atualizadoEm: produto.atualizadoEm,
  };
}

export async function listarProdutos(page = 1, limit = 10) {
  const produtos = await prisma.produto.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
  });

  return paginarLista(
    produtos.map(produtoParaResposta),
    page,
    limit
  );
}

export async function buscarProduto(id: number) {
  const produto = await prisma.produto.findUnique({
    where: { id },
  });

  if (!produto || !produto.ativo) {
    throw new AppError(
      404,
      "PRODUTO_NAO_ENCONTRADO",
      "Produto não encontrado."
    );
  }

  return produtoParaResposta(produto);
}

export async function criarProduto(
  dados: { nome: string; descricao: string | undefined; preco: number },
  usuarioId: number
) {
  const produto = await prisma.produto.create({
    data: {
      nome: dados.nome,
      descricao: dados.descricao ?? null,
      preco: dados.preco,
    },
  });

  await registrarAuditoria({
    usuarioId,
    acao: "PRODUTO_CRIADO",
    entidade: "Produto",
    entidadeId: String(produto.id),
    detalhes: {
      nome: produto.nome,
      preco: Number(produto.preco),
    },
  });

  return produtoParaResposta(produto);
}

export async function atualizarProduto(
  dados: {
    nome?: string | undefined;
    descricao?: string | undefined;
    preco?: number | undefined;
    ativo?: boolean | undefined;
  },
  id: number,
  usuarioId: number
) {
  const produtoExistente = await prisma.produto.findUnique({
    where: { id },
  });

  if (!produtoExistente) {
    throw new AppError(
      404,
      "PRODUTO_NAO_ENCONTRADO",
      "Produto não encontrado."
    );
  }

  const produto = await prisma.produto.update({
    where: { id },
    data: {
      nome: dados.nome,
      descricao: dados.descricao,
      preco: dados.preco,
      ativo: dados.ativo,
    },
  });

  await registrarAuditoria({
    usuarioId,
    acao: "PRODUTO_ATUALIZADO",
    entidade: "Produto",
    entidadeId: String(produto.id),
    detalhes: {
      nome: produto.nome,
      preco: Number(produto.preco),
      ativo: produto.ativo,
    },
  });

  return produtoParaResposta(produto);
}

export async function desativarProduto(id: number, usuarioId: number) {
  const produtoExistente = await prisma.produto.findUnique({
    where: { id },
  });

  if (!produtoExistente) {
    throw new AppError(
      404,
      "PRODUTO_NAO_ENCONTRADO",
      "Produto não encontrado."
    );
  }

  await prisma.produto.update({
    where: { id },
    data: { ativo: false },
  });

  await registrarAuditoria({
    usuarioId,
    acao: "PRODUTO_DESATIVADO",
    entidade: "Produto",
    entidadeId: String(id),
  });
}
