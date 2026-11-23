import type { NextFunction, Request, Response } from "express";
import type { RoleUsuario } from "@prisma/client";
import { AppError } from "../../domain/errors/AppError";
import { obterUsuario } from "./authMiddleware";

// Uso: router.post("/", exigirPerfil("GERENTE"), controller)
export function exigirPerfil(...perfis: RoleUsuario[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const usuario = obterUsuario(req);

      if (!perfis.includes(usuario.role)) {
        throw new AppError(
          403,
          "SEM_PERMISSAO",
          "Seu perfil não tem permissão para executar esta ação."
        );
      }

      next();
    } catch (erro) {
      next(erro);
    }
  };
}
