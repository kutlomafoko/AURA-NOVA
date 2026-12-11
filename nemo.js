import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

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

  
  // ==========================================
  // NEMO — REAL 3D CHARACTER
  // ==========================================

  const root = new THREE.Group();
  scene.add(root);

  const character = new THREE.Group();
  root.add(character);

  const loader = new GLTFLoader();
  let mixer = null;
  let waveAction = null;

  let modelLoaded = false;

  loader.load(
    "models/nemo.glb",

    (gltf) => {
      const nemoModel = gltf.scene;

      // Calculate model dimensions
      const box = new THREE.Box3().setFromObject(nemoModel);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());

      // Centre the model
      nemoModel.position.x -= center.x;
      nemoModel.position.z -= center.z;
      nemoModel.position.y -= box.min.y;

      // Automatically adjust model height
      const targetHeight = 3.3;
      const scale = targetHeight / size.y;
      nemoModel.scale.setScalar(scale);

      character.add(nemoModel);

      // Load available animations
      if (gltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(nemoModel);

        const idleClip = gltf.animations.find(clip =>
          /idle|stand|breath/i.test(clip.name)
        );

        const selectedClip = idleClip || gltf.animations[0];

        mixer.clipAction(selectedClip).play();

        waveAction = gltf.animations.find(clip =>
          /wave|greet|hello/i.test(clip.name)
        );
      }

      modelLoaded = true;

      console.log("NEMO 3D model loaded!");
      console.log("Available animations:", gltf.animations.map(a => a.name));
    },

    undefined,

    (error) => {
      console.error("Could not load NEMO model:", error);
      document.getElementById("nemoMessage").textContent =
        "NEMO's 3D model could not load. Please check the model file.";
    }
  );

  root.position.y = -1.8;
  root.scale.setScalar(0.85);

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
