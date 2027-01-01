import { describe, it, expect, vi, beforeEach } from "vitest";
import * as Repo from "../../../src/modules/tasks/TasksRepository.js";
import { reviewTask, deliverTask, abandonedTask } from "../../../src/modules/tasks/TasksService.js";
import * as Messages from "../../../src/modules/messages/MessagesRepository.js";
import database from "../../../src/database/connection.js";

vi.mock("../../../src/database/connection.js", () => ({ default: { connect: vi.fn() } }));
vi.mock("../../../src/modules/tasks/TasksRepository.js", () => ({
  findMissionForUpdate: vi.fn(),
  setMissionStatus: vi.fn(),
  submitDelivery: vi.fn(),
  reviewDelivery: vi.fn(),
  deleteUserTaks: vi.fn(),
}));

vi.mock("../../../src/modules/messages/MessagesRepository.js", () => ({ create: vi.fn() }));

describe("entrega e análise", () => {
  let client;

  beforeEach(() => {
    vi.clearAllMocks();
    client = { query: vi.fn().mockResolvedValue({}), release: vi.fn() };
    database.connect.mockResolvedValue(client);
    Repo.findMissionForUpdate.mockResolvedValue({ creator_id: "1" });
    Repo.submitDelivery.mockResolvedValue(true);
    Repo.reviewDelivery.mockResolvedValue("2");
  });

  it.each([
    ["approve", true, "COMPLETED"],
    ["reject", false, "IN_PROGRESS"],
  ])("%s", async (decision, approved, status) => {
    await reviewTask(1, 10, { decision, message: " ok " });

    expect(Repo.reviewDelivery).toHaveBeenCalledWith(client, 10, { approved, message: "ok" });
    expect(Repo.setMissionStatus).toHaveBeenCalledWith(client, 10, status);
    expect(client.release).toHaveBeenCalledOnce();
    expect(Messages.create).toHaveBeenCalledWith(
      expect.objectContaining({ senderId: 1, receiverId: "2", missionId: 10 }),
      client,
    );
  });

  it("recusa sem motivo é rejeitada", async () => {
    await expect(reviewTask(1, 10, { decision: "reject" })).rejects.toMatchObject({ status: 400 });
  });

  it("grava o texto da entrega", async () => {
    await deliverTask(2, 10, { message: " feito " });

    expect(Repo.submitDelivery).toHaveBeenCalledWith(client, 2, 10, { message: "feito", fileUrl: null });
    expect(Messages.create).toHaveBeenCalledWith(
      expect.objectContaining({ senderId: 2, receiverId: "1", kind: "delivery", content: "feito" }),
      client,
    );
  });

  it("não reabre a missão de outra pessoa", async () => {
    Repo.deleteUserTaks.mockResolvedValue(false);

    await expect(abandonedTask(3, 10)).rejects.toMatchObject({ status: 409 });
    expect(Repo.setMissionStatus).not.toHaveBeenCalled();
  });
});
