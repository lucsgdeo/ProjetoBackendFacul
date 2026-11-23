import type { RoleUsuario } from "@prisma/client";

export interface UsuarioToken {
  id: number;
  nome: string;
  email: string;
  role: RoleUsuario;
}
