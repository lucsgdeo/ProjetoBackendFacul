// Documentação OpenAPI da API.
// Fica em um arquivo TypeScript para o swagger-ui-express conseguir carregar
// sem precisar ler JSON do disco em tempo de execução.

const erroSchema = {
  type: "object",
  properties: {
    error: { type: "string", example: "ESTOQUE_INSUFICIENTE" },
    message: {
      type: "string",
      example: "Não há quantidade suficiente para um ou mais itens.",
    },
    details: {
      type: "array",
      items: {
        type: "object",
        properties: {
          field: { type: "string", example: "itens[0].quantidade" },
          issue: { type: "string", example: "Disponível: 2" },
        },
      },
    },
    timestamp: {
      type: "string",
      format: "date-time",
      example: "2026-11-22T12:00:00.000Z",
    },
    path: { type: "string", example: "/pedidos" },
  },
} as const;

const respostaErro = (descricao: string) => ({
  description: descricao,
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/Erro" },
    },
  },
});

const parametrosPaginacao = [
  {
    name: "page",
    in: "query",
    description: "Número da página (começa em 1).",
    schema: { type: "integer", default: 1 },
  },
  {
    name: "limit",
    in: "query",
    description: "Quantidade de itens por página (máximo 100).",
    schema: { type: "integer", default: 10, maximum: 100 },
  },
];

const parametroId = (nome: string, descricao: string) => ({
  name: nome,
  in: "path",
  required: true,
  description: descricao,
  schema: { type: "integer", example: 1 },
});

