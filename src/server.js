import "dotenv/config";
import app from "./app.js";
import { initRealtime } from "./realtime/socket.js";

const missing = ["DB_URL", "JWT_SECRET"].filter((name) => !process.env[name]);

if (missing.length > 0) {
  console.error(`Variáveis de ambiente ausentes: ${missing.join(", ")}`);
  process.exit(1);
}

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`Servidor rodando na porta ${PORT}`);
});

initRealtime(server);
