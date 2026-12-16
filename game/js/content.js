/** Orbit Pop stage, weapon, and enemy data. Original to this game. */

export const CRYSTALS_PER_BOMB = 20;
export const MAX_BOMBS = 6;
export const MAX_LIVES = 6;
export const MAX_WEAPON = 5;

export const TITLE_SKY = ["#070b14", "#102038", "#1a3358"];

export const WEAPONS = {
  pulse: {
    id: "pulse",
    name: "Pulse Lance",
    color: "#7ef0e2",
    cooldown: [0.17, 0.15, 0.135, 0.12, 0.108],
    heat: [4.2, 5, 6.1, 7.2, 8.2],
    speed: 660,
    kind: "pulse",
    shots: [
      [{ a: 0, dmg: 1, pierce: 0 }],
      [{ a: -0.07, dmg: 1, pierce: 0 }, { a: 0.07, dmg: 1, pierce: 0 }],
      [{ a: -0.13, dmg: 1, pierce: 0 }, { a: 0, dmg: 1.25, pierce: 0 }, { a: 0.13, dmg: 1, pierce: 0 }],
      [
        { a: -0.2, dmg: 1, pierce: 0 },
        { a: -0.07, dmg: 1.3, pierce: 0 },
        { a: 0.07, dmg: 1.3, pierce: 0 },
        { a: 0.2, dmg: 1, pierce: 0 },
      ],
      [
        { a: -0.26, dmg: 1.1, pierce: 0 },
        { a: -0.13, dmg: 1.4, pierce: 0 },
        { a: 0, dmg: 1.8, pierce: 0 },
        { a: 0.13, dmg: 1.4, pierce: 0 },
        { a: 0.26, dmg: 1.1, pierce: 0 },
      ],
    ],
  },
  bloom: {
    id: "bloom",
    name: "Arc Bloom",
    color: "#ff6ad5",
    cooldown: [0.2, 0.18, 0.16, 0.145, 0.13],
    heat: [5, 5.6, 6.4, 7.4, 8.4],
    speed: 460,
    kind: "bloom",
    shots: [
      [{ a: -0.22, dmg: 1, pierce: 0, curve: -1 }, { a: 0.22, dmg: 1, pierce: 0, curve: 1 }],
      [
        { a: -0.38, dmg: 1, pierce: 0, curve: -1 },
        { a: -0.14, dmg: 1, pierce: 0, curve: -1 },
        { a: 0.14, dmg: 1, pierce: 0, curve: 1 },
        { a: 0.38, dmg: 1, pierce: 0, curve: 1 },
      ],
      [
        { a: -0.46, dmg: 1, pierce: 0, curve: -1 },
        { a: -0.2, dmg: 1.1, pierce: 0, curve: -1 },
        { a: 0, dmg: 1.2, pierce: 0, curve: 0 },
        { a: 0.2, dmg: 1.1, pierce: 0, curve: 1 },
        { a: 0.46, dmg: 1, pierce: 0, curve: 1 },
      ],
      [
        { a: -0.55, dmg: 1, pierce: 0, curve: -1 },
        { a: -0.3, dmg: 1.1, pierce: 0, curve: -1 },
        { a: -0.1, dmg: 1.2, pierce: 0, curve: -1 },
        { a: 0.1, dmg: 1.2, pierce: 0, curve: 1 },
        { a: 0.3, dmg: 1.1, pierce: 0, curve: 1 },
        { a: 0.55, dmg: 1, pierce: 0, curve: 1 },
      ],
      [
        { a: -0.7, dmg: 1, pierce: 0, curve: -1 },
        { a: -0.4, dmg: 1.15, pierce: 0, curve: -1 },
        { a: -0.16, dmg: 1.3, pierce: 0, curve: -1 },
        { a: 0, dmg: 1.5, pierce: 0, curve: 0 },
        { a: 0.16, dmg: 1.3, pierce: 0, curve: 1 },
        { a: 0.4, dmg: 1.15, pierce: 0, curve: 1 },
        { a: 0.7, dmg: 1, pierce: 0, curve: 1 },
      ],
    ],
  },
  needle: {
    id: "needle",
    name: "Nova Needle",
    color: "#ffc14a",
    cooldown: [0.3, 0.28, 0.26, 0.24, 0.2],
    heat: [6, 6.5, 7.2, 8, 9],
    speed: 820,
    kind: "needle",
    shots: [
      [{ a: 0, dmg: 2.4, pierce: 3 }],
      [{ a: 0, dmg: 3, pierce: 5 }],
      [{ a: -0.05, dmg: 2.6, pierce: 5 }, { a: 0.05, dmg: 2.6, pierce: 5 }],
      [{ a: -0.08, dmg: 2.8, pierce: 8 }, { a: 0, dmg: 3.2, pierce: 8 }, { a: 0.08, dmg: 2.8, pierce: 8 }],
      [
        { a: -0.12, dmg: 3, pierce: 12 },
        { a: -0.04, dmg: 3.2, pierce: 12 },
        { a: 0, dmg: 3.6, pierce: 12 },
        { a: 0.04, dmg: 3.2, pierce: 12 },
        { a: 0.12, dmg: 3, pierce: 12 },
      ],
    ],
  },
};

