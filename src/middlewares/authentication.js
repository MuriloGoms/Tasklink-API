import jwt from 'jsonwebtoken';

// middleware: verifica a validade do token
export function authentication(req, res, next){
    const authHeader = req.headers.authorization;

    if(!authHeader){
        return res.status(401).json({
            message: "Token não fornecido."
        });
    }

    const [type, token] = authHeader.split(" ");

    if(type !== "Bearer" || !token){
        return res.status(401).json({
            message: "Token inválido."
        });
    }

    try{
        const decoded = jwt.verify(token, process.env.JWT_SECRET);

        req.user = decoded.user;

        next();
    }
    catch(error){
        return res.status(401).json({
            message: "Token inválido ou expirado."
        });
    }
}