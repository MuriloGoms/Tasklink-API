import * as TasksService from "./TasksService.js";
import { unlink } from "node:fs/promises";

export async function createTask(req, res) {
  const task = await TasksService.createTask(req.user.userId, req.body);

  return res.status(201).json(task);
}

export async function acceptTask(req, res) {
  await TasksService.acceptTask(req.user.userId, req.params.id);

  return res.status(200).json({ message: "Missão aceita com sucesso!" });
}

// Lista vazia é resposta normal (200), não erro
export async function getTask(req, res) {
  const rows = await TasksService.listAvailable(req.user.userId);

  return res.status(200).json({ rows });
}

export async function getMyTasks(req, res) {
  const rows = await TasksService.listByUser(req.user.userId);

  return res.status(200).json({ rows });
}

export async function abandonTask(req, res) {
  await TasksService.abandonedTask(req.user.userId, req.params.id)

  return res.status(200).json({ message: "Você desistiu da task." });
}

export async function deliverTask(req, res) {
  try{
    await TasksService.deliverTask(req.user.userId, req.params.id, req.body, req.file);
  }
  catch(error){
    if(req.file) await unlink(req.file.path).catch(() => {});
    throw error;
  }

  return res.status(200).json({
    message: "Task enviada para análise."
  });
}

export async function reviewTask(req, res){
  await TasksService.reviewTask(req.user.userId, req.params.id, req.body);

  return res.status(200).json({
    message: "Análise registrada."
  });
}
