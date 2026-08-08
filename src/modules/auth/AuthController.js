import * as AuthService from './AuthService.js'

export async function login(req, res) {
    try {
        const {email, password} = req.body;

        if(!email || !password){
            return res.status(400).json({
                message: "Email ou senha incorretos."
            });
        }

        const result = await AuthService.login(email, password);

        return res.status(200).json({
            message: "Login realizado com sucesso.",
            token: result.token,
            user: result.user
        });
    }
    catch(error){
        return res.status(401).json({
            message: error.message
        });
    }
}