// Skill XP and levels, saved between visits.
import { read, write } from './storage.js';

const KEY = 'scaper.skills';
export const MAX_LEVEL = 99;

export const SKILLS = [
  { id: 'woodcutting', name: 'Woodcutting', active: true },
  { id: 'mining', name: 'Mining', active: true },
  { id: 'fishing', name: 'Fishing', active: true },
  { id: 'cooking', name: 'Cooking', active: true },
  { id: 'fitness', name: 'Fitness', active: true },
  { id: 'driving', name: 'Driving', active: true },
  { id: 'crafting', name: 'Crafting', active: true },
  { id: 'trading', name: 'Trading', active: true },
  { id: 'hacking', name: 'Hacking', active: true },
];
export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

// XP_TABLE[L] is the total XP needed for level L. Each step costs about
// 9.5% more than the last, plus a small linear term to pace early levels.
const XP_TABLE = [0, 0];
for (let level = 1; level < MAX_LEVEL; level++) {
  XP_TABLE.push(XP_TABLE[level] + Math.floor(60 * 1.095 ** (level - 1) + 18 * level));
}

export const xpForLevel = (level) => XP_TABLE[Math.min(MAX_LEVEL, Math.max(1, level))];

export function levelForXp(xp) {
  let level = 1;
  while (level < MAX_LEVEL && xp >= XP_TABLE[level + 1]) level++;
  return level;
}

export function createSkills() {
  const saved = read(KEY);
  const xp = Object.fromEntries(SKILLS.map((s) => {
    const raw = s.id === 'hacking' && !Number.isFinite(saved?.hacking) ? saved?.coding : saved?.[s.id];
    return [s.id, Number.isFinite(raw) ? Math.max(0, raw) : 0];
  }));
  const listeners = [];

  function changed(id) {
    write(KEY, xp);
    listeners.forEach((fn) => fn(id));
  }

  function get(id) {
    const level = levelForXp(xp[id]);
    const floor = xpForLevel(level);
    const next = xpForLevel(level + 1);
    return {
      xp: xp[id],
      level,
      toNext: level >= MAX_LEVEL ? 0 : next - xp[id],
      progress: level >= MAX_LEVEL ? 1 : (xp[id] - floor) / (next - floor),
    };
  }

  /** Adds XP; returns the new level if it went up, otherwise null. */
  function addXp(id, amount) {
    const before = levelForXp(xp[id]);
    xp[id] += amount;
    const after = levelForXp(xp[id]);
    changed(id);
    return after > before ? after : null;
  }

  /** Jump to the start of a level (for tests). */
  function setLevel(id, level) {
    if (!Object.hasOwn(xp, id)) return false;
    xp[id] = xpForLevel(Math.floor(level) || 1);
    changed(id);
    return true;
  }

  return {
    get,
    level: (id) => levelForXp(xp[id] ?? 0),
    addXp,
    setLevel,
    total: () => SKILLS.reduce((sum, s) => sum + levelForXp(xp[s.id]), 0),
    onChange: (fn) => listeners.push(fn),
  };
}
