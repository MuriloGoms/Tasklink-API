import * as AuthService from './AuthService.js'

// Esse arquivo realizada o login e gera o token do usuário
export async function login(req, res) {
    try {
        const {email, password} = req.body;

        // Verificação dos campos
        if(!email || !password){
            return res.status(400).json({
                message: "Todos os campos são obrigatórios."
            });
        }

        // Executa a função que gera o token do usuário
        const result = await AuthService.login(email, password);

        return res.status(200).json({
            message: "Login realizado com sucesso.",
            token: result.token, // Retorna o token do usuário
            user: result.user // Retorna as informações do usuário
        });
    }
    catch(error){
        return res.status(401).json({
            message: error.message
        });
    }
}