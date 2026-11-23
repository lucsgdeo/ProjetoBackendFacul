import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as unidadeController from "../controllers/unidadeController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasUnidade = Router();

// A listagem de unidades e produtos é pública para facilitar o app do cliente.
rotasUnidade.get("/", unidadeController.listar);
rotasUnidade.get("/:id", unidadeController.buscar);
rotasUnidade.get("/:id/produtos", unidadeController.listarProdutos);

rotasUnidade.post(
  "/",
  exigirAutenticacao,
  exigirPerfil(RoleUsuario.GERENTE),
  unidadeController.criar
);

export { rotasUnidade };
