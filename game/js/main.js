/** Orbit Pop boot, input, and screens. */

import { createAudio } from "./audio.js";
import { STAGES } from "./content.js";
import { render } from "./draw.js";
import { createGame } from "./game.js";
import { loadSave, noteScore, writeSave } from "./storage.js";

const params = new URLSearchParams(location.search);
const DEBUG = params.get("debug") === "1";

const canvas = document.getElementById("view");
const ctx = canvas.getContext("2d");
const frame = document.getElementById("frame");
const probe = document.getElementById("safe-probe");

const audio = createAudio();
const save = loadSave();
audio.setMuted(save.mute);

const game = createGame({
  audio,
  storage: { noteScore, noteUnlock: (n) => writeSave({ unlocked: Math.max(loadSave().unlocked, n) }) },
  debug: DEBUG,
});
game.state.reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const hud = document.getElementById("hud");
const hudScore = document.getElementById("hud-score");
const hudLives = document.getElementById("hud-lives");
const hudStage = document.getElementById("hud-stage");
const hudCombo = document.getElementById("hud-combo");
const hudWeapon = document.getElementById("hud-weapon");
const hudPips = document.getElementById("hud-pips");
const heat = document.getElementById("heat");
const heatFill = document.getElementById("heat-fill");
const bossWrap = document.getElementById("boss-wrap");
const bossName = document.getElementById("boss-name");
const bossFill = document.getElementById("boss-fill");
const toast = document.getElementById("toast");
const meter = document.getElementById("meter");
const bombCount = document.getElementById("bomb-count");
const btnPause = document.getElementById("btn-pause");
const btnBomb = document.getElementById("btn-bomb");
const btnMute = document.getElementById("btn-mute");

const screens = {
  title: document.getElementById("screen-title"),
  help: document.getElementById("screen-help"),
  stages: document.getElementById("screen-stages"),
  pause: document.getElementById("screen-pause"),
  clear: document.getElementById("screen-clear"),
  over: document.getElementById("screen-over"),
  win: document.getElementById("screen-win"),
};

let pointerId = null;
let lastHud = "";

function readSafe() {
  const cs = getComputedStyle(probe);
  return {
    top: parseFloat(cs.paddingTop) || 0,
    right: parseFloat(cs.paddingRight) || 0,
    bottom: parseFloat(cs.paddingBottom) || 0,
    left: parseFloat(cs.paddingLeft) || 0,
  };
}

function measure() {
  const vv = window.visualViewport;
  const w = Math.max(1, Math.round(vv ? vv.width : window.innerWidth));
  const h = Math.max(1, Math.round(vv ? vv.height : window.innerHeight));
  const dpr = Math.min(window.devicePixelRatio || 1, 3);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${vv ? vv.offsetLeft : 0}px`;
  canvas.style.top = `${vv ? vv.offsetTop : 0}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.resize(w, h, readSafe());
  const s = game.state;
  frame.style.left = `${(vv ? vv.offsetLeft : 0) + s.playX}px`;
  frame.style.top = `${vv ? vv.offsetTop : 0}px`;
  frame.style.width = `${s.playW}px`;
  frame.style.height = `${h}px`;
}

function fmt(n) {
  return Math.floor(n).toLocaleString("en-US");
}

function refreshChrome() {
  const saveNow = loadSave();
  document.getElementById("title-best").textContent = fmt(saveNow.highScore);
  const cont = document.getElementById("btn-continue");
  if (saveNow.unlocked > 1) {
    cont.hidden = false;
    const name = STAGES[saveNow.unlocked - 1].name;
    cont.textContent = `Continue · ${name}`;
  } else cont.hidden = true;
  btnMute.textContent = audio.muted ? "Muted" : "Sound";
  btnMute.setAttribute("aria-pressed", audio.muted ? "true" : "false");
}

function renderStages() {
  const grid = document.getElementById("stage-grid");
  const unlocked = loadSave().unlocked;
  grid.replaceChildren();
  STAGES.forEach((st, i) => {
    const n = i + 1;
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = n > unlocked ? `${n}. Locked` : `${n}. ${st.name}`;
    button.disabled = n > unlocked;
    button.addEventListener("click", () => {
      audio.unlock();
      audio.play("ui");
      launch(n);
    });
    grid.appendChild(button);
  });
}

function show(mode) {
  document.body.dataset.mode = mode;
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== mode;
  const inRun = mode === "play" || mode === "pause" || mode === "dying";
  hud.hidden = !inRun;
  btnPause.hidden = mode !== "play";
  btnBomb.hidden = mode !== "play";
  meter.hidden = mode !== "play";
  if (mode === "title" || mode === "help" || mode === "stages") refreshChrome();
  if (mode === "stages") renderStages();
  if (mode === "clear") fillClear();
  if (mode === "over") fillOver();
  if (mode === "win") fillWin();
  lastHud = "";
}