export const openapi = {
  openapi: "3.0.3",
  info: {
    title: "Raízes do Nordeste - API",
    version: "1.0.0",
    description:
      "API do MVP do projeto Raízes do Nordeste. Fluxo principal: criação de pedido, pagamento simulado e atualização de status, com controle de estoque, fidelidade e auditoria.",
  },
  servers: [{ url: "http://localhost:3000", description: "Ambiente local" }],
  tags: [
    { name: "Autenticação" },
    { name: "Usuários" },
    { name: "Unidades" },
    { name: "Produtos" },
    { name: "Estoque" },
    { name: "Pedidos" },
    { name: "Fidelidade" },
    { name: "Auditoria" },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: "http",
        scheme: "bearer",
        bearerFormat: "JWT",
      },
    },
    schemas: {
      Erro: erroSchema,
      Usuario: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          nome: { type: "string", example: "Maria Cliente" },
          email: { type: "string", example: "cliente@raizes.com" },
          role: {
            type: "string",
            enum: ["CLIENTE", "ATENDENTE", "COZINHA", "GERENTE"],
          },
          ativo: { type: "boolean", example: true },
          consentimentoLgpd: { type: "boolean", example: true },
          consentimentoLgpdEm: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
          consentimentoFidelidade: { type: "boolean", example: true },
          pontosFidelidade: { type: "integer", example: 12 },
          criadoEm: { type: "string", format: "date-time" },
          atualizadoEm: { type: "string", format: "date-time" },
        },
      },
      LoginResposta: {
        type: "object",
        properties: {
          accessToken: { type: "string", example: "eyJhbGciOiJIUzI1NiIs..." },
          tokenType: { type: "string", example: "Bearer" },
          expiresIn: { type: "integer", example: 3600 },
          user: { $ref: "#/components/schemas/Usuario" },
        },
      },
      Unidade: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          nome: {
            type: "string",
            example: "Raízes do Nordeste - Recife Centro",
          },
          cidade: { type: "string", example: "Recife" },
          endereco: { type: "string", example: "Rua da Aurora, 100" },
          ativo: { type: "boolean", example: true },
        },
      },
      Produto: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          nome: { type: "string", example: "Tapioca de Carne de Sol" },
          descricao: {
            type: "string",
            nullable: true,
            example: "Tapioca recheada com carne de sol e queijo coalho.",
          },
          preco: { type: "number", example: 24.9 },
          ativo: { type: "boolean", example: true },
        },
      },
      ProdutoDaUnidade: {
        type: "object",
        properties: {
          produtoId: { type: "integer", example: 1 },
          nome: { type: "string", example: "Tapioca de Carne de Sol" },
          descricao: { type: "string", nullable: true },
          preco: { type: "number", example: 24.9 },
          quantidadeDisponivel: { type: "integer", example: 50 },
          disponivel: { type: "boolean", example: true },
        },
      },
      ItemPedido: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          produtoId: { type: "integer", example: 1 },
          nomeProduto: { type: "string", example: "Tapioca de Carne de Sol" },
          quantidade: { type: "integer", example: 2 },
          precoUnitario: { type: "number", example: 24.9 },
          percentualDesconto: { type: "integer", example: 10 },
          subtotal: { type: "number", example: 44.82 },
        },
      },
      Pagamento: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          status: {
            type: "string",
            enum: ["PENDENTE", "APROVADO", "RECUSADO"],
          },
          valor: { type: "number", example: 44.82 },
          mensagem: {
            type: "string",
            example: "Pagamento aprovado pela simulação.",
          },
          transacaoId: { type: "string", example: "MOCK-1700000000000-123" },
          criadoEm: { type: "string", format: "date-time" },
          atualizadoEm: { type: "string", format: "date-time" },
        },
      },
      Pedido: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          clienteId: { type: "integer", example: 1 },
          unidadeId: { type: "integer", example: 1 },
          canalPedido: {
            type: "string",
            enum: ["APP", "TOTEM", "BALCAO", "PICKUP", "WEB"],
          },
          status: {
            type: "string",
            enum: [
              "AGUARDANDO_PAGAMENTO",
              "CONFIRMADO",
              "EM_PREPARO",
              "PRONTO",
              "ENTREGUE",
              "CANCELADO",
              "PAGAMENTO_RECUSADO",
            ],
          },
          formaPagamento: {
            type: "string",
            enum: ["MOCK", "PIX", "CARTAO", "DINHEIRO"],
          },
          subtotal: { type: "number", example: 49.8 },
          descontoPromocao: { type: "number", example: 4.98 },
          descontoFidelidade: { type: "number", example: 0 },
          total: { type: "number", example: 44.82 },
          pontosUtilizados: { type: "integer", example: 0 },
          observacao: { type: "string", nullable: true },
          criadoEm: { type: "string", format: "date-time" },
          atualizadoEm: { type: "string", format: "date-time" },
          cliente: {
            type: "object",
            properties: {
              id: { type: "integer" },
              nome: { type: "string" },
              email: { type: "string" },
            },
          },
          unidade: { $ref: "#/components/schemas/Unidade" },
          itens: {
            type: "array",
            items: { $ref: "#/components/schemas/ItemPedido" },
          },
          pagamento: {
            nullable: true,
            allOf: [{ $ref: "#/components/schemas/Pagamento" }],
          },
        },
      },
      CriarPedido: {
        type: "object",
        required: ["unidadeId", "canalPedido", "itens"],
        properties: {
          clienteId: {
            type: "integer",
            description:
              "Obrigatório para ATENDENTE/GERENTE. O CLIENTE sempre usa o próprio id.",
          },
          unidadeId: { type: "integer", example: 1 },
          canalPedido: {
            type: "string",
            enum: ["APP", "TOTEM", "BALCAO", "PICKUP", "WEB"],
            example: "APP",
          },
          formaPagamento: {
            type: "string",
            enum: ["MOCK", "PIX", "CARTAO", "DINHEIRO"],
            default: "MOCK",
          },
          itens: {
            type: "array",
            minItems: 1,
            items: {
              type: "object",
              required: ["produtoId", "quantidade"],
              properties: {
                produtoId: { type: "integer", example: 1 },
                quantidade: { type: "integer", example: 2 },
              },
            },
          },
          pontosFidelidade: {
            type: "integer",
            default: 0,
            description: "Pontos que o cliente deseja usar neste pedido.",
          },
          simularPagamento: {
            type: "string",
            enum: ["APROVADO", "RECUSADO"],
            default: "APROVADO",
            description: "Permite simular a recusa do gateway de pagamento.",
          },
          observacao: { type: "string", maxLength: 500 },
        },
      },
      Paginacao: {
        type: "object",
        properties: {
          page: { type: "integer", example: 1 },
          limit: { type: "integer", example: 10 },
          total: { type: "integer", example: 25 },
          totalPaginas: { type: "integer", example: 3 },
        },
      },
      MovimentacaoEstoque: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          unidadeId: { type: "integer", example: 1 },
          produtoId: { type: "integer", example: 1 },
          tipo: { type: "string", enum: ["ENTRADA", "SAIDA"] },
          quantidade: { type: "integer", example: 10 },
          motivo: { type: "string", example: "Reposição do estoque" },
          saldoAtual: { type: "integer", example: 60 },
          criadoEm: { type: "string", format: "date-time" },
        },
      },
      SaldoFidelidade: {
        type: "object",
        properties: {
          clienteId: { type: "integer", example: 1 },
          pontos: { type: "integer", example: 12 },
          consentimentoFidelidade: { type: "boolean", example: true },
          mensagem: { type: "string" },
        },
      },
      LogAuditoria: {
        type: "object",
        properties: {
          id: { type: "integer", example: 1 },
          usuarioId: { type: "integer", nullable: true, example: 1 },
          acao: { type: "string", example: "PEDIDO_CRIADO" },
          entidade: { type: "string", example: "Pedido" },
          entidadeId: { type: "string", nullable: true, example: "1" },
          detalhes: { type: "object", nullable: true },
          ip: { type: "string", nullable: true },
          criadoEm: { type: "string", format: "date-time" },
          usuario: {
            type: "object",
            nullable: true,
            properties: {
              id: { type: "integer" },
              nome: { type: "string" },
              email: { type: "string" },
            },
          },
        },
      },
    },
  },
  paths: {
    "/health": {
      get: {
        tags: ["Autenticação"],
        summary: "Verifica se a API está no ar",
        responses: {
          "200": {
            description: "API funcionando",
            content: {
              "application/json": {
                example: { status: "ok", servico: "raizes-do-nordeste-api" },
              },
            },
          },
        },
      },
    },
    "/auth/register": {
      post: {
        tags: ["Autenticação"],
        summary: "Cadastra um cliente",
        description:
          "O consentimento LGPD é obrigatório. A senha é gravada apenas como hash bcrypt.",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "email", "senha", "consentimentoLgpd"],
                properties: {
                  nome: { type: "string", example: "Maria Cliente" },
                  email: { type: "string", example: "maria@exemplo.com" },
                  senha: { type: "string", minLength: 8, example: "Senha@123" },
                  consentimentoLgpd: { type: "boolean", example: true },
                  consentimentoFidelidade: {
                    type: "boolean",
                    default: false,
                    example: true,
                  },
                },
              },
              example: {
                nome: "Maria Cliente",
                email: "maria@exemplo.com",
                senha: "Senha@123",
                consentimentoLgpd: true,
                consentimentoFidelidade: true,
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Cliente cadastrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Usuario" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "409": respostaErro("E-mail já cadastrado"),
          "422": respostaErro("Consentimento LGPD não informado"),
        },
      },
    },
    "/auth/login": {
      post: {
        tags: ["Autenticação"],
        summary: "Autentica e devolve o token JWT",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["email", "senha"],
                properties: {
                  email: { type: "string", example: "cliente@raizes.com" },
                  senha: { type: "string", example: "Cliente@123" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Login realizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/LoginResposta" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Credenciais inválidas"),
        },
      },
    },
    "/usuarios/me": {
      get: {
        tags: ["Usuários"],
        summary: "Consulta o próprio perfil",
        security: [{ bearerAuth: [] }],
        responses: {
          "200": {
            description: "Perfil do usuário autenticado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Usuario" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
        },
      },
    },
    "/usuarios/me/consentimento": {
      patch: {
        tags: ["Usuários"],
        summary: "Atualiza os consentimentos LGPD e de fidelidade",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["consentimentoLgpd", "consentimentoFidelidade"],
                properties: {
                  consentimentoLgpd: { type: "boolean", example: true },
                  consentimentoFidelidade: { type: "boolean", example: false },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Consentimentos atualizados",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Usuario" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
        },
      },
    },
    "/unidades": {
      get: {
        tags: ["Unidades"],
        summary: "Lista as unidades ativas (paginado)",
        parameters: parametrosPaginacao,
        responses: {
          "200": {
            description: "Lista de unidades",
            content: {
              "application/json": {
                example: {
                  data: [
                    {
                      id: 1,
                      nome: "Raízes do Nordeste - Recife Centro",
                      cidade: "Recife",
                      endereco: "Rua da Aurora, 100",
                      ativo: true,
                    },
                  ],
                  paginacao: {
                    page: 1,
                    limit: 10,
                    total: 3,
                    totalPaginas: 1,
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Unidades"],
        summary: "Cria uma unidade (GERENTE)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "cidade", "endereco"],
                properties: {
                  nome: { type: "string" },
                  cidade: { type: "string" },
                  endereco: { type: "string" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Unidade criada",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Unidade" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
        },
      },
    },
    "/unidades/{id}": {
      get: {
        tags: ["Unidades"],
        summary: "Busca uma unidade pelo id",
        parameters: [parametroId("id", "Id da unidade")],
        responses: {
          "200": {
            description: "Unidade encontrada",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Unidade" },
              },
            },
          },
          "400": respostaErro("Id inválido"),
          "404": respostaErro("Unidade não encontrada"),
        },
      },
    },
    "/unidades/{id}/produtos": {
      get: {
        tags: ["Unidades"],
        summary: "Lista produtos e saldo da unidade (paginado)",
        parameters: [parametroId("id", "Id da unidade"), ...parametrosPaginacao],
        responses: {
          "200": {
            description: "Produtos disponíveis na unidade",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        $ref: "#/components/schemas/ProdutoDaUnidade",
                      },
                    },
                    paginacao: { $ref: "#/components/schemas/Paginacao" },
                  },
                },
              },
            },
          },
          "404": respostaErro("Unidade não encontrada"),
        },
      },
    },
    "/unidades/{id}/estoque": {
      get: {
        tags: ["Estoque"],
        summary: "Consulta o estoque da unidade (equipe, paginado)",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id da unidade"), ...parametrosPaginacao],
        responses: {
          "200": {
            description: "Saldo por produto",
            content: {
              "application/json": {
                example: {
                  data: [
                    {
                      produtoId: 1,
                      nome: "Tapioca de Carne de Sol",
                      quantidade: 50,
                      preco: 24.9,
                      atualizadoEm: "2026-11-22T12:00:00.000Z",
                    },
                  ],
                  paginacao: {
                    page: 1,
                    limit: 10,
                    total: 6,
                    totalPaginas: 1,
                  },
                },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Unidade não encontrada"),
        },
      },
    },
    "/unidades/{id}/estoque/movimentacoes": {
      post: {
        tags: ["Estoque"],
        summary: "Registra entrada ou saída de estoque",
        description:
          "Uma saída maior que o saldo é bloqueada com 409 ESTOQUE_INSUFICIENTE.",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id da unidade")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["produtoId", "tipo", "quantidade", "motivo"],
                properties: {
                  produtoId: { type: "integer", example: 1 },
                  tipo: { type: "string", enum: ["ENTRADA", "SAIDA"] },
                  quantidade: { type: "integer", example: 10 },
                  motivo: { type: "string", example: "Reposição do estoque" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Movimentação registrada",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/MovimentacaoEstoque" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Unidade ou produto não encontrado"),
          "409": respostaErro("Estoque insuficiente"),
        },
      },
    },
    "/produtos": {
      get: {
        tags: ["Produtos"],
        summary: "Lista os produtos ativos (paginado)",
        parameters: parametrosPaginacao,
        responses: {
          "200": {
            description: "Lista de produtos",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Produto" },
                    },
                    paginacao: { $ref: "#/components/schemas/Paginacao" },
                  },
                },
              },
            },
          },
        },
      },
      post: {
        tags: ["Produtos"],
        summary: "Cria um produto (GERENTE)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["nome", "preco"],
                properties: {
                  nome: { type: "string", example: "Bolo de Rolo" },
                  descricao: { type: "string", example: "Fatia de bolo de rolo." },
                  preco: { type: "number", example: 14.5 },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Produto criado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Produto" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "409": respostaErro(
            "Produto repetido: já existe produto com este nome (REGISTRO_DUPLICADO)"
          ),
        },
      },
    },
    "/produtos/{id}": {
      get: {
        tags: ["Produtos"],
        summary: "Busca um produto pelo id",
        parameters: [parametroId("id", "Id do produto")],
        responses: {
          "200": {
            description: "Produto encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Produto" },
              },
            },
          },
          "404": respostaErro("Produto não encontrado"),
        },
      },
      patch: {
        tags: ["Produtos"],
        summary: "Atualiza um produto (GERENTE)",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do produto")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  nome: { type: "string" },
                  descricao: { type: "string" },
                  preco: { type: "number" },
                  ativo: { type: "boolean" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Produto atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Produto" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Produto não encontrado"),
          "409": respostaErro(
            "Produto repetido: já existe produto com este nome (REGISTRO_DUPLICADO)"
          ),
        },
      },
      delete: {
        tags: ["Produtos"],
        summary: "Desativa um produto (GERENTE)",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do produto")],
        responses: {
          "204": { description: "Produto desativado, sem corpo de resposta" },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Produto não encontrado"),
        },
      },
    },
    "/pedidos": {
      post: {
        tags: ["Pedidos"],
        summary: "Cria um pedido e processa o pagamento simulado",
        description:
          "Valida unidade, produtos e estoque; calcula promoções e fidelidade; grava o pedido; chama o pagamento mock; atualiza status; baixa o estoque apenas se o pagamento for aprovado. Aceita o cabeçalho Idempotency-Key.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "Idempotency-Key",
            in: "header",
            required: false,
            description:
              "Chave única para evitar pedidos duplicados em caso de reenvio.",
            schema: { type: "string", example: "pedido-123" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/CriarPedido" },
              example: {
                unidadeId: 1,
                canalPedido: "APP",
                formaPagamento: "MOCK",
                itens: [{ produtoId: 1, quantidade: 2 }],
                pontosFidelidade: 0,
                simularPagamento: "APROVADO",
                observacao: "Sem cebola, por favor.",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Pedido criado e pagamento processado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pedido" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão ou cliente de outro usuário"),
          "404": respostaErro("Unidade, produto ou cliente não encontrado"),
          "409": respostaErro(
            "Estoque insuficiente (ESTOQUE_INSUFICIENTE) ou pontos insuficientes (PONTOS_INSUFICIENTES)"
          ),
          "422": respostaErro("Regra de negócio violada"),
        },
      },
      get: {
        tags: ["Pedidos"],
        summary: "Lista pedidos com paginação e filtros",
        description:
          "CLIENTE vê apenas os próprios pedidos. ATENDENTE, COZINHA e GERENTE veem todos.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "canalPedido",
            in: "query",
            schema: {
              type: "string",
              enum: ["APP", "TOTEM", "BALCAO", "PICKUP", "WEB"],
            },
          },
          {
            name: "status",
            in: "query",
            schema: {
              type: "string",
              enum: [
                "AGUARDANDO_PAGAMENTO",
                "CONFIRMADO",
                "EM_PREPARO",
                "PRONTO",
                "ENTREGUE",
                "CANCELADO",
                "PAGAMENTO_RECUSADO",
              ],
            },
          },
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10, maximum: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Pedidos encontrados",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Pedido" },
                    },
                    paginacao: { $ref: "#/components/schemas/Paginacao" },
                  },
                },
              },
            },
          },
          "400": respostaErro("Filtros inválidos"),
          "401": respostaErro("Não autenticado"),
        },
      },
    },
    "/pedidos/{id}": {
      get: {
        tags: ["Pedidos"],
        summary: "Busca um pedido pelo id",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do pedido")],
        responses: {
          "200": {
            description: "Pedido encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pedido" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Pedido de outro cliente"),
          "404": respostaErro("Pedido não encontrado"),
        },
      },
    },
    "/pedidos/{id}/status": {
      patch: {
        tags: ["Pedidos"],
        summary: "Atualiza o status do pedido",
        description:
          "Transições permitidas: CONFIRMADO -> EM_PREPARO -> PRONTO -> ENTREGUE. Cancelamento apenas por GERENTE. Ao cancelar um pedido já confirmado, o estoque é devolvido.",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do pedido")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["status"],
                properties: {
                  status: {
                    type: "string",
                    enum: [
                      "AGUARDANDO_PAGAMENTO",
                      "CONFIRMADO",
                      "EM_PREPARO",
                      "PRONTO",
                      "ENTREGUE",
                      "CANCELADO",
                      "PAGAMENTO_RECUSADO",
                    ],
                  },
                },
              },
              example: { status: "EM_PREPARO" },
            },
          },
        },
        responses: {
          "200": {
            description: "Status atualizado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pedido" },
              },
            },
          },
          "400": respostaErro("Status inválido"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Pedido não encontrado"),
          "409": respostaErro("Transição de status inválida"),
        },
      },
    },
    "/pedidos/{id}/pagamento": {
      post: {
        tags: ["Pedidos"],
        summary: "Tenta pagar novamente um pedido recusado",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do pedido")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  simular: {
                    type: "string",
                    enum: ["APROVADO", "RECUSADO"],
                    default: "APROVADO",
                  },
                },
              },
              example: { simular: "APROVADO" },
            },
          },
        },
        responses: {
          "200": {
            description: "Pagamento processado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pedido" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Pedido de outro cliente"),
          "404": respostaErro("Pedido ou pagamento não encontrado"),
          "409": respostaErro(
            "Conflito: pagamento já aprovado, pedido fora do fluxo, estoque insuficiente ou PONTOS_INSUFICIENTES na nova tentativa"
          ),
        },
      },
      get: {
        tags: ["Pedidos"],
        summary: "Consulta o pagamento do pedido",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("id", "Id do pedido")],
        responses: {
          "200": {
            description: "Pagamento encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pagamento" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Pedido de outro cliente"),
          "404": respostaErro("Pedido ou pagamento não encontrado"),
        },
      },
    },
    "/estoque": {
      get: {
        tags: ["Estoque"],
        summary: "Consulta o saldo de estoque por unidade (equipe, paginado)",
        description:
          "Alias do recurso /unidades/{id}/estoque, com unidadeId como query param.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "unidadeId",
            in: "query",
            required: true,
            description: "Id da unidade.",
            schema: { type: "integer", example: 1 },
          },
          ...parametrosPaginacao,
        ],
        responses: {
          "200": {
            description: "Saldo por produto",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: {
                        type: "object",
                        properties: {
                          produtoId: { type: "integer" },
                          nome: { type: "string" },
                          quantidade: { type: "integer" },
                          preco: { type: "number" },
                          atualizadoEm: { type: "string", format: "date-time" },
                        },
                      },
                    },
                    paginacao: { $ref: "#/components/schemas/Paginacao" },
                  },
                },
              },
            },
          },
          "400": respostaErro("Parâmetro inválido"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Unidade não encontrada"),
        },
      },
    },
    "/estoque/movimentacoes": {
      post: {
        tags: ["Estoque"],
        summary: "Registra entrada ou saída de estoque (unidade no corpo)",
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["unidadeId", "produtoId", "tipo", "quantidade", "motivo"],
                properties: {
                  unidadeId: { type: "integer", example: 1 },
                  produtoId: { type: "integer", example: 1 },
                  tipo: { type: "string", enum: ["ENTRADA", "SAIDA"] },
                  quantidade: { type: "integer", example: 10 },
                  motivo: { type: "string", example: "Reposição do estoque" },
                },
              },
              example: {
                unidadeId: 1,
                produtoId: 1,
                tipo: "ENTRADA",
                quantidade: 10,
                motivo: "Reposição do estoque",
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Movimentação registrada",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/MovimentacaoEstoque" },
              },
            },
          },
          "400": respostaErro("Dados inválidos"),
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
          "404": respostaErro("Unidade ou produto não encontrado"),
          "409": respostaErro("Estoque insuficiente"),
        },
      },
    },
    "/pagamentos/{pedidoId}": {
      post: {
        tags: ["Pedidos"],
        summary: "Tenta pagar novamente um pedido recusado (recurso pagamentos)",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("pedidoId", "Id do pedido")],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  simular: {
                    type: "string",
                    enum: ["APROVADO", "RECUSADO"],
                    default: "APROVADO",
                  },
                },
              },
              example: { simular: "APROVADO" },
            },
          },
        },
        responses: {
          "200": {
            description: "Pagamento processado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pedido" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Pedido de outro cliente"),
          "404": respostaErro("Pedido ou pagamento não encontrado"),
          "409": respostaErro(
            "Conflito: pagamento já aprovado, pedido fora do fluxo, estoque insuficiente ou PONTOS_INSUFICIENTES na nova tentativa"
          ),
        },
      },
      get: {
        tags: ["Pedidos"],
        summary: "Consulta o pagamento de um pedido (recurso pagamentos)",
        security: [{ bearerAuth: [] }],
        parameters: [parametroId("pedidoId", "Id do pedido")],
        responses: {
          "200": {
            description: "Pagamento encontrado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/Pagamento" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Pedido de outro cliente"),
          "404": respostaErro("Pedido ou pagamento não encontrado"),
        },
      },
    },
    "/fidelidade/saldo": {
      get: {
        tags: ["Fidelidade"],
        summary: "Consulta o saldo de pontos",
        description:
          "CLIENTE consulta o próprio saldo. Equipe deve informar clienteId via query.",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "clienteId",
            in: "query",
            required: false,
            description: "Obrigatório para perfis de equipe.",
            schema: { type: "integer", example: 1 },
          },
        ],
        responses: {
          "200": {
            description: "Saldo consultado",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/SaldoFidelidade" },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Cliente tentando acessar outro cliente"),
          "404": respostaErro("Cliente não encontrado"),
          "422": respostaErro("clienteId não informado pela equipe"),
        },
      },
    },
    "/fidelidade/historico": {
      get: {
        tags: ["Fidelidade"],
        summary: "Lista o histórico de pontos (paginado)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "clienteId",
            in: "query",
            required: false,
            schema: { type: "integer", example: 1 },
          },
          ...parametrosPaginacao,
        ],
        responses: {
          "200": {
            description: "Histórico de movimentações",
            content: {
              "application/json": {
                example: {
                  clienteId: 1,
                  data: [
                    {
                      id: 1,
                      clienteId: 1,
                      pedidoId: 1,
                      tipo: "CREDITO",
                      pontos: 4,
                      descricao: "Pontos ganhos no pedido #1",
                      criadoEm: "2026-11-22T12:00:00.000Z",
                    },
                  ],
                  paginacao: {
                    page: 1,
                    limit: 10,
                    total: 1,
                    totalPaginas: 1,
                  },
                },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Cliente tentando acessar outro cliente"),
        },
      },
    },
    "/auditoria": {
      get: {
        tags: ["Auditoria"],
        summary: "Lista os logs de auditoria (GERENTE)",
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: "page",
            in: "query",
            schema: { type: "integer", default: 1 },
          },
          {
            name: "limit",
            in: "query",
            schema: { type: "integer", default: 10, maximum: 100 },
          },
        ],
        responses: {
          "200": {
            description: "Logs de auditoria",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    data: {
                      type: "array",
                      items: { $ref: "#/components/schemas/LogAuditoria" },
                    },
                    paginacao: { $ref: "#/components/schemas/Paginacao" },
                  },
                },
              },
            },
          },
          "401": respostaErro("Não autenticado"),
          "403": respostaErro("Perfil sem permissão"),
        },
      },
    },
  },
};
