import { Router } from "express";
import { authentication } from "../../middlewares/authentication.js";
import {
  acceptTask,
  createTask,
  getTask,
  getMyTasks,
} from "./TasksController.js";

const taskRoutes = Router();

taskRoutes.post("/task", authentication, createTask);
taskRoutes.post("/accepted_Task/:id/accepted", authentication, acceptTask);
taskRoutes.get("/getTasks", authentication, getTask);
taskRoutes.get("/getMyTasks", authentication, getMyTasks);

export default taskRoutes;
