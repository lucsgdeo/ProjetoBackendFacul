export type ResultadoPagamentoMock = {
  status: "APROVADO" | "RECUSADO";
  mensagem: string;
  transacaoId: string;
};

// Simula um gateway de pagamento. Em um sistema real, aqui entraria uma
// chamada HTTP para o provedor de pagamento.
export function processarPagamentoMock(
  valor: number,
  simular: "APROVADO" | "RECUSADO"
): ResultadoPagamentoMock {
  const transacaoId = `MOCK-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

  if (simular === "RECUSADO") {
    return {
      status: "RECUSADO",
      mensagem: "Pagamento recusado pela simulação.",
      transacaoId,
    };
  }

  if (valor <= 0) {
    return {
      status: "RECUSADO",
      mensagem: "O valor do pagamento deve ser maior que zero.",
      transacaoId,
    };
  }

  return {
    status: "APROVADO",
    mensagem: "Pagamento aprovado pela simulação.",
    transacaoId,
  };
}
