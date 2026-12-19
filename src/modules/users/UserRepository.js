import database from "../../database/connection.js";

// Comparação sem diferenciar maiúsculas: "Ana@x.com" e "ana@x.com" são o mesmo e-mail
export async function findByEmail(email) {
  const result = await database.query(
    "SELECT * FROM users WHERE LOWER(user_email) = LOWER($1)",
    [email],
  );

  return result.rows[0];
}

export async function findById(id) {
  const result = await database.query(
    "SELECT user_id, user_name, user_email FROM users WHERE user_id = $1",
    [id],
  );

  return result.rows[0];
}

export async function create({ name, email, passwordHash }) {
  const result = await database.query(
    "INSERT INTO users (user_name, user_email, user_password) VALUES ($1, $2, $3) RETURNING user_id, user_name, user_email",
    [name, email, passwordHash],
  );

  return result.rows[0];
}
