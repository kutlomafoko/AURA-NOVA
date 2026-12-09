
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

    let bottles = [];
    let selectedBottle = null;
    let mahjong = [];
    let blocks = [];
    let nonogram = [];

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
    // BOTTLE FILL GAME
    // ==========================================

    function renderBottleBoard() {
        board.innerHTML = `
            <div class="bottle-row">
                ${bottles.map((bottle, index) => `
                    <button
                        class="bottle"
                        data-bottle="${index}"
                        aria-label="Bottle ${index + 1}"
                    >
                        ${bottle.map(letter => `
                            <i
                                class="liquid"
                                style="background:${colors["ABC".indexOf(letter)]}"
                            ></i>
                        `).join("")}
                    </button>
                `).join("")}
            </div>

            <p style="text-align:center;color:var(--muted)">
                Tap a bottle, then tap another to pour one layer.
            </p>
        `;

        $$(".bottle", board).forEach(element => {
            element.addEventListener("click", () => {
                pour(Number(element.dataset.bottle));
            });
        });

        $$(".bottle", board).forEach(element => {
            element.classList.toggle(
                "selected",
                Number(element.dataset.bottle) === selectedBottle
            );
        });
    }

    function renderBottle() {
        bottles = [
            ["A", "B", "C", "A"],
            ["B", "C", "A", "B"],
            ["C", "A", "B", "C"],
            []
        ];

        selectedBottle = null;

        renderBottleBoard();

        status("Sort each colour into its own bottle.");
    }

    function pour(index) {
        if (selectedBottle === null) {
            if (!bottles[index].length) return;

            selectedBottle = index;

            renderBottleBoard();

            return;
        }

        const from = bottles[selectedBottle];
        const to = bottles[index];

        if (
            index !== selectedBottle &&
            from.length &&
            to.length < 4 &&
            (!to.length || to[to.length - 1] === from[from.length - 1])
        ) {
            to.push(from.pop());
        }

        selectedBottle = null;

        renderBottleBoard();

        const solved = bottles.every(bottle =>
            bottle.length === 0 ||
            (
                bottle.length === 4 &&
                new Set(bottle).size === 1
            )
        );

        if (solved) {
            status("Great sorting! Puzzle complete!");
        }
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


// Create the 300 tile positions.
const positions = [];

// Bottom layer: 144 tiles.
for (let y = 0; y < 12; y++) {
    for (let x = 0; x < 12; x++) {
        positions.push({ x, y, layer: 0 });
    }
}

// Middle layer: 100 tiles.
for (let y = 1; y <= 10; y++) {
    for (let x = 1; x <= 10; x++) {
        positions.push({ x, y, layer: 1 });
    }
}

// Top layer: 56 tiles.
for (let y = 2; y <= 8; y++) {
    for (let x = 2; x <= 9; x++) {
        positions.push({ x, y, layer: 2 });
    }
}

    
// Generate a hidden clearing order.
const remaining = positions.map((position, index) => ({
    ...position,
    id: index
}));

const pairSymbols = shuffle(
    symbols.flatMap(symbol => Array(5).fill(symbol))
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
                    <span>✦ Purple glow = Available</span>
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
        mahjong = mahjong.filter(item => item.id !== tileId);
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
    }, 380);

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


    // ==========================================
    // SLIDING BLOCKS GAME
    // ==========================================

    function isSolvedBlocks() {
        return blocks.every(
            (value, index) => value === (index + 1) % 16
        );
    }

    function renderBlocks() {
        board.innerHTML = `
            <div class="block-puzzle">
                ${blocks.map((value, index) => `
                    <button
                        class="block-cell ${value === 15 ? "target" : ""}"
                        data-cell="${index}"
                    >${value || ""}</button>
                `).join("")}
            </div>

            <p style="text-align:center;color:var(--muted)">
                Arrange the numbered tiles in order.
            </p>
        `;

        $$(".block-cell", board).forEach(element => {
            element.addEventListener("click", () => {
                const index = Number(element.dataset.cell);
                const empty = blocks.indexOf(0);

                const neighbours = [
                    empty - 4,
                    empty + 4,
                    empty - 1,
                    empty + 1
                ];

                const beside =
                    neighbours.includes(index) &&
                    !(
                        Math.abs(empty - index) === 1 &&
                        Math.floor(empty / 4) !== Math.floor(index / 4)
                    );

                if (!beside) return;

                [blocks[index], blocks[empty]] =
                    [blocks[empty], blocks[index]];

                if (isSolvedBlocks()) {
                    status("Solved! Well done!");
                } else {
                    status("Keep arranging the tiles!");
                }

                renderBlocks();
            });
        });

        status("Tap a tile beside the empty space to move it.");
    }

    function newBlocks() {
        blocks = [
            1,2,3,4,
            5,6,7,8,
            9,10,11,12,
            13,14,15,0
        ];

        let previousEmpty = -1;

        // Shuffle using valid moves so the puzzle
        // always remains solvable.

        for (let move = 0; move < 100; move++) {
            const empty = blocks.indexOf(0);

            const options = [
                empty - 4,
                empty + 4,
                empty - 1,
                empty + 1
            ].filter(index =>
                index >= 0 &&
                index < 16 &&
                !(
                    Math.abs(empty - index) === 1 &&
                    Math.floor(empty / 4) !== Math.floor(index / 4)
                ) &&
                index !== previousEmpty
            );

            const next = options[
                Math.floor(Math.random() * options.length)
            ];

            [blocks[empty], blocks[next]] =
                [blocks[next], blocks[empty]];

            previousEmpty = empty;
        }

        if (isSolvedBlocks()) {
            newBlocks();
            return;
        }

        renderBlocks();
    }


    // ==========================================
    // NONOGRAM GAME
    // ==========================================

    function renderNonogram() {
        const target = [
            1, 3, 5, 7, 9, 11,
            13, 15, 17, 19, 21, 23
        ];

        nonogram = [];

        board.innerHTML = `
            <div class="nonogram-grid">
                ${Array.from({ length: 25 }, (_, index) => `
                    <button
                        class="nonogram-cell"
                        data-n="${index}"
                        aria-label="Puzzle square ${index + 1}"
                    ></button>
                `).join("")}
            </div>

            <p style="text-align:center;color:var(--muted)">
                Reveal the hidden pattern. Find the diagonal zig-zag.
            </p>
        `;

        $$(".nonogram-cell", board).forEach(element => {
            element.addEventListener("click", () => {
                element.classList.toggle("filled");

                const chosen = $$(".nonogram-cell.filled", board)
                    .map(item => Number(item.dataset.n))
                    .sort((a, b) => a - b);

                if (
                    chosen.length === target.length &&
                    chosen.every((value, index) => value === target[index])
                ) {
                    status("Pattern solved! Excellent work!");
                }
            });
        });

        status("Tap squares to mark them. Find the pattern.");
    }


    // ==========================================
    // GAME NAVIGATION
    // ==========================================

    function loadGame(game) {
        stopSudokuTimer();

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
            bottle: "Bottle Fill",
            mahjong: "Mahjong",
            blocks: "Sliding Blocks",
            nonogram: "Nonograms"
        };

        const instructions = {
            sudoku: "Fill each row, column and 3×3 box with numbers 1–9 without repeating.",
            bottle: "Pour coloured layers between bottles until each bottle contains one colour.",
            mahjong: "Match identical tiles to clear the board.",
            blocks: "Slide numbered tiles into the correct order using the empty square.",
            nonogram: "Use the pattern to uncover the hidden picture."
        };

        const title = $("#gameTitle");
        const description = $("#gameInstructions");

        if (title) title.textContent = titles[game];
        if (description) description.textContent = instructions[game];

        const renderers = {
            sudoku: renderSudoku,
            bottle: renderBottle,
            mahjong: renderMahjong,
            blocks: newBlocks,
            nonogram: renderNonogram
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
        status("Tap Play to start your music.");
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

