# Relatório de Implantação do Back-End — Projeto “Raízes do Nordeste”

Projeto Multidisciplinar UNINTER — Trilha Back-End

- **Autor:** Lucas Gomes de Oliveira
- **RU:** 5297094
- **Curso:** Análise e Desenvolvimento de Sistemas
- **Disciplina:** Projeto Multidisciplinar — Trilha Back-End
- **Polo de apoio:** Diadema
- **Semestre:** Último módulo
- **Professora:** Me. Luciane Yanase Kanashiro
- **Instituição:** Centro Universitário Internacional UNINTER
- **Repositório:** https://github.com/lucsgdeo/ProjetoBackendFacul.git
- Diadema, 2026

> Esta é a fonte editável do relatório. A versão entregue é o PDF gerado a partir
> deste conteúdo: [`5297094_Projeto_Back_End.PDF`](5297094_Projeto_Back_End.PDF).

## 1 Introdução

Este relatório apresenta a implementação do backend MVP do projeto multidisciplinar
“Raízes do Nordeste”, rede ficcional de restaurantes nordestinos. O trabalho segue o roteiro
da Trilha Back-End e o estudo de caso da disciplina, com foco no Fluxo A: pedido,
pagamento simulado e atualização de status.

A solução utiliza PostgreSQL com Prisma, arquitetura em camadas, autenticação JWT,
autorização por perfil, consentimento LGPD, logs de auditoria e documentação OpenAPI. O
objetivo é entregar um sistema enxuto, reprodutível e fácil de corrigir e testar a partir de
um banco vazio. O código-fonte está disponível em
https://github.com/lucsgdeo/ProjetoBackendFacul.git.

## 2 Análise e Requisitos

### 2.1 Requisitos funcionais

*Quadro 1 – Requisitos funcionais*

| ID | Requisito | Prioridade | Situação |
| --- | --- | --- | --- |
| RF01 | Cadastrar cliente com consentimento LGPD/fidelidade | Alta | Implementado |
| RF02 | Autenticar com e-mail/senha e devolver JWT | Alta | Implementado |
| RF03 | Listar e consultar unidades | Alta | Implementado |
| RF04 | Consultar cardápio e saldo de estoque por unidade | Alta | Implementado |
| RF05 | Registrar entradas e saídas de estoque com bloqueio por saldo | Alta | Implementado |
| RF06 | Criar pedido com `canalPedido` obrigatório | Alta | Implementado |
| RF07 | Calcular total com promoções e resgate de pontos | Alta | Implementado |
| RF08 | Persistir pedido, itens e pagamento em transação | Alta | Implementado |
| RF09 | Processar pagamento mock com aprovação ou recusa | Alta | Implementado |
| RF10 | Atualizar status com transições válidas e perfis | Alta | Implementado |
| RF11 | Cancelar pedido devolvendo estoque e estornando pontos | Média | Implementado |
| RF12 | Consultar saldo e histórico de fidelidade | Média | Implementado |
| RF13 | Registrar auditoria das ações sensíveis | Alta | Implementado |
| RF14 | Paginar e filtrar listagens | Média | Implementado |
| RF15 | Garantir idempotência e segurança em concorrência | Média | Implementado |
| RF16 | Enviar notificações por e-mail ao cliente | Baixa | Proposta (fora do MVP) |
| RF17 | Integrar com gateway de pagamento real | Baixa | Proposta (fora do MVP) |
| RF18 | Gerar relatórios gerenciais consolidados | Baixa | Proposta (fora do MVP) |

*Fonte: elaborado pelo autor (2026).*

### 2.2 Requisitos não funcionais

*Quadro 2 – Requisitos não funcionais*

| ID | Requisito | Prioridade | Situação |
| --- | --- | --- | --- |
| RNF01 | Arquitetura em camadas (domain, application, infrastructure, api) | Alta | Implementado |
| RNF02 | Persistência PostgreSQL com migrations e seed | Alta | Implementado |
| RNF03 | Senha armazenada apenas como hash bcrypt | Alta | Implementado |
| RNF04 | Autenticação JWT e autorização por perfil | Alta | Implementado |
| RNF05 | Formato único de resposta de erro | Alta | Implementado |
| RNF06 | Documentação OpenAPI servida em `/docs` | Alta | Implementado |
| RNF07 | Coleção Postman/Insomnia versionada | Média | Implementado |
| RNF08 | Testes automatizados reproduzíveis | Média | Implementado |
| RNF09 | Logs de auditoria persistidos em banco | Alta | Implementado |
| RNF10 | Rotina automática de retenção e anonimização | Média | Proposta (fora do MVP) |
| RNF11 | Monitoramento e métricas de disponibilidade | Baixa | Proposta (fora do MVP) |
| RNF12 | Containerização com Docker Compose | Baixa | Proposta (fora do MVP) |

