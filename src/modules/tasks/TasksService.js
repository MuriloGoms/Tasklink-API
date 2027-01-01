import database from "../../database/connection.js";
import * as TaskRepository from "./TasksRepository.js";
import * as Messages from "../messages/MessagesRepository.js";
import { notify } from "../../realtime/socket.js";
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

    const mission = await TaskRepository.findMissionForUpdate(client, missionId);

    if (!mission) {
      throw new HttpError(404, "Missão não encontrada.");
    }

    if (mission.mission_status !== "OPEN" || mission.expired) {
      throw new HttpError(409, "A missão escolhida não está disponível.");
    }

    if (String(mission.creator_id) === String(userId)) {
      throw new HttpError(409, "Você não pode aceitar sua própria missão.");
    }

    const already = await TaskRepository.hasUserAccepted(client, userId, missionId);

    if (already) {
      throw new HttpError(409, "Você já aceitou esta missão.");
    }

    await TaskRepository.insertUserTask(client, userId, missionId);

    // Only one per tasks: it no longer remains open
    await TaskRepository.setMissionStatus(client, missionId, "IN_PROGRESS");

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK").catch(() => {});

    throw error;
  } finally {
    client.release();
  }
}

// give up: remove the accept (only if was not delivered yet) and reopens the task
export async function abandonedTask(userId, missionId){
  const client = await database.connect();

  try{
    await client.query("BEGIN");

    await TaskRepository.findMissionForUpdate(client, missionId);

    const removed = await TaskRepository.deleteUserTaks(client, missionId, userId);

    if(!removed){
      throw new HttpError(409, "Você não pode desistir da missão.");
    }

    await TaskRepository.setMissionStatus(client, missionId, "OPEN");

    await client.query("COMMIT");
  }
  catch(error){
    await client.query("ROLLBACK").catch(() => {});

    throw error;
  }
  finally{
    client.release();
  }
}

// Open the transaction, lock the task and undo all in failure event
export async function withLockedMission(missionId, work){
  const client = await database.connect();

  try{
    await client.query("BEGIN");

    const task = await TaskRepository.findMissionForUpdate(client, missionId);

    if(!task){
      throw new HttpError(404, "Missão não encontrada.");
    }

    await work(client, task);
    await client.query("COMMIT");
  }
  catch(error){
    await client.query("ROLLBACK").catch(() => {});

    throw error;
  }
  finally{
    client.release();
  }
}

const cleanText = (value) => (typeof value === "string" ? value.trim() : "");

export async function deliverTask(userId, missionId, body = {}, file){
  const message = cleanText(body.message);

  if(!message && !file){
    throw new HttpError(400, "Anexe um arquivo ou escreva uma mensagem.");
  }

  if(message.length > 1000){
    throw new HttpError(400, "A mensagem deve ter no máximo 1000 caracteres.");
  }

  let recipients;

  await withLockedMission(missionId, async (client, mission) => {
    const sent = await TaskRepository.submitDelivery(client, userId, missionId, {
      message: message || null,
      fileUrl: file ? `/uploads/${file.filename}` : null,
    });

    if(!sent){
      throw new HttpError(409, "Essa task não está em andamento para você.");
    }

    await TaskRepository.setMissionStatus(client, missionId, "IN_REVIEW");

    // Registra a entrega no chat com o criador (o chat nasce na primeira mensagem)
    await Messages.create({
      senderId: userId,
      receiverId: mission.creator_id,
      content: message,
      kind: "delivery",
      missionId,
      fileUrl: file ? `/uploads/${file.filename}` : null,
      fileName: file?.originalname ?? null,
    }, client);

    recipients = [userId, mission.creator_id];
  });

  // Só avisa depois do COMMIT
  notify(recipients, { type: "message" });
}

export async function reviewTask(userId, missionId, body = {}) {
  const { decision } = body;
  const message = cleanText(body.message);

  if(decision !== "approve" && decision !== "reject"){
    throw new HttpError(400, "Decisão inválida");
  }

  if(decision === "reject" && !message){
    throw new HttpError(400, "Explique o motivo da recusa.");
  }

  if(message.length > 500){
    throw new HttpError(400, "A mensagem deve ter no máximo 500 caraceteres.");
  }

  const approved = decision === "approve";

  let recipients;

  await withLockedMission(missionId, async (client, mission) => {
    if(String(mission.creator_id) !== String(userId)){
      throw new HttpError(403, "Só o criador pode analisar essa task");
    }

    const participantId = await TaskRepository.reviewDelivery(client, missionId, { approved, message: message || null});

    if(!participantId){
      throw new HttpError(409, "Não a entrega aguardando análise.");
    }

    await TaskRepository.setMissionStatus(client, missionId, approved ? "COMPLETED" : "IN_PROGRESS");

    await Messages.create({
      senderId: userId,
      receiverId: participantId,
      content: message,
      kind: approved ? "approved" : "rejected",
      missionId,
    }, client);

    recipients = [userId, participantId];
  });

  notify(recipients, { type: "message" });
}
