// Testes de integração do fluxo principal da API.
//
// Como rodar:
//   1. npm run db:migrate
//   2. npm run db:seed
//   3. npm run dev          (em outro terminal)
//   4. npm test
//
// Os testes usam a API de verdade, com banco PostgreSQL.
// Eles cobrem cenários positivos e negativos do trabalho.

import assert from "node:assert/strict";
import { after, before, describe, it } from "node:test";

const BASE_URL = process.env.API_URL ?? "http://localhost:3000";

const estado = {
  tokens: {
    cliente: "",
    atendente: "",
    cozinha: "",
    gerente: "",
    cliente2: "",
  },
  clienteId: 0,
  produtoId: 0,
  pedidoAprovadoId: 0,
  pedidoRecusadoId: 0,
  pedidoCancelarId: 0,
  produtosExtras: [],
};

async function chamar(metodo, caminho, opcoes = {}) {
  const cabecalhos = {
    ...(opcoes.body ? { "Content-Type": "application/json" } : {}),
    ...(opcoes.token ? { Authorization: `Bearer ${opcoes.token}` } : {}),
    ...(opcoes.headers ?? {}),
  };

  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    method: metodo,
    headers: cabecalhos,
    body: opcoes.body ? JSON.stringify(opcoes.body) : undefined,
  });

  const texto = await resposta.text();
  let dados = null;

  if (texto) {
    try {
      dados = JSON.parse(texto);
    } catch {
      dados = texto;
    }
  }

  return { status: resposta.status, dados };
}

async function login(email, senha) {
  const resposta = await chamar("POST", "/auth/login", {
    body: { email, senha },
  });

  assert.equal(resposta.status, 200, `Login deveria funcionar para ${email}`);
  return resposta.dados.accessToken;
}

// Percorre todas as páginas do estoque da unidade 1. Cada execução dos testes
// cria produtos novos, então o produto procurado pode não estar na página 1.
async function buscarEstoqueDoProduto(token, produtoId) {
  for (let page = 1; ; page++) {
    const resposta = await chamar(
      "GET",
      `/unidades/1/estoque?page=${page}&limit=100`,
      { token }
    );
    assert.equal(resposta.status, 200);

    const item = resposta.dados.data.find(
      (estoque) => estoque.produtoId === produtoId
    );
    if (item) {
      return item.quantidade;
    }

    if (page >= resposta.dados.paginacao.totalPaginas) {
      assert.fail("Produto de teste deveria existir no estoque da unidade 1");
    }
  }
}

function dadosDoPedido(quantidade, extras = {}) {
  return {
    unidadeId: 1,
    canalPedido: "APP",
    formaPagamento: "MOCK",
    itens: [{ produtoId: estado.produtoId, quantidade }],
    ...extras,
  };
}

before(async () => {
  const saude = await chamar("GET", "/health");

  if (saude.status !== 200) {
    throw new Error(
      `A API não respondeu em ${BASE_URL}. Rode "npm run dev" antes dos testes.`
    );
  }

  estado.tokens.cliente = await login("cliente@raizes.com", "Cliente@123");
  estado.tokens.atendente = await login("atendente@raizes.com", "Atendente@123");
  estado.tokens.cozinha = await login("cozinha@raizes.com", "Cozinha@123");
  estado.tokens.gerente = await login("gerente@raizes.com", "Gerente@123");

  const perfil = await chamar("GET", "/usuarios/me", {
    token: estado.tokens.cliente,
  });
  estado.clienteId = perfil.dados.id;

  // Cria um produto exclusivo para os testes, para não depender do seed.
  const produto = await chamar("POST", "/produtos", {
    token: estado.tokens.gerente,
    body: {
      nome: `Produto de Teste ${Date.now()}`,
      descricao: "Produto criado pelos testes automatizados.",
      preco: 10,
    },
  });

  assert.equal(produto.status, 201);
  estado.produtoId = produto.dados.id;

  const entrada = await chamar(
    "POST",
    "/unidades/1/estoque/movimentacoes",
    {
      token: estado.tokens.gerente,
      body: {
        produtoId: estado.produtoId,
        tipo: "ENTRADA",
        quantidade: 1000,
        motivo: "Preparação dos testes automatizados",
      },
    }
  );

  assert.equal(entrada.status, 201);
});