function fillClear() {
  const snap = game.snapshot();
  document.getElementById("clear-title").textContent = snap.stageName;
  document.getElementById("clear-stage").textContent = fmt(snap.stageScore);
  document.getElementById("clear-score").textContent = fmt(snap.score);
  document.getElementById("clear-crystals").textContent = String(snap.crystals);
  document.getElementById("clear-combo").textContent = String(snap.stageBestCombo);
  document.getElementById("clear-lives").textContent = String(snap.lives);
}

function fillOver() {
  const snap = game.snapshot();
  const best = loadSave();
  document.getElementById("over-score").textContent = fmt(snap.score);
  document.getElementById("over-best").textContent = fmt(best.highScore);
  document.getElementById("over-new").hidden = snap.score <= 0 || snap.score < best.highScore;
}

function fillWin() {
  const snap = game.snapshot();
  document.getElementById("win-score").textContent = fmt(snap.score);
  document.getElementById("win-crystals").textContent = String(snap.runCrystals);
  document.getElementById("win-combo").textContent = String(snap.bestCombo);
}

function syncHud() {
  const snap = game.snapshot();
  if (snap.mode !== game.state.mode) show(game.state.mode);
  const mode = game.state.mode;
  if (mode !== document.body.dataset.mode) show(mode);
  if (mode !== "play" && mode !== "pause" && mode !== "dying") return;
  const key = `${snap.score}|${snap.lives}|${snap.stage}|${snap.combo}|${snap.weapon}|${snap.level}|${Math.floor(snap.heat)}|${snap.boss}|${snap.bossHp}|${snap.bombs}|${snap.crystalMeter}|${snap.toast}|${snap.overheated}`;
  if (key === lastHud) return;
  lastHud = key;
  hudScore.textContent = fmt(snap.score);
  hudStage.textContent = `${snap.stage} ${snap.stageName}`;
  hudCombo.textContent = snap.combo >= 2 ? `${snap.mult}×  ${snap.combo} chain` : "";
  hudWeapon.textContent = `${snap.weaponName}  Lv ${snap.level}`;
  hudLives.replaceChildren();
  for (let i = 0; i < snap.lives; i++) {
    const pip = document.createElement("i");
    hudLives.appendChild(pip);
  }
  hudPips.replaceChildren();
  for (let i = 1; i <= 5; i++) {
    const pip = document.createElement("b");
    if (i <= snap.level) pip.className = "on";
    hudPips.appendChild(pip);
  }
  heatFill.style.width = `${Math.max(0, Math.min(100, snap.heat))}%`;
  heat.classList.toggle("hot", snap.heat > 70);
  heat.classList.toggle("vent", snap.overheated);
  bombCount.textContent = String(snap.bombs);
  btnBomb.classList.toggle("empty", snap.bombs <= 0);
  meter.textContent = `Stardust ${snap.crystalMeter}/${snap.crystalGoal}`;
  toast.textContent = snap.toast || "";
  if (snap.boss) {
    bossWrap.hidden = false;
    bossName.textContent = snap.boss;
    bossFill.style.width = `${(snap.bossHp / snap.bossMax) * 100}%`;
  } else bossWrap.hidden = true;
}

function launch(stageNumber) {
  if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
  audio.unlock();
  game.startRun(stageNumber);
  show("play");
}

function toPlayCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const x = event.clientX - rect.left - game.state.playX;
  const offset = Math.min(96, game.state.playH * 0.12);
  const y = event.clientY - rect.top - offset;
  return { x, y };
}

function onDown(event) {
  audio.unlock();
  if (game.state.mode !== "play") return;
  if (pointerId != null) return;
  pointerId = event.pointerId;
  if (canvas.setPointerCapture) {
    try { canvas.setPointerCapture(event.pointerId); } catch { /* ignore */ }
  }
  event.preventDefault();
  const p = toPlayCoords(event);
  game.pointer(p.x, p.y, true);
}

function onMove(event) {
  if (event.pointerId !== pointerId) return;
  event.preventDefault();
  const p = toPlayCoords(event);
  game.pointer(p.x, p.y, true);
}

function onUp(event) {
  if (event.pointerId !== pointerId) return;
  pointerId = null;
  game.pointer(0, 0, false);
}

canvas.addEventListener("pointerdown", onDown, { passive: false });
canvas.addEventListener("pointermove", onMove, { passive: false });
window.addEventListener("pointerup", onUp);
window.addEventListener("pointercancel", onUp);

document.addEventListener("touchmove", (event) => {
  if (event.target === canvas || document.body.dataset.mode === "play") event.preventDefault();
}, { passive: false });
document.addEventListener("gesturestart", (event) => event.preventDefault());
document.addEventListener("selectstart", (event) => event.preventDefault());

const MOVE = new Set(["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyA", "KeyD", "KeyW", "KeyS", "Space"]);

