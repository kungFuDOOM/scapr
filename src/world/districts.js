// District plan and fixed world data. Pure data, so the minimap, banners, NPCs
// and node placement can all read from it. Units are walk-grid tiles; +x is
// east, +z is south.

export const WORLD = { x0: -60, z0: -52, x1: 60, z1: 52 };

/**
 * Bounds never overlap. The north-west corner (west of Market Square, north of
 * Quarry Yard) belongs to no district: it is solid city blocks.
 */
export const DISTRICTS = [
  {
    id: 'downtown', name: 'Downtown Core', subtitle: 'Neon storefronts and the old fountain',
    skills: [], color: '#c39a86', bounds: { x0: -22, z0: -22, x1: 22, z1: 22 },
  },
  {
    id: 'harbor', name: 'Harbor Row', subtitle: 'Salt air, long piers and restless water',
    skills: ['fishing', 'cooking'], color: '#4f8fa8', bounds: { x0: -22, z0: 22, x1: 60, z1: 52 },
  },
  {
    id: 'park', name: 'Mill Park', subtitle: 'Open lawns and the old timber edge',
    skills: ['woodcutting'], color: '#668a60', bounds: { x0: 22, z0: -52, x1: 60, z1: 22 },
  },
  {
    id: 'quarry', name: 'Quarry Yard', subtitle: 'Cut stone, raw ore and half-built towers',
    skills: ['mining'], color: '#b08a66', bounds: { x0: -60, z0: -22, x1: -22, z1: 52 },
  },
  {
    id: 'market', name: 'Market Square', subtitle: 'Stalls, savings and the trading floor',
    skills: ['trading'], color: '#b5a3b8', bounds: { x0: -30, z0: -52, x1: 22, z1: -22 },
  },
];

export const DISTRICT_BY_ID = Object.fromEntries(DISTRICTS.map((d) => [d.id, d]));

const within = (b, x, z, inset) => x >= b.x0 + inset && x < b.x1 - inset && z >= b.z0 + inset && z < b.z1 - inset;

/** The district holding (x, z), at least `inset` tiles inside it, or null. */
export function districtAt(x, z, inset = 0) {
  for (const d of DISTRICTS) if (within(d.bounds, x, z, inset)) return d;
  return null;
}

export const OUTSKIRTS = { x0: -60, z0: -52, x1: -30, z1: -22 };

// ---------------------------------------------------------------- Harbor Row

export const WATER = { x0: -22, z0: 34, y: -0.42 }; // everything south and east of this corner
export const PIERS = [
  // walkable decks over the water
  { x0: 6, z0: 34, x1: 10, z1: 45 }, // main pier
  { x0: -2, z0: 45, x1: 19, z1: 48 }, // its cross head
  { x0: 28, z0: 34, x1: 31, z1: 40 }, // east gangway
  { x0: 28, z0: 40, x1: 45, z1: 43 }, // east boardwalk
];
export const onPier = (x, z) => PIERS.some((p) => x > p.x0 && x < p.x1 && z > p.z0 && z < p.z1);
export const isWater = (x, z) => x > WATER.x0 && z > WATER.z0 && !onPier(x, z);

/** `x, z` is the water tile the line goes into; `stand` is the deck tile beside it. */
export const FISHING_SPOTS = [
  { x: -2.5, z: 46.5, stand: { x: -1.5, z: 46.5 } },
  { x: 2.5, z: 48.5, stand: { x: 2.5, z: 47.5 } },
  { x: 12.5, z: 48.5, stand: { x: 12.5, z: 47.5 } },
  { x: 19.5, z: 46.5, stand: { x: 18.5, z: 46.5 } },
  { x: 5.5, z: 39.5, stand: { x: 6.5, z: 39.5 } },
  { x: 33.5, z: 43.5, stand: { x: 33.5, z: 42.5 } },
  { x: 39.5, z: 39.5, stand: { x: 39.5, z: 40.5 } },
  { x: 45.5, z: 41.5, stand: { x: 44.5, z: 41.5 } },
].map((s, k) => ({ id: `fish-${k}`, type: 'fishing', district: 'harbor', ...s }));

// ------------------------------------------------- gathering spots (chunk 2)

export const TREE_TYPES = {
  tree: { name: 'Tree' },
  oak: { name: 'Oak' },
  pine: { name: 'Tall pine' },
  golden: { name: 'Golden tree' },
};
export const ROCK_TYPES = {
  stone: { name: 'Grey stone' },
  copper: { name: 'Copper rock' },
  iron: { name: 'Iron rock' },
  silver: { name: 'Silver crystal' },
};

const spots = (district, type, list) => list.map(([x, z], k) => ({ id: `${district}-${type}-${k}`, type, district, x, z }));

/** Mill Park trees, at tile centres. */
export const TREE_SPOTS = [
  ...spots('park', 'tree', [
    [27.5, 7.5], [30.5, 10.5], [26.5, 18.5], [33.5, 19.5], [29.5, -11.5], [33.5, -14.5],
    [27.5, -18.5], [38.5, 6.5], [35.5, -10.5], [26.5, -27.5],
  ]),
  ...spots('park', 'oak', [
    [44.5, 6.5], [48.5, 9.5], [45.5, 13.5], [51.5, 5.5], [53.5, 12.5], [49.5, 18.5], [56.5, 8.5], [42.5, 19.5],
  ]),
  ...spots('park', 'pine', [
    [36.5, -27.5], [40.5, -30.5], [44.5, -26.5], [48.5, -33.5], [52.5, -28.5], [39.5, -37.5],
    [45.5, -41.5], [55.5, -36.5], [51.5, -44.5], [35.5, -44.5], [56.5, -22.5],
  ]),
  ...spots('park', 'golden', [[56.5, -48.5], [42.5, -48.5], [57.5, -14.5]]),
];

/** Quarry Yard rocks, at tile centres. */
export const ROCK_SPOTS = [
  ...spots('quarry', 'stone', [
    [-32.5, 8.5], [-35.5, 11.5], [-31.5, 13.5], [-37.5, 7.5], [-34.5, 16.5], [-29.5, 18.5], [-28.5, 9.5],
  ]),
  ...spots('quarry', 'copper', [[-43.5, 13.5], [-46.5, 16.5], [-42.5, 19.5], [-49.5, 12.5], [-45.5, 22.5], [-40.5, 10.5]]),
  ...spots('quarry', 'iron', [[-50.5, 28.5], [-53.5, 31.5], [-47.5, 32.5], [-52.5, 36.5], [-44.5, 29.5], [-49.5, 39.5]]),
  ...spots('quarry', 'silver', [[-54.5, 44.5], [-50.5, 46.5], [-55.5, 40.5]]),
];

// ------------------------------------------------------------- Market Square

export const BANK = {
  x0: 3, z0: -48, w: 13, d: 8,
  /** Walkable tile in front of the doors; chunk 5 opens the bank from here. */
  entrance: { x: 9.5, z: -38.5 },
};
export const EXCHANGE = {
  x0: -26, z0: -48, w: 13, d: 8,
  entrance: { x: -19.5, z: -38.5 },
};
