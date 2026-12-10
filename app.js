import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, push, onChildAdded } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

// YAHAN APNA FIREBASE CONFIG PASTE KAREIN (Firebase Console se copy karke)
const firebaseConfig = {
  apiKey: "AIzaSyBiJbAgdFIb4BgilDWbaj2YCr5SIg7DFls",
  authDomain: "ankit-language-translator.firebaseapp.com",
  databaseURL: "https://ankit-language-translator-default-rtdb.firebaseio.com",
  projectId: "ankit-language-translator",
  storageBucket: "ankit-language-translator.firebasestorage.app",
  messagingSenderId: "81841662039",
  appId: "1:81841662039:web:c33f9c8528ea1db595db12",
  measurementId: "G-4MVHHH0Q2Y"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

let currentRoom = "";
let myName = "";
let myLang = "Hindi";
const myUserId = "user_" + Math.random().toString(36).substring(2, 9);

const langVoiceMap = {
  Hindi: "hi-IN",
  English: "en-US",
  Telugu: "te-IN",
  Nepali: "ne-NP",
  Bengali: "bn-IN",
  Spanish: "es-ES",
  French: "fr-FR",
  Arabic: "ar-SA",
  Japanese: "ja-JP",
  Korean: "ko-KR",
  German: "de-DE",
  Russian: "ru-RU",
  Portuguese: "pt-BR"
};

// Create Room
window.createRoom = () => {
  const randomNum = Math.floor(100 + Math.random() * 900);
  const code = `ANKIT-${randomNum}`;
  enterRoom(code);
};

// Join Room
window.joinRoom = () => {
  const code = document.getElementById("roomCodeInput").value.trim().toUpperCase();
  if (!code) return alert("Please enter a Room Code!");
  enterRoom(code);
};

function enterRoom(code) {
  currentRoom = code;
  myName = document.getElementById("userName").value.trim() || "Guest";
  myLang = document.getElementById("userLang").value;

  document.getElementById("lobby").classList.add("hidden");
  document.getElementById("chatScreen").classList.remove("hidden");
  document.getElementById("displayRoomCode").innerText = currentRoom;

  listenForMessages();
}

// Send Message to Firebase
window.sendMessage = async () => {
  const input = document.getElementById("msgInput");
  const text = input.value.trim();
  if (!text) return;

  input.value = "";
  const messagesRef = ref(db, `rooms/${currentRoom}/messages`);
  await push(messagesRef, {
    senderId: myUserId,
    senderName: myName,
    senderLang: myLang,
    originalText: text,
    timestamp: Date.now()
  });
};

// Receive & Auto-Translate Messages
function listenForMessages() {
  const messagesRef = ref(db, `rooms/${currentRoom}/messages`);

  onChildAdded(messagesRef, async (snapshot) => {
    const msg = snapshot.val();
    const isMe = msg.senderId === myUserId;

    let displayText = msg.originalText;

    if (!isMe && msg.senderLang !== myLang) {
      try {
        const res = await fetch("/api/translate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text: msg.originalText, targetLang: myLang })
        });
        const data = await res.json();
        displayText = data.translatedText;
      } catch (e) {
        console.error("Translation error:", e);
      }
      speakText(displayText, myLang);
    }

    renderMessage(msg, displayText, isMe);
  });
}

function renderMessage(msg, displayText, isMe) {
  const box = document.getElementById("messagesBox");
  const div = document.createElement("div");
  div.className = `flex flex-col ${isMe ? "items-end" : "items-start"}`;

  div.innerHTML = `
    <span class="text-[11px] text-slate-400 mb-1">${msg.senderName} (${msg.senderLang})</span>
    <div class="max-w-[80%] px-4 py-2.5 rounded-2xl text-sm ${
      isMe ? "bg-indigo-600 text-white rounded-br-none" : "bg-slate-800 text-slate-100 rounded-bl-none"
    }">
      <p>${displayText}</p>
      ${!isMe && displayText !== msg.originalText ? `<p class="text-[11px] text-slate-400 mt-1 border-t border-slate-700 pt-1">Original: ${msg.originalText}</p>` : ""}
    </div>
  `;
  box.appendChild(div);
  box.scrollTop = box.scrollHeight;
}

// Text-to-Speech (Bol kar sunana)
function speakText(text, lang) {
  if (!("speechSynthesis" in window)) return;
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = langVoiceMap[lang] || "en-US";
  window.speechSynthesis.speak(utterance);
}

// Voice Mic (Speech-to-Text with 3s Silence Buffer)
let recognition;
let isListening = false;
let silenceTimer;

window.toggleMic = () => {
  if (isListening) return stopMic();

  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) return alert("Aapka browser Voice Mic support nahi karta. Google Chrome use karein.");

  recognition = new SpeechRecognition();
  recognition.lang = langVoiceMap[myLang] || "hi-IN";
  recognition.continuous = true;
  recognition.interimResults = true;

  recognition.onstart = () => {
    isListening = true;
    document.getElementById("voiceBanner").classList.remove("hidden");
    document.getElementById("micBtn").classList.add("animate-pulse");
  };

  recognition.onresult = (event) => {
    clearTimeout(silenceTimer);
    let transcript = "";
    for (let i = event.resultIndex; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }
    document.getElementById("msgInput").value = transcript;
    document.getElementById("liveTranscript").innerText = "🎙️ " + transcript;

    silenceTimer = setTimeout(() => {
      stopMic();
      sendMessage();
    }, 3000);
  };

  recognition.onerror = () => stopMic();
  recognition.start();
};

window.stopMic = () => {
  isListening = false;
  clearTimeout(silenceTimer);
  if (recognition) recognition.stop();
  document.getElementById("voiceBanner").classList.add("hidden");
  document.getElementById("micBtn").classList.remove("animate-pulse");
};

window.copyRoomCode = () => {
  navigator.clipboard.writeText(currentRoom);
  alert(`Room Code ${currentRoom} copy ho gaya! Apne dost ko bhejein.`);
};