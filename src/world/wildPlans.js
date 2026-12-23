// Where everything stands in Greyreach and Cinder Yard. Pure data and rules, so
// the builders, the ground painters, the minimap, the pick volumes, the walk
// grid and the tests all read one plan.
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

/** Points every `step` along a polyline: { x, z, ry }, `ry` turning local +x along it. */
export function walkLine(points, step) {
  const out = [];
  for (let k = 1; k < points.length; k++) {
    const [ax, az] = points[k - 1];
    const [bx, bz] = points[k];
    const length = Math.hypot(bx - ax, bz - az);
    const count = Math.max(1, Math.round(length / step));
    const ry = -Math.atan2(bz - az, bx - ax);
    for (let n = 0; n < count; n++) {
      const t = (n + 0.5) / count;
      out.push({ x: ax + (bx - ax) * t, z: az + (bz - az) * t, ry });
    }
  }
  return out;
}

/** The lowest ground under a footprint, so nothing on a slope shows daylight. */
export const footing = (x, z, r) => Math.min(
  heightAt(x, z), heightAt(x - r, z), heightAt(x + r, z), heightAt(x, z - r), heightAt(x, z + r),
);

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

/** Where people stop and look: arrivals, quest givers and job spots. */
export const VIEW_SPOTS = [
  { id: 'greyreach-arrival', x: -36, z: -84 }, { id: 'nell', x: -36.5, z: -86.5 }, { id: 'stone-circle', x: -60, z: -88 },
  { id: 'cinderyard-arrival', x: -146, z: 20 }, { id: 'soot', x: -146.5, z: 14.5 }, { id: 'crane-job', x: -136, z: 24 },
];

/** Would something at (x, z) leave every view spot in plain sight? Allows for the slope. */
export const clearOfView = (x, z, height, width) => VIEW_SPOTS.every((spot) => (
  !hidesSpot(x, z, height + heightAt(x, z) - heightAt(spot.x, spot.z), spot, width)
));

// ------------------------------------------------------------ Greyreach

/** [x, z, size]: weathered stacks of slab rock, the tallest things on the ridge. */
export const TORS = [
  [-26.5, -94.5, 1.15], [-46.5, -103, 1.5], [-49.5, -81.5, 0.95], [-80.5, -98.5, 1.55], [-101, -91.6, 0.95], [-117, -104, 1.35],
  [-138.5, -97.5, 1.35], [-160, -106, 1.35], [9, -97, 1.4], [-66, -111, 1.3], [-91, -110, 1.2],
];

/** [x, z, facing, length]: ledges breaking out of the slope. */
export const CRAGS = [
  [-35, -98.5, 0.3, 6], [-56, -103, -0.2, 7], [-73.5, -95.5, 0.4, 5], [-126, -106, -0.3, 7],
  [-149.5, -97, 0.25, 6], [11, -86, -0.4, 6], [-20, -108, -0.1, 6], [-168, -92, 0.5, 5],
  [-104, -113, 0.1, 6], [-141, -108, -0.15, 6],
];

/** The two ends of a crag's ledge. */
export function cragLine([x, z, ry, length]) {
  const ox = (Math.cos(ry) * length) / 2;
  const oz = (-Math.sin(ry) * length) / 2;
  return [[x - ox, z - oz], [x + ox, z + oz]];
}

/** [x, z, height]: marker cairns along the ridge trail. */
export const CAIRNS = [
  [-12.4, -86.2, 1.5], [-24.6, -79.8, 1.2], [-41.2, -83.2, 1.7], [-50.5, -92.6, 1.4], [-73.6, -80.4, 1.6],
  [-93, -95.6, 1.3], [-107, -87.6, 1.6], [-124.4, -97.8, 1.5], [-146.4, -84.4, 1.4], [-161.8, -92.8, 2.2],
  [-108.6, -110.6, 1.9],
];

/** The stone circle the ridge trail runs through. `ry` is the way each faces. */
export const STANDING_STONES = { x: -60, z: -88, r: 5.4 };
export const STONES = [
  [0.03, 0.6], [0.2, 2.1], [0.34, 2.9], [0.45, 2.3], [0.56, 2.7], [0.66, 0.4], [0.84, 1.3], [0.95, 1.2],
].map(([turn, h]) => {
  const a = turn * Math.PI * 2;
  return { x: STANDING_STONES.x - Math.sin(a) * STANDING_STONES.r, z: STANDING_STONES.z + Math.cos(a) * STANDING_STONES.r, h, ry: a };
});

