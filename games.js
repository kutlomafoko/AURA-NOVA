
(() => {
    "use strict";

    // ==========================================
    // AURA NOVA GAME CENTRE
    // ==========================================

    const $ = (selector, root = document) =>
        root.querySelector(selector);

    const $$ = (selector, root = document) =>
        [...root.querySelectorAll(selector)];

    const board = $("#gameBoard");

    if (!board) return;

    let current = "sudoku";

    
    let mahjong = [];
    let pianoCleanup = null;
    
    

    const colors = [
        "#f25e9b",
        "#4cafff",
        "#9a79ff",
        "#62dcb6"
    ];

    function status(message) {
        const element = $("#gameStatus");
        if (element) element.textContent = message;
    }

    function safeSave(key, value) {
        try {
            localStorage.setItem(key, String(value));
        } catch (error) {
            console.warn("Progress could not be saved.");
        }
    }

    function safeLoad(key, fallback) {
        try {
            return localStorage.getItem(key) || fallback;
        } catch (error) {
            return fallback;
        }
    }

    function shuffle(items) {
        const result = [...items];

        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }

        return result;
    }


    // ==========================================
    // SUDOKU CHALLENGE SYSTEM
    // ==========================================

    let sudokuPuzzle = [];
    let sudokuSolution = [];

    let sudokuSeconds = 0;
    let sudokuTimerId = null;

    let sudokuMistakes = 0;
    let sudokuHints = 3;
    let sudokuLevel = 1;

    let selectedSudokuCell = null;
    let sudokuCompleted = false;

    let unlockedSudokuLevel = Math.max(
        1,
        Math.min(
            5,
            Number(safeLoad("auraSudokuUnlocked", "1")) || 1
        )
    );


    function sudokuCandidates(grid, index) {
        const row = Math.floor(index / 9);
        const col = index % 9;

        const used = new Set();

        for (let i = 0; i < 9; i++) {
            used.add(grid[row * 9 + i]);
            used.add(grid[i * 9 + col]);
        }

        const boxRow = Math.floor(row / 3) * 3;
        const boxCol = Math.floor(col / 3) * 3;

        for (let r = boxRow; r < boxRow + 3; r++) {
            for (let c = boxCol; c < boxCol + 3; c++) {
                used.add(grid[r * 9 + c]);
            }
        }

        return [1,2,3,4,5,6,7,8,9]
            .filter(number => !used.has(number));
    }


    // Generate a complete valid Sudoku solution.

    function makeSolvedSudoku() {
        const grid = Array(81).fill(0);

        function fill() {
            let bestIndex = -1;
            let bestOptions = null;

            for (let i = 0; i < 81; i++) {
                if (grid[i] !== 0) continue;

                const options = sudokuCandidates(grid, i);

                if (options.length === 0) return false;

                if (!bestOptions || options.length < bestOptions.length) {
                    bestIndex = i;
                    bestOptions = options;

                    if (options.length === 1) break;
                }
            }

            if (bestIndex === -1) return true;

            for (const number of shuffle(bestOptions)) {
                grid[bestIndex] = number;

                if (fill()) return true;
            }

            grid[bestIndex] = 0;
            return false;
        }

        fill();

        return grid;
    }


    // Count solutions to make sure each puzzle
    // has exactly one valid solution.

    function countSudokuSolutions(grid, limit = 2) {
        let bestIndex = -1;
        let bestOptions = null;

        for (let i = 0; i < 81; i++) {
            if (grid[i] !== 0) continue;

            const options = sudokuCandidates(grid, i);

            if (!options.length) return 0;

            if (!bestOptions || options.length < bestOptions.length) {
                bestIndex = i;
                bestOptions = options;

                if (options.length === 1) break;
            }
        }

        if (bestIndex === -1) return 1;

        let count = 0;

        for (const number of bestOptions) {
            grid[bestIndex] = number;

            count += countSudokuSolutions(
                grid,
                limit - count
            );

            grid[bestIndex] = 0;

            if (count >= limit) return count;
        }

        return count;
    }


    // Create a puzzle with a unique solution.

    function generateSudoku(level) {
        const solution = makeSolvedSudoku();
        const puzzle = [...solution];

        // Increasing difficulty.
        const targetClues = [42, 36, 32, 29, 27][level - 1];

        const positions = shuffle(
            Array.from({ length: 81 }, (_, i) => i)
        );

        let clues = 81;

        for (const index of positions) {
            if (clues <= targetClues) break;

            const previous = puzzle[index];

            puzzle[index] = 0;

            if (countSudokuSolutions(puzzle) === 1) {
                clues--;
            } else {
                puzzle[index] = previous;
            }
        }

        return {
            puzzle,
            solution
        };
    }


    // TIMER

    function stopSudokuTimer() {
        if (sudokuTimerId !== null) {
            clearInterval(sudokuTimerId);
            sudokuTimerId = null;
        }
    }

    function updateSudokuTimer() {
        const minutes = String(
            Math.floor(sudokuSeconds / 60)
        ).padStart(2, "0");

        const seconds = String(
            sudokuSeconds % 60
        ).padStart(2, "0");

        const timer = $("#sudokuTimer");

        if (timer) {
            timer.textContent = `${minutes}:${seconds}`;
        }
    }

    function startSudokuTimer() {
        stopSudokuTimer();

        sudokuSeconds = 0;

        updateSudokuTimer();

        sudokuTimerId = setInterval(() => {
            if (sudokuCompleted) return;

            sudokuSeconds++;

            updateSudokuTimer();
        }, 1000);
    }


    // STATS AND LEVELS

    function updateSudokuStats() {
        const mistakes = $("#sudokuMistakes");
        const hints = $("#sudokuHintsLeft");

        if (mistakes) {
            mistakes.textContent = sudokuMistakes;
        }

        if (hints) {
            hints.textContent = sudokuHints;
        }
    }

    function updateSudokuLevels() {
        const selector = $("#sudokuLevel");

        if (!selector) return;

        [...selector.options].forEach(option => {
            const level = Number(option.value);

            option.disabled = level > unlockedSudokuLevel;
        });

        selector.value = String(sudokuLevel);
    }


    // RENDER SUDOKU

    function renderSudoku() {
        const generated = generateSudoku(sudokuLevel);

        sudokuPuzzle = generated.puzzle;
        sudokuSolution = generated.solution;

        sudokuMistakes = 0;
        sudokuHints = 3;

        sudokuSeconds = 0;
stopSudokuTimer();
updateSudokuTimer();

        sudokuCompleted = false;
        selectedSudokuCell = null;

        updateSudokuStats();
        updateSudokuLevels();

        board.innerHTML = `
            <div class="sudoku-grid">
                ${sudokuPuzzle.map((number, index) => `
                    <input
                        class="sudoku-cell ${number ? "given" : ""}"
                        type="text"
                        inputmode="numeric"
                        maxlength="1"
                        autocomplete="off"
                        data-i="${index}"
                        value="${number || ""}"
                        ${number ? "readonly" : ""}
                        aria-label="Row ${Math.floor(index / 9) + 1}, column ${(index % 9) + 1}"
                    >
                `).join("")}
            </div>
        `;

        $$(".sudoku-cell", board).forEach(cell => {

            cell.addEventListener("focus", () => {
                selectedSudokuCell = Number(cell.dataset.i);

                $$(".sudoku-cell", board).forEach(item => {
                    item.classList.remove("selected-cell");
                });

                cell.classList.add("selected-cell");
            });

            cell.addEventListener("input", () => {
    if (sudokuCompleted) return;

    if (cell.value.trim() !== "") {
        startSudokuTimer();
    }

    const index = Number(cell.dataset.i);

                const value = cell.value
                    .replace(/[^1-9]/g, "")
                    .slice(0, 1);

                cell.value = value;

                cell.classList.remove(
                    "is-correct",
                    "is-wrong",
                    "is-hint"
                );

                if (!value) return;

                if (Number(value) === sudokuSolution[index]) {
                    cell.classList.add("is-correct");
                } else {
                    cell.classList.add("is-wrong");

                    sudokuMistakes++;

                    updateSudokuStats();
                }

                checkSudokuCompletion();
            });

        });

        status(
            `Level ${sudokuLevel}: Fill the empty squares. Good luck!`
        );

        
    }


    // CHECK COMPLETION

    function checkSudokuCompletion() {
        const cells = $$(".sudoku-cell", board);

        const values = cells.map(cell =>
            Number(cell.value) || 0
        );

        if (values.some(value => value === 0)) {
            return false;
        }

        const correct = values.every(
            (value, index) => value === sudokuSolution[index]
        );

        if (!correct) return false;

        sudokuCompleted = true;

        stopSudokuTimer();

        cells.forEach(cell => {
            cell.disabled = true;
        });

        // Unlock next level.

        if (sudokuLevel < 5) {
            unlockedSudokuLevel = Math.max(
                unlockedSudokuLevel,
                sudokuLevel + 1
            );

            safeSave(
                "auraSudokuUnlocked",
                unlockedSudokuLevel
            );
        }

        updateSudokuLevels();

        const time = $("#sudokuTimer")?.textContent || "00:00";

        status(
            `Level ${sudokuLevel} completed! Time: ${time}`
        );

        if (sudokuLevel === 5) {
            showSudokuCelebration(
                "EXPERT CHAMPION",
                "You've conquered all five Sudoku levels!"
            );
        } else {
            showSudokuCelebration(
                "Congratulations!",
                `Level ${sudokuLevel} completed. Level ${sudokuLevel + 1} unlocked!`
            );
        }

        return true;
    }


    function showSudokuCelebration(title, message) {
        const oldPopup = $("#sudokuWinPopup");

        if (oldPopup) oldPopup.remove();

        const popup = document.createElement("div");

        popup.id = "sudokuWinPopup";
        popup.className = "sudoku-win-popup";

        popup.innerHTML = `
            <div class="sudoku-win-card">
                <span class="win-sparkle">✦</span>
                <h2>${title}</h2>
                <p>${message}</p>
                <button type="button" id="sudokuContinue">
                    CONTINUE
                </button>
            </div>
        `;

        document.body.appendChild(popup);

        $("#sudokuContinue", popup).addEventListener("click", () => {
            popup.remove();

            if (sudokuLevel < 5) {
                sudokuLevel++;
                loadGame("sudoku");
            }
        });
    }


    // CHECK BUTTON

    function checkSudoku() {
        if (sudokuCompleted) return;

        const cells = $$(".sudoku-cell", board);

        let errors = 0;
        let empty = 0;

        cells.forEach((cell, index) => {
            cell.classList.remove("is-wrong", "is-correct");

            if (!cell.value) {
                empty++;
                return;
            }

            if (Number(cell.value) === sudokuSolution[index]) {
                cell.classList.add("is-correct");
            } else {
                cell.classList.add("is-wrong");
                errors++;
            }
        });

        if (!errors && !empty) {
            checkSudokuCompletion();
        } else {
            status(
                `${errors} incorrect entries · ${empty} empty squares remaining.`
            );
        }
    }


    // HINT BUTTON

    function useSudokuHint() {
        if (current !== "sudoku" || sudokuCompleted) return;

        if (sudokuHints <= 0) {
            status("You have used all your hints!");
            return;
        }

        const emptyCells = $$(".sudoku-cell", board).filter(
            cell => !cell.value && !cell.readOnly
        );

        if (!emptyCells.length) return;

        const cell = emptyCells[
            Math.floor(Math.random() * emptyCells.length)
        ];

        const index = Number(cell.dataset.i);

        cell.value = sudokuSolution[index];

        cell.classList.remove("is-wrong");
        cell.classList.add("is-hint");

        sudokuHints--;

        updateSudokuStats();

        status("AURA has revealed one correct number!");

        checkSudokuCompletion();
    }


    // ERASE BUTTON

    function eraseSudokuCell() {
        if (current !== "sudoku" || sudokuCompleted) return;

        const cell = $$(".sudoku-cell", board).find(
            item => Number(item.dataset.i) === selectedSudokuCell
        );

        if (!cell || cell.readOnly) return;

        cell.value = "";

        cell.classList.remove(
            "is-correct",
            "is-wrong",
            "is-hint"
        );

        cell.focus();
    }

// ==========================================
// 3D QUANTUM CHESS
// ==========================================


function renderQuantumChess() {
    board.innerHTML = `
        <section id="quantumChessContainer">
            <div id="quantumChessScene">
                <div class="quantum-loading">
                    <h2>⚛️ QUANTUM CHESS</h2>
                    <p>Preparing the quantum arena...</p>
                </div>
            </div>

            <div class="quantum-controls">
                <button id="quantumNewGame">↻ New Game</button>
                <button id="quantumRotate">◈ Rotate Board</button>
            </div>

            <p id="quantumStatus">Quantum Chess loading...</p>
        </section>
    `;

    status("Welcome to the Quantum Chess arena!");

    let attempts = 0;

    function startWhenReady() {
        if (typeof window.startQuantumChess === "function") {
            window.startQuantumChess();
            return;
        }

        attempts++;

        if (attempts < 100) {
            setTimeout(startWhenReady, 100);
        } else {
            const message = document.getElementById("quantumStatus");
            if (message) {
                message.textContent =
                    "Quantum Chess could not load. Check quantum.js and its imports.";
            }
        }
    }

    startWhenReady();
}

    
function renderMahjong() {
    const symbols = [
        "🌙", "🌸", "🐉", "⭐", "🍃",
        "☯️", "🦋", "💎", "🌺", "🔥",
        "🌈", "🪷", "🦚", "🍀", "🌻",
        "🪐", "✨", "🐼", "🦊", "🐬",
        "🍄", "🧿", "👑", "💜", "🪽",
        "🎐", "🌼", "🪄", "🐢", "🦄"
    ];

    let tray = [];
    let score = 0;
    let soundOn = true;
    let gameOver = false;



// Create 200 tile positions.
const positions = [];

// Bottom layer: 100 tiles.
for (let y = 1; y <= 10; y++) {
    for (let x = 1; x <= 10; x++) {
        positions.push({ x, y, layer: 0 });
    }
}

// Middle layer: 64 tiles.
for (let y = 2; y <= 9; y++) {
    for (let x = 2; x <= 9; x++) {
        positions.push({ x, y, layer: 1 });
    }
}

// Top layer: 36 tiles.
for (let y = 3; y <= 8; y++) {
    for (let x = 3; x <= 8; x++) {
        positions.push({ x, y, layer: 2 });
    }
}

// Generate 100 matching pairs.
const remaining = positions.map((position, index) => ({
    ...position,
    id: index
}));

const pairSymbols = shuffle(
    symbols.flatMap((symbol, index) =>
        Array(index < 10 ? 4 : 3).fill(symbol)
    )
);



mahjong = [];

function getAvailableTiles() {
    return remaining.filter(tile =>
        !remaining.some(other =>
            other.layer > tile.layer &&
            other.x === tile.x &&
            other.y === tile.y
        )
    );
}

for (const symbol of pairSymbols) {
    const availableFirst = getAvailableTiles();

    const first = availableFirst[
        Math.floor(Math.random() * availableFirst.length)
    ];

    remaining.splice(remaining.indexOf(first), 1);

    const availableSecond = getAvailableTiles();

    const second = availableSecond[
        Math.floor(Math.random() * availableSecond.length)
    ];

    remaining.splice(remaining.indexOf(second), 1);

    first.value = symbol;
    second.value = symbol;

    mahjong.push(first, second);
}

mahjong = shuffle(mahjong);

    
    function isFree(tile) {
    const isCovered = mahjong.some(other =>
        other.layer > tile.layer &&
        other.x === tile.x &&
        other.y === tile.y
    );

    return !isCovered;
    }

    function playMahjongSound(type) {
        if (!soundOn) return;

        try {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) return;

            const audio = new AudioContextClass();
            const oscillator = audio.createOscillator();
            const volume = audio.createGain();

            oscillator.connect(volume);
            volume.connect(audio.destination);

            oscillator.type = "sine";

            if (type === "match") {
                oscillator.frequency.setValueAtTime(660, audio.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(
                    990, audio.currentTime + 0.15
                );
            } else {
                oscillator.frequency.setValueAtTime(260, audio.currentTime);
            }

            volume.gain.setValueAtTime(0.08, audio.currentTime);
            volume.gain.exponentialRampToValueAtTime(
                0.001, audio.currentTime + 0.2
            );

            oscillator.start();
            oscillator.stop(audio.currentTime + 0.2);

            oscillator.onended = () => audio.close();
        } catch (error) {
            // Sound is optional; the game continues without it.
        }
    }

    function updateMahjongStatus(message) {
        const messageElement = board.querySelector("#mahjongMessage");

        if (messageElement) {
            messageElement.textContent = message;
        }

        status(message);
    }

    function renderMahjongBoard() {
        const tileMarkup = mahjong.map(tile => {
            const free = isFree(tile);

            return `
                <button
                    class="mahjong-tile ${free ? "mj-free" : "mj-blocked"}"
                    data-mj-tile="${tile.id}"
                    style="
                        left:${2 + tile.x * 7.1 + tile.layer * 0.8}%;
top:${2 + tile.y * 7.1 - tile.layer * 0.7}%;
                        z-index:${tile.layer + 1};
                    "
                    ${free ? "" : "disabled"}
                    aria-label="${free ? "Available" : "Blocked"} tile ${tile.value}"
                >${tile.value}</button>
            `;
        }).join("");

        const trayMarkup = [0, 1, 2, 3].map(index => `
            <div class="mahjong-tray-slot">
                ${tray[index] ? tray[index].value : ""}
            </div>
        `).join("");

        board.innerHTML = `
            <section class="mahjong-shell">

                <div class="mahjong-header">
                    <div class="mahjong-stat">
                        <small>SCORE</small>
                        <strong id="mahjongScore">${score}</strong>
                    </div>

                    <div class="mahjong-stat">
                        <small>TILES LEFT</small>
                        <strong id="mahjongRemaining">${mahjong.length}</strong>
                    </div>

                    <div class="mahjong-actions">
                        <button class="mj-control" data-mj-action="sound">
                            ${soundOn ? "♫ Sound ON" : "♫ Sound OFF"}
                        </button>

                        <button class="mj-control" data-mj-action="restart">
                            ↻ Restart
                        </button>

                        <button class="mj-control" data-mj-action="shuffle">
    ⤨ Shuffle
</button>
                    </div>
                </div>

                <div class="mahjong-tray-area">
                    <div class="mahjong-tray-title">
                        MATCHING TRAY <span>4 SLOTS</span>
                    </div>

                    <div class="mahjong-tray">
                        ${trayMarkup}
                    </div>
                </div>

                <p class="mahjong-message" id="mahjongMessage">
                    Select an available tile and find its match.
                </p>

                <div class="mahjong-scroll">
                    <div class="mahjong-stage">
                        ${tileMarkup}
                    </div>
                </div>

                <p class="mahjong-instructions">
                    Match identical tiles. Tiles with another tile above
                    them are blocked. At least one side must be open.
                </p>

                <div class="mahjong-legend">
                    <span>Four unmatched tiles = Game over</span>
                </div>

            </section>
        `;
    }

    function finishMahjong() {
        gameOver = true;

        board.insertAdjacentHTML("beforeend", `
            <div class="mahjong-popup">
                <div class="mahjong-popup-card">
                    <div class="mj-popup-symbol">✧</div>
                    <h2>Board Cleared!</h2>
                    <p>You matched every tile.</p>
                    <strong>FINAL SCORE: ${score}</strong>
                    <button data-mj-action="restart">Play Again</button>
                </div>
            </div>
        `);

        updateMahjongStatus("Amazing! You cleared the Mahjong board!");
        playMahjongSound("match");
    }

    function endMahjong() {
        gameOver = true;

        board.insertAdjacentHTML("beforeend", `
            <div class="mahjong-popup">
                <div class="mahjong-popup-card">
                    <div class="mj-popup-symbol">✦</div>
                    <h2>Game Over</h2>
                    <p>Your four tray slots are full with unmatched tiles.</p>
                    <strong>SCORE: ${score}</strong>
                    <button data-mj-action="restart">Try Again</button>
                </div>
            </div>
        `);

        updateMahjongStatus("Tray full! Start a new game to try again.");
        playMahjongSound("error");
    }

    // One delegated click handler for the whole Mahjong board.
    board.onclick = event => {
        const actionButton = event.target.closest("[data-mj-action]");

        if (actionButton) {
            const action = actionButton.dataset.mjAction;

            if (action === "restart" || action === "shuffle") {
    renderMahjong();
    return;
            }

            if (action === "sound") {
                soundOn = !soundOn;
                renderMahjongBoard();
                return;
            }
        }

        if (gameOver) return;

        const tileButton = event.target.closest("[data-mj-tile]");
        if (!tileButton) return;

        const tileId = Number(tileButton.dataset.mjTile);
        const tile = mahjong.find(item => item.id === tileId);

        if (!tile || !isFree(tile)) return;

        // Remove the selected tile from the board.
        mahjong = mahjong.filter(item => item.id !== tileId);

        // Check whether its matching tile is already in the tray.
        const matchingIndex = tray.findIndex(
            item => item.value === tile.value
        );

       if (matchingIndex !== -1) {
    const traySlot = board.querySelectorAll(".mahjong-tray-slot")[matchingIndex];

    tileButton.classList.add("mj-smash");

    if (traySlot) {
        traySlot.classList.add("mj-smash");
    }

    gameOver = true; // Temporarily prevent another selection.

    playMahjongSound("match");
    updateMahjongStatus("✨ MATCH! TILES SMASHED!");

    setTimeout(() => {
        tray.splice(matchingIndex, 1);
        score += 20;
        gameOver = false;

        if (mahjong.length === 0 && tray.length === 0) {
            renderMahjongBoard();
            finishMahjong();
            return;
        }

        renderMahjongBoard();

        if (tray.length >= 4) {
            endMahjong();
            return;
        }

        updateMahjongStatus("Beautiful match! +20 points.");
    }, 190);

    return;
                 
} else {
            tray.push(tile);
            playMahjongSound("select");
            updateMahjongStatus("Tile added to your matching tray.");
        }

        if (mahjong.length === 0 && tray.length === 0) {
            renderMahjongBoard();
            finishMahjong();
            return;
        }

        if (tray.length >= 4) {
            renderMahjongBoard();
            endMahjong();
            return;
        }

        renderMahjongBoard();

        const scoreElement = board.querySelector("#mahjongScore");
        if (scoreElement) scoreElement.textContent = score;

        const remainingElement = board.querySelector("#mahjongRemaining");
        if (remainingElement) {
            remainingElement.textContent = mahjong.length;
        }
    };

    renderMahjongBoard();
    updateMahjongStatus("Find matching pairs and clear the board!");
}
function stopPianoTiles() {
    if (typeof pianoCleanup === "function") {
        pianoCleanup();
        pianoCleanup = null;
    }
}
function renderPianoTiles() {
    stopPianoTiles();

    let difficulty = "easy";
    let songIndex = 0;
    let score = 0;
    let combo = 0;
    let lives = 5;
    let coins = 0;

    let running = false;
    let paused = false;
    let phase = "song";

    let animationId = null;
    let lastTime = 0;
    let spawnTimer = 0;
    let noteIndex = 0;
    let coinTime = 15;
    let coinSpawnTimer = 0;
    let nextId = 0;

    let audio = null;
    let tiles = [];
    let coinTiles = [];

    // Seven original melodies, each with a longer sequence.
    const songs = [
        {
            name: "Starlight Melody",
            notes: [0,1,2,1,3,2,1,0,2,3,2,1,0,2,3,1]
        },
        {
            name: "Moonlight Dreams",
            notes: [2,2,1,0,1,2,3,2,1,0,1,3,2,1,0,2]
        },
        {
            name: "Purple Galaxy",
            notes: [0,2,1,3,2,0,1,2,3,1,0,3,2,1,3,0]
        },
        {
            name: "Crystal Rain",
            notes: [3,2,1,2,0,1,3,2,0,2,1,3,1,0,2,3]
        },
        {
            name: "Dreamy Clouds",
            notes: [0,0,2,3,2,1,0,1,2,3,1,0,2,1,3,2]
        },
        {
            name: "Neon Heartbeat",
            notes: [1,3,1,2,0,2,3,1,0,3,2,1,3,0,2,1]
        },
        {
            name: "Galaxy Lights",
            notes: [2,0,3,1,2,3,0,1,3,2,1,0,2,3,1,0]
        }
    ];

    // Four different piano notes.
    const frequencies = [261.63, 293.66, 329.63, 392.00];

    // Repeat each melody four times for a longer challenge.
    function getMelody() {
        const pattern = songs[songIndex].notes;
        return [
            ...pattern,
            ...pattern,
            ...pattern,
            ...pattern
        ];
    }

    // Longer electronic piano tones.
    function playNote(lane) {
        try {
            const AudioContextClass =
                window.AudioContext || window.webkitAudioContext;

            if (!AudioContextClass) return;

            if (!audio) audio = new AudioContextClass();

            if (audio.state === "suspended") audio.resume();

            const now = audio.currentTime;
            const duration = 0.85;

            const oscillator = audio.createOscillator();
            const harmonic = audio.createOscillator();
            const gain = audio.createGain();

            oscillator.type = "triangle";
            oscillator.frequency.value = frequencies[lane];

            harmonic.type = "sine";
            harmonic.frequency.value = frequencies[lane] * 2;

            gain.gain.setValueAtTime(0.0001, now);
            gain.gain.linearRampToValueAtTime(0.13, now + 0.04);
            gain.gain.exponentialRampToValueAtTime(
                0.0001,
                now + duration
            );

            const mainGain = audio.createGain();
            const harmonicGain = audio.createGain();

            mainGain.gain.value = 0.85;
            harmonicGain.gain.value = 0.15;

            oscillator.connect(mainGain);
            harmonic.connect(harmonicGain);

            mainGain.connect(gain);
            harmonicGain.connect(gain);
            gain.connect(audio.destination);

            oscillator.start(now);
            harmonic.start(now);

            oscillator.stop(now + duration);
            harmonic.stop(now + duration);
        } catch (error) {
            console.warn("Piano sound unavailable.");
        }
    }

    function render() {
        board.innerHTML = `
            <section class="piano-shell">

                <header class="piano-header">
                    <div>
                        <small>AURA NOVA MUSIC CHALLENGE</small>
                        <h2>🎹 PURPLE PIANO TILES</h2>
                    </div>

                    <button class="piano-restart" data-piano="restart">
                        ↻ Restart
                    </button>
                </header>

                <div class="piano-stats">
                    <div>
                        <small>SCORE</small>
                        <strong id="pianoScore">0</strong>
                    </div>

                    <div>
                        <small>COMBO</small>
                        <strong id="pianoCombo">0</strong>
                    </div>

                    <div>
                        <small>LIVES</small>
                        <strong id="pianoLives">♥ ♥ ♥ ♥ ♥</strong>
                    </div>

                    <div>
                        <small>COINS</small>
                        <strong id="pianoCoins">0</strong>
                    </div>
                </div>

                <div class="piano-settings">
                    <label>
                        Difficulty
                        <select id="pianoDifficulty">
                            <option value="easy">Easy</option>
                            <option value="medium">Medium</option>
                            <option value="hard">Hard</option>
                        </select>
                    </label>

                    <label>
                        Choose Melody
                        <select id="pianoSong">
                            ${songs.map((song, index) => `
                                <option value="${index}">
                                    ${song.name}
                                </option>
                            `).join("")}
                        </select>
                    </label>
                </div>

                <p class="piano-message" id="pianoMessage">
                    Choose your melody and press Start!
                </p>

                <div class="piano-playfield" id="pianoPlayfield">

                    <div class="piano-lanes">
                        ${[0,1,2,3].map(lane => `
                            <button
                                class="piano-lane"
                                data-lane="${lane}"
                                type="button"
                            >
                                <span>${["C","D","E","G"][lane]}</span>
                            </button>
                        `).join("")}
                    </div>

                    <div class="piano-hit-line"></div>

                    <div class="piano-falling" id="pianoFalling"></div>

                    <div class="piano-start-overlay" id="pianoOverlay">
                        <h3>READY TO PLAY?</h3>
                        <p>Follow the falling melody!</p>
                        <button data-piano="start">
                            ▶ START CHALLENGE
                        </button>
                    </div>

                </div>

                <div class="piano-bottom">
                    <button data-piano="start">▶ Start</button>
                    <button data-piano="pause">Ⅱ Pause</button>
                </div>

                <p class="piano-help">
                    Tap the falling tiles as they reach the glowing line.
                    Complete Hard mode to unlock the bonus coin round!
                </p>

            </section>
        `;
    }

    function updateStats() {
        $("#pianoScore", board).textContent = score;
        $("#pianoCombo", board).textContent = combo;
        $("#pianoCoins", board).textContent = coins;

        $("#pianoLives", board).textContent =
            "♥ ".repeat(lives) + "♡ ".repeat(5 - lives);
    }

    function message(text) {
        const element = $("#pianoMessage", board);

        if (element) element.textContent = text;

        status(text);
    }

    function stopGame() {
        running = false;

        if (animationId !== null) {
            cancelAnimationFrame(animationId);
            animationId = null;
        }
    }

    function showOverlay(title, description, buttonText) {
        const overlay = $("#pianoOverlay", board);

        overlay.style.display = "flex";

        overlay.innerHTML = `
            <h3>${title}</h3>
            <p>${description}</p>
            <button data-piano="start">${buttonText}</button>
        `;
    }

    function startGame() {
        stopGame();

        phase = "song";
        paused = false;

        score = 0;
        combo = 0;
        lives = 5;
        coins = 0;

        noteIndex = 0;
        spawnTimer = 0;
        coinSpawnTimer = 0;
        coinTime = 15;

        tiles = [];
        coinTiles = [];

        nextId = 0;

        $("#pianoFalling", board).innerHTML = "";
        $("#pianoOverlay", board).style.display = "none";

        updateStats();

        running = true;
        lastTime = 0;

        message(
            `${songs[songIndex].name} is starting! Follow the melody!`
        );

        animationId = requestAnimationFrame(gameLoop);
    }

    function spawnTile() {
        const melody = getMelody();

        if (noteIndex >= melody.length) return;

        const lane = melody[noteIndex++];

        const tile = {
            id: nextId++,
            lane,
            y: -15,
            element: document.createElement("button")
        };

        tile.element.type = "button";
        tile.element.className = "piano-falling-tile";
        tile.element.dataset.tileId = tile.id;
        tile.element.textContent = ["C","D","E","G"][lane];
        tile.element.setAttribute("aria-label", "Play piano note");

        tile.element.style.left = `${lane * 25}%`;
        tile.element.style.top = "-15%";

        $("#pianoFalling", board).appendChild(tile.element);

        tiles.push(tile);
    }

    // Directly tap a specific falling tile.
    function hitTile(tile) {
        if (!running || phase !== "song") return;

        playNote(tile.lane);

        tile.element.remove();

        tiles = tiles.filter(item => item.id !== tile.id);

        score += 10 + combo;
        combo++;

        updateStats();

        message("✦ PERFECT! Keep the melody going!");
    }

    // Lane buttons also work when a tile reaches the hit zone.
    function tapLane(lane) {
        if (!running) return;

        if (phase === "coins") {
            const coin = coinTiles.find(item =>
                item.lane === lane && item.y >= 65 && item.y <= 105
            );

            if (coin) collectCoin(coin);
            return;
        }

        if (phase !== "song") return;

        const hit = tiles.find(item =>
            item.lane === lane &&
            item.y >= 65 &&
            item.y <= 105
        );

        if (hit) {
            hitTile(hit);
        } else {
            combo = 0;
            lives--;

            updateStats();
            message("Missed! Find the next glowing tile.");

            if (lives <= 0) {
                finishGameOver();
            }
        }
    }

    function finishGameOver() {
        stopGame();

        showOverlay(
            "GAME OVER",
            `Your final score was ${score}. Try the melody again!`,
            "↻ TRY AGAIN"
        );

        message("Challenge ended. You can try again!");
    }

    function finishSong() {
        if (phase !== "song") return;

        if (difficulty === "hard") {
            startCoinRound();
            return;
        }

        stopGame();

        phase = "done";

        showOverlay(
            "MELODY COMPLETED!",
            `Amazing! You scored ${score} points.`,
            "PLAY AGAIN"
        );

        message("You completed the melody!");
    }

    // Bonus round after completing Hard difficulty.
    function startCoinRound() {
        phase = "coins";

        coinTime = 15;
        coinSpawnTimer = 0;
        coinTiles = [];

        $("#pianoFalling", board).innerHTML = "";

        showOverlay(
            "BONUS ROUND!",
            "Collect as many fast-moving purple coins as you can!",
            "COLLECT COINS"
        );

        const startButton = $("#pianoOverlay button", board);

        startButton.dataset.piano = "coins";

        message("Bonus unlocked! Get ready to collect coins!");
    }

    function spawnCoin() {
        const lane = Math.floor(Math.random() * 4);

        const coin = {
            id: nextId++,
            lane,
            y: -12,
            element: document.createElement("button")
        };

        coin.element.type = "button";
        coin.element.className = "piano-coin";
        coin.element.dataset.coinId = coin.id;
        coin.element.textContent = "🪙";
        coin.element.style.left = `${lane * 25}%`;
        coin.element.style.top = "-12%";

        $("#pianoFalling", board).appendChild(coin.element);

        coinTiles.push(coin);
    }

    function collectCoin(coin) {
        if (!running || phase !== "coins") return;

        coin.element.remove();

        coinTiles = coinTiles.filter(item => item.id !== coin.id);

        coins++;
        score += 5;

        updateStats();
        message(`🪙 Coin collected! ${coins} coins so far!`);
    }

    function finishCoinRound() {
        stopGame();

        phase = "done";

        showOverlay(
            "COIN ROUND COMPLETE!",
            `You collected ${coins} coins and earned ${score} points!`,
            "PLAY AGAIN"
        );

        message("Congratulations! Your bonus round is complete!");
    }

    function gameLoop(time) {
        if (!running) return;

        if (!lastTime) lastTime = time;

        const delta = Math.min(time - lastTime, 40);

        lastTime = time;

        if (phase === "song") {
            spawnTimer += delta;

            const spawnDelay = {
                easy: 780,
                medium: 570,
                hard: 420
            }[difficulty];

            if (spawnTimer >= spawnDelay) {
                spawnTimer = 0;
                spawnTile();
            }

            const speed = {
                easy: 0.00028,
                medium: 0.00038,
                hard: 0.00048
            }[difficulty];

            tiles.forEach(tile => {
                tile.y += delta * speed * 100;
                tile.element.style.top = `${tile.y}%`;
            });

            const missed = tiles.filter(tile => tile.y > 105);

            missed.forEach(tile => {
                tile.element.remove();

                tiles = tiles.filter(item => item.id !== tile.id);

                lives--;
                combo = 0;

                updateStats();
            });

            if (lives <= 0) {
                finishGameOver();
                return;
            }

            if (
                noteIndex >= getMelody().length &&
                tiles.length === 0
            ) {
                finishSong();
                return;
            }
        }

        if (phase === "coins") {
            coinTime -= delta / 1000;
            coinSpawnTimer += delta;

            if (coinSpawnTimer >= 380) {
                coinSpawnTimer = 0;
                spawnCoin();
            }

            // Fast-moving bonus coins.
            coinTiles.forEach(coin => {
                coin.y += delta * 0.055;
                coin.element.style.top = `${coin.y}%`;
            });

            const missedCoins = coinTiles.filter(
                coin => coin.y > 110
            );

            missedCoins.forEach(coin => {
                coin.element.remove();

                coinTiles = coinTiles.filter(
                    item => item.id !== coin.id
                );
            });

            message(
                `BONUS ROUND: ${Math.max(0, Math.ceil(coinTime))} seconds · ${coins} coins`
            );

            if (coinTime <= 0) {
                finishCoinRound();
                return;
            }
        }

        if (running) {
            animationId = requestAnimationFrame(gameLoop);
        }
    }

    render();

    // One click handler for the entire piano game.
    board.onclick = event => {

        const tileButton = event.target.closest("[data-tile-id]");

        if (tileButton) {
            const tile = tiles.find(
                item => item.id === Number(tileButton.dataset.tileId)
            );

            if (tile) hitTile(tile);

            return;
        }

        const coinButton = event.target.closest("[data-coin-id]");

        if (coinButton) {
            const coin = coinTiles.find(
                item => item.id === Number(coinButton.dataset.coinId)
            );

            if (coin) collectCoin(coin);

            return;
        }

        const laneButton = event.target.closest("[data-lane]");

        if (laneButton) {
            tapLane(Number(laneButton.dataset.lane));
            return;
        }

        const action = event.target.closest("[data-piano]");

        if (!action) return;

        const type = action.dataset.piano;

        if (type === "start" || type === "restart") {
            startGame();
        }

        if (type === "coins") {
            stopGame();

            phase = "coins";
            coinTime = 15;
            coinSpawnTimer = 0;
            coinTiles = [];

            $("#pianoFalling", board).innerHTML = "";
            $("#pianoOverlay", board).style.display = "none";

            running = true;
            paused = false;
            lastTime = 0;

            animationId = requestAnimationFrame(gameLoop);
        }

        if (type === "pause") {
            if (running) {
                stopGame();
                paused = true;
                message("Game paused. Press Start to continue.");
            } else if (paused) {
                paused = false;
                running = true;
                lastTime = 0;
                animationId = requestAnimationFrame(gameLoop);
                message("Game resumed!");
            }
        }
    };

    $("#pianoDifficulty", board).addEventListener("change", event => {
        difficulty = event.target.value;
        message(`Difficulty set to ${difficulty}.`);
    });

    $("#pianoSong", board).addEventListener("change", event => {
        songIndex = Number(event.target.value);
        message(`${songs[songIndex].name} selected. Press Start!`);
    });

    pianoCleanup = () => {
        stopGame();
        board.onclick = null;

        if (audio) {
            audio.close().catch(() => {});
            audio = null;
        }
    };

    updateStats();
    message("Choose a melody and difficulty, then press Start!");
}



        
            

    
                    
    // ==========================================
    // GAME NAVIGATION
    // ==========================================

    function loadGame(game) {
        stopSudokuTimer();
        stopPianoTiles();

        current = game;

        const sudokuTools = $("#sudokuTools");

        if (sudokuTools) {
            sudokuTools.style.display =
                game === "sudoku" ? "flex" : "none";
        }

        $$(".game-tab").forEach(tab => {
            tab.classList.toggle(
                "active",
                tab.dataset.game === game
            );
        });

        const titles = {
            sudoku: "Sudoku",
            quantum: "Quantum chess",
            mahjong: "Mahjong",
            piano: "Purple Piano Tiles",
            
        };

        const instructions = {
    sudoku: "Fill each row, column and 3×3 box with numbers 1–9 without repeating.",
    quantum: "Enter the 3D quantum chess arena.",
    mahjong: "Match identical tiles to clear the board.",
    piano: "Play piano freely or challenge yourself with falling melodies!"
};

        const title = $("#gameTitle");
        const description = $("#gameInstructions");

        if (title) title.textContent = titles[game];
        if (description) description.textContent = instructions[game];

        const renderers = {
    sudoku: renderSudoku,
    quantum: renderQuantumChess,
    mahjong: renderMahjong,
    piano: renderPianoTiles
    
};

        if (renderers[game]) {
            renderers[game]();
        }
    }


    // ==========================================
    // CONNECT BUTTONS
    // ==========================================

    const gameTabs = $("#gameTabs");

    if (gameTabs) {
        gameTabs.addEventListener("click", event => {
            const button = event.target.closest("[data-game]");

            if (!button) return;

            loadGame(button.dataset.game);
        });
    }

    const checkButton = $("#checkGame");

    if (checkButton) {
        checkButton.addEventListener("click", () => {
            if (current === "sudoku") {
                checkSudoku();
            } else {
                status($("#gameStatus")?.textContent || "Keep going!");
            }
        });
    }

    const resetButton = $("#resetGame");

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            loadGame(current);
        });
    }

    const levelSelector = $("#sudokuLevel");

    if (levelSelector) {
        levelSelector.addEventListener("change", event => {
            const requestedLevel = Number(event.target.value);

            if (
                requestedLevel >= 1 &&
                requestedLevel <= unlockedSudokuLevel
            ) {
                sudokuLevel = requestedLevel;
                loadGame("sudoku");
            }
        });
    }

    const hintButton = $("#sudokuHint");

    if (hintButton) {
        hintButton.addEventListener("click", useSudokuHint);
    }

    const eraseButton = $("#sudokuErase");

    if (eraseButton) {
        eraseButton.addEventListener("click", eraseSudokuCell);
    }


    // ==========================================
    // START GAME CENTRE
    // ==========================================

    
