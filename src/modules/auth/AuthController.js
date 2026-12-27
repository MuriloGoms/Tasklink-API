import * as AuthService from "./AuthService.js";
import { HttpError } from "../../utils/HttpError.js";

// Esse arquivo realiza o login e devolve o token do usuário
export async function login(req, res) {
  const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";

  if (!email || !password) {
    return res.status(400).json({
      message: "Todos os campos são obrigatórios."
    });
  }

  const result = await AuthService.login(email, password);

  return res.status(200).json({
    message: "Login realizado com sucesso.",
    token: result.token, // Linha de teste, apagar depois
    user: result.user,
  });
}
