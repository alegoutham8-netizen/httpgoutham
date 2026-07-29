const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const path = require("path");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

// Serve frontend files from the project root
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "chat.html"));
});

app.get("/api/data", (req, res) => {
  res.json({ message: "Backend connected", status: "ok" });
});

// Keep track of connected users: { socketId: username }
const onlineUsers = {};

io.on("connection", (socket) => {
  console.log("A user connected:", socket.id);

  // When a user joins with a username
  socket.on("join", (username) => {
    onlineUsers[socket.id] = username;
    io.emit("userList", Object.values(onlineUsers));
    socket.broadcast.emit("systemMessage", `${username} joined the chat`);
  });

  // When a user sends a message
  socket.on("chatMessage", (msg) => {
    const username = onlineUsers[socket.id] || "Unknown";
    const messageData = {
      username,
      text: msg,
      time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };
    io.emit("chatMessage", messageData); // broadcast to everyone, including sender
  });

  // Typing indicator
  socket.on("typing", () => {
    const username = onlineUsers[socket.id];
    socket.broadcast.emit("typing", username);
  });

  socket.on("stopTyping", () => {
    socket.broadcast.emit("stopTyping");
  });

  // When a user disconnects
  socket.on("disconnect", () => {
    const username = onlineUsers[socket.id];
    delete onlineUsers[socket.id];
    io.emit("userList", Object.values(onlineUsers));
    if (username) {
      socket.broadcast.emit("systemMessage", `${username} left the chat`);
    }
    console.log("A user disconnected:", socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});