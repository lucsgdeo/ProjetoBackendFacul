# Plano de testes

Os cenários abaixo seguem o formato pedido no enunciado (ID, endpoint,
pré-condição, entrada, saída esperada e evidência).

## Como reproduzir

1. `npm install`
2. `cp .env.example .env` (ajuste `DATABASE_URL`/`JWT_SECRET` se necessário)
3. `npm run db:migrate`
4. `npm run db:seed`
5. `npm run dev` em um terminal separado
6. `npm test` em outro terminal

Ou importe
[`postman/raizes-do-nordeste.postman_collection.json`](../postman/raizes-do-nordeste.postman_collection.json)
e execute as pastas **em ordem** (Auth → Preparação → Pedidos → Pagamento
recusado → Estoque → Cenários negativos → Auditoria → Paginação/aliases →
Produto duplicado → Pontos insuficientes). Os
tokens e ids são preenchidos automaticamente pelas variáveis da coleção.

Usuários do seed: `cliente@raizes.com`, `atendente@raizes.com`,
`cozinha@raizes.com`, `gerente@raizes.com` (senhas terminam em `@123`).

## Cenários

| ID | Cenário | Endpoint | Pré-condição | Entrada | Esperado (status + resposta) | Evidência |
| --- | --- | --- | --- | --- | --- | --- |
| T01 | Health check | `GET /health` | API rodando | — | `200`, `status: "ok"` | `tests/api.test.mjs #01` |
| T02 | Login válido | `POST /auth/login` | Seed aplicado | `{email, senha}` do cliente | `200`, `accessToken`, `user` sem `senhaHash` | Coleção: **Login cliente** |
| T03 | Login com senha errada | `POST /auth/login` | Seed aplicado | senha incorreta | `401`, `error: CREDENCIAIS_INVALIDAS` | Coleção: **Login inválido (negativo - 401)** |
| T04 | Cadastro sem LGPD | `POST /auth/register` | Nenhuma | `consentimentoLgpd: false` | `422`, `CONSENTIMENTO_LGPD_OBRIGATORIO` | Coleção: **Cadastro sem consentimento LGPD** |
| T05 | Cadastro com LGPD | `POST /auth/register` | Nenhuma | dados + `consentimentoLgpd: true` | `201`, cliente sem `senhaHash`; login depois dá `200` | `tests/api.test.mjs #05` |
| T06 | Listar unidades | `GET /unidades` | Seed aplicado | `?page=1&limit=10` | `200`, `data` com ≥3 unidades e `paginacao` | Coleção: **Listar unidades** |
| T07 | Produtos da unidade | `GET /unidades/1/produtos` | Seed aplicado | `id=1` | `200`, `quantidadeDisponivel` e `paginacao` | Coleção: **Listar produtos da unidade 1** |
| T08 | Saída de estoque acima do saldo | `POST /unidades/1/estoque/movimentacoes` | Token de atendente | `SAIDA` com quantidade 999999 | `409`, `ESTOQUE_INSUFICIENTE` | Coleção: **Saída acima do saldo** |
| T09 | Entrada de estoque | `POST /unidades/1/estoque/movimentacoes` | Token de atendente | `ENTRADA` de 5 unidades | `201`, `saldoAtual = anterior + 5` | `tests/api.test.mjs #09` |
| T10 | Pedido aprovado | `POST /pedidos` | Cliente logado, estoque disponível | `canalPedido: APP`, 2 itens | `201`, `CONFIRMADO`, pagamento aprovado, estoque baixado | Coleção: **Criar pedido APP com pagamento aprovado** |
| T11 | Idempotência | `POST /pedidos` | Mesma `Idempotency-Key` do T10 | corpo igual | `201`, mesmo `id`, estoque não baixado de novo | Coleção: **Repetir criação com a mesma Idempotency-Key** |
| T12 | Filtro por canal | `GET /pedidos` | Token de atendente | `?canalPedido=APP&limit=100` | `200`, todos `canalPedido=APP` | Coleção: **Listar pedidos filtrados por canalPedido (APP)** |
| T13 | Canal inválido | `POST /pedidos` | Cliente logado | `canalPedido: "FAX"` | `400`, `DADOS_INVALIDOS`, `details` | Coleção: **Canal de pedido inválido (400)** |
| T14 | Estoque insuficiente no pedido | `POST /pedidos` | Cliente logado | quantidade 999999 | `409`, `ESTOQUE_INSUFICIENTE`, estoque inalterado | Coleção: **Estoque insuficiente no pedido (409)** |
| T15 | Pagamento recusado | `POST /pedidos` | Cliente logado | `simularPagamento: RECUSADO` | `201`, `PAGAMENTO_RECUSADO`, estoque inalterado | Coleção: **Criar pedido WEB com pagamento recusado** |
| T16 | Nova tentativa de pagamento | `POST /pedidos/:id/pagamento` | Pedido do T15 recusado | `{simular: "APROVADO"}` | `200`, `CONFIRMADO`, pagamento aprovado | Coleção: **Tentar pagamento novamente (aprovado)** |
| T17 | Fluxo de status | `PATCH /pedidos/:id/status` | Pedido do T10 confirmado | `EM_PREPARO`, `PRONTO`, `ENTREGUE` | `200` nas três chamadas, status final `ENTREGUE` | Coleção: **Cozinha muda status... / Atendente muda status...** |
| T18 | Transição inválida | `PATCH /pedidos/:id/status` | Pedido entregue (T17) | `EM_PREPARO` | `409`, `TRANSICAO_STATUS_INVALIDA` | Coleção: **Transição de status inválida (409)** |
| T19 | Pedido de outro cliente | `GET /pedidos/:id` | Segundo cliente logado | id do pedido do primeiro | `403`, `SEM_PERMISSAO` | `tests/api.test.mjs #19` |
| T20 | Pedido inexistente | `GET /pedidos/:id` | Gerente logado | `id=999999` | `404`, `PEDIDO_NAO_ENCONTRADO` | Coleção: **Pedido inexistente (404)** |
| T21 | Id não numérico | `GET /pedidos/:id` | Gerente logado | `id=abc` | `400`, `PARAMETRO_INVALIDO` | `tests/api.test.mjs #21` |
| T22 | Cancelamento com devolução de estoque | `PATCH /pedidos/:id/status` | Gerente logado, pedido confirmado | `CANCELADO` | `200`, `CANCELADO`, estoque devolvido | `tests/api.test.mjs #22` |
| T23 | Rota sem token | `GET /pedidos` | Nenhuma | sem `Authorization` | `401`, `NAO_AUTENTICADO` | Coleção: **Rota sem token (401)** |
| T24 | Cliente em auditoria | `GET /auditoria` | Cliente logado | — | `403`, `SEM_PERMISSAO` | Coleção: **Cliente tenta acessar auditoria (403)** |
| T25 | Auditoria do fluxo | `GET /auditoria` | Gerente logado | `?page=1&limit=100` | `200`, logs `PEDIDO_CRIADO`, `PAGAMENTO_TENTATIVA`, `PAGAMENTO_APROVADO`, `PAGAMENTO_RECUSADO`, `STATUS_PEDIDO_ALTERADO`, `ESTOQUE_MOVIDO` | Coleção: **Listar logs de auditoria como gerente** |
| T26 | Histórico de fidelidade | `GET /fidelidade/historico` | Cliente com consentimento | — | `200`, `data` com movimentações e `paginacao` | `tests/api.test.mjs #26` |
| T27 | `canalPedido` ausente | `POST /pedidos` | Cliente logado | corpo sem `canalPedido` | `400`, `DADOS_INVALIDOS`, detalhe no campo `canalPedido` | Coleção: **canalPedido ausente (negativo - 400)** |
| T28 | Quantidade negativa | `POST /pedidos` | Cliente logado | `quantidade: -1` | `400`, `DADOS_INVALIDOS` | Coleção: **Quantidade negativa (negativo - 400)** |
| T29 | Produto inexistente | `POST /pedidos` | Cliente logado | `produtoId=999999` | `404`, `PRODUTO_NAO_ENCONTRADO` | Coleção: **Produto inexistente (negativo - 404)** |
| T30 | Unidade inexistente | `POST /pedidos` | Cliente logado | `unidadeId=999999` | `404`, `UNIDADE_NAO_ENCONTRADA` | Coleção: **Unidade inexistente (negativo - 404)** |
| T31 | Paginação nas listagens | `GET /unidades`, `/produtos`, `/unidades/1/estoque` | API rodando | `?page=1&limit=2` | `200`, `data` com até 2 itens e `paginacao` | `tests/api.test.mjs #31` |
| T32 | Recursos `/estoque` e `/pagamentos` | `GET /estoque`, `POST /estoque/movimentacoes`, `GET /pagamentos/:id` | Atendente e cliente logados | `unidadeId=1`; pedido aprovado | `200/201/200` | Coleção: **8. Paginação e aliases de recursos** |
| T33 | Produto com nome repetido | `POST /produtos` | Gerente logado | mesmo nome em duas criações | `201` e depois `409`, `REGISTRO_DUPLICADO` | Coleção: **9. Produto duplicado (409)** |
| T34 | Concorrência com idempotência | `POST /pedidos` | 5 requisições paralelas | mesma `Idempotency-Key` | 5× `201`, mesmo `id`, estoque baixado uma vez | `tests/api.test.mjs #34` |
| T35 | Concorrência por estoque | `POST /pedidos` | Produto com saldo 5; 5 pedidos paralelos | 2 unidades por pedido | 2× `201`, 3× `409 ESTOQUE_INSUFICIENTE`, saldo final 1 | `tests/api.test.mjs #35` |
| T36 | Nova tentativa sem pontos | `POST /pedidos/:id/pagamento` | Dois pedidos recusados reservaram 10 pontos; saldo zero | `{simular: "APROVADO"}` no segundo pedido | `409`, `PONTOS_INSUFICIENTES` | Coleção: **10. Pontos insuficientes na nova tentativa** |

