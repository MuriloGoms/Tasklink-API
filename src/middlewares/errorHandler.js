import { HttpError } from "../utils/HttpError.js";

export function notFound(req, res) {
  res.status(404).json({ message: "Rota não encontrada." });
}

// Express 5 encaminha erros de funções async para cá automaticamente
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }

  if (err.name === "MulterError") {
    return res.status(400).json({ message: "Envie um único arquivo de até 10 MB." });
  }

  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ message: "JSON inválido." });
  }

  // Postgres: 22P02 = id em formato inválido, 23505 = violação de unicidade
  if (err.code === "22P02") {
    return res.status(400).json({ message: "Identificador inválido." });
  }

  if (err.code === "23505") {
    return res.status(409).json({ message: "Esse registro já existe." });
  }

  console.error(err);

  return res.status(500).json({
    message: "Ocorreu um erro com a comunicação com o servidor.",
  });
}
