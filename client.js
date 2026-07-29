const socket = io();

const joinScreen = document.getElementById("join-screen");
const chatScreen = document.getElementById("chat-screen");
const usernameInput = document.getElementById("username-input");
const joinBtn = document.getElementById("join-btn");
const messageForm = document.getElementById("message-form");
const messageInput = document.getElementById("message-input");
const messagesDiv = document.getElementById("messages");
const userList = document.getElementById("user-list");
const typingIndicator = document.getElementById("typing-indicator");

let username = "";
let typingTimeout;

// Join chat
function joinChat() {
  const name = usernameInput.value.trim();
  if (!name) return;
  username = name;
  socket.emit("join", username);
  joinScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
  messageInput.focus();
}

joinBtn.addEventListener("click", joinChat);
usernameInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") joinChat();
});

// Send message
messageForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = messageInput.value.trim();
  if (!text) return;
  socket.emit("chatMessage", text);
  socket.emit("stopTyping");
  messageInput.value = "";
});

// Typing indicator (emit while user types)
messageInput.addEventListener("input", () => {
  socket.emit("typing");
  clearTimeout(typingTimeout);
  typingTimeout = setTimeout(() => socket.emit("stopTyping"), 1000);
});

// Receive a chat message
socket.on("chatMessage", (data) => {
  const div = document.createElement("div");
  const isOwn = data.username === username;
  div.classList.add("message");
  if (isOwn) div.classList.add("own");
  div.innerHTML = `<div class="meta">${data.username} • ${data.time}</div>${escapeHtml(data.text)}`;
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
});

// System messages (join/leave)
socket.on("systemMessage", (text) => {
  const div = document.createElement("div");
  div.classList.add("system-message");
  div.textContent = text;
  messagesDiv.appendChild(div);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
});

// Update online user list
socket.on("userList", (users) => {
  userList.innerHTML = "";
  users.forEach((u) => {
    const li = document.createElement("li");
    li.textContent = u;
    userList.appendChild(li);
  });
});

// Typing indicator display
socket.on("typing", (who) => {
  typingIndicator.textContent = `${who} is typing...`;
});

socket.on("stopTyping", () => {
  typingIndicator.textContent = "";
});

// Basic HTML escaping to prevent XSS
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}