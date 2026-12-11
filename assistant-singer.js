
(() => {
    "use strict";

    const audio = document.getElementById("auraSongAudio");
    const playBtn = document.getElementById("auraPlay");
    const pauseBtn = document.getElementById("auraPause");
    const replayBtn = document.getElementById("auraReplay");
    const volume = document.getElementById("auraVolume");

    if (!audio || !playBtn || !pauseBtn || !replayBtn) return;

    // Enable the music controls
    playBtn.disabled = false;
    pauseBtn.disabled = false;
    replayBtn.disabled = false;

    playBtn.addEventListener("click", async () => {
        try {
            await audio.play();
        } catch (error) {
            console.error("Song could not play:", error);
        }
    });

    pauseBtn.addEventListener("click", () => {
        audio.pause();
    });

    replayBtn.addEventListener("click", async () => {
        audio.currentTime = 0;

        try {
            await audio.play();
        } catch (error) {
            console.error("Song could not replay:", error);
        }
    });

    if (volume) {
        audio.volume = Number(volume.value);

        volume.addEventListener("input", () => {
            audio.volume = Number(volume.value);
        });
    }
})();