loadGame("sudoku");

// ==========================================
// AURA NOVA BACKGROUND MUSIC PLAYER
// ==========================================

const auraAudio = $("#auraAudio");
const musicPlay = $("#musicPlay");
const musicNext = $("#musicNext");
const musicPrevious = $("#musicPrevious");
const musicShuffle = $("#musicShuffle");
const musicTitle = $("#musicTitle");
const musicVolume = $("#musicVolume");

const auraPlaylist = [
    "music/song1.mp3",
    "music/song2.mp3",
    "music/song3.mp3",
    "music/song4.mp3"
];

let currentSong = 0;
let shuffleMusic = false;

function loadAuraSong() {
    auraAudio.src = auraPlaylist[currentSong];
    musicTitle.textContent = `Song ${currentSong + 1}`;
}

async function playAuraMusic() {
    try {
        await auraAudio.play();
        musicPlay.textContent = "Ⅱ";
    } catch (error) {
        musicPlay.textContent = "▶";
    }
}

function pauseAuraMusic() {
    auraAudio.pause();
    musicPlay.textContent = "▶";
}

function nextAuraSong() {
    if (shuffleMusic) {
        let next;

        do {
            next = Math.floor(Math.random() * auraPlaylist.length);
        } while (auraPlaylist.length > 1 && next === currentSong);

        currentSong = next;
    } else {
        currentSong = (currentSong + 1) % auraPlaylist.length;
    }

    loadAuraSong();
    playAuraMusic();
}

function previousAuraSong() {
    currentSong =
        (currentSong - 1 + auraPlaylist.length) % auraPlaylist.length;

    loadAuraSong();
    playAuraMusic();
}

musicPlay.addEventListener("click", () => {
    if (auraAudio.paused) {
        playAuraMusic();
    } else {
        pauseAuraMusic();
    }
});

musicNext.addEventListener("click", nextAuraSong);
musicPrevious.addEventListener("click", previousAuraSong);

musicShuffle.addEventListener("click", () => {
    shuffleMusic = !shuffleMusic;
    musicShuffle.classList.toggle("active", shuffleMusic);
    musicShuffle.textContent = shuffleMusic ? "🔀 ON" : "🔀 OFF";
});

musicVolume.addEventListener("input", () => {
    auraAudio.volume = Number(musicVolume.value);
});

auraAudio.volume = 0.5;

auraAudio.addEventListener("ended", nextAuraSong);

loadAuraSong();

})();

