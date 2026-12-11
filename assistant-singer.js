
(() => {
    "use strict";

    const audio = document.getElementById("auraSongAudio");
    const playBtn = document.getElementById("auraPlay");
    const pauseBtn = document.getElementById("auraPause");
    const replayBtn = document.getElementById("auraReplay");
    const volume = document.getElementById("auraVolume");
    const title = document.getElementById("auraSongTitle");

    if (!audio || !playBtn || !pauseBtn || !replayBtn) return;

    // AURA NOVA PLAYLIST
    const playlist = [
        {
            title: "A New Universe",
            src: "music/aura-song-1.mp3"
        },
        {
            title: "Song 2",
            src: "music/aura-song-2.mp3"
        }
    ];

    let currentSong = 0;

    function loadSong(index) {
        currentSong = index;
        audio.src = playlist[currentSong].src;

        if (title) {
            title.textContent = playlist[currentSong].title;
        }
    }

    async function playSong() {
        try {
            await audio.play();
        } catch (error) {
            console.error("AURA could not play the song:", error);
        }
    }

    playBtn.disabled = false;
    pauseBtn.disabled = false;
    replayBtn.disabled = false;

    if (volume) {
        audio.volume = Number(volume.value);

        volume.addEventListener("input", () => {
            audio.volume = Number(volume.value);
        });
    }

    playBtn.addEventListener("click", playSong);

    pauseBtn.addEventListener("click", () => {
        audio.pause();
    });

    replayBtn.addEventListener("click", () => {
        audio.currentTime = 0;
        playSong();
    });

    // AUTOMATICALLY PLAY THE NEXT SONG
    audio.addEventListener("ended", () => {
        if (currentSong < playlist.length - 1) {
            loadSong(currentSong + 1);
            playSong();
        }
    });

    loadSong(0);

})();
