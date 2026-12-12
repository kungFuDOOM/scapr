// 24-skill Old School RuneScape-structured modern city progression system.
// Uses the exact OSRS XP formula, level cap 99, XP cap 200,000,000,
// starting Hitpoints level 10, max total level 2,376, and safe save migration.
import { read, write } from './storage.js';

const KEY = 'scaper.skills';
export const MAX_LEVEL = 99;
export const MAX_XP = 200_000_000;

// Ordered in the classic 3-column × 8-row OSRS skills grid:
// Row 1: Attack | Hitpoints | Mining
// Row 2: Strength | Parkour* | Smithing
// Row 3: Defence | Pharmacy* | Fishing
// Row 4: Marksmanship | Thieving* | Cooking
// Row 5: Focus | Crafting | Firemaking
// Row 6: Hacking | Gunsmithing* | Woodcutting
// Row 7: Chemistry | Bounty Hunting* | Farming*
// Row 8: Construction* | Hunter* | Boating*
// (15 Free skills + 9 Members skills = 24 skills total)
export const SKILLS = [
  // Row 1
  { id: 'attack', name: 'Attack', category: 'combat', members: false, desc: 'Close-quarters sparring accuracy at the Gym & street courts.' },
  { id: 'hitpoints', name: 'Hitpoints', category: 'combat', members: false, startLevel: 10, desc: 'Endurance and stamina. Starts at level 10.' },
  { id: 'mining', name: 'Mining', category: 'gathering', members: false, desc: 'Extract stone, copper, iron, and silver ore from Quarry Yard.' },
  // Row 2
  { id: 'strength', name: 'Strength', category: 'combat', members: false, desc: 'Raw athletic power trained at the Gym, Fitness Track, and heavy hauling.' },
  { id: 'parkour', name: 'Parkour', category: 'members', members: true, desc: 'Members: Rooftop agility courses and city shortcuts.' },
  { id: 'smithing', name: 'Smithing', category: 'artisan', members: false, desc: 'Forge bars, plates, and precision tools at Ironworks Foundry.' },
  // Row 3
  { id: 'defence', name: 'Defence', category: 'combat', members: false, desc: 'Defensive drills, composure, and evading Metro Patrol.' },
  { id: 'pharmacy', name: 'Pharmacy', category: 'members', members: true, desc: 'Members: Mix recovery meds, tonics, and high-grade energy drinks.' },
  { id: 'fishing', name: 'Fishing', category: 'gathering', members: false, desc: 'Cast lines along Harbor Row and East Cargo Docks.' },
  // Row 4
  { id: 'marksmanship', name: 'Marksmanship', category: 'combat', members: false, desc: 'Precision target range practice and tagger drills.' },
  { id: 'thieving', name: 'Thieving', category: 'members', members: true, desc: 'Members: Pickpocket marks, raid market stalls, and crack safes (raises Heat).' },
  { id: 'cooking', name: 'Cooking', category: 'artisan', members: false, desc: 'Grill harbor catch, brew espresso, and prep street tacos.' },
  // Row 5
  { id: 'focus', name: 'Focus', category: 'combat', members: false, desc: 'Temporary city buffs drained over time; trained by driving and discipline.' },
  { id: 'crafting', name: 'Crafting', category: 'artisan', members: false, desc: 'Build skate decks, street synths, gear, and trade goods.' },
  { id: 'firemaking', name: 'Firemaking', category: 'artisan', members: false, desc: 'Light harbor burn-barrels and street grills using timber.' },
  // Row 6
  { id: 'hacking', name: 'Hacking', category: 'combat', members: false, desc: 'Cast city hacks (EMP, Door Bypass, Camera Loop) and crack terminals.' },
  { id: 'gunsmithing', name: 'Gunsmithing', category: 'members', members: true, desc: 'Members: Assemble and tune custom range & tagger hardware.' },
  { id: 'woodcutting', name: 'Woodcutting', category: 'gathering', members: false, desc: 'Chop street trees, oaks, pines, and goldleaf timber.' },
  // Row 7
  { id: 'chemistry', name: 'Chemistry', category: 'artisan', members: false, desc: 'Synthesize Hack Charges, EMP cells, and signal scramblers.' },
  { id: 'bounty_hunting', name: 'Bounty Hunting', category: 'members', members: true, desc: 'Members: Take assigned city bounty contracts from the Bounty Board.' },
  { id: 'farming', name: 'Farming', category: 'members', members: true, desc: 'Members: Cultivate rooftop gardens for herbs, beans, and spices.' },
  // Row 8
  { id: 'construction', name: 'Construction', category: 'members', members: true, desc: 'Members: Build and upgrade your own city apartment.' },
  { id: 'hunter', name: 'Hunter', category: 'members', members: true, desc: 'Members: Track rogue delivery drones and urban wildlife tags.' },
  { id: 'boating', name: 'Boating', category: 'members', members: true, desc: 'Members: Pilot harbor boats and coastal shipping routes.' },
];

