import bcrypt from "bcrypt";
import database from "../../database/connection.js";
import { Result } from "pg";

export async function createUser(req, res) {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Verificação dos campos
    if (!name || !email || !password || !confirmPassword) {
      return res.status(400).json({
        message: "Todos os campos são obrigatórios.",
      });
    }

    // Verifica se as senhas estão iguais
    if(password !== confirmPassword){
      return res.status(400).json({
        message: "As senhas não são iguais."
      });
    }

    // Verificação da existencia do usuário
    const existingUser = await database.query(
      "SELECT user_id FROM users WHERE user_email = $1",
      [email],
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        message: "Esse email já está cadastrado.",
      });
    }

    // Criptografia da senha
    const passwordHash = await bcrypt.hash(password, 10);

    // Realizando cadastro do usuário
    await database.query(
      "INSERT INTO users (user_name, user_email, user_password) VALUES ($1, $2, $3)",
      [name, email, passwordHash],
    );

    // Mensagem de sucesso ao cadastrar usuário
    return res.status(201).json({
      message: "Usuário cadastrado com sucesso.",
    });
  } catch (err) {

    console.log(err);
    res.status(500).json({
      message: "Ocorreu um erro com a comunicação com o servidor.",
    });
  }
}

export async function loginUser(req, res) {
    
    const {email, password} = req.body;

    // Verificação dos campos
    if(!email || !password){
        return res.status(400).json({
            message: "Todos os campos são obrigatórios."
        });
    }

    // Verificação do email
    const result = await database.query('SELECT * FROM users WHERE user_email = $1', [email]);

    // Essa variavel guarda o usuario encontrado no banco
    const users = result.rows;

    if(users.length === 0){
        return res.status(401).json({
            message: "Email ou senha incorreto."
        });
    }
    const user = users[0];
    
    // Compara a senha criptografada com a senha digitada pelo usuario
    const passwordIsValid = await bcrypt.compare(password, user.user_password)

    // Verifica se a comparação das senhas é válida
    if(!passwordIsValid){
        return res.status(401).json({
            message: "Email ou senha incorreto."
        });
    }

    // Mensagem de succeso ao logar o usuario
    return res.status(201).json({
        message: "Login realizado com sucesso",
        user: {
            id: user.user_id,
            email: user.user_email,
        }
    });
}
