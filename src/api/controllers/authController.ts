import type { Request, Response } from "express";
import * as authService from "../../application/authService";
import { loginSchema, registrarSchema } from "../schemas/authSchemas";

export async function registrar(req: Request, res: Response): Promise<void> {
  const dados = registrarSchema.parse(req.body);
  const usuario = await authService.registrarCliente(dados);

  res.status(201).json(usuario);
}

export async function login(req: Request, res: Response): Promise<void> {
  const dados = loginSchema.parse(req.body);
  const resultado = await authService.login(dados.email, dados.senha);

  res.json(resultado);
}
