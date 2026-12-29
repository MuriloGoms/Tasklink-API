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

const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, done) => done(null, randomUUID() + EXTENSIONS[file.mimetype]),
  }),
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, done) => {
    if (EXTENSIONS[file.mimetype]) return done(null, true);
    done(new HttpError(400, "Envie uma imagem (JPG, PNG, WEBP) ou um PDF."));
  },
});

export const uploadProof = upload.single("file");