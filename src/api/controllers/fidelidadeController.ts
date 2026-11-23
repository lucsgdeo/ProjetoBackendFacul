import type { Request, Response } from "express";
import * as fidelidadeService from "../../application/fidelidadeService";
import { obterUsuario } from "../middlewares/authMiddleware";
import { consultarFidelidadeQuerySchema } from "../schemas/catalogoSchemas";
import { paginacaoSchema } from "../schemas/authSchemas";

export async function saldo(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const query = consultarFidelidadeQuerySchema.parse(req.query);
  const resultado = await fidelidadeService.consultarSaldo(
    query.clienteId,
    usuario
  );

  res.json(resultado);
}

export async function historico(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const query = consultarFidelidadeQuerySchema.parse(req.query);
  const { page, limit } = paginacaoSchema.parse(req.query);
  const resultado = await fidelidadeService.listarHistorico(
    query.clienteId,
    usuario,
    page,
    limit
  );

  res.json(resultado);
}