*Fonte: elaborado pelo autor (2026).*

### 2.3 Justificativa da priorização

Foram priorizados os requisitos que fecham o fluxo crítico ponta a ponta (RF01–RF10 e
RNF01–RNF06), pois sem eles o avaliador não consegue executar pedido → pagamento → status.
RF11–RF15 e RNF07–RNF09 complementam a qualidade e a nota de segurança/testes, mantendo
ainda escopo enxuto. Notificações, gateway real, relatórios, anonimização automática,
monitoramento e Docker foram registrados como propostas por não serem necessários ao MVP e
para evitar dependências adicionais.

### 2.4 Multicanalidade como requisito de domínio

A multicanalidade não é apenas um campo de formulário: ela faz parte do domínio. O enum
`CanalPedido` admite `APP`, `TOTEM`, `BALCAO`, `PICKUP` e `WEB`, é obrigatório na criação e
pode filtrar a listagem. Um mesmo conjunto de regras (unidade, estoque, promoção, pagamento
e status) vale para qualquer canal; o canal apenas identifica a origem do pedido. Clientes
usam APP/WEB/TOTEM; atendentes podem registrar BALCAO/PICKUP informando o `clienteId`. A
ausência do campo gera `400` com detalhe no campo `canalPedido`.

### 2.5 Promoções como requisito de domínio

Promoções são entidades do domínio com percentual, validade e escopo opcional por unidade
e/ou produto. Na criação do pedido, a API seleciona a promoção ativa de maior percentual
aplicável a cada item, calcula o desconto por item e limita o resgate de fidelidade a 30%
do subtotal. O seed inclui “Semana da Tapioca” (10% na unidade 1, produto 1) e “Cuscuz em
promoção” (15% em todas as unidades, produto 2).

## 3 Modelagem e Arquitetura

### 3.1 Diagrama de casos de uso

Os atores são Cliente, Atendente, Cozinha, Gerente e o sistema externo Gateway de Pagamento
Mock. O Gateway participa indiretamente do caso de uso “Solicitar pagamento mock”,
representando a integração simulada.

*Figura 1 – Diagrama de casos de uso com os atores do sistema*

![Diagrama de casos de uso](imagens/diagrama-casos-uso.png)

*Fonte: elaborado pelo autor (2026).*

### 3.2 Descrição da feature crítica

#### 3.2.1 Objetivo e atores

Feature: criação de pedido com pagamento simulado e atualização de status. Atores: Cliente
(origem do pedido), Atendente (balcão/pickup e entrega), Cozinha (preparo), Gerente
(cancelamento e auditoria) e Gateway de Pagamento Mock (sistema externo simulado).

#### 3.2.2 Fluxo principal

1. O cliente (ou a equipe) envia `POST /pedidos` com unidade, canal e itens.
2. A API valida token, papéis, unidade ativa, produtos ativos e saldo de estoque.
3. Calcula subtotal, desconto de promoção e desconto de fidelidade.
4. Registra a tentativa de pagamento e chama o serviço mock.
5. Em uma transação, grava pedido, itens, pagamento e movimentações de fidelidade.
6. Se aprovado: baixa estoque atomicamente, debita pontos reservados e credita pontos
   ganhos; status vira `CONFIRMADO`.
7. Se recusado: não baixa estoque nem debita pontos; status vira `PAGAMENTO_RECUSADO`.
8. A cozinha avança para `EM_PREPARO` e `PRONTO`; o atendente finaliza em `ENTREGUE`.
9. Cada etapa sensível gera log de auditoria com usuário, entidade e detalhes.

#### 3.2.3 Pré-condições

Seed aplicado; usuário autenticado; cliente com consentimento LGPD (e com consentimento de
fidelidade se houver resgate); unidade e produtos ativos; estoque disponível; token JWT
válido.

