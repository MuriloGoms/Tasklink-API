import bcrypt from "bcrypt";
import * as UserRepository from "./UserRepository.js";
import { HttpError } from "../../utils/HttpError.js";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 8;

const asText = (value) => (typeof value === "string" ? value.trim() : "");

export async function createUser(req, res) {
  const name = asText(req.body?.name);
  const email = asText(req.body?.email).toLowerCase();
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const confirmPassword =
    typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";

  if (!name || !email || !password || !confirmPassword) {
    throw new HttpError(400, "Todos os campos são obrigatórios.");
  }

  if (!EMAIL_REGEX.test(email)) {
    throw new HttpError(400, "Informe um e-mail válido.");
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new HttpError(
      400,
      `A senha deve ter pelo menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    );
  }

  if (password !== confirmPassword) {
    throw new HttpError(400, "As senhas não são iguais.");
  }

  if (await UserRepository.findByEmail(email)) {
    throw new HttpError(409, "Esse email já está cadastrado.");
  }

  // Criptografia da senha
  const passwordHash = await bcrypt.hash(password, 10);

  await UserRepository.create({ name, email, passwordHash });

  return res.status(201).json({ message: "Usuário cadastrado com sucesso." });
}

export async function getMe(req, res) {
  // O middleware de autenticação grava o token decodificado em req.user
  const found = await UserRepository.findById(req.user.userId);

  if (!found) {
    throw new HttpError(404, "Usuário não encontrado.");
  }

  const user = { id: found.user_id, name: found.user_name, email: found.user_email };

  // userData é um alias antigo: o AuthContext do front ainda lê esse nome
  return res.status(200).json({ user, userData: user });
}
