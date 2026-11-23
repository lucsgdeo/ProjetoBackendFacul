import type { UsuarioToken } from "../../domain/usuarioToken";

// Deixa o TypeScript ciente de que o middleware de autenticação
// adiciona a propriedade "usuario" na requisição.
declare global {
  namespace Express {
    interface Request {
      usuario?: UsuarioToken;
    }
  }
}

export {};