export const SKILL_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s]));
export const FREE_SKILLS = SKILLS.filter((s) => !s.members);
export const MEMBER_SKILLS = SKILLS.filter((s) => s.members);
export const MAX_TOTAL_LEVEL = SKILLS.length * MAX_LEVEL; // 24 * 99 = 2376

// Exact Old School RuneScape XP table:
// points(L) = sum_{i=1}^{L-1} floor(i + 300 * 2^(i / 7))
// xpForLevel(L) = floor(points(L) / 4)
const XP_TABLE = [0, 0];
let points = 0;
for (let level = 1; level < MAX_LEVEL; level++) {
  points += Math.floor(level + 300 * Math.pow(2, level / 7));
  XP_TABLE.push(Math.floor(points / 4));
}

export const HITPOINTS_START_XP = XP_TABLE[10]; // 1,154 XP

export function xpForLevel(level) {
  const clamped = Math.min(MAX_LEVEL, Math.max(1, Math.floor(Number(level) || 1)));
  return XP_TABLE[clamped];
}

export function levelForXp(xp) {
  const safe = Number.isFinite(xp) ? Math.max(0, Math.min(MAX_XP, xp)) : 0;
  let lo = 1;
  let hi = MAX_LEVEL;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (safe >= XP_TABLE[mid]) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/**
 * Pure migration from legacy Scaper saves (3-skill or 9-skill formats) into the
 * 24-skill OSRS structure without losing any earned XP.
 */
export function migrateSavedSkills(saved) {
  const xp = {};
  for (const s of SKILLS) {
    const minStart = s.startLevel ? xpForLevel(s.startLevel) : 0;
    const raw = saved?.[s.id];
    const val = Number.isFinite(raw) ? Math.max(minStart, Math.min(MAX_XP, raw)) : minStart;
    xp[s.id] = val;
  }

  // Only fold legacy removed skill IDs once (guard with _v24 flag so reloads never double-count)
  if (saved && !saved._v24) {
    const addLegacy = (fromKey, toKey) => {
      const amount = Number(saved[fromKey]);
      if (Number.isFinite(amount) && amount > 0 && Object.hasOwn(xp, toKey)) {
        xp[toKey] = Math.min(MAX_XP, xp[toKey] + amount);
      }
    };
    // Avoid double-migrating `coding` if `hacking` already had migrated XP from an intermediate save
    if (!Number.isFinite(saved.hacking) || saved.hacking === 0) {
      addLegacy('coding', 'hacking');
    }
    addLegacy('fitness', 'strength');
    addLegacy('driving', 'focus');
    addLegacy('trading', 'crafting');
  }

  return xp;
}

/** Pure total level calculator across all 24 skills (always >= 33, max 2376). */
export function computeTotalLevel(xpMap) {
  let sum = 0;
  for (const s of SKILLS) {
    const minStart = s.startLevel ? xpForLevel(s.startLevel) : 0;
    const raw = xpMap?.[s.id];
    const val = Number.isFinite(raw) ? Math.max(minStart, raw) : minStart;
    sum += levelForXp(val);
  }
  return sum;
}

/** Pure total XP calculator across all 24 skills. */
export function computeTotalXp(xpMap) {
  let sum = 0;
  for (const s of SKILLS) {
    const raw = xpMap?.[s.id];
    if (Number.isFinite(raw) && raw > 0) sum += Math.min(MAX_XP, raw);
  }
  return Math.floor(sum);
}

/** Remap any legacy skill ID string passed at runtime into its new 24-skill ID. */
export function resolveSkillId(id) {
  if (SKILL_BY_ID[id]) return id;
  if (id === 'coding') return 'hacking';
  if (id === 'fitness') return 'strength';
  if (id === 'driving') return 'focus';
  if (id === 'trading') return 'crafting';
  return null;
}

export function createSkills({ persist = true, initial = null, isMember = () => false } = {}) {
  const saved = initial ?? (persist ? read(KEY) : null);
  const xp = migrateSavedSkills(saved);
  const listeners = [];

  if (persist && saved && !saved._v24) {
    write(KEY, { ...xp, _v24: true });
  }

  function save() {
    if (persist) write(KEY, { ...xp, _v24: true });
  }

  function changed(id) {
    save();
    listeners.forEach((fn) => fn(id));
  }

  function isLocked(id) {
    const meta = SKILL_BY_ID[resolveSkillId(id)];
    if (!meta) return false;
    return Boolean(meta.members && !isMember());
  }

  function get(rawId) {
    const id = resolveSkillId(rawId);
    if (!id) return { xp: 0, level: 1, toNext: XP_TABLE[2], progress: 0, maxXp: MAX_XP, locked: false };
    const curXp = xp[id];
    const level = levelForXp(curXp);
    const floor = xpForLevel(level);
    const next = xpForLevel(level + 1);
    return {
      xp: curXp,
      level,
      toNext: level >= MAX_LEVEL ? 0 : Math.max(0, next - curXp),
      progress: level >= MAX_LEVEL ? 1 : (curXp - floor) / Math.max(1, next - floor),
      maxXp: MAX_XP,
      locked: isLocked(id),
    };
  }

  /** Adds XP up to 200,000,000; returns the new level if it went up (<= 99), otherwise null. */
  function addXp(rawId, amount) {
    const id = resolveSkillId(rawId);
    if (!id || !(amount > 0)) return null;
    if (isLocked(id)) return null;
    const before = levelForXp(xp[id]);
    xp[id] = Math.min(MAX_XP, xp[id] + Math.round(amount));
    const after = levelForXp(xp[id]);
    changed(id);
    return after > before ? after : null;
  }

  /** Jump to the start of a level (for tests). */
  function setLevel(rawId, level) {
    const id = resolveSkillId(rawId);
    if (!id || !Object.hasOwn(xp, id)) return false;
    const minLv = SKILL_BY_ID[id]?.startLevel ?? 1;
    const target = Math.min(MAX_LEVEL, Math.max(minLv, Math.floor(level) || 1));
    xp[id] = xpForLevel(target);
    changed(id);
    return true;
  }

  /** Set raw XP directly (up to 200M, for tests). */
  function setXp(rawId, value) {
    const id = resolveSkillId(rawId);
    if (!id || !Object.hasOwn(xp, id)) return false;
    const minXp = SKILL_BY_ID[id]?.startLevel ? xpForLevel(SKILL_BY_ID[id].startLevel) : 0;
    xp[id] = Math.max(minXp, Math.min(MAX_XP, Math.floor(Number(value) || 0)));
    changed(id);
    return true;
  }

  return {
    get,
    level: (id) => get(id).level,
    xpOf: (id) => get(id).xp,
    isLocked,
    addXp,
    setLevel,
    setXp,
    total: () => computeTotalLevel(xp),
    totalXp: () => computeTotalXp(xp),
    onChange: (fn) => listeners.push(fn),
  };
}