#### 3.2.4 Pós-condições

Pedido e pagamento persistidos; status coerente com o resultado do pagamento; estoque
atualizado conforme a aprovação; saldo de pontos e histórico atualizados; logs de auditoria
gravados. Em caso de recusa, o pedido permanece elegível para nova tentativa.

#### 3.2.5 Exceções

- `400`/`422`: dados ausentes ou inválidos (inclusive `canalPedido`).
- `401`/`403`: sem token ou sem permissão/posse do recurso.
- `404`: unidade, produto, pedido ou pagamento inexistente.
- `409`: estoque insuficiente, pontos insuficientes, pagamento já aprovado ou transição de
  status inválida.
- Recusa do gateway: pedido marcado como `PAGAMENTO_RECUSADO`, sem consumo de estoque.

#### 3.2.6 Regras de negócio

- `canalPedido` é obrigatório e pertence ao enum de domínio.
- Total = subtotal − desconto de promoção − desconto de fidelidade; resgate limitado a 30%
  do subtotal.
- Estoque é baixado somente com pagamento aprovado, por atualização atômica condicionada ao
  saldo.
- Pontos de resgate são debitados apenas na aprovação; se o saldo não cobrir, retorna `409`.
- Idempotência evita duplicidade; transições respeitam o fluxo e os perfis.
- Cancelamento devolve estoque e estorna pontos quando o pedido já havia sido confirmado.

### 3.3 Diagrama Entidade-Relacionamento e modelo de dados

O banco possui 11 tabelas: usuários, unidades, produtos, estoques, promoções, pedidos, itens
de pedido, pagamentos, movimentações de estoque, movimentações de fidelidade e logs de
auditoria. Cada produto tem um saldo por unidade, garantido pela chave única
`(unidadeId, produtoId)`. Pedidos possuem chave de idempotência única e opcional; itens e
pagamentos usam exclusão em cascata. Valores monetários são `Decimal(10,2)`.

*Figura 2 – Diagrama de Entidade-Relacionamento (DER) do banco de dados*

![DER](imagens/der.png)

*Fonte: elaborado pelo autor (2026).*

A fonte detalhada do modelo está em `docs/DER.md` e em `prisma/schema.prisma`.

### 3.4 Arquitetura em camadas

O código-fonte está organizado em camadas, com a seguinte separação de responsabilidades:

```
src/
├── api/                 camada HTTP (Express)
│   ├── controllers/     leem req/res, validam e chamam a aplicação
│   ├── docs/            especificação OpenAPI
│   ├── middlewares/     autenticação, papéis, erros e validação
│   ├── routes/          definição das rotas
│   └── schemas/         validações com Zod
├── application/         regras de negócio (casos de uso)
├── domain/              enums/regras puras e erros da aplicação
├── infrastructure/      Prisma, repositórios e serviço de pagamento mock
├── config/              variáveis de ambiente
├── app.ts               configuração do Express
└── server.ts            inicialização do servidor
```

As dependências seguem o sentido `api -> application -> domain` e
`application -> infrastructure`. Os enums de domínio são reexportados em
`src/domain/enums.ts` a partir do schema do Prisma, evitando duplicar os valores permitidos.

### 3.5 Diagrama de classes

As classes de domínio representam as entidades e as operações que os casos de uso invocam.
Pedido, por exemplo, concentra `criarPedido()`, `alterarStatus()` e `processarPagamento()`,
refletindo diretamente as rotas de pedidos.

*Figura 3 – Diagrama de classes da visão de domínio*

![Diagrama de classes](imagens/diagrama-classes.png)

*Fonte: elaborado pelo autor (2026).*

### 3.6 Diagrama de sequência do fluxo crítico

O diagrama de sequência detalha a troca de mensagens entre Cliente, API, PedidoService,
banco e Gateway no fluxo crítico.

*Figura 4 – Diagrama de sequência do fluxo Pedido → Pagamento → Status*

![Diagrama de sequência](imagens/diagrama-sequencia.png)

*Fonte: elaborado pelo autor (2026).*

## 4 API e Endpoints

A especificação interativa está disponível em `http://localhost:3000/docs` e o JSON OpenAPI
em `http://localhost:3000/docs.json`.

### 4.1 Padrão de erro

