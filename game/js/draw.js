/** Procedural Canvas 2D art for Orbit Pop. */

import { STAGES, TITLE_SKY } from "./content.js";

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function skyColors(state) {
  const menu = state.mode === "title" || state.mode === "help" || state.mode === "stages";
  if (menu) return TITLE_SKY;
  const stage = STAGES[state.stageIndex] || STAGES[0];
  return stage.sky;
}

function ensureNebula(ctx, state) {
  const colors = skyColors(state);
  const key = `${state.mode}:${state.stageIndex}:${state.viewW}:${state.viewH}:${colors.join()}`;
  if (state.nebula && state.nebulaKey === key) return;
  const w = Math.max(2, Math.round(state.viewW));
  const h = Math.max(2, Math.round(state.viewH));
  const c = document.createElement("canvas");
  c.width = Math.min(540, w);
  c.height = Math.min(960, h);
  const g = c.getContext("2d");
  const grad = g.createLinearGradient(0, 0, 0, c.height);
  grad.addColorStop(0, colors[0]);
  grad.addColorStop(0.55, colors[1]);
  grad.addColorStop(1, colors[2]);
  g.fillStyle = grad;
  g.fillRect(0, 0, c.width, c.height);
  const blobs = [
    [0.2, 0.25, 0.45, "rgba(255,255,255,0.05)"],
    [0.78, 0.4, 0.4, "rgba(126,240,226,0.05)"],
    [0.4, 0.75, 0.5, "rgba(255,120,190,0.04)"],
  ];
  for (const [px, py, pr, color] of blobs) {
    const rg = g.createRadialGradient(px * c.width, py * c.height, 10, px * c.width, py * c.height, pr * c.width);
    rg.addColorStop(0, color);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg;
    g.fillRect(0, 0, c.width, c.height);
  }
  state.nebula = c;
  state.nebulaKey = key;
  void ctx;
}

function drawGlorb(ctx, e, t, scale = 1) {
  const r = e.r * scale;
  ctx.save();
  ctx.translate(e.x, e.y);
  const wob = Math.sin(t * 3.2 + e.seed) * 0.07;
  ctx.scale(1 + wob, 1 - wob * 0.8);
  ctx.lineWidth = 2;
  ctx.strokeStyle = e.color;
  ctx.globalAlpha = 0.75;
  const n = e.tentacles || 4;
  for (let i = 0; i < n; i++) {
    const spread = (i / (n - 1 || 1) - 0.5) * r * 1.15;
    const tip = spread + Math.sin(t * 4 + i + e.seed) * 5;
    ctx.beginPath();
    ctx.moveTo(spread * 0.45, r * 0.25);
    ctx.quadraticCurveTo(tip, r * 0.7, tip, r * 1.15);
    ctx.stroke();
  }
  ctx.globalAlpha = e.enter > 0 ? 0.85 : 1;
  const g = ctx.createRadialGradient(-r * 0.25, -r * 0.35, r * 0.1, 0, 0, r);
  g.addColorStop(0, "rgba(255,255,255,0.95)");
  g.addColorStop(0.28, e.color);
  g.addColorStop(1, e.deep);
  ctx.beginPath();
  ctx.moveTo(-r, r * 0.15);
  ctx.bezierCurveTo(-r * 1.05, -r * 1.05, r * 1.05, -r * 1.05, r, r * 0.15);
  ctx.quadraticCurveTo(r * 0.45, r * 0.72, 0, r * 0.38);
  ctx.quadraticCurveTo(-r * 0.45, r * 0.72, -r, r * 0.15);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, -r * 0.05, r * 0.22, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = e.charging ? "#fff6c8" : "rgba(255,255,255,0.88)";
  ctx.fill();
  if (e.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.8, e.hitFlash * 6);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ctx.globalAlpha = 0.45;
    ctx.fillRect(-r, -r, r * 2, r * 2);
  }
  ctx.restore();
}

