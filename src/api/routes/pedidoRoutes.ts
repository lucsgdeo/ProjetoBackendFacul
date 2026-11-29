import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as pedidoController from "../controllers/pedidoController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasPedido = Router();

rotasPedido.use(exigirAutenticacao);

rotasPedido.post(
  "/",
  exigirPerfil(
    RoleUsuario.CLIENTE,
    RoleUsuario.ATENDENTE,
    RoleUsuario.GERENTE
  ),
  pedidoController.criar
);

rotasPedido.get("/", pedidoController.listar);
rotasPedido.get("/:id", pedidoController.buscar);

rotasPedido.patch(
  "/:id/status",
  exigirPerfil(
    RoleUsuario.ATENDENTE,
    RoleUsuario.COZINHA,
    RoleUsuario.GERENTE
  ),
  pedidoController.atualizarStatus
);

rotasPedido.post(
  "/:id/pagamento",
  exigirPerfil(
    RoleUsuario.CLIENTE,
    RoleUsuario.ATENDENTE,
    RoleUsuario.GERENTE
  ),
  pedidoController.pagar
);

rotasPedido.get("/:id/pagamento", pedidoController.buscarPagamento);

export { rotasPedido };
