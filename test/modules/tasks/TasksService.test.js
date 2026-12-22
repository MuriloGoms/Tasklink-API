import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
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
  listAvailable: vi.fn(),
  listByUser: vi.fn(),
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

    // Freeze the time in 01:00 UTC day 16 = 22:00 day 15 in brazil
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

  it("Rejeita quando o body não é enviado", async () => {
    const error = await catchError(() => createTask(1));

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(400);
    expect(TasksRepository.create).not.toHaveBeenCalled();

  })

  it("Usa a mensagem certa para data no passado", async () => {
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

  it("Limpa os textos, arrendonda a recompesa e corta a data antes de salvar", async () => {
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

  it("retorna o que o respositorio devolveu", async () => {
      TasksRepository.create.mockResolvedValue({ mission_id: 42 });

      const result = await createTask(1, validBody);

      expect(result).toEqual({ mission_id: 42 });
    })
});
