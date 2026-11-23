import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as produtoController from "../controllers/produtoController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasProduto = Router();

rotasProduto.get("/", produtoController.listar);
rotasProduto.get("/:id", produtoController.buscar);

rotasProduto.post(
  "/",
  exigirAutenticacao,
  exigirPerfil(RoleUsuario.GERENTE),
  produtoController.criar
);

rotasProduto.patch(
  "/:id",
  exigirAutenticacao,
  exigirPerfil(RoleUsuario.GERENTE),
  produtoController.atualizar
);

rotasProduto.delete(
  "/:id",
  exigirAutenticacao,
  exigirPerfil(RoleUsuario.GERENTE),
  produtoController.remover
);

export { rotasProduto };