window.addEventListener("keydown", (event) => {
  audio.unlock();
  if (MOVE.has(event.code)) event.preventDefault();
  game.setKey(event.code, true);
  if (event.repeat) return;
  const mode = game.state.mode;
  if (event.code === "KeyP" || (event.code === "Escape" && mode === "play")) {
    game.pause();
    show("pause");
  } else if (event.code === "Escape" && mode === "pause") {
    game.resume();
    show("play");
  } else if (event.code === "Escape" && (mode === "help" || mode === "stages")) {
    game.state.mode = "title";
    show("title");
  } else if ((event.code === "KeyB" || event.code === "KeyX") && mode === "play") {
    game.useBomb();
  } else if (event.code === "Enter" && mode === "title") {
    launch(1);
  } else if (DEBUG && mode === "play" && event.code === "KeyN") {
    const next = game.state.stageIndex + 2;
    game.debugStage(next > STAGES.length ? 1 : next);
    show("play");
  } else if (DEBUG && mode === "play" && event.code === "KeyM") {
    game.debugBoss();
  } else if (DEBUG && mode === "play" && event.code === "KeyH") {
    game.debugHurtBoss(99999);
  }
});

window.addEventListener("keyup", (event) => {
  game.setKey(event.code, false);
});

btnPause.addEventListener("click", () => {
  audio.play("ui");
  game.pause();
  show("pause");
});
document.getElementById("btn-resume").addEventListener("click", () => {
  audio.unlock();
  audio.play("ui");
  game.resume();
  show("play");
});
document.getElementById("btn-retry").addEventListener("click", () => launch(game.state.stageIndex + 1));
document.getElementById("btn-quit").addEventListener("click", () => {
  audio.play("ui");
  game.toTitle();
  show("title");
});
btnBomb.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  event.stopPropagation();
  audio.unlock();
  game.useBomb();
});
document.getElementById("btn-launch").addEventListener("click", () => launch(1));
document.getElementById("btn-continue").addEventListener("click", () => launch(loadSave().unlocked));
document.getElementById("btn-help").addEventListener("click", () => {
  audio.unlock();
  audio.play("ui");
  game.state.mode = "help";
  show("help");
});
document.getElementById("btn-help-back").addEventListener("click", () => {
  audio.play("ui");
  game.state.mode = "title";
  show("title");
});
document.getElementById("btn-stages").addEventListener("click", () => {
  audio.unlock();
  audio.play("ui");
  game.state.mode = "stages";
  show("stages");
});
document.getElementById("btn-stages-back").addEventListener("click", () => {
  audio.play("ui");
  game.state.mode = "title";
  show("title");
});
document.getElementById("btn-next").addEventListener("click", () => {
  audio.unlock();
  audio.play("ui");
  game.continueRun();
  show(game.state.mode);
});
document.getElementById("btn-over-retry").addEventListener("click", () => launch(game.state.stageIndex + 1));
document.getElementById("btn-over-stages").addEventListener("click", () => {
  game.state.mode = "stages";
  show("stages");
});
document.getElementById("btn-over-title").addEventListener("click", () => {
  game.toTitle();
  show("title");
});
document.getElementById("btn-win-title").addEventListener("click", () => {
  audio.play("ui");
  game.toTitle();
  show("title");
});

btnMute.addEventListener("click", () => {
  const next = !audio.muted;
  audio.unlock();
  audio.setMuted(next);
  writeSave({ mute: next });
  refreshChrome();
  if (!next) audio.play("ui");
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.state.mode === "play") {
    game.pause();
    show("pause");
  }
});

window.addEventListener("resize", measure);
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", measure);
  window.visualViewport.addEventListener("scroll", measure);
}

audio.music("title", 0);
measure();
show("title");
refreshChrome();

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const before = game.state.mode;
  game.frame(dt);
  if (game.state.mode !== before) show(game.state.mode);
  syncHud();
  render(ctx, game.state);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

window.__ORBIT__ = {
  debug: DEBUG,
  invincible: DEBUG,
  getState: () => game.snapshot(),
  start: (n) => {
    launch(n || 1);
    return game.snapshot();
  },
  skipToStage: (n) => {
    if (!DEBUG) return game.snapshot();
    game.debugStage(n);
    show("play");
    return game.snapshot();
  },
  skipToBoss: () => {
    if (!DEBUG) return game.snapshot();
    game.debugBoss();
    show("play");
    return game.snapshot();
  },
  hurtBoss: (amount) => {
    if (!DEBUG) return game.snapshot();
    game.debugHurtBoss(amount || 30);
    return game.snapshot();
  },
  killBoss: () => {
    if (!DEBUG) return game.snapshot();
    game.debugHurtBoss(99999);
    return game.snapshot();
  },
  clearWave: () => {
    if (!DEBUG) return game.snapshot();
    game.debugClearWave();
    return game.snapshot();
  },
  forceGameOver: () => {
    if (!DEBUG) return game.snapshot();
    game.debugOver();
    show("over");
    return game.snapshot();
  },
};

document.addEventListener("pointerdown", () => audio.unlock(), { passive: true });
