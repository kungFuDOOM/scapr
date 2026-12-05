// Tree shapes. Choppable trees share one recognisable family (brown forked trunk
// with root flares, faceted canopy); decorative species never use that trunk.
const TRUNK = 0x654a3a;
const PALM_TRUNK = 0x75604a;
const BIRCH = 0xb4ae9e;

// [low, mid, high]
const CANOPY = {
  fresh: [0x344f2d, 0x435e34, 0x556d3b],
  olive: [0x4e5829, 0x5f6931, 0x74793b],
  amber: [0x634f24, 0x77622c, 0x8b7534],
  teal: [0x264238, 0x335041, 0x425f4a],
  coral: [0x5d4623, 0x6e562a, 0x806733],
  gold: [0x6e622a, 0x827433, 0x95853d],
  deep: [0x213826, 0x2c442d, 0x3a5234],
  rust: [0x5f3a24, 0x71472c, 0x815934],
};

/** Prototypes for the gatherable trees. Instances vary yaw and size on top. */
export const CHOPPABLE = [
  ['round', 'fresh'], ['tall', 'amber'], ['broad', 'olive'], ['pine', 'teal'], ['cluster', 'coral'],
  ['tiered', 'deep'], ['round', 'gold'], ['tall', 'fresh'], ['cluster', 'olive'], ['broad', 'rust'],
];

/** A gatherable tree at the batch origin, roughly 3.5 units tall. */
export function choppableTree(b, [shape, palette], rng) {
  const [low, mid, high] = CANOPY[palette];
  const leaf = (r, x, y, z, hex, scale = [1, 1, 1]) =>
    b.ico(r, 1, x, y, z, hex, { bucket: 'leaf', ao: 0.6, jitter: 0.13, scale, ry: rng() * 6 });
  const tier = (r, h, y, hex, sides = 8) =>
    b.cone(r, h, sides, 0, y, 0, hex, { bucket: 'leaf', ao: 0.6, jitter: 0.14, ry: rng() * 6 });

  // the shared trunk
  b.cyl(0.12, 0.2, 1.35, 7, 0, 0.67, 0, TRUNK, { ao: 0.65 });
  b.cyl(0.05, 0.08, 0.65, 5, 0.2, 1.3, 0, TRUNK, { rz: -0.7 });
  b.cyl(0.04, 0.07, 0.5, 5, -0.17, 1.15, 0.05, TRUNK, { rz: 0.8 });
  for (const a of [0.4, 2.5, 4.4]) {
    b.cone(0.09, 0.34, 4, Math.sin(a) * 0.19, 0.1, Math.cos(a) * 0.19, TRUNK, { rx: -0.5, ry: a, ao: 0.7 });
  }

  if (shape === 'tall') {
    leaf(0.86, -0.08, 2.15, 0.04, low, [1.05, 1, 1]);
    leaf(0.66, 0.34, 2.62, -0.12, mid, [1, 0.95, 1.05]);
    leaf(0.54, -0.3, 2.95, 0.12, low);
    leaf(0.42, 0.08, 3.32, 0, high, [1.1, 0.9, 1]);
  } else if (shape === 'broad') {
    leaf(0.9, 0, 2.05, 0, low, [1.15, 0.66, 1.1]);
    leaf(0.62, 0.62, 2.2, 0.15, mid, [1, 0.7, 1]);
    leaf(0.6, -0.65, 2.15, -0.1, low, [1, 0.7, 1]);
    leaf(0.62, 0, 2.62, 0, high, [1.2, 0.62, 1.2]);
  } else if (shape === 'pine') {
    tier(0.98, 1.2, 1.8, low);
    tier(0.76, 1.05, 2.45, mid);
    tier(0.52, 0.95, 3.1, high);
  } else if (shape === 'cluster') {
    b.cyl(0.04, 0.07, 0.85, 5, 0.36, 1.65, 0.05, TRUNK, { rz: -0.8 });
    b.cyl(0.04, 0.07, 0.95, 5, -0.3, 1.75, -0.04, TRUNK, { rz: 0.6 });
    leaf(0.55, 0.66, 2.05, 0.1, mid);
    leaf(0.64, -0.56, 2.4, -0.08, low);
    leaf(0.6, 0.14, 2.96, 0, high);
    leaf(0.36, 0, 1.98, 0.36, mid);
  } else if (shape === 'tiered') {
    b.cyl(0.07, 0.11, 1.7, 6, 0, 2.1, 0, TRUNK);
    leaf(0.98, -0.18, 1.98, 0.05, low, [1.05, 0.66, 1]);
    leaf(0.78, 0.38, 2.5, -0.15, mid, [1, 0.7, 1]);
    leaf(0.62, -0.22, 3.02, 0.1, high, [1.1, 0.72, 1]);
  } else {
    leaf(0.82, 0, 2.05, 0, low, [1, 0.9, 1]);
    leaf(0.6, 0.5, 1.9, 0.22, mid);
    leaf(0.55, -0.52, 1.95, -0.14, low);
    leaf(0.58, 0.05, 2.68, -0.04, high, [1, 0.92, 1]);
    leaf(0.4, -0.18, 2.2, 0.55, mid);
  }
}

// No palms or blossom in the random mix; both can still be asked for by name.
export const DECOR_KINDS = ['round', 'pine', 'pine', 'columnar', 'bushy', 'birch', 'umbrella', 'pine'];

