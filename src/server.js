import "dotenv/config";
import app from "./app.js";

const missing = ["DB_URL", "JWT_SECRET"].filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Variáveis de ambiente ausentes: ${missing.join(", ")}`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});
