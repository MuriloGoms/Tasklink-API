import database from "../../database/connection.js";

// `db` permite gravar dentro da mesma transação da entrega/análise
export async function create(
  { senderId, receiverId, content = "", kind = "text", missionId = null, fileUrl = null, fileName = null },
  db = database,
) {
  const result = await db.query(
    `INSERT INTO messages (sender_id, receiver_id, content, kind, mission_id, attachment_url, attachment_name)
     VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
    [senderId, receiverId, content, kind, missionId, fileUrl, fileName],
  );

  return result.rows[0];
}

export async function listConversations(userId) {
  const result = await database.query(
    `WITH mine AS (
       SELECT *, CASE WHEN sender_id = $1 THEN receiver_id ELSE sender_id END AS other_id
         FROM messages WHERE sender_id = $1 OR receiver_id = $1
     ), last AS (
       SELECT DISTINCT ON (other_id) * FROM mine ORDER BY other_id, message_id DESC
     )
     SELECT l.other_id AS user_id, u.user_name, l.content, l.attachment_name, l.sent_at,
            (SELECT COUNT(*)::int FROM mine m
              WHERE m.other_id = l.other_id AND m.receiver_id = $1 AND m.read_at IS NULL) AS unread
       FROM last l JOIN users u ON u.user_id = l.other_id
      ORDER BY l.message_id DESC`,
    [userId],
  );

  return result.rows;
}

// Últimas 200 mensagens entre os dois, da mais antiga para a mais nova
export async function listBetween(userId, otherId) {
  const result = await database.query(
    `SELECT * FROM (
       SELECT msg.*, m.mission_title
         FROM messages msg LEFT JOIN missions m ON m.mission_id = msg.mission_id
        WHERE (msg.sender_id = $1 AND msg.receiver_id = $2)
           OR (msg.sender_id = $2 AND msg.receiver_id = $1)
        ORDER BY msg.message_id DESC LIMIT 200
     ) t ORDER BY message_id`,
    [userId, otherId],
  );

  return result.rows;
}

export async function markRead(userId, otherId) {
  await database.query(
    "UPDATE messages SET read_at = NOW() WHERE receiver_id = $1 AND sender_id = $2 AND read_at IS NULL",
    [userId, otherId],
  );
}

// Só conversa quem já tem histórico ou uma missão em comum
export async function canMessage(userId, otherId) {
  const result = await database.query(
    `SELECT 1 FROM messages
      WHERE (sender_id = $1 AND receiver_id = $2) OR (sender_id = $2 AND receiver_id = $1)
     UNION ALL
     SELECT 1 FROM user_tasks ut JOIN missions m ON m.mission_id = ut.mission_id
      WHERE (ut.user_id = $1 AND m.creator_id = $2) OR (ut.user_id = $2 AND m.creator_id = $1)
     LIMIT 1`,
    [userId, otherId],
  );

  return result.rowCount > 0;
}
