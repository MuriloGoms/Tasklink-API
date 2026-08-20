import * as TaskRepository from './TasksRepository.js'

export async function createTask(req, res){
    try{
        const { title, description, type, reward, deadline} = req.body;

        const userId = req.user.userId;

        const task = await TaskRepository.create({
            userId,
            title,
            description,
            type,
            reward,
            deadline
        });

    return res.status(200).json(task);
    }
    catch(error) {
        return res.status(500).json({
            message: "Não foi possível criar a missão.", error: error.message
        });
    }
}