after(async () => {
  // Ao final, desativa os produtos criados para não sujar as listagens.
  const produtosParaDesativar = [
    estado.produtoId,
    ...estado.produtosExtras,
  ].filter((id) => id > 0);

  for (const id of produtosParaDesativar) {
    await chamar("DELETE", `/produtos/${id}`, {
      token: estado.tokens.gerente,
    });
  }
});

describe("Autenticação", () => {
  it("01 (positivo) - health check responde 200", async () => {
    const resposta = await chamar("GET", "/health");

    assert.equal(resposta.status, 200);
    assert.equal(resposta.dados.status, "ok");
  });

  it("02 (positivo) - login do cliente devolve token e não expõe senha", async () => {
    const resposta = await chamar("POST", "/auth/login", {
      body: { email: "cliente@raizes.com", senha: "Cliente@123" },
    });

    assert.equal(resposta.status, 200);
    assert.ok(resposta.dados.accessToken);
    assert.equal(resposta.dados.tokenType, "Bearer");
    assert.equal(resposta.dados.user.email, "cliente@raizes.com");
    assert.equal(resposta.dados.user.senhaHash, undefined);
  });

  it("03 (negativo) - login com senha errada devolve 401 CREDENCIAIS_INVALIDAS", async () => {
    const resposta = await chamar("POST", "/auth/login", {
      body: { email: "cliente@raizes.com", senha: "senha-errada" },
    });

    assert.equal(resposta.status, 401);
    assert.equal(resposta.dados.error, "CREDENCIAIS_INVALIDAS");
    assert.deepEqual(Object.keys(resposta.dados).sort(), [
      "details",
      "error",
      "message",
      "path",
      "timestamp",
    ]);
  });

  it("04 (negativo) - cadastro sem consentimento LGPD devolve 422", async () => {
    const resposta = await chamar("POST", "/auth/register", {
      body: {
        nome: "Cliente Sem Consentimento",
        email: `sem-lgpd-${Date.now()}@teste.com`,
        senha: "Senha@123",
        consentimentoLgpd: false,
        consentimentoFidelidade: false,
      },
    });

    assert.equal(resposta.status, 422);
    assert.equal(resposta.dados.error, "CONSENTIMENTO_LGPD_OBRIGATORIO");
  });

  it("05 (positivo) - cadastro com LGPD cria cliente e permite login", async () => {
    const email = `cliente2-${Date.now()}@teste.com`;

    const cadastro = await chamar("POST", "/auth/register", {
      body: {
        nome: "Segundo Cliente",
        email,
        senha: "Senha@123",
        consentimentoLgpd: true,
        consentimentoFidelidade: true,
      },
    });

    assert.equal(cadastro.status, 201);
    assert.equal(cadastro.dados.senhaHash, undefined);

    estado.tokens.cliente2 = await login(email, "Senha@123");
    assert.ok(estado.tokens.cliente2);
  });
});

