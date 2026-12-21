import { describe, it, expect, vi, beforeEach } from "vitest";
import * as TasksRepository from "../../../src/modules/tasks/TasksRepository.js";
import { createTask } from "../../../src/modules/tasks/TasksService.js";
import { HttpError } from "../../../src/utils/HttpError.js";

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
  listAvaliable: vi.fn(),
  listByUser: vi.fn(),
}));

describe("TasksService.createTask", async () => {
  const validBody = {
    title: "Seguir perfil",
    description: "Siga o perfil no instagram",
    type: "redes sociais",
    reward: 5,
    deadline: "2026-12-31",
  };

  beforeEach(() => {
    vi.clearAllMocks();

    // Freeze the time in 01:00 UTC day 16 = 22:00 day 15 in brazil
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-06-16T01:00:00Z")); 

    TasksRepository.create.mockResolvedValue({ mission_id: 1 });
  });

  it.each([
    ["Titulo curto demais(2 caracteres)", { title: "ab" }],
    ["Titulo longo demais(121 caracteres)", { title: "ab".repeat(121) }],
    ["Descrição vazia", { description: "  " }],
    ["Descrição longa demais(1001 caracteres)", { description: "a".repeat(1001)}],
    ["Tipo inválido", { type: "outro" }],
    ["Recompensa zero", { rerward: 0 }],
    ["Recompensa negativa", { reward: -5 }],
    ["Recompensa acima do máximo", { reward: 10001 }],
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

  it("Rejeita quando o body não é enviado", async () => {
    const error = await catchError(() => createTask(1));

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(400);
    expect(TasksRepository.create)

  })
});
