/** Orbit Pop simulation: waves, weapons, bosses, pickups. */

import {
  CRYSTALS_PER_BOMB,
  GIFTS,
  KINDS,
  MAX_BOMBS,
  MAX_LIVES,
  MAX_WEAPON,
  STAGES,
  WEAPONS,
  multiplierFor,
} from "./content.js";

const GIFT_CYCLE = ["bloom", "needle", "pulse"];

let seq = 1;
const nextId = () => seq++;

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function easeOut(u) {
  return 1 - (1 - u) * (1 - u);
}

function circles(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const r = a.r + b.r;
  return dx * dx + dy * dy <= r * r;
}

export function createGame({ audio, storage, debug }) {
  const state = {
    mode: "title",
    t: 0,
    viewW: 390,
    viewH: 844,
    playW: 390,
    playH: 844,
    playX: 0,
    safe: { top: 0, right: 0, bottom: 0, left: 0 },
    stageIndex: 0,
    waveIndex: 0,
    wave: null,
    waveDelay: 0,
    boss: null,
    celebrating: false,
    clearTimer: 0,
    dyingT: 0,
    score: 0,
    stageScore: 0,
    lives: 3,
    bombs: 2,
    shield: 0,
    weapon: "pulse",
    levels: { pulse: 1, bloom: 0, needle: 0 },
    heat: 0,
    overheat: 0,
    fireCd: 0,
    crystalMeter: 0,
    runCrystals: 0,
    stageCrystals: 0,
    combo: 0,
    comboT: 0,
    bestCombo: 0,
    stageBestCombo: 0,
    invuln: 0,
    bombCd: 0,
    banner: "",
    bannerT: 0,
    toast: "",
    toastT: 0,
    shake: 0,
    flash: 0,
    giftedThisStage: false,
    player: { x: 195, y: 640, r: 9 },
    aim: { active: false, x: 195, y: 560 },
    keys: { left: false, right: false, up: false, down: false, fire: false },
    enemies: [],
    bullets: [],
    gifts: [],
    crystals: [],
    asteroids: [],
    particles: [],
    floaters: [],
    stars: [],
    shards: [],
    rockT: 1,
    reduceMotion: false,
  };

  function stage() {
    return STAGES[state.stageIndex];
  }

  function toast(text) {
    state.toast = text;
    state.toastT = 1.7;
  }

  function resetLists() {
    state.enemies = [];
    state.bullets = [];
    state.gifts = [];
    state.crystals = [];
    state.asteroids = [];
    state.particles = [];
    state.floaters = [];
    state.wave = null;
    state.boss = null;
  }

  function resize(viewW, viewH, safe) {
    state.viewW = viewW;
    state.viewH = viewH;
    state.playH = viewH;
    state.safe = safe;
    const playW = Math.min(viewW, 500);
    state.playW = playW;
    state.playX = Math.round((viewW - playW) / 2);
    if (!state.stars.length) rebuildStars();
    else if (Math.abs((state.stars.w || 0) - viewW) > 40 || Math.abs((state.stars.h || 0) - viewH) > 40) rebuildStars();
    state.nebulaKey = "";
  }

  function rebuildStars() {
    const stars = [];
    const layers = [
      [48, 0.25, 1.1],
      [28, 0.55, 1.6],
      [16, 1, 2.3],
    ];
    for (const [count, z, r] of layers) {
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * state.viewW,
          y: Math.random() * state.viewH,
          z,
          r: r * (0.6 + Math.random() * 0.8),
          tw: Math.random() * Math.PI * 2,
          a: 0.35 + Math.random() * 0.65,
        });
      }
    }
    stars.w = state.viewW;
    stars.h = state.viewH;
    state.stars = stars;
    state.shards = Array.from({ length: 7 }, () => ({
      x: Math.random() * state.playW,
      y: Math.random() * state.playH,
      s: 10 + Math.random() * 18,
      v: 18 + Math.random() * 30,
      rot: Math.random() * 6,
    }));
  }

  function driftStars(dt) {
    const speed = state.mode === "play" ? 46 : 18;
    for (const s of state.stars) {
      s.y += s.z * speed * dt;
      if (s.y > state.viewH + 4) {
        s.y = -4;
        s.x = Math.random() * state.viewW;
      }
    }
    if (stage() && stage().decor === "shards") {
      for (const sh of state.shards) {
        sh.y += sh.v * dt;
        sh.rot += dt * 0.4;
        if (sh.y > state.playH + 20) {
          sh.y = -20;
          sh.x = Math.random() * state.playW;
        }
      }
    }
  }

  function burst(x, y, color, n, speed) {
    for (let i = 0; i < n; i++) {
      if (state.particles.length > 180) state.particles.shift();
      const a = Math.random() * Math.PI * 2;
      const sp = speed * (0.4 + Math.random());
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.35 + Math.random() * 0.4,
        max: 0.7,
        r: 1.5 + Math.random() * 2.4,
        color,
        g: 20,
      });
    }
  }

  function floater(x, y, text) {
    if (state.floaters.length > 24) state.floaters.shift();
    state.floaters.push({ x, y, text, life: 0.75 });
  }

  function addScore(base, useCombo) {
    const mult = useCombo ? multiplierFor(state.combo) : 1;
    const pts = Math.round(base * mult);
    state.score += pts;
    state.stageScore += pts;
    if (useCombo) {
      state.combo += 1;
      state.comboT = 2.35;
      if (state.combo > state.bestCombo) state.bestCombo = state.combo;
      if (state.combo > state.stageBestCombo) state.stageBestCombo = state.combo;
    }
    return pts;
  }

  function makeEnemy(kindName, slot) {
    const kind = KINDS[kindName] || KINDS.drifter;
    const st = state.stageIndex + 1;
    const hpBonus = st >= 6 ? 2 : st >= 4 ? 1 : 0;
    const hp = kind.hp + (kindName === "mote" ? 0 : hpBonus);
    return {
      id: nextId(),
      kind: kindName,
      slot,
      x: state.playW / 2,
      y: -40,
      r: kind.r,
      hp,
      maxHp: hp,
      score: kind.score,
      fire: kind.fire,
      fireEvery: Math.max(0.7, kind.every * (1 - (st - 1) * 0.07)),
      cool: Math.random() * kind.every,
      charging: false,
      color: kind.color,
      deep: kind.deep,
      tentacles: kind.tentacles,
      split: Boolean(kind.split),
      alive: true,
      free: false,
      diveMode: "drift",
      vx: 0,
      vy: 0,
      seed: Math.random() * 10,
      hitFlash: 0,
      boss: false,
    };
  }

  function makeBoss(spec) {
    return {
      id: nextId(),
      boss: true,
      kind: spec.kind,
      name: spec.name,
      hp: spec.hp,
      maxHp: spec.hp,
      r: spec.r,
      color: spec.color,
      deep: spec.deep,
      tentacles: 8,
      x: state.playW / 2,
      y: -70,
      alive: true,
      score: 5000,
      t: 0,
      attackT: 0,
      phase: 1,
      enter: 1.05,
      seed: Math.random() * 8,
      mode: "idle",
      modeT: 0,
      spin: 0,
      orbs: [
        { a: 0 },
        { a: Math.PI },
      ],
      beam: null,
      dashDir: 1,
      hitFlash: 0,
      charging: false,
      summonT: 2,
    };
  }

  function slotPos(wave, e) {
    const spec = wave.spec;
    const t = wave.t;
    const w = state.playW;
    const h = state.playH;
    const top = state.safe.top + 96;
    const pattern = spec.pattern;
    let x = w / 2;
    let y = top;
    let exit = false;

    if (pattern === "grid") {
      const cols = spec.cols;
      const col = e.slot % cols;
      const row = Math.floor(e.slot / cols);
      const spacingX = Math.min(54, (w - 64) / cols);
      const gridW = (cols - 1) * spacingX;
      const sway = Math.sin(t * 1.15) * (spec.amp || 26);
      x = (w - gridW) / 2 + col * spacingX + sway;
      const targetY = top + row * 42 + Math.sin(t * 1.8 + row) * 7;
      const enter = easeOut(clamp(t / 1.05, 0, 1));
      y = -36 + (targetY + 36) * enter;
      if (t > spec.hold) {
        y -= (t - spec.hold) * 78;
        if (y < -48) exit = true;
      }
    } else if (pattern === "swoop") {
      const local = t - e.slot * 0.38;
      if (local < 0) return { x: -60, y: -60, exit: false };
      y = -24 + local * (spec.speed || 140);
      x = w * 0.5 + Math.sin(local * 1.7 + e.slot * 0.7) * (w * 0.34);
      if (y > h + 36) exit = true;
    } else if (pattern === "pincer") {
      const fromLeft = e.slot % 2 === 0;
      const row = Math.floor(e.slot / 2);
      const enter = easeOut(clamp(t / 1.35, 0, 1));
      const targetX = w * (0.18 + (e.slot % 5) * 0.16);
      const startX = fromLeft ? -36 : w + 36;
      x = startX + (targetX - startX) * enter + Math.sin(t * 1.4 + e.slot) * 12;
      y = top + (row % 4) * 46 + Math.sin(t * 1.2 + row) * 8;
      if (t > spec.hold) {
        y += (t - spec.hold) * 92;
        if (y > h + 40) exit = true;
      }
    } else if (pattern === "spiral") {
      const local = t * 0.95 - e.slot * 0.33;
      if (local < 0) return { x: w / 2, y: -40, exit: false };
      const ang = local * 2.5 + e.slot;
      const rad = Math.min(w * 0.36, 16 + local * 22);
      x = w / 2 + Math.cos(ang) * rad;
      y = top - 20 + local * 78;
      if (y > h * 0.78) exit = true;
    } else if (pattern === "vdive") {
      const mid = (wave.count - 1) / 2;
      const d = e.slot - mid;
      x = w / 2 + d * Math.min(38, (w - 40) / wave.count) + Math.sin(t + e.slot) * 6;
      const baseY = top + Math.abs(d) * 18;
      const dive = Math.sin(clamp(t / spec.hold, 0, 1) * Math.PI);
      y = baseY + dive * h * 0.34;
      if (t > spec.hold) {
        y = baseY - (t - spec.hold) * 90;
        if (y < -40) exit = true;
      }
    } else if (pattern === "orbit") {
      const ang = t * (0.85 + state.stageIndex * 0.04) + (e.slot / wave.count) * Math.PI * 2;
      const rad = Math.min(w, h) * 0.24;
      const cx = w / 2 + Math.sin(t * 0.45) * 24;
      const cy = top + 78 + Math.sin(t * 0.6) * 18;
      x = cx + Math.cos(ang) * rad;
      y = cy + Math.sin(ang) * rad * 0.62;
      if (t > spec.hold) {
        y -= (t - spec.hold) * 70;
        if (y < -40) exit = true;
      }
    } else if (pattern === "cascade") {
      const col = e.slot % 6;
      const local = t - e.slot * 0.26;
      if (local < 0) return { x: -40, y: -40, exit: false };
      const span = (w - 70) / 5;
      x = 28 + col * span + Math.sin(local * 2.2 + e.slot) * 14;
      y = -20 + local * (spec.speed || 125);
      if (y > h + 30) exit = true;
    }

    return { x, y, exit };
  }

  function beginStage() {
    const st = stage();
    resetLists();
    state.waveIndex = 0;
    state.waveDelay = 1.15;
    state.celebrating = false;
    state.clearTimer = 0;
    state.stageScore = 0;
    state.stageCrystals = 0;
    state.stageBestCombo = 0;
    state.giftedThisStage = false;
    state.heat = 0;
    state.overheat = 0;
    state.banner = st.name;
    state.bannerT = 1.9;
    state.rockT = 0.4;
    state.invuln = Math.max(state.invuln, 1.5);
    state.player.x = state.playW / 2;
    state.player.y = state.playH * 0.78;
    state.nebulaKey = "";
    audio.music("play", st.musicShift || 0);
  }

  function startRun(stageNumber) {
    const n = clamp(stageNumber | 0, 1, STAGES.length);
    state.stageIndex = n - 1;
    state.score = 0;
    state.lives = 3;
    state.bombs = 2;
    state.shield = 0;
    state.weapon = "pulse";
    state.levels = { pulse: 1, bloom: 0, needle: 0 };
    state.crystalMeter = 0;
    state.runCrystals = 0;
    state.combo = 0;
    state.comboT = 0;
    state.bestCombo = 0;
    state.dyingT = 0;
    state.mode = "play";
    beginStage();
  }

  function continueRun() {
    if (state.stageIndex >= STAGES.length - 1) {
      finishVictory();
      return;
    }
    state.stageIndex += 1;
    state.mode = "play";
    beginStage();
  }

  function buildWave(spec) {
    const count = spec.count || spec.rows * spec.cols;
    const wave = { t: 0, spec, count, releaseT: 0.7 };
    for (let i = 0; i < count; i++) {
      const kind = spec.kinds[i % spec.kinds.length];
      const enemy = makeEnemy(kind, i);
      state.enemies.push(enemy);
    }
    return wave;
  }

  function beginWave() {
    const st = stage();
    if (state.waveIndex >= st.waves.length) {
      startBoss();
      return;
    }
    state.wave = buildWave(st.waves[state.waveIndex]);
    state.banner = `Wave ${state.waveIndex + 1} / ${st.waves.length}`;
    state.bannerT = 1.25;
  }

  function startBoss() {
    const spec = stage().boss;
    state.wave = null;
    state.enemies = [];
    state.boss = makeBoss(spec);
    state.enemies.push(state.boss);
    state.banner = "";
    state.bannerT = 0;
    audio.music("boss", stage().musicShift || 0);
    audio.play("bossin");
    buzz([18, 40, 18]);
  }

  function advanceWave() {
    state.wave = null;
    state.waveIndex += 1;
    state.waveDelay = 0.85;
  }

  function goo(x, y, vx, vy, r = 6.5) {
    if (state.bullets.length > 200) state.bullets.shift();
    state.bullets.push({
      x,
      y,
      vx,
      vy,
      r,
      friendly: false,
      kind: "goo",
      life: 6,
      dmg: 1,
    });
  }

  function shardShot(x, y, vx, vy) {
    state.bullets.push({
      x,
      y,
      vx,
      vy,
      r: 5,
      friendly: false,
      kind: "shard",
      life: 5,
      dmg: 1,
    });
  }

  function radial(x, y, n, speed, rot, maker = goo) {
    for (let i = 0; i < n; i++) {
      const a = rot + (i / n) * Math.PI * 2;
      maker(x, y, Math.cos(a) * speed, Math.sin(a) * speed);
    }
  }

  function aimed(x, y, speed, spread) {
    const dx = state.player.x - x;
    const dy = state.player.y - y;
    const ang = Math.atan2(dy, dx) + (Math.random() - 0.5) * spread;
    goo(x, y, Math.cos(ang) * speed, Math.sin(ang) * speed);
  }

  function downFan(x, y, n, speed, spread) {
    const mid = Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = mid - spread / 2 + (spread * i) / Math.max(1, n - 1);
      goo(x, y, Math.cos(a) * speed, Math.sin(a) * speed);
    }
  }

  const stageSpeed = () => 150 + state.stageIndex * 12;

  function maybeShoot(e, dt) {
    if (e.boss || e.y < 8 || e.y > state.playH - 10) return;
    if (e.free && e.diveMode === "in") {
      e.burstCd = (e.burstCd || 0.2) - dt;
      if (e.burstCd <= 0) {
        e.burstCd = 0.42;
        goo(e.x, e.y + e.r * 0.4, (Math.random() - 0.5) * 40, stageSpeed());
      }
      return;
    }
    e.cool -= dt;
    if (e.cool > 0) return;
    if (e.fire === "aim" && !e.charging) {
      e.charging = true;
      e.cool = 0.3;
      return;
    }
    e.charging = false;
    e.cool = e.fireEvery * (0.85 + Math.random() * 0.35);
    if (e.fire === "aim") aimed(e.x, e.y + 6, stageSpeed() + 20, 0.2);
    else goo(e.x, e.y + e.r * 0.5, Math.sin(e.seed + state.t) * 28, stageSpeed());
  }

  function moveFree(e, dt) {
    if (e.diveMode === "in") {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vx += (state.player.x - e.x) * dt * 0.35;
      e.diveLife -= dt;
      if (e.diveLife <= 0 || e.y > state.player.y - 10) e.diveMode = "out";
    } else if (e.diveMode === "out") {
      e.y -= 155 * dt;
      e.x += Math.sin(state.t * 3 + e.seed) * 60 * dt;
      if (e.y < -36) e.alive = false;
    } else {
      e.x += e.vx * dt;
      e.y += e.vy * dt;
      e.vy += 28 * dt;
      if (e.y > state.playH + 46 || e.x < -50 || e.x > state.playW + 50) e.alive = false;
    }
  }

  function releaseOne() {
    const e = state.enemies.find((en) => en.alive && !en.free && !en.boss);
    if (!e) return;
    e.free = true;
    e.diveMode = "in";
    e.diveLife = 2.05;
    const dx = state.player.x - e.x;
    const dy = Math.min(state.player.y - 16, state.playH * 0.68) - e.y;
    const len = Math.hypot(dx, dy) || 1;
    e.vx = (dx / len) * 210;
    e.vy = (dy / len) * 210;
    e.burstCd = 0.15;
  }

  function updateActors(dt) {
    if (state.wave) state.wave.t += dt;
    let releaseDt = 0;
    if (state.wave && state.wave.spec.dive) {
      state.wave.releaseT -= dt;
      if (state.wave.t > 2.3 && state.wave.releaseT <= 0) {
        state.wave.releaseT = state.wave.spec.releaseEvery || 0.78;
        releaseDt = 1;
      }
    }
    if (releaseDt) releaseOne();

    for (const e of state.enemies) {
      if (!e.alive) continue;
      if (e.boss) updateBoss(e, dt);
      else if (e.free) moveFree(e, dt);
      else if (state.wave) {
        const pos = slotPos(state.wave, e);
        e.x = pos.x;
        e.y = pos.y;
        if (pos.exit) e.alive = false;
      }
      if (e.alive && !e.boss && !state.celebrating) maybeShoot(e, dt);
      if (e.hitFlash > 0) e.hitFlash -= dt;
      if (e.ramCd > 0) e.ramCd -= dt;
    }

    if (!state.boss && state.wave && state.wave.t > 0.45) {
      const any = state.enemies.some((e) => e.alive && !e.boss);
      if (!any) advanceWave();
    }
  }

