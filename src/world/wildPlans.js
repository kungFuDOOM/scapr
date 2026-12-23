// Where everything stands in Greyreach and Cinder Yard. Pure data and rules, so
// the builders, the ground painters, the minimap, the pick volumes and the
// tests all read one plan.
import { TRAILS } from './districts.js';
import { heightAt } from './layout.js';

const distToSegment = (x, z, [ax, az], [bx, bz]) => {
  const dx = bx - ax;
  const dz = bz - az;
  const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
};

/** Distance from (x, z) to the nearest trail of a biome. */
export function trailDistance(biome, x, z) {
  let best = Infinity;
  for (const { points } of TRAILS[biome] ?? []) {
    for (let k = 1; k < points.length; k++) best = Math.min(best, distToSegment(x, z, points[k - 1], points[k]));
  }
  return best;
}

/**
 * The game camera looks north-west at about 40 degrees. Would something
 * `height` tall at (x, z) stand between it and a walker at `spot`?
 */
export function hidesSpot(x, z, height, spot, width = 1.6) {
  const dx = x - spot.x;
  const dz = z - spot.z;
  const toward = (dx + dz) * Math.SQRT1_2;
  const aside = Math.abs(dx - dz) * Math.SQRT1_2;
  return toward > 0 && toward < height / 0.84 + 0.6 && aside < width;
}

// ------------------------------------------------------------ Greyreach

/** [x, z, size]: weathered stacks of slab rock, the tallest things on the ridge. */
export const TORS = [
  [-27, -95, 1.15], [-47, -104, 1.5], [-80.5, -98.5, 1.55], [-101, -91.6, 0.95], [-117, -104, 1.35],
  [-138.5, -97.5, 1.45], [-160, -106, 1.35], [9, -97, 1.4], [-66, -111, 1.3], [-91, -110, 1.2],
];

/** [x, z, facing, length]: ledges breaking out of the slope. */
export const CRAGS = [
  [-36.5, -97.5, 0.3, 6], [-56, -103, -0.2, 7], [-73.5, -95.5, 0.4, 5], [-91.5, -99.5, 0.1, 6], [-126, -106, -0.3, 7],
  [-149.5, -97, 0.25, 6], [-8, -107, 0.2, 7], [11, -86, -0.4, 6], [-20, -108, -0.1, 6], [-168, -92, 0.5, 5],
  [-104, -112, 0.1, 7], [-141, -108, -0.15, 6],
];

/** [x, z, height]: marker cairns along the ridge trail. */
export const CAIRNS = [
  [-12.4, -86.2, 1.5], [-24.6, -80.2, 1.2], [-39.6, -80.2, 1.7], [-55.4, -92, 1.4], [-73.6, -80.4, 1.6],
  [-90.4, -95.4, 1.3], [-104.6, -82, 1.6], [-124.4, -97.8, 1.5], [-146.4, -84.4, 1.4], [-161.8, -92.8, 2.2],
  [-108.6, -110.6, 1.9],
];

/** The stone circle the ridge trail runs through. `ry` is the way each faces. */
export const STANDING_STONES = { x: -60, z: -88, r: 5.4 };
export const STONES = [
  [0.12, 2.5], [0.2, 2.1], [0.34, 2.9], [0.45, 2.3], [0.56, 2.7], [0.7, 0.4], [0.84, 1.3], [0.95, 1.6],
].map(([turn, h]) => {
  const a = turn * Math.PI * 2;
  return { x: STANDING_STONES.x - Math.sin(a) * STANDING_STONES.r, z: STANDING_STONES.z + Math.cos(a) * STANDING_STONES.r, h, ry: a };
});

/** A broken round watchtower above the arch, and a roofless bothy further on. */
export const WATCHTOWER = { x: -14.5, z: -98.5, r: 3 };
export const BOTHY = { x: -106, z: -98.5, w: 6.4, d: 4.8 };
export const WEATHER_STATION = { x: -132.5, z: -104 };

/** Dry-stone walls. The builder leaves a gap wherever a trail passes. */
export const DRY_WALLS = [
  [[-22, -77.4], [-30, -75.8], [-38, -76.6]],
  [[-113, -96], [-117.5, -91.5], [-119, -87], [-117, -80]],
  [[-99.5, -100.5], [-101, -106], [-107, -112]],
  [[-84, -78.5], [-92, -76.4], [-99, -78.6]],
  [[-41, -99], [-43, -106], [-40, -112]],
];

