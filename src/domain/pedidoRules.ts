import { RoleUsuario, StatusPedido } from "@prisma/client";
import { AppError } from "./errors/AppError";

// Diz quais status podem ser alcançados a partir de cada status atual.
const transicoesPermitidas: Record<StatusPedido, StatusPedido[]> = {
  AGUARDANDO_PAGAMENTO: [StatusPedido.CONFIRMADO, StatusPedido.PAGAMENTO_RECUSADO, StatusPedido.CANCELADO],
  CONFIRMADO: [StatusPedido.EM_PREPARO, StatusPedido.CANCELADO],
  EM_PREPARO: [StatusPedido.PRONTO, StatusPedido.CANCELADO],
  PRONTO: [StatusPedido.ENTREGUE, StatusPedido.CANCELADO],
  ENTREGUE: [],
  CANCELADO: [],
  PAGAMENTO_RECUSADO: [StatusPedido.CANCELADO],
};

// Perfis que podem mudar o pedido para cada status.
const perfisPermitidosPorStatus: Partial<Record<StatusPedido, RoleUsuario[]>> = {
  EM_PREPARO: [RoleUsuario.COZINHA, RoleUsuario.GERENTE],
  PRONTO: [RoleUsuario.COZINHA, RoleUsuario.GERENTE],
  ENTREGUE: [RoleUsuario.ATENDENTE, RoleUsuario.GERENTE],
  CANCELADO: [RoleUsuario.GERENTE],
};

export function validarTransicaoDeStatus(
  statusAtual: StatusPedido,
  novoStatus: StatusPedido
): void {
  const permitidos = transicoesPermitidas[statusAtual];

  if (!permitidos.includes(novoStatus)) {
    throw new AppError(
      409,
      "TRANSICAO_STATUS_INVALIDA",
      `Não é possível mudar o pedido de ${statusAtual} para ${novoStatus}.`
    );
  }
}

export function validarPerfilParaStatus(
  novoStatus: StatusPedido,
  role: RoleUsuario
): void {
  const perfis = perfisPermitidosPorStatus[novoStatus];

  if (!perfis || !perfis.includes(role)) {
    throw new AppError(
      403,
      "SEM_PERMISSAO",
      "Seu perfil não pode alterar o pedido para este status."
    );
  }
}

// Se o status atual já reservou/baixou estoque, um cancelamento devolve os itens.
export function statusComEstoqueBaixado(status: StatusPedido): boolean {
  return (
    status === StatusPedido.CONFIRMADO ||
    status === StatusPedido.EM_PREPARO ||
    status === StatusPedido.PRONTO
  );
}
