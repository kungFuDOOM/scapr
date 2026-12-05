// The draw-distance setting, saved locally. Its buttons are in settingsPanel.js.
import './storage.js'; // migrates old keys before the read below
const KEY = 'scaper.drawDistance';

/** `fog` is FogExp2 density; `cull` is how far from the player chunks stay drawn. */
export const DRAW_DISTANCES = {
  low: { fog: 0.0165, cull: 44 },
  medium: { fog: 0.0112, cull: 62 },
  high: { fog: 0.0085, cull: 92 },
};

/** What a player who has never chosen gets: medium, or low on a weak phone. */
export function defaultDrawDistance() {
  const touch = window.matchMedia('(pointer: coarse)').matches;
  // `deviceMemory` (GB) is not offered everywhere; assume plenty where it isn't.
  const weak = (navigator.hardwareConcurrency ?? 8) <= 4 || (navigator.deviceMemory ?? 8) <= 3;
  return touch && weak ? 'low' : 'medium';
}

function load() {
  try {
    const saved = localStorage.getItem(KEY);
    return Object.hasOwn(DRAW_DISTANCES, saved) ? saved : defaultDrawDistance();
  } catch {
    return defaultDrawDistance(); // storage can be unavailable in private modes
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
