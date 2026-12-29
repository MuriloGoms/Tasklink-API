import { Router } from "express";
import { authentication } from "../../middlewares/authentication.js";
import {
  abandonTask,
  deliverTask,
  reviewTask,
  acceptTask,
  createTask,
  getTask,
  getMyTasks,
} from "./TasksController.js";
import { uploadProof } from "../../middlewares/upload.js";

const taskRoutes = Router();

taskRoutes.post("/task", authentication, createTask);
taskRoutes.post("/accepted_Task/:id/accepted", authentication, acceptTask);
taskRoutes.post("/:id/abandon", authentication, abandonTask);
taskRoutes.post("/:id/delivery", authentication, uploadProof, deliverTask);
taskRoutes.post("/:id/review", authentication, reviewTask);
taskRoutes.get("/getTasks", authentication, getTask);
taskRoutes.get("/getMyTasks", authentication, getMyTasks);

//testando bind mount
export default taskRoutes;
