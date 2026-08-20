import { Router } from "express";
import { authentication } from "../../middlewares/authentication.js";
import { createTask } from "./TasksController.js";

const taskRoutes = Router();

taskRoutes.post("/task", authentication, createTask);

export default taskRoutes;