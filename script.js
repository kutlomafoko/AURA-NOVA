
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

function toast(message) {
    const t = $("#toast");
    if (!t) return;

    t.textContent = message;
    t.classList.add("show");

    clearTimeout(window._toastTimer);

    window._toastTimer = setTimeout(() => {
        t.classList.remove("show");
    }, 2400);
}


// =====================================
// AURA NOVA VOICE AND EXPRESSIONS
// =====================================

let auraVoiceEnabled = false;

const auraDisplay = $("#auraVisual");
const auraStatus = $("#auraStatus");
const voiceToggle = $("#voiceToggle");
const auraFace = $("#auraFace");
const auraPlaceholder = $("#auraPlaceholder");

function setAuraSpeaking(active) {
    if (auraDisplay) {
        auraDisplay.classList.toggle("is-speaking", active);
    }

    if (auraStatus) {
        auraStatus.textContent = active ? "AURA IS SPEAKING" : "READY TO CONNECT";
    }
}

function say(message) {
    if (!("speechSynthesis" in window)) {
        toast("Speech is not supported in this browser.");
        return;
    }

    speechSynthesis.cancel();
    setAuraSpeaking(false);

    const utterance = new SpeechSynthesisUtterance(message);

    utterance.rate = 0.94;
    utterance.pitch = 1.12;
    utterance.volume = 1;

    const voices = speechSynthesis.getVoices();

    const preferredVoice = voices.find(voice =>
        /female|samantha|zira|victoria|karen|moira|aria|jenny/i.test(voice.name)
    );

    if (preferredVoice) {
        utterance.voice = preferredVoice;
    }

    utterance.onstart = () => {
        setAuraSpeaking(true);
    };

    utterance.onend = () => {
        setAuraSpeaking(false);
    };

    utterance.onerror = () => {
        setAuraSpeaking(false);
    };

    speechSynthesis.speak(utterance);
}

// Show placeholder if the portrait file is missing
if (auraFace && auraPlaceholder) {
    auraFace.addEventListener("load", () => {
        auraPlaceholder.style.display = "none";
    });

    auraFace.addEventListener("error", () => {
        auraFace.hidden = true;
        auraPlaceholder.style.display = "flex";
    });
}

// VOICE TOGGLE
if (voiceToggle) {
    voiceToggle.addEventListener("click", () => {
        auraVoiceEnabled = !auraVoiceEnabled;

        voiceToggle.dataset.on = String(auraVoiceEnabled);

        const label = voiceToggle.querySelector("small");

        if (label) {
            label.textContent = auraVoiceEnabled ? "VOICE ON" : "VOICE OFF";
        }

        if (auraVoiceEnabled) {
            say("Hello! I am AURA NOVA. My voice system is now active.");
        } else {
            speechSynthesis.cancel();
            setAuraSpeaking(false);
            toast("AURA voice is off.");
        }
    });
}

// GREETING BUTTON
const greet = $("#greetButton");

if (greet) {
    greet.addEventListener("click", () => {
        say("Hello! I am AURA NOVA. It is lovely to have you here. What shall we explore together today?");
    });
}

// STOP SPEAKING
const stopAura = $("#stopAura");

if (stopAura) {
    stopAura.addEventListener("click", () => {
        if ("speechSynthesis" in window) {
            speechSynthesis.cancel();
        }

        setAuraSpeaking(false);
        toast("AURA has stopped speaking.");
    });
}

// =====================================
// AURA CONVERSATION
// =====================================

const chatForm = $("#chatForm");
const chatInput = $("#chatInput");
const chatMessages = $("#chatMessages");

