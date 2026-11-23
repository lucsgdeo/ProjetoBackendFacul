import { z } from "zod";

// Validações simples de autenticação e perfil.
// O objetivo é deixar claro o que cada rota espera receber.

export const registrarSchema = z.object({
  nome: z.string().min(3, "O nome deve ter pelo menos 3 caracteres."),
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(8, "A senha deve ter pelo menos 8 caracteres."),
  consentimentoLgpd: z.boolean(),
  consentimentoFidelidade: z.boolean().default(false),
});

export const loginSchema = z.object({
  email: z.email("Informe um e-mail válido."),
  senha: z.string().min(1, "Informe a senha."),
});

export const consentimentoSchema = z.object({
  consentimentoLgpd: z.boolean(),
  consentimentoFidelidade: z.boolean(),
});

export const paginacaoSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(10),
});