/** Wind-bent pines: [x, z, size]. */
export const BENT_PINES = [
  [-20.5, -92.5, 1.1], [-32.8, -99.5, 1.3], [-43.4, -94.6, 1], [-51.6, -99.6, 1.25], [-65.6, -101, 1.2], [-69.4, -91.4, 0.95],
  [-84.4, -103.4, 1.3], [-95.6, -94.4, 1.05], [-112.6, -102.6, 1.15], [-122.4, -101, 1.2], [-143.4, -101, 1.25], [-153.4, -95.6, 1.1],
  [-164.4, -103.4, 1.2], [-3, -98, 1.1], [3.6, -90.6, 1.25], [13, -104, 1.3], [-10.4, -111.4, 1.2], [-54.4, -110.4, 1.2],
  [-75.6, -108.6, 1.15], [-128.6, -112, 1.2], [-29.5, -110, 1.1], [-98, -108.6, 1],
];

// ------------------------------------------------------------ Cinder Yard

/**
 * Sheds. `w` runs along the ridge and `d` across it; `axis` is the way the
 * ridge points. `h` is the eaves, `rise` the extra height of the ridge.
 */
export const SHEDS = [
  { id: 'long-shed', x: -166, z: 27, w: 24, d: 8.4, h: 4.2, rise: 2.4, axis: 'z', wall: 0x7a5444, roof: 0x5c4a42 },
  { id: 'foundry', x: -124.5, z: 20, w: 11, d: 12, h: 5, rise: 1.9, axis: 'x', saw: 3, wall: 0x7d5a48, roof: 0x565654 },
  { id: 'engine-shed', x: -148, z: -33, w: 15, d: 10, h: 5, rise: 2.7, axis: 'x', wall: 0x5d665e, roof: 0x6e4a3a },
  { id: 'machine-shop', x: -124, z: -36.5, w: 10, d: 7, h: 3.7, rise: 1.9, axis: 'x', wall: 0x85755c, roof: 0x5a4a42 },
];

/** World footprint of a shed. */
export function shedBounds({ x, z, w, d, axis }) {
  const hx = (axis === 'x' ? w : d) / 2;
  const hz = (axis === 'x' ? d : w) / 2;
  return { x0: x - hx, z0: z - hz, x1: x + hx, z1: z + hz };
}

export const RAILS = [
  { x: -156.2, z0: 8, z1: 44 }, { x: -148.2, z0: 8, z1: 44 }, { x: -138.5, z0: 8, z1: 44 },
  { x: -152.2, z0: -28, z1: -9 }, { x: -144.2, z0: -28, z1: -9 },
];

/** Rolling stock: [kind, x, z, colour]. Each is about 5 long, on a rail. */
export const ROLLING_STOCK = [
  ['boxcar', -156.2, 15.5, 0x74463a], ['tanker', -156.2, 36.5, 0x4a4e50], ['gondola', -148.2, 20, 0x5a5340],
  ['boxcar', -148.2, 35.5, 0x4c5a50], ['gondola', -138.5, 40.5, 0x6a4a3c], ['flatcar', -138.5, 34.5, 0x4a4640],
  ['shunter', -144.2, -24, 0x9a7430],
];

/** The travelling crane astride the eastern spur, in reach of the job spot. */
export const YARD_CRANE = { x0: -145, x1: -132.6, z0: 26, z1: 30.4, h: 7.6 };
export const WATER_TOWER = { x: -163.5, z: -22, h: 6.4, r: 2.3 };
/** Smokestacks: [x, z, height, radius, kind]. */
export const STACKS = [
  [-127.6, 12.4, 12.5, 0.95, 'brick'], [-122.4, 12.4, 10.6, 0.85, 'brick'], [-157, -39.4, 9.4, 0.55, 'steel'], [-168, 13, 8.6, 0.5, 'steel'],
];
export const TANKS = [[-166.4, -34, 2.5, 4.4], [-166.4, -40.6, 2.5, 3.6]];

/** Containers: [x, z, stacked, along 'x' or 'z']. */
export const YARD_CONTAINERS = [
  [-165, 47.6, 2, 'x'], [-158.6, 47.6, 1, 'x'], [-152, 47.6, 3, 'x'], [-145.4, 47.6, 2, 'x'], [-133, 47.6, 1, 'x'],
  [-126, 42.6, 2, 'x'], [-126, 45.6, 1, 'x'], [-120.4, 32.5, 2, 'z'],
  [-151, -46.5, 2, 'x'], [-144.4, -46.5, 1, 'x'], [-137.6, -46.5, 3, 'x'], [-125, -46.5, 2, 'x'], [-116.8, -13.5, 1, 'x'],
];