describe("Unidades, produtos e estoque", () => {
  it("06 (positivo) - lista unidades ativas", async () => {
    const resposta = await chamar("GET", "/unidades");

    assert.equal(resposta.status, 200);
    assert.ok(Array.isArray(resposta.dados.data));
    assert.ok(resposta.dados.data.length >= 3);
  });

  it("07 (positivo) - lista produtos da unidade com saldo", async () => {
    const resposta = await chamar("GET", "/unidades/1/produtos");

    assert.equal(resposta.status, 200);
    assert.ok(Array.isArray(resposta.dados.data));

    const item = resposta.dados.data.find(
      (produto) => produto.produtoId === estado.produtoId
    );
    assert.ok(item);
    assert.equal(item.quantidadeDisponivel, 1000);
  });

  it("08 (negativo) - saída maior que o saldo devolve 409 ESTOQUE_INSUFICIENTE", async () => {
    const resposta = await chamar(
      "POST",
      "/unidades/1/estoque/movimentacoes",
      {
        token: estado.tokens.atendente,
        body: {
          produtoId: estado.produtoId,
          tipo: "SAIDA",
          quantidade: 999999,
          motivo: "Teste de estoque insuficiente",
        },
      }
    );

    assert.equal(resposta.status, 409);
    assert.equal(resposta.dados.error, "ESTOQUE_INSUFICIENTE");
  });

  it("09 (positivo) - entrada de estoque é registrada e soma no saldo", async () => {
    const antes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const resposta = await chamar(
      "POST",
      "/unidades/1/estoque/movimentacoes",
      {
        token: estado.tokens.atendente,
        body: {
          produtoId: estado.produtoId,
          tipo: "ENTRADA",
          quantidade: 5,
          motivo: "Reposição para teste",
        },
      }
    );

    assert.equal(resposta.status, 201);
    assert.equal(resposta.dados.tipo, "ENTRADA");
    assert.equal(resposta.dados.saldoAtual, antes + 5);
  });
});

