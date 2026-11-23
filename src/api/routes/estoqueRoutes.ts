import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as estoqueController from "../controllers/estoqueController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasEstoque = Router();

rotasEstoque.use(exigirAutenticacao);

// A equipe da unidade pode consultar o saldo.
rotasEstoque.get(
  "/:id/estoque",
  exigirPerfil(
    RoleUsuario.ATENDENTE,
    RoleUsuario.COZINHA,
    RoleUsuario.GERENTE
  ),
  estoqueController.listar
);

// Entradas e saídas manuais de estoque ficam com atendente e gerente.
rotasEstoque.post(
  "/:id/estoque/movimentacoes",
  exigirPerfil(RoleUsuario.ATENDENTE, RoleUsuario.GERENTE),
  estoqueController.movimentar
);

// O mesmo recurso também é exposto em /estoque, com unidadeId no corpo/query,
// conforme o contrato sugerido no enunciado.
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
