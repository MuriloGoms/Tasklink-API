import bcrypt from "bcrypt";
import database from "../../database/connection.js";
import { Result } from "pg";
import * as UserRepository from '../users/UserRepository.js';

export async function createUser(req, res) {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Verificação dos campos
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        message: "Todos os campos são obrigatórios.",
      });
    }

    // Verifica se as senhas estão iguais
    if(password !== confirmPassword){
      return res.status(400).json({
        message: "As senhas não são iguais."
      });
    }

    // Verificação da existencia do usuário
    const existingUser = await database.query(
      "SELECT user_id FROM users WHERE user_email = $1",
      [email],
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: "Esse email já está cadastrado.",
      });
    }

    // Criptografia da senha
    const passwordHash = await bcrypt.hash(password, 10);

    // Realizando cadastro do usuário
    await database.query(
      "INSERT INTO users (user_name, user_email, user_password) VALUES ($1, $2, $3)",
      [name, email, passwordHash],
    );

    // Mensagem de sucesso ao cadastrar usuário
    return res.status(201).json({
      message: "Usuário cadastrado com sucesso.",
    });
  } catch (err) {

    console.log(err);
    res.status(500).json({
      message: "Ocorreu um erro com a comunicação com o servidor.",
    });
  }
}

export async function getMe(req, res){
  try{
    console.log(req.user.userId);
    const user = await UserRepository.findById(req.user.userId);

    if(!user){
      return res.status(404).json({
        message: "Usuário não encontrado."
      });
    }

    return res.status(200).json({
      user
    });
  }
  catch(error){
    return res.satus(500).json({
      message: "Falha ao buscar o usuário."
    });
  }
}