function homeY() {
  return state.safe.top + 198;
}

  function swayBoss(b, speed, amp, yBob, dt) {
    if (b.enter > 0) {
      b.enter -= dt;
      const u = 1 - clamp(b.enter / 1.05, 0, 1);
      b.y = -70 + (homeY() + 70) * easeOut(u);
      b.x = state.playW / 2;
      return true;
    }
    b.x = state.playW / 2 + Math.sin(b.t * speed) * amp;
    b.y = homeY() + Math.sin(b.t * 1.3) * yBob;
    return false;
  }

  function updateBoss(b, dt) {
    b.t += dt;
    b.spin += dt * (1.1 + b.phase * 0.35);
    const ratio = b.hp / b.maxHp;
    const phase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    if (phase !== b.phase && b.enter <= 0) {
      b.phase = phase;
      b.attackT = 0;
      b.mode = "idle";
      b.modeT = 0;
      toast(`${b.name} shifts`);
      audio.play("phase");
      buzz([16, 30, 16]);
    }
    if (b.kind === "rim-warden") aiWarden(b, dt);
    else if (b.kind === "veil-matron") aiMatron(b, dt);
    else if (b.kind === "shear-grazer") aiGrazer(b, dt);
    else if (b.kind === "trench-maw") aiMaw(b, dt);
    else if (b.kind === "prism-regent") aiPrism(b, dt);
    else aiHeart(b, dt);
    if (b.beam) updateBeam(b, dt);
  }

  function aiWarden(b, dt) {
    if (b.mode === "dive") {
      b.modeT += dt;
      const u = b.modeT / 1.35;
      if (u < 0.55) b.y = homeY() + (state.playH * 0.42) * (u / 0.55);
      else b.y = homeY() + state.playH * 0.42 * (1 - (u - 0.55) / 0.45);
      b.x += (b.diveX - b.x) * Math.min(1, dt * 3);
      if (u >= 1) {
        b.mode = "idle";
        radial(b.x, b.y, 12, 150, b.t);
      }
      return;
    }
    if (swayBoss(b, 0.85, state.playW * 0.24, 12, dt)) return;
    b.attackT += dt;
    const period = b.phase === 1 ? 1.15 : b.phase === 2 ? 1.35 : 2.3;
    b.charging = b.attackT > period - 0.28;
    if (b.attackT < period) return;
    b.attackT = 0;
    b.charging = false;
    if (b.phase === 1) downFan(b.x, b.y + 20, 3, 170, 0.7);
    else if (b.phase === 2) radial(b.x, b.y, 8, 125, b.t);
    else {
      b.mode = "dive";
      b.modeT = 0;
      b.diveX = clamp(state.player.x, 40, state.playW - 40);
    }
  }

  function aiMatron(b, dt) {
    if (swayBoss(b, 0.55, state.playW * 0.16, 10, dt)) return;
    const rad = 36 + b.phase * 16;
    for (const orb of b.orbs) {
      orb.a += dt * (0.9 + b.phase * 0.45);
      orb.x = b.x + Math.cos(orb.a) * rad;
      orb.y = b.y + Math.sin(orb.a) * rad * 0.72;
    }
    b.attackT += dt;
    const period = b.phase === 1 ? 1.25 : 1.05;
    b.charging = b.attackT > period - 0.25;
    if (b.attackT >= period) {
      b.attackT = 0;
      const orb = b.orbs[Math.floor(b.t) % b.orbs.length];
      aimed(orb.x, orb.y, 175 + b.phase * 10, 0.12);
      b.ringN = (b.ringN || 0) + 1;
      if (b.phase >= 2 && b.ringN % 3 === 0) {
        radial(b.x, b.y, b.phase === 3 ? 12 : 9, 110, b.spin);
      }
    }
    if (b.phase === 3) {
      b.summonT -= dt;
      if (b.summonT <= 0) {
        b.summonT = 4.2;
        summon("mote", b.orbs[0].x, b.orbs[0].y);
        summon("mote", b.orbs[1].x, b.orbs[1].y);
      }
    }
  }

  function aiGrazer(b, dt) {
    if (b.mode === "dash") {
      b.modeT += dt;
      if (b.modeT < 0.42) {
        b.charging = true;
        return;
      }
      b.charging = false;
      b.x += b.dashDir * 340 * dt;
      if (b.x < 36 || b.x > state.playW - 36 || b.modeT > 1.5) {
        b.mode = "idle";
        b.dashDir *= -1;
        downFan(b.x, b.y + 16, 5, 180, 1);
      }
      return;
    }
    if (swayBoss(b, 0.4, state.playW * 0.12, 8, dt)) return;
    b.attackT += dt;
    const period = b.phase === 1 ? 1.55 : 1.7;
    b.charging = b.attackT > period - 0.3;
    if (b.attackT < period) return;
    b.attackT = 0;
    if (b.phase === 1) {
      lobRock(b.x, b.y + 20);
      downFan(b.x, b.y + 18, 3, 160, 0.55);
    } else {
      b.mode = "dash";
      b.modeT = 0;
      b.dashDir = state.player.x < b.x ? -1 : 1;
      if (b.phase === 3) lobRock(b.x, b.y);
    }
  }

  function aiMaw(b, dt) {
    if (b.mode === "lane") {
      b.modeT += dt;
      if (b.modeT < 0.5) {
        b.charging = true;
        b.beam = { phase: "warn", y: b.laneY, x0: 10, x1: state.playW - 10, t: 0.5, hit: false, kind: "warn" };
        return;
      }
      b.charging = false;
      b.beam = null;
      b.y += (b.laneY - b.y) * Math.min(1, dt * 10);
      b.x += b.dashDir * 420 * dt;
      if (b.x < 30 || b.x > state.playW - 30) {
        b.mode = "idle";
        b.dashDir *= -1;
      }
      return;
    }
    if (swayBoss(b, 1.05, state.playW * 0.28, 16, dt)) return;
    b.attackT += dt;
    b.spin += dt;
    if (b.phase >= 3 && Math.floor(b.t * 8) !== Math.floor((b.t - dt) * 8)) {
      const a = b.spin;
      goo(b.x, b.y, Math.cos(a) * 150, Math.sin(a) * 150, 5.5);
    }
    const period = b.phase === 1 ? 1.35 : 2.1;
    b.charging = b.attackT > period - 0.28;
    if (b.attackT < period) return;
    b.attackT = 0;
    if (b.phase === 1) downFan(b.x, b.y + 10, 5, 175, 0.95);
    else {
      b.mode = "lane";
      b.modeT = 0;
      b.laneY = clamp(state.player.y, homeY() + 40, state.playH * 0.72);
      b.dashDir = b.x > state.playW / 2 ? -1 : 1;
      b.x = b.dashDir < 0 ? state.playW - 36 : 36;
    }
  }

  function aiPrism(b, dt) {
    if (b.mode === "blink") {
      b.modeT += dt;
      b.charging = b.modeT < 0.35;
      if (b.modeT >= 0.35 && !b.blinked) {
        b.blinked = true;
        b.x = clamp(40 + Math.random() * (state.playW - 80), 40, state.playW - 40);
        radial(b.x, b.y, 8, 170, Math.random() * 3, (x, y, vx, vy) => shardShot(x, y, vx, vy));
      }
      if (b.modeT >= 0.7) b.mode = "idle";
      return;
    }
    if (swayBoss(b, 0.7, state.playW * 0.2, 14, dt)) return;
    b.attackT += dt;
    if (b.phase >= 3) {
      b.beamT = (b.beamT || 1.6) - dt;
      if (b.beamT <= 0) {
        b.beamT = 3.4;
        b.beam = {
          phase: "warn",
          y: clamp(state.player.y, homeY() + 30, state.playH * 0.8),
          x0: 16,
          x1: state.playW - 16,
          t: 0.62,
          hit: false,
        };
      }
    }
    const volley = b.phase === 1 ? 0.42 : 0.3;
    if (b.attackT >= volley) {
      b.attackT = 0;
      b.shotN = (b.shotN || 0) + 1;
      if (b.shotN % 7 !== 0) {
        const a = b.spin;
        shardShot(b.x, b.y, Math.cos(a) * 230, Math.sin(a) * 230);
      } else if (b.phase >= 2) {
        b.mode = "blink";
        b.modeT = 0;
        b.blinked = false;
      }
    }
  }

  function aiHeart(b, dt) {
    if (b.mode === "slam") {
      b.modeT += dt;
      const u = b.modeT / 1.2;
      if (u < 0.5) b.y = homeY() + state.playH * 0.4 * (u / 0.5);
      else b.y = homeY() + state.playH * 0.4 * (1 - (u - 0.5) / 0.5);
      b.x += (b.diveX - b.x) * Math.min(1, dt * 4);
      if (u >= 1) {
        b.mode = "idle";
        radial(b.x, b.y, 14, 160, 0.2);
      }
      return;
    }
    if (swayBoss(b, 0.62, state.playW * 0.2, 12, dt)) return;
    b.attackT += dt;
    b.summonT -= dt;
    if (b.phase >= 2 && b.summonT <= 0) {
      b.summonT = 5.2;
      summon("drifter", b.x - 30, b.y + 24);
      summon("spitter", b.x + 30, b.y + 24);
      if (b.phase === 3) summon("darter", b.x, b.y + 36);
    }
    if (b.phase === 3) {
      b.spin += dt;
      if (Math.floor(b.t * 6) !== Math.floor((b.t - dt) * 6)) {
        const a = b.t * 3;
        goo(b.x, b.y, Math.cos(a) * 140, Math.sin(a) * 140, 5.5);
      }
    }
    const period = b.phase === 3 ? 2.4 : 1.45;
    b.charging = b.attackT > period - 0.28;
    if (b.attackT < period) return;
    b.attackT = 0;
    if (b.phase === 1) {
      downFan(b.x, b.y + 16, 4, 170, 0.8);
      rain(4);
    } else if (b.phase === 2) {
      downFan(b.x, b.y + 12, 5, 185, 1);
      aimed(b.x, b.y, 190, 0.05);
    } else {
      b.mode = "slam";
      b.modeT = 0;
      b.diveX = clamp(state.player.x, 50, state.playW - 50);
      rain(5);
    }
  }

  function rain(n) {
    for (let i = 0; i < n; i++) {
      const x = 24 + Math.random() * (state.playW - 48);
      goo(x, state.safe.top + 70, (Math.random() - 0.5) * 30, 150 + Math.random() * 40, 6);
    }
  }

  function updateBeam(b, dt) {
    const beam = b.beam;
    if (!beam || beam.kind === "warn") return;
    beam.t -= dt;
    if (beam.phase === "warn" && beam.t <= 0) {
      beam.phase = "live";
      beam.t = 0.34;
      beam.hit = false;
    } else if (beam.phase === "live") {
      if (!beam.hit && Math.abs(state.player.y - beam.y) < 14 && state.player.x > beam.x0 && state.player.x < beam.x1) {
        beam.hit = true;
        hurtPlayer();
      }
      if (beam.t <= 0) b.beam = null;
    }
  }

  function summon(kind, x, y) {
    const e = makeEnemy(kind, 0);
    e.free = true;
    e.diveMode = "drift";
    e.x = x;
    e.y = y;
    e.vx = (Math.random() - 0.5) * 70;
    e.vy = 36;
    e.noDrop = true;
    state.enemies.push(e);
  }

  function lobRock(x, y) {
    const tx = state.player.x;
    state.asteroids.push({
      x,
      y,
      vx: clamp((tx - x) * 0.35, -90, 90),
      vy: 70 + Math.random() * 40,
      r: 16 + Math.random() * 10,
      hp: 3,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 2,
      bossRock: true,
    });
  }

  function spawnRock(edge) {
    const r = 14 + Math.random() * 22;
    const x = 20 + Math.random() * (state.playW - 40);
    state.asteroids.push({
      x,
      y: -r - 8,
      vx: (Math.random() - 0.5) * 50,
      vy: 38 + Math.random() * 48 + (edge ? 10 : 0),
      r,
      hp: r > 28 ? 6 : r > 20 ? 4 : 2,
      rot: Math.random() * 6,
      vr: (Math.random() - 0.5) * 1.4,
    });
  }

  function updateHazards(dt) {
    if (stage().hazard === "asteroids" && !state.celebrating && !state.boss) {
      state.rockT -= dt;
      if (state.rockT <= 0 && state.asteroids.length < 6) {
        state.rockT = 1.35;
        spawnRock(false);
      }
    } else if (stage().hazard === "asteroids" && state.boss && state.asteroids.length < 5) {
      state.rockT -= dt;
      if (state.rockT <= 0) {
        state.rockT = 2.4;
      }
    }
    for (const a of state.asteroids) {
      a.x += a.vx * dt;
      a.y += a.vy * dt;
      a.rot += a.vr * dt;
      if (a.touch > 0) a.touch -= dt;
      if (a.x < a.r || a.x > state.playW - a.r) a.vx *= -1;
    }
    state.asteroids = state.asteroids.filter((a) => a.hp > 0 && a.y < state.playH + 80);
  }

  function dropGift(x, y, kind) {
    state.gifts.push({
      x,
      y,
      vy: -20,
      r: 13,
      kind,
      life: 9,
      spin: Math.random() * 3,
    });
  }

  function spawnCrystal(x, y, n) {
    for (let i = 0; i < n; i++) {
      state.crystals.push({
        x: x + (Math.random() - 0.5) * 18,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 50,
        vy: -40 - Math.random() * 40,
        r: 7,
        life: 9,
      });
    }
  }

  function maybeGift(e) {
    if (e.noDrop || e.boss) return;
    if (!state.giftedThisStage) {
      state.giftedThisStage = true;
      dropGift(e.x, e.y, GIFT_CYCLE[state.stageIndex % GIFT_CYCLE.length]);
      return;
    }
    const roll = Math.random();
    if (roll < 0.014) dropGift(e.x, e.y, "life");
    else if (roll < 0.05) dropGift(e.x, e.y, "shield");
    else if (roll < 0.13) {
      const keys = ["pulse", "bloom", "needle"];
      dropGift(e.x, e.y, keys[(Math.random() * 3) | 0]);
    }
  }

  function takeWeapon(id) {
    if (!WEAPONS[id]) return;
    if (state.weapon === id) state.levels[id] = Math.min(MAX_WEAPON, (state.levels[id] || 1) + 1);
    else {
      if ((state.levels[id] || 0) < 1) state.levels[id] = 1;
      state.weapon = id;
    }
    toast(`${WEAPONS[id].name}  Lv ${state.levels[id]}`);
    audio.play("power");
    buzz(12);
  }

  function collectCrystal() {
    state.crystalMeter += 1;
    state.runCrystals += 1;
    state.stageCrystals += 1;
    const pts = addScore(25, false);
    audio.play("crystal");
    if (state.crystalMeter >= CRYSTALS_PER_BOMB) {
      state.crystalMeter = 0;
      if (state.bombs < MAX_BOMBS) {
        state.bombs += 1;
        toast("Bomb charged");
        audio.play("bombup");
        buzz([10, 24, 10]);
      } else {
        addScore(200, false);
        floater(state.player.x, state.player.y - 24, "+200");
      }
    }
    return pts;
  }

  function grantKill(e) {
    const pts = addScore(e.score, true);
    floater(e.x, e.y, `+${pts}`);
    burst(e.x, e.y, e.color, e.boss ? 28 : 10, e.boss ? 160 : 90);
    audio.play(e.boss ? "boom" : "hit");
    if (!e.boss) {
      spawnCrystal(e.x, e.y, e.kind === "bulwark" ? 2 : 1);
      maybeGift(e);
      if (e.split && !state.celebrating) {
        for (const side of [-1, 1]) {
          const mote = makeEnemy("mote", 0);
          mote.free = true;
          mote.diveMode = "drift";
          mote.x = e.x + side * 12;
          mote.y = e.y;
          mote.vx = side * 80;
          mote.vy = -10;
          mote.noDrop = false;
          state.enemies.push(mote);
        }
      }
    } else {
      spawnCrystal(e.x, e.y, 14);
      dropGift(e.x - 16, e.y, GIFT_CYCLE[state.stageIndex % 3]);
      dropGift(e.x + 18, e.y, Math.random() < 0.5 ? "shield" : "life");
      state.boss = null;
      for (const other of state.enemies) {
        if (other !== e) other.alive = false;
      }
      state.bullets = state.bullets.filter((b) => b.friendly);
      state.celebrating = true;
      state.clearTimer = 1.55;
      state.invuln = Math.max(state.invuln, 2);
      state.banner = "Stage clear";
      state.bannerT = 1.2;
      audio.play("clear");
      buzz([12, 30, 12, 30]);
    }
  }

  function damageEnemy(e, dmg) {
    if (!e || !e.alive) return;
    e.hp -= dmg;
    e.hitFlash = 0.1;
    burst(e.x, e.y, "#ffffff", 2, 40);
    if (e.hp <= 0) {
      e.alive = false;
      e.killed = true;
    }
  }

  function hurtPlayer() {
    if (state.invuln > 0 || state.celebrating) return;
    if (debug) return;
    if (state.shield > 0) {
      state.shield -= 1;
      state.invuln = 0.45;
      audio.play("shield");
      burst(state.player.x, state.player.y, "#8eb6ff", 8, 80);
      buzz(10);
      return;
    }
    state.lives -= 1;
    state.invuln = 2;
    state.shake = state.reduceMotion ? 0 : 8;
    burst(state.player.x, state.player.y, "#ff8b7a", 16, 120);
    audio.play("hurt");
    buzz(36);
    state.bullets = state.bullets.filter((b) => b.friendly);
    state.combo = 0;
    if (state.lives <= 0) {
      state.mode = "dying";
      state.dyingT = 1.05;
      state.aim.active = false;
    } else {
      state.player.x = state.playW / 2;
      state.player.y = state.playH * 0.78;
    }
  }

  function resolveDeaths() {
    for (const e of state.enemies) {
      if (e.killed && !e.resolved) {
        e.resolved = true;
        grantKill(e);
      }
    }
    state.enemies = state.enemies.filter((e) => e.alive);
  }

  function tryFire(dt) {
    state.fireCd -= dt;
    const wants = state.aim.active || state.keys.fire;
    if (!wants || state.overheat > 0 || state.mode !== "play") return;
    if (state.fireCd > 0) return;
    const spec = WEAPONS[state.weapon];
    const level = clamp(state.levels[state.weapon] || 1, 1, MAX_WEAPON);
    state.fireCd = spec.cooldown[level - 1];
    const speed = spec.speed;
    const originY = state.player.y - 16;
    for (const shot of spec.shots[level - 1]) {
      const vx = Math.sin(shot.a) * speed;
      const vy = -Math.cos(shot.a) * speed;
      state.bullets.push({
        x: state.player.x + shot.a * 18,
        y: originY,
        vx,
        vy,
        r: spec.kind === "needle" ? 4 : spec.kind === "bloom" ? 5.5 : 4.2,
        friendly: true,
        kind: spec.kind,
        color: spec.color,
        dmg: shot.dmg,
        left: shot.pierce || 0,
        curve: shot.curve || 0,
        life: 2.4,
        hit: null,
      });
    }
    state.heat = Math.min(100, state.heat + spec.heat[level - 1]);
    if (state.heat >= 100) {
      state.heat = 100;
      state.overheat = 0.9;
      audio.play("overheat");
      toast("Venting heat");
    } else if (Math.random() < 0.35) {
      audio.play("shot");
    }
    burst(state.player.x, originY, spec.color, 1, 20);
  }

  function updateHeat(dt) {
    const firing = (state.aim.active || state.keys.fire) && state.overheat <= 0;
    if (state.overheat > 0) {
      state.overheat -= dt;
      state.heat = Math.max(0, state.heat - dt * 78);
      if (state.overheat <= 0) state.heat = 32;
    } else if (firing) {
      state.heat = Math.max(0, state.heat - dt * 20);
    } else {
      state.heat = Math.max(0, state.heat - dt * 46);
    }
  }

  function updatePlayer(dt) {
    const p = state.player;
    if (state.aim.active) {
      const k = 1 - Math.exp(-14 * dt);
      p.x += (state.aim.x - p.x) * k;
      p.y += (state.aim.y - p.y) * k;
    } else {
      let mx = 0;
      let my = 0;
      if (state.keys.left) mx -= 1;
      if (state.keys.right) mx += 1;
      if (state.keys.up) my -= 1;
      if (state.keys.down) my += 1;
      if (mx || my) {
        const len = Math.hypot(mx, my);
        p.x += (mx / len) * 330 * dt;
        p.y += (my / len) * 330 * dt;
      }
    }
    const top = state.safe.top + 72;
    const bot = state.playH - state.safe.bottom - 78;
    p.x = clamp(p.x, 16, state.playW - 16);
    p.y = clamp(p.y, top, bot);
    if (state.invuln > 0) state.invuln -= dt;
    if (state.bombCd > 0) state.bombCd -= dt;
  }

  function updateBullets(dt) {
    for (const b of state.bullets) {
      if (b.curve) b.vx += b.curve * 95 * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.life -= dt;
      if (b.x < -30 || b.x > state.playW + 30 || b.y < -40 || b.y > state.playH + 40) b.life = 0;
    }
    state.bullets = state.bullets.filter((b) => b.life > 0);
  }

  function updateDrops(dt) {
    for (const g of state.gifts) {
      g.vy = Math.min(g.vy + 80 * dt, 78);
      g.y += g.vy * dt;
      g.x += Math.sin(state.t * 2 + g.spin) * 12 * dt;
      g.life -= dt;
      g.spin += dt;
      if (circles(g, state.player)) {
        g.life = 0;
        if (g.kind === "shield") {
          state.shield = 2;
          toast("Shield");
          audio.play("shield");
          buzz(12);
        } else if (g.kind === "life") {
          if (state.lives < MAX_LIVES) {
            state.lives += 1;
            toast("Extra ship");
          } else {
            addScore(500, false);
            floater(g.x, g.y, "+500");
          }
          audio.play("power");
        } else takeWeapon(g.kind);
      }
    }
    state.gifts = state.gifts.filter((g) => g.life > 0 && g.y < state.playH + 30);

    for (const c of state.crystals) {
      const dx = state.player.x - c.x;
      const dy = state.player.y - c.y;
      const dist = Math.hypot(dx, dy) || 1;
      const reach = state.celebrating ? 3000 : 190;
      if (dist < reach) {
        const pull = state.celebrating ? 760 : 380;
        c.x += (dx / dist) * pull * dt;
        c.y += (dy / dist) * pull * dt;
      } else {
        c.vy = Math.min(c.vy + 420 * dt, 360);
        c.x += (dx / dist) * 160 * dt;
        c.y += c.vy * dt;
      }
      c.life -= dt;
      if (dist < state.player.r + c.r + 4) {
        c.life = 0;
        collectCrystal();
      }
    }
    state.crystals = state.crystals.filter((c) => c.life > 0 && c.y < state.playH + 30);
  }

  function collide() {
    const p = state.player;
    for (const b of state.bullets) {
      if (b.life <= 0) continue;
      if (!b.friendly) {
        if (circles(b, p)) {
          b.life = 0;
          hurtPlayer();
        }
        continue;
      }
      for (const e of state.enemies) {
        if (!e.alive || b.life <= 0) continue;
        if (e.y < -10) continue;
        if (b.hit && b.hit.has(e.id)) continue;
        if (!circles(b, e)) continue;
        if (!b.hit) b.hit = new Set();
        b.hit.add(e.id);
        damageEnemy(e, b.dmg);
        if (b.left > 0) b.left -= 1;
        else b.life = 0;
      }
      if (b.life <= 0 || !b.friendly) continue;
      for (const a of state.asteroids) {
        if (a.hp <= 0 || b.life <= 0) continue;
        if (!circles(b, a)) continue;
        a.hp -= b.dmg;
        burst(b.x, b.y, "#e7c39a", 3, 40);
        if (a.hp <= 0) {
          addScore(40, false);
          burst(a.x, a.y, "#c8a27a", 8, 70);
          audio.play("hit");
        }
        if (b.kind !== "needle") b.life = 0;
        else if (b.left > 0) b.left -= 1;
        else b.life = 0;
      }
    }

    for (const e of state.enemies) {
      if (!e.alive || e.y < 0 || e.ramCd > 0) continue;
      if (circles(e, p)) {
        e.ramCd = 0.7;
        damageEnemy(e, 3);
        hurtPlayer();
      }
    }
    for (const a of state.asteroids) {
      if (a.hp > 0 && !(a.touch > 0) && circles(a, p)) {
        a.touch = 0.8;
        hurtPlayer();
      }
    }
  }

  function updateFx(dt) {
    if (state.comboT > 0) {
      state.comboT -= dt;
      if (state.comboT <= 0) state.combo = 0;
    }
    if (state.bannerT > 0) state.bannerT -= dt;
    if (state.toastT > 0) state.toastT -= dt;
    if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 14);
    if (state.flash > 0) state.flash = Math.max(0, state.flash - dt);
    for (const p of state.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += (p.g || 0) * dt;
      p.life -= dt;
    }
    state.particles = state.particles.filter((p) => p.life > 0);
    for (const f of state.floaters) {
      f.y -= 28 * dt;
      f.life -= dt;
    }
    state.floaters = state.floaters.filter((f) => f.life > 0);
  }

  function finishStage() {
    const next = Math.min(STAGES.length, state.stageIndex + 2);
    storage.noteUnlock(next);
    storage.noteScore(state.score);
    state.celebrating = false;
    if (state.stageIndex >= STAGES.length - 1) finishVictory();
    else state.mode = "clear";
  }

  function finishVictory() {
    storage.noteUnlock(STAGES.length);
    storage.noteScore(state.score);
    state.mode = "win";
    audio.music("title", 0);
    audio.play("win");
  }

  function commitOver() {
    storage.noteScore(state.score);
    state.mode = "over";
    audio.music("title", 0);
    audio.play("over");
  }

  function useBomb() {
    if (state.mode !== "play" || state.celebrating) return false;
    if (state.bombs <= 0 || state.bombCd > 0) {
      audio.play("deny");
      return false;
    }
    state.bombs -= 1;
    state.bombCd = 0.35;
    state.bullets = state.bullets.filter((b) => b.friendly);
    for (const e of state.enemies) {
      if (!e.alive) continue;
      damageEnemy(e, e.boss ? 72 : 999);
    }
    for (const a of state.asteroids) a.hp = 0;
    state.flash = 0.4;
    state.shake = state.reduceMotion ? 0 : 10;
    audio.play("bomb");
    buzz([24, 36, 24]);
    resolveDeaths();
    return true;
  }

  function updatePlay(dt) {
    driftStars(dt);
    updatePlayer(dt);
    updateHeat(dt);
    if (!state.celebrating) tryFire(dt);
    updateBullets(dt);
    updateHazards(dt);
    if (state.waveDelay > 0 && !state.boss && !state.celebrating) {
      state.waveDelay -= dt;
      if (state.waveDelay <= 0) beginWave();
    } else if (!state.celebrating) {
      updateActors(dt);
    }
    updateDrops(dt);
    collide();
    resolveDeaths();
    updateFx(dt);
    if (state.celebrating) {
      state.clearTimer -= dt;
      if (state.clearTimer <= 0 && state.mode === "play") finishStage();
    }
  }

  function frame(dt) {
    const step = clamp(dt, 0, 0.034);
    state.t += step;
    if (state.mode === "title" || state.mode === "help" || state.mode === "stages" || state.mode === "over" || state.mode === "win") {
      driftStars(step);
      audio.tick();
      return;
    }
    if (state.mode === "pause" || state.mode === "clear") {
      audio.tick();
      return;
    }
    if (state.mode === "dying") {
      updateFx(step);
      driftStars(step * 0.3);
      state.dyingT -= step;
      if (state.dyingT <= 0) commitOver();
      audio.tick();
      return;
    }
    if (state.mode === "play") updatePlay(step);
    audio.tick();
  }

  function pointer(x, y, down) {
    state.aim.active = Boolean(down) && state.mode === "play";
    if (down) {
      state.aim.x = x;
      state.aim.y = y;
    }
  }

  function setKey(code, down) {
    const map = {
      ArrowLeft: "left",
      ArrowRight: "right",
      ArrowUp: "up",
      ArrowDown: "down",
      KeyA: "left",
      KeyD: "right",
      KeyW: "up",
      KeyS: "down",
      Space: "fire",
      KeyJ: "fire",
    };
    const slot = map[code];
    if (slot) state.keys[slot] = down;
  }

  function pause() {
    if (state.mode === "play") state.mode = "pause";
  }

  function resume() {
    if (state.mode === "pause") state.mode = "play";
  }

  function toTitle() {
    storage.noteScore(state.score);
    state.mode = "title";
    state.aim.active = false;
    audio.music("title", 0);
  }

  function snapshot() {
    const st = STAGES[state.stageIndex] || STAGES[0];
    const level = state.levels[state.weapon] || 1;
    return {
      mode: state.mode,
      stage: state.stageIndex + 1,
      stageName: st.name,
      stages: STAGES.length,
      wave: state.waveIndex + (state.boss || state.celebrating ? 1 : 1),
      waveIndex: state.waveIndex,
      waves: st.waves.length,
      boss: state.boss ? state.boss.name : null,
      bossKind: state.boss ? state.boss.kind : null,
      bossHp: state.boss ? Math.max(0, state.boss.hp) : 0,
      bossMax: state.boss ? state.boss.maxHp : 0,
      bossPhase: state.boss ? state.boss.phase : 0,
      score: state.score,
      stageScore: state.stageScore,
      lives: state.lives,
      bombs: state.bombs,
      shield: state.shield,
      weapon: state.weapon,
      weaponName: WEAPONS[state.weapon].name,
      level,
      heat: state.heat,
      overheated: state.overheat > 0,
      combo: state.combo,
      mult: multiplierFor(state.combo),
      bestCombo: state.bestCombo,
      stageBestCombo: state.stageBestCombo,
      crystals: state.stageCrystals,
      runCrystals: state.runCrystals,
      crystalMeter: state.crystalMeter,
      crystalGoal: CRYSTALS_PER_BOMB,
      enemies: state.enemies.filter((e) => e.alive && !e.boss).length,
      bullets: state.bullets.length,
      asteroids: state.asteroids.length,
      banner: state.bannerT > 0 ? state.banner : "",
      toast: state.toastT > 0 ? state.toast : "",
      celebrating: state.celebrating,
      player: { x: state.player.x, y: state.player.y },
      gifts: GIFTS,
    };
  }

  function debugStage(n) {
    startRun(n);
  }

  function debugBoss() {
    if (state.mode !== "play") startRun(state.stageIndex + 1 || 1);
    state.celebrating = false;
    state.waveDelay = 0;
    state.wave = null;
    startBoss();
  }

  function debugHurtBoss(amount) {
    if (!state.boss) return false;
    damageEnemy(state.boss, amount);
    resolveDeaths();
    return true;
  }

  function debugClearWave() {
    for (const e of state.enemies) {
      if (e.alive && !e.boss) damageEnemy(e, 9999);
    }
    resolveDeaths();
  }

  function debugOver() {
    state.lives = 0;
    state.aim.active = false;
    commitOver();
  }

  return {
    state,
    frame,
    resize,
    pointer,
    setKey,
    startRun,
    continueRun,
    pause,
    resume,
    toTitle,
    useBomb,
    snapshot,
    debugStage,
    debugBoss,
    debugHurtBoss,
    debugClearWave,
    debugOver,
    STAGES,
  };
}

function buzz(pattern) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* unsupported */
  }
}
