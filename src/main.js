const canvas = document.querySelector("#gameCanvas");
const context = canvas.getContext("2d");

const elements = {
  screens: {
    mainMenu: document.querySelector("#mainMenu"),
    levelSelect: document.querySelector("#levelSelect"),
    cosmetics: document.querySelector("#cosmeticsScreen"),
    settings: document.querySelector("#settingsScreen"),
    pause: document.querySelector("#pauseMenu"),
    results: document.querySelector("#resultsScreen"),
  },
  hud: document.querySelector("#hud"),
  crosshair: document.querySelector("#crosshair"),
  toast: document.querySelector("#toast"),
  levelCards: document.querySelector("#levelCards"),
  skinCards: document.querySelector("#skinCards"),
  trailCards: document.querySelector("#trailCards"),
  starWallet: document.querySelector("#starWallet"),
  hudPoppers: document.querySelector("#hudPoppers"),
  hudScore: document.querySelector("#hudScore"),
  hudCombo: document.querySelector("#hudCombo"),
  hudObjectiveLabel: document.querySelector("#hudObjectiveLabel"),
  hudObjective: document.querySelector("#hudObjective"),
  objectiveMeter: document.querySelector("#objectiveMeter"),
  chargeMeter: document.querySelector("#chargeMeter"),
  resultsTitle: document.querySelector("#resultsTitle"),
  resultsSummary: document.querySelector("#resultsSummary"),
  earnedStars: document.querySelector("#earnedStars"),
  mouseSensitivity: document.querySelector("#mouseSensitivity"),
  musicVolume: document.querySelector("#musicVolume"),
  sfxVolume: document.querySelector("#sfxVolume"),
  reducedMotion: document.querySelector("#reducedMotion"),
  cameraShake: document.querySelector("#cameraShake"),
};

const tau = Math.PI * 2;
const safeStorageKey = "boomBuilderPopperPlayground";
const colors = {
  skyTop: "#7bd7ff",
  skyBottom: "#fff5bd",
  shadow: "rgba(35, 50, 78, 0.18)",
  white: "#ffffff",
  ink: "#243044",
  confetti: ["#ff5c8a", "#ffcf3f", "#49d689", "#35c9ff", "#a76cff", "#ff8d4d"],
};

const skins = [
  { id: "rainbow", name: "Rainbow", cost: 0, color: "#ff6f91", accent: "#ffd447" },
  { id: "soccer", name: "Soccer Ball", cost: 1, color: "#ffffff", accent: "#2b3448" },
  { id: "comet", name: "Comet", cost: 3, color: "#ff9b42", accent: "#7c4dff" },
  { id: "slime", name: "Slime", cost: 4, color: "#6ee56e", accent: "#21a87a" },
  { id: "cake", name: "Birthday Cake", cost: 5, color: "#ffc6dd", accent: "#54d6ff" },
];

const trails = [
  { id: "stars", name: "Stars", cost: 0 },
  { id: "bubbles", name: "Bubbles", cost: 2 },
  { id: "confetti", name: "Confetti", cost: 3 },
  { id: "doodle", name: "Lightning Doodle", cost: 4 },
];

const levelDefinitions = [
  {
    name: "Blocky Backyard",
    palette: { ground: "#81d97b", floor: "#c7f18b", wall: "#8fd0ff" },
    objectiveLabel: "Knock 70% Blocks",
    poppers: 12,
    start: { x: 0, z: -18, yaw: 0 },
    description: "Tutorial towers, foam trees, crates, and bright refill boxes.",
    targetRatio: 0.7,
    build: buildBackyard,
  },
  {
    name: "Cardboard Castle",
    palette: { ground: "#f0c06e", floor: "#ffe098", wall: "#d49054" },
    objectiveLabel: "Topple 3 Flags",
    poppers: 10,
    start: { x: 0, z: -20, yaw: 0 },
    description: "A cardboard fort with drawbridges, flags, and sugar crystals.",
    requiredFlags: 3,
    build: buildCastle,
  },
  {
    name: "Treetop Tumble",
    palette: { ground: "#5cc99b", floor: "#b7f0c0", wall: "#72d7bd" },
    objectiveLabel: "Collect 10 Fruit Stars",
    poppers: 13,
    start: { x: 0, z: -20, yaw: 0 },
    description: "Bouncy forest course with rolling logs and fruit-star chain reactions.",
    requiredFruit: 10,
    build: buildTreetop,
  },
];

const defaultSettings = {
  mouseSensitivity: 1,
  musicVolume: 0.25,
  sfxVolume: 0.7,
  reducedMotion: false,
  cameraShake: true,
};

const game = {
  mode: "menu",
  previousMode: "menu",
  width: 1,
  height: 1,
  pixelRatio: 1,
  fov: 720,
  time: 0,
  lastTime: performance.now(),
  levelIndex: 0,
  player: createPlayer(),
  keys: new Set(),
  objects: [],
  poppers: [],
  effects: [],
  floaters: [],
  refillBoxes: [],
  bouncePads: [],
  pickups: [],
  score: 0,
  combo: 1,
  comboTimer: 0,
  poppersRemaining: 0,
  charge: 0,
  charging: false,
  completed: false,
  shake: 0,
  starsEarned: 0,
  progress: loadProgress(),
  audio: {
    context: null,
    musicGain: null,
    sfxGain: null,
    musicStarted: false,
  },
};

function createPlayer() {
  return {
    x: 0,
    y: 1.35,
    z: -16,
    velocityY: 0,
    yaw: 0,
    pitch: 0,
    grounded: true,
    bob: 0,
  };
}

function loadProgress() {
  const fallback = {
    stars: 0,
    spentStars: 0,
    bestScores: [0, 0, 0],
    bestStars: [0, 0, 0],
    completed: [false, false, false],
    unlockedSkins: ["rainbow"],
    unlockedTrails: ["stars"],
    selectedSkin: "rainbow",
    selectedTrail: "stars",
    settings: { ...defaultSettings },
    metrics: {
      sessions: 0,
      retries: 0,
      skinUses: {},
      totalLevelScores: [0, 0, 0],
      levelCompletions: [0, 0, 0],
    },
  };

  try {
    const stored = JSON.parse(localStorage.getItem(safeStorageKey) || "{}");
    return {
      ...fallback,
      ...stored,
      settings: { ...defaultSettings, ...(stored.settings || {}) },
      metrics: { ...fallback.metrics, ...(stored.metrics || {}) },
    };
  } catch {
    return fallback;
  }
}

function saveProgress() {
  localStorage.setItem(safeStorageKey, JSON.stringify(game.progress));
}

function resizeCanvas() {
  game.pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  game.width = Math.floor(window.innerWidth * game.pixelRatio);
  game.height = Math.floor(window.innerHeight * game.pixelRatio);
  canvas.width = game.width;
  canvas.height = game.height;
  canvas.style.width = `${window.innerWidth}px`;
  canvas.style.height = `${window.innerHeight}px`;
  game.fov = Math.min(game.width, game.height) * 0.82;
}

function clamp(value, minimum, maximum) {
  return Math.max(minimum, Math.min(maximum, value));
}

function lerp(start, end, amount) {
  return start + (end - start) * amount;
}

function distance2D(first, second) {
  return Math.hypot(first.x - second.x, first.z - second.z);
}

