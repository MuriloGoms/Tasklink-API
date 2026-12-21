import {describe, it, expect, vi, beforeEach} from "vitest"
import jwt from "jsonwebtoken"
import { login } from "../../../src/modules/auth/AuthService.js"
import bcrypt from "bcrypt"
import * as UserRepository from "../../../src/modules/users/UserRepository.js"
import { HttpError } from "../../../src/utils/HttpError.js"


// exec the function and return the thrown error
async function catchError(fn){
    try{
        await fn()
    }
    catch(error){
        return error
    }
}

// replace the actual modules with fake versions
// this way, the test never touchs the database
vi.mock("../../../src/modules/users/UserRepository.js", () => ({
    findByEmail: vi.fn(), 
}));

vi.mock("bcrypt", () => ({
    default: { compare: vi.fn() },
}));

const userFromDatabase = {
    user_id: 1,
    user_name: "Murilo",
    user_email: "murilo@gmail.com",
    user_password: "monojett",
};

describe("AuthService.login", () => {
    beforeEach(() => {
        vi.clearAllMocks(); //clear all calls between the tests
        process.env.JWT_SECRET = "test-secret"
    })

    it("thrown an error when the email does not exists", async () => {
        UserRepository.findByEmail.mockResolvedValue(undefined);

        const error = await catchError(() => login("x@x", "123"));

        expect(error).toBeInstanceOf(HttpError);
        expect(error.status).toBe(401);
        expect(error.message).toBe("Email ou senha incorretos.")
        expect(bcrypt.compare).not.toHaveBeenCalled();
    })

    it("throws an error when the password is wrong", async () => {
        UserRepository.findByEmail.mockResolvedValue(userFromDatabase);
        bcrypt.compare.mockResolvedValue(false);

        const error = await catchError(() => login("murilo@gmail.com", "wrong"));

        expect(error).toBeInstanceOf(HttpError);
        expect(error.status).toBe(401);
        expect(error.message).toBe("Email ou senha incorretos.");
    })

    it("returns token and user data when credentials are correct", async () => {
        UserRepository.findByEmail.mockResolvedValue(userFromDatabase);
        bcrypt.compare.mockResolvedValue(true);

        const result = await login("murilo@gmail.com", "123");

        expect(result.user).toEqual({
            id: 1,
            name: "Murilo",
            email: "murilo@gmail.com",
        });
        expect(result.user).not.toHaveProperty("user_password");

        const payload = jwt.verify(result.token, process.env.JWT_SECRET);
        expect(payload.userId).toBe(1);
    })

})