/** A broken round watchtower above the arch, and a roofless bothy further on. */
export const WATCHTOWER = { x: -15.5, z: -99, r: 3 };
export const BOTHY = { x: -108, z: -98.5, w: 6.4, d: 4.8 };
export const WEATHER_STATION = { x: -132.5, z: -104 };
/** Nell's camp, up the slope behind her: tent, fire ring, table, crates and tripod. */
export const SURVEY_CAMP = {
  tent: [-41.8, -93.6, -0.6], fire: [-38.6, -92.4], table: [-44.6, -91.6], crates: [-39.6, -95.6], tripod: [-33.4, -90.4],
};

/** Dry-stone walls. The builder leaves a gap wherever a trail passes. */
export const DRY_WALLS = [
  [[-19, -79.2], [-25, -78], [-32, -78.6], [-39, -78.2]],
  [[-113, -96], [-117.5, -91.5], [-119, -87], [-117, -80]],
  [[-99.5, -98], [-101.5, -103.6]],
  [[-84, -78.5], [-92, -76.4], [-99, -78.6]],
  [[-41, -99], [-42, -106], [-39, -112]],
];
export const WALL_GAP = 2.4;
/** Every standing metre of wall, trail gaps already taken out. */
export const wallRuns = () => DRY_WALLS.map((line) => walkLine(line, 1)
  .filter(({ x, z }) => trailDistance('greyreach', x, z) > WALL_GAP));

/** Timber fingerposts: [x, z, headings of the boards]. */
export const SIGNPOSTS = [
  [-32.5, -87.5, [0.35, 2.75]], [-13.4, -81.4, [0.6, 3.5, 1.7]], [-85.5, -93.6, [0.4, 2.7, 1.8]], [-132, -97.4, [0.5, 3.6]],
];

/** Wind-bent pines: [x, z, size]. */
export const BENT_PINES = [
  [-20.5, -92.5, 1.1], [-31.2, -96.6, 1.3], [-44.8, -98.4, 1], [-51.6, -99.6, 1.25], [-64.5, -103.5, 1.2], [-69.4, -91.4, 0.95],
  [-84.4, -103.4, 1.3], [-95.6, -94.4, 1.05], [-112.6, -102.6, 1.15], [-122.4, -101, 1.2], [-143.4, -101, 1.25], [-153.4, -95.6, 1.1],
  [-164.4, -103.4, 1.2], [-3, -98, 1.1], [3.6, -90.6, 1.25], [13, -104, 1.3], [-10.4, -111.4, 1.2], [-54.4, -110.4, 1.2],
  [-75.6, -108.6, 1.15], [-128.6, -112, 1.2], [-29.5, -110, 1.1], [-98, -110.6, 1], [-46.6, -78.6, 1.05], [-54.6, -80.4, 0.9],
];

// ------------------------------------------------------------ Cinder Yard

/**
 * Sheds. `w` runs along the ridge and `d` across it; `axis` is the way the
 * ridge points. `h` is the eaves, `rise` the extra height of the ridge, `bays`
 * the doors along the front (south, or east when the ridge runs north).
 */
export const SHEDS = [
  { id: 'goods-shed', name: 'Goods shed', x: -153, z: 8, w: 13, d: 6.6, h: 3.8, rise: 1.9, axis: 'x', bays: [-3.2, 0.8, 4.8], wall: 0x86604a, roof: 0x6a5146 },
  { id: 'long-shed', name: 'The long shed', x: -166, z: 27, w: 24, d: 8.4, h: 4.2, rise: 2.4, axis: 'z', bays: [-8, -0.4, 7.6], wall: 0x74685a, roof: 0x70503f, holes: true },
  { id: 'foundry', name: 'Cinder foundry', x: -124.5, z: 20, w: 11, d: 12, h: 5, rise: 1.9, axis: 'x', saw: 3, bays: [-2.8, 2.6], wall: 0x7d5a48, roof: 0x5c5a54 },
  { id: 'engine-shed', name: 'Engine shed', x: -148, z: -33, w: 15, d: 10, h: 5, rise: 2.7, axis: 'x', bays: [-4.2, 3.8], wall: 0x66705f, roof: 0x6e4a3a },
  { id: 'machine-shop', name: 'Machine shop', x: -124, z: -36.5, w: 10, d: 7, h: 3.7, rise: 1.9, axis: 'x', bays: [-2.4, 2.4], wall: 0x85755c, roof: 0x5a4a42 },
];

