import express from "express"

const app = express();

app.use(express.json());

app.get("/health", (req, res) => {
    return res.status(200).json({status: "ok"});
});

app.listen(3000, () => {
    console.log("API executando em http://localhost:3000");
});

//Criando rotas

app.get("/tasks", listTask);
app.post("/tasks", criarTask);
app.get("/tasks:id", showTask);
app.patch("/tasks:id", updateTask);
app.delete("/tasks:id", deleteTask);
