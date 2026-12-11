
import * as THREE from "three";

(() => {
  "use strict";

  const container = document.getElementById("nemoScene");
  if (!container) return;

  // ==========================================
  // NEMO 3D CINEMA CHARACTER
  // ==========================================

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    35,
    container.clientWidth / container.clientHeight,
    0.1,
    100
  );

  camera.position.set(0, 1.55, 6.5);
  camera.lookAt(0, 1.35, 0);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: true
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.25;

  container.innerHTML = "";
  container.appendChild(renderer.domElement);

  // Lighting

  scene.add(new THREE.HemisphereLight(0xc5c4ff, 0x17102e, 2.1));

  const keyLight = new THREE.PointLight(0xffffff, 65, 12);
  keyLight.position.set(3, 5, 5);
  scene.add(keyLight);

  const purpleLight = new THREE.PointLight(0x9955ff, 45, 10);
  purpleLight.position.set(-3, 2, 2);
  scene.add(purpleLight);

  const cyanLight = new THREE.PointLight(0x43dcff, 35, 10);
  cyanLight.position.set(2, 1, -3);
  scene.add(cyanLight);

  // Materials

  const skin = new THREE.MeshStandardMaterial({
    color: 0xf2d8d5,
    roughness: 0.48,
    metalness: 0.08
  });

  const silver = new THREE.MeshStandardMaterial({
    color: 0xe4e8f5,
    metalness: 0.82,
    roughness: 0.22
  });

  const darkSilver = new THREE.MeshStandardMaterial({
    color: 0x4d5270,
    metalness: 0.8,
    roughness: 0.3
  });

  const purple = new THREE.MeshStandardMaterial({
    color: 0x9d67ff,
    emissive: 0x4b13c8,
    emissiveIntensity: 1.3,
    metalness: 0.5,
    roughness: 0.25
  });

  const cyan = new THREE.MeshStandardMaterial({
    color: 0x5beaff,
    emissive: 0x00aaff,
    emissiveIntensity: 2.5
  });

  const hairMaterial = new THREE.MeshStandardMaterial({
    color: 0x211b39,
    metalness: 0.45,
    roughness: 0.3
  });

  const eyeWhite = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.25
  });

  const iris = new THREE.MeshStandardMaterial({
    color: 0x54dfff,
    emissive: 0x00aaff,
    emissiveIntensity: 1.5
  });

  const black = new THREE.MeshStandardMaterial({
    color: 0x130d25,
    roughness: 0.25
  });

  const root = new THREE.Group();
  scene.add(root);

  const character = new THREE.Group();
  root.add(character);

  function sphere(parent, x, y, z, sx, sy, sz, material) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      material
    );

    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    parent.add(mesh);
    return mesh;
  }

  function cylinder(parent, x, y, z, top, bottom, height, material) {
    const mesh = new THREE.Mesh(
      new THREE.CylinderGeometry(top, bottom, height, 32),
      material
    );

    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function capsule(parent, x, y, z, radius, length, material) {
    const mesh = new THREE.Mesh(
      new THREE.CapsuleGeometry(radius, length, 6, 16),
      material
    );

    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // ==========================================
  // BODY
  // ==========================================

  // Waist and torso

  cylinder(character, 0, 1.45, 0, 0.25, 0.31, 0.65, silver);
  cylinder(character, 0, 1.95, 0, 0.34, 0.24, 0.85, silver);

  sphere(character, 0, 2.35, 0, 0.38, 0.22, 0.25, silver);

  // Chest details

  sphere(character, 0, 2.02, 0.235, 0.20, 0.12, 0.035, purple);
  sphere(character, 0, 2.02, 0.27, 0.055, 0.055, 0.025, cyan);

  // Neck

  cylinder(character, 0, 2.53, 0, 0.12, 0.12, 0.3, darkSilver);

  // Shoulder pieces

  sphere(character, -0.39, 2.29, 0, 0.22, 0.19, 0.22, silver);
  sphere(character, 0.39, 2.29, 0, 0.22, 0.19, 0.22, silver);

  // ==========================================
  // ARMS — MOVING JOINTS
  // ==========================================

  function createArm(side) {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.43, 2.25, 0);
    character.add(pivot);

    capsule(pivot, 0, -0.32, 0, 0.105, 0.42, silver);

    sphere(pivot, 0, -0.58, 0, 0.13, 0.13, 0.13, darkSilver);

    const forearm = new THREE.Group();
    forearm.position.set(0, -0.6, 0);
    pivot.add(forearm);

    capsule(forearm, 0, -0.29, 0, 0.09, 0.38, silver);

    sphere(forearm, 0, -0.55, 0.01, 0.105, 0.13, 0.09, skin);

    // Glowing wrist band

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.095, 0.025, 8, 24),
      purple
    );

    band.rotation.x = Math.PI / 2;
    band.position.set(0, -0.02, 0);
    forearm.add(band);

    return pivot;
  }

  const leftArm = createArm(-1);
  const rightArm = createArm(1);

  // ==========================================
  // LEGS
  // ==========================================

  function createLeg(x) {
    const leg = new THREE.Group();
    leg.position.set(x, 1.15, 0);
    character.add(leg);

    capsule(leg, 0, -0.34, 0, 0.14, 0.48, silver);

    sphere(leg, 0, -0.68, 0, 0.15, 0.15, 0.15, darkSilver);

    capsule(leg, 0, -1.02, 0, 0.105, 0.48, silver);

    sphere(leg, 0, -1.34, 0.08, 0.13, 0.10, 0.23, darkSilver);

    return leg;
  }

  const leftLeg = createLeg(-0.17);
  const rightLeg = createLeg(0.17);

  // ==========================================
  // BEAUTIFUL ANDROID FACE
  // ==========================================

  const head = new THREE.Group();
  head.position.set(0, 2.95, 0);
  character.add(head);

  sphere(head, 0, 0, 0, 0.32, 0.40, 0.29, skin);

  // Jaw detail

  sphere(head, 0, -0.19, 0.11, 0.20, 0.12, 0.18, skin);

  // Nose

  sphere(head, 0, -0.015, 0.282, 0.035, 0.07, 0.035, skin);

  // Eyes

  const eyes = [];

  function createEye(x) {
    sphere(head, x, 0.07, 0.255, 0.095, 0.07, 0.045, eyeWhite);

    const pupil = sphere(
      head, x, 0.07, 0.292,
      0.038, 0.043, 0.025,
      iris
    );

    sphere(head, x, 0.07, 0.31, 0.014, 0.018, 0.012, eyeWhite);

    const lid = sphere(
      head, x, 0.07, 0.32,
      0.096, 0.001, 0.025,
      skin
    );

    eyes.push({ lid, pupil });
  }

  createEye(-0.125);
  createEye(0.125);

  // Eyebrows

  sphere(head, -0.13, 0.18, 0.27, 0.10, 0.025, 0.025, hairMaterial);
  sphere(head, 0.13, 0.18, 0.27, 0.10, 0.025, 0.025, hairMaterial);

  // Smile

  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.009, 8, 24, Math.PI),
    new THREE.MeshStandardMaterial({
      color: 0x9c526f,
      roughness: 0.5
    })
  );

  smile.position.set(0, -0.13, 0.287);
  smile.rotation.z = Math.PI;
  head.add(smile);

  // ==========================================
  // HAIR
  // ==========================================

  // Back of hairstyle

  sphere(head, 0, 0.17, -0.12, 0.34, 0.42, 0.22, hairMaterial);

  // Hair cap

  sphere(head, 0, 0.31, 0.02, 0.34, 0.20, 0.31, hairMaterial);

  // Side locks

  sphere(head, -0.29, -0.05, -0.02, 0.09, 0.34, 0.13, hairMaterial);
  sphere(head, 0.29, -0.05, -0.02, 0.09, 0.34, 0.13, hairMaterial);

  // Fringe

  sphere(head, -0.12, 0.23, 0.20, 0.16, 0.09, 0.13, hairMaterial);
  sphere(head, 0.10, 0.25, 0.20, 0.16, 0.09, 0.13, hairMaterial);

  // Purple hair decorations

  sphere(head, -0.28, 0.20, 0.04, 0.035, 0.035, 0.035, purple);
  sphere(head, 0.28, 0.20, 0.04, 0.035, 0.035, 0.035, cyan);

  // ==========================================
  // NECK AND SHOULDER LIGHTS
  // ==========================================

  sphere(character, -0.40, 2.31, 0.16, 0.055, 0.055, 0.025, cyan);
  sphere(character, 0.40, 2.31, 0.16, 0.055, 0.055, 0.025, purple);

  // Waist belt

  const belt = new THREE.Mesh(
    new THREE.TorusGeometry(0.255, 0.025, 8, 32),
    purple
  );

  belt.rotation.x = Math.PI / 2;
  belt.position.set(0, 1.52, 0);
  character.add(belt);

  // ==========================================
  // HOLOGRAPHIC STAGE
  // ==========================================

  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(1.15, 64),
    new THREE.MeshBasicMaterial({
      color: 0x33205f,
      transparent: true,
      opacity: 0.38
    })
  );

  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.30;
  character.add(floor);

  const stageRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.012, 8, 90),
    cyan
  );

  stageRing.rotation.x = Math.PI / 2;
  stageRing.position.y = -0.27;
  character.add(stageRing);

  // ==========================================
  // FLOATING LIGHT PARTICLES
  // ==========================================

  const particles = new THREE.Group();
  scene.add(particles);

  for (let i = 0; i < 45; i++) {
    const particle = new THREE.Mesh(
      new THREE.SphereGeometry(0.012 + Math.random() * 0.018, 8, 8),
      i % 2 ? cyan : purple
    );

    particle.position.set(
      (Math.random() - 0.5) * 3,
      Math.random() * 4,
      (Math.random() - 0.5) * 1.5
    );

    particles.add(particle);
  }

  // ==========================================
  // ANIMATION
  // ==========================================

  let clock = new THREE.Clock();
  let waving = false;
  let talking = false;
  let waveTimer = 0;

  root.position.y = -1.8;
  root.scale.setScalar(0.85);

  function greet() {
    waving = true;
    waveTimer = 0;
  }

  function animate() {
    requestAnimationFrame(animate);

    const time = clock.getElapsedTime();

    // Entrance

    if (root.position.y < 0) {
      root.position.y += 0.025;
      root.scale.lerp(new THREE.Vector3(1, 1, 1), 0.035);
    }

    // Gentle floating

    character.position.y = Math.sin(time * 1.3) * 0.035;

    // Head movements

    head.rotation.y = Math.sin(time * 0.5) * 0.07;
    head.rotation.z = Math.sin(time * 0.7) * 0.015;

    // Idle arm movement

    leftArm.rotation.z = -0.08 + Math.sin(time * 1.2) * 0.035;

    if (!waving) {
      rightArm.rotation.z = 0.08 + Math.sin(time * 1.2) * 0.035;
    }

    // Wave

    if (waving) {
      waveTimer += 0.045;

      rightArm.rotation.z =
        -0.9 + Math.sin(time * 9) * 0.25;

      rightArm.rotation.x = Math.sin(time * 9) * 0.16;

      if (waveTimer > 2.4) {
        waving = false;
        rightArm.rotation.x = 0;
        rightArm.rotation.z = 0.08;
      }
    }

    // Blinking

    const blink = Math.pow(
      Math.max(0, Math.sin(time * 1.8 + 1)),
      60
    );

    eyes.forEach(({ lid }) => {
      lid.scale.y = 0.001 + blink * 0.065;
      lid.position.y = 0.07;
    });

    // Particle movement

    particles.children.forEach((particle, i) => {
      particle.position.y += Math.sin(time + i) * 0.0008;
      particle.rotation.y += 0.008;
    });

    stageRing.rotation.z = time * 0.12;

    renderer.render(scene, camera);
  }

  animate();

  // ==========================================
  // RESPONSIVE RESIZE
  // ==========================================

  window.addEventListener("resize", () => {
    const width = container.clientWidth;
    const height = container.clientHeight;

    if (!width || !height) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
  });

  // ==========================================
  // NEMO VOICE
  // ==========================================

  const greeting =
    "Welcome to AURA NOVA Cinema. I'm NEMO, your cinematic guide. Let's find something extraordinary to watch.";

  function speak(message) {
    if (!("speechSynthesis" in window)) {
      alert("Your browser does not support speech synthesis.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(message);

    utterance.rate = 0.92;
    utterance.pitch = 1.05;
    utterance.volume = 1;

    const voices = window.speechSynthesis.getVoices();

    const preferred = voices.find(voice =>
      /female|samantha|zira|victoria|karen|moira/i.test(voice.name)
    );

    if (preferred) utterance.voice = preferred;

    window.speechSynthesis.speak(utterance);
  }

  document.getElementById("meetNemo").addEventListener("click", () => {
    greet();

    document.getElementById("nemoMessage").textContent =
      "It's wonderful to have you here. I'm NEMO, and I'll be taking you on a cinematic journey.";

    speak(
      "Hello! I'm NEMO, AURA's older sister. Welcome to our cinema. Sit back, relax, and let the stories begin."
    );
  });

  document.getElementById("speakNemo").addEventListener("click", () => {
    greet();
    speak(greeting);
  });

  document.getElementById("exploreCinema").addEventListener("click", () => {
    document.getElementById("movies").scrollIntoView({
      behavior: "smooth"
    });
  });

  // ==========================================
  // MOVIE COLLECTION
  // ==========================================

  const movies = [
    {
      title: "Interstellar",
      category: "Sci-Fi",
      icon: "🌌",
      description: "A journey through space, time and the unknown."
    },
    {
      title: "Spider-Man: Into the Spider-Verse",
      category: "Animation",
      icon: "🕸️",
      description: "An animated adventure across different worlds."
    },
    {
      title: "The Lion King",
      category: "Adventure",
      icon: "🦁",
      description: "A timeless journey of courage and discovery."
    },
    {
      title: "Top Gun: Maverick",
      category: "Action",
      icon: "✈️",
      description: "An exciting story of skill and determination."
    },
    {
      title: "Inside Out",
      category: "Animation",
      icon: "🌈",
      description: "A colourful adventure through emotions."
    },
    {
      title: "Jumanji",
      category: "Comedy",
      icon: "🎮",
      description: "A wild adventure full of surprises."
    }
  ];

  const movieGrid = document.getElementById("movieGrid");
  const categoryList = document.getElementById("categoryList");

  function renderMovies(category = "All") {
    movieGrid.innerHTML = "";

    const filtered = category === "All"
      ? movies
      : movies.filter(movie => movie.category === category);

    filtered.forEach(movie => {
      const card = document.createElement("article");
      card.className = "movie-card";

      card.innerHTML = `
        <div class="movie-art">${movie.icon}</div>

        <div class="movie-info">
          <span>${movie.category.toUpperCase()}</span>
          <h3>${movie.title}</h3>
          <p>${movie.description}</p>

          <div class="movie-actions">
            <button class="find-trailer">Find Trailer</button>
            <button class="search-movie">More Info</button>
          </div>
        </div>
      `;

      card.querySelector(".find-trailer").addEventListener("click", () => {
        loadMovieSearch(movie.title);
      });

      card.querySelector(".search-movie").addEventListener("click", () => {
        window.open(
          "https://www.google.com/search?q=" +
          encodeURIComponent(movie.title + " movie"),
          "_blank"
        );
      });

      movieGrid.appendChild(card);
    });
  }

  categoryList.querySelectorAll(".category").forEach(button => {
    button.addEventListener("click", () => {
      categoryList.querySelectorAll(".category").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
      renderMovies(button.dataset.category);
    });
  });

  // ==========================================
  // TRAILER PLAYER
  // ==========================================

  const player = document.getElementById("trailerPlayer");
  const placeholder = document.getElementById("videoPlaceholder");
  const nowShowing = document.getElementById("nowShowing");
  const youtubeInput = document.getElementById("youtubeLink");

  function loadMovieSearch(title) {
    window.open(
      "https://www.youtube.com/results?search_query=" +
      encodeURIComponent(title + " official movie trailer"),
      "_blank"
    );

    nowShowing.textContent = "Search opened: " + title;
    document.getElementById("trailerSection").scrollIntoView({
      behavior: "smooth"
    });
  }

  function getYouTubeId(value) {
    try {
      const url = new URL(value);

      if (url.hostname.includes("youtu.be")) {
        return url.pathname.slice(1).split("/")[0];
      }

      if (url.hostname.includes("youtube.com")) {
        if (url.pathname === "/watch") {
          return url.searchParams.get("v");
        }

        const parts = url.pathname.split("/");

        if (["embed", "shorts", "live"].includes(parts[1])) {
          return parts[2];
        }
      }
    } catch (error) {
      return null;
    }

    return null;
  }

  document.getElementById("loadTrailer").addEventListener("click", () => {
    const id = getYouTubeId(youtubeInput.value.trim());

    if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) {
      alert("Please enter a valid YouTube video link.");
      return;
    }

    player.src =
      "https://www.youtube-nocookie.com/embed/" +
      id + "?autoplay=1";

    placeholder.style.display = "none";
    nowShowing.textContent = "Selected trailer";
  });

  document.getElementById("clearTrailer").addEventListener("click", () => {
    player.src = "";
    placeholder.style.display = "flex";
    nowShowing.textContent = "Waiting for your selection";
    youtubeInput.value = "";
  });

  renderMovies();

  // Let NEMO welcome visitors after her scene loads.

  setTimeout(() => {
    greet();
  }, 1800);

})();