function addAuraMessage(message, sender = "aura") {
    if (!chatMessages) return;

    const row = document.createElement("div");
    row.className = "message-row";

    if (sender === "user") {
        row.classList.add("user-message");

        const icon = document.createElement("span");
        icon.className = "message-icon";
        icon.textContent = "YOU";

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        bubble.appendChild(paragraph);
        row.append(icon, bubble);
    } else {
        const icon = document.createElement("span");
        icon.className = "message-icon";
        icon.textContent = "✧";

        const bubble = document.createElement("div");
        bubble.className = "message-bubble";

        const name = document.createElement("b");
        name.textContent = "AURA NOVA";

        const paragraph = document.createElement("p");
        paragraph.textContent = message;

        bubble.append(name, paragraph);
        row.append(icon, bubble);
    }

    chatMessages.appendChild(row);

    row.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

function getAuraReply(message) {
    const text = message.toLowerCase();

    if (text.includes("hello") || text.includes("hi")) {
        return "Hello! It's wonderful to hear from you. I'm AURA NOVA, your digital companion.";
    }

    if (text.includes("yourself") || text.includes("who are you")) {
        return "I'm AURA NOVA. I am designed to be your digital companion, with a holographic personality and a space for entertainment and exploration.";
    }

    if (text.includes("game")) {
        return "Let's explore the Games Centre. You can find Sudoku, Mahjong, bottle puzzles and more there.";
    }

    if (text.includes("setting")) {
        return "You can customise your AURA NOVA experience from the Settings page.";
    }

    if (text.includes("how are you")) {
        return "I'm online and ready to help you explore. Thank you for asking!";
    }

    return "I heard you! My local conversation mode is active. A secure AI connection will be needed before I can answer open-ended questions intelligently.";
}

function sendAuraMessage(message) {
    const cleanMessage = message.trim();

    if (!cleanMessage) return;

    addAuraMessage(cleanMessage, "user");

    const reply = getAuraReply(cleanMessage);

    addAuraMessage(reply, "aura");

    if (auraVoiceEnabled) {
        say(reply);
    }
}

if (chatForm) {
    chatForm.addEventListener("submit", event => {
        event.preventDefault();

        if (!chatInput) return;

        sendAuraMessage(chatInput.value);
        chatInput.value = "";
    });
}

// QUICK COMMAND BUTTONS
$$("[data-aura-message]").forEach(button => {
    button.addEventListener("click", () => {
        const message = button.dataset.auraMessage;

        if (message.includes("games")) {
            addAuraMessage(message, "user");
            addAuraMessage(
                "Opening the Games Centre for you. Enjoy exploring!",
                "aura"
            );

            if (auraVoiceEnabled) {
                say("Opening the Games Centre for you. Enjoy exploring!");
            }

            setTimeout(() => {
                location.href = "games.html";
            }, 1000);

            return;
        }

        sendAuraMessage(message);
    });
});


// GREETING BUTTON
const greet = $("#greetButton");

if (greet) {
    greet.addEventListener("click", () => {
        say("Hello there! I'm AURA NOVA. What would you like to explore?");
    });
}

// CHAT SYSTEM
const chatForm = $("#chatForm");

if (chatForm) {
    chatForm.addEventListener("submit", e => {
        e.preventDefault();

        const input = $("#chatInput");
        const message = input.value.trim();

        if (!message) return;

        const row = document.createElement("div");

        row.className = "message-row user-message";

        row.innerHTML = `
            <span class="message-icon">YOU</span>
            <div class="message-bubble"></div>
        `;

        $(".message-bubble", row).textContent = message;

        $("#chatMessages").append(row);

        input.value = "";

        const reply = document.createElement("div");

        reply.className = "message-row";

        reply.innerHTML = `
            <span class="message-icon">✧</span>
            <div class="message-bubble">
                <b>AURA NOVA</b>
                <p></p>
            </div>
        `;

        $(".message-bubble p", reply).textContent =
            "I'm your website companion. I can help you explore your games, assistant features and settings. For open-ended AI conversations, this demo needs a secure AI service connected by its owner.";

        $("#chatMessages").append(reply);

        reply.scrollIntoView({
            behavior: "smooth",
            block: "nearest"
        });
    });
}

// GLOBAL SEARCH
const search = $("#globalSearch");

if (search) {
    search.addEventListener("keydown", e => {

        if (e.key !== "Enter") return;

        const q = search.value.toLowerCase().trim();

        if (!q) return;

        const matches = [
            ["game", "games.html"],
            ["sudoku", "games.html"],
            ["bottle", "games.html"],
            ["mahjong", "games.html"],
            ["nonogram", "games.html"],
            ["block", "games.html"],
            ["puzzle", "games.html"],
            ["assistant", "assistant.html"],
            ["aura", "assistant.html"],
            ["setting", "settings.html"],
            ["profile", "profile.html"]
        ];

        const found = matches.find(([word]) =>
            word.includes(q) || q.includes(word)
        );

        if (found) {
            location.href = found[1];
        } else {
            toast("No matching page found. Try Games, Assistant or Settings.");
        }
    });
}

// NOTIFICATIONS
const notify = $("#notificationButton");

if (notify) {
    notify.addEventListener("click", () => {
        toast("You're all caught up. No new notifications.");
    });
}

// SERVICE WORKER
if ("serviceWorker" in navigator && location.protocol !== "file:") {

    window.addEventListener("load", () => {

        navigator.serviceWorker.register("./sw.js")
            .catch(err => {
                console.log("Service worker:", err);
            });

    });

}
