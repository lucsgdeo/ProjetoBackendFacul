import type { Request, Response } from "express";
import * as auditoriaService from "../../application/auditoriaService";
import { paginacaoSchema } from "../schemas/authSchemas";

export async function listar(req: Request, res: Response): Promise<void> {
  const { page, limit } = paginacaoSchema.parse(req.query);
  const resultado = await auditoriaService.listarAuditoria(page, limit);

  res.json(resultado);
}