Todas as falhas usam exatamente o mesmo JSON, independentemente do status:

```json
{
  "error": "ESTOQUE_INSUFICIENTE",
  "message": "Não há quantidade suficiente para um ou mais itens.",
  "details": [
    { "field": "itens[0].quantidade", "issue": "Disponível: 2" }
  ],
  "timestamp": "2026-11-22T12:00:00.000Z",
  "path": "/pedidos"
}
```

Status utilizados: `200` (consulta/atualização), `201` (criação), `204` (sem conteúdo),
`400`/`422` (validação), `401` (não autenticado), `403` (sem permissão), `404` (não
encontrado), `409` (conflito de regra), `500` (erro inesperado).

### 4.2 Lista de endpoints

*Quadro 3 – Endpoints da API*

| Método | Rota | Descrição | Permissão |
| --- | --- | --- | --- |
| GET | `/health` | Checagem de saúde | público |
| POST | `/auth/register` | Cadastro de cliente com LGPD | público |
| POST | `/auth/login` | Login e JWT | público |
| GET | `/usuarios/me` | Perfil do usuário autenticado | autenticado |
| PATCH | `/usuarios/me/consentimento` | Atualizar consentimentos | autenticado |
| GET | `/unidades` | Listar unidades (paginado) | público |
| GET | `/unidades/:id` | Buscar unidade | público |
| GET | `/unidades/:id/produtos` | Cardápio e saldo da unidade | público |
| POST | `/unidades` | Criar unidade | GERENTE |
| GET | `/unidades/:id/estoque` | Saldo de estoque da unidade | ATENDENTE/COZINHA/GERENTE |
| POST | `/unidades/:id/estoque/movimentacoes` | Entrada/saída de estoque | ATENDENTE/GERENTE |
| GET | `/estoque?unidadeId=1` | Alias da consulta de estoque | equipe |
| POST | `/estoque/movimentacoes` | Alias da movimentação | ATENDENTE/GERENTE |
| GET | `/produtos` | Listar produtos (paginado) | público |
| GET | `/produtos/:id` | Buscar produto | público |
| POST/PATCH/DELETE | `/produtos[/:id]` | Criar, atualizar e desativar produto | GERENTE |
| POST | `/pedidos` | Criar pedido e processar pagamento | CLIENTE/ATENDENTE/GERENTE |
| GET | `/pedidos` | Listar com filtros e paginação | autenticado |
| GET | `/pedidos/:id` | Buscar pedido | autenticado |
| PATCH | `/pedidos/:id/status` | Atualizar status | ATENDENTE/COZINHA/GERENTE |
| POST/GET | `/pedidos/:id/pagamento` | Tentar/consultar pagamento | CLIENTE/equipe |
| POST/GET | `/pagamentos/:pedidoId` | Alias do recurso pagamentos | CLIENTE/equipe |
| GET | `/fidelidade/saldo` | Saldo de pontos | autenticado |
| GET | `/fidelidade/historico` | Histórico (paginado) | autenticado |
| GET | `/auditoria` | Logs de auditoria (paginado) | GERENTE |

*Fonte: elaborado pelo autor (2026).*

### 4.3 Especificação detalhada (principais endpoints)

**POST /auth/register** — cadastrar cliente registrando consentimento. Pública.

```json
{
  "nome": "Maria Cliente",
  "email": "maria@exemplo.com",
  "senha": "Senha@123",
  "consentimentoLgpd": true,
  "consentimentoFidelidade": true
}
```

Response `201`: dados do usuário sem `senhaHash`. Status: `201`, `400`, `409`, `422`.

**POST /auth/login** — autenticar e devolver JWT. Pública. Body:
`{"email":"cliente@raizes.com","senha":"Cliente@123"}`. Response `200`:
`{"accessToken":"eyJ...","tokenType":"Bearer","expiresIn":3600,"user":{...}}`. Status:
`200`, `400`, `401` (`CREDENCIAIS_INVALIDAS`).

**GET /usuarios/me** — consultar o próprio perfil. Bearer JWT. Response `200`: `id`, `nome`,
`email`, `role`, consentimentos e pontos, sem `senhaHash`. Status: `200`, `401`.

**PATCH /usuarios/me/consentimento** — atualizar consentimentos. Bearer JWT. Body:
`{"consentimentoLgpd":true,"consentimentoFidelidade":false}`. Response `200`: perfil
atualizado. Status: `200`, `400`, `401`.

