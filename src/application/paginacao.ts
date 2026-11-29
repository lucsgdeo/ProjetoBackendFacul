export function montarPaginacao(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPaginas: Math.ceil(total / limit),
  };
}

export function paginarLista<T>(
  itens: T[],
  page: number,
  limit: number
) {
  const inicio = (page - 1) * limit;

  return {
    data: itens.slice(inicio, inicio + limit),
    paginacao: montarPaginacao(itens.length, page, limit),
  };
}
