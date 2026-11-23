import { z } from "zod";

// Schemas de unidades, produtos, estoque e fidelidade.

export const criarUnidadeSchema = z.object({
  nome: z.string().min(3, "O nome da unidade é obrigatório."),
  cidade: z.string().min(2, "A cidade é obrigatória."),
  endereco: z.string().min(3, "O endereço é obrigatório."),
});

export const criarProdutoSchema = z.object({
  nome: z.string().min(3, "O nome do produto é obrigatório."),
  descricao: z.string().max(500).optional(),
  preco: z.coerce.number().positive("O preço deve ser maior que zero."),
});

export const atualizarProdutoSchema = z.object({
  nome: z.string().min(3).optional(),
  descricao: z.string().max(500).optional(),
  preco: z.coerce.number().positive().optional(),
  ativo: z.boolean().optional(),
});

export const movimentarEstoqueSchema = z.object({
  produtoId: z.coerce.number().int().positive(),
  tipo: z.enum(["ENTRADA", "SAIDA"]),
  quantidade: z.coerce.number().int().positive(),
  motivo: z.string().min(3, "Informe o motivo da movimentação."),
});

// Versão usada pela rota /estoque/movimentacoes, onde a unidade vai no corpo.
export const movimentarEstoqueComUnidadeSchema =
  movimentarEstoqueSchema.extend({
    unidadeId: z.coerce.number().int().positive(),
  });

export const consultarFidelidadeQuerySchema = z.object({
  clienteId: z.coerce.number().int().positive().optional(),
});