describe("Pedidos e pagamento simulado", () => {
  it("10 (positivo) - cria pedido APP aprovado, baixa estoque e credita pontos", async () => {
    const estoqueAntes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      headers: { "Idempotency-Key": `pedido-teste-${Date.now()}` },
      body: dadosDoPedido(2),
    });

    assert.equal(resposta.status, 201);
    assert.equal(resposta.dados.canalPedido, "APP");
    assert.equal(resposta.dados.status, "CONFIRMADO");
    assert.equal(resposta.dados.pagamento.status, "APROVADO");
    assert.equal(resposta.dados.total, 20);

    estado.pedidoAprovadoId = resposta.dados.id;

    const estoqueDepois = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    assert.equal(estoqueDepois, estoqueAntes - 2);

    const saldo = await chamar("GET", "/fidelidade/saldo", {
      token: estado.tokens.cliente,
    });

    assert.equal(saldo.status, 200);
    assert.ok(saldo.dados.pontos >= 2);
  });

  it("11 (positivo) - mesma Idempotency-Key devolve o mesmo pedido", async () => {
    const chave = `idempotencia-${Date.now()}`;

    const primeira = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      headers: { "Idempotency-Key": chave },
      body: dadosDoPedido(1),
    });

    const segunda = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      headers: { "Idempotency-Key": chave },
      body: dadosDoPedido(1),
    });

    assert.equal(primeira.status, 201);
    assert.equal(segunda.status, 201);
    assert.equal(segunda.dados.id, primeira.dados.id);
  });

  it("12 (positivo) - filtra pedidos por canalPedido", async () => {
    const resposta = await chamar(
      "GET",
      "/pedidos?canalPedido=APP&page=1&limit=100",
      { token: estado.tokens.atendente }
    );

    assert.equal(resposta.status, 200);
    assert.ok(resposta.dados.data.length >= 1);
    assert.ok(
      resposta.dados.data.every((pedido) => pedido.canalPedido === "APP")
    );
  });

  it("13 (negativo) - canalPedido inválido devolve 400 DADOS_INVALIDOS", async () => {
    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: {
        unidadeId: 1,
        canalPedido: "FAX",
        itens: [{ produtoId: estado.produtoId, quantidade: 1 }],
      },
    });

    assert.equal(resposta.status, 400);
    assert.equal(resposta.dados.error, "DADOS_INVALIDOS");
    assert.ok(Array.isArray(resposta.dados.details));
  });

  it("14 (negativo) - pedido com estoque insuficiente devolve 409 e não baixa estoque", async () => {
    const estoqueAntes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: dadosDoPedido(999999),
    });

    assert.equal(resposta.status, 409);
    assert.equal(resposta.dados.error, "ESTOQUE_INSUFICIENTE");

    const estoqueDepois = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    assert.equal(estoqueDepois, estoqueAntes);
  });

  it("15 (positivo) - pagamento recusado deixa o pedido como PAGAMENTO_RECUSADO", async () => {
    const estoqueAntes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: dadosDoPedido(1, {
        canalPedido: "WEB",
        simularPagamento: "RECUSADO",
      }),
    });

    assert.equal(resposta.status, 201);
    assert.equal(resposta.dados.status, "PAGAMENTO_RECUSADO");
    assert.equal(resposta.dados.pagamento.status, "RECUSADO");

    estado.pedidoRecusadoId = resposta.dados.id;

    const estoqueDepois = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    assert.equal(estoqueDepois, estoqueAntes);
  });

  it("16 (positivo) - repete o pagamento recusado e confirma o pedido", async () => {
    const resposta = await chamar(
      "POST",
      `/pedidos/${estado.pedidoRecusadoId}/pagamento`,
      {
        token: estado.tokens.cliente,
        body: { simular: "APROVADO" },
      }
    );

    assert.equal(resposta.status, 200);
    assert.equal(resposta.dados.status, "CONFIRMADO");
    assert.equal(resposta.dados.pagamento.status, "APROVADO");
  });

  it("17 (positivo) - cozinha prepara, marca pronto e atendente entrega", async () => {
    const preparo = await chamar(
      "PATCH",
      `/pedidos/${estado.pedidoAprovadoId}/status`,
      {
        token: estado.tokens.cozinha,
        body: { status: "EM_PREPARO" },
      }
    );
    assert.equal(preparo.status, 200);
    assert.equal(preparo.dados.status, "EM_PREPARO");

    const pronto = await chamar(
      "PATCH",
      `/pedidos/${estado.pedidoAprovadoId}/status`,
      {
        token: estado.tokens.cozinha,
        body: { status: "PRONTO" },
      }
    );
    assert.equal(pronto.status, 200);
    assert.equal(pronto.dados.status, "PRONTO");

    const entrega = await chamar(
      "PATCH",
      `/pedidos/${estado.pedidoAprovadoId}/status`,
      {
        token: estado.tokens.atendente,
        body: { status: "ENTREGUE" },
      }
    );
    assert.equal(entrega.status, 200);
    assert.equal(entrega.dados.status, "ENTREGUE");
  });

  it("18 (negativo) - transição inválida de ENTREGUE para EM_PREPARO devolve 409", async () => {
    const resposta = await chamar(
      "PATCH",
      `/pedidos/${estado.pedidoAprovadoId}/status`,
      {
        token: estado.tokens.cozinha,
        body: { status: "EM_PREPARO" },
      }
    );

    assert.equal(resposta.status, 409);
    assert.equal(resposta.dados.error, "TRANSICAO_STATUS_INVALIDA");
  });

  it("19 (negativo) - cliente não pode consultar pedido de outro cliente", async () => {
    const resposta = await chamar(
      "GET",
      `/pedidos/${estado.pedidoAprovadoId}`,
      { token: estado.tokens.cliente2 }
    );

    assert.equal(resposta.status, 403);
    assert.equal(resposta.dados.error, "SEM_PERMISSAO");
  });

  it("20 (negativo) - pedido inexistente devolve 404", async () => {
    const resposta = await chamar("GET", "/pedidos/999999", {
      token: estado.tokens.gerente,
    });

    assert.equal(resposta.status, 404);
    assert.equal(resposta.dados.error, "PEDIDO_NAO_ENCONTRADO");
  });

  it("21 (negativo) - id de pedido inválido devolve 400", async () => {
    const resposta = await chamar("GET", "/pedidos/abc", {
      token: estado.tokens.gerente,
    });

    assert.equal(resposta.status, 400);
    assert.equal(resposta.dados.error, "PARAMETRO_INVALIDO");
  });

  it("22 (positivo) - gerente cancela pedido e estoque é devolvido", async () => {
    const estoqueAntes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const criado = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: dadosDoPedido(3, { canalPedido: "TOTEM" }),
    });

    assert.equal(criado.status, 201);
    estado.pedidoCancelarId = criado.dados.id;

    const estoqueComPedido = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );
    assert.equal(estoqueComPedido, estoqueAntes - 3);

    const cancelado = await chamar(
      "PATCH",
      `/pedidos/${estado.pedidoCancelarId}/status`,
      {
        token: estado.tokens.gerente,
        body: { status: "CANCELADO" },
      }
    );

    assert.equal(cancelado.status, 200);
    assert.equal(cancelado.dados.status, "CANCELADO");

    const estoqueDepois = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );
    assert.equal(estoqueDepois, estoqueAntes);
  });
});

