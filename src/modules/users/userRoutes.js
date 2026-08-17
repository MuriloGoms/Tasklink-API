import { Router } from "express";
import {createUser, getMe} from './UserController.js'
import { authentication } from "../../middlewares/authentication.js";

// Aqui estou criando as rotas do usuario
const userRoutes = Router();

// Rota que vai criar o usuario
userRoutes.post('/register' ,createUser);


export default userRoutes;