import { Router } from "express";
import * as fidelidadeController from "../controllers/fidelidadeController";
import { exigirAutenticacao } from "../middlewares/authMiddleware";

const rotasFidelidade = Router();

rotasFidelidade.use(exigirAutenticacao);

rotasFidelidade.get("/saldo", fidelidadeController.saldo);
rotasFidelidade.get("/historico", fidelidadeController.historico);

export { rotasFidelidade };
