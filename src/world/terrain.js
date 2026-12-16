// Height and the wild watercourses. Pure math: the city stays flat, biomes rise
// and fall, and the rivers wander instead of cutting a rectangle.
const ROAD_Y = -0.1;
const CITY = { x0: -92, z0: -52, x1: 92, z1: 52 };

export const WATER_Y = -0.58;

export const BRIDGES = [
  { id: 'stone-arch', name: 'Greyreach Arch', kind: 'stone', drive: true, x0: -9, z0: -78, x1: -3, z1: -50 },
  { id: 'steel-truss', name: 'Yard Span', kind: 'steel', drive: true, x0: -118, z0: -6, x1: -90, z1: 0 },
  { id: 'wood-foot', name: 'Reedwash Footbridge', kind: 'wood', drive: false, x0: -46, z0: 60, x1: -42, z1: 84 },
  { id: 'rope-plank', name: 'Ashwood Rope Bridge', kind: 'rope', drive: false, x0: 36, z0: -78, x1: 40, z1: -48 },
];

const inside = (r, x, z) => x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1;

export function bridgeAt(x, z) {
  for (const b of BRIDGES) if (inside(b, x, z)) return b;
  return null;
}

export function coastShoreX(z) {
  return 133.8 + Math.sin(z * 0.22) * 0.45 + Math.sin(z * 0.07 + 1.1) * 0.35;
}

function smooth(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

function wave(x, z) {
  return Math.sin(x * 0.23 + 1.7) * Math.sin(z * 0.19) * 0.55
    + Math.sin(x * 0.11 + z * 0.07) * 0.45;
}

function outsideCity(x, z) {
  const ox = x < CITY.x0 ? CITY.x0 - x : x > CITY.x1 ? x - CITY.x1 : 0;
  const oz = z < CITY.z0 ? CITY.z0 - z : z > CITY.z1 ? z - CITY.z1 : 0;
  if (ox === 0 && oz === 0) return 0;
  return Math.hypot(ox, oz);
}

function distToEw(z) {
  if (z >= -6 && z <= 0) return 0;
  return z < -6 ? -6 - z : z;
}

function distToNs(x, z) {
  if (z > 28) return 40;
  if (x >= -9 && x <= -3) return 0;
  return x < -9 ? -9 - x : x + 3;
}

function blendRoad(x, z, h) {
  if (outsideCity(x, z) === 0) return h;
  const d = Math.min(distToEw(z), distToNs(x, z));
  if (d >= 5.5) return h;
  const t = smooth((d - 0.15) / 5.3);
  return ROAD_Y * (1 - t) + h * t;
}

const COURSES = [
  {
    id: 'ravine',
    y: WATER_Y - 0.22,
    at(t) {
      const x = -170 + t * 316;
      // Several bends per view (~55 units), pinned flat where the bridges cross.
      let z = -65 + Math.sin(t * Math.PI * 11) * 5.4 + Math.sin(t * Math.PI * 3.2) * 1.3;
      const pin = Math.exp(-((x + 6) ** 2) / 160) + Math.exp(-((x - 38) ** 2) / 160);
      const hold = Math.min(1, pin);
      z = z * (1 - hold) + -65 * hold;
      const half = Math.max(4.6, (4.4 + Math.sin(t * 9) * 1.15) * (1 - hold) + 5.4 * hold);
      return { x, z, half };
    },
    length: 316,
  },
  {
    id: 'canal',
    y: WATER_Y - 0.08,
    at(t) {
      const z = -56 + t * 122;
      let x = -106 + Math.sin(t * Math.PI * 7.5) * 4.6 + Math.sin(t * Math.PI * 2.2) * 1.1;
      const hold = Math.exp(-((z + 3) ** 2) / 70);
      x = x * (1 - hold) + -105 * hold;
      const half = (4.4 + Math.sin(t * 8) * 1.1) * (1 - hold) + 5.4 * hold;
      return { x, z, half };
    },
    length: 122,
  },
  {
    id: 'river',
    y: WATER_Y,
    at(t) {
      const x = -170 + t * 146;
      // Wavelength ~48 units, so one camera frame holds a real bend.
      let z = 72.2 + Math.sin(t * Math.PI * 6) * 8.2 + Math.sin(t * Math.PI * 2.1 + 0.7) * 2.2;
      const hold = Math.max(Math.exp(-((x + 44) ** 2) / 140), Math.exp(-((x + 108.5) ** 2) / 90));
      z = z * (1 - hold) + 72 * hold;
      const half = Math.max(3.9, (4.0 + Math.sin(t * 10) * 1.35) * (1 - hold) + 4.6 * hold);
      return { x, z, half };
    },
    length: 146,
  },
];

function bake(course) {
  const step = Math.max(1.4, course.length / 90);
  const samples = [];
  for (let d = 0; d <= course.length; d += step) {
    samples.push(course.at(Math.min(1, d / course.length)));
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const s of samples) {
    minX = Math.min(minX, s.x - s.half);
    maxX = Math.max(maxX, s.x + s.half);
    minZ = Math.min(minZ, s.z - s.half);
    maxZ = Math.max(maxZ, s.z + s.half);
  }
  return { ...course, samples, minX, maxX, minZ, maxZ };
}

const BAKED = COURSES.map(bake);

function distToSeg(x, z, a, b) {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz || 1;
  const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / len2));
  const px = a.x + dx * t;
  const pz = a.z + dz * t;
  return { dist: Math.hypot(x - px, z - pz), half: a.half + (b.half - a.half) * t, x: px, z: pz };
}

