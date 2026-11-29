import type { UsuarioToken } from "../../domain/usuarioToken";

declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioToken;
    }
  }
}

export {};