/** World footprint of a shed. */
export function shedBounds({ x, z, w, d, axis }) {
  const hx = (axis === 'x' ? w : d) / 2;
  const hz = (axis === 'x' ? d : w) / 2;
  return { x0: x - hx, z0: z - hz, x1: x + hx, z1: z + hz };
}

/** The brick weigh office by the gate. */
export const WEIGH_OFFICE = { x: -133.1, z: 7.4, w: 3.4, d: 3, h: 2.5 };
/** The raised loading dock along the goods shed, between its two rail doors. */
export const LOADING_DOCK = { x0: -154.4, z0: 11.3, x1: -150, z1: 12.7, h: 0.75 };

/** Spurs. `stop` is the end with a buffer; the other end runs into a shed. */
export const RAILS = [
  { x: -156.2, z0: 11, z1: 44, stop: 44 }, { x: -148.2, z0: 11, z1: 44, stop: 44 }, { x: -138.5, z0: 11, z1: 44, stop: 11 },
  { x: -152.2, z0: -28, z1: -10, stop: -10 }, { x: -144.2, z0: -28, z1: -10, stop: -10 },
];

/** Rolling stock: [kind, x, z, colour]. Each is about 5 long, on a rail. */
export const ROLLING_STOCK = [
  ['boxcar', -156.2, 15.7, 0x74463a], ['tanker', -156.2, 39.4, 0x4a4e50], ['gondola', -148.2, 22.6, 0x5a5340],
  ['boxcar', -148.2, 35.5, 0x4c5a50], ['flatcar', -138.5, 14.5, 0x4a4640], ['gondola', -138.5, 40, 0x6a4a3c], ['boxcar', -138.5, 33.6, 0x6e5a3a],
  ['shunter', -144.2, -24, 0x9a7430],
];
const STOCK_HEIGHT = { boxcar: 2.9, tanker: 2.6, gondola: 1.9, flatcar: 1.6, shunter: 3 };

/** The travelling crane astride the eastern spur, in reach of the job spot. */
export const YARD_CRANE = { x0: -141, x1: -135, z0: 12.4, z1: 16.6, h: 6.6 };
const craneLegs = () => [YARD_CRANE.x0, YARD_CRANE.x1].flatMap((x) => [YARD_CRANE.z0, YARD_CRANE.z1].map((z) => [x, z]));
export const WATER_TOWER = { x: -163.5, z: -22, h: 6.4, r: 2.3 };
/** Smokestacks: [x, z, height, radius, kind, shed]. One named with a shed fades along with it. */
export const STACKS = [
  [-127.6, 12.4, 12.5, 0.95, 'brick', 'foundry'], [-122.4, 12.4, 10.6, 0.85, 'brick', 'foundry'], [-160.4, 21.6, 8.8, 0.75, 'brick'],
  [-157, -39.4, 9.4, 0.55, 'steel'], [-168, 13, 8.6, 0.5, 'steel'],
];
export const TANKS = [[-166.4, -34, 2.5, 4.4], [-166.4, -40.6, 2.5, 3.6]];
/** Flue carried on trestles: [x, z] corners at one height. */
export const PIPE_RUN = { y: 3.5, r: 0.26, points: [[-160.4, 21.6], [-160.4, 13], [-158.6, 10.6]], trestles: [[-160.4, 17.6], [-160.4, 13.4]] };

/** Containers: [x, z, stacked, along 'x' or 'z']. */
export const YARD_CONTAINERS = [
  [-137.4, 6, 1, 'x'], [-152.4, 22.3, 2, 'z'],
  [-165, 47.6, 2, 'x'], [-158.6, 47.6, 1, 'x'], [-152, 47.6, 3, 'x'], [-145.4, 47.6, 2, 'x'], [-133, 47.6, 1, 'x'],
  [-126, 42.6, 2, 'x'], [-126, 45.6, 1, 'x'], [-120.4, 32.5, 2, 'z'],
  [-151, -46.5, 2, 'x'], [-144.4, -46.5, 1, 'x'], [-137.6, -46.5, 3, 'x'], [-125, -46.5, 2, 'x'], [-117.4, -15.5, 1, 'x'],
];

