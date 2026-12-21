import { describe, it, expect, vi, beforeEach } from "vitest";
import { registerService } from "../../../src/modules/users/UserService.js";
import { HttpError } from "../../../src/utils/HttpError.js";
import * as UserRepository from "../../../src/modules/users/UserRepository.js";
import bcrypt from "bcrypt";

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

vi.mock("bcrypt", () => ({
    default: { hash: vi.fn() },
}));

describe("UserService.register", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        bcrypt.hash.mockResolvedValue("hashed-password")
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
  
  it("create the user when the email is free", async () => {
    UserRepository.findByEmail.mockResolvedValue(undefined);
    UserRepository.create.mockResolvedValue({
        user_id: 2,
        user_name: "Murilo",
        user_email: "murilo@gmail.com"
    });

    const result = await registerService("Murilo", "murilo@gmail.com", "hash");

    expect(bcrypt.hash).toHaveBeenCalledWith("hash", 10);
    expect(UserRepository.create).toHaveBeenCalledWith(
        "Murilo",
        "murilo@gmail.com",
        "hashed-password",
    );
    expect(result).toEqual({ id: 2, name: "Murilo", email: "murilo@gmail.com" });
    expect(result).not.toHaveProperty("passwordHash");

  })
});