**GET /unidades/:id/produtos** — consultar cardápio e saldo da unidade. Pública. Parâmetros:
`id` no path; `page` e `limit` na query. Response `200`:

```json
{
  "data": [
    { "produtoId": 1, "nome": "Tapioca de Carne de Sol", "preco": 24.9,
      "quantidadeDisponivel": 50, "disponivel": true }
  ],
  "paginacao": { }
}
```

Status: `200`, `400`, `404`.

**POST /unidades/:id/estoque/movimentacoes** — entrada ou saída de estoque. ATENDENTE ou
GERENTE. Body: `{"produtoId":1,"tipo":"ENTRADA","quantidade":10,"motivo":"Reposição"}`.
Response `201`: movimentação com `saldoAtual`. Status: `201`, `400`, `401`, `403`, `404`,
`409` (`ESTOQUE_INSUFICIENTE`).

**POST /pedidos** — criar pedido e processar pagamento mock. CLIENTE/ATENDENTE/GERENTE.
Cabeçalho opcional: `Idempotency-Key`. Body:

```json
{
  "unidadeId": 1,
  "canalPedido": "APP",
  "itens": [{ "produtoId": 1, "quantidade": 2 }],
  "pontosFidelidade": 0,
  "simularPagamento": "APROVADO"
}
```

Response `201`: pedido com status, total, itens e pagamento. Status: `201`, `400`, `401`,
`403`, `404`, `409` (`ESTOQUE_INSUFICIENTE`, `PONTOS_INSUFICIENTES`), `422`.

**GET /pedidos** — listar pedidos com paginação e filtros. Bearer; cliente vê apenas os
próprios. Query: `canalPedido`, `status`, `page`, `limit`. Exemplo:
`GET /pedidos?canalPedido=APP&status=CONFIRMADO`. Response `200`:
`{"data":[...],"paginacao":{...}}`. Status: `200`, `400`, `401`.

**PATCH /pedidos/:id/status** — avançar o status. ATENDENTE/COZINHA/GERENTE conforme a
transição. Body: `{"status":"EM_PREPARO"}`. Response `200`: pedido atualizado. Status:
`200`, `400`, `401`, `403`, `404`, `409` (`TRANSICAO_STATUS_INVALIDA`).

**POST /pedidos/:id/pagamento** — nova tentativa de pagamento. Dono do pedido ou equipe.
Body: `{"simular":"APROVADO"}`. Response `200`: pedido confirmado. Status: `200`, `401`,
`403`, `404`, `409` (`PAGAMENTO_JA_APROVADO`, `PONTOS_INSUFICIENTES`,
`ESTOQUE_INSUFICIENTE`).

**GET /fidelidade/saldo e GET /fidelidade/historico** — consultar pontos. Bearer; equipe
informa `clienteId` na query. Response `200`:
`{"clienteId":1,"pontos":12,"consentimentoFidelidade":true}` e histórico paginado. Status:
`200`, `401`, `403`, `404`, `422`.

**GET /auditoria** — consultar logs sensíveis. GERENTE. Query: `page`, `limit`. Response
`200`: `{"data":[{"acao":"PEDIDO_CRIADO","entidade":"Pedido","detalhes":{...}}],"paginacao":{...}}`.
Status: `200`, `401`, `403`.

## 5 LGPD, Privacidade e Segurança

### 5.1 Dados coletados e base legal

*Quadro 4 – Dados coletados e base legal*

| Dado | Finalidade | Base legal (art. 7º da LGPD) |
| --- | --- | --- |
| Nome e e-mail | Identificação e autenticação | Execução de contrato (V) e consentimento (I) |
| Senha (hash bcrypt) | Autenticação | Execução de contrato (V) |
| Consentimento LGPD e de fidelidade | Registro da autorização | Consentimento (I) |
| Pontos e movimentações | Programa de fidelização | Consentimento (I) |
| Pedidos e pagamentos | Atendimento e cobrança | Execução de contrato (V) |
| IP e ações em logs | Rastrear ações sensíveis | Obrigação legal (II) e legítimo interesse (IX) |

*Fonte: elaborado pelo autor (2026).*

### 5.2 Consentimento e minimização

