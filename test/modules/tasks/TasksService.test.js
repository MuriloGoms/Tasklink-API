import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import * as TasksRepository from "../../../src/modules/tasks/TasksRepository.js";
import { acceptTask, createTask } from "../../../src/modules/tasks/TasksService.js";
import { HttpError } from "../../../src/utils/HttpError.js";
import database from "../../../src/database/connection.js";

async function catchError(fn) {
  try {
    await fn();
  } catch (error) {
    return error;
  }
}

vi.mock("../../../src/database/connection.js", () => ({
  default: { connect: vi.fn() },
}));

vi.mock("../../../src/modules/tasks/TasksRepository.js", () => ({
  create: vi.fn(),
  listAvailable: vi.fn(),
  listByUser: vi.fn(),
  findMissionForUpdate: vi.fn(),
  hasUserAccepted: vi.fn(),
  insertUserTask: vi.fn(),
  setMissionStatus: vi.fn(),
  deleteUserTask: vi.fn(),
}));

describe("TasksService.createTask", () => {
  const validBody = {
    title: "Seguir perfil",
    description: "Siga o perfil no instagram",
    type: "redes_sociais",
    reward: 5,
    deadline: "2026-12-31",
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Freeze time in 01:00 UTC day 16 = 22:00 day 15 in brazil
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-16T01:00:00Z")); 


    TasksRepository.create.mockResolvedValue({ mission_id: 1 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it.each([
    ["Titulo curto demais(2 caracteres)", { title: "ab" }],
    ["Titulo longo demais(121 caracteres)", { title: "a".repeat(121) }],
    ["Descrição vazia", { description: "  " }],
    ["Descrição longa demais(1001 caracteres)", { description: "a".repeat(1001)}],
    ["Tipo inválido", { type: "outro" }],
    ["Recompensa zero", { reward: 0 }],
    ["Recompensa negativa", { reward: -5 }],
    ["Recompensa acima do máximo", { reward: 100001 }],
    ["Recompensa que não é número", { reward: "abc" }],
    ["Data no formato errado", { deadline: "31/12/2026" }],
    ["Data inexistente", { deadline: "2026-13-46"}],
    ["Data no passado", { deadline: "2026-02-15"}],
  ])("rejeita %s com 400", async (_nome, override) => {
    const error = await catchError(() =>
      createTask(1, { ...validBody, ...override }),
    );

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(400);
    expect(TasksRepository.create).not.toHaveBeenCalled();
  });

  it("Reject when the body isn't sent", async () => {
    const error = await catchError(() => createTask(1));

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(400);
    expect(TasksRepository.create).not.toHaveBeenCalled();

  })

  it("Use the right message to date in the past ", async () => {
    const error = await catchError(() => createTask(1, { ...validBody, deadline: "2026-06-14" }));

    expect(error.message).toBe("A data limite não pode estar no passado.");
  })

  // Frontier: the last accept value for each rule
  it.each([
    ["Titulo com exatamente 3 caracteres", { title: "abc" }],
    ["Titulo com exatamente 120 caracteres", { title: "a".repeat(120) }],
    ["Descrição com exatamente 100000 caracteres", { description: "a".repeat(1000) }],
    ["Recomepensa no valor máximo", { reward: 100000 }],
    ["Prazo de hoje no horario do Brazil", { deadline: "2026-06-15"}],
  ])("aceita %s", async (_nome, override) => {
    await createTask(1, {...validBody, ...override });

    expect(TasksRepository.create).toHaveBeenCalled();
  });

  it("clear the texts, round up the rewards and trim the date before saveing ", async () => {
    await createTask(7, {
      title: "  Seguir perfil  ",
      description: "  Siga o perfil  ",
      type: "apps",
      reward: 5.456,
      deadline: "2026-12-31T01:00:00Z",
    });
    
    expect(TasksRepository.create).toHaveBeenCalledWith({
      userId: 7,
      title: "Seguir perfil",
      description: "Siga o perfil",
      type: "apps",
      reward: 5.46,
      deadline: "2026-12-31",
    });
  })

  it("returns what the repository returned ", async () => {
      TasksRepository.create.mockResolvedValue({ mission_id: 42 });

      const result = await createTask(1, validBody);

      expect(result).toEqual({ mission_id: 42 });
    })
});

describe("TasksService.acceptTasks", () => {
  const openMission = {
    mission_id: 10,
    creator_id: 1,
    mission_status: "OPEN",
    expired: false,
  };

  //
  let client;

  const comand = () => client.query.mock.calls.map(([sql]) => sql);

  beforeEach(() => {
    vi.clearAllMocks();

    client = { query: vi.fn().mockResolvedValue({}), release: vi.fn()};
    database.connect.mockResolvedValue(client);

    TasksRepository.findMissionForUpdate.mockResolvedValue(openMission);
    TasksRepository.hasUserAccepted.mockResolvedValue(false);
    TasksRepository.insertUserTask.mockResolvedValue(undefined);
    
  });

  it.each([
    ["a missão não existe", undefined, false, 404, "Missão não encontrada."],
    [
      "a missão não está aberta",
      {...openMission, mission_status: "IN_PROGRESS"},
      false,
      409,
      "A missão escolhida não está disponível.",
    ],
    [
      "a missão está expirada",
      {...openMission, expired: true},
      false,
      409,
      "A missão escolhida não está disponível.",
    ],
    [
      "o usuário é o criador da missão",
      {...openMission, creator_id: "2"}, // String in database, token number
      false,
      409,
      "Você não pode aceitar sua própria missão.",
    ],
    [
      "o usuário já aceitou a missão",
      openMission,
      true,
      409,
      "Você já aceitou esta missão.",
    ],
  ])("rejeita quando %s", async (_nome, mission, alreadyAccepted, status, message) => {
    TasksRepository.findMissionForUpdate.mockResolvedValue(mission);
    TasksRepository.hasUserAccepted.mockResolvedValue(alreadyAccepted);

    const error = await catchError(() => acceptTask(2, 10));

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(status);
    expect(error.message).toBe(message);

    //in the event of any failure, undo the transaction, don't record anything and give back the connection
    expect(comand()).toContain("ROLLBACK");
    expect(comand()).not.toContain("COMMIT");
    expect(TasksRepository.insertUserTask).not.toHaveBeenCalled()
    expect(client.release).toHaveBeenCalledOnce();

  })

  it("it doesn't check whether you've already accepted it when the mission isn't even available yet", async () => {
    TasksRepository.findMissionForUpdate.mockResolvedValue({
      ...openMission, mission_status: "CLOSED",
    });

    await catchError(() => acceptTask(2, 10));

    expect(TasksRepository.hasUserAccepted).not.toHaveBeenCalled();
  });

  it("accept a task: record in user_tasks and confirm the transaction", async () => {
    await acceptTask(2, 10);

    // The check receive the SAME transaction client
    expect(TasksRepository.findMissionForUpdate).toHaveBeenCalledWith(client, 10);
    expect(TasksRepository.hasUserAccepted).toHaveBeenCalledWith(client, 2, 10);
    expect(TasksRepository.insertUserTask).toHaveBeenCalledWith(client, 2, 10);

    expect(comand()).toEqual(["BEGIN", "COMMIT"]);
  })

  it("guive back the connection to pool when it works too", async () => {
    await acceptTask(2, 10);

    expect(client.release).toHaveBeenCalledOnce();
  })

  it("undo the transaction and give connection back in the event of any database failure", async () => {
    const databaseError = new Error("conexão perdida");
    TasksRepository.insertUserTask.mockRejectedValue(databaseError);

    const error = await catchError(() => acceptTask(2, 10));

    expect(error).toBe(databaseError);
    expect(comand()).toContain("ROLLBACK");
    expect(comand()).not.toContain("COMMIT");
    expect(client.release).toHaveBeenCalledOnce();
  })
})
