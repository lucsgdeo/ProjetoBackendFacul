import { Router } from "express";
import * as usuarioController from "../controllers/usuarioController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";

const rotasUsuario = Router();

rotasUsuario.use(exigirAutenticacao);

rotasUsuario.get("/me", usuarioController.perfil);
rotasUsuario.patch("/me/consentimento", usuarioController.atualizarConsentimento);

export { rotasUsuario };
