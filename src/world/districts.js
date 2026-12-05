// District plan and fixed world data. Pure data, so the minimap, banners, NPCs
// and node placement can all read from it. Units are walk-grid tiles; +x is
// east, +z is south.
import { TREES, ROCKS, FOUNTAIN } from './layout.js';

const CHOPPABLE_SHAPES = 10; // entries in flora.js CHOPPABLE

export const WORLD = { x0: -60, z0: -52, x1: 60, z1: 52 };

/**
 * Bounds never overlap. The north-west corner (west of Market Square, north of
 * Quarry Yard) belongs to no district: it is solid city blocks.
 */
export const DISTRICTS = [
  {
    id: 'downtown', name: 'Downtown Core', subtitle: 'Soot brick, cracked pavers, the old fountain',
    skills: [], color: '#8a6e5c', bounds: { x0: -22, z0: -22, x1: 22, z1: 22 },
  },
  {
    id: 'harbor', name: 'Harbor Row', subtitle: 'Salt air, long piers and restless water',
    skills: ['fishing', 'cooking'], color: '#4f6c6c', bounds: { x0: -22, z0: 22, x1: 60, z1: 52 },
  },
  {
    id: 'park', name: 'Mill Park', subtitle: 'Mud tracks, the brick mill and dark timber',
    skills: ['woodcutting'], color: '#535e38', bounds: { x0: 22, z0: -52, x1: 60, z1: 22 },
  },
  {
    id: 'quarry', name: 'Quarry Yard', subtitle: 'Cut stone, raw ore and half-built towers',
    skills: ['mining'], color: '#8c7259', bounds: { x0: -60, z0: -22, x1: -22, z1: 52 },
  },
  {
    id: 'market', name: 'Market Square', subtitle: 'Wet cobbles, patched stalls and the old bank',
    skills: ['trading'], color: '#827a6e', bounds: { x0: -30, z0: -52, x1: 22, z1: -22 },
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

/** Places a fishing spot can be: `x, z` is the water tile, `stand` the deck tile beside it. */
export const FISHING_LOCATIONS = [
  [-2.5, 46.5, -1.5, 46.5], [2.5, 48.5, 2.5, 47.5], [12.5, 48.5, 12.5, 47.5], [19.5, 46.5, 18.5, 46.5],
  [5.5, 39.5, 6.5, 39.5], [33.5, 43.5, 33.5, 42.5], [39.5, 39.5, 39.5, 40.5], [45.5, 41.5, 44.5, 41.5],
  [10.5, 37.5, 9.5, 37.5], [10.5, 42.5, 9.5, 42.5], [0.5, 44.5, 0.5, 45.5], [15.5, 44.5, 15.5, 45.5],
  [7.5, 48.5, 7.5, 47.5], [31.5, 36.5, 30.5, 36.5], [37.5, 43.5, 37.5, 42.5],
].map(([x, z, sx, sz]) => ({ x, z, stand: { x: sx, z: sz } }));

/**
 * Where each fishing spot starts, in the order of the first eight locations. A
 * spot keeps its type but moves when it is fished out.
 */
export const FISHING_SPOTS = [
  'minnows', 'minnows', 'mackerel', 'mackerel', 'minnows', 'mackerel', 'tuna', 'tuna',
].map((type, k) => ({ id: `fish-${k}`, type, district: 'harbor', ...FISHING_LOCATIONS[k] }));

// ------------------------------------------------------------ trees and rocks
// Names, levels and yields for each type are in gather/nodes.js.

const spots = (district, type, list) => list.map(([x, z], k) => ({ id: `${district}-${type}-${k}`, type, district, x, z }));

// Downtown's own trees and rocks come from the city plan. Its trees vary in shape.
const downtownTrees = spots('downtown', 'tree', TREES).map((s, k) => ({ ...s, variant: k % CHOPPABLE_SHAPES }));
const downtownRocks = ROCKS.map(([x, z], k) => ({
  id: `downtown-rock-${k}`, type: k % 2 ? 'stone' : 'copper', district: 'downtown', x, z,
}));

/** Downtown and Mill Park trees, at tile centres. */
export const TREE_SPOTS = [
  ...downtownTrees,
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

/** Downtown and Quarry Yard rocks, at tile centres. */
export const ROCK_SPOTS = [
  ...downtownRocks,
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
/** Market stalls, by their centres; each is 3 by 1 tiles. */
export const STALLS = [
  [-25.5, -33.5], [-20.5, -33.5], [-15.5, -33.5], [-23.5, -27.5], [-15.5, -27.5],
  [2.5, -33.5], [7.5, -27.5], [12.5, -27.5], [16.5, -33.5], [2.5, -27.5],
];
/** Centres of the paved roundels either side of the road in Market Square. */
export const MARKET_ROUNDELS = [[9.5, -31], [-19.5, -31]];

// ------------------------------------------------------------ ground features
// Shared by the builders, the ground painters and the minimap.

/** Footprints of the larger buildings that are not in the Downtown city plan. */
export const STRUCTURES = {
  shack: { x0: 12, z0: 26, x1: 17, z1: 30, roof: '#82492e' },
  warehouse: { x0: -20, z0: 25, x1: -13, z1: 30, roof: '#747a75' },
  mill: { x0: 51, z0: -18, x1: 56, z1: -10, roof: '#5c5e56' },
  frame: { x0: -53, z0: -20, x1: -41, z1: -11, roof: '#9a968c' },
  office: { x0: -33, z0: -21, x1: -27, z1: -17, roof: '#7c4c34' },
};
/** Shipping containers on the dock yard: [x, z, stack height]. */
export const CONTAINER_STACKS = [[44.5, 25, 3], [50, 25, 2], [55.5, 25, 3], [44.5, 28, 1], [55.5, 28, 2], [37, 24.5, 1]];

export const POND = { x: 47.5, z: -14, r: 4.6 };
export const BANDSTAND = { x: 37, z: 15.5 };

/** Timber decking on the Harbor Row quay, and the turning apron of the road. */
export const QUAY_DECKING = [{ x0: -22, z0: 29, x1: 40, z1: 34 }, { x0: 4.5, z0: 22, x1: 11.5, z1: 29 }];
export const APRON = { x: -6, z: 30, r: 4 };

const trail = (width, points, wild = false) => ({ width, points, wild });
/** Painted paths. `wild` ones are the rougher tracks through the wood. */
export const TRAILS = {
  downtown: [
    trail(1.9, [[4, 10], [4.5, 12.5], [FOUNTAIN.x, FOUNTAIN.z], [10.5, 14.5], [16, 14.5], [28, 15]]),
    trail(1.9, [[FOUNTAIN.x, FOUNTAIN.z], [8.5, 19], [8.5, 28]]),
  ],
  park: [
    trail(2, [[22, 15], [28, 15], [34, 12], [40, 11], [43, 3], [43, -3]]),
    trail(1.8, [[31, 13.5], [31, 3], [31, -3]]),
    trail(1.4, [[31, -3], [31, -12], [33, -22], [38, -33], [46, -39], [50, -47], [56, -47]], true),
    trail(1.5, [[31, -12], [38, -15], [41, -12], [43, -6], [43, -3]]),
    trail(1.6, [[22, -9], [31, -9]]),
    trail(1.3, [[22, -30], [27, -36], [38, -33]], true),
  ],
  quarry: [
    trail(2.6, [[-27, 0], [-28, 6], [-30, 22], [-38, 27], [-46, 25], [-52, 24]]),
    trail(1.8, [[-38, 27], [-40, 36], [-46, 43], [-51, 43]]),
  ],
};
/** Gravel beds under each Quarry Yard seam: [x, z, radius, colour]. */
export const QUARRY_BEDS = [[-33.5, 12, 7, '#9d9690'], [-45, 16, 6.5, '#b07f5e'], [-50, 33, 7, '#77655f'], [-53, 44, 4.6, '#8b8794']];
