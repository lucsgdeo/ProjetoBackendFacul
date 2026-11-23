import { AppError } from "./errors/AppError";
import { arredondar } from "./dinheiro";

export const VALOR_DE_CADA_PONTO = 0.1;
export const LIMITE_DESCONTO_FIDELIDADE = 0.3;

// Regra simples: a cada R$ 10,00 pagos, o cliente ganha 1 ponto.
export function calcularPontosGanhos(total: number): number {
  return Math.floor(total / 10);
}

export function calcularDescontoFidelidade(
  pontosSolicitados: number,
  saldoDePontos: number,
  subtotal: number
): { pontos: number; desconto: number } {
  if (pontosSolicitados > saldoDePontos) {
    throw new AppError(
      409,
      "PONTOS_INSUFICIENTES",
      "O cliente não possui pontos suficientes para este resgate."
    );
  }

  const limiteDePontos = Math.floor(
    (subtotal * LIMITE_DESCONTO_FIDELIDADE) / VALOR_DE_CADA_PONTO
  );

  if (pontosSolicitados > limiteDePontos) {
    throw new AppError(
      409,
      "LIMITE_DE_RESGATE_EXCEDIDO",
      "O resgate de pontos não pode passar de 30% do subtotal do pedido."
    );
  }

  return {
    pontos: pontosSolicitados,
    desconto: arredondar(pontosSolicitados * VALOR_DE_CADA_PONTO),
  };
}