/** Fence along the road, with gaps left for the gates: [x0, x1, z, kind]. */
export const FENCES = [
  [-171, -160.5, 3.4, 'sheet'], [-160.5, -145.7, 3.4, 'wire'], [-140.4, -131.8, 3.4, 'sheet'], [-126.5, -116, 3.4, 'wire'],
  [-171, -163, -9.4, 'sheet'], [-139, -128, -9.4, 'wire'],
];
/** Yard lamps: [x, z, facing]. */
export const FLOODLIGHTS = [[-152.4, 45, 0], [-141.8, 9.4, -0.8], [-157.8, 26.4, 1.2], [-138.6, -25, 0.4], [-131.5, -30.5, 0]];

/** Small stuff: [kind, x, z]. */
export const YARD_CLUTTER = [
  ['drums', -161, 36.5], ['crates', -160.5, 26.5], ['coil', -143.5, 26.5], ['pipes', -152.2, 33.2], ['pallets', -144.5, 32.2],
  ['crates', -132.5, 27.5], ['drums', -131.5, 30.5], ['scrap', -142.5, 37.5], ['coal', -133.5, 38.5], ['wheels', -139.5, 27.8],
  ['pallets', -151.5, 14.6], ['drums', -145.2, 9.6], ['crates', -135.5, 10.2], ['wheels', -152.5, 40.5],
  ['scrap', -159.5, -31.5], ['crates', -138.5, -30.5], ['drums', -130.5, -33.5], ['pipes', -148.2, -17], ['coal', -139.2, -14.2], ['pallets', -118.2, -29.5],
];

/** Hard standing painted under the sheds: [x0, z0, x1, z1, tile, colour]. */
export const APRONS = [
  [-161.8, 14.5, -157.9, 39.5, 'concrete', '#666157'], [-133, 11, -117.5, 30, 'asphalt', '#4a4843'],
  [-157.5, -28, -138.5, -20.5, 'concrete', '#625e54'], [-131, -33, -117, -28, 'concrete', '#666157'],
  [-155, 11, -149.8, 15.6, 'concrete', '#6a6458'], [-142.2, 10.6, -134.2, 19, 'concrete', '#5c5850'],
  [-169.5, 45.8, -128.5, 49.4, 'gravel', '#5c574e'], [-154.5, -48.4, -120, -44.6, 'gravel', '#5c574e'],
];
/** Yellow-and-black kerbs: [x0, z0, x1, z1], one of the spans being the thickness. */
export const HAZARD_KERBS = [
  [-157.9, 33.6, -157.6, 39.5], [-157.9, 18.4, -157.6, 25], [-130, 29.8, -119, 30.1], [-129, -28, -119, -27.7],
  [-142.2, 10.4, -139.6, 10.7], [-137.4, 10.4, -136.2, 10.7], [-134.4, 12, -134.1, 17],
];

// ------------------------------------------------------------ what is solid

const around = (x, z, hx, hz = hx) => ({ x0: x - hx, z0: z - hz, x1: x + hx, z1: z + hz });
const containerBox = ([x, z, , along]) => (along === 'x' ? around(x, z, 2.5, 1.1) : around(x, z, 1.1, 2.5));

/** Footprints that block a whole patch of ground. */
export function wildFootprints() {
  const { x, z, w, d } = BOTHY;
  const [tx, tz] = SURVEY_CAMP.tent;
  return [
    ...TORS.map(([tx0, tz0, s]) => around(tx0, tz0, 1.75 * s, 1.6 * s)),
    around(WATCHTOWER.x, WATCHTOWER.z, WATCHTOWER.r), around(x, z, w / 2, d / 2), around(tx, tz, 1.4),
    ...SHEDS.map(shedBounds), around(WEIGH_OFFICE.x, WEIGH_OFFICE.z, WEIGH_OFFICE.w / 2, WEIGH_OFFICE.d / 2), LOADING_DOCK,
    ...ROLLING_STOCK.map(([, sx, sz]) => around(sx, sz, 1.25, 2.6)), ...YARD_CONTAINERS.map(containerBox),
    around(WATER_TOWER.x, WATER_TOWER.z, WATER_TOWER.r), ...TANKS.map(([cx, cz, r]) => around(cx, cz, r)),
    ...STACKS.map(([sx, sz, , r]) => around(sx, sz, r + 0.2)),
  ];
}

