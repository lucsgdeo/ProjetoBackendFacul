# Arquitetura da API

## Camadas

```
src/
├── api/                 camada HTTP (Express)
│   ├── controllers/     leem req/res, validam e chamam a aplicação
│   ├── docs/            especificação OpenAPI
│   ├── middlewares/     autenticação, papéis, erros, pars helpers
│   ├── routes/          definição das rotas
│   └── schemas/         validações com Zod
├── application/         regras de negócio (casos de uso)
├── domain/              enums/regras puras e erros da aplicação
├── infrastructure/      Prisma, repositórios e serviço de pagamento mock
├── config/              variáveis de ambiente
├── app.ts               configuração do Express
└── server.ts            inicialização do servidor
```

A dependência aponta sempre para dentro: `api -> application -> domain`, e
`application -> infrastructure`. A camada de domínio não conhece Express nem
Prisma. Isso deixa o fluxo principal fácil de ler e de testar. Os enums de
domínio são reexportados em `src/domain/enums.ts` a partir do schema do Prisma,
evitando duplicar os valores permitidos.

### Aliases de recursos

Além das rotas principais, a API expõe aliases para casar com o contrato
sugerido no enunciado:

- `GET /estoque?unidadeId=...` e `POST /estoque/movimentacoes` (com
  `unidadeId` no corpo) — mesmos casos de uso de
  `/unidades/:id/estoque` e `/unidades/:id/estoque/movimentacoes`.
- `GET /pagamentos/:pedidoId` e `POST /pagamentos/:pedidoId` — mesmos casos de
  uso de `/pedidos/:id/pagamento`.

## Fluxo A: pedido -> pagamento -> status

1. `POST /pedidos` valida unidade ativa, produtos ativos e saldo de estoque.
2. Calcula subtotal, desconto de promoção e desconto de fidelidade (no máximo
   30% do subtotal).
3. Chama o serviço de pagamento simulado (`APROVADO` por padrão).
4. Grava pedido, itens, pagamento e movimentações de fidelidade em **uma
   transação**. O estoque só é baixado quando o pagamento é aprovado.
5. `PATCH /pedidos/:id/status` avança o status seguindo as transições
   permitidas. Um cancelamento de pedido confirmado devolve o estoque.
6. Cada etapa relevante gera um log de auditoria.

```mermaid
stateDiagram-v2
    [*] --> AGUARDANDO_PAGAMENTO
    AGUARDANDO_PAGAMENTO --> CONFIRMADO: pagamento aprovado
    AGUARDANDO_PAGAMENTO --> PAGAMENTO_RECUSADO: pagamento recusado
    PAGAMENTO_RECUSADO --> CONFIRMADO: nova tentativa aprovada
    CONFIRMADO --> EM_PREPARO: COZINHA / GERENTE
    EM_PREPARO --> PRONTO: COZINHA / GERENTE
    PRONTO --> ENTREGUE: ATENDENTE / GERENTE
    CONFIRMADO --> CANCELADO: GERENTE
    EM_PREPARO --> CANCELADO: GERENTE
    PRONTO --> CANCELADO: GERENTE
```

## Permissões

| Ação | CLIENTE | ATENDENTE | COZINHA | GERENTE |
| --- | :---: | :---: | :---: | :---: |
| Cadastrar cliente / logar | sim | sim | sim | sim |
| Listar unidades e produtos | sim | sim | sim | sim |
| Consultar estoque | não | sim | sim | sim |
| Movimentar estoque | não | sim | não | sim |
| Criar pedido | sim (próprio) | sim | não | sim |
| Listar/consultar pedidos | só os próprios | sim | sim | sim |
| `EM_PREPARO` / `PRONTO` | não | não | sim | sim |
| `ENTREGUE` | não | sim | não | sim |
| `CANCELADO` | não | não | não | sim |
| Tentar pagamento | só o próprio | sim | não | sim |
| Fidelidade | só a própria | sim (com `clienteId`) | sim | sim |
| Auditoria | não | não | não | sim |

## Formato de erro

Todas as respostas de erro passam pelo middleware global:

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

Status usados: `200` (consulta/atualização), `201` (criação), `204` (desativação
de produto), `400` (dados/parâmetros inválidos), `401` (sem token ou token
inválido), `403` (sem permissão), `404` (não encontrado), `409` (conflito de
regra de negócio), `422` (consentimento LGPD obrigatório), `500` (erro
inesperado).

## Segurança e LGPD

- Senhas são gravadas apenas como hash bcrypt (custo 10). Nenhuma resposta
  devolve `senhaHash`.
- Login devolve JWT assinado com `JWT_SECRET`; todas as rotas protegidas
  verificam o token e confirmam que o usuário continua ativo.
- O cadastro exige `consentimentoLgpd = true`. O resgate de pontos exige
  `consentimentoFidelidade = true`. Sem esse consentimento, saldo e histórico
  não revelam pontos.
- Logs de auditoria registram cadastro, login, criação de pedido, tentativa e
  resultado de pagamento, mudança de status, cancelamento e movimentação de
  estoque, com usuário, entidade, detalhes e data.
- Um cliente nunca consegue consultar pedidos, pagamentos ou pontos de outro
  cliente.