function drawShip(ctx, state) {
  const p = state.player;
  const t = state.t;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (state.invuln > 0) ctx.globalAlpha = 0.45 + Math.sin(t * 28) * 0.25;
  const specColor = state.overheat > 0 ? "#ff7a66" : "#9fd8ff";
  const flick = 0.65 + Math.sin(t * 42) * 0.35;
  const flame = ctx.createLinearGradient(0, 2, 0, 18 + flick * 8);
  flame.addColorStop(0, specColor);
  flame.addColorStop(1, "rgba(255,140,40,0)");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(-4.5, 4);
  ctx.lineTo(0, 16 + flick * 8);
  ctx.lineTo(4.5, 4);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -18);
  ctx.lineTo(13, 10);
  ctx.lineTo(0, 5);
  ctx.lineTo(-13, 10);
  ctx.closePath();
  const hull = ctx.createLinearGradient(0, -18, 0, 12);
  hull.addColorStop(0, "#f7fbff");
  hull.addColorStop(0.45, "#8ecbff");
  hull.addColorStop(1, "#1d4e96");
  ctx.fillStyle = hull;
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.75)";
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, 6);
  ctx.lineTo(-8, 2);
  ctx.lineTo(-9, 9);
  ctx.fillStyle = "#d7f4ff";
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(16, 6);
  ctx.lineTo(8, 2);
  ctx.lineTo(9, 9);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, -2, 3.6, 0, Math.PI * 2);
  ctx.fillStyle = state.overheat > 0 ? "#ffb199" : "#ff7eb6";
  ctx.fill();
  ctx.restore();

  if (state.shield > 0) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(t * 1.5);
    ctx.strokeStyle = "rgba(180,210,255,0.9)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.arc(0, 0, 20 + Math.sin(t * 5) * 1.2, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawGoo(ctx, b, t) {
  ctx.save();
  ctx.translate(b.x, b.y);
  const s = 1 + Math.sin(t * 10 + b.x) * 0.12;
  ctx.scale(0.85 * s, 1.15 * s);
  const g = ctx.createRadialGradient(-1, -2, 1, 0, 0, b.r);
  g.addColorStop(0, "#f4ffd2");
  g.addColorStop(0.45, "#b6e24a");
  g.addColorStop(1, "#3f8f22");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, b.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawShard(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(Math.atan2(b.vy, b.vx));
  ctx.fillStyle = "#e7fbff";
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(0, 3);
  ctx.lineTo(-6, 0);
  ctx.lineTo(0, -3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPlayerShot(ctx, b) {
  ctx.save();
  ctx.translate(b.x, b.y);
  if (b.kind === "needle") {
    ctx.rotate(Math.atan2(b.vy, b.vx));
    const grad = ctx.createLinearGradient(-16, 0, 8, 0);
    grad.addColorStop(0, "rgba(255,193,74,0)");
    grad.addColorStop(1, "#fff1c4");
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-18, 0);
    ctx.lineTo(8, 0);
    ctx.stroke();
  } else if (b.kind === "bloom") {
    ctx.fillStyle = b.color;
    ctx.globalAlpha = 0.9;
    ctx.beginPath();
    ctx.arc(0, 0, b.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#ffe4f6";
    ctx.beginPath();
    ctx.arc(-1, -1, b.r * 0.4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = b.color || "#d9fff8";
    ctx.beginPath();
    ctx.ellipse(0, 0, 3.2, 8, Math.atan2(b.vy, b.vx) + Math.PI / 2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawCrystal(ctx, c, t) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(t * 2 + c.x * 0.01);
  ctx.fillStyle = "#fff4c8";
  ctx.strokeStyle = "#ffe08a";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    ctx.lineTo(Math.cos(a) * 8, Math.sin(a) * 8);
    ctx.lineTo(Math.cos(a + 0.4) * 2.4, Math.sin(a + 0.4) * 2.4);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawMark(ctx, kind) {
  ctx.save();
  ctx.strokeStyle = "#071018";
  ctx.fillStyle = "#071018";
  ctx.lineWidth = 1.6;
  ctx.lineCap = "round";
  if (kind === "bloom") {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 4, Math.sin(a) * 4, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (kind === "needle") {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 6);
    ctx.moveTo(-3, -2);
    ctx.lineTo(0, -6);
    ctx.lineTo(3, -2);
    ctx.stroke();
  } else if (kind === "shield") {
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.stroke();
  } else if (kind === "life") {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4, 4);
    ctx.lineTo(0, 1.5);
    ctx.lineTo(-4, 4);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(0, 5);
    ctx.moveTo(-3, -3);
    ctx.lineTo(0, -6);
    ctx.lineTo(3, -3);
    ctx.stroke();
  }
  ctx.restore();
}

function drawGift(ctx, g, t) {
  ctx.save();
  ctx.translate(g.x, g.y);
  ctx.rotate(Math.sin(t * 2 + g.spin) * 0.18);
  const color = {
    pulse: "#2ee6d6",
    bloom: "#ff5ec8",
    needle: "#ffc14a",
    shield: "#8eb6ff",
    life: "#ff6d6d",
  }[g.kind] || "#fff";
  ctx.shadowColor = color;
  ctx.shadowBlur = 12;
  roundRect(ctx, -12, -12, 24, 24, 5);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,255,255,0.45)";
  ctx.fillRect(-12, -1.4, 7, 2.8);
  ctx.fillRect(5, -1.4, 7, 2.8);
  ctx.fillRect(-1.4, -12, 2.8, 7);
  ctx.fillRect(-1.4, 5, 2.8, 7);
  drawMark(ctx, g.kind);
  ctx.restore();
}

function drawAsteroid(ctx, a) {
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(a.rot);
  ctx.beginPath();
  const sides = 7;
  for (let i = 0; i < sides; i++) {
    const ang = (i / sides) * Math.PI * 2;
    const jag = a.r * (0.78 + ((i * 37) % 5) * 0.05);
    const x = Math.cos(ang) * jag;
    const y = Math.sin(ang) * jag;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  const g = ctx.createLinearGradient(-a.r, -a.r, a.r, a.r);
  g.addColorStop(0, "#f0d2b4");
  g.addColorStop(0.5, "#b88860");
  g.addColorStop(1, "#6d4a32");
  ctx.fillStyle = g;
  ctx.fill();
  ctx.fillStyle = "rgba(80,48,32,0.45)";
  ctx.beginPath();
  ctx.arc(-a.r * 0.2, -a.r * 0.1, a.r * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDecor(ctx, state) {
  const stage = STAGES[state.stageIndex] || STAGES[0];
  const menu = state.mode === "title" || state.mode === "help" || state.mode === "stages";
  const decor = menu ? "lights" : stage.decor;
  const w = state.playW;
  const h = state.playH;
  if (decor === "lights") {
    ctx.save();
    ctx.globalAlpha = 0.85;
    const y = h * 0.92;
    ctx.beginPath();
    ctx.strokeStyle = "rgba(190, 230, 255, 0.25)";
    ctx.lineWidth = 2;
    ctx.arc(w / 2, y + 80, 120, Math.PI, 0);
    ctx.stroke();
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + (i / 8) * Math.PI;
      const x = w / 2 + Math.cos(a) * 120;
      const yy = y + 80 + Math.sin(a) * 120;
      ctx.fillStyle = i % 2 ? "#ffd27a" : "#9be7ff";
      ctx.globalAlpha = 0.45 + Math.sin(state.t * 2 + i) * 0.3;
      ctx.beginPath();
      ctx.arc(x, yy, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (decor === "fog") {
    ctx.save();
    for (let i = 0; i < 4; i++) {
      const y = ((state.t * 24 + i * 90) % (h + 80)) - 40;
      ctx.fillStyle = "rgba(140, 255, 210, 0.05)";
      ctx.fillRect(0, y, w, 28);
    }
    ctx.restore();
  } else if (decor === "shards") {
    ctx.save();
    ctx.fillStyle = "rgba(210, 250, 255, 0.18)";
    for (const sh of state.shards) {
      ctx.save();
      ctx.translate(sh.x, sh.y);
      ctx.rotate(sh.rot);
      ctx.beginPath();
      ctx.moveTo(0, -sh.s);
      ctx.lineTo(sh.s * 0.28, 0);
      ctx.lineTo(0, sh.s);
      ctx.lineTo(-sh.s * 0.28, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
  } else if (decor === "dome") {
    ctx.save();
    const base = h * 0.9;
    const grad = ctx.createLinearGradient(0, base - 80, 0, h);
    grad.addColorStop(0, "rgba(255, 214, 180, 0.05)");
    grad.addColorStop(1, "rgba(255, 170, 140, 0.18)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(w / 2, base + 40, w * 0.42, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 236, 210, 0.55)";
    for (let i = 0; i < 6; i++) {
      const x = w * 0.28 + i * w * 0.09;
      ctx.globalAlpha = 0.35 + Math.sin(state.t * 3 + i) * 0.25;
      ctx.fillRect(x, base - 8 - (i % 2) * 6, 6, 4);
    }
    ctx.restore();
  }
}

function drawBeam(ctx, boss) {
  const beam = boss && boss.beam;
  if (!beam) return;
  ctx.save();
  if (beam.phase === "live" && beam.kind !== "warn") {
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#fff4d2";
    ctx.shadowColor = "#ffd56a";
    ctx.shadowBlur = 16;
    ctx.fillRect(beam.x0, beam.y - 6, beam.x1 - beam.x0, 12);
  } else {
    ctx.globalAlpha = 0.7 + Math.sin(boss.t * 20) * 0.2;
    ctx.strokeStyle = "#ffe1a0";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(beam.x0, beam.y);
    ctx.lineTo(beam.x1, beam.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBoss(ctx, b, t) {
  if (!b) return;
  if (b.orbs) {
    for (const orb of b.orbs) {
      if (orb.x == null) continue;
      ctx.save();
      ctx.translate(orb.x, orb.y);
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 10);
      g.addColorStop(0, "#fff");
      g.addColorStop(1, b.color);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const blink = b.mode === "blink" && b.modeT < 0.35;
  drawGlorb(ctx, b, t, blink ? 0.7 : 1);
  if (b.charging) {
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, b.r + 8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

export function render(ctx, state) {
  const w = state.viewW;
  const h = state.viewH;
  ensureNebula(ctx, state);
  ctx.clearRect(0, 0, w, h);
  if (state.nebula) ctx.drawImage(state.nebula, 0, 0, w, h);

  const stage = STAGES[state.stageIndex] || STAGES[0];
  const menu = state.mode === "title" || state.mode === "help" || state.mode === "stages" || state.mode === "over" || state.mode === "win";
  const starColor = menu ? "#d7f4ff" : stage.star;
  for (const s of state.stars) {
    const tw = 0.45 + Math.sin(state.t * 2 + s.tw) * 0.35;
    ctx.globalAlpha = s.a * (0.55 + tw * 0.45);
    ctx.fillStyle = starColor;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  ctx.globalAlpha = 1;

  if (state.playX > 6) {
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, 0, state.playX, h);
    ctx.fillRect(state.playX + state.playW, 0, w, h);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(state.playX, 0, state.playW, h);
  ctx.clip();
  ctx.translate(state.playX, 0);
  const mag = state.reduceMotion ? 0 : state.shake;
  if (mag > 0) ctx.translate(Math.sin(state.t * 48) * mag, Math.cos(state.t * 37) * mag * 0.6);

  drawDecor(ctx, state);

  const showWorld = state.mode === "play" || state.mode === "pause" || state.mode === "dying" || state.mode === "clear" || state.mode === "over" || state.mode === "win";
  if (!showWorld) {
    ctx.restore();
    return;
  }

  for (const a of state.asteroids) drawAsteroid(ctx, a);
  for (const g of state.gifts) drawGift(ctx, g, state.t);
  for (const c of state.crystals) drawCrystal(ctx, c, state.t);

  for (const b of state.bullets) {
    if (!b.friendly && b.life > 0) {
      if (b.kind === "shard") drawShard(ctx, b);
      else drawGoo(ctx, b, state.t);
    }
  }

  const boss = state.enemies.find((e) => e.boss && e.alive);
  drawBeam(ctx, boss);
  for (const e of state.enemies) {
    if (!e.alive) continue;
    if (e.boss) drawBoss(ctx, e, state.t);
    else drawGlorb(ctx, e, state.t);
  }

  for (const b of state.bullets) if (b.friendly && b.life > 0) drawPlayerShot(ctx, b);

  if (state.mode !== "over" && state.mode !== "win") drawShip(ctx, state);

  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life / (p.max || 0.7));
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.font = '700 13px "Avenir Next", "Segoe UI", sans-serif';
  ctx.textAlign = "center";
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, f.life / 0.75);
    ctx.fillStyle = "#fff6d8";
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;

  if (state.bannerT > 0 && (state.mode === "play" || state.mode === "dying")) {
    ctx.globalAlpha = Math.min(1, state.bannerT);
    ctx.fillStyle = "#f3fbff";
    ctx.font = '800 22px "Avenir Next", "Segoe UI", sans-serif';
    ctx.fillText(state.banner, state.playW / 2, state.playH * 0.46);
    ctx.globalAlpha = 1;
  }

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${state.flash})`;
    ctx.fillRect(0, 0, state.playW, h);
  }

  ctx.restore();
}
