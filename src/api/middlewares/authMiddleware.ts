import type { NextFunction, Request, Response } from "express";
import jwt, { type JwtPayload } from "jsonwebtoken";
import { env } from "../../config/env";
import { AppError } from "../../domain/errors/AppError";
import type { UsuarioToken } from "../../domain/usuarioToken";
import * as usuarioRepository from "../../infrastructure/repositories/usuarioRepository";

// Lê o token "Bearer ..." do cabeçalho Authorization e coloca o usuário
// autenticado em req.usuario.
export async function autenticar(req: Request): Promise<void> {
  const cabecalho = req.headers.authorization;

  if (!cabecalho || !cabecalho.startsWith("Bearer ")) {
    throw new AppError(
      401,
      "NAO_AUTENTICADO",
      "Envie o token de acesso no cabeçalho Authorization."
    );
  }

  const token = cabecalho.substring("Bearer ".length);

  let payload: string | JwtPayload;

  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch {
    throw new AppError(
      401,
      "TOKEN_INVALIDO",
      "Token inválido ou expirado. Faça login novamente."
    );
  }

  if (typeof payload === "string" || typeof payload.id !== "number") {
    throw new AppError(401, "TOKEN_INVALIDO", "Token inválido.");
  }

  const usuario = await usuarioRepository.buscarPorId(payload.id);

  if (!usuario || !usuario.ativo) {
    throw new AppError(
      401,
      "USUARIO_INATIVO",
      "O usuário do token não existe ou está inativo."
    );
  }

  const usuarioToken: UsuarioToken = {
    id: usuario.id,
    nome: usuario.nome,
    email: usuario.email,
    role: usuario.role,
  };

  req.usuario = usuarioToken;
}

// Garante que a rota só rode depois da autenticação.
export async function exigirAutenticacao(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await autenticar(req);
    next();
  } catch (erro) {
    next(erro);
  }
}

// Ajuda os controllers a acessar o usuário sem ficar usando "!".
export function obterUsuario(req: Request): UsuarioToken {
  if (!req.usuario) {
    throw new AppError(
      401,
      "NAO_AUTENTICADO",
      "É necessário estar autenticado para acessar este recurso."
    );
  }

  return req.usuario;
}
