import { Router } from "express";
import { unlink } from "node:fs/promises";
import { authentication } from "../../middlewares/authentication.js";
import { uploadAttachment } from "../../middlewares/upload.js";
import { notify } from "../../realtime/socket.js";
import { HttpError } from "../../utils/HttpError.js";
import * as Messages from "./MessagesRepository.js";

const routes = Router();
routes.use(authentication);

routes.param("userId", (req, res, next, value) => {
  if (!/^\d{1,15}$/.test(value)) return next(new HttpError(400, "Usuário inválido."));
  next();
});

routes.get("/conversations", async (req, res) => {
  res.json({ rows: await Messages.listConversations(req.user.userId) });
});

// Abrir a conversa marca as mensagens recebidas como lidas
routes.get("/:userId", async (req, res) => {
  await Messages.markRead(req.user.userId, req.params.userId);
  res.json({ rows: await Messages.listBetween(req.user.userId, req.params.userId) });
});

routes.post("/:userId", uploadAttachment, async (req, res) => {
  const { userId } = req.user;
  const otherId = req.params.userId;

  try {
    const content = typeof req.body?.content === "string" ? req.body.content.trim() : "";

    if (!content && !req.file) throw new HttpError(400, "Escreva uma mensagem ou anexe um arquivo.");
    if (content.length > 2000) throw new HttpError(400, "A mensagem deve ter no máximo 2000 caracteres.");
    if (String(userId) === otherId || !(await Messages.canMessage(userId, otherId))) {
      throw new HttpError(403, "Você não pode enviar mensagens para este usuário.");
    }

    const message = await Messages.create({
      senderId: userId,
      receiverId: otherId,
      content,
      fileUrl: req.file ? `/uploads/${req.file.filename}` : null,
      fileName: req.file?.originalname ?? null,
    });

    notify([userId, otherId], { type: "message" });
    res.status(201).json(message);
  } catch (error) {
    if (req.file) await unlink(req.file.path).catch(() => {});
    throw error;
  }
});

export default routes;
