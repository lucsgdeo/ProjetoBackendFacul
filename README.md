# Raízes do Nordeste — API (MVP)

Backend do projeto multidisciplinar da UNINTER. O fluxo principal implementado
é o **Fluxo A**: cliente cria pedido → pagamento simulado → atualização de
status pela cozinha/atendente, com baixa e devolução de estoque, pontos de
fidelidade e logs de auditoria.

A API usa **Node.js + TypeScript + Express + PostgreSQL + Prisma**, autenticação
com **JWT** e senhas com **bcrypt**, documentação **Swagger/OpenAPI**, validação
com **Zod** e configuração via **dotenv**.

**Repositório público:** https://github.com/lucsgdeo/ProjetoBackendFacul.git

**Relatório (RU 5297094):** [`docs/5297094_Projeto_Back_End.PDF`](docs/5297094_Projeto_Back_End.PDF) — [fonte editável](docs/RU_Projeto_Back_End.md)

## Sumário

- [Pré-requisitos](#pré-requisitos)
- [Como executar](#como-executar)
- [Variáveis de ambiente](#variáveis-de-ambiente)
- [Usuários de teste](#usuários-de-teste)
- [Documentação e coleção de requisições](#documentação-e-coleção-de-requisições)
- [Endpoints](#endpoints)
- [Exemplo do fluxo completo](#exemplo-do-fluxo-completo)
- [Testes](#testes)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Documentos de apoio](#documentos-de-apoio)

## Pré-requisitos

- Node.js 20 ou superior
- npm
- PostgreSQL 14 ou superior (ou Docker com um container PostgreSQL)

Exemplo de criação do banco com `psql`:

```sql
CREATE USER raizes WITH CREATEDB PASSWORD 'raizes123';
CREATE DATABASE raizes_nordeste OWNER raizes;
GRANT ALL PRIVILEGES ON DATABASE raizes_nordeste TO raizes;
```

## Como executar

```bash
# 1. Instale as dependências
npm install

# 2. Copie o arquivo de exemplo e ajuste, se necessário
cp .env.example .env

# 3. Crie as tabelas e gere o Prisma Client
npm run db:migrate

# 4. Popule unidades, produtos, estoque, promoções e usuários de teste
npm run db:seed

# 5. Suba a API em modo de desenvolvimento
npm run dev
```

A API ficará disponível em `http://localhost:3000` e o Swagger em
`http://localhost:3000/docs`.

Para rodar em modo de produção local:

```bash
npm run build
npm start
```

Para ambientes que não são de desenvolvimento, use `npm run db:migrate:deploy`
(no lugar de `db:migrate`) para aplicar as migrações sem prompts interativos.
Sempre que `prisma/schema.prisma` mudar, rode `npm run prisma:generate`.

## Variáveis de ambiente

| Variável | Exemplo | Descrição |
| --- | --- | --- |
| `DATABASE_URL` | `postgresql://raizes:raizes123@localhost:5432/raizes_nordeste?schema=public` | String de conexão do PostgreSQL |
| `PORT` | `3000` | Porta HTTP da API |
| `JWT_SECRET` | `troque-este-segredo` | Segredo usado para assinar os tokens |
| `JWT_EXPIRES_IN` | `3600` | Validade do token em segundos |

> Em um ambiente real, troque o `JWT_SECRET` por um valor longo e aleatório.
> O arquivo `.env` está no `.gitignore` e nunca deve ser publicado.

## Usuários de teste

O seed cria os quatro perfis exigidos:

| Perfil | E-mail | Senha |
| --- | --- | --- |
| `CLIENTE` | `cliente@raizes.com` | `Cliente@123` |
| `ATENDENTE` | `atendente@raizes.com` | `Atendente@123` |
| `COZINHA` | `cozinha@raizes.com` | `Cozinha@123` |
| `GERENTE` | `gerente@raizes.com` | `Gerente@123` |

Também existem 3 unidades, 6 produtos, saldos por unidade e 2 promoções ativas
(`Semana da Tapioca` 10% na unidade 1 e `Cuscuz em promoção` 15% em todas as
unidades). O seed é idempotente: pode ser executado mais de uma vez.

## Documentação e coleção de requisições

- Swagger interativo: `http://localhost:3000/docs`
- Especificação OpenAPI em JSON: `http://localhost:3000/docs.json`
- Coleção Postman/Insomnia: [`postman/raizes-do-nordeste.postman_collection.json`](postman/raizes-do-nordeste.postman_collection.json)

A coleção possui 47 requisições organizadas em 10 pastas, com asserções e
variáveis automáticas (`tokenCliente`, `pedidoId`, `idempotencyKey`, etc.).
Importe o arquivo no Postman, mantenha `baseUrl = http://localhost:3000` e
execute as pastas em ordem. Também funciona no Insomnia por importação de
coleção Postman v2.1.

## Endpoints

| Método | Rota | Descrição | Perfis |
| --- | --- | --- | --- |
| `GET` | `/health` | Checagem de saúde | público |
| `POST` | `/auth/register` | Cadastra cliente (com LGPD) | público |
| `POST` | `/auth/login` | Login e JWT | público |
| `GET` | `/usuarios/me` | Perfil do usuário logado | autenticado |
| `PATCH` | `/usuarios/me/consentimento` | Atualiza consentimentos | autenticado |
| `GET` | `/unidades` | Lista unidades ativas (paginado) | público |
| `GET` | `/unidades/:id` | Busca unidade | público |
| `GET` | `/unidades/:id/produtos` | Produtos e saldo da unidade (paginado) | público |
| `POST` | `/unidades` | Cria unidade | GERENTE |
| `GET` | `/unidades/:id/estoque` | Consulta estoque da unidade (paginado) | ATENDENTE, COZINHA, GERENTE |
| `POST` | `/unidades/:id/estoque/movimentacoes` | Entrada/saída de estoque | ATENDENTE, GERENTE |
| `GET` | `/estoque?unidadeId=1` | Alias da consulta de estoque (paginado) | ATENDENTE, COZINHA, GERENTE |
| `POST` | `/estoque/movimentacoes` | Alias da movimentação, com `unidadeId` no corpo | ATENDENTE, GERENTE |
| `GET` | `/produtos` | Lista produtos ativos (paginado) | público |
| `GET` | `/produtos/:id` | Busca produto | público |
| `POST` | `/produtos` | Cria produto | GERENTE |
| `PATCH` | `/produtos/:id` | Atualiza produto | GERENTE |
| `DELETE` | `/produtos/:id` | Desativa produto (`204`) | GERENTE |
| `POST` | `/pedidos` | Cria pedido e processa pagamento | CLIENTE, ATENDENTE, GERENTE |
| `GET` | `/pedidos` | Lista com `canalPedido`, `status`, `page`, `limit` | autenticado |
| `GET` | `/pedidos/:id` | Busca pedido | autenticado |
| `PATCH` | `/pedidos/:id/status` | Atualiza status | ATENDENTE, COZINHA, GERENTE |
| `POST` | `/pedidos/:id/pagamento` | Tenta pagar novamente | CLIENTE, ATENDENTE, GERENTE |
| `GET` | `/pedidos/:id/pagamento` | Consulta pagamento | autenticado |
| `POST` | `/pagamentos/:pedidoId` | Alias para tentar pagamento novamente | CLIENTE, ATENDENTE, GERENTE |
| `GET` | `/pagamentos/:pedidoId` | Alias para consultar pagamento | autenticado |
| `GET` | `/fidelidade/saldo` | Saldo de pontos | autenticado |
| `GET` | `/fidelidade/historico` | Histórico de pontos (paginado) | autenticado |
| `GET` | `/auditoria` | Logs de auditoria (paginados) | GERENTE |

Todas as rotas protegidas usam `Authorization: Bearer <token>`.
Um cliente só acessa os próprios pedidos e pontos. Atendente, cozinha e gerente
precisam informar `clienteId` nas rotas de fidelidade.

Todas as listagens (`/unidades`, `/produtos`, `/unidades/:id/produtos`,
`/unidades/:id/estoque`, `/estoque`, `/pedidos`, `/fidelidade/historico` e
`/auditoria`) aceitam `?page=1&limit=10` (limite máximo de 100) e devolvem
`{ "data": [...], "paginacao": { page, limit, total, totalPaginas } }`.

### Corpo de criação de pedido

```json
{
  "unidadeId": 1,
  "canalPedido": "APP",
  "formaPagamento": "MOCK",
  "itens": [{ "produtoId": 1, "quantidade": 2 }],
  "pontosFidelidade": 0,
  "simularPagamento": "APROVADO",
  "observacao": "Sem cebola"
}
```

`canalPedido` é obrigatório e aceita `APP`, `TOTEM`, `BALCAO`, `PICKUP` ou
`WEB`. O cabeçalho opcional `Idempotency-Key` evita criar dois pedidos iguais
em caso de reenvio.

### Formato de erro

```json
{
  "error": "ESTOQUE_INSUFICIENTE",
  "message": "Não há quantidade suficiente para um ou mais itens.",
  "details": [{ "field": "itens[0].quantidade", "issue": "Disponível: 2" }],
  "timestamp": "2026-11-22T12:00:00.000Z",
  "path": "/pedidos"
}
```

## Exemplo do fluxo completo

```bash
# Login
TOKEN=$(curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"cliente@raizes.com","senha":"Cliente@123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken")

# Pedido com pagamento aprovado
PID=$(curl -s -X POST http://localhost:3000/pedidos \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json' \
  -H 'Idempotency-Key: pedido-exemplo-001' \
  -d '{"unidadeId":1,"canalPedido":"APP","itens":[{"produtoId":1,"quantidade":2}]}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).id")

# Cozinha inicia o preparo
COZINHA=$(curl -s -X POST http://localhost:3000/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"cozinha@raizes.com","senha":"Cozinha@123"}' \
  | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken")

curl -X PATCH "http://localhost:3000/pedidos/$PID/status" \
  -H "Authorization: Bearer $COZINHA" \
  -H 'Content-Type: application/json' \
  -d '{"status":"EM_PREPARO"}'
```

Para simular uma recusa, envie `"simularPagamento": "RECUSADO"` na criação e
depois chame `POST /pedidos/:id/pagamento` com `{"simular":"APROVADO"}`.

## Testes

Com a API rodando:

```bash
npm test
```

Os 36 cenários automatizados cobrem autenticação, autorização, validação,
estoque, pagamento aprovado/recusado, idempotência, transições de status,
fidelidade e auditoria. Detalhes em
[`docs/plano-de-testes.md`](docs/plano-de-testes.md).

## Estrutura do projeto

```
src/
├── api/            controllers, rotas, middlewares, schemas e OpenAPI
├── application/    casos de uso (auth, pedidos, estoque, fidelidade, auditoria)
├── domain/         regras puras, enums de negócio e classe AppError
├── infrastructure/ Prisma Client, repositórios e pagamento mock
├── config/         leitura de variáveis de ambiente
├── app.ts          configuração do Express
└── server.ts       ponto de entrada
prisma/
├── schema.prisma   modelo de dados
├── migrations/     migração SQL gerada
└── seed.ts         dados iniciais
postman/            coleção de requisições
tests/              testes de integração automatizados
docs/               DER, arquitetura e plano de testes
```

## Documentos de apoio

- [Relatório em PDF (ABNT, RU 5297094)](docs/5297094_Projeto_Back_End.PDF) — [fonte editável em Markdown](docs/RU_Projeto_Back_End.md)
- [Modelo de dados / DER](docs/DER.md) — [SVG](docs/imagens/der.svg), [PNG 3×](docs/imagens/der.png)
- [Diagramas de classes, casos de uso e sequência](docs/diagramas.md) — [classes](docs/imagens/diagrama-classes.svg), [casos de uso](docs/imagens/diagrama-casos-uso.svg), [sequência](docs/imagens/diagrama-sequencia.svg)
- [Arquitetura e regras](docs/arquitetura.md)
- [LGPD, privacidade e segurança](docs/lgpd.md)
- [Plano de testes](docs/plano-de-testes.md)

## Uso de Inteligência Artificial

A inteligência artificial (Antigravity) foi utilizada como apoio na redação, estruturação e revisão textual deste arquivo (`README.md`), bem como na revisão geral e checagem de conformidade da documentação do projeto.



