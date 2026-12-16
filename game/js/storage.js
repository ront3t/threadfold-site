/** Local best score, unlocked stage, and mute. */

const KEY = "orbit-pop-save-v1";

const DEFAULTS = { highScore: 0, unlocked: 1, mute: false };

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const data = JSON.parse(raw);
    const unlocked = Math.min(6, Math.max(1, Number(data.unlocked) || 1));
    const highScore = Math.max(0, Math.floor(Number(data.highScore) || 0));
    return { highScore, unlocked, mute: Boolean(data.mute) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function writeSave(partial) {
  const next = { ...loadSave(), ...partial };
  next.unlocked = Math.min(6, Math.max(1, next.unlocked | 0));
  next.highScore = Math.max(0, Math.floor(next.highScore || 0));
  next.mute = Boolean(next.mute);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* private mode or full storage */
  }
  return next;
}

export function noteScore(score) {
  const save = loadSave();
  if (score > save.highScore) return writeSave({ highScore: Math.floor(score) });
  return save;
}

export function noteUnlock(stageNumber) {
  const save = loadSave();
  const unlocked = Math.max(save.unlocked, Math.min(6, stageNumber));
  if (unlocked !== save.unlocked) return writeSave({ unlocked });
  return save;
}