/** A scenery-only tree merged into whatever batch it is given. */
export function decorTree(b, kind, x, y, z, s, rng) {
  const leaf = (r, dx, dy, dz, hex, scale = [1, 1, 1]) =>
    b.ico(r * s, 0, x + dx * s, y + dy * s, z + dz * s, hex, { bucket: 'leaf', ao: 0.55, jitter: 0.16, scale, ry: rng() * 6 });
  const stem = (rt, rb, h, dx, dy, hex = 0x6b4a42, rz = 0) =>
    b.cyl(rt * s, rb * s, h * s, 5, x + dx * s, y + dy * s, z, hex, { rz, ao: 0.7 });
  const cone = (r, h, dy, hex, sides = 7) =>
    b.cone(r * s, h * s, sides, x, y + dy * s, z, hex, { bucket: 'leaf', ao: 0.55, jitter: 0.12, ry: rng() * 6 });

  if (kind === 'pine') {
    const hex = rng.pick([0x29412e, 0x243a33, 0x3a4a29]);
    stem(0.09, 0.13, 0.6, 0, 0.3);
    cone(0.82, 1.15, 1.05, hex);
    cone(0.63, 1, 1.7, hex);
    cone(0.43, 0.9, 2.35, hex);
  } else if (kind === 'palm') {
    const lean = rng.range(-0.08, 0.08);
    for (let k = 0; k < 4; k++) stem(0.085, 0.12, 0.72, lean * k * k * 0.7, 0.36 + k * 0.68, PALM_TRUNK, -lean * k);
    const top = lean * 9 * 0.7;
    const turn = rng() * 6;
    const hex = rng.pick([0x56663a, 0x6a6e3c, 0x44583c]);
    for (let k = 0; k < 7; k++) {
      const a = turn + (k / 7) * Math.PI * 2;
      b.cone(0.22 * s, 1.35 * s, 4, x + (top + Math.sin(a) * 0.62) * s, y + 2.72 * s, z + Math.cos(a) * 0.62 * s, hex,
        { bucket: 'leaf', ry: a, rx: Math.PI / 2 + 0.34, scale: [1, 1, 0.28], jitter: 0.14 });
    }
    leaf(0.17, top / s, 2.88, 0, 0x6e5a36);
  } else if (kind === 'columnar') {
    const hex = rng.pick([0x2f432c, 0x3c4a29, 0x283d34]);
    stem(0.09, 0.13, 0.7, 0, 0.35);
    leaf(0.55, -0.05, 1.3, 0, hex, [1.1, 1.5, 1]);
    leaf(0.42, 0.18, 2, 0.05, hex, [1, 1.35, 1]);
    leaf(0.28, -0.08, 2.55, -0.04, hex, [1, 1.4, 1]);
  } else if (kind === 'bushy') {
    const hex = rng.pick([0x3e5433, 0x565d2e, 0x67582f]);
    stem(0.12, 0.17, 0.45, 0, 0.22);
    leaf(0.72, 0, 0.82, 0, hex, [1.15, 0.8, 1.1]);
    leaf(0.48, 0.55, 0.62, 0.2, hex);
    leaf(0.44, -0.55, 0.65, -0.18, hex);
    leaf(0.4, 0.05, 1.32, 0, hex);
  } else if (kind === 'birch') {
    stem(0.065, 0.1, 2.1, 0, 1.05, BIRCH);
    for (const dy of [0.45, 0.95, 1.4]) stem(0.092, 0.095, 0.05, 0, dy, 0x3e3a34);
    const hex = rng.pick([0x857a38, 0x66743c, 0x8e6e34]);
    leaf(0.46, 0.12, 1.9, 0.05, hex, [1, 1.25, 1]);
    leaf(0.38, -0.22, 2.35, -0.05, hex, [1, 1.2, 1]);
    leaf(0.32, 0.08, 2.8, 0, hex, [1, 1.2, 1]);
  } else if (kind === 'umbrella') {
    const hex = rng.pick([0x384c33, 0x4a562f, 0x304438]);
    stem(0.09, 0.15, 1.9, 0, 0.95);
    stem(0.05, 0.07, 0.9, 0.3, 1.85, 0x6b4a42, -0.8);
    leaf(0.95, 0, 2.35, 0, hex, [1.3, 0.38, 1.3]);
    leaf(0.6, 0.65, 2.15, 0.2, hex, [1.1, 0.4, 1.1]);
  } else if (kind === 'blossom') {
    // a gnarled crab apple: the kind name stays, the pink does not
    const hex = rng.pick([0x5c5e34, 0x6c5630, 0x4a5a36]);
    stem(0.09, 0.14, 1.2, 0, 0.6, 0x4b3a30);
    leaf(0.68, 0, 1.65, 0, hex, [1.1, 0.85, 1.1]);
    leaf(0.42, 0.55, 1.5, 0.1, hex);
    leaf(0.4, -0.45, 2, -0.1, hex);
  } else {
    const hex = rng.pick([0x3b5433, 0x4a5d31, 0x6d522a, 0x603f27]);
    stem(0.12, 0.18, 1.1, 0, 0.5);
    leaf(0.95, 0, 1.75, 0, hex);
    leaf(0.5, 0.3, 2.45, 0, hex);
  }
}
