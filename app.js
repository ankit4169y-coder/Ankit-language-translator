const setupScreen = document.getElementById("setup-screen");
const chatScreen = document.getElementById("chat-screen");
const usernameInput = document.getElementById("username");
const myLangSelect = document.getElementById("my-lang");
const targetLangSelect = document.getElementById("target-lang");
const liveTargetSelect = document.getElementById("live-target-lang");
const createBtn = document.getElementById("create-btn");
const joinBtn = document.getElementById("join-btn");
const roomInput = document.getElementById("room-input");
const roomDisplay = document.getElementById("room-display");
const copyBtn = document.getElementById("copy-btn");
const messagesBox = document.getElementById("messages");
const msgInput = document.getElementById("msg-input");
const micBtn = document.getElementById("mic-btn");
const sendBtn = document.getElementById("send-btn");

let currentUser = "Ankit";
let myLang = "Hindi";
let targetLang = "English";
let roomCode = "";

const langSpeechCodes = {
  Hindi: "hi-IN",
  English: "en-US",
  Telugu: "te-IN",
  Tamil: "ta-IN",
  Bhojpuri: "hi-IN",
  Spanish: "es-ES",
  French: "fr-FR"
};

function startSession(code) {
  currentUser = usernameInput.value.trim() || "Ankit";
  myLang = myLangSelect.value;
  targetLang = targetLangSelect.value;
  liveTargetSelect.value = targetLang;
  roomCode = code;

  roomDisplay.textContent = `● Translator + AI (${roomCode})`;
  setupScreen.classList.add("hidden");
  chatScreen.classList.remove("hidden");
}

createBtn.addEventListener("click", () => {
  const randomNum = Math.floor(100 + Math.random() * 900);
  startSession(`ANKIT-${randomNum}`);
});

joinBtn.addEventListener("click", () => {
  const code = roomInput.value.trim().toUpperCase();
  if (!code) return alert("Please enter a Room Code!");
  startSession(code);
});

liveTargetSelect.addEventListener("change", () => {
  targetLang = liveTargetSelect.value;
});

copyBtn.addEventListener("click", () => {
  navigator.clipboard.writeText(roomCode);
  copyBtn.textContent = "✅ Copied!";
  setTimeout(() => (copyBtn.textContent = "📋 Copy Code"), 2000);
});

function speakBoth(translationText, answerText, lang) {
  if (!("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();

  const speechLang = langSpeechCodes[lang] || "en-US";

  const u1 = new SpeechSynthesisUtterance(translationText);
  u1.lang = speechLang;
  u1.rate = 1.0;

  const u2 = new SpeechSynthesisUtterance(answerText);
  u2.lang = speechLang;
  u2.rate = 1.0;

  window.speechSynthesis.speak(u1);
  if (answerText) {
    window.speechSynthesis.speak(u2);
  }
}

async function processMessage() {
  const userText = msgInput.value.trim();
  if (!userText) return;
  msgInput.value = "";
  msgInput.placeholder = "Apni bhasha me likhein ya mic dabayein...";

  const chosenLang = liveTargetSelect.value;

  const userDiv = document.createElement("div");
  userDiv.className = "msg mine";
  userDiv.innerHTML = `
    <div class="msg-meta">${currentUser} (${myLang} → ${chosenLang})</div>
    <div>${userText}</div>
    <div class="msg-trans">Translating...</div>
  `;
  messagesBox.appendChild(userDiv);

  const aiDiv = document.createElement("div");
  aiDiv.className = "msg other";
  aiDiv.innerHTML = `
    <div class="msg-meta">🤖 AI Answer (${chosenLang})</div>
    <div class="ai-reply">Soch raha hoon...</div>
  `;
  messagesBox.appendChild(aiDiv);
  messagesBox.scrollTop = messagesBox.scrollHeight;

  const transBox = userDiv.querySelector(".msg-trans");
  const replyBox = aiDiv.querySelector(".ai-reply");

  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: userText, targetLang: chosenLang })
    });

    const data = await res.json();
    const translated = data.translation || userText;
    const answer = data.answer || "";

    transBox.innerHTML = `🌐 ${translated}`;
    replyBox.innerHTML = `${answer} <button class="copy-btn" style="margin-left:8px; padding:3px 8px;" onclick="window.replayVoice(this)" data-trans="${encodeURIComponent(translated)}" data-ans="${encodeURIComponent(answer)}" data-lang="${chosenLang}">🔊 Suno</button>`;

    speakBoth(translated, answer, chosenLang);
  } catch (err) {
    transBox.textContent = "Translation error!";
    replyBox.textContent = "Network ya server error!";
  }

  messagesBox.scrollTop = messagesBox.scrollHeight;
}

window.replayVoice = function (btn) {
  const t = decodeURIComponent(btn.getAttribute("data-trans"));
  const a = decodeURIComponent(btn.getAttribute("data-ans"));
  const l = btn.getAttribute("data-lang");
  speakBoth(t, a, l);
};

sendBtn.addEventListener("click", processMessage);
msgInput.addEventListener("keypress", (e) => {
  if (e.key === "Enter") processMessage();
});

// Clean Session Voice Recognition (Purana sentence kabhi merge nahi hoga)
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let recognition = null;
let isListening = false;
let sessionId = 0;

function destroyRecognition() {
  isListening = false;
  micBtn.classList.remove("listening");
  msgInput.placeholder = "Apni bhasha me likhein ya mic dabayein...";
  if (recognition) {
    recognition.onresult = null;
    recognition.onend = null;
    recognition.onerror = null;
    try { recognition.abort(); } catch (e) {}
    recognition = null;
  }
}

if (SpeechRecognition) {
  micBtn.addEventListener("click", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    // Agar mic pehle se chal raha hai toh stop karke bhejo
    if (isListening) {
      const currentText = msgInput.value.trim();
      destroyRecognition();
      if (currentText) {
        msgInput.value = currentText;
        processMessage();
      }
      return;
    }

    // Purana koi bhi session puri tarah clean karo
    destroyRecognition();
    msgInput.value = "";
    sessionId += 1;
    const activeSession = sessionId;

    const rec = new SpeechRecognition();
    recognition = rec;
    rec.lang = langSpeechCodes[myLangSelect.value] || "hi-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      if (activeSession !== sessionId) return;
      isListening = true;
      micBtn.classList.add("listening");
      msgInput.value = "";
      msgInput.placeholder = "🎙️ Sun raha hoon... Boliye!";
    };

    rec.onresult = (event) => {
      if (activeSession !== sessionId) return;

      let transcript = "";
      let isDone = false;
      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          isDone = true;
        }
      }

      msgInput.value = transcript.trim();

      if (isDone && msgInput.value) {
        const finalSentence = msgInput.value;
        destroyRecognition();
        msgInput.value = finalSentence;
        processMessage();
      }
    };

    rec.onerror = (event) => {
      if (activeSession !== sessionId) return;
      destroyRecognition();
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        alert("Mic blocked hai! Safari Settings > Websites > Microphone me Allow karein.");
      }
    };

    rec.onend = () => {
      if (activeSession !== sessionId) return;
      const leftoverText = msgInput.value.trim();
      destroyRecognition();
      if (leftoverText) {
        msgInput.value = leftoverText;
        processMessage();
      }
    };

    try {
      rec.start();
    } catch (e) {
      destroyRecognition();
    }
  });
} else {
  micBtn.addEventListener("click", () => {
    alert("Is browser me voice typing supported nahi hai. Google Chrome use karein!");
  });
}