function showScreen(name) {
  Object.values(elements.screens).forEach((screen) => screen.classList.remove("active"));
  if (name && elements.screens[name]) {
    elements.screens[name].classList.add("active");
  }
  const inGame = name === null;
  elements.hud.hidden = !inGame;
  elements.crosshair.hidden = !inGame;
}

function setMode(mode) {
  game.previousMode = game.mode;
  game.mode = mode;
  if (mode !== "playing" && document.pointerLockElement === canvas) {
    document.exitPointerLock?.();
  }

  if (mode === "menu") {
    showScreen("mainMenu");
  } else if (mode === "levels") {
    renderLevelCards();
    showScreen("levelSelect");
  } else if (mode === "cosmetics") {
    renderCosmetics();
    showScreen("cosmetics");
  } else if (mode === "settings") {
    syncSettingsInputs();
    showScreen("settings");
  } else if (mode === "paused") {
    showScreen("pause");
  } else if (mode === "results") {
    showScreen("results");
  } else if (mode === "playing") {
    showScreen(null);
    requestPointerLockIfAvailable();
    ensureAudio();
  }
}

function requestPointerLockIfAvailable() {
  if (document.pointerLockElement !== canvas && canvas.requestPointerLock) {
    canvas.requestPointerLock();
  }
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.hidden = false;
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => {
    elements.toast.hidden = true;
  }, 1800);
}

function renderLevelCards() {
  elements.levelCards.innerHTML = levelDefinitions
    .map((level, levelIndex) => {
      const bestScore = game.progress.bestScores[levelIndex] || 0;
      const stars = "★".repeat(game.progress.bestStars[levelIndex] || 0) || "No stars yet";
      return `
        <article class="game-card">
          <span class="mini">${stars}</span>
          <h3>${level.name}</h3>
          <p>${level.description}</p>
          <p class="mini">Best Score: ${bestScore.toLocaleString()}</p>
          <button data-action="start-level" data-level="${levelIndex}" class="primary">Start</button>
        </article>
      `;
    })
    .join("");
}

function renderCosmetics() {
  elements.starWallet.textContent = `Stars available: ${game.progress.stars}`;
  elements.skinCards.innerHTML = skins
    .map((skin) => renderCosmeticCard("skin", skin, game.progress.unlockedSkins, game.progress.selectedSkin))
    .join("");
  elements.trailCards.innerHTML = trails
    .map((trail) => renderCosmeticCard("trail", trail, game.progress.unlockedTrails, game.progress.selectedTrail))
    .join("");
}

function renderCosmeticCard(type, item, unlockedList, selectedId) {
  const unlocked = unlockedList.includes(item.id);
  const selected = selectedId === item.id;
  const label = selected ? "Equipped" : unlocked ? "Equip" : `Unlock ${item.cost}★`;
  const action = unlocked ? `equip-${type}` : `unlock-${type}`;
  return `
    <article class="game-card">
      <h3>${item.name}</h3>
      <p>${unlocked ? "Ready for playful popping." : "A cosmetic-only reward."}</p>
      <button class="${selected ? "locked" : ""}" data-action="${action}" data-id="${item.id}">
        ${label}
      </button>
    </article>
  `;
}

function syncSettingsInputs() {
  const settings = game.progress.settings;
  elements.mouseSensitivity.value = settings.mouseSensitivity;
  elements.musicVolume.value = settings.musicVolume;
  elements.sfxVolume.value = settings.sfxVolume;
  elements.reducedMotion.checked = settings.reducedMotion;
  elements.cameraShake.checked = settings.cameraShake;
}

function saveSettingsFromInputs() {
  game.progress.settings.mouseSensitivity = Number(elements.mouseSensitivity.value);
  game.progress.settings.musicVolume = Number(elements.musicVolume.value);
  game.progress.settings.sfxVolume = Number(elements.sfxVolume.value);
  game.progress.settings.reducedMotion = elements.reducedMotion.checked;
  game.progress.settings.cameraShake = elements.cameraShake.checked;
  if (game.audio.musicGain) {
    game.audio.musicGain.gain.value = game.progress.settings.musicVolume;
  }
  if (game.audio.sfxGain) {
    game.audio.sfxGain.gain.value = game.progress.settings.sfxVolume;
  }
  saveProgress();
}

function startLevel(levelIndex) {
  const level = levelDefinitions[levelIndex];
  game.levelIndex = levelIndex;
  game.player = createPlayer();
  game.player.x = level.start.x;
  game.player.z = level.start.z;
  game.player.yaw = level.start.yaw;
  game.objects = [];
  game.poppers = [];
  game.effects = [];
  game.floaters = [];
  game.refillBoxes = [];
  game.bouncePads = [];
  game.pickups = [];
  game.score = 0;
  game.combo = 1;
  game.comboTimer = 0;
  game.poppersRemaining = level.poppers;
  game.charge = 0;
  game.charging = false;
  game.completed = false;
  game.shake = 0;
  game.starsEarned = 0;
  level.build();
  game.progress.metrics.sessions += 1;
  game.progress.metrics.skinUses[game.progress.selectedSkin] =
    (game.progress.metrics.skinUses[game.progress.selectedSkin] || 0) + 1;
  saveProgress();
  setMode("playing");
}

function addBlock(config) {
  const block = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    type: "block",
    label: "Toy Block",
    x: 0,
    y: 0.5,
    z: 0,
    width: 1,
    height: 1,
    depth: 1,
    velocityX: 0,
    velocityY: 0,
    velocityZ: 0,
    rotation: 0,
    angularVelocity: 0,
    wobble: 0,
    mass: 1,
    friction: 0.985,
    color: "#ff7a59",
    accent: "#ffffff",
    points: 20,
    required: false,
    objectiveTag: "",
    collectible: false,
    collected: false,
    broken: false,
    knocked: false,
    active: false,
    static: false,
    radius: 0.8,
    ...config,
  };
  game.objects.push(block);
  return block;
}

function addRefillBox(x, z) {
  const box = addBlock({
    type: "refill",
    label: "Popper Box",
    x,
    y: 0.45,
    z,
    width: 1.3,
    height: 0.9,
    depth: 1.3,
    static: true,
    color: "#35c9ff",
    accent: "#ffffff",
    points: 0,
  });
  game.refillBoxes.push(box);
}

function addBouncePad(x, z, size = 2.2) {
  const pad = addBlock({
    type: "pad",
    label: "Bounce Pad",
    x,
    y: 0.08,
    z,
    width: size,
    height: 0.16,
    depth: size,
    static: true,
    color: "#b96cff",
    accent: "#ffdd57",
    points: 0,
  });
  game.bouncePads.push(pad);
}

function addTree(x, z, fruitCount = 3) {
  const trunkSegments = 3;
  for (let segment = 0; segment < trunkSegments; segment += 1) {
    addBlock({
      type: "tree",
      label: "Foam Tree",
      x,
      y: 0.45 + segment * 0.72,
      z,
      width: 0.75,
      height: 0.72,
      depth: 0.75,
      color: "#9b683f",
      accent: "#d9a05f",
      points: 30,
      required: true,
      mass: 1.1,
    });
  }
  const canopyOffsets = [
    { x: 0, y: 2.55, z: 0 },
    { x: -0.55, y: 2.25, z: 0.25 },
    { x: 0.55, y: 2.25, z: -0.25 },
  ];
  canopyOffsets.forEach((offset) => {
    addBlock({
      type: "canopy",
      label: "Leafy Foam Puff",
      x: x + offset.x,
      y: offset.y,
      z: z + offset.z,
      width: 1.35,
      height: 1,
      depth: 1.35,
      color: "#49d689",
      accent: "#b8ff7b",
      points: 35,
      required: true,
      mass: 0.8,
    });
  });
  for (let fruit = 0; fruit < fruitCount; fruit += 1) {
    const angle = (fruit / fruitCount) * tau;
    addBlock({
      type: "fruit",
      label: "Fruit Star",
      x: x + Math.cos(angle) * 0.9,
      y: 2.35 + (fruit % 2) * 0.35,
      z: z + Math.sin(angle) * 0.9,
      width: 0.5,
      height: 0.5,
      depth: 0.5,
      radius: 0.45,
      color: "#ffd447",
      accent: "#ff7a59",
      points: 120,
      objectiveTag: "fruit",
      collectible: true,
      mass: 0.35,
    });
  }
}

