import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerService } from "../../../src/modules/users/UserService.js";
import { HttpError } from "../../../src/utils/HttpError.js";
import * as UserRepository from "../../../src/modules/users/UserRepository.js";

async function catchError(fn) {
  try {
    await fn();
  } catch (error) {
    return error;
  }
}

const userFromDatabase = {
  id: 1,
  name: "Murilo",
  email: "murilo@gmail.com",
  passwordHash: "94udjfkadsjf193dkfjakl",
};

vi.mock("../../../src/modules/users/UserRepository.js", () => ({
  findByEmail: vi.fn(),
  create: vi.fn(),
}));

describe("UserService.register", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

  it("throws 409 when the email already exists", async () => {
    UserRepository.findByEmail.mockResolvedValue(userFromDatabase);

    const error = await catchError(() =>
      registerService("Murilo", "murilo@gmail.com", "hash"),
    );

    expect(error).toBeInstanceOf(HttpError);
    expect(error.status).toBe(409);
    expect(error.message).toBe("Email já cadastrado.");
    expect(UserRepository.create).not.toHaveBeenCalled();
  });
});