describe("Segurança, LGPD e auditoria", () => {
  it("23 (negativo) - rota protegida sem token devolve 401", async () => {
    const resposta = await chamar("GET", "/pedidos");

    assert.equal(resposta.status, 401);
    assert.equal(resposta.dados.error, "NAO_AUTENTICADO");
  });

  it("24 (negativo) - cliente não acessa a auditoria (403)", async () => {
    const resposta = await chamar("GET", "/auditoria", {
      token: estado.tokens.cliente,
    });

    assert.equal(resposta.status, 403);
    assert.equal(resposta.dados.error, "SEM_PERMISSAO");
  });

  it("25 (positivo) - gerente consulta auditoria e encontra eventos do fluxo", async () => {
    const resposta = await chamar("GET", "/auditoria?page=1&limit=100", {
      token: estado.tokens.gerente,
    });

    assert.equal(resposta.status, 200);
    assert.ok(Array.isArray(resposta.dados.data));

    const acoes = resposta.dados.data.map((log) => log.acao);
    assert.ok(acoes.includes("PEDIDO_CRIADO"));
    assert.ok(acoes.includes("PAGAMENTO_APROVADO"));
    assert.ok(acoes.includes("PAGAMENTO_RECUSADO"));
    assert.ok(acoes.includes("STATUS_PEDIDO_ALTERADO"));
    assert.ok(acoes.includes("ESTOQUE_MOVIDO"));
  });

  it("26 (positivo) - histórico de fidelidade do cliente tem registros", async () => {
    const resposta = await chamar("GET", "/fidelidade/historico", {
      token: estado.tokens.cliente,
    });

    assert.equal(resposta.status, 200);
    assert.ok(Array.isArray(resposta.dados.data));
    assert.ok(resposta.dados.data.length >= 1);
  });
});

