// Data for everything that can be gathered from. A node's `type` is a key of
// NODE_TYPES. Pure data, so the world, the gather loop, the minimap and quests
// can share it.

/** Seconds between success rolls while gathering: three swings of the arm. */
export const TICK = 2.4;

export const GROUPS = {
  tree: { skill: 'woodcutting', verb: 'Chopping', act: 'chop this', start: 'You swing your axe at the' },
  rock: { skill: 'mining', verb: 'Mining', act: 'mine this', start: 'You swing your pickaxe at the' },
  fishing: { skill: 'fishing', verb: 'Fishing', act: 'fish here', start: 'You start fishing the' },
};

/**
 * level: required; chance: success per tick is base + perLevel * (levels above
 * the requirement), clamped to [min, max]; deplete: chance that a success uses
 * the node up; respawn: [shortest, longest] seconds.
 */
const node = (group, defaults) => (type, data) => ({ type, group, ...GROUPS[group], ...defaults, ...data });

const tree = node('tree', { tool: 'axe', gone: 'The tree comes down, leaving a stump.' });
const rock = node('rock', { tool: 'pickaxe', gone: 'The rock is worked out for now.' });
const water = node('fishing', { tool: 'rod', gone: 'The fish have moved on.' });

const chance = (base, perLevel, min, max) => ({ base, perLevel, min, max });

export const NODE_TYPES = {
  // ---- woodcutting
  tree: tree('tree', {
    name: 'Tree', level: 1, xp: 25, item: 'logs', message: 'You get some logs.',
    chance: chance(0.55, 0.015, 0.4, 0.95), deplete: 0.3, respawn: [10, 14],
  }),
  oak: tree('oak', {
    name: 'Oak', level: 5, xp: 38, item: 'oak_logs', message: 'You get some oak logs.',
    chance: chance(0.45, 0.014, 0.35, 0.9), deplete: 0.22, respawn: [13, 18],
  }),
  pine: tree('pine', {
    name: 'Tall pine', level: 15, xp: 70, item: 'pine_logs', message: 'You get some pine logs.',
    chance: chance(0.4, 0.012, 0.3, 0.85), deplete: 0.18, respawn: [16, 22],
  }),
  golden: tree('golden', {
    name: 'Golden tree', level: 30, xp: 125, item: 'gold_logs', message: 'You get some goldleaf logs.',
    chance: chance(0.3, 0.01, 0.22, 0.75), deplete: 0.16, respawn: [22, 30],
  }),
  // ---- mining
  stone: rock('stone', {
    name: 'Grey stone', level: 1, xp: 20, item: 'grey_stone', message: 'You get some grey stone.',
    chance: chance(0.6, 0.015, 0.45, 0.95), deplete: 0.35, respawn: [10, 13],
  }),
  copper: rock('copper', {
    name: 'Copper rock', level: 1, xp: 30, item: 'copper_ore', message: 'You get some copper ore.',
    chance: chance(0.48, 0.015, 0.35, 0.92), deplete: 0.45, respawn: [10, 14],
  }),
  iron: rock('iron', {
    name: 'Iron rock', level: 15, xp: 65, item: 'iron_ore', message: 'You get some iron ore.',
    chance: chance(0.4, 0.012, 0.3, 0.85), deplete: 0.4, respawn: [15, 20],
  }),
  silver: rock('silver', {
    name: 'Silver crystal', level: 30, xp: 120, item: 'silver_shard', message: 'You chip off a silver shard.',
    chance: chance(0.3, 0.01, 0.22, 0.75), deplete: 0.35, respawn: [22, 30],
  }),
  // ---- fishing (`tint` colours the ripples)
  minnows: water('minnows', {
    name: 'Minnow shallows', level: 1, xp: 15, item: 'minnows', message: 'You catch some minnows.',
    chance: chance(0.58, 0.015, 0.45, 0.95), deplete: 0.12, respawn: [10, 14], tint: 0x9ff4ee,
  }),
  mackerel: water('mackerel', {
    name: 'Mackerel shoal', level: 10, xp: 45, item: 'mackerel', message: 'You net a mackerel.', tool: 'net',
    chance: chance(0.42, 0.012, 0.32, 0.88), deplete: 0.1, respawn: [12, 18], tint: 0xffd27a,
  }),
  tuna: water('tuna', {
    name: 'Deep-water run', level: 25, xp: 95, item: 'tuna', message: 'You haul in a deep-water tuna.',
    chance: chance(0.3, 0.01, 0.22, 0.78), deplete: 0.1, respawn: [16, 24], tint: 0xd49bff,
  }),
};

export function successChance(def, level) {
  const { base, perLevel, min, max } = def.chance;
  return Math.min(max, Math.max(min, base + perLevel * (level - def.level)));
}