/** Sheet fence along the road, with gaps left for the gates: [x0, x1, z]. */
export const FENCES = [[-171, -153.5, 3.4], [-146.5, -133.5, 3.4], [-126.5, -116, 3.4], [-171, -163, -9.4], [-139, -128, -9.4]];
export const FLOODLIGHTS = [[-152.4, 45, 0], [-133.8, 7.6, 2.4], [-160.6, 10.4, 0.8], [-138.6, -25, 0.4], [-131.5, -30.5, 0]];

/** Hard standing painted under the sheds: [x0, z0, x1, z1, tile, colour]. */
export const APRONS = [
  [-162, 13.5, -158, 40.5, 'concrete', '#6e695e'], [-133, 11, -116.5, 30, 'asphalt', '#4a4843'],
  [-157.5, -28, -138.5, -20.5, 'concrete', '#6a665c'], [-131, -33, -117, -28, 'concrete', '#6e695e'],
  [-147.5, 25, -130.4, 31.6, 'concrete', '#625f56'], [-169.5, 45.8, -128.5, 49.4, 'gravel', '#6a6459'],
  [-154.5, -48.4, -120, -44.6, 'gravel', '#6a6459'],
];
/** Painted yellow-and-black edges: [x0, z0, x1, z1]. */
export const HAZARD_STRIPES = [
  [-159, 13.5, -158.5, 40.5], [-130, 26.3, -119, 26.8], [-155.5, -27.7, -140.5, -27.2], [-129, -32.7, -119, -32.2],
  [-147, 25, -130.6, 25.4], [-147, 31.2, -130.6, 31.6],
];

// ------------------------------------------------------------ things to examine

const box = (x, z, halfX, halfZ, height) => {
  const y = heightAt(x, z);
  return [x - halfX, y - 0.2, z - halfZ, x + halfX, y + height, z + halfZ];
};
const wild = (id, name, boxes) => ({ id, name, kind: 'landmark', boxes });

export const WILD_LANDMARKS = [
  wild('standing-stones', 'Standing stones', STONES.map((s) => box(s.x, s.z, 0.7, 0.7, Math.max(0.6, s.h)))),
  wild('watchtower', 'Ruined watchtower', [box(WATCHTOWER.x, WATCHTOWER.z, 3.3, 3.3, 5.2)]),
  wild('bothy', 'Roofless bothy', [box(BOTHY.x, BOTHY.z, 3.4, 2.6, 3.6)]),
  wild('weather-station', 'Weather mast', [box(WEATHER_STATION.x, WEATHER_STATION.z, 1, 1, 7.4)]),
  wild('ridge-cairns', 'Marker cairn', CAIRNS.map(([x, z, h]) => box(x, z, 0.75, 0.75, h))),
  wild('tors', 'Weathered tor', TORS.map(([x, z, s]) => box(x, z, 2 * s, 1.8 * s, 3.2 * s))),
  ...SHEDS.map((s) => {
    const b = shedBounds(s);
    const y = heightAt(s.x, s.z);
    const NAMES = { 'long-shed': 'The long shed', foundry: 'Cinder foundry', 'engine-shed': 'Engine shed', 'machine-shop': 'Machine shop' };
    return { ...wild(s.id, NAMES[s.id], [[b.x0, y, b.z0, b.x1, y + s.h + s.rise * 0.6, b.z1]]), building: true };
  }),
  wild('yard-crane', 'Travelling crane', [
    box(YARD_CRANE.x0, 28.2, 0.6, 2.8, 7.6), box(YARD_CRANE.x1, 28.2, 0.6, 2.8, 7.6),
    [YARD_CRANE.x0, heightAt(-139, 28) + 7, 26, YARD_CRANE.x1, heightAt(-139, 28) + 8.6, 30.4],
  ]),
  wild('water-tower', 'Water tower', [box(WATER_TOWER.x, WATER_TOWER.z, 2.4, 2.4, 10)]),
  wild('yard-stacks', 'Smokestack', STACKS.map(([x, z, h, r]) => box(x, z, r + 0.2, r + 0.2, h))),
  wild('shunter', 'Yard shunter', [box(-144.2, -24, 1.2, 2.7, 3)]),
];
