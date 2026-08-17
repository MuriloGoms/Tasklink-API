import { Router } from "express";
import { login } from "./AuthController.js";
import { authentication } from "../../middlewares/authentication.js";
import { getMe } from "../users/UserController.js";

// Rotas de autenticação
const authRoutes = Router();

// Rota que vai fazer o login do usuario
authRoutes.post("/login", login);
authRoutes.get("/me", authentication, getMe)

export default authRoutes;