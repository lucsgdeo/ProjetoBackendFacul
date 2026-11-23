# Diagramas de domínio

As versões em imagem estão disponíveis em
[`imagens/diagrama-classes.svg`](imagens/diagrama-classes.svg),
[`imagens/diagrama-casos-uso.svg`](imagens/diagrama-casos-uso.svg) e
[`imagens/diagrama-sequencia.svg`](imagens/diagrama-sequencia.svg), além das
versões PNG em alta resolução (3×). O diagrama de casos de uso foi desenhado
com os atores em ambos os lados e bonecos UML, para reduzir o cruzamento de
linhas.

Além do DER (`docs/DER.md`), o enunciado pede um **diagrama de classes** da
visão de domínio e um **diagrama de casos de uso**. O diagrama de sequência do
fluxo crítico ajuda a entender a integração com o pagamento mock.

### Casos de uso

Atores: **Cliente**, **Atendente**, **Cozinha**, **Gerente** e o sistema externo
**Gateway de Pagamento Mock**. Os principais casos de uso são: cadastrar cliente
e consentir LGPD, autenticar, consultar unidades/cardápio, consultar e movimentar
estoque, criar pedido multicanal, solicitar pagamento mock, atualizar status,
cancelar pedido com estorno, consultar fidelidade e consultar auditoria. O
código-fonte Mermaid está em [`casos-de-uso.mmd`](casos-de-uso.mmd).

## Diagrama de classes (domínio)

```mermaid
classDiagram
    class Usuario {
        +int id
        +string nome
        +string email
        +string senhaHash
        +RoleUsuario role
        +boolean ativo
        +boolean consentimentoLgpd
        +DateTime consentimentoLgpdEm
        +boolean consentimentoFidelidade
        +int pontosFidelidade
        +registrarCliente()
        +login()
        +atualizarConsentimento()
    }
    class Unidade {
        +int id
        +string nome
        +string cidade
        +string endereco
        +boolean ativo
        +listarProdutos()
    }
    class Produto {
        +int id
        +string nome
        +string descricao
        +decimal preco
        +boolean ativo
    }
    class Estoque {
        +int id
        +int unidadeId
        +int produtoId
        +int quantidade
        +movimentar(tipo, quantidade)
    }
    class Promocao {
        +int id
        +string nome
        +int percentual
        +int unidadeId
        +int produtoId
        +boolean ativo
        +DateTime inicio
        +DateTime fim
    }
    class Pedido {
        +int id
        +int clienteId
        +int unidadeId
        +CanalPedido canalPedido
        +StatusPedido status
        +FormaPagamento formaPagamento
        +decimal subtotal
        +decimal descontoPromocao
        +decimal descontoFidelidade
        +decimal total
        +int pontosUtilizados
        +string chaveIdempotencia
        +criarPedido()
        +alterarStatus(novoStatus)
        +processarPagamento()
    }
    class ItemPedido {
        +int id
        +int produtoId
        +int quantidade
        +decimal precoUnitario
        +int percentualDesconto
        +decimal subtotal
    }
    class Pagamento {
        +int id
        +int pedidoId
        +StatusPagamento status
        +decimal valor
        +string transacaoId
        +string mensagem
    }
    class MovimentacaoEstoque {
        +int id
        +int unidadeId
        +int produtoId
        +int usuarioId
        +TipoMovimentacaoEstoque tipo
        +int quantidade
        +string motivo
    }
    class MovimentacaoFidelidade {
        +int id
        +int clienteId
        +int pedidoId
        +TipoMovimentacaoFidelidade tipo
        +int pontos
        +string descricao
    }
    class LogAuditoria {
        +int id
        +int usuarioId
        +string acao
        +string entidade
        +string entidadeId
        +json detalhes
        +DateTime criadoEm
    }

    Usuario "1" --> "0..*" Pedido : cliente
    Usuario "1" --> "0..*" MovimentacaoEstoque : registra
    Usuario "1" --> "0..*" MovimentacaoFidelidade : possui
    Usuario "1" --> "0..*" LogAuditoria : executa
    Unidade "1" --> "0..*" Estoque : possui
    Unidade "1" --> "0..*" Pedido : recebe
    Unidade "1" --> "0..*" Promocao : oferece
    Unidade "1" --> "0..*" MovimentacaoEstoque : origem
    Produto "1" --> "0..*" Estoque : possui
    Produto "1" --> "0..*" ItemPedido : compoe
    Produto "1" --> "0..*" Promocao : alvo
    Produto "1" --> "0..*" MovimentacaoEstoque : alvo
    Pedido "1" --> "1..*" ItemPedido : contem
    Pedido "1" --> "0..1" Pagamento : possui
    Pedido "1" --> "0..*" MovimentacaoFidelidade : gera
```

## Diagrama de sequência do fluxo crítico

```mermaid
sequenceDiagram
    participant Cliente
    participant API
    participant PedidoService as PedidoService (application)
    participant Banco as PostgreSQL (Prisma)
    participant Gateway as Pagamento Mock

    Cliente->>API: POST /pedidos (canalPedido, itens)
    API->>PedidoService: criarPedido(dados, usuario, chave)
    PedidoService->>Banco: valida cliente, unidade, produtos e estoque
    PedidoService->>Banco: busca promoções ativas
    PedidoService->>Banco: registra PAGAMENTO_TENTATIVA
    PedidoService->>Gateway: processarPagamentoMock(total, simulação)
    Gateway-->>PedidoService: APROVADO ou RECUSADO
    alt Pagamento aprovado
        PedidoService->>Banco: transação: baixa estoque, grava pedido/itens/pagamento e credita pontos
        PedidoService-->>API: pedido CONFIRMADO
    else Pagamento recusado
        PedidoService->>Banco: grava pedido/pagamento sem baixar estoque
        PedidoService-->>API: pedido PAGAMENTO_RECUSADO
    end
    PedidoService->>Banco: registra resultado do pagamento e PEDIDO_CRIADO
    API-->>Cliente: 201 + pedido

    Cliente->>API: PATCH /pedidos/:id/status (COZINHA/ATENDENTE/GERENTE)
    API->>PedidoService: atualizarStatusDoPedido()
    PedidoService->>Banco: valida transição, atualiza status e registra auditoria
    API-->>Cliente: 200 + pedido
```
