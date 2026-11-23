// Arredonda valores em reais para duas casas decimais.
// Exemplo: 10.555 vira 10.56.
export function arredondar(valor: number): number {
  return Math.round((valor + Number.EPSILON) * 100) / 100;
}

export function converterParaNumero(valor: unknown): number {
  return Number(valor);
}
