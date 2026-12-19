import jwt from "jsonwebtoken";
import { HttpError } from "../utils/HttpError.js";

// middleware: verifica a validade do token
export function authentication(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    throw new HttpError(401, "Token não fornecido.");
  }

  const [type, token] = authHeader.split(" ");

  if (type?.toLowerCase() !== "bearer" || !token) {
    throw new HttpError(401, "Token inválido.");
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new HttpError(401, "Token inválido ou expirado.");
  }

  next();
}