O cadastro exige `consentimentoLgpd = true`; o uso de pontos exige consentimento específico.
Não são coletados CPF, telefone ou dados de cartão. O campo `senhaHash` nunca aparece em
resposta, e clientes acessam somente seus próprios dados.

### 5.3 Retenção e anonimização

Pedidos e pagamentos são mantidos por 5 anos por obrigações fiscais; logs de auditoria por
2 anos. Produtos são desativados em vez de apagados, preservando o histórico. Após revogação
do consentimento de fidelidade, saldo e histórico deixam de ser exibidos. A rotina automática
de anonimização (remover nome/e-mail e manter apenas agregados) ficou como proposta (RNF10) e
não é executada neste MVP.

### 5.4 Controles e logs

Senhas com bcrypt, JWT validado por requisição, autorização por perfil e posse, validação
Zod e consultas parametrizadas via Prisma. A API registra: cadastro, login, consentimento,
criação de pedido, tentativa/resultado de pagamento, mudança de status, cancelamento,
movimentação de estoque e consultas a saldo/histórico de fidelidade.

## 6 Entrega Técnica

### 6.1 Repositório e evidências

- Repositório Git: https://github.com/lucsgdeo/ProjetoBackendFacul.git
- Swagger interativo: `http://localhost:3000/docs`
- Especificação OpenAPI em JSON: `http://localhost:3000/docs.json`
- Coleção Postman/Insomnia: `postman/raizes-do-nordeste.postman_collection.json`
- DER: `docs/imagens/der.png`
- Instruções completas de execução: `README.md`

### 6.2 Pré-requisitos e tecnologias

Node.js 20 ou superior, npm e PostgreSQL 14 ou superior. A API usa Node.js, TypeScript,
Express, PostgreSQL e Prisma, com autenticação JWT, senhas com bcrypt, documentação
Swagger/OpenAPI, validação com Zod e configuração via dotenv.

### 6.3 Passo a passo de execução

```bash
npm install            # instala as dependências
cp .env.example .env   # configura as variáveis de ambiente
npm run db:migrate     # cria as tabelas e gera o Prisma Client
npm run db:seed        # popula os dados de teste
npm run dev            # inicia a API
npm test               # executa os testes (em outro terminal)
```

### 6.4 Usuários de teste

*Quadro 5 – Usuários de teste*

| Perfil | E-mail | Senha |
| --- | --- | --- |
| CLIENTE | cliente@raizes.com | Cliente@123 |
| ATENDENTE | atendente@raizes.com | Atendente@123 |
| COZINHA | cozinha@raizes.com | Cozinha@123 |
| GERENTE | gerente@raizes.com | Gerente@123 |

*Fonte: elaborado pelo autor (2026).*

## 7 Plano de Testes

### 7.1 Como executar

Com PostgreSQL disponível: `npm install`, `cp .env.example .env`, `npm run db:migrate`,
`npm run db:seed`, `npm run dev` e, em outro terminal, `npm test`. A coleção Postman deve ser
executada em ordem, a partir da pasta `1. Autenticação`. Usuários do seed:
`cliente@raizes.com`, `atendente@raizes.com`, `cozinha@raizes.com` e `gerente@raizes.com`
(senhas terminam em `@123`).

A fonte completa dos cenários está em `docs/plano-de-testes.md` e a coleção em `postman/raizes-do-nordeste.postman_collection.json`.

### 7.2 Cenários executados

*Quadro 6 – Cenários de teste executados*

