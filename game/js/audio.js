/** Original WebAudio score and effects for Orbit Pop. No samples. */

const midiToHz = (m) => 440 * 2 ** ((m - 69) / 12);

/** Eighth-note lead offsets. Rests are null. Bass offsets play every 4 steps. */
const TRACKS = {
  title: {
    bpm: 76,
    root: 58,
    lead: [0, 4, 7, 9, 7, 4, 2, 0, 7, 9, 12, 9, 7, 4, 7, 2, 0, -1, -3, -1, 0, 4, 7, 4, 2, 0, -3, -1, 0, null, null, null],
    bass: [-12, -12, -17, -17, -12, -12, -19, -15],
    drum: "soft",
  },
  play: {
    bpm: 124,
    root: 62,
    lead: [0, 3, 7, 3, 5, 3, 0, -2, 0, 3, 7, 10, 7, 5, 3, 0, -2, 0, 3, 5, 7, 5, 3, 0, 7, 10, 12, 10, 7, 3, 0, 3],
    bass: [-24, -24, -17, -20, -24, -19, -17, -22],
    drum: "drive",
  },
  boss: {
    bpm: 138,
    root: 64,
    lead: [0, 1, 0, 5, 1, 0, 6, 5, 0, 1, 8, 6, 5, 1, 0, 1, 0, 6, 5, 1, 0, -1, 0, 5, 8, 6, 5, 3, 1, 0, 1, 0],
    bass: [-24, -19, -12, -18, -24, -17, -13, -18],
    drum: "drive",
  },
};

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let sfxGain = null;
  let muted = false;
  let started = false;
  let trackName = "title";
  let shift = 0;
  let step = 0;
  let nextAt = 0;

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.85;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      sfxGain = ctx.createGain();
      sfxGain.gain.value = 0.42;
      sfxGain.connect(master);
    } catch {
      ctx = null;
      return null;
    }
    return ctx;
  }

  function unlock() {
    const ac = ensure();
    if (!ac) return;
    if (ac.state === "suspended") ac.resume();
    if (!started) {
      started = true;
      const osc = ac.createOscillator();
      const g = ac.createGain();
      g.gain.value = 0.0001;
      osc.connect(g);
      g.connect(master);
      osc.start();
      osc.stop(ac.currentTime + 0.02);
      nextAt = ac.currentTime + 0.08;
    }
  }

  function tone(time, freq, dur, type, gain, dest) {
    if (!ctx || !freq || gain <= 0) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), time + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  function noise(time, dur, freq, q, gain, type = "lowpass") {
    if (!ctx) return;
    const frames = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, frames, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, time);
    filter.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(sfxGain);
    src.start(time);
    src.stop(time + dur);
  }

  function scheduleStep(when) {
    const track = TRACKS[trackName] || TRACKS.title;
    const i = step % track.lead.length;
    const lead = track.lead[i];
    if (lead != null) {
      tone(when, midiToHz(track.root + shift + lead), trackName === "boss" ? 0.16 : 0.22, "triangle", trackName === "title" ? 0.07 : 0.055, musicGain);
      if (trackName !== "title" && i % 2 === 0) {
        tone(when, midiToHz(track.root + shift + lead + 12), 0.08, "square", 0.018, musicGain);
      }
    }
    if (i % 4 === 0) {
      const bass = track.bass[(i / 4) % track.bass.length];
      tone(when, midiToHz(track.root + shift + bass), 0.42, "sine", 0.09, musicGain);
    }
    if (track.drum === "drive") {
      if (i % 4 === 0) noise(when, 0.09, 180, 0.7, 0.16);
      else if (i % 2 === 0) noise(when, 0.03, 2400, 0.4, 0.03, "highpass");
    } else if (i % 4 === 0) {
      tone(when, midiToHz(track.root + shift + 12), 0.35, "sine", 0.03, musicGain);
    }
    const stepDur = 60 / track.bpm / 2;
    step += 1;
    return when + stepDur;
  }

  function tick() {
    const ac = ctx;
    if (!started || !ac) return;
    if (ac.state === "suspended") return;
    try {
      const horizon = ac.currentTime + 0.28;
      let guard = 0;
      while (nextAt < horizon && guard < 8) {
        nextAt = scheduleStep(nextAt);
        guard += 1;
      }
    } catch {
      /* keep playing even if a note fails to schedule */
    }
  }

  function music(name, semi = 0) {
    if (!TRACKS[name]) name = "title";
    if (name === trackName && semi === shift) return;
    trackName = name;
    shift = semi;
    step = 0;
  }

  function setMuted(value) {
    muted = Boolean(value);
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.85, ctx.currentTime, 0.03);
  }

  function play(name) {
    const ac = ctx;
    if (!ac || !started) return;
    let t;
    try {
      t = ac.currentTime;
    } catch {
      return;
    }
    if (name === "shot") {
      tone(t, 740, 0.045, "square", 0.03, sfxGain);
    } else if (name === "hit") {
      tone(t, 320, 0.06, "triangle", 0.05, sfxGain);
      noise(t, 0.05, 900, 0.5, 0.05);
    } else if (name === "boom") {
      noise(t, 0.22, 400, 0.6, 0.2);
      tone(t, 140, 0.2, "sine", 0.08, sfxGain);
    } else if (name === "hurt") {
      tone(t, 180, 0.22, "sawtooth", 0.07, sfxGain);
      tone(t, 90, 0.28, "sine", 0.08, sfxGain);
    } else if (name === "power") {
      tone(t, 523, 0.08, "triangle", 0.07, sfxGain);
      tone(t + 0.07, 659, 0.08, "triangle", 0.07, sfxGain);
      tone(t + 0.14, 784, 0.14, "triangle", 0.07, sfxGain);
    } else if (name === "crystal") {
      tone(t, 1320, 0.06, "sine", 0.04, sfxGain);
    } else if (name === "bomb") {
      noise(t, 0.45, 220, 0.5, 0.28);
      tone(t, 90, 0.4, "sine", 0.1, sfxGain);
    } else if (name === "bombup") {
      tone(t, 660, 0.07, "square", 0.05, sfxGain);
      tone(t + 0.08, 990, 0.12, "square", 0.05, sfxGain);
    } else if (name === "overheat") {
      tone(t, 140, 0.18, "square", 0.06, sfxGain);
      tone(t + 0.06, 110, 0.16, "square", 0.05, sfxGain);
    } else if (name === "shield") {
      tone(t, 880, 0.1, "sine", 0.06, sfxGain);
    } else if (name === "ui") {
      tone(t, 620, 0.05, "sine", 0.05, sfxGain);
    } else if (name === "deny") {
      tone(t, 180, 0.08, "square", 0.04, sfxGain);
    } else if (name === "bossin") {
      tone(t, 110, 0.4, "sawtooth", 0.06, sfxGain);
      tone(t + 0.12, 164, 0.35, "triangle", 0.05, sfxGain);
    } else if (name === "phase") {
      tone(t, 440, 0.08, "square", 0.05, sfxGain);
      tone(t + 0.09, 330, 0.12, "square", 0.05, sfxGain);
    } else if (name === "clear") {
      [523, 659, 784, 1046].forEach((f, i) => tone(t + i * 0.09, f, 0.16, "triangle", 0.07, sfxGain));
    } else if (name === "win") {
      [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(t + i * 0.11, f, 0.2, "triangle", 0.07, sfxGain));
    } else if (name === "over") {
      tone(t, 311, 0.2, "triangle", 0.06, sfxGain);
      tone(t + 0.16, 233, 0.28, "triangle", 0.06, sfxGain);
      tone(t + 0.34, 174, 0.36, "sine", 0.07, sfxGain);
    }
  }

  return {
    unlock,
    tick,
    music,
    play,
    setMuted,
    get muted() {
      return muted;
    },
  };
}