/** Nearest wild water, or null when the point is far from every course. */
export function nearestCourse(x, z) {
  let best = null;
  for (const course of BAKED) {
    if (x < course.minX - 8 || x > course.maxX + 8 || z < course.minZ - 8 || z > course.maxZ + 8) continue;
    const { samples } = course;
    for (let i = 1; i < samples.length; i++) {
      const hit = distToSeg(x, z, samples[i - 1], samples[i]);
      if (!best || hit.dist < best.dist) best = { ...hit, id: course.id, y: course.y };
    }
  }
  return best;
}

export function isCourseWater(x, z) {
  const hit = nearestCourse(x, z);
  return Boolean(hit && hit.dist <= hit.half);
}

export function isCoastWater(x, z) {
  if (z < -46 || z > 34) return false;
  return x > coastShoreX(z);
}

function bankGap(x, z) {
  const hit = nearestCourse(x, z);
  if (!hit) return null;
  const outside = hit.dist - hit.half;
  if (outside > 8) return null;
  return { outside: Math.max(0, outside), y: hit.y, id: hit.id };
}

/** Flat shelves with a steep riser, so a ridge reads as steps from the high camera. */
function terrace(h) {
  const step = 2.4;
  const base = Math.floor(h / step) * step;
  const f = (h - base) / step;
  if (f < 0.58) return base + f * 0.22 * step;
  return base + 0.13 * step + smooth((f - 0.58) / 0.42) * 0.87 * step;
}

function shapeHeight(x, z) {
  let h = 0;
  if (z < -72) {
    const rise = smooth((-72 - z) / 10);
    const grey = x < 18;
    const tall = grey ? 2.15 : 1.65;
    const ridge = (grey ? 3.4 : 2.9) + wave(x, z) * (grey ? 1.6 : 1.45) + Math.sin(x * 0.055) * (grey ? 1.5 : 1.15);
    // Highlands roll instead of cutting shelves. Woodland keeps its terraces.
    const ribs = Math.abs(Math.sin(x * 0.09 + 0.6)) * 2.6;
    h = rise * (grey ? ridge * tall * 0.7 + ribs : terrace(ridge * tall));
  } else if (z < -52) {
    h = 0.35 + Math.max(0, wave(x, z)) * 0.7;
  }
  if (x > 96 && z < 32 && z > -50) {
    const inland = smooth((coastShoreX(z) - 1.2 - x) / 18);
    const dune = 2.0 + Math.abs(Math.sin(x * 0.17 + z * 0.13)) * 3.8 + Math.sin(z * 0.22 + x * 0.05) * 1.0;
    h = Math.max(h, terrace(dune * inland));
  }
  if (x < -96 && z > -50 && z < 50) {
    h = Math.max(h, 0.1 + Math.max(0, wave(x * 0.5, z)) * 0.28);
  }
  if (z > 54 && x < -24) {
    h = Math.max(h, 0.28 + Math.max(0, wave(x, z)) * 0.85);
  }
  return h;
}

function landHeight(x, z) {
  const fall = smooth(outsideCity(x, z) / 9);
  let h = shapeHeight(x, z) * fall;
  const bank = bankGap(x, z);
  if (bank && fall > 0.02) {
    const t = smooth(bank.outside / 12);
    const lip = bank.y + 0.1;
    h = lip * (1 - t) + h * t;
  }
  return blendRoad(x, z, h);
}

function footDeck(x, z) {
  const bridge = bridgeAt(x, z);
  if (!bridge || bridge.drive) return null;
  const span = bridge.z1 - bridge.z0;
  const t = Math.min(1, Math.max(0, (z - bridge.z0) / span));
  const end = (zz) => landHeight((bridge.x0 + bridge.x1) / 2, zz);
  const a = end(bridge.z0 - 1.4);
  const b = end(bridge.z1 + 1.4);
  const sag = bridge.kind === 'rope' ? 0.55 : 0.16;
  return a + (b - a) * t - Math.sin(t * Math.PI) * sag;
}

/** Walk surface: footbridge decks, otherwise the shaped land (roads override this). */
export function surfaceHeight(x, z) {
  const deck = footDeck(x, z);
  if (deck !== null) return deck;
  return landHeight(x, z);
}

export function courseRibbons() {
  return BAKED.map((course) => ({ id: course.id, y: course.y, samples: course.samples }));
}
