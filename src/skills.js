// Skill XP and levels. Pure logic.
export const MAX_LEVEL = 99;

export const SKILLS = [
  { id: 'woodcutting', name: 'Woodcutting', icon: '🪓', active: true },
  { id: 'mining', name: 'Mining', icon: '⛏️', active: true },
  { id: 'fishing', name: 'Fishing', icon: '🎣', active: false },
  { id: 'cooking', name: 'Cooking', icon: '🍳', active: false },
  { id: 'coding', name: 'Coding', icon: '💻', active: false },
  { id: 'trading', name: 'Trading', icon: '🤝', active: false },
];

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
  const xp = Object.fromEntries(SKILLS.map((s) => [s.id, 0]));
  const listeners = [];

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
    listeners.forEach((fn) => fn(id));
    return after > before ? after : null;
  }

  return {
    get,
    addXp,
    total: () => SKILLS.reduce((sum, s) => sum + levelForXp(xp[s.id]), 0),
    onChange: (fn) => listeners.push(fn),
  };
}