| ID | Endpoint | Pré-condição | Entrada | Esperado | Evidência |
| --- | --- | --- | --- | --- | --- |
| T01 | `GET /health` | API rodando | — | `200`, `status ok` | teste #01 |
| T02 | `POST /auth/login` | Seed aplicado | e-mail/senha do cliente | `200`, JWT sem `senhaHash` | Login cliente |
| T03 | `POST /auth/login` | Seed aplicado | senha errada | `401`, `CREDENCIAIS_INVALIDAS` | Login inválido |
| T04 | `POST /auth/register` | Nenhuma | `consentimentoLgpd: false` | `422`, `CONSENTIMENTO_LGPD_OBRIGATORIO` | Cadastro sem LGPD |
| T05 | `POST /auth/register` | Nenhuma | dados + consentimento `true` | `201` e login `200` | teste #05 |
| T06 | `GET /unidades` | Seed aplicado | `page=1&limit=10` | `200`, `data` e `paginacao` | Listar unidades |
| T07 | `GET /unidades/1/produtos` | Seed aplicado | `id=1` | `200`, saldo e `paginacao` | Listar produtos da unidade 1 |
| T08 | `POST /unidades/1/estoque/movimentacoes` | Token de atendente | `SAIDA` 999999 | `409`, `ESTOQUE_INSUFICIENTE` | Saída acima do saldo |
| T09 | `POST /unidades/1/estoque/movimentacoes` | Token de atendente | `ENTRADA` de 5 | `201`, `saldoAtual +5` | teste #09 |
| T10 | `POST /pedidos` | Cliente logado, estoque disponível | canal `APP`, 2 itens | `201`, `CONFIRMADO`, estoque baixado | Criar pedido APP |
| T11 | `POST /pedidos` | Mesma `Idempotency-Key` | corpo igual | `201`, mesmo `id` | Repetir criação |
| T12 | `GET /pedidos` | Token de atendente | `canalPedido=APP` | `200`, todos `APP` | Listar filtrados |
| T13 | `POST /pedidos` | Cliente logado | canal `FAX` | `400`, `DADOS_INVALIDOS` | Canal inválido |
| T14 | `POST /pedidos` | Cliente logado | quantidade 999999 | `409`, estoque inalterado | Estoque insuficiente |
| T15 | `POST /pedidos` | Cliente logado | `simularPagamento: RECUSADO` | `201`, `PAGAMENTO_RECUSADO` | Pedido WEB recusado |
| T16 | `POST /pedidos/:id/pagamento` | Pedido recusado | `simular: APROVADO` | `200`, `CONFIRMADO` | Nova tentativa |
| T17 | `PATCH /pedidos/:id/status` | Pedido confirmado | `EM_PREPARO`, `PRONTO`, `ENTREGUE` | `200` nas três | Fluxo de status |
| T18 | `PATCH /pedidos/:id/status` | Pedido entregue | `EM_PREPARO` | `409`, `TRANSICAO_STATUS_INVALIDA` | Transição inválida |
| T19 | `GET /pedidos/:id` | Outro cliente logado | id do primeiro | `403`, `SEM_PERMISSAO` | teste #19 |
| T20 | `GET /pedidos/:id` | Gerente logado | `id=999999` | `404`, `PEDIDO_NAO_ENCONTRADO` | Pedido inexistente |
| T21 | `GET /pedidos/:id` | Gerente logado | `id=abc` | `400`, `PARAMETRO_INVALIDO` | teste #21 |
| T22 | `PATCH /pedidos/:id/status` | Gerente, pedido confirmado | `CANCELADO` | `200`, estoque devolvido | teste #22 |
| T23 | `GET /pedidos` | Sem token | — | `401`, `NAO_AUTENTICADO` | Rota sem token |
| T24 | `GET /auditoria` | Cliente logado | — | `403`, `SEM_PERMISSAO` | Cliente em auditoria |
| T25 | `GET /auditoria` | Gerente logado | `page=1&limit=100` | `200`, logs do fluxo | Listar logs |
| T26 | `GET /fidelidade/historico` | Cliente com consentimento | — | `200`, movimentações | teste #26 |
| T27 | `POST /pedidos` | Cliente logado | sem `canalPedido` | `400`, detalhe no campo | `canalPedido` ausente |
| T28 | `POST /pedidos` | Cliente logado | quantidade `-1` | `400`, `DADOS_INVALIDOS` | Quantidade negativa |
| T29 | `POST /pedidos` | Cliente logado | `produtoId=999999` | `404`, `PRODUTO_NAO_ENCONTRADO` | Produto inexistente |
| T30 | `POST /pedidos` | Cliente logado | `unidadeId=999999` | `404`, `UNIDADE_NAO_ENCONTRADA` | Unidade inexistente |
| T31 | `GET /unidades`, `/produtos`, `/estoque` | API rodando | `page=1&limit=2` | `200`, `paginacao` | teste #31 |
| T32 | `GET /estoque`, `POST /estoque/movimentacoes`, `GET /pagamentos/:id` | Equipe e cliente | aliases | `200/201/200` | Paginação e aliases |
| T33 | `POST /produtos` | Gerente logado | nome repetido | `201` e `409`, `REGISTRO_DUPLICADO` | Produto duplicado |
| T34 | `POST /pedidos` | 5 requisições paralelas | mesma `Idempotency-Key` | `5×201`, mesmo `id` | teste #34 |
| T35 | `POST /pedidos` | Saldo 5, 5 pedidos paralelos | 2 unidades por pedido | `2×201`, `3×409`, saldo 1 | teste #35 |
| T36 | `POST /pedidos/:id/pagamento` | Pontos reservados e saldo zero | `simular: APROVADO` | `409`, `PONTOS_INSUFICIENTES` | Pontos insuficientes |

