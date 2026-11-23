import type { Request, Response } from "express";
import * as unidadeService from "../../application/unidadeService";
import { obterUsuario } from "../middlewares/authMiddleware";
import { lerId } from "../middlewares/validacaoMiddleware";
import { criarUnidadeSchema } from "../schemas/catalogoSchemas";
import { paginacaoSchema } from "../schemas/authSchemas";

export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginacaoSchema.parse(req.query);
  const unidades = await unidadeService.listarUnidades(page, limit);

  res.json(unidades);
}

export async function buscar(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id);
  const unidade = await unidadeService.buscarUnidade(id);

  res.json(unidade);
}

export async function criar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = criarUnidadeSchema.parse(req.body);
  const unidade = await unidadeService.criarUnidade(dados, usuario.id);

  res.status(201).json(unidade);
}

export async function listarProdutos(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id);
  const { page, limit } = paginacaoSchema.parse(req.query);
  const produtos = await unidadeService.listarProdutosDaUnidade(id, page, limit);

  res.json(produtos);
}
