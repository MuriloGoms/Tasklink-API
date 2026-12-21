import jwt from "jsonwebtoken";
import { HttpError } from "../utils/HttpError.js";

// middleware: verifica a validade do token
export function authentication(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return res.status(401).json({
      message: "Token não fornecido."
    })
  }

  const [type, token] = authHeader.split(" ");

  if (type?.toLowerCase() !== "bearer" || !token) {
    return res.status(401).json({
      message: "Token inválido."
    })
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({
      message: "Token inválido ou expirado."
    })
  }

  next();
}
