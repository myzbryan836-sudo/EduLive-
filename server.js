const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const mongoose = require("mongoose");
const path = require("path");
const session = require("express-session");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const adminRoutes = require("./routes/admin");

const PORT = Number(process.env.PORT || 3000);
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/edulive";
const SESSION_SECRET = process.env.SESSION_SECRET || "dev_secret_change_me";

mongoose
  .connect(MONGODB_URI)
  .then(() => {
    console.log("MongoDB connecté");
  })
  .catch((err) => {
    console.error("Erreur MongoDB:", err && err.message ? err.message : err);
  });

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.json());
app.set("trust proxy", 1);

const sessionMiddleware = session({
  name: "edulive.sid",
  secret: SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: "lax",
    secure: false,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  },
});

app.use(sessionMiddleware);

app.use(express.static(path.join(__dirname, "public")));

app.use("/api/auth", authRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => {
  res.redirect("/index.html");
});

io.use((socket, next) => {
  sessionMiddleware(socket.request, {}, next);
});

const roomMembers = new Map(); // room -> Set(socketId)

function getRoomSet(room) {
  const existing = roomMembers.get(room);
  if (existing) return existing;
  const created = new Set();
  roomMembers.set(room, created);
  return created;
}

function removeFromRoom(room, socketId) {
  const set = roomMembers.get(room);
  if (!set) return;
  set.delete(socketId);
  if (set.size === 0) roomMembers.delete(room);
}

io.on("connection", (socket) => {
  socket.on("join-room", ({ room }) => {
    const sessionUserId = socket.request && socket.request.session && socket.request.session.userId;
    if (!sessionUserId) {
      socket.emit("connect_error", new Error("Non authentifié"));
      return;
    }
    if (!room || typeof room !== "string") return;

    socket.join(room);
    socket.data.room = room;

    const set = getRoomSet(room);
    const existingPeers = Array.from(set);
    set.add(socket.id);

    socket.emit("room-peers", { peers: existingPeers });
    socket.to(room).emit("peer-joined", { peerId: socket.id });
  });

  socket.on("leave-room", ({ room }) => {
    const r = typeof room === "string" ? room : socket.data.room;
    if (!r) return;
    socket.leave(r);
    removeFromRoom(r, socket.id);
    socket.to(r).emit("peer-left", { peerId: socket.id });
    socket.data.room = null;
  });

  socket.on("signal", ({ room, to, sdp, candidate }) => {
    const r = typeof room === "string" ? room : socket.data.room;
    if (!r || typeof to !== "string") return;

    const set = roomMembers.get(r);
    if (!set || !set.has(socket.id) || !set.has(to)) return;

    io.to(to).emit("signal", { from: socket.id, sdp, candidate });
  });

  socket.on("disconnect", () => {
    const r = socket.data.room;
    if (!r) return;
    removeFromRoom(r, socket.id);
    socket.to(r).emit("peer-left", { peerId: socket.id });
  });
});

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Erreur serveur" });
});

server.listen(PORT, () => console.log(`http://localhost:${PORT}`));