/** Single tiles: posts, walls, fences, small rocks and clutter. */
export function wildPosts() {
  const { fire, table, crates, tripod } = SURVEY_CAMP;
  return [
    ...CRAGS.flatMap((c) => walkLine(cragLine(c), 0.7).map((p) => [p.x, p.z])),
    ...CAIRNS, ...STONES.map((s) => [s.x, s.z]), ...wallRuns().flat().map((p) => [p.x, p.z]),
    ...SIGNPOSTS, ...BENT_PINES, [WEATHER_STATION.x, WEATHER_STATION.z], fire, table, crates, tripod,
    ...FENCES.flatMap(([x0, x1, z]) => walkLine([[x0, z], [x1, z]], 0.6).map((p) => [p.x, p.z])),
    ...craneLegs(), ...PIPE_RUN.trestles, ...FLOODLIGHTS, ...RAILS.map((r) => [r.x, r.stop]),
    ...YARD_CLUTTER.map(([, x, z]) => [x, z]),
  ].map(([x, z]) => ({ x, z }));
}

/** Block everything in the plan on a walk grid. */
export function blockWild(grid) {
  for (const { x0, z0, x1, z1 } of wildFootprints()) {
    for (let z = Math.floor(z0) + 0.5; z < z1; z += 1) {
      for (let x = Math.floor(x0) + 0.5; x < x1; x += 1) if (x > x0 && z > z0) grid.blockTile(x, z);
    }
  }
  for (const { x, z } of wildPosts()) grid.blockTile(x, z);
}

/** Everything tall enough to hide a person: a footprint and a height. */
export function wildMasses() {
  const mass = (id, box, h) => ({ id, ...box, h });
  return [
    ...TORS.map(([x, z, s], k) => mass(`tor-${k}`, around(x, z, 1.7 * s, 1.5 * s), 3.4 * s)),
    ...CRAGS.flatMap((c, k) => walkLine(cragLine(c), 1).map((p) => mass(`crag-${k}`, around(p.x, p.z, 0.8), 2.2))),
    ...CAIRNS.map(([x, z, h], k) => mass(`cairn-${k}`, around(x, z, 0.5), h)),
    ...STONES.map((s, k) => mass(`stone-${k}`, around(s.x, s.z, 0.4), s.h)),
    ...BENT_PINES.map(([x, z, s], k) => mass(`pine-${k}`, around(x, z, s), 3.6 * s)),
    ...SIGNPOSTS.map(([x, z], k) => mass(`signpost-${k}`, around(x, z, 0.4), 2.2)),
    mass('watchtower', around(WATCHTOWER.x, WATCHTOWER.z, 3.2), 5.2),
    mass('bothy', around(BOTHY.x, BOTHY.z, 3.4, 2.6), 3.6),
    mass('tent', around(SURVEY_CAMP.tent[0], SURVEY_CAMP.tent[1], 1.6), 1.9),
    ...wallRuns().flat().map((p) => mass('dry-wall', around(p.x, p.z, 0.5), 1.2)),
    ...SHEDS.map((s) => mass(s.id, shedBounds(s), s.h + s.rise)),
    mass('weigh-office', around(WEIGH_OFFICE.x, WEIGH_OFFICE.z, WEIGH_OFFICE.w / 2, WEIGH_OFFICE.d / 2), 4),
    ...ROLLING_STOCK.map(([kind, x, z]) => mass(`${kind}@${x},${z}`, around(x, z, 1.2, 2.5), STOCK_HEIGHT[kind])),
    ...YARD_CONTAINERS.map((c) => mass(`container@${c[0]},${c[1]}`, containerBox(c), 2.3 * c[2])),
    ...craneLegs().map(([x, z]) => mass('crane-leg', around(x, z, 0.3), YARD_CRANE.h)),
    mass('crane-bridge', { x0: YARD_CRANE.x0, x1: YARD_CRANE.x1, z0: YARD_CRANE.z0, z1: YARD_CRANE.z1 }, YARD_CRANE.h + 1),
    ...STACKS.map(([x, z, h, r, , shed], k) => mass(shed ?? `stack-${k}`, around(x, z, r), h)),
    ...TANKS.map(([x, z, r, h], k) => mass(`tank-${k}`, around(x, z, r), h)),
    mass('water-tower', around(WATER_TOWER.x, WATER_TOWER.z, WATER_TOWER.r), 10),
  ];
}

