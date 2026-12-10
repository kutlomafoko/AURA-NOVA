import * as THREE from "three";

import { OrbitControls } from
    "three/addons/controls/OrbitControls.js";

import { Chess } from
    "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";


window.startQuantumChess = function () {
    const container = document.getElementById("quantumChessScene");
    const status = document.getElementById("quantumStatus");
    const newGameButton = document.getElementById("quantumNewGame");
    const rotateButton = document.getElementById("quantumRotate");

    if (!container) return;

    if (container.dataset.ready === "true") return;

    container.dataset.ready = "true";
    container.innerHTML = "";

    const chess = new Chess();
        // ==========================================
    // STOCKFISH COMPUTER OPPONENT
    // You are White. The computer is Black.
    // ==========================================

    let engineReady = false;
    let computerThinking = false;

    const engineCode = `
        self.Module = {
            locateFile: function (file) {
                return "https://cdn.jsdelivr.net/npm/stockfish@19.0.1/" + file;
            }
        };

        importScripts(
            "https://cdn.jsdelivr.net/npm/stockfish@19.0.1/stockfish-19-lite-single.js"
        );
    `;

    const engineBlob = new Blob([engineCode], {
        type: "text/javascript"
    });

    const engineURL = URL.createObjectURL(engineBlob);
    const stockfish = new Worker(engineURL);

    stockfish.onmessage = function (event) {
        const message = String(event.data);

        if (message === "uciok") {
            stockfish.postMessage("isready");
        }

        if (message === "readyok") {
            engineReady = true;
            status.textContent = "Computer ready! Your turn as White.";

            if (chess.turn() === "b" && !chess.isGameOver()) {
                makeComputerMove();
            }
        }

        if (message.startsWith("bestmove")) {

    // Ignore an old computer response after restarting.
    if (chess.turn() !== "b" || chess.isGameOver()) {
        computerThinking = false;
        return;
    }

    const bestMove = message.split(" ")[1];

            computerThinking = false;

            if (!bestMove || bestMove === "(none)") {
                updateStatus();
                return;
            }

            const from = bestMove.substring(0, 2);
            const to = bestMove.substring(2, 4);
            const promotion = bestMove[4] || "q";

            try {
                chess.move({
                    from,
                    to,
                    promotion
                });

                selectedSquare = null;
                legalTargets = [];
                clearHighlights();
                drawPieces();
                updateStatus();

            } catch (error) {
                console.error("Computer move error:", error);
                status.textContent = "Computer move failed. Please restart.";
            }
        }
    };

    stockfish.onerror = function (error) {
        console.error("Stockfish engine error:", error);
        status.textContent = "Computer engine could not load. Check your internet connection.";
        computerThinking = false;
    };

    stockfish.postMessage("uci");

    function makeComputerMove() {
        if (
            !engineReady ||
            computerThinking ||
            chess.turn() !== "b" ||
            chess.isGameOver()
        ) return;

        computerThinking = true;
        status.textContent = "Computer is thinking...";

        stockfish.postMessage("position fen " + chess.fen());
        stockfish.postMessage("go depth 10");
    }

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#080b24");

    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        1000
    );

    camera.position.set(8, 9, 10);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 7;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI / 2.05;

    scene.add(new THREE.AmbientLight(0xffffff, 1.2));

    const purpleLight = new THREE.PointLight("#a56bff", 35, 30);
    purpleLight.position.set(0, 8, 0);
    scene.add(purpleLight);

    const blueLight = new THREE.PointLight("#38cfff", 20, 25);
    blueLight.position.set(-6, 4, 5);
    scene.add(blueLight);

    const whiteLight = new THREE.DirectionalLight(0xffffff, 2);
    whiteLight.position.set(5, 10, 5);
    whiteLight.castShadow = true;
    scene.add(whiteLight);

    const boardGroup = new THREE.Group();
    scene.add(boardGroup);

    const squareMeshes = [];
    const pieceMeshes = [];

    const squareGeometry = new THREE.BoxGeometry(1, 0.18, 1);

    const lightSquare = new THREE.MeshStandardMaterial({
        color: "#c7b9ff",
        metalness: 0.45,
        roughness: 0.25
    });

    const darkSquare = new THREE.MeshStandardMaterial({
        color: "#29245c",
        metalness: 0.55,
        roughness: 0.2
    });

    const boardBase = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.4, 8.5),
        new THREE.MeshStandardMaterial({
            color: "#11142f",
            metalness: 0.8,
            roughness: 0.2
        })
    );

    boardBase.position.y = -0.22;
    boardBase.receiveShadow = true;
    boardGroup.add(boardBase);

    function squarePosition(square) {
        const file = square.charCodeAt(0) - 97;
        const rank = Number(square[1]) - 1;

        return {
            x: file - 3.5,
            z: 3.5 - rank
        };
    }

    function createSquare(square, index) {
        const file = index % 8;
        const rank = Math.floor(index / 8);

        const material = (file + rank) % 2 === 0
            ? lightSquare
            : darkSquare;

        const mesh = new THREE.Mesh(squareGeometry, material);
        mesh.position.set(file - 3.5, 0, 3.5 - rank);
        mesh.receiveShadow = true;
        mesh.userData.square = square;

        boardGroup.add(mesh);
        squareMeshes.push(mesh);
    }

    for (let rank = 8; rank >= 1; rank--) {
        for (let file = 0; file < 8; file++) {
            const square =
                String.fromCharCode(97 + file) + rank;

            const index = (8 - rank) * 8 + file;
            createSquare(square, index);
        }
    }

    const goldMaterial = new THREE.MeshStandardMaterial({
        color: "#f6c96b",
        metalness: 0.8,
        roughness: 0.2
    });

    function createPiece(type, color) {
        const group = new THREE.Group();

        const mainColor = color === "w" ? "#e8e7ff" : "#34266f";

        const material = new THREE.MeshStandardMaterial({
            color: mainColor,
            metalness: 0.65,
            roughness: 0.22,
            emissive: color === "w" ? "#342b70" : "#160b3e",
            emissiveIntensity: 0.35
        });

        function addShape(geometry, y, scale = 1) {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.y = y;
            mesh.scale.setScalar(scale);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            group.add(mesh);
        }

        addShape(new THREE.CylinderGeometry(0.36, 0.4, 0.12, 32), 0.12);
        addShape(new THREE.CylinderGeometry(0.22, 0.32, 0.18, 32), 0.27);

        if (type === "p") {
            addShape(new THREE.SphereGeometry(0.19, 24, 24), 0.5);
        }

        if (type === "r") {
            addShape(new THREE.CylinderGeometry(0.24, 0.25, 0.35, 8), 0.55);
            addShape(new THREE.BoxGeometry(0.42, 0.12, 0.42), 0.78);
        }

        if (type === "n") {
            addShape(new THREE.CylinderGeometry(0.19, 0.25, 0.3, 20), 0.48);
            addShape(new THREE.ConeGeometry(0.24, 0.65, 4), 0.85);
        }

        if (type === "b") {
            addShape(new THREE.CylinderGeometry(0.18, 0.27, 0.35, 24), 0.5);
            addShape(new THREE.SphereGeometry(0.23, 24, 24), 0.85);
            addShape(new THREE.ConeGeometry(0.12, 0.35, 20), 1.1);
        }

        if (type === "q") {
            addShape(new THREE.CylinderGeometry(0.2, 0.3, 0.4, 24), 0.55);
            addShape(new THREE.SphereGeometry(0.28, 24, 24), 0.92);
            addShape(new THREE.ConeGeometry(0.15, 0.35, 16), 1.2);
        }

        if (type === "k") {
            addShape(new THREE.CylinderGeometry(0.22, 0.3, 0.45, 24), 0.55);
            addShape(new THREE.SphereGeometry(0.25, 24, 24), 0.95);
            addShape(new THREE.BoxGeometry(0.12, 0.55, 0.12), 1.3);
            addShape(new THREE.BoxGeometry(0.38, 0.12, 0.12), 1.35);
        }

        const ring = new THREE.Mesh(
            new THREE.TorusGeometry(0.29, 0.035, 8, 32),
            goldMaterial
        );

        ring.rotation.x = Math.PI / 2;
        ring.position.y = 0.38;
        group.add(ring);

        return group;
    }

    function clearPieces() {
        pieceMeshes.forEach(piece => boardGroup.remove(piece));
        pieceMeshes.length = 0;
    }

    function drawPieces() {
        clearPieces();

        const board = chess.board();

        board.forEach((row, rowIndex) => {
            row.forEach((piece, fileIndex) => {
                if (!piece) return;

                const square =
                    String.fromCharCode(97 + fileIndex) +
                    (8 - rowIndex);

                const position = squarePosition(square);
                const mesh = createPiece(piece.type, piece.color);

                mesh.position.set(position.x, 0.12, position.z);
                mesh.userData.square = square;

                boardGroup.add(mesh);
                pieceMeshes.push(mesh);
            });
        });
    }

    const highlightMaterial = new THREE.MeshBasicMaterial({
        color: "#54eaff",
        transparent: true,
        opacity: 0.55
    });

    const moveMaterial = new THREE.MeshBasicMaterial({
        color: "#a56bff",
        transparent: true,
        opacity: 0.5
    });

    let selectedSquare = null;
    let legalTargets = [];
    let highlightMeshes = [];

    function clearHighlights() {
        highlightMeshes.forEach(mesh => boardGroup.remove(mesh));
        highlightMeshes = [];
    }

    function highlightSquare(square, material) {
        const position = squarePosition(square);

        const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.85, 0.03, 0.85),
            material
        );

        mesh.position.set(position.x, 0.12, position.z);
        boardGroup.add(mesh);
        highlightMeshes.push(mesh);
    }

    function updateStatus() {
        if (chess.isCheckmate()) {
            status.textContent =
                "CHECKMATE! " +
                (chess.turn() === "w" ? "Black" : "White") +
                " wins!";
        } else if (chess.isStalemate()) {
            status.textContent = "STALEMATE! The game is a draw.";
        } else if (chess.isDraw()) {
            status.textContent = "DRAW! The game has ended.";
        } else if (chess.isCheck()) {
            status.textContent =
                (chess.turn() === "w" ? "White" : "Black") +
                " is in CHECK!";
        } else {
            status.textContent =
                (chess.turn() === "w" ? "White" : "Black") +
                "'s turn";
        }
    }

    function selectSquare(square) {
    if (chess.isGameOver()) return;

    // The player can only move White's pieces.
    if (computerThinking || chess.turn() !== "w") return;

        const piece = chess.get(square);

        if (selectedSquare) {
            const move = legalTargets.find(item => item.to === square);

            if (move) {
                try {
                    chess.move({
                        from: selectedSquare,
                        to: square,
                        promotion: "q"
                    });

                    selectedSquare = null;
                    legalTargets = [];
                    clearHighlights();
                                        drawPieces();
                    updateStatus();

                    // Let the computer respond as Black.
                    makeComputerMove();

                    return;
                } catch (error) {
                    console.warn("Move not allowed:", error);
                }
            }
        }

        if (piece && piece.color === chess.turn()) {
            selectedSquare = square;
            legalTargets = chess.moves({
                square: square,
                verbose: true
            });

            clearHighlights();
            highlightSquare(square, highlightMaterial);

            legalTargets.forEach(move => {
                highlightSquare(move.to, moveMaterial);
            });

            status.textContent =
                "Selected " + piece.type.toUpperCase() +
                " at " + square + ". Choose a highlighted square.";
        } else {
            selectedSquare = null;
            legalTargets = [];
            clearHighlights();
            updateStatus();
        }
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    function onPointerDown(event) {
        const rect = renderer.domElement.getBoundingClientRect();

        pointer.x =
            ((event.clientX - rect.left) / rect.width) * 2 - 1;

        pointer.y =
            -((event.clientY - rect.top) / rect.height) * 2 + 1;

        raycaster.setFromCamera(pointer, camera);

        const hits = raycaster.intersectObjects(squareMeshes);

        if (hits.length > 0) {
            selectSquare(hits[0].object.userData.square);
        }
    }

    renderer.domElement.addEventListener("pointerdown", onPointerDown);
function resetGame() {
    stockfish.postMessage("stop");
    stockfish.postMessage("ucinewgame");

    computerThinking = false;
    chess.reset();

    selectedSquare = null;
    legalTargets = [];

    clearHighlights();
    drawPieces();
    updateStatus();
}
    
    function rotateBoard() {
        const current = camera.position.clone();

        camera.position.set(
            -current.z,
            current.y,
            current.x
        );

        controls.update();
    }

    newGameButton?.addEventListener("click", resetGame);
    rotateButton?.addEventListener("click", rotateBoard);

    drawPieces();
    updateStatus();

    const resizeObserver = new ResizeObserver(() => {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height);
    });

    resizeObserver.observe(container);

    function animate() {
        if (!container.isConnected) {
            resizeObserver.disconnect();
            controls.dispose();
            renderer.domElement.removeEventListener(
                "pointerdown",
                onPointerDown
            );
            renderer.dispose();
            container.dataset.ready = "false";
            return;
        }

        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }

    animate();
};
