const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatMessages = document.getElementById("chatMessages");
const quickQuestions = document.getElementById("quickQuestions");

// n8n production webhook
const WEBHOOK_URL = "https://technovabot.app.n8n.cloud/webhook/technova-chat" ;

// Business identifier
const BUSINESS_NAME = "TechNova";

// Prevent multiple simultaneous requests
let isSending = false;

// Load or create a conversation session
let sessionId = localStorage.getItem("technovaSessionId") || "";

// Messages kept for this browser tab, so a refresh does not wipe them
let history = [];
try {
  history = JSON.parse(sessionStorage.getItem("technovaChat")) || [];
} catch (error) {
  history = [];
}

function addMessage(message, sender, save = true) {
if (save) {
  history.push({ message, sender });
  try {
    sessionStorage.setItem("technovaChat", JSON.stringify(history.slice(-50)));
  } catch (error) {}
}

const row = document.createElement("div");
row.className = `message-row ${sender}-row`;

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
bubble.className = `message ${sender}-message`;
bubble.textContent = message;
bubble.style.whiteSpace = "pre-wrap";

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
async function getBotReply(message, contact = {}) {
const response = await fetch(WEBHOOK_URL, {
method: "POST",

headers: {
  "Content-Type": "application/json"
},

body: JSON.stringify({
  message: message,
  businessName: BUSINESS_NAME,
  sessionId: sessionId,
  ...contact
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

return data;
}

// Form shown inside the chat when a human is needed
function showHumanForm(question) {
  // Keep only one open form
  document.querySelectorAll(".human-row").forEach((row) => row.remove());

  const row = document.createElement("div");
  row.className = "message-row bot-row human-row";
  row.innerHTML =
    '<div class="bot-avatar">T</div>' +
    '<form class="human-form">' +
    '<strong>Send this to our team</strong>' +
    '<small>We will reply by email within 24 hours.</small>' +
    '<input name="customerName" placeholder="Your name" autocomplete="name" maxlength="80" required>' +
    '<input name="customerEmail" type="email" placeholder="Your email" autocomplete="email" maxlength="120" required>' +
    '<textarea name="details" rows="3" placeholder="How can we help?" maxlength="1500" required></textarea>' +
    '<button type="submit">Send</button>' +
    '<span class="form-status" role="status"></span>' +
    '</form>';

  const form = row.querySelector("form");
  form.elements.details.value = question;

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    const button = form.querySelector("button");
    const status = form.querySelector(".form-status");
    button.disabled = true;
    status.textContent = "Sending...";

    try {
      const data = await getBotReply(
        "I want to speak to a human. " + form.elements.details.value.trim(),
        {
          customerName: form.elements.customerName.value.trim(),
          customerEmail: form.elements.customerEmail.value.trim()
        }
      );
      if (!data.escalationRequired) throw new Error("Not escalated");
      form.innerHTML = "<strong>Thank you. Your request was submitted. We will reply by email within 24 hours.</strong>";
    } catch (error) {
      console.error("Form error:", error);
      button.disabled = false;
      status.textContent = "Could not send. Please try again.";
    }
  });

  chatMessages.appendChild(row);
  chatMessages.scrollTop = chatMessages.scrollHeight;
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
const data = await getBotReply(cleanMessage);

removeTyping();

addMessage(
  data.reply || "I received an empty response. Please try again.",
  "bot"
);

if (data.escalationRequired) showHumanForm(cleanMessage);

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

// Show the saved conversation again after a refresh
history.forEach((item) => addMessage(item.message, item.sender, false));
