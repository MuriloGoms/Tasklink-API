import { Router } from "express";
import { authentication } from "../../middlewares/authentication.js";
import { acceptTask, createTask } from "./TasksController.js";

const taskRoutes = Router();

taskRoutes.post("/task", authentication, createTask);
taskRoutes.post("/accepted_Task/:id/accepted", authentication, acceptTask);

export default taskRoutes;