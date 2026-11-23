import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as pedidoController from "../controllers/pedidoController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

// Recurso /pagamentos, com operações sobre o pagamento de um pedido.
const rotasPagamento = Router();

rotasPagamento.use(exigirAutenticacao);

rotasPagamento.post(
  "/:pedidoId",
  exigirPerfil(
    RoleUsuario.CLIENTE,
    RoleUsuario.ATENDENTE,
    RoleUsuario.GERENTE
  ),
  pedidoController.pagarPorPedido
);

rotasPagamento.get(
  "/:pedidoId",
  pedidoController.buscarPagamentoPorPedido
);

export { rotasPagamento };
