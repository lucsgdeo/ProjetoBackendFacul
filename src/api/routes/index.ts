import { Router } from "express";
import { rotasAuth } from "./authRoutes";
import { rotasUsuario } from "./usuarioRoutes";
import { rotasUnidade } from "./unidadeRoutes";
import { rotasProduto } from "./produtoRoutes";
import { rotasEstoque, rotasEstoqueRecurso } from "./estoqueRoutes";
import { rotasPedido } from "./pedidoRoutes";
import { rotasPagamento } from "./pagamentoRoutes";
import { rotasFidelidade } from "./fidelidadeRoutes";
import { rotasAuditoria } from "./auditoriaRoutes";

// Junta todas as rotas em um único roteador.
const rotas = Router();

rotas.use("/auth", rotasAuth);
rotas.use("/usuarios", rotasUsuario);
rotas.use("/unidades", rotasUnidade);
rotas.use("/unidades", rotasEstoque);
rotas.use("/produtos", rotasProduto);
rotas.use("/estoque", rotasEstoqueRecurso);
rotas.use("/pedidos", rotasPedido);
rotas.use("/pagamentos", rotasPagamento);
rotas.use("/fidelidade", rotasFidelidade);
rotas.use("/auditoria", rotasAuditoria);

export { rotas };