/** Ids of the masses standing between the camera and a walker at `spot`. */
export function hiddenBy(spot, masses = wildMasses(), width = 0.7) {
  const base = heightAt(spot.x, spot.z);
  const found = new Set();
  for (const m of masses) {
    const nx = Math.max(1, Math.ceil((m.x1 - m.x0) / 0.8));
    const nz = Math.max(1, Math.ceil((m.z1 - m.z0) / 0.8));
    for (let i = 0; i <= nx && !found.has(m.id); i++) {
      for (let j = 0; j <= nz; j++) {
        const x = m.x0 + ((m.x1 - m.x0) * i) / nx;
        const z = m.z0 + ((m.z1 - m.z0) * j) / nz;
        if (hidesSpot(x, z, m.h + heightAt(x, z) - base, spot, width)) {
          found.add(m.id);
          break;
        }
      }
    }
  }
  return [...found];
}

// ------------------------------------------------------------ things to examine

const pickBox = (x, z, halfX, halfZ, height) => {
  const y = heightAt(x, z);
  return [x - halfX, y - 0.2, z - halfZ, x + halfX, y + height, z + halfZ];
};
const wild = (id, name, boxes) => ({ id, name, kind: 'landmark', boxes });

export const WILD_LANDMARKS = [
  wild('standing-stones', 'Standing stones', STONES.map((s) => pickBox(s.x, s.z, 0.7, 0.7, Math.max(0.6, s.h)))),
  wild('watchtower', 'Ruined watchtower', [pickBox(WATCHTOWER.x, WATCHTOWER.z, 3.3, 3.3, 5.2)]),
  wild('bothy', 'Roofless bothy', [pickBox(BOTHY.x, BOTHY.z, 3.4, 2.6, 3.6)]),
  wild('weather-station', 'Weather mast', [pickBox(WEATHER_STATION.x, WEATHER_STATION.z, 1, 1, 7.4)]),
  wild('survey-camp', "Surveyor's camp", [pickBox(SURVEY_CAMP.tent[0], SURVEY_CAMP.tent[1], 1.5, 1.5, 1.9)]),
  wild('ridge-cairns', 'Marker cairn', CAIRNS.map(([x, z, h]) => pickBox(x, z, 0.75, 0.75, h))),
  wild('fingerposts', 'Fingerpost', SIGNPOSTS.map(([x, z]) => pickBox(x, z, 0.6, 0.6, 2.3))),
  wild('tors', 'Weathered tor', TORS.map(([x, z, s]) => pickBox(x, z, 1.8 * s, 1.6 * s, 3.2 * s))),
  ...SHEDS.map((s) => {
    const b = shedBounds(s);
    const y = heightAt(s.x, s.z);
    return { ...wild(s.id, s.name, [[b.x0, y, b.z0, b.x1, y + s.h + s.rise * 0.6, b.z1]]), building: true };
  }),
  wild('weigh-office', 'Weigh office', [pickBox(WEIGH_OFFICE.x, WEIGH_OFFICE.z, 1.8, 1.6, 3.6)]),
  wild('yard-crane', 'Travelling crane', [
    pickBox(YARD_CRANE.x0, 14.5, 0.5, 2.3, 6.6), pickBox(YARD_CRANE.x1, 14.5, 0.5, 2.3, 6.6),
    [YARD_CRANE.x0, heightAt(-138, 14.5) + 6.2, 12.8, YARD_CRANE.x1, heightAt(-138, 14.5) + 7.6, 16.2],
  ]),
  wild('water-tower', 'Water tower', [pickBox(WATER_TOWER.x, WATER_TOWER.z, 2.4, 2.4, 10)]),
  wild('yard-stacks', 'Smokestack', STACKS.map(([x, z, h, r]) => pickBox(x, z, r + 0.2, r + 0.2, h))),
  wild('rolling-stock', 'Freight wagon', ROLLING_STOCK.filter(([kind]) => kind !== 'shunter')
    .map(([kind, x, z]) => pickBox(x, z, 1.2, 2.6, STOCK_HEIGHT[kind]))),
  wild('shunter', 'Yard shunter', [pickBox(-144.2, -24, 1.2, 2.7, 3)]),
];
