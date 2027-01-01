import express from "express";
import cors from "cors";
import userRoutes from "./modules/users/userRoutes.js";
import authRoutes from "./modules/auth/authRoutes.js";
import taskRoutes from "./modules/tasks/tasksRoutes.js";
import messageRoutes from "./modules/messages/messagesRoutes.js";
import { errorHandler, notFound } from "./middlewares/errorHandler.js";
import { UPLOAD_DIR } from "./middlewares/upload.js";

const app = express();

// CORS_ORIGIN="http://localhost:5173,https://meusite.com" restringe as origens.
// Sem a variável, qualquer origem é aceita (como antes).
app.use(
  cors(
    process.env.CORS_ORIGIN
      ? { origin: process.env.CORS_ORIGIN.split(",").map((o) => o.trim()) }
      : undefined,
  ),
);

// Permite que o express interprete o JSON enviado pelo front
app.use(express.json());

app.get("/health", (req, res) => res.json({ status: "ok" }));

// Serve os anexos das entregas
app.use("/uploads", express.static(UPLOAD_DIR));

app.use("/users", userRoutes);
app.use("/auth", authRoutes);
app.use("/tasks", taskRoutes);
app.use("/messages", messageRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
