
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


    // ==========================================
    // MAHJONG MATCHING GAME
    // ==========================================

    function renderMahjong() {
        mahjong = shuffle([
            "🌙", "🌸", "🐉", "⭐",
            "🌙", "🍃", "🐉", "⭐",
            "🍃", "🌸", "☯", "☯"
        ]);

        board.innerHTML = `
            <div class="tile-grid">
                ${mahjong.map((value, index) => `
                    <button
                        class="mahjong-tile"
                        data-tile="${index}"
                    >${value}</button>
                `).join("")}
            </div>

            <p style="text-align:center;color:var(--muted)">
                Match two identical tiles to clear the board.
            </p>
        `;

        let first = null;

        $$(".mahjong-tile", board).forEach(element => {
            element.addEventListener("click", () => {
                if (element.classList.contains("hidden")) return;

                if (first === null) {
                    first = element;
                    element.style.outline = "3px solid #62dcff";
                    return;
                }

                if (first === element) {
                    first.style.outline = "";
                    first = null;
                    return;
                }

                if (first.textContent === element.textContent) {
                    first.classList.add("hidden");
                    element.classList.add("hidden");

                    status("Match found!");
                } else {
                    first.style.outline = "";
                    status("Not a match. Try again.");
                }

                first = null;

                if (
                    $$(".mahjong-tile:not(.hidden)", board).length === 0
                ) {
                    status("Board cleared! Excellent work!");
                }
            });
        });

        status("Find all matching pairs.");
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

})();
