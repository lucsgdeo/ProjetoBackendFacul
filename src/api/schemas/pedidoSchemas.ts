import { z } from "zod";

// Schemas das rotas de pedidos.
// canalPedido é obrigatório, como pede o trabalho.

export const canalPedidoSchema = z.enum([
  "APP",
  "TOTEM",
  "BALCAO",
  "PICKUP",
  "WEB",
]);

export const formaPagamentoSchema = z.enum([
  "MOCK",
  "PIX",
  "CARTAO",
  "DINHEIRO",
]);

export const statusPedidoSchema = z.enum([
  "AGUARDANDO_PAGAMENTO",
  "CONFIRMADO",
  "EM_PREPARO",
  "PRONTO",
  "ENTREGUE",
  "CANCELADO",
  "PAGAMENTO_RECUSADO",
]);

export const itemPedidoSchema = z.object({
  produtoId: z.coerce.number().int().positive(),
  quantidade: z.coerce.number().int().positive(),
});

export const criarPedidoSchema = z.object({
  clienteId: z.coerce.number().int().positive().optional(),
  unidadeId: z.coerce.number().int().positive(),
  canalPedido: canalPedidoSchema,
  formaPagamento: formaPagamentoSchema.default("MOCK"),
  itens: z
    .array(itemPedidoSchema)
    .min(1, "Informe pelo menos um item.")
    .superRefine((itens, ctx) => {
      // Cada produto aparece uma vez; para mais unidades, use "quantidade".
      const vistos = new Set<number>();
      itens.forEach((item, indice) => {
        if (vistos.has(item.produtoId)) {
          ctx.addIssue({
            code: "custom",
            path: [indice, "produtoId"],
            message: "Produto repetido no pedido. Some as quantidades em um único item.",
          });
        }
        vistos.add(item.produtoId);
      });
    }),
  pontosFidelidade: z.coerce.number().int().min(0).default(0),
  simularPagamento: z.enum(["APROVADO", "RECUSADO"]).default("APROVADO"),
  observacao: z.string().max(500).optional(),
});

export const listarPedidosQuerySchema = z.object({
  canalPedido: canalPedidoSchema.optional(),
  status: statusPedidoSchema.optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});

export const atualizarStatusSchema = z.object({
  status: statusPedidoSchema,
});

export const processarPagamentoSchema = z.object({
  simular: z.enum(["APROVADO", "RECUSADO"]).default("APROVADO"),
});