function buildStack(originX, originZ, columns, rows, colorSet, tag = "") {
  for (let column = 0; column < columns; column += 1) {
    for (let row = 0; row < rows; row += 1) {
      addBlock({
        x: originX + (column - (columns - 1) / 2) * 1.08,
        y: 0.52 + row * 1.04,
        z: originZ,
        width: 1,
        height: 1,
        depth: 1,
        color: colorSet[(column + row) % colorSet.length],
        accent: "#ffffff",
        points: 24 + row * 6,
        required: true,
        objectiveTag: tag,
        mass: 1,
      });
    }
  }
}

function buildBackyard() {
  buildStack(-6, 1, 4, 4, ["#ff7a59", "#ffd447", "#35c9ff", "#a76cff"]);
  buildStack(4, 3, 5, 3, ["#49d689", "#ff9b42", "#54d6ff", "#ff6f91"]);
  buildStack(0, 9, 6, 4, ["#fb6f92", "#feca57", "#48dbfb", "#1dd1a1"]);
  for (let stack = 0; stack < 4; stack += 1) {
    buildStack(-9 + stack * 6, 14, 2, 3, ["#bd7b4f", "#d59c6a"]);
  }
  addTree(-11, 7, 2);
  addTree(9, 9, 2);
  addTree(11, -2, 2);
  addRefillBox(-12, -8);
  addRefillBox(12, 5);
  addBouncePad(0, -2);
}

function buildCastle() {
  const cardboard = ["#d89558", "#f0b66d", "#bf7246"];
  buildStack(-7, 4, 3, 5, cardboard, "castle");
  buildStack(7, 4, 3, 5, cardboard, "castle");
  buildStack(0, 6, 6, 3, cardboard, "castle");
  buildStack(-4, 12, 3, 4, cardboard, "castle");
  buildStack(4, 12, 3, 4, cardboard, "castle");
  [-7, 0, 7].forEach((positionX) => {
    const pole = addBlock({
      type: "flag",
      label: "Flag Tower",
      x: positionX,
      y: 5.8,
      z: 3.8,
      width: 0.5,
      height: 1.6,
      depth: 0.5,
      color: "#ff5c8a",
      accent: "#ffffff",
      points: 260,
      required: true,
      objectiveTag: "flag",
      mass: 0.6,
    });
    pole.radius = 0.65;
  });
  for (let crystal = 0; crystal < 12; crystal += 1) {
    addBlock({
      type: "crystal",
      label: "Sugar Crystal",
      x: -10 + (crystal % 6) * 4,
      y: 0.7,
      z: 10 + Math.floor(crystal / 6) * 4,
      width: 0.8,
      height: 1.4,
      depth: 0.8,
      color: "#b7f7ff",
      accent: "#ffffff",
      points: 75,
      mass: 0.45,
    });
  }
  addBlock({
    type: "pinata",
    label: "Star Piñata",
    x: 0,
    y: 2.4,
    z: 0,
    width: 1.7,
    height: 1.7,
    depth: 1.7,
    color: "#ff6f91",
    accent: "#ffd447",
    points: 300,
    mass: 0.7,
  });
  addRefillBox(-12, -7);
  addRefillBox(12, -7);
  addBouncePad(0, -3, 2.8);
}

function buildTreetop() {
  const treePositions = [
    [-9, 2],
    [-4, 5],
    [1, 7],
    [6, 4],
    [10, 9],
    [-10, 12],
    [-2, 14],
    [5, 15],
  ];
  treePositions.forEach(([positionX, positionZ], treeIndex) => addTree(positionX, positionZ, treeIndex % 2 ? 4 : 3));
  for (let log = 0; log < 8; log += 1) {
    addBlock({
      type: "log",
      label: "Rolling Log",
      x: -8 + log * 2.4,
      y: 0.45,
      z: -1 + (log % 2) * 3,
      width: 2,
      height: 0.65,
      depth: 0.65,
      color: "#a76a42",
      accent: "#ffd18a",
      points: 50,
      required: true,
      mass: 1.2,
    });
  }
  addBouncePad(-6, -4, 2.4);
  addBouncePad(0, 2, 2.4);
  addBouncePad(7, -2, 2.4);
  addRefillBox(-13, -8);
  addRefillBox(13, 8);
}

function ensureAudio() {
  if (game.audio.context) {
    game.audio.context.resume();
    return;
  }
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }
  const audioContext = new AudioContextClass();
  const musicGain = audioContext.createGain();
  const sfxGain = audioContext.createGain();
  musicGain.gain.value = game.progress.settings.musicVolume;
  sfxGain.gain.value = game.progress.settings.sfxVolume;
  musicGain.connect(audioContext.destination);
  sfxGain.connect(audioContext.destination);
  game.audio.context = audioContext;
  game.audio.musicGain = musicGain;
  game.audio.sfxGain = sfxGain;
  startMusicLoop();
}

function startMusicLoop() {
  if (game.audio.musicStarted || !game.audio.context) {
    return;
  }
  game.audio.musicStarted = true;
  const notes = [261.63, 329.63, 392, 523.25, 392, 329.63];
  let step = 0;
  window.setInterval(() => {
    if (game.mode !== "playing" || !game.audio.context) {
      return;
    }
    playTone(notes[step % notes.length], 0.08, "triangle", game.audio.musicGain, 0.035);
    step += 1;
  }, 420);
}

