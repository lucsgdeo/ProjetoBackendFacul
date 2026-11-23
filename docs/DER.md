# Modelo de dados (DER)

Uma versão em imagem do diagrama está disponível em
[`imagens/der.svg`](imagens/der.svg) (vetorial) e
[`imagens/der.png`](imagens/der.png) (PNG com 3× a resolução original).

O banco foi modelado no Prisma (`prisma/schema.prisma`) e a migração gerada em
`prisma/migrations/`. O diagrama abaixo mostra as tabelas e os relacionamentos
usados no MVP.

```mermaid
erDiagram
    USUARIOS ||--o{ PEDIDOS : "cliente"
    USUARIOS ||--o{ MOVIMENTACOES_ESTOQUE : "registra"
    USUARIOS ||--o{ MOVIMENTACOES_FIDELIDADE : "possui"
    USUARIOS ||--o{ LOGS_AUDITORIA : "executa"
    UNIDADES ||--o{ ESTOQUES : "possui"
    UNIDADES ||--o{ PEDIDOS : "recebe"
    UNIDADES ||--o{ PROMOCOES : "oferece"
    UNIDADES ||--o{ MOVIMENTACOES_ESTOQUE : "origem"
    PRODUTOS ||--o{ ESTOQUES : "composicao"
    PRODUTOS ||--o{ ITENS_PEDIDO : "composicao"
    PRODUTOS ||--o{ PROMOCOES : "aplicavel"
    PRODUTOS ||--o{ MOVIMENTACOES_ESTOQUE : "produto"
    PEDIDOS ||--|{ ITENS_PEDIDO : "contem"
    PEDIDOS ||--o| PAGAMENTOS : "possui"
    PEDIDOS ||--o{ MOVIMENTACOES_FIDELIDADE : "gera"

    USUARIOS {
        int id PK
        string nome
        string email UK
        string senhaHash "nunca devolvido na API"
        RoleUsuario role "CLIENTE|ATENDENTE|COZINHA|GERENTE"
        boolean ativo
        boolean consentimentoLgpd
        datetime consentimentoLgpdEm
        boolean consentimentoFidelidade
        int pontosFidelidade
        datetime criadoEm
        datetime atualizadoEm
    }
    UNIDADES {
        int id PK
        string nome
        string cidade
        string endereco
        boolean ativo
        datetime criadoEm
        datetime atualizadoEm
    }
    PRODUTOS {
        int id PK
        string nome
        string descricao
        decimal preco "numeric(10,2)"
        boolean ativo
        datetime criadoEm
        datetime atualizadoEm
    }
    ESTOQUES {
        int id PK
        int unidadeId FK
        int produtoId FK
        int quantidade "saldo por unidade/produto"
        datetime atualizadoEm
    }
    PROMOCOES {
        int id PK
        string nome
        int percentual
        int unidadeId FK "opcional"
        int produtoId FK "opcional"
        boolean ativo
        datetime inicio
        datetime fim
        datetime criadoEm
    }
    PEDIDOS {
        int id PK
        int clienteId FK
        int unidadeId FK
        CanalPedido canalPedido "APP|TOTEM|BALCAO|PICKUP|WEB"
        StatusPedido status
        FormaPagamento formaPagamento
        decimal subtotal
        decimal descontoPromocao
        decimal descontoFidelidade
        decimal total
        int pontosUtilizados
        string chaveIdempotencia UK "opcional"
        string observacao
        datetime criadoEm
        datetime atualizadoEm
    }
    ITENS_PEDIDO {
        int id PK
        int pedidoId FK
        int produtoId FK
        int quantidade
        decimal precoUnitario
        int percentualDesconto
        decimal subtotal
    }
    PAGAMENTOS {
        int id PK
        int pedidoId FK, UK
        StatusPagamento status "PENDENTE|APROVADO|RECUSADO"
        decimal valor
        string mensagem
        string transacaoId
        datetime criadoEm
        datetime atualizadoEm
    }
    MOVIMENTACOES_ESTOQUE {
        int id PK
        int unidadeId FK
        int produtoId FK
        int usuarioId FK
        TipoMovimentacaoEstoque tipo "ENTRADA|SAIDA"
        int quantidade
        string motivo
        datetime criadoEm
    }
    MOVIMENTACOES_FIDELIDADE {
        int id PK
        int clienteId FK
        int pedidoId FK "opcional"
        TipoMovimentacaoFidelidade tipo "CREDITO|DEBITO"
        int pontos
        string descricao
        datetime criadoEm
    }
    LOGS_AUDITORIA {
        int id PK
        int usuarioId FK "opcional"
        string acao
        string entidade
        string entidadeId
        json detalhes
        string ip
        datetime criadoEm
    }
```

## Decisões de modelagem

- `Estoque` tem chave única `(unidadeId, produtoId)`: cada produto tem **um**
  saldo por unidade.
- `Pedido.chaveIdempotencia` é única e opcional. Um reenvio com a mesma chave
  devolve o pedido já criado, sem baixar estoque duas vezes.
- `ItemPedido` e `Pagamento` usam `ON DELETE CASCADE`; os demais relacionamentos
  são restrict (padrão do Prisma), para não apagar histórico por engano.
- Valores monetários usam `Decimal @db.Decimal(10,2)` no banco. Na saída da API
  são convertidos para `number` para simplificar o consumo.
- `Promocao` pode ser global (`unidadeId` e `produtoId` nulos), por unidade,
  por produto ou por unidade + produto. A API escolhe a promoção com maior
  percentual válida na data.
- A exclusão de produto é lógica (`ativo = false`), para não quebrar pedidos
  antigos.
- Índices foram criados em `clienteId`, `unidadeId`, `canalPedido` e `status`
  de `Pedido`, em `(unidadeId, produtoId)` de estoque e em `criadoEm` dos logs,
  que são os campos mais filtrados.

## Enums

| Enum | Valores |
| --- | --- |
| `RoleUsuario` | `CLIENTE`, `ATENDENTE`, `COZINHA`, `GERENTE` |
| `CanalPedido` | `APP`, `TOTEM`, `BALCAO`, `PICKUP`, `WEB` |
| `StatusPedido` | `AGUARDANDO_PAGAMENTO`, `CONFIRMADO`, `EM_PREPARO`, `PRONTO`, `ENTREGUE`, `CANCELADO`, `PAGAMENTO_RECUSADO` |
| `StatusPagamento` | `PENDENTE`, `APROVADO`, `RECUSADO` |
| `FormaPagamento` | `MOCK`, `PIX`, `CARTAO`, `DINHEIRO` |
| `TipoMovimentacaoEstoque` | `ENTRADA`, `SAIDA` |
| `TipoMovimentacaoFidelidade` | `CREDITO`, `DEBITO` |
