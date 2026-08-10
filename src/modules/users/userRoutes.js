import { Router } from "express";
import {createUser, loginUser} from './UserController.js'

// Aqui estou criando as rotas do usuario
const userRoutes = Router();

// Rota que vai criar o usuario
userRoutes.post('/register' ,createUser);
userRoutes.post('/login', loginUser);


export default userRoutes;