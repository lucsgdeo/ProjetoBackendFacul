# LGPD, privacidade e segurança

Este documento deixa explícito o que a API coleta, por que coleta, qual é a
base legal e como os controles mínimos exigidos no enunciado aparecem no código.

## Dados pessoais coletados

| Dado | Onde fica | Finalidade | Base legal (LGPD, art. 7º) |
| --- | --- | --- | --- |
| Nome | `usuarios.nome` | Identificar o cliente na conta e nos pedidos | Execução de contrato (V) e consentimento (I) |
| E-mail | `usuarios.email` | Login e identificação | Execução de contrato (V) |
| Senha | `usuarios.senhaHash` (hash bcrypt) | Autenticação | Execução de contrato (V) |
| Perfil (`role`) | `usuarios.role` | Autorização por perfil | Execução de contrato (V) |
| Consentimento LGPD | `consentimentoLgpd` + `consentimentoLgpdEm` | Registrar a autorização para tratar dados | Consentimento (I) |
| Consentimento de fidelidade | `consentimentoFidelidade` | Autorizar pontos e histórico | Consentimento (I) |
| Pontos e movimentações | `pontosFidelidade`, `movimentacoes_fidelidade` | Programa de fidelização | Consentimento (I) |
| Pedidos e pagamentos | `pedidos`, `itens_pedido`, `pagamentos` | Atender e cobrar o pedido | Execução de contrato (V) |
| Endereço IP e ações | `logs_auditoria` | Rastrear ações sensíveis | Obrigação legal / legítimo interesse (II e IX) |

**Minimização:** não coletamos CPF, telefone, data de nascimento ou dados de
cartão. O pagamento é simulado e não recebe dados financeiros reais.

## Como o consentimento é registrado

- `POST /auth/register` exige `consentimentoLgpd = true`; caso contrário a API
  responde `422 CONSENTIMENTO_LGPD_OBRIGATORIO`.
- O aceite de fidelidade é um campo separado (`consentimentoFidelidade`), com
  data de registro do consentimento LGPD em `consentimentoLgpdEm`.
- `PATCH /usuarios/me/consentimento` permite alterar ambos e gera o log
  `CONSENTIMENTO_ATUALIZADO` com os novos valores.
- Sem consentimento de fidelidade, `GET /fidelidade/saldo` devolve `pontos: 0`
  e o histórico volta vazio — os dados não são expostos.
- O resgate de pontos em `POST /pedidos` só acontece com
  `consentimentoFidelidade = true`; sem isso a API responde `409
  CONSENTIMENTO_FIDELIDADE_NECESSARIO`.

## Controles técnicos implementados

- **Hash de senha:** bcryptjs, custo 10. `senhaHash` nunca aparece em
  resposta (função `removerSenha` na camada de aplicação).
- **Autenticação:** JWT assinado com `JWT_SECRET`, validado a cada requisição;
  a cada chamada a API confirma que o usuário do token continua ativo.
- **Autorização:** quatro perfis (`CLIENTE`, `ATENDENTE`, `COZINHA`, `GERENTE`)
  e middleware de role nas rotas sensíveis. Um cliente só acessa os próprios
  pedidos, pagamentos e pontos.
- **Logs de acesso a dados sensíveis:** além das ações de negócio
  (`PEDIDO_CRIADO`, `PAGAMENTO_TENTATIVA`, `PAGAMENTO_APROVADO/RECUSADO`,
  `STATUS_PEDIDO_ALTERADO`, `PEDIDO_CANCELADO`, `ESTOQUE_MOVIDO`), a API registra
  `LOGIN_REALIZADO`, `CONSENTIMENTO_ATUALIZADO`,
  `SALDO_FIDELIDADE_CONSULTADO` e `HISTORICO_FIDELIDADE_CONSULTADO`.
- **Validação de entrada:** Zod em todas as rotas; erros padronizados em JSON,
  sem devolver detalhes internos do banco.
- **Consulta parametrizada:** Prisma evita concatenação de SQL do usuário.

## Retenção e anonimização

Estratégia adotada/prevista para o MVP:

- Pedidos e pagamentos são mantidos para histórico e obrigações fiscais
  (referência: 5 anos). Produtos são desativados (`ativo = false`) em vez de
  apagados, para não quebrar pedidos antigos.
- Logs de auditoria são mantidos por 2 anos e identificam o usuário por id,
  e-mail e IP apenas quando necessário.
- Depois da revogação do consentimento de fidelidade, saldo e histórico deixam
  de ser exibidos. A rotina automática de **anonimização** (apagar nome/e-mail e
  manter apenas agregados sem identificação) está prevista como evolução e não
  é executada automaticamente neste MVP.
- O banco de produção deve ter backups criptografados e acesso restrito; o
  `.env` com `JWT_SECRET` e a senha do banco não é versionado.
