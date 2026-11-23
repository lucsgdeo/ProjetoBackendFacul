import { Router } from "express";
import * as authController from "../controllers/authController";

const rotasAuth = Router();

rotasAuth.post("/register", authController.registrar);
rotasAuth.post("/login", authController.login);

export { rotasAuth };
