import database from "../../database/connection.js";

export async function findByEmail(email) {
  const result = await database.query(
    'SELECT * FROM users WHERE user_email = $1', [email]
  );

  return result.rows[0];
}

export async function findById(id){
  const result = await database.query(
    'SELECT user_id, user_name, user_email FROM users WHERE user_id = $1', [id]
  );

  return result.rows[0];
}