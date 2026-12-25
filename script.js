const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const quickQuestions = document.getElementById("quickQuestions");

// n8n test webhook
const WEBHOOK_URL = "https://technovabot.app.n8n.cloud/webhook-test/technova-chat";

// Business identifier
const BUSINESS_NAME = "TechNova";

// Prevent multiple simultaneous requests
let isSending = false;

// Load or create a conversation session
let sessionId = localStorage.getItem("technovaSessionId") || "";

function addMessage(message, sender) {
const row = document.createElement("div");
row.className = "message-row ${sender}-row";

if (sender === "bot") {
const avatar = document.createElement("div");
avatar.className = "bot-avatar";
avatar.textContent = "T";
row.appendChild(avatar);
}

const group = document.createElement("div");
group.className = "message-group";

if (sender === "bot") {
const name = document.createElement("span");
name.className = "sender-name";
name.textContent = "TechNova Assistant";
group.appendChild(name);
}

const bubble = document.createElement("div");
bubble.className = "message ${sender}-message";
bubble.textContent = message;

group.appendChild(bubble);

const time = document.createElement("span");
time.className = "message-time";
time.textContent = "Just now";
group.appendChild(time);

row.appendChild(group);
chatMessages.appendChild(row);

chatMessages.scrollTop = chatMessages.scrollHeight;
}

function showTyping() {
const row = document.createElement("div");
row.className = "message-row bot-row";
row.id = "typingIndicator";

const avatar = document.createElement("div");
avatar.className = "bot-avatar";
avatar.textContent = "T";

const typing = document.createElement("div");
typing.className = "typing";

for (let i = 0; i < 3; i++) {
const dot = document.createElement("span");
typing.appendChild(dot);
}

row.appendChild(avatar);
row.appendChild(typing);
chatMessages.appendChild(row);

chatMessages.scrollTop = chatMessages.scrollHeight;
}

function removeTyping() {
const indicator = document.getElementById("typingIndicator");

if (indicator) {
indicator.remove();
}
}

// Send the customer's message to n8n
async function getBotReply(message) {
const response = await fetch(WEBHOOK_URL, {
method: "POST",

headers: {
  "Content-Type": "application/json"
},

body: JSON.stringify({
  message: message,
  businessName: BUSINESS_NAME,
  sessionId: sessionId
})

});

const data = await response.json();

if (!response.ok || data.success !== true) {
throw new Error(
data.reply || "The chatbot could not process your request."
);
}

// Save the session ID returned by n8n
if (data.sessionId) {
sessionId = data.sessionId;
localStorage.setItem("technovaSessionId", sessionId);
}

return data.reply;
}

// Handle message submission
async function sendMessage(message) {
const cleanMessage = message.trim();

if (!cleanMessage || isSending) return;

isSending = true;

addMessage(cleanMessage, "user");

userInput.value = "";
userInput.disabled = true;

showTyping();

try {
const reply = await getBotReply(cleanMessage);

removeTyping();

addMessage(
  reply || "I received an empty response. Please try again.",
  "bot"
);

} catch (error) {
removeTyping();

console.error("TechNova chatbot error:", error);

addMessage(
  "Sorry, I'm having trouble connecting to our support system. Please try again shortly.",
  "bot"
);

} finally {
isSending = false;
userInput.disabled = false;
userInput.focus();
}
}

// Handle normal message submission
chatForm.addEventListener("submit", function(event) {
event.preventDefault();

sendMessage(userInput.value);
});

// Handle quick question buttons
quickQuestions.addEventListener("click", function(event) {
const button = event.target.closest(".quick-btn");

if (!button) return;

const message = button.dataset.message;

sendMessage(message);
});
