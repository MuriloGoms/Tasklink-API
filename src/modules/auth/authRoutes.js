import { Router } from "express";
import { login } from "./AuthController.js";

// Rotas de autenticação
const authRoutes = Router();

// Rota que vai fazer o login do usuario
authRoutes.post("/login", login);

export default authRoutes;