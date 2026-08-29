import * as TaskRepository from "./TasksRepository.js";
import database from "../../database/connection.js";

export async function createTask(req, res) {
  try {
    const { title, description, type, reward, deadline } = req.body;

    const userId = req.user.userId;

    const task = await TaskRepository.create({
      userId,
      title,
      description,
      type,
      reward,
      deadline,
    });

    return res.status(200).json(task);
  } catch (error) {
    return res.status(500).json({
      message: "Não foi possível criar a missão.",
      error: error.message,
    });
  }
}

export async function acceptTask(req, res) {
  try {
    const taskId = req.params.id;
    const userId = req.user.userId;

    //Buscar missao
    const existingTask = await database.query(
      "SELECT mission_id FROM missions WHERE mission_id = $1",
      [taskId],
    );

    //Verificar se esta disponivel
    if (existingTask.rows.length == 0) {
      return res.status(201).json({
        message: "A missão escolhida não esta disponível.",
      });
    }
    console.log("REQ.USER:", req.user);
    console.log("REQ.USER_ID:", req.user.userId);
    console.log("BODY:", req.body);
    console.log("PARAMS:", req.params);
    //Criar relacao user_tasks
    await database.query(
      "INSERT INTO user_tasks(user_id, mission_id, task_status, accepted_at) values ($1, $2, $3, NOW())",
      [userId, taskId, "accepted"],
    );
    //Atualizar task_status
    await database.query(
      "UPDATE missions SET mission_status = $1 WHERE mission_id = $2",
      ["IN_PROGRESS", taskId],
    );

    console.log("Aceitou a missão");
    return res.status(200).json({
      message: "Missão aceita com sucesso!",
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: error,
    });
  }
}

export async function getTask(req, res) {
  try {
    const response = await database.query(
      `SELECT * FROM missions WHERE mission_status = 'OPEN' ORDER BY mission_id DESC`,
    );

    if (response.rows.length == 0) {
      console.log(response);
      return res.status(400).json({
        message: "Não à missões disponíveis.",
      });
    }

    return res.status(200).json(response);
  } catch (error) {
    console.log(error);
    return res.status(400).json({
      message: "Não foi possível fazer a comunicação com o servidor",
      error,
    });
  }
}
