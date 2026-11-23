import type { Request, Response } from "express";
import * as usuarioService from "../../application/usuarioService";
import { consentimentoSchema } from "../schemas/authSchemas";
import { obterUsuario } from "../middlewares/authMiddleware";

export async function perfil(req: Request, res: Response): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = await usuarioService.buscarPerfil(usuario.id);

  res.json(dados);
}

export async function atualizarConsentimento(
  req: Request,
  res: Response
): Promise<void> {
  const usuario = obterUsuario(req);
  const dados = consentimentoSchema.parse(req.body);
  const atualizado = await usuarioService.atualizarConsentimento(
    usuario.id,
    dados.consentimentoLgpd,
    dados.consentimentoFidelidade
  );

  res.json(atualizado);
}
