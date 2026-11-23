import { RoleUsuario } from "@prisma/client";
import { AppError } from "../domain/errors/AppError";
import type { UsuarioToken } from "../domain/usuarioToken";

// Regra usada em pedidos e fidelidade:
// - CLIENTE só pode usar o próprio id.
// - Equipe precisa informar o clienteId quando a rota permite consultar outra pessoa.
export function resolverClienteId(
  clienteId: number | undefined,
  usuario: UsuarioToken
): number {
  if (usuario.role === RoleUsuario.CLIENTE) {
    if (clienteId !== undefined && clienteId !== usuario.id) {
      throw new AppError(
        403,
        "SEM_PERMISSAO",
        "Um cliente só pode acessar os próprios dados."
      );
    }

    return usuario.id;
  }

  if (clienteId === undefined) {
    throw new AppError(
      422,
      "CLIENTE_OBRIGATORIO",
      "Informe o clienteId para consultar os dados de um cliente."
    );
  }

  return clienteId;
}
