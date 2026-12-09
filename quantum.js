
import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";

import { OrbitControls } from "https://cdn.jsdelivr.net/npm/three@0.180.0/examples/jsm/controls/OrbitControls.js";

window.startQuantumChess = function () {
    const container = document.querySelector("#quantumChessScene");

    if (!container) return;

    container.innerHTML = "";

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#090d25");

    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    camera.position.set(9, 10, 12);

    const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false
    });

    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;

    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 8;
    controls.maxDistance = 20;

    // Lighting
    scene.add(new THREE.AmbientLight("#ffffff", 1.5));

    const purpleLight = new THREE.PointLight("#9b55ff", 80, 30);
    purpleLight.position.set(-5, 8, -5);
    scene.add(purpleLight);

    const cyanLight = new THREE.PointLight("#42dfff", 80, 30);
    cyanLight.position.set(5, 8, 5);
    scene.add(cyanLight);

    // Chessboard base
    const base = new THREE.Mesh(
        new THREE.BoxGeometry(8.5, 0.35, 8.5),
        new THREE.MeshStandardMaterial({
            color: "#17132f",
            metalness: 0.7,
            roughness: 0.3
        })
    );

    base.position.y = -0.25;
    scene.add(base);

    // Chessboard squares
    const lightSquare = new THREE.MeshStandardMaterial({
        color: "#c9b8ff",
        metalness: 0.35,
        roughness: 0.3
    });

    const darkSquare = new THREE.MeshStandardMaterial({
        color: "#29205c",
        metalness: 0.5,
        roughness: 0.25
    });

    for (let x = 0; x < 8; x++) {
        for (let z = 0; z < 8; z++) {
            const square = new THREE.Mesh(
                new THREE.BoxGeometry(1, 0.12, 1),
                (x + z) % 2 === 0 ? lightSquare : darkSquare
            );

            square.position.set(x - 3.5, 0, z - 3.5);
            scene.add(square);
        }
    }

    // Piece materials
    const whiteMaterial = new THREE.MeshStandardMaterial({
        color: "#65eaff",
        emissive: "#087bba",
        emissiveIntensity: 0.5,
        metalness: 0.7,
        roughness: 0.2
    });

    const blackMaterial = new THREE.MeshStandardMaterial({
        color: "#a77aff",
        emissive: "#5920bd",
        emissiveIntensity: 0.6,
        metalness: 0.7,
        roughness: 0.2
    });

    // Temporary 3D chess pieces
    function createPiece(x, z, material, isPawn = false) {
        const piece = new THREE.Group();

        const basePiece = new THREE.Mesh(
            new THREE.CylinderGeometry(0.3, 0.38, 0.18, 32),
            material
        );

        piece.add(basePiece);

        const body = new THREE.Mesh(
            new THREE.CylinderGeometry(
                0.17,
                0.27,
                isPawn ? 0.45 : 0.7,
                24
            ),
            material
        );

        body.position.y = 0.4;
        piece.add(body);

        const top = new THREE.Mesh(
            new THREE.SphereGeometry(
                isPawn ? 0.2 : 0.27,
                24,
                24
            ),
            material
        );

        top.position.y = isPawn ? 0.78 : 0.95;
        piece.add(top);

        piece.position.set(x - 3.5, 0.12, z - 3.5);

        scene.add(piece);
    }

    // Pawns
    for (let x = 0; x < 8; x++) {
        createPiece(x, 1, blackMaterial, true);
        createPiece(x, 6, whiteMaterial, true);
    }

    // Back-row pieces
    for (let x = 0; x < 8; x++) {
        createPiece(x, 0, blackMaterial);
        createPiece(x, 7, whiteMaterial);
    }

    // Resize
    function resize() {
        const width = container.clientWidth;
        const height = container.clientHeight;

        if (!width || !height) return;

        camera.aspect = width / height;
        camera.updateProjectionMatrix();

        renderer.setSize(width, height);
    }

    const observer = new ResizeObserver(resize);
    observer.observe(container);

    // Animation
    function animate() {
        requestAnimationFrame(animate);

        controls.update();
        renderer.render(scene, camera);
    }

    animate();

    container.dataset.ready = "true";
};