export const GIFTS = {
  pulse: { color: "#2ee6d6", mark: "lance" },
  bloom: { color: "#ff5ec8", mark: "bloom" },
  needle: { color: "#ffc14a", mark: "needle" },
  shield: { color: "#8eb6ff", mark: "shield" },
  life: { color: "#ff6d6d", mark: "life" },
};

export const KINDS = {
  drifter: { r: 16, hp: 1, score: 100, fire: "drop", every: 2.7, color: "#3ddec8", deep: "#0a6a72", tentacles: 4 },
  darter: { r: 14, hp: 1, score: 150, fire: "drop", every: 2.3, color: "#c49bff", deep: "#5b2d86", tentacles: 5 },
  spitter: { r: 17, hp: 2, score: 220, fire: "aim", every: 2.05, color: "#dff25a", deep: "#5c6a08", tentacles: 4 },
  bulwark: { r: 23, hp: 4, score: 340, fire: "drop", every: 2.5, color: "#7aa2ff", deep: "#24348a", tentacles: 6 },
  splitter: { r: 18, hp: 2, score: 180, fire: "aim", every: 2.2, color: "#ff8eb8", deep: "#8d2d5c", tentacles: 4, split: true },
  mote: { r: 10, hp: 1, score: 50, fire: "drop", every: 2.8, color: "#ffd2e8", deep: "#a05078", tentacles: 3 },
};

const grid = (rows, cols, kinds, extra = {}) => ({
  pattern: "grid",
  rows,
  cols,
  count: rows * cols,
  kinds,
  hold: 9,
  amp: 26,
  ...extra,
});

