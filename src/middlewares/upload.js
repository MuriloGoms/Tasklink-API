import multer from "multer";
import { mkdirSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { HttpError } from "../utils/HttpError.js";

export const UPLOAD_DIR = "uploads";
mkdirSync(UPLOAD_DIR, { recursive: true });

// A extensão vem do tipo aceito, nunca do nome enviado pelo usuário
const EXTENSIONS = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "application/pdf": ".pdf",
};

// No chat também são aceitos documentos
const DOCUMENTS = {
  ...EXTENSIONS,
  "text/plain": ".txt",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx",
};

const createUpload = (types, error) =>
  multer({
    storage: multer.diskStorage({
      destination: UPLOAD_DIR,
      filename: (req, file, done) => done(null, randomUUID() + types[file.mimetype]),
    }),
    defParamCharset: "utf8", // preserva acentos no nome do arquivo
    limits: { fileSize: 10 * 1024 * 1024, files: 1 },
    fileFilter: (req, file, done) => {
      if (types[file.mimetype]) return done(null, true);
      done(new HttpError(400, error));
    },
  }).single("file");

export const uploadProof = createUpload(EXTENSIONS, "Envie uma imagem (JPG, PNG, WEBP) ou um PDF.");
export const uploadAttachment = createUpload(DOCUMENTS, "Envie uma imagem, PDF, Word, Excel ou TXT.");