*Fonte: elaborado pelo autor (2026).*

### 7.3 Cobertura e resultado

Os 36 cenários incluem 19 positivos e 17 negativos e cobrem autenticação, autorização,
validação, `404`, estoque, pagamento aprovado/recusado, idempotência, concorrência,
duplicidade, pontos, paginação e auditoria. A execução local registrou 36 testes aprovados e
0 falhas.

## 8 Conclusão

O DER, as classes e os casos de uso se ligam diretamente aos endpoints: o DER define as
tabelas que os endpoints persistem e consultam; as classes representam as entidades e
operações que os serviços da aplicação executam; os casos de uso descrevem as interações que
viram rotas. Por exemplo, o caso de uso “Criar pedido multicanal” corresponde a `POST
/pedidos`, que manipula as tabelas `pedidos`, `itens_pedido`, `estoques` e `pagamentos`
descritas no DER e na classe `Pedido`.

O pagamento externo foi tratado por um serviço isolado na camada de infraestrutura, sem
chamada real: o cliente escolhe `APROVADO` ou `RECUSADO`, a API registra a tentativa e o
resultado, e o fluxo permanece coerente (sem estoque consumido na recusa e com nova tentativa
disponível). Os erros foram padronizados em um único JSON (`error`, `message`, `details`,
`timestamp`, `path`) com status `400`, `401`, `403`, `404`, `409`, `422` e `500`.

Os testes comprovam o funcionamento porque executam a API real contra o banco: validam o
fluxo positivo, verificam os códigos de erro negativos, conferem estoque e pontos antes e
depois de cada operação, repetem requisições em paralelo para idempotência e concorrência, e
consultam os logs de auditoria gerados. A coleção Postman com 47 requisições permite ao
corretor reproduzir os mesmos cenários.

Como evolução, permanecem as propostas de notificações, gateway real, relatórios,
anonimização automática, monitoramento e containerização, sem prejuízo do MVP entregue.

## Referências

EXPRESS. *Express 5 — API Reference*. Disponível em: https://expressjs.com. Acesso em: 22 nov.
2026.

NODE.JS. *Node.js v20 Documentation*. Disponível em: https://nodejs.org/docs. Acesso em: 22
nov. 2026.

OPENAPI INITIATIVE. *OpenAPI Specification 3.0.3*. Disponível em:
https://spec.openapis.org/oas/v3.0.3. Acesso em: 22 nov. 2026.

PRISMA. *Documentation — Prisma ORM*. Disponível em: https://www.prisma.io/docs. Acesso em:
22 nov. 2026.

UNINTER. *Projeto Multidisciplinar — Estudo de Caso: Rede “Raízes do Nordeste”*. 2026.

UNINTER. *Roteiro de Atividade Prática de Projeto Multidisciplinar — Trilha Back-End*. 2026.

ZOD. *Documentation*. Disponível em: https://zod.dev. Acesso em: 22 nov. 2026.

## Uso de Inteligência Artificial

A inteligência artificial foi utilizada como ferramenta de apoio na redação e organização textual do arquivo `README.md` do repositório, bem como na revisão geral, verificação de conformidade e consistência do projeto e de sua documentação, em conformidade com as orientações do edital (sem geração de código-fonte, regras de negócio ou respostas avaliativas da atividade prática).

- **Ferramenta:** Modelo de Linguagem (IA generativa).
- **Finalidade:** Revisão ortográfica, estruturação textual do `README.md` e auxílio na conferência de consistência dos entregáveis do projeto.
- **Trechos aproveitados:** Redação das instruções de instalação e execução no `README.md` e apontamentos na revisão da documentação.


