import database from "../../database/connection.js";
import * as TaskRepository from "./TasksRepository.js";
import { HttpError } from "../../utils/HttpError.js";

export const MISSION_TYPES = [
  "redes_sociais",
  "videos",
  "pesquisa",
  "apps",
  "indique",
  "especiais",
];

const MAX_REWARD = 100000;

// "Hoje" no fuso do Brasil, no formato AAAA-MM-DD (evita rejeitar prazo de hoje à noite)
function todayInBrazil() {
  return new Date().toLocaleDateString("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
}

export async function createTask(userId, body = {}) {
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description =
    typeof body.description === "string" ? body.description.trim() : "";
  const type = body.type;
  const reward = Number(body.reward);
  const deadline = typeof body.deadline === "string" ? body.deadline.slice(0, 10) : "";

  if (title.length < 3 || title.length > 120) {
    throw new HttpError(400, "O título deve ter entre 3 e 120 caracteres.");
  }

  if (!description || description.length > 1000) {
    throw new HttpError(400, "A descrição é obrigatória (máximo de 1000 caracteres).");
  }

  if (!MISSION_TYPES.includes(type)) {
    throw new HttpError(400, "Tipo de missão inválido.");
  }

  if (!Number.isFinite(reward) || reward <= 0 || reward > MAX_REWARD) {
    throw new HttpError(400, "Informe uma recompensa válida.");
  }

  const validDate =
    /^\d{4}-\d{2}-\d{2}$/.test(deadline) &&
    !Number.isNaN(new Date(`${deadline}T00:00:00Z`).getTime());

  if (!validDate) {
    throw new HttpError(400, "Informe uma data limite válida.");
  }

  if (deadline < todayInBrazil()) {
    throw new HttpError(400, "A data limite não pode estar no passado.");
  }

  return TaskRepository.create({
    userId,
    title,
    description,
    type,
    reward: Math.round(reward * 100) / 100,
    deadline,
  });
}

export function listAvailable(userId) {
  return TaskRepository.listAvailable(userId);
}

export function listByUser(userId) {
  return TaskRepository.listByUser(userId);
}

// A missão continua aberta para os outros usuários: o andamento de cada um
// fica em user_tasks. O FOR UPDATE evita dois aceites simultâneos da mesma missão.
export async function acceptTask(userId, missionId) {
  const client = await database.connect();

  try {
    await client.query("BEGIN");

    const found = await client.query(
      `SELECT mission_id, creator_id, mission_status,
              (mission_deadline < CURRENT_DATE) AS expired
         FROM missions
        WHERE mission_id = $1
          FOR UPDATE`,
      [missionId],
    );

    const mission = found.rows[0];

    if (!mission) {
      throw new HttpError(404, "Missão não encontrada.");
    }

    if (mission.mission_status !== "OPEN" || mission.expired) {
      throw new HttpError(409, "A missão escolhida não está disponível.");
    }

    if (String(mission.creator_id) === String(userId)) {
      throw new HttpError(403, "Você não pode aceitar a sua própria missão.");
    }

    const already = await client.query(
      "SELECT 1 FROM user_tasks WHERE user_id = $1 AND mission_id = $2",
      [userId, missionId],
    );

    if (already.rowCount > 0) {
      throw new HttpError(409, "Você já aceitou esta missão.");
    }

    await client.query(
      "INSERT INTO user_tasks (user_id, mission_id, task_status, accepted_at) VALUES ($1, $2, 'accepted', NOW())",
      [userId, missionId],
    );

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    throw error;
  } finally {
    client.release();
  }
}
