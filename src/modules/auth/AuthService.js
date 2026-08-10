import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import * as UserRepository from '../users/UserRepository.js';

// Esse arquivo cria o token JWT
export async function login(email, password) {
    const user = await UserRepository.findByEmail(email);

    if(!user){
        throw new Error("Email ou senha incorretos."); 
    }

    // Compara a senha digitada pelo usuario com a senha que esta no banco
    const passwordIsValid = await bcrypt.compare(password, user.user_password);

    if(!passwordIsValid){
        throw new Error("Email ou senha incorretos.");
    }

    const token = jwt.sign({
        userId: user.user_id,
        userEmail: user.user_email,
    },
    process.env.JWT_SECRET, {expiresIn: "1h",});

    return {
        token,
        user: {
            id: user.user_id,
            name: user.user_name,
            email: user.user_email,
        },
    };
}