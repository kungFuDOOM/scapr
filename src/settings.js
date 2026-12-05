// Player settings that persist in localStorage. The UI toggle comes later.
import './storage.js'; // migrates old keys before the read below
const KEY = 'scaper.drawDistance';

/** `fog` is FogExp2 density; `cull` is how far from the player chunks stay drawn. */
export const DRAW_DISTANCES = {
  low: { fog: 0.0165, cull: 44 },
  medium: { fog: 0.0112, cull: 62 },
  high: { fog: 0.0085, cull: 92 },
};
const FALLBACK = 'medium';

function load() {
  try {
    const saved = localStorage.getItem(KEY);
    return Object.hasOwn(DRAW_DISTANCES, saved) ? saved : FALLBACK;
  } catch {
    return FALLBACK; // storage can be unavailable in private modes
  }
}

let level = load();
const listeners = [];

export const getDrawDistance = () => level;
export const drawDistance = () => DRAW_DISTANCES[level];
export const onDrawDistance = (fn) => listeners.push(fn);

export function setDrawDistance(next) {
  if (!Object.hasOwn(DRAW_DISTANCES, next)) return false;
  level = next;
  try {
    localStorage.setItem(KEY, next);
  } catch { /* keep the setting for this session only */ }
  listeners.forEach((fn) => fn(next));
  return true;
}