Total: **19 positivos** (T01, T02, T05–T07, T09–T12, T15–T17, T22, T25, T26,
T31, T32, T34, T35) e **17 negativos** (T03, T04, T08, T13, T14, T18–T21, T23,
T24, T27–T30, T33, T36).

## Cobertura obrigatória do enunciado

| Requisito de teste | Cenários |
| --- | --- |
| Login com token válido | T02 |
| Acesso sem token (401) | T23 |
| Perfil sem permissão (403) | T19, T24 |
| Campo obrigatório ausente (400/422) | T04, T27 |
| Tipo/formato inválido (400/422) | T13, T21, T28 |
| Pedido válido criado (201) | T10, T15 |
| Produto/unidade inexistente (404) | T20, T29, T30 |
| Estoque insuficiente (409) | T08, T14 |
| Pagamento aprovado atualiza status | T10, T16, T17 |
| Pagamento recusado com status/mensagem coerentes | T15, T25 |
| Auditoria de ação sensível | T25 |
| Produto repetido (409) | T33 |
| Concorrência e idempotência | T34, T35 |
| Pontos insuficientes na nova tentativa (409) | T36 |

## Evidência de auditoria

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"gerente@raizes.com","senha":"Gerente@123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken")

curl -H "Authorization: Bearer $TOKEN" \
  'http://localhost:3000/auditoria?page=1&limit=50'
```

## Resultado da execução local

```
tests 36
pass 36
fail 0
```
