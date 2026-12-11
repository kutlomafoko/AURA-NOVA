
(() => {
    "use strict";

    // Only run on the Settings page.
    if (document.body.dataset.page !== "settings") return;

    const $ = selector => document.querySelector(selector);

    const tabs = document.querySelectorAll(".settings-tab");
    const panels = document.querySelectorAll(".settings-panel");

    // =====================================
    // SIDEBAR NAVIGATION
    // =====================================

    tabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const selected = tab.dataset.panel;

            tabs.forEach(item => {
                item.classList.toggle("active", item === tab);
            });

            panels.forEach(panel => {
                panel.classList.toggle(
                    "active",
                    panel.id === "panel-" + selected
                );
            });
        });
    });

    // =====================================
    // SAVE PREFERENCES
    // =====================================

    const save = (key, value) => {
        localStorage.setItem("auraSettings_" + key, value);
    };

    const get = (key, fallback) => {
        const value = localStorage.getItem("auraSettings_" + key);
        return value === null ? fallback : value;
    };

    // =====================================
    // COLOUR THEMES
    // =====================================

    function applyTheme(theme) {
        document.body.classList.remove(
            "theme-cyan",
            "theme-pink"
        );

        if (theme === "cyan" || theme === "pink") {
            document.body.classList.add("theme-" + theme);
        }

        save("theme", theme);

        document.querySelectorAll("[data-theme]").forEach(button => {
            button.classList.toggle(
                "selected",
                button.dataset.theme === theme
            );
        });
    }

    document.querySelectorAll("[data-theme]").forEach(button => {
        button.addEventListener("click", () => {
            applyTheme(button.dataset.theme);
        });
    });

    applyTheme(get("theme", "purple"));

    // =====================================
    // AURA VOICE TEST
    // =====================================

    $("#settingsVoice").addEventListener("click", () => {
        if (!("speechSynthesis" in window)) {
            alert("Voice is not supported by this browser.");
            return;
        }

        window.speechSynthesis.cancel();

        const greeting = new SpeechSynthesisUtterance(
            "Hello! Your AURA NOVA voice system is working."
        );

        greeting.rate = 0.95;
        greeting.pitch = 1.12;

        window.speechSynthesis.speak(greeting);
    });

    // =====================================
    // SOUND PREFERENCE
    // =====================================

    const soundToggle = $("#soundToggle");

    soundToggle.checked = get("sound", "true") === "true";

    soundToggle.addEventListener("change", () => {
        save("sound", soundToggle.checked);
    });

    // =====================================
    // NOTIFICATION PREFERENCE
    // =====================================

    const notificationToggle = $("#notificationToggle");

    notificationToggle.checked =
        get("notifications", "true") === "true";

    notificationToggle.addEventListener("change", () => {
        save("notifications", notificationToggle.checked);
    });

    // =====================================
    // MOTION EFFECTS
    // =====================================

    const motionToggle = $("#motionToggle");

    function applyMotion(enabled) {
        motionToggle.checked = enabled;

        document.body.classList.toggle(
            "reduce-motion",
            !enabled
        );

        save("motion", enabled);
    }

    motionToggle.addEventListener("change", () => {
        applyMotion(motionToggle.checked);
    });

    applyMotion(get("motion", "true") === "true");

    // =====================================
    // LANGUAGE PREFERENCE
    // =====================================

    const languageSelect = $("#languageSelect");

    languageSelect.value = get("language", "en");

    languageSelect.addEventListener("change", () => {
        save("language", languageSelect.value);
    });

    // =====================================
    // RESET SETTINGS
    // =====================================

    $("#resetSettings").addEventListener("click", () => {
        const confirmed = confirm(
            "Restore all AURA NOVA settings to their defaults?"
        );

        if (!confirmed) return;

        [
            "theme",
            "sound",
            "notifications",
            "motion",
            "language"
        ].forEach(key => {
            localStorage.removeItem("auraSettings_" + key);
        });

        applyTheme("purple");

        soundToggle.checked = true;
        notificationToggle.checked = true;
        languageSelect.value = "en";

        applyMotion(true);

        tabs.forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.panel === "appearance"
            );
        });

        panels.forEach(panel => {
            panel.classList.toggle(
                "active",
                panel.id === "panel-appearance"
            );
        });

        alert("AURA NOVA settings have been restored.");
    });

})();
