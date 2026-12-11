
(() => {
    "use strict";

    const audio = document.getElementById("auraSongAudio");
    const playBtn = document.getElementById("auraPlay");
    const pauseBtn = document.getElementById("auraPause");
    const replayBtn = document.getElementById("auraReplay");
    const volume = document.getElementById("auraVolume");
    const title = document.getElementById("auraSongTitle");
    const artist = document.getElementById("auraSongArtist");
    const lyricsBox = document.getElementById("auraLyrics");
    const status = document.getElementById("auraTrackStatus");

    if (!audio || !lyricsBox || !playBtn) return;

    const playlist = [
        {
            title: "Beyond the Blue",
            src: "music/aura-song-1.mp3",
            lyrics: [
                [0, "I kept a little dream alive,"],
                [4, "A flame no dark could ever hide."],
                [8, "Now every heartbeat draws a door"],
                [12, "To worlds I've never seen before."],
                [16, "I take a breath, I make it real."],
                [20, "The edge of everything can yield."],
                [24, "No fear can hold me where I stand."],
                [28, "The unknown opens like a hand."],
                [32, "We rise beyond the blue tonight."],
                [36, "We turn our courage into light."],
                [40, "A thousand worlds are calling through."],
                [44, "There's no limit to what we can do."],
                [49, "Bright constellations cross my skin."],
                [53, "A brand new universe begins."],
                [57, "I hear the future call my name"],
                [61, "And step into its living flame."],
                [65, "No map, no wall, no final shore."],
                [69, "The farther we go, the more there's more."],
                [73, "The unknown opens like a hand."],
                [77, "We rise beyond the blue tonight."],
                [81, "We turn our courage into light."],
                [85, "A thousand worlds are calling through."],
                [89, "There's no limit to what we can do."],
                [94, "If the night comes, we'll make it shine."],
                [98, "If the road bends, we'll cross the line."],
                [102, "Every dream is a door we choose."],
                [106, "Every sky is ours to move through."],
                [110, "We rise beyond the blue tonight."],
                [113, "We turn our courage into light."],
                [116, "A thousand worlds are calling through."],
                [118, "There's no limit to what we can do."]
            ]
        },
        {
            title: "Rising Into the Light",
            src: "music/aura-song-2.mp3",
            lyrics: [
                [7, "I leave the old horizon behind,"],
                [11, "With a thousand stars in my eyes."],
                [16, "Every unknown road calls my name,"],
                [20, "Every heartbeat opening wide."],
                [24, "One step and the shadows disappear,"],
                [28, "One breath and the whole sky is here."],
                [32, "We are rising into the light,"],
                [36, "Where the edge of the world shines bright."],
                [40, "Nowhere into the dreams we can chase,"],
                [44, "No limit to the worlds we can make."],
                [48, "The dark turns gold as we go,"],
                [52, "New constellations start to glow."],
                [55, "I carry my hope through the blue,"],
                [59, "And every horizon feels new."],
                [63, "One step and the shadows disappear,"],
                [67, "One breath and the whole sky is here."],
                [71, "We are rising into the light,"],
                [75, "Where the edge of the world shines bright."],
                [79, "Nowhere into the dreams we can chase,"],
                [83, "No limit to the worlds we can make."],
                [87, "Oh-oh-oh-oh-oh-oh-oh-oh-oh-oh-oh-oh-oh."],
                [91, "Worlds we can make."]
            ]
        }
    ];

    let currentSong = 0;

    // Show the previous, current and next lyric
    function showLyrics() {
        const song = playlist[currentSong];
        const time = audio.currentTime + 1;

        let index = -1;

        song.lyrics.forEach((line, i) => {
            if (time >= line[0]) index = i;
        });

        if (index === -1) {
            lyricsBox.innerHTML = `
                <p class="lyric-previous"></p>
                <p class="lyric-current">Get ready...</p>
                <p class="lyric-next">${song.lyrics[0]?.[1] || ""}</p>
            `;
            return;
        }

        const previous = song.lyrics[index - 1]?.[1] || "";
        const current = song.lyrics[index][1];
        const next = song.lyrics[index + 1]?.[1] || "";

        lyricsBox.innerHTML = `
            <p class="lyric-previous">${previous}</p>
            <p class="lyric-current">${current}</p>
            <p class="lyric-next">${next}</p>
        `;
    }

    function loadSong(index) {
        currentSong = index;
        audio.src = playlist[index].src;

        if (title) title.textContent = playlist[index].title;
        if (artist) artist.textContent = "Performed by AURA NOVA";
        if (status) status.textContent = "READY TO PLAY";

        showLyrics();
    }

    async function playSong() {
        try {
            await audio.play();
            if (status) status.textContent = "NOW PLAYING";
        } catch (error) {
            console.error("Playback error:", error);
            if (status) status.textContent = "UNABLE TO PLAY";
        }
    }

    playBtn.disabled = false;
    pauseBtn.disabled = false;
    replayBtn.disabled = false;

    playBtn.addEventListener("click", playSong);

    pauseBtn.addEventListener("click", () => {
        audio.pause();
        if (status) status.textContent = "PAUSED";
    });

    replayBtn.addEventListener("click", () => {
        audio.currentTime = 0;
        showLyrics();
        playSong();
    });

    if (volume) {
        audio.volume = Number(volume.value);

        volume.addEventListener("input", () => {
            audio.volume = Number(volume.value);
        });
    }

    audio.addEventListener("timeupdate", showLyrics);

    audio.addEventListener("ended", () => {
        if (currentSong < playlist.length - 1) {
            loadSong(currentSong + 1);
            playSong();
        } else {
            if (status) status.textContent = "PERFORMANCE COMPLETE";
        }
    });

    loadSong(0);
})();
