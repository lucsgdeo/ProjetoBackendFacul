// Reexporta os enums do Prisma como parte da camada de domínio.
// Assim as regras de negócio e a API falam a mesma linguagem do banco,
// sem duplicar listas de valores em dois lugares diferentes.
export {
  CanalPedido,
  FormaPagamento,
  RoleUsuario,
  StatusPagamento,
  StatusPedido,
  TipoMovimentacaoEstoque,
  TipoMovimentacaoFidelidade,
} from "@prisma/client";
