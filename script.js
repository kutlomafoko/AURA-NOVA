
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

// AURA NOVA VOICE
function say(message) {
    if (!("speechSynthesis" in window)) {
        toast("Speech is not supported in this browser.");
        return;
    }

    speechSynthesis.cancel();

    const u = new SpeechSynthesisUtterance(message);

    u.rate = 0.96;
    u.pitch = 1.12;

    const voices = speechSynthesis.getVoices();

    const voice = voices.find(x =>
        /female|samantha|zira|victoria|karen|moira/i.test(x.name)
    );

    if (voice) {
        u.voice = voice;
    }

    speechSynthesis.speak(u);
}

// VOICE TOGGLE
const voiceToggle = $("#voiceToggle");

if (voiceToggle) {
    voiceToggle.addEventListener("click", () => {
        const on = voiceToggle.dataset.on !== "true";

        voiceToggle.dataset.on = String(on);
        voiceToggle.textContent = on ? "♫ ON" : "♫";

        if (on) {
            say("Hello! I am AURA NOVA. Welcome to your entertainment universe.");
        } else if ("speechSynthesis" in window) {
            speechSynthesis.cancel();
        }
    });
}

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
