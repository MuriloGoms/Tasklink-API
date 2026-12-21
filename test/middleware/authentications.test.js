import {describe, it, expect, vi, beforeEach} from "vitest"
import jwt from "jsonwebtoken"
import { authentication } from "../../src/middlewares/authentication.js"

// Build a fake "res". mockReturnValue(res) allows chain res.status().json({})
function buildRes(){
    const res = {} 
    res.status = vi.fn().mockReturnValue(res)
    res.json = vi.fn().mockReturnValue(res)
    return res
}

describe("authentication middleware", () => {
    beforeEach(() => {
        process.env.JWT_SECRET = "segredo-do-test"
    })

    it("return 401 when there is no authorization", () => {
        const req = { headers: {} };
        const res = buildRes();
        const next = vi.fn();

        authentication(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Token não fornecido."});
        expect(next).not.toHaveBeenCalled();
    })

    it("return 401 when the format isn't Bearer", () => {
        const req = { headers: { authorization: "basic abc"}};
        const res = buildRes();
        const next = vi.fn();

        authentication(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({ message: "Token inválido."})
    })

    it("return 401 when token is invalid", () => {
        const req = { headers: { authorization: "Bearer fake-token"}}
        const res = buildRes();
        const next = vi.fn();

        authentication(req, res, next);

        expect(res.status).toHaveBeenCalledWith(401);
        expect(res.json).toHaveBeenCalledWith({message: "Token inválido ou expirado."})
    })

    it("call next() and fill req.user when token is valid", () => {
        const token = jwt.sign({userId: 1}, process.env.JWT_SECRET);
        const req = {headers: { authorization: `Bearer ${token}`}};
        const res = buildRes();
        const next = vi.fn();

        authentication(req, res, next);

        expect(next).toHaveBeenCalledOnce();
        expect(req.user.userId).toBe(1);
    });
});