export const STAGES = [
  {
    id: 1,
    name: "Colony Rim",
    sky: ["#07101c", "#0e2744", "#16385c"],
    star: "#d7f4ff",
    decor: "lights",
    musicShift: 0,
    waves: [
      grid(2, 4, ["drifter"], { hold: 8.5, amp: 20 }),
      { pattern: "swoop", count: 7, kinds: ["darter"], speed: 130 },
      grid(3, 4, ["drifter", "drifter", "spitter"], { dive: true, hold: 10, amp: 30 }),
      { pattern: "pincer", count: 8, kinds: ["drifter", "darter"], hold: 9 },
    ],
    boss: { kind: "rim-warden", name: "Rim Warden", hp: 150, color: "#5dffe8", deep: "#0b6e78", r: 50 },
  },
  {
    id: 2,
    name: "Dust Veil",
    sky: ["#120818", "#2a1244", "#4a2068"],
    star: "#f0d8ff",
    decor: "dust",
    musicShift: 2,
    waves: [
      { pattern: "vdive", count: 7, kinds: ["darter"], hold: 7.5 },
      grid(3, 5, ["spitter", "drifter"], { dive: true, hold: 10, amp: 34 }),
      { pattern: "spiral", count: 10, kinds: ["drifter", "spitter"] },
      { pattern: "cascade", count: 9, kinds: ["darter"], speed: 130 },
      { pattern: "pincer", count: 10, kinds: ["spitter", "darter"], hold: 9.5 },
    ],
    boss: { kind: "veil-matron", name: "Veil Matron", hp: 210, color: "#d7b0ff", deep: "#6a3e9a", r: 48 },
  },
  {
    id: 3,
    name: "Asteroid Shear",
    sky: ["#140e0a", "#3a2414", "#6a3a18"],
    star: "#ffe0b8",
    decor: "dust",
    hazard: "asteroids",
    musicShift: -2,
    waves: [
      grid(2, 4, ["bulwark", "drifter"], { hold: 9, amp: 24 }),
      { pattern: "swoop", count: 8, kinds: ["darter"], speed: 150 },
      { pattern: "pincer", count: 10, kinds: ["drifter", "spitter", "bulwark"], hold: 10 },
      { pattern: "cascade", count: 8, kinds: ["spitter", "darter"], speed: 140 },
    ],
    boss: { kind: "shear-grazer", name: "Shear Grazer", hp: 270, color: "#ffb15a", deep: "#8a4a12", r: 52 },
  },
  {
    id: 4,
    name: "Gloom Trench",
    sky: ["#041410", "#083028", "#0c4038"],
    star: "#c8ffe8",
    decor: "fog",
    musicShift: 3,
    waves: [
      { pattern: "spiral", count: 8, kinds: ["spitter"] },
      grid(3, 4, ["drifter", "splitter", "spitter"], { dive: true, hold: 10.5, amp: 36 }),
      { pattern: "vdive", count: 9, kinds: ["darter", "splitter"], hold: 7.2 },
      { pattern: "orbit", count: 8, kinds: ["splitter", "spitter"], hold: 10 },
      { pattern: "cascade", count: 10, kinds: ["darter", "drifter", "spitter"], speed: 150 },
    ],
    boss: { kind: "trench-maw", name: "Trench Maw", hp: 320, color: "#5dffa6", deep: "#0d6a48", r: 46 },
  },
  {
    id: 5,
    name: "Crystal Drift",
    sky: ["#071018", "#123044", "#1c5878"],
    star: "#eafbff",
    decor: "shards",
    musicShift: 5,
    waves: [
      { pattern: "swoop", count: 11, kinds: ["darter"], speed: 175 },
      { pattern: "orbit", count: 10, kinds: ["spitter", "darter"], hold: 10 },
      { pattern: "pincer", count: 8, kinds: ["bulwark", "spitter"], hold: 9 },
      grid(3, 5, ["splitter", "spitter", "darter"], { dive: true, hold: 10, amp: 40 }),
      { pattern: "spiral", count: 12, kinds: ["splitter", "drifter"] },
    ],
    boss: { kind: "prism-regent", name: "Prism Regent", hp: 360, color: "#b9f6ff", deep: "#3d7a9a", r: 47 },
  },
  {
    id: 6,
    name: "Colony Heart",
    sky: ["#1a0c12", "#3a1824", "#6a3038"],
    star: "#ffe6c8",
    decor: "dome",
    musicShift: -3,
    waves: [
      grid(3, 5, ["drifter", "spitter", "splitter"], { dive: true, hold: 10, amp: 38 }),
      { pattern: "pincer", count: 12, kinds: ["darter", "spitter"], hold: 9.5 },
      { pattern: "orbit", count: 10, kinds: ["splitter", "bulwark"], hold: 10 },
      { pattern: "cascade", count: 12, kinds: ["darter", "spitter"], speed: 165 },
      { pattern: "vdive", count: 9, kinds: ["bulwark", "splitter", "spitter"], hold: 7.4 },
    ],
    boss: { kind: "heart-sovereign", name: "Heart Sovereign", hp: 440, color: "#ffd0a8", deep: "#c45a78", r: 56 },
  },
];

export function multiplierFor(combo) {
  if (combo >= 28) return 8;
  if (combo >= 18) return 5;
  if (combo >= 10) return 4;
  if (combo >= 5) return 3;
  if (combo >= 2) return 2;
  return 1;
}
