import type { Request, Response } from "express";
import * as produtoService from "../../application/produtoService";
import { obterUsuario } from "../middlewares/authMiddleware";
import { lerId } from "../middlewares/validacaoMiddleware";
import {
  atualizarProdutoSchema,
  criarProdutoSchema,
} from "../schemas/catalogoSchemas";
import { paginacaoSchema } from "../schemas/authSchemas";

export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginacaoSchema.parse(req.query);
  const produtos = await produtoService.listarProdutos(page, limit);

  res.json(produtos);
}

export async function buscar(req: Request, res: Response): Promise<void> {
  const id = lerId(req.params.id);
  const produto = await produtoService.buscarProduto(id);

  res.json(produto);
}

export async function criar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = criarProdutoSchema.parse(req.body);
  const produto = await produtoService.criarProduto(
    {
      nome: dados.nome,
      descricao: dados.descricao,
      preco: dados.preco,
    },
    usuario.id
  );

  res.status(201).json(produto);
}

export async function atualizar(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);
  const dados = atualizarProdutoSchema.parse(req.body);
  const produto = await produtoService.atualizarProduto(dados, id, usuario.id);

  res.json(produto);
}

export async function remover(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const id = lerId(req.params.id);

  await produtoService.desativarProduto(id, usuario.id);

  res.status(204).send();
}
