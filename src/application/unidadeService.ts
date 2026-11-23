import { AppError } from "../domain/errors/AppError";
import { prisma } from "../infrastructure/database/prisma";
import { registrarAuditoria } from "./auditoriaService";
import { paginarLista } from "./paginacao";

export async function listarUnidades(page = 1, limit = 10) {
  const unidades = await prisma.unidade.findMany({
    where: { ativo: true },
    orderBy: { nome: "asc" },
  });

  return paginarLista(unidades, page, limit);
}

export async function buscarUnidade(id: number) {
  const unidade = await prisma.unidade.findUnique({
    where: { id },
  });

  if (!unidade || !unidade.ativo) {
    throw new AppError(
      404,
      "UNIDADE_NAO_ENCONTRADA",
      "Unidade não encontrada."
    );
  }

  return unidade;
}

export async function listarProdutosDaUnidade(
  unidadeId: number,
  page = 1,
  limit = 10
) {
  await buscarUnidade(unidadeId);

  const estoques = await prisma.estoque.findMany({
    where: {
      unidadeId,
      produto: {
        ativo: true,
      },
    },
    include: {
      produto: true,
    },
    orderBy: {
      produto: {
        nome: "asc",
      },
    },
  });

  const produtos = estoques.map((estoque) => ({
    produtoId: estoque.produtoId,
    nome: estoque.produto.nome,
    descricao: estoque.produto.descricao,
    preco: Number(estoque.produto.preco),
    quantidadeDisponivel: estoque.quantidade,
    disponivel: estoque.quantidade > 0,
  }));

  return paginarLista(produtos, page, limit);
}

export async function criarUnidade(
  dados: { nome: string; cidade: string; endereco: string },
  usuarioId: number
) {
  const unidade = await prisma.unidade.create({
    data: {
      nome: dados.nome,
      cidade: dados.cidade,
      endereco: dados.endereco,
    },
  });

  await registrarAuditoria({
    usuarioId,
    acao: "UNIDADE_CRIADA",
    entidade: "Unidade",
    entidadeId: String(unidade.id),
    detalhes: {
      nome: unidade.nome,
      cidade: unidade.cidade,
    },
  });

  return unidade;
}
