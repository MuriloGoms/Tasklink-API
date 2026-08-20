import express from 'express';
import userRoutes from './modules/users/userRoutes.js';
import cors from 'cors';
import authRoutes from './modules/auth/authRoutes.js';
import taskRoutes from './modules/tasks/tasksRoutes.js'

const app = express();

app.use(cors())
// Permite que o express interprete o JSON enviado pelo front
app.use(express.json());

app.use("/users", userRoutes);
app.use("/auth", authRoutes);
app.use("/mission", taskRoutes);

export default app;