function playTone(frequency, duration, type = "sine", output = game.audio.sfxGain, volume = 0.18) {
  if (!game.audio.context || !output) {
    return;
  }
  const oscillator = game.audio.context.createOscillator();
  const gain = game.audio.context.createGain();
  oscillator.type = type;
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(volume, game.audio.context.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, game.audio.context.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(output);
  oscillator.start();
  oscillator.stop(game.audio.context.currentTime + duration);
}

function playSfx(kind) {
  if (kind === "throw") {
    playTone(420, 0.08, "sine");
    playTone(650, 0.05, "triangle");
  } else if (kind === "bounce") {
    playTone(220 + Math.random() * 160, 0.08, "square", game.audio.sfxGain, 0.08);
  } else if (kind === "burst") {
    playTone(220, 0.08, "triangle", game.audio.sfxGain, 0.2);
    window.setTimeout(() => playTone(660, 0.09, "sine", game.audio.sfxGain, 0.18), 50);
  } else if (kind === "score") {
    playTone(520 + game.combo * 24, 0.08, "triangle", game.audio.sfxGain, 0.08);
  } else if (kind === "win") {
    [440, 554, 659, 880].forEach((note, noteIndex) => {
      window.setTimeout(() => playTone(note, 0.12, "triangle", game.audio.sfxGain, 0.12), noteIndex * 85);
    });
  }
}

function throwPopper() {
  if (!game.charging || game.poppersRemaining <= 0 || game.mode !== "playing") {
    game.charging = false;
    game.charge = 0;
    return;
  }
  const strength = lerp(13, 23, clamp(game.charge, 0, 1));
  const direction = getLookDirection();
  const skin = skins.find((item) => item.id === game.progress.selectedSkin) || skins[0];
  const popper = {
    x: game.player.x + direction.x * 0.8,
    y: game.player.y + 0.05 + direction.y * 0.2,
    z: game.player.z + direction.z * 0.8,
    velocityX: direction.x * strength,
    velocityY: direction.y * strength + 3.2,
    velocityZ: direction.z * strength,
    radius: 0.28,
    timer: lerp(1.5, 2.35, Math.random()),
    bounces: 0,
    distance: 0,
    color: skin.color,
    accent: skin.accent,
    trail: [],
  };
  game.poppers.push(popper);
  game.poppersRemaining -= 1;
  game.charging = false;
  game.charge = 0;
  playSfx("throw");
}

function getLookDirection() {
  const cosPitch = Math.cos(game.player.pitch);
  return {
    x: Math.sin(game.player.yaw) * cosPitch,
    y: Math.sin(game.player.pitch),
    z: Math.cos(game.player.yaw) * cosPitch,
  };
}

function update(deltaTime) {
  if (game.mode !== "playing") {
    return;
  }
  game.time += deltaTime;
  updatePlayer(deltaTime);
  updateCharge(deltaTime);
  updatePoppers(deltaTime);
  updateObjects(deltaTime);
  updateEffects(deltaTime);
  updateCombo(deltaTime);
  updateRefillPickups();
  checkLevelCompletion();
  updateHud();
}

function updatePlayer(deltaTime) {
  const player = game.player;
  const forwardPressed = game.keys.has("KeyW") || game.keys.has("ArrowUp");
  const backwardPressed = game.keys.has("KeyS") || game.keys.has("ArrowDown");
  const leftPressed = game.keys.has("KeyA") || game.keys.has("ArrowLeft");
  const rightPressed = game.keys.has("KeyD") || game.keys.has("ArrowRight");
  const sprinting = game.keys.has("ShiftLeft") || game.keys.has("ShiftRight");
  const speed = sprinting ? 9.2 : 6.1;
  let moveX = 0;
  let moveZ = 0;

  if (forwardPressed) {
    moveX += Math.sin(player.yaw);
    moveZ += Math.cos(player.yaw);
  }
  if (backwardPressed) {
    moveX -= Math.sin(player.yaw);
    moveZ -= Math.cos(player.yaw);
  }
  if (leftPressed) {
    moveX -= Math.cos(player.yaw);
    moveZ += Math.sin(player.yaw);
  }
  if (rightPressed) {
    moveX += Math.cos(player.yaw);
    moveZ -= Math.sin(player.yaw);
  }

  const moveLength = Math.hypot(moveX, moveZ);
  if (moveLength > 0) {
    moveX /= moveLength;
    moveZ /= moveLength;
    player.bob += deltaTime * speed;
  }

  player.x += moveX * speed * deltaTime;
  player.z += moveZ * speed * deltaTime;
  player.x = clamp(player.x, -17.5, 17.5);
  player.z = clamp(player.z, -22.5, 22.5);

  player.velocityY -= 18 * deltaTime;
  player.y += player.velocityY * deltaTime;
  if (player.y <= 1.35) {
    player.y = 1.35;
    player.velocityY = 0;
    player.grounded = true;
  }
  if (player.y < -4) {
    const level = levelDefinitions[game.levelIndex];
    player.x = level.start.x;
    player.z = level.start.z;
    player.y = 1.35;
    player.velocityY = 0;
  }
}

function updateCharge(deltaTime) {
  if (!game.charging) {
    game.charge = Math.max(0, game.charge - deltaTime * 2);
    return;
  }
  game.charge = clamp(game.charge + deltaTime * 0.72, 0, 1);
}

function updatePoppers(deltaTime) {
  for (let popperIndex = game.poppers.length - 1; popperIndex >= 0; popperIndex -= 1) {
    const popper = game.poppers[popperIndex];
    const previousX = popper.x;
    const previousZ = popper.z;
    popper.velocityY -= 13.5 * deltaTime;
    popper.x += popper.velocityX * deltaTime;
    popper.y += popper.velocityY * deltaTime;
    popper.z += popper.velocityZ * deltaTime;
    popper.distance += Math.hypot(popper.x - previousX, popper.z - previousZ);
    popper.trail.push({ x: popper.x, y: popper.y, z: popper.z, age: 0 });
    popper.trail.forEach((trailPoint) => {
      trailPoint.age += deltaTime;
    });
    popper.trail = popper.trail.filter((trailPoint) => trailPoint.age < 0.45);

    if (popper.y - popper.radius < 0) {
      popper.y = popper.radius;
      popper.velocityY = Math.abs(popper.velocityY) * 0.56;
      popper.velocityX *= 0.82;
      popper.velocityZ *= 0.82;
      popper.bounces += 1;
      playSfx("bounce");
    }

    for (const pad of game.bouncePads) {
      if (Math.abs(popper.x - pad.x) < pad.width * 0.7 && Math.abs(popper.z - pad.z) < pad.depth * 0.7 && popper.y < 0.7) {
        popper.velocityY = 10.5;
        popper.velocityX *= 1.12;
        popper.velocityZ *= 1.12;
        addShockwave(pad.x, 0.1, pad.z, "#ffd447", 1.5);
        playSfx("bounce");
      }
    }
    updatePopperObjectBounce(popper);

    if (Math.abs(popper.x) > 20) {
      popper.x = clamp(popper.x, -20, 20);
      popper.velocityX *= -0.45;
      popper.bounces += 1;
    }
    if (Math.abs(popper.z) > 25) {
      popper.z = clamp(popper.z, -25, 25);
      popper.velocityZ *= -0.45;
      popper.bounces += 1;
    }

    popper.timer -= deltaTime;
    if (popper.timer <= 0) {
      burstPopper(popper);
      game.poppers.splice(popperIndex, 1);
    }
  }
}

function updatePopperObjectBounce(popper) {
  for (const object of game.objects) {
    if (object.collected || object.type === "pad") {
      continue;
    }
    const closestX = clamp(popper.x, object.x - object.width / 2, object.x + object.width / 2);
    const closestY = clamp(popper.y, object.y - object.height / 2, object.y + object.height / 2);
    const closestZ = clamp(popper.z, object.z - object.depth / 2, object.z + object.depth / 2);
    const deltaX = popper.x - closestX;
    const deltaY = popper.y - closestY;
    const deltaZ = popper.z - closestZ;
    const distance = Math.hypot(deltaX, deltaY, deltaZ);
    if (distance > popper.radius || distance === 0) {
      continue;
    }
    const normalX = deltaX / distance;
    const normalY = deltaY / distance;
    const normalZ = deltaZ / distance;
    const velocityDot = popper.velocityX * normalX + popper.velocityY * normalY + popper.velocityZ * normalZ;
    popper.velocityX = (popper.velocityX - 1.8 * velocityDot * normalX) * 0.72;
    popper.velocityY = (popper.velocityY - 1.8 * velocityDot * normalY) * 0.72;
    popper.velocityZ = (popper.velocityZ - 1.8 * velocityDot * normalZ) * 0.72;
    popper.x += normalX * (popper.radius - distance + 0.02);
    popper.y += normalY * (popper.radius - distance + 0.02);
    popper.z += normalZ * (popper.radius - distance + 0.02);
    popper.bounces += 1;
    if (!object.static) {
      object.active = true;
      object.velocityX += normalX * 1.4 / object.mass;
      object.velocityY += Math.abs(normalY) * 1.2 / object.mass;
      object.velocityZ += normalZ * 1.4 / object.mass;
      object.wobble = 0.7;
    }
    playSfx("bounce");
    break;
  }
}

function burstPopper(popper) {
  const radius = 5.5;
  let hitCount = 0;
  for (const object of game.objects) {
    if (object.static || object.collected) {
      continue;
    }
    const horizontalDistance = distance2D(popper, object);
    const verticalDistance = Math.abs(popper.y - object.y);
    const distance = Math.hypot(horizontalDistance, verticalDistance);
    if (distance > radius + object.radius) {
      continue;
    }
    const force = clamp(1 - distance / (radius + object.radius), 0, 1);
    const directionX = (object.x - popper.x) / Math.max(horizontalDistance, 0.2);
    const directionZ = (object.z - popper.z) / Math.max(horizontalDistance, 0.2);
    object.active = true;
    object.velocityX += directionX * force * 12 / object.mass;
    object.velocityY += (3 + force * 8) / object.mass;
    object.velocityZ += directionZ * force * 12 / object.mass;
    object.angularVelocity += (Math.random() - 0.5) * force * 8;
    object.wobble = 1;
    hitCount += 1;

    if (object.type === "crystal" && force > 0.38) {
      breakObject(object, popper);
    }
    if (object.collectible && force > 0.16) {
      collectFruit(object);
    }
    if (object.type === "pinata" && force > 0.22) {
      breakObject(object, popper, true);
    }
  }

  const trickBonus = popper.bounces > 0 || popper.distance > 22;
  if (trickBonus) {
    addScore(popper.x, popper.y + 1, popper.z, popper.bounces > 0 ? 140 : 110, "Trick Shot!");
  }
  addShockwave(popper.x, popper.y, popper.z, popper.color, 3.8);
  addConfetti(popper.x, popper.y, popper.z, 28 + hitCount * 2);
  if (game.progress.settings.cameraShake && !game.progress.settings.reducedMotion) {
    game.shake = Math.max(game.shake, 0.45);
  }
  playSfx("burst");
}

function breakObject(object, source, extraStars = false) {
  if (object.broken) {
    return;
  }
  object.broken = true;
  object.active = true;
  addScore(object.x, object.y, object.z, object.points * 2, `${object.label} Pop!`);
  addConfetti(object.x, object.y, object.z, extraStars ? 34 : 18);
  if (extraStars) {
    for (let star = 0; star < 4; star += 1) {
      const angle = (star / 4) * tau;
      addBlock({
        type: "fruit",
        label: "Bonus Star",
        x: object.x + Math.cos(angle) * 0.4,
        y: object.y + 0.2,
        z: object.z + Math.sin(angle) * 0.4,
        width: 0.45,
        height: 0.45,
        depth: 0.45,
        radius: 0.38,
        color: "#ffd447",
        accent: "#ffffff",
        points: 160,
        objectiveTag: "fruit",
        collectible: true,
        mass: 0.28,
        active: true,
        velocityX: Math.cos(angle) * 2,
        velocityY: 4,
        velocityZ: Math.sin(angle) * 2,
      });
    }
  }
  object.velocityX += (object.x - source.x) * 0.6;
  object.velocityZ += (object.z - source.z) * 0.6;
}

function collectFruit(object) {
  if (object.collected) {
    return;
  }
  object.collected = true;
  object.broken = true;
  addScore(object.x, object.y, object.z, object.points, "Fruit Star!");
  addConfetti(object.x, object.y, object.z, 14);
  playSfx("score");
}

function updateObjects(deltaTime) {
  for (const object of game.objects) {
    if (object.static || object.collected) {
      continue;
    }
    if (object.active) {
      object.velocityY -= 15 * deltaTime;
      object.x += object.velocityX * deltaTime;
      object.y += object.velocityY * deltaTime;
      object.z += object.velocityZ * deltaTime;
      object.rotation += object.angularVelocity * deltaTime;
      object.velocityX *= object.friction;
      object.velocityZ *= object.friction;
      object.angularVelocity *= 0.985;
    }

    object.wobble = Math.max(0, object.wobble - deltaTime * 1.6);
    if (object.y < object.height / 2) {
      object.y = object.height / 2;
      object.velocityY = Math.abs(object.velocityY) * 0.22;
      object.velocityX *= 0.82;
      object.velocityZ *= 0.82;
      object.angularVelocity *= 0.75;
    }
    if (Math.abs(object.x) > 20 || Math.abs(object.z) > 25) {
      object.x = clamp(object.x, -19.5, 19.5);
      object.z = clamp(object.z, -24.5, 24.5);
      object.velocityX *= -0.25;
      object.velocityZ *= -0.25;
    }

    const movement = Math.hypot(object.velocityX, object.velocityZ) + Math.abs(object.angularVelocity);
    const toppled = object.active && (Math.abs(object.rotation) > 0.45 || Math.abs(object.x) > 18 || movement > 2.4);
    if (!object.knocked && toppled) {
      object.knocked = true;
      addScore(object.x, object.y, object.z, object.points, object.objectiveTag === "flag" ? "Flag Tower!" : "Boing!");
    }
  }
}

function updateEffects(deltaTime) {
  for (const effect of game.effects) {
    effect.age += deltaTime;
    effect.x += (effect.velocityX || 0) * deltaTime;
    effect.y += (effect.velocityY || 0) * deltaTime;
    effect.z += (effect.velocityZ || 0) * deltaTime;
    effect.velocityY = (effect.velocityY || 0) - 7 * deltaTime;
  }
  game.effects = game.effects.filter((effect) => effect.age < effect.life);

  for (const floater of game.floaters) {
    floater.age += deltaTime;
    floater.y += deltaTime * 1.2;
  }
  game.floaters = game.floaters.filter((floater) => floater.age < 1.4);
  game.shake = Math.max(0, game.shake - deltaTime * 1.9);
}

function updateCombo(deltaTime) {
  if (game.comboTimer > 0) {
    game.comboTimer -= deltaTime;
    if (game.comboTimer <= 0) {
      game.combo = 1;
    }
  }
}

function updateRefillPickups() {
  for (const box of game.refillBoxes) {
    if (box.used) {
      continue;
    }
    if (distance2D(game.player, box) < 1.55) {
      box.used = true;
      box.color = "#d9e3ef";
      game.poppersRemaining += 5;
      showToast("+5 boom poppers!");
      addConfetti(box.x, box.y + 0.7, box.z, 18);
      playSfx("score");
    }
  }
}

function addScore(x, y, z, amount, label) {
  const comboActive = game.comboTimer > 0;
  game.combo = comboActive ? clamp(game.combo + 0.25, 1, 5) : 1;
  game.comboTimer = 3;
  const finalAmount = Math.round(amount * game.combo);
  game.score += finalAmount;
  game.floaters.push({ x, y, z, amount: finalAmount, label, age: 0 });
  playSfx("score");
}

function addConfetti(x, y, z, count) {
  const actualCount = game.progress.settings.reducedMotion ? Math.ceil(count * 0.35) : count;
  for (let confettiIndex = 0; confettiIndex < actualCount; confettiIndex += 1) {
    const angle = Math.random() * tau;
    const speed = 1.5 + Math.random() * 4;
    game.effects.push({
      type: "confetti",
      x,
      y,
      z,
      velocityX: Math.cos(angle) * speed,
      velocityY: 2 + Math.random() * 5,
      velocityZ: Math.sin(angle) * speed,
      color: colors.confetti[confettiIndex % colors.confetti.length],
      age: 0,
      life: 0.8 + Math.random() * 0.8,
      size: 0.05 + Math.random() * 0.09,
    });
  }
}

function addShockwave(x, y, z, color, radius) {
  if (game.progress.settings.reducedMotion) {
    return;
  }
  game.effects.push({ type: "shockwave", x, y, z, color, radius, age: 0, life: 0.45 });
}

function calculateProgress() {
  const level = levelDefinitions[game.levelIndex];
  if (game.levelIndex === 0) {
    const targets = game.objects.filter((object) => object.required);
    const knocked = targets.filter((object) => object.knocked || object.broken || object.collected).length;
    const actualRatio = targets.length ? knocked / targets.length : 0;
    const completionRatio = actualRatio / level.targetRatio;
    return {
      value: completionRatio,
      text: `${Math.floor(actualRatio * 100)}%`,
    };
  }
  if (game.levelIndex === 1) {
    const flags = game.objects.filter((object) => object.objectiveTag === "flag");
    const toppled = flags.filter((object) => object.knocked || object.broken).length;
    return { value: toppled / level.requiredFlags, text: `${toppled}/${level.requiredFlags}` };
  }
  const fruits = game.objects.filter((object) => object.objectiveTag === "fruit" && object.collected).length;
  return { value: fruits / level.requiredFruit, text: `${fruits}/${level.requiredFruit}` };
}

function checkLevelCompletion() {
  const progress = calculateProgress();
  if (!game.completed && progress.value >= 1) {
    completeLevel();
  }
}

function completeLevel() {
  game.completed = true;
  const popperBonus = game.poppersRemaining * 90;
  const finalScore = game.score + popperBonus;
  game.score = finalScore;
  const stars = finalScore > 5200 ? 3 : finalScore > 3000 ? 2 : 1;
  const previousStars = game.progress.bestStars[game.levelIndex] || 0;
  const newStars = Math.max(0, stars - previousStars);
  game.starsEarned = stars;
  game.progress.stars += newStars;
  game.progress.bestStars[game.levelIndex] = Math.max(previousStars, stars);
  game.progress.bestScores[game.levelIndex] = Math.max(game.progress.bestScores[game.levelIndex] || 0, finalScore);
  game.progress.completed[game.levelIndex] = true;
  game.progress.metrics.totalLevelScores[game.levelIndex] += finalScore;
  game.progress.metrics.levelCompletions[game.levelIndex] += 1;
  saveProgress();
  elements.resultsTitle.textContent = "Nice Popping!";
  elements.resultsSummary.textContent = `Score ${finalScore.toLocaleString()} · Popper bonus ${popperBonus.toLocaleString()} · New stars +${newStars}`;
  elements.earnedStars.textContent = "★".repeat(stars) + "☆".repeat(3 - stars);
  playSfx("win");
  window.setTimeout(() => setMode("results"), 900);
}

function updateHud() {
  const progress = calculateProgress();
  const level = levelDefinitions[game.levelIndex];
  elements.hudPoppers.textContent = game.poppersRemaining;
  elements.hudScore.textContent = game.score.toLocaleString();
  elements.hudCombo.textContent = `x${game.combo.toFixed(game.combo % 1 ? 2 : 0)}`;
  elements.hudObjectiveLabel.textContent = level.objectiveLabel;
  elements.hudObjective.textContent = progress.text;
  elements.objectiveMeter.style.width = `${clamp(progress.value, 0, 1) * 100}%`;
  elements.chargeMeter.style.width = `${game.charge * 100}%`;
}

function worldToCamera(point) {
  const player = game.player;
  const shakeAmount = game.progress.settings.cameraShake && !game.progress.settings.reducedMotion ? game.shake : 0;
  const shakeX = (Math.random() - 0.5) * shakeAmount * 0.14;
  const shakeY = (Math.random() - 0.5) * shakeAmount * 0.08;
  const relativeX = point.x - player.x + shakeX;
  const relativeY = point.y - (player.y + Math.sin(player.bob) * 0.025) + shakeY;
  const relativeZ = point.z - player.z;
  const cosYaw = Math.cos(player.yaw);
  const sinYaw = Math.sin(player.yaw);
  const horizontalX = cosYaw * relativeX - sinYaw * relativeZ;
  const horizontalZ = sinYaw * relativeX + cosYaw * relativeZ;
  const cosPitch = Math.cos(player.pitch);
  const sinPitch = Math.sin(player.pitch);
  const cameraY = cosPitch * relativeY - sinPitch * horizontalZ;
  const depth = sinPitch * relativeY + cosPitch * horizontalZ;
  return { x: horizontalX, y: cameraY, depth };
}

function project(point) {
  const cameraPoint = worldToCamera(point);
  if (cameraPoint.depth <= 0.08) {
    return null;
  }
  return {
    x: game.width / 2 + (cameraPoint.x / cameraPoint.depth) * game.fov,
    y: game.height / 2 - (cameraPoint.y / cameraPoint.depth) * game.fov,
    depth: cameraPoint.depth,
    scale: game.fov / cameraPoint.depth,
  };
}

function render() {
  drawSkyAndGround();
  const faces = [];
  const sprites = [];
  drawWorldBounds(faces);
  for (const object of game.objects) {
    if (object.collected) {
      continue;
    }
    addObjectDrawables(object, faces, sprites);
  }
  for (const popper of game.poppers) {
    addPopperSprites(popper, sprites);
  }
  addEffectSprites(sprites);
  faces.sort((first, second) => second.depth - first.depth);
  sprites.sort((first, second) => second.depth - first.depth);
  for (const face of faces) {
    drawFace(face);
  }
  for (const sprite of sprites) {
    drawSprite(sprite);
  }
  drawArcPreview();
  drawFloaters();
}

function drawSkyAndGround() {
  const sky = context.createLinearGradient(0, 0, 0, game.height);
  sky.addColorStop(0, colors.skyTop);
  sky.addColorStop(0.58, colors.skyBottom);
  sky.addColorStop(1, "#d8f4a1");
  context.fillStyle = sky;
  context.fillRect(0, 0, game.width, game.height);

  const level = levelDefinitions[game.levelIndex];
  const groundCorners = [
    { x: -22, y: 0, z: -27 },
    { x: 22, y: 0, z: -27 },
    { x: 22, y: 0, z: 27 },
    { x: -22, y: 0, z: 27 },
  ]
    .map(project)
    .filter(Boolean);
  if (groundCorners.length === 4) {
    context.beginPath();
    context.moveTo(groundCorners[0].x, groundCorners[0].y);
    groundCorners.slice(1).forEach((corner) => context.lineTo(corner.x, corner.y));
    context.closePath();
    context.fillStyle = level.palette.floor;
    context.fill();
  }
}

function drawWorldBounds(faces) {
  const level = levelDefinitions[game.levelIndex];
  const wallConfigs = [
    { x: 0, y: 1, z: 25.5, width: 44, height: 2, depth: 0.5 },
    { x: 0, y: 1, z: -25.5, width: 44, height: 2, depth: 0.5 },
    { x: -20.5, y: 1, z: 0, width: 0.5, height: 2, depth: 52 },
    { x: 20.5, y: 1, z: 0, width: 0.5, height: 2, depth: 52 },
  ];
  wallConfigs.forEach((wall) => addCuboidFaces({ ...wall, rotation: 0, color: level.palette.wall, accent: "#ffffff" }, faces, 0.4));
}

function addObjectDrawables(object, faces, sprites) {
  if (["fruit", "pinata"].includes(object.type)) {
    const projected = project(object);
    if (projected) {
      sprites.push({
        type: object.type === "fruit" ? "star" : "circle",
        x: projected.x,
        y: projected.y,
        radius: clamp(object.radius * projected.scale, 4, 80),
        color: object.color,
        accent: object.accent,
        depth: projected.depth,
      });
    }
    return;
  }
  addCuboidFaces(object, faces, object.broken ? 0.45 : 1);
}

function addCuboidFaces(object, faces, alpha = 1) {
  const halfWidth = object.width / 2;
  const halfHeight = object.height / 2;
  const halfDepth = object.depth / 2;
  const corners = [
    [-halfWidth, -halfHeight, -halfDepth],
    [halfWidth, -halfHeight, -halfDepth],
    [halfWidth, halfHeight, -halfDepth],
    [-halfWidth, halfHeight, -halfDepth],
    [-halfWidth, -halfHeight, halfDepth],
    [halfWidth, -halfHeight, halfDepth],
    [halfWidth, halfHeight, halfDepth],
    [-halfWidth, halfHeight, halfDepth],
  ].map(([cornerX, cornerY, cornerZ]) => {
    const wobbleRotation = object.rotation + Math.sin(game.time * 14 + object.x) * object.wobble * 0.08;
    const cosRotation = Math.cos(wobbleRotation);
    const sinRotation = Math.sin(wobbleRotation);
    const rotatedX = cosRotation * cornerX - sinRotation * cornerZ;
    const rotatedZ = sinRotation * cornerX + cosRotation * cornerZ;
    return { x: object.x + rotatedX, y: object.y + cornerY, z: object.z + rotatedZ };
  });
  const projected = corners.map(project);
  if (projected.some((corner) => !corner)) {
    return;
  }
  const faceIndices = [
    [0, 1, 2, 3, shadeColor(object.color, -18)],
    [4, 7, 6, 5, shadeColor(object.color, 12)],
    [0, 4, 5, 1, shadeColor(object.color, -8)],
    [3, 2, 6, 7, shadeColor(object.color, 18)],
    [1, 5, 6, 2, shadeColor(object.color, 4)],
    [0, 3, 7, 4, shadeColor(object.color, -28)],
  ];
  for (const face of faceIndices) {
    const points = face.slice(0, 4).map((cornerIndex) => projected[cornerIndex]);
    const depth = points.reduce((sum, point) => sum + point.depth, 0) / points.length;
    faces.push({ points, depth, color: face[4], accent: object.accent, alpha, type: object.type });
  }
}

function addPopperSprites(popper, sprites) {
  for (const trailPoint of popper.trail) {
    const projectedTrail = project(trailPoint);
    if (!projectedTrail) {
      continue;
    }
    sprites.push({
      type: game.progress.selectedTrail,
      x: projectedTrail.x,
      y: projectedTrail.y,
      radius: clamp((0.12 + trailPoint.age * 0.05) * projectedTrail.scale, 2, 28),
      color: popper.accent,
      accent: popper.color,
      depth: projectedTrail.depth + 0.01,
      alpha: 1 - trailPoint.age / 0.45,
    });
  }
  const projected = project(popper);
  if (projected) {
    sprites.push({
      type: "popper",
      x: projected.x,
      y: projected.y,
      radius: clamp(popper.radius * projected.scale, 5, 64),
      color: popper.color,
      accent: popper.accent,
      depth: projected.depth,
    });
  }
}

function addEffectSprites(sprites) {
  for (const effect of game.effects) {
    const projected = project(effect);
    if (!projected) {
      continue;
    }
    if (effect.type === "shockwave") {
      sprites.push({
        type: "ring",
        x: projected.x,
        y: projected.y,
        radius: effect.radius * (effect.age / effect.life) * projected.scale,
        color: effect.color,
        alpha: 1 - effect.age / effect.life,
        depth: projected.depth,
      });
    } else {
      sprites.push({
        type: "confetti",
        x: projected.x,
        y: projected.y,
        radius: clamp(effect.size * projected.scale, 2, 14),
        color: effect.color,
        alpha: 1 - effect.age / effect.life,
        depth: projected.depth,
      });
    }
  }
}

function drawFace(face) {
  context.save();
  context.globalAlpha = face.alpha;
  context.beginPath();
  context.moveTo(face.points[0].x, face.points[0].y);
  face.points.slice(1).forEach((point) => context.lineTo(point.x, point.y));
  context.closePath();
  context.fillStyle = face.color;
  context.fill();
  context.lineWidth = Math.max(1, game.pixelRatio * 1.4);
  context.strokeStyle = "rgba(255,255,255,0.35)";
  context.stroke();
  if (face.type === "refill") {
    const centerX = face.points.reduce((sum, point) => sum + point.x, 0) / face.points.length;
    const centerY = face.points.reduce((sum, point) => sum + point.y, 0) / face.points.length;
    context.fillStyle = "rgba(255,255,255,0.75)";
    context.beginPath();
    context.arc(centerX, centerY, 4 * game.pixelRatio, 0, tau);
    context.fill();
  }
  context.restore();
}

function drawSprite(sprite) {
  context.save();
  context.globalAlpha = sprite.alpha ?? 1;
  context.translate(sprite.x, sprite.y);
  if (sprite.type === "star" || sprite.type === "stars") {
    drawStarPath(sprite.radius, 5);
    context.fillStyle = sprite.color;
    context.fill();
    context.strokeStyle = sprite.accent;
    context.lineWidth = Math.max(1, sprite.radius * 0.12);
    context.stroke();
  } else if (sprite.type === "ring") {
    context.strokeStyle = sprite.color;
    context.lineWidth = Math.max(2, sprite.radius * 0.035);
    context.beginPath();
    context.arc(0, 0, sprite.radius, 0, tau);
    context.stroke();
  } else if (sprite.type === "confetti" || sprite.type === "doodle") {
    context.rotate(game.time * 6 + sprite.x);
    context.fillStyle = sprite.color;
    context.fillRect(-sprite.radius, -sprite.radius * 0.45, sprite.radius * 2, sprite.radius * 0.9);
  } else if (sprite.type === "bubbles") {
    context.strokeStyle = sprite.color;
    context.lineWidth = Math.max(1, sprite.radius * 0.18);
    context.beginPath();
    context.arc(0, 0, sprite.radius, 0, tau);
    context.stroke();
  } else {
    const gradient = context.createRadialGradient(-sprite.radius * 0.35, -sprite.radius * 0.4, 1, 0, 0, sprite.radius);
    gradient.addColorStop(0, colors.white);
    gradient.addColorStop(0.38, sprite.color);
    gradient.addColorStop(1, shadeColor(sprite.color, -20));
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(0, 0, sprite.radius, 0, tau);
    context.fill();
    context.strokeStyle = sprite.accent;
    context.lineWidth = Math.max(2, sprite.radius * 0.16);
    context.beginPath();
    context.arc(0, 0, sprite.radius * 0.62, 0.2, Math.PI * 1.2);
    context.stroke();
  }
  context.restore();
}

function drawStarPath(radius, points) {
  context.beginPath();
  for (let pointIndex = 0; pointIndex < points * 2; pointIndex += 1) {
    const angle = -Math.PI / 2 + (pointIndex / (points * 2)) * tau;
    const currentRadius = pointIndex % 2 === 0 ? radius : radius * 0.45;
    const pointX = Math.cos(angle) * currentRadius;
    const pointY = Math.sin(angle) * currentRadius;
    if (pointIndex === 0) {
      context.moveTo(pointX, pointY);
    } else {
      context.lineTo(pointX, pointY);
    }
  }
  context.closePath();
}

function drawArcPreview() {
  if (!game.charging || game.poppersRemaining <= 0) {
    return;
  }
  const direction = getLookDirection();
  const strength = lerp(13, 23, game.charge);
  let previewX = game.player.x + direction.x * 0.8;
  let previewY = game.player.y + direction.y * 0.2;
  let previewZ = game.player.z + direction.z * 0.8;
  let velocityX = direction.x * strength;
  let velocityY = direction.y * strength + 3.2;
  let velocityZ = direction.z * strength;
  context.save();
  context.fillStyle = "rgba(255,255,255,0.88)";
  for (let step = 0; step < 26; step += 1) {
    previewX += velocityX * 0.07;
    previewY += velocityY * 0.07;
    previewZ += velocityZ * 0.07;
    velocityY -= 13.5 * 0.07;
    if (previewY < 0.2) {
      break;
    }
    const projected = project({ x: previewX, y: previewY, z: previewZ });
    if (projected) {
      context.beginPath();
      context.arc(projected.x, projected.y, Math.max(2, 5 * game.pixelRatio * (1 - step / 32)), 0, tau);
      context.fill();
    }
  }
  context.restore();
}

function drawFloaters() {
  context.save();
  context.textAlign = "center";
  context.font = `${Math.round(18 * game.pixelRatio)}px ui-rounded, system-ui, sans-serif`;
  context.lineWidth = 4 * game.pixelRatio;
  for (const floater of game.floaters) {
    const projected = project(floater);
    if (!projected) {
      continue;
    }
    const alpha = 1 - floater.age / 1.4;
    const text = `+${floater.amount} ${floater.label}`;
    context.globalAlpha = alpha;
    context.strokeStyle = "rgba(36,48,68,0.45)";
    context.fillStyle = "#ffffff";
    context.strokeText(text, projected.x, projected.y);
    context.fillText(text, projected.x, projected.y);
  }
  context.restore();
}

function shadeColor(hex, percent) {
  const normalized = hex.replace("#", "");
  const number = parseInt(normalized, 16);
  const amount = Math.round(2.55 * percent);
  const red = clamp((number >> 16) + amount, 0, 255);
  const green = clamp(((number >> 8) & 0xff) + amount, 0, 255);
  const blue = clamp((number & 0xff) + amount, 0, 255);
  return `rgb(${red}, ${green}, ${blue})`;
}

function handleAction(action, target) {
  if (action === "open-menu") {
    setMode("menu");
  } else if (action === "open-levels") {
    setMode("levels");
  } else if (action === "open-cosmetics") {
    setMode("cosmetics");
  } else if (action === "open-settings") {
    setMode("settings");
  } else if (action === "back-from-settings") {
    setMode(game.previousMode === "paused" ? "paused" : "menu");
  } else if (action === "start-level") {
    startLevel(Number(target.dataset.level));
  } else if (action === "resume-game") {
    setMode("playing");
  } else if (action === "restart-level") {
    game.progress.metrics.retries += 1;
    saveProgress();
    startLevel(game.levelIndex);
  } else if (action === "quit-level") {
    setMode("levels");
  } else if (action === "next-level") {
    startLevel((game.levelIndex + 1) % levelDefinitions.length);
  } else if (action === "unlock-skin") {
    unlockCosmetic("skin", target.dataset.id);
  } else if (action === "equip-skin") {
    equipCosmetic("skin", target.dataset.id);
  } else if (action === "unlock-trail") {
    unlockCosmetic("trail", target.dataset.id);
  } else if (action === "equip-trail") {
    equipCosmetic("trail", target.dataset.id);
  }
}

function unlockCosmetic(type, id) {
  const catalog = type === "skin" ? skins : trails;
  const item = catalog.find((candidate) => candidate.id === id);
  const listName = type === "skin" ? "unlockedSkins" : "unlockedTrails";
  if (!item || game.progress[listName].includes(id)) {
    return;
  }
  if (game.progress.stars < item.cost) {
    showToast("Earn more stars first!");
    return;
  }
  game.progress.stars -= item.cost;
  game.progress.spentStars += item.cost;
  game.progress[listName].push(id);
  equipCosmetic(type, id);
  showToast(`${item.name} unlocked!`);
}

function equipCosmetic(type, id) {
  if (type === "skin" && game.progress.unlockedSkins.includes(id)) {
    game.progress.selectedSkin = id;
  }
  if (type === "trail" && game.progress.unlockedTrails.includes(id)) {
    game.progress.selectedTrail = id;
  }
  saveProgress();
  renderCosmetics();
}

function gameLoop(now) {
  const deltaTime = Math.min(0.033, (now - game.lastTime) / 1000 || 0);
  game.lastTime = now;
  update(deltaTime);
  render();
  requestAnimationFrame(gameLoop);
}

window.addEventListener("resize", resizeCanvas);
window.addEventListener("keydown", (event) => {
  if (event.code === "Escape" && game.mode === "playing") {
    setMode("paused");
    document.exitPointerLock?.();
    return;
  }
  if (event.code === "Space" && game.mode === "playing" && game.player.grounded) {
    game.player.velocityY = 7.4;
    game.player.grounded = false;
    event.preventDefault();
  }
  game.keys.add(event.code);
});

window.addEventListener("keyup", (event) => {
  game.keys.delete(event.code);
});

window.addEventListener("mousemove", (event) => {
  if (game.mode !== "playing") {
    return;
  }
  const sensitivity = game.progress.settings.mouseSensitivity * 0.0021;
  game.player.yaw += event.movementX * sensitivity;
  game.player.pitch = clamp(game.player.pitch - event.movementY * sensitivity, -1.1, 0.95);
});

canvas.addEventListener("mousedown", (event) => {
  if (game.mode !== "playing" || event.button !== 0) {
    return;
  }
  requestPointerLockIfAvailable();
  game.charging = true;
  game.charge = 0.08;
});

window.addEventListener("mouseup", (event) => {
  if (event.button === 0) {
    throwPopper();
  }
});

document.addEventListener("click", (event) => {
  const actionTarget = event.target.closest("[data-action]");
  if (!actionTarget) {
    return;
  }
  ensureAudio();
  handleAction(actionTarget.dataset.action, actionTarget);
});

document.querySelectorAll("input").forEach((input) => {
  input.addEventListener("input", saveSettingsFromInputs);
});

resizeCanvas();
syncSettingsInputs();
setMode("menu");
requestAnimationFrame(gameLoop);
