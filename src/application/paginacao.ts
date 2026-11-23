// Monta o bloco de paginação usado por todas as listagens.
export function montarPaginacao(total: number, page: number, limit: number) {
  return {
    page,
    limit,
    total,
    totalPaginas: Math.ceil(total / limit),
  };
}

// Para listas pequenas que já vieram inteiras do banco (unidades e produtos),
// recortamos a página aqui mesmo.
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
