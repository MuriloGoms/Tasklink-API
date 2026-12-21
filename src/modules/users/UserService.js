import * as UserRepository from "../users/UserRepository.js";
import { HttpError } from "../../utils/HttpError.js";
import bcrypt from "bcrypt";

export async function registerService(name, email, password) {
  const existingUser = await UserRepository.findByEmail(email);

  if (existingUser) {
    throw new HttpError(409, "Email já cadastrado.");
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const created = await UserRepository.create(name, email, passwordHash) 

  return {
    id: created.user_id,
    name: created.user_name,
    email: created.user_email,
  };
}

export async function getById(id) {
    const found = UserRepository.findById(id);
    
    if(!found){
        throw new HttpError(404, "Usuário não encontrado.");
    }

    return {
        id: found.user_id,
        name: found.user_name,
        email: found.user_email,
    };
}
