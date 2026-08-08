import database from "../../database/connection.js";

export async function findByEmail(email) {
  const result = await database.query(
    `
      SELECT
        user_id,
        user_name,
        user_email,
        user_password
      FROM users
      WHERE user_email = $1
      LIMIT 1
    `,
    [email]
  );

  return result.rows[0] || null;
}