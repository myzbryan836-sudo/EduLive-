const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");

mongoose.connect("mongodb://127.0.0.1:27017/edulive")
.then(() => console.log("MongoDB connecté"))
.catch(err => console.log("Erreur MongoDB:", err));

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.use(express.static("public"));

app.post("/register", async (req, res) => {
  const { email, password } = req.body;
  const hash = await bcrypt.hash(password, 10);
  await User.create({ email, password: hash, role: "user" });
  res.sendStatus(200);
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email });
  if (!user) return res.status(400).send("Utilisateur introuvable");

  const ok = await bcrypt.compare(password, user.password);
  if (!ok) return res.status(400).send("Mot de passe incorrect");

  res.json({ role: user.role });
});

app.get("/admin/users", async (req, res) => {
  const users = await User.find();
  res.json(users);
});

io.on("connection", socket => {
  socket.on("join-room", room => {
    socket.join(room);
    socket.to(room).emit("user-joined");

    socket.on("signal", data => {
      socket.to(room).emit("signal", data);
    });
  });
});

server.listen(3001, () => console.log("http://localhost:3001"));