describe("Contrato da API, paginação e aliases", () => {
  it("27 (negativo) - canalPedido ausente devolve 400", async () => {
    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: {
        unidadeId: 1,
        itens: [{ produtoId: estado.produtoId, quantidade: 1 }],
      },
    });

    assert.equal(resposta.status, 400);
    assert.equal(resposta.dados.error, "DADOS_INVALIDOS");
    assert.ok(
      resposta.dados.details.some((detalhe) => detalhe.field === "canalPedido")
    );
  });

  it("28 (negativo) - quantidade negativa devolve 400", async () => {
    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: dadosDoPedido(-1),
    });

    assert.equal(resposta.status, 400);
    assert.equal(resposta.dados.error, "DADOS_INVALIDOS");
  });

  it("29 (negativo) - produto inexistente no pedido devolve 404", async () => {
    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: {
        unidadeId: 1,
        canalPedido: "BALCAO",
        itens: [{ produtoId: 999999, quantidade: 1 }],
      },
    });

    assert.equal(resposta.status, 404);
    assert.equal(resposta.dados.error, "PRODUTO_NAO_ENCONTRADO");
  });

  it("30 (negativo) - unidade inexistente no pedido devolve 404", async () => {
    const resposta = await chamar("POST", "/pedidos", {
      token: estado.tokens.cliente,
      body: {
        unidadeId: 999999,
        canalPedido: "BALCAO",
        itens: [{ produtoId: estado.produtoId, quantidade: 1 }],
      },
    });

    assert.equal(resposta.status, 404);
    assert.equal(resposta.dados.error, "UNIDADE_NAO_ENCONTRADA");
  });

  it("31 (positivo) - listagens respondem com paginação", async () => {
    const unidades = await chamar("GET", "/unidades?page=1&limit=2");
    const produtos = await chamar("GET", "/produtos?page=1&limit=2");
    const estoque = await chamar("GET", "/unidades/1/estoque?page=1&limit=2", {
      token: estado.tokens.atendente,
    });

    for (const resposta of [unidades, produtos, estoque]) {
      assert.equal(resposta.status, 200);
      assert.ok(Array.isArray(resposta.dados.data));
      assert.ok(resposta.dados.paginacao);
      assert.equal(resposta.dados.paginacao.page, 1);
      assert.equal(resposta.dados.paginacao.limit, 2);
    }
  });

  it("32 (positivo) - aliases /estoque e /pagamentos funcionam", async () => {
    const estoque = await chamar("GET", "/estoque?unidadeId=1", {
      token: estado.tokens.atendente,
    });
    assert.equal(estoque.status, 200);
    assert.ok(estoque.dados.paginacao);

    const movimentacao = await chamar("POST", "/estoque/movimentacoes", {
      token: estado.tokens.atendente,
      body: {
        unidadeId: 1,
        produtoId: estado.produtoId,
        tipo: "ENTRADA",
        quantidade: 1,
        motivo: "Teste do alias /estoque",
      },
    });
    assert.equal(movimentacao.status, 201);

    const pagamento = await chamar(
      "GET",
      `/pagamentos/${estado.pedidoAprovadoId}`,
      { token: estado.tokens.cliente }
    );
    assert.equal(pagamento.status, 200);
    assert.equal(pagamento.dados.status, "APROVADO");
  });
});

