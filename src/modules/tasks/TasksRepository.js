import database from '../../database/connection.js'

export async function create({
    userId,
    title,
    description,
    type,
    reward,
    deadline
}){
    const result = await database.query(
        'INSERT INTO missions(creator_id, mission_title, mission_description, mission_type, mission_reward, mission_deadline) values ($1, $2, $3, $4, $5, $6) RETURNING *',
        [userId, title, description, type, reward, deadline]
    );

    return result.rows[0];
}