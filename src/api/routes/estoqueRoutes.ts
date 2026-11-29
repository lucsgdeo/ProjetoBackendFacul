import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as estoqueController from "../controllers/estoqueController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasEstoque = Router();

rotasEstoque.use(exigirAutenticacao);

rotasEstoque.get(
  "/:id/estoque",
  exigirPerfil(
    RoleUsuario.ATENDENTE,
    RoleUsuario.COZINHA,
    RoleUsuario.GERENTE
  ),
  estoqueController.listar
);

rotasEstoque.post(
  "/:id/estoque/movimentacoes",
  exigirPerfil(RoleUsuario.ATENDENTE, RoleUsuario.GERENTE),
  estoqueController.movimentar
);

const rotasEstoqueRecurso = Router();

rotasEstoqueRecurso.use(exigirAutenticacao);

rotasEstoqueRecurso.get(
  "/",
  exigirPerfil(
    RoleUsuario.ATENDENTE,
    RoleUsuario.COZINHA,
    RoleUsuario.GERENTE
  ),
  estoqueController.listarPorQuery
);

rotasEstoqueRecurso.post(
  "/movimentacoes",
  exigirPerfil(RoleUsuario.ATENDENTE, RoleUsuario.GERENTE),
  estoqueController.movimentarPorCorpo
);

export { rotasEstoque, rotasEstoqueRecurso };