describe("Concorrência, duplicidade e pontos", () => {
  it("33 (negativo) - produto com nome repetido devolve 409 REGISTRO_DUPLICADO", async () => {
    const nome = `Produto Duplicado ${Date.now()}`;

    const primeira = await chamar("POST", "/produtos", {
      token: estado.tokens.gerente,
      body: { nome, preco: 10 },
    });
    assert.equal(primeira.status, 201);
    estado.produtosExtras.push(primeira.dados.id);

    const segunda = await chamar("POST", "/produtos", {
      token: estado.tokens.gerente,
      body: { nome, preco: 12 },
    });

    assert.equal(segunda.status, 409);
    assert.equal(segunda.dados.error, "REGISTRO_DUPLICADO");
  });

  it("34 (positivo) - requisições concorrentes com a mesma Idempotency-Key geram um pedido só", async () => {
    const chave = `concorrencia-${Date.now()}`;
    const estoqueAntes = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );

    const respostas = await Promise.all(
      Array.from({ length: 5 }, () =>
        chamar("POST", "/pedidos", {
          token: estado.tokens.cliente,
          headers: { "Idempotency-Key": chave },
          body: dadosDoPedido(2),
        })
      )
    );

    assert.ok(
      respostas.every((resposta) => resposta.status === 201),
      "Todas as requisições devem devolver o pedido já criado"
    );

    const ids = new Set(respostas.map((resposta) => resposta.dados.id));
    assert.equal(ids.size, 1, "Apenas um pedido deve existir");

    const estoqueDepois = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      estado.produtoId
    );
    assert.equal(estoqueDepois, estoqueAntes - 2);
  });

  it("35 (positivo) - pedidos concorrentes não vendem o mesmo estoque", async () => {
    const nome = `Estoque Concorrente ${Date.now()}`;

    const produto = await chamar("POST", "/produtos", {
      token: estado.tokens.gerente,
      body: { nome, preco: 10 },
    });
    assert.equal(produto.status, 201);
    const produtoId = produto.dados.id;
    estado.produtosExtras.push(produtoId);

    const entrada = await chamar(
      "POST",
      "/unidades/1/estoque/movimentacoes",
      {
        token: estado.tokens.gerente,
        body: {
          produtoId,
          tipo: "ENTRADA",
          quantidade: 5,
          motivo: "Teste de concorrência de estoque",
        },
      }
    );
    assert.equal(entrada.status, 201);

    const respostas = await Promise.all(
      Array.from({ length: 5 }, (_, indice) =>
        chamar("POST", "/pedidos", {
          token: estado.tokens.cliente,
          headers: { "Idempotency-Key": `concorrencia-estoque-${Date.now()}-${indice}` },
          body: {
            unidadeId: 1,
            canalPedido: "APP",
            itens: [{ produtoId, quantidade: 2 }],
          },
        })
      )
    );

    const aprovados = respostas.filter((resposta) => resposta.status === 201);
    const recusados = respostas.filter((resposta) => resposta.status === 409);

    assert.equal(aprovados.length, 2, "Só cabem dois pedidos de 2 unidades");
    assert.equal(recusados.length, 3);
    assert.ok(
      recusados.every(
        (resposta) => resposta.dados.error === "ESTOQUE_INSUFICIENTE"
      )
    );

    const estoqueFinal = await buscarEstoqueDoProduto(
      estado.tokens.atendente,
      produtoId
    );
    assert.equal(estoqueFinal, 1);
  });

  it("36 (negativo) - nova tentativa de pagamento sem pontos devolve 409 PONTOS_INSUFICIENTES", async () => {
    const email = `pontos-${Date.now()}@teste.com`;

    const cadastro = await chamar("POST", "/auth/register", {
      body: {
        nome: "Cliente Com Pontos",
        email,
        senha: "Senha@123",
        consentimentoLgpd: true,
        consentimentoFidelidade: true,
      },
    });
    assert.equal(cadastro.status, 201);

    const token = await login(email, "Senha@123");

    // Pedido aprovado para o cliente ganhar 10 pontos (R$ 100 -> 10 pontos).
    const ganho = await chamar("POST", "/pedidos", {
      token,
      body: {
        unidadeId: 1,
        canalPedido: "APP",
        itens: [{ produtoId: estado.produtoId, quantidade: 10 }],
      },
    });
    assert.equal(ganho.status, 201);

    const saldoInicial = await chamar("GET", "/fidelidade/saldo", { token });
    assert.equal(saldoInicial.dados.pontos, 10);

    // Dois pedidos recusados reservam os mesmos 10 pontos.
    const criarRecusado = () =>
      chamar("POST", "/pedidos", {
        token,
        body: {
          unidadeId: 1,
          canalPedido: "TOTEM",
          itens: [{ produtoId: estado.produtoId, quantidade: 1 }],
          pontosFidelidade: 10,
          simularPagamento: "RECUSADO",
        },
      });

    const primeiro = await criarRecusado();
    const segundo = await criarRecusado();
    assert.equal(primeiro.status, 201);
    assert.equal(segundo.status, 201);
    assert.equal(primeiro.dados.status, "PAGAMENTO_RECUSADO");
    assert.equal(segundo.dados.status, "PAGAMENTO_RECUSADO");

    const primeiraTentativa = await chamar(
      "POST",
      `/pedidos/${primeiro.dados.id}/pagamento`,
      { token, body: { simular: "APROVADO" } }
    );
    assert.equal(primeiraTentativa.status, 200);

    const saldoDepois = await chamar("GET", "/fidelidade/saldo", { token });
    assert.equal(saldoDepois.dados.pontos, 0);

    const segundaTentativa = await chamar(
      "POST",
      `/pedidos/${segundo.dados.id}/pagamento`,
      { token, body: { simular: "APROVADO" } }
    );

    assert.equal(segundaTentativa.status, 409);
    assert.equal(segundaTentativa.dados.error, "PONTOS_INSUFICIENTES");
  });
});
