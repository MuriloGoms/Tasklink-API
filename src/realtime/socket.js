import { WebSocketServer } from "ws";
import jwt from "jsonwebtoken";

// userId -> conexões abertas (um usuário pode ter várias abas)
const clients = new Map();

// O servidor só empurra avisos; o envio de mensagens é feito por HTTP
export function initRealtime(server) {
  const wss = new WebSocketServer({ server, path: "/ws", maxPayload: 4096 });

  wss.on("connection", (ws) => {
    let userId;
    let expires;
    // Sem autenticar em 5s, a conexão é encerrada
    const authTimeout = setTimeout(() => ws.close(4001), 5000);

    ws.alive = true;
    ws.on("pong", () => (ws.alive = true));
    ws.on("error", () => ws.terminate());

    // O token vai na primeira mensagem, para não aparecer na URL/logs
    ws.on("message", (raw) => {
      if (userId) return;

      try {
        const { token } = JSON.parse(raw);
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        userId = String(decoded.userId);
        clearTimeout(authTimeout);
        expires = setTimeout(() => ws.close(4001), decoded.exp * 1000 - Date.now());

        if (!clients.has(userId)) clients.set(userId, new Set());
        clients.get(userId).add(ws);
      } catch {
        ws.close(4001);
      }
    });

    ws.on("close", () => {
      clearTimeout(authTimeout);
      clearTimeout(expires);
      clients.get(userId)?.delete(ws);
      if (clients.get(userId)?.size === 0) clients.delete(userId);
    });
  });

  const heartbeat = setInterval(() => {
    for (const ws of wss.clients) {
      if (!ws.alive) ws.terminate();
      else {
        ws.alive = false;
        ws.ping();
      }
    }
  }, 30000);

  wss.on("close", () => clearInterval(heartbeat));
}

export function notify(userIds, payload) {
  const data = JSON.stringify(payload);

  for (const id of new Set(userIds.map(String))) {
    for (const ws of clients.get(id) ?? []) {
      if (ws.readyState === ws.OPEN) ws.send(data);
    }
  }
}
