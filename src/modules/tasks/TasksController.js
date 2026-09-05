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
      `SELECT 
      mission_id,
      creator_id,
      mission_title,
      mission_description,
      mission_reward,
      mission_deadline::text AS mission_deadline,
      mission_type 
      FROM missions WHERE mission_status = 'OPEN' ORDER BY mission_id DESC`,
    );

    if (response.rows.length == 0) {
      console.log(response);
      return res.status(400).json({
        message: "Não à missões disponíveis.",
      });
    }

    return res.status(200).json(response, {
      message: "Missão aceita com sucesso!"
    });
  } catch (error) {
    console.log(error);
    return res.status(500).json({
      message: "Não foi possível fazer a comunicação com o servidor",
      error,
    });
  }
}

export async function getMyTasks(req, res) {
   try{
    const userId = req.user.userId;

    const response = await database.query(
      `SELECT m.*
      FROM user_tasks ut
      JOIN missions m
          ON ut.mission_id = m.mission_id
      WHERE ut.user_id = $1`,
      [userId]
    );

    console.log("missões encontradas: " ,response.rows); // Ver a resposta do banco
    if(response.rows.length === 0){
      return res.status(400).json({
        rows: [],
        message: "Você ainda não aceitou nenhuma missão."
      });
    }

    return res.status(200).json({
      rows: response.rows
    });
   }
   catch(error){
    return res.status(500).json({
      message: "Não foi possível fazer a comunicação com o servidor"
    });
   }
}