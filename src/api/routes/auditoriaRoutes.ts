import { Router } from "express";
import { RoleUsuario } from "@prisma/client";
import * as auditoriaController from "../controllers/auditoriaController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";
import { exigirPerfil } from "../middlewares/roleMiddleware";

const rotasAuditoria = Router();

rotasAuditoria.use(exigirAutenticacao, exigirPerfil(RoleUsuario.GERENTE));

rotasAuditoria.get("/", auditoriaController.listar);

export { rotasAuditoria };
