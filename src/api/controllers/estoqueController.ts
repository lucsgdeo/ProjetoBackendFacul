import type { Request, Response } from "express";
import * as estoqueService from "../../application/estoqueService";
import { obterUsuario } from "../middlewares/authMiddleware";
import { lerId } from "../middlewares/validacaoMiddleware";
import {
  movimentarEstoqueComUnidadeSchema,
  movimentarEstoqueSchema,
} from "../schemas/catalogoSchemas";
import { paginacaoSchema } from "../schemas/authSchemas";

export async function listar(req: Request, res: Response): Promise<void> {
  const unidadeId = lerId(req.params.id, "unidadeId");
  const { page, limit } = paginacaoSchema.parse(req.query);
  const estoque = await estoqueService.listarEstoque(unidadeId, page, limit);

  res.json(estoque);
}

// Alias da listagem para a rota /estoque?unidadeId=...
export async function listarPorQuery(req: Request, res: Response): Promise<void> {
  const unidadeId = lerId(
    req.query.unidadeId as string | string[] | undefined,
    "unidadeId"
  );
  const { page, limit } = paginacaoSchema.parse(req.query);
  const estoque = await estoqueService.listarEstoque(unidadeId, page, limit);

  res.json(estoque);
}

// Alias da movimentação para POST /estoque/movimentacoes.
export async function movimentarPorCorpo(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = movimentarEstoqueComUnidadeSchema.parse(req.body);

  const movimentacao = await estoqueService.movimentarEstoque(dados, usuario);

  res.status(201).json(movimentacao);
}


export async function movimentar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const unidadeId = lerId(req.params.id, "unidadeId");
  const dados = movimentarEstoqueSchema.parse(req.body);

  const movimentacao = await estoqueService.movimentarEstoque(
    {
      unidadeId,
      produtoId: dados.produtoId,
      tipo: dados.tipo,
      quantidade: dados.quantidade,
      motivo: dados.motivo,
    },
    usuario
  );

  res.status(201).json(movimentacao);
}
