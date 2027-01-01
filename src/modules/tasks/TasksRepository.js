import database from "../../database/connection.js";

// Colunas devolvidas ao front (o deadline vai como texto AAAA-MM-DD)
const COLUMNS = `
  m.mission_id,
  m.creator_id,
  m.mission_title,
  m.mission_description,
  m.mission_type,
  m.mission_reward,
  m.mission_deadline::text AS mission_deadline`;

export async function create({
  userId,
  title,
  description,
  type,
  reward,
  deadline,
}) {
  const result = await database.query(
    `INSERT INTO missions
       (creator_id, mission_title, mission_description, mission_type, mission_reward, mission_deadline, mission_status)
     VALUES ($1, $2, $3, $4, $5, $6, 'OPEN')
     RETURNING mission_id, creator_id, mission_title, mission_description,
               mission_type, mission_reward, mission_deadline::text AS mission_deadline, mission_status`,
    [userId, title, description, type, reward, deadline],
  );

  return result.rows[0];
}

// Missões abertas, no prazo, que não são do usuário e que ele ainda não aceitou
export async function listAvailable(userId) {
  const result = await database.query(
    `SELECT ${COLUMNS}, m.mission_status
       FROM missions m
      WHERE m.mission_status = 'OPEN'
        AND m.creator_id <> $1
        AND m.mission_deadline >= CURRENT_DATE
        AND NOT EXISTS (
          SELECT 1 FROM user_tasks ut
           WHERE ut.mission_id = m.mission_id AND ut.user_id = $1
        )
      ORDER BY m.mission_id DESC`,
    [userId],
  );

  return result.rows;
}

// Missões que o usuário aceitou (role = participant) e que ele criou (role = creator).
// As criadas por ele que estão com outra pessoa (IN_PROGRESS) não entram na lista:
// voltam a aparecer quando houver uma entrega para analisar.
export async function listByUser(userId) {
  const result = await database.query(
    `SELECT * FROM (
       SELECT ${COLUMNS},
              CASE ut.task_status
                WHEN 'accepted' THEN 'IN_PROGRESS'
                WHEN 'approved' THEN 'COMPLETED'
                ELSE UPPER(ut.task_status)
              END AS mission_status,
              'participant' AS role,
              ut.progress,
              ut.review_message,
              NULL::text AS delivery_message,
              NULL::text AS delivery_file_url,
              NULL::text AS delivery_user_name
         FROM user_tasks ut
         JOIN missions m ON m.mission_id = ut.mission_id
        WHERE ut.user_id = $1
       UNION ALL
       SELECT ${COLUMNS},
              m.mission_status::text AS mission_status,
              'creator' AS role,
              NULL::smallint AS progress,
              NULL::text AS review_message,
              ut.delivery_message,
              ut.proof_url AS delivery_file_url,
              u.user_name::text AS delivery_user_name
         FROM missions m
         LEFT JOIN user_tasks ut
           ON ut.mission_id = m.mission_id AND ut.task_status = 'in_review'
         LEFT JOIN users u ON u.user_id = ut.user_id
        WHERE m.creator_id = $1
          AND m.mission_status <> 'IN_PROGRESS'
     ) t
     ORDER BY mission_id DESC`,
    [userId],
  );

  return result.rows;
}

export async function findMissionForUpdate(client, missionId) {
  const result = await client.query(
    `SELECT mission_id, creator_id, mission_status,
              (mission_deadline < CURRENT_DATE) AS expired
         FROM missions
        WHERE mission_id = $1
          FOR UPDATE`,
    [missionId],
  );

  return result.rows[0];
}

export async function hasUserAccepted(client, userId, missionId) {
  const result = await client.query(
    "SELECT 1 FROM user_tasks WHERE user_id = $1 AND mission_id = $2",
    [userId, missionId],
  );

  return result.rowCount > 0;
}

export async function insertUserTask(client, userId, missionId) {
  await client.query(
    "INSERT INTO user_tasks (user_id, mission_id, task_status, accepted_at) VALUES ($1, $2, 'accepted', NOW())",
    [userId, missionId],
  );

}

export async function setMissionStatus(client, missionId, status) {
  await client.query(
    "UPDATE missions SET mission_status = $1 WHERE mission_id = $2",
    [status, missionId],
  );
}

export async function deleteUserTaks(client, missionId, userId) {
  const result = await client.query(
    "DELETE FROM user_tasks WHERE user_id = $1 AND mission_id = $2 AND task_status = 'accepted'",
    [userId, missionId],
  );

  return result.rowCount > 0;
}

export async function submitDelivery(client, userId, missionId, { message, fileUrl }){
  const result = await client.query(
    `UPDATE user_tasks
        SET task_status = 'in_review', delivery_message = $3, proof_url = $4,
            submitted_at = NOW(), review_message = NULL
      WHERE user_id = $1 AND mission_id = $2 AND task_status = 'accepted'`,
      [userId, missionId, message, fileUrl],
  );

  return result.rowCount > 0;
}

export async function reviewDelivery(client, missionId, { approved, message }) {
  const result = await client.query(
    `UPDATE user_tasks
        SET task_status = CASE WHEN $2::boolean THEN 'approved' ELSE 'accepted' END,
            progress = CASE WHEN $2::boolean THEN 100 ELSE progress END,
            completed_at = CASE WHEN $2::boolean THEN NOW() END,
            reviewed_at = NOW(),
            review_message = $3
      WHERE mission_id = $1 AND task_status = 'in_review'
      RETURNING user_id`,
    [missionId, approved, message],
  );

  return result.rows[0]?.user_id; // quem entregou
}
