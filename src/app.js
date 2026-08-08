import express from 'express';
import userRoutes from './modules/users/userRoutes.js';
import cors from 'cors';

const app = express();

app.use(cors())
// Permite que o express interprete o JSON enviado pelo front
app.use(express.json());

app.use("/users", userRoutes);

export default app;