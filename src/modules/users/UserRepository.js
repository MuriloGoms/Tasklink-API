import database from "../../database/connection.js";

export async function findByEmail(email) {
  const result = await database.query(
    'SELECT * FROM users WHERE user_email = $1', [email]
  );

  return result.rows[0];
}