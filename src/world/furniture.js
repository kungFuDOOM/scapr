// Street furniture models, several of each. They are drawn at the batch origin
// and merged into the scenery, so extra styles cost no extra draw calls.

const DARK = 0x292a27;
const STEEL = 0x6e736f;
const STONE = 0x948f82;
const WOOD = 0x7d6246;
const TEAL = 0x3f5a54;
const CORAL = 0x8a503e;
const AMBER = 0xa8802f;
const WARM = 0xd9a968;
const IRON = 0x2f3a34;
const HALF_PI = Math.PI / 2;
const FLOWERS = [0xb0a678, 0x9a8c4a, 0x8a8466]; // seed heads more than blooms

/** Street lights. The head reaches toward +z; returns how far the pool sits. */
export const LIGHTS = {
  arm(b) {
    b.cyl(0.14, 0.18, 0.35, 8, 0, 0.17, 0, DARK);
    b.cyl(0.055, 0.085, 3.7, 6, 0, 1.95, 0, DARK, { bucket: 'metal' });
    b.box(0.08, 0.08, 0.95, 0, 3.8, 0.45, DARK, { bucket: 'metal' });
    b.round(0.34, 0.15, 0.58, 0.06, 0, 3.78, 0.98, DARK, { bucket: 'metal' });
    b.box(0.25, 0.06, 0.45, 0, 3.69, 0.98, WARM, { bucket: 'glow', boost: 3.4 });
    return 1.2;
  },
  heritage(b) {
    b.cyl(0.16, 0.22, 0.5, 8, 0, 0.25, 0, IRON);
    b.cyl(0.05, 0.08, 2.7, 8, 0, 1.8, 0, IRON, { bucket: 'metal' });
    b.box(0.72, 0.05, 0.05, 0, 2.75, 0, IRON, { bucket: 'metal' });
    b.cyl(0.23, 0.14, 0.42, 6, 0, 3.36, 0, 0xffd9a0, { bucket: 'glow', boost: 2.2, ao: 0.6 });
    b.cyl(0.16, 0.13, 0.07, 6, 0, 3.12, 0, IRON);
    b.cone(0.34, 0.24, 6, 0, 3.69, 0, IRON, { bucket: 'metal' });
    b.ico(0.06, 0, 0, 3.86, 0, AMBER);
    return 0.35;
  },
  curve(b) {
    b.cyl(0.13, 0.15, 0.25, 10, 0, 0.12, 0, 0x4f8288);
    b.cyl(0.06, 0.08, 3, 8, 0, 1.6, 0, 0x4f8288, { bucket: 'metal' });
    b.cyl(0.05, 0.06, 0.6, 8, 0, 3.33, 0.17, 0x4f8288, { bucket: 'metal', rx: 0.62 });
    b.cyl(0.04, 0.05, 0.6, 8, 0, 3.6, 0.62, 0x4f8288, { bucket: 'metal', rx: 1.3 });
    b.cyl(0.12, 0.32, 0.2, 10, 0, 3.6, 0.98, 0x4f8288, { bucket: 'metal' });
    b.cyl(0.22, 0.22, 0.05, 10, 0, 3.48, 0.98, 0xd8f4ff, { bucket: 'glow', boost: 3 });
    return 1.15;
  },
  twin(b) {
    b.box(0.3, 0.3, 0.3, 0, 0.15, 0, DARK);
    b.box(0.13, 3.9, 0.13, 0, 2.05, 0, STEEL, { bucket: 'metal' });
    b.box(1.5, 0.07, 0.07, 0, 3.85, 0, STEEL, { bucket: 'metal' });
    for (const x of [-0.72, 0.72]) {
      b.box(0.42, 0.11, 0.3, x, 3.9, 0.08, DARK, { bucket: 'metal' });
      b.box(0.34, 0.05, 0.22, x, 3.82, 0.08, WARM, { bucket: 'glow', boost: 3.2 });
    }
    b.box(0.04, 0.75, 0.42, 0, 2.75, 0.3, CORAL);
    return 0.6;
  },
};

export const BENCHES = {
  slat(b) {
    for (const dz of [-0.12, 0.04, 0.2]) b.box(0.95, 0.06, 0.13, 0, 0.44, dz, WOOD, { jitter: 0.12 });
    for (const y of [0.62, 0.79]) b.box(0.95, 0.12, 0.05, 0, y, -0.24, WOOD, { rx: -0.14 });
    for (const x of [-0.38, 0.38]) {
      b.box(0.07, 0.44, 0.42, x, 0.22, 0.03, DARK, { bucket: 'metal' });
      b.box(0.07, 0.45, 0.06, x, 0.66, -0.25, DARK, { bucket: 'metal', rx: -0.14 });
    }
  },
  stone(b) {
    b.round(1, 0.16, 0.46, 0.05, 0, 0.42, 0, STONE, { ao: 0.85 });
    for (const x of [-0.32, 0.32]) b.box(0.18, 0.36, 0.36, x, 0.18, 0, 0xa99d98, { ao: 0.7 });
    b.box(0.86, 0.04, 0.3, 0, 0.52, 0, 0x8a5c46);
  },
  loop(b, hex) {
    b.box(0.98, 0.07, 0.42, 0, 0.44, 0.02, hex, { bucket: 'metal' });
    for (let k = 0; k < 6; k++) b.box(0.08, 0.38, 0.05, -0.42 + k * 0.168, 0.7, -0.22, hex, { bucket: 'metal', rx: -0.12 });
    b.cyl(0.04, 0.04, 1, 6, 0, 0.9, -0.25, hex, { bucket: 'metal', rz: HALF_PI });
    for (const x of [-0.49, 0.49]) {
      b.cyl(0.23, 0.23, 0.06, 10, x, 0.28, 0, DARK, { bucket: 'metal', rz: HALF_PI });
      b.box(0.07, 0.06, 0.4, x, 0.62, 0, DARK, { bucket: 'metal' });
    }
  },
  log(b) {
    b.cyl(0.19, 0.19, 1.05, 8, 0, 0.34, 0.04, 0x8a604c, { rz: HALF_PI, ao: 0.7 });
    b.box(1, 0.06, 0.3, 0, 0.52, 0.04, 0xd6a877);
    b.cyl(0.1, 0.1, 1.05, 7, 0, 0.82, -0.24, 0x8a604c, { rz: HALF_PI });
    for (const x of [-0.34, 0.34]) {
      b.box(0.16, 0.2, 0.4, x, 0.1, 0.02, 0x6b4a42);
      b.box(0.09, 0.8, 0.09, x, 0.45, -0.25, 0x6b4a42);
    }
  },
};

function bloom(b, rng, x, y, z, spread, n) {
  const hex = rng.pick(FLOWERS);
  for (let k = 0; k < n; k++) b.ico(0.06, 0, x + rng.range(-spread, spread), y + rng() * 0.16, z + rng.range(-spread, spread), hex);
}

const bush = (b, rng, x, y, z, r) =>
  b.ico(r, 0, x, y, z, rng.pick([0x445a34, 0x586438, 0x3a4c36]), { bucket: 'leaf', ao: 0.55, jitter: 0.18, ry: rng() * 6 });

/** Planters; all stay within one walk tile. */
export const PLANTERS = {
  square(b, rng, hex) {
    b.round(0.86, 0.46, 0.86, 0.07, 0, 0.23, 0, hex, { ao: 0.72 });
    b.box(0.7, 0.04, 0.7, 0, 0.47, 0, 0x4d3a3c);
    bush(b, rng, -0.1, 0.68, -0.05, 0.33);
    bush(b, rng, 0.2, 0.6, 0.16, 0.22);
    bloom(b, rng, 0, 0.7, 0.05, 0.3, 4);
  },
  pot(b, rng) {
    b.cyl(0.45, 0.3, 0.56, 12, 0, 0.28, 0, 0xc4745a, { ao: 0.7 });
    b.cyl(0.49, 0.49, 0.09, 12, 0, 0.57, 0, 0xd9896c);
    bush(b, rng, 0, 0.8, 0, 0.36);
    bloom(b, rng, 0, 1, 0, 0.25, 6);
  },
  trough(b, rng, hex) {
    b.box(0.96, 0.36, 0.5, 0, 0.26, 0, 0x8a5c46, { ao: 0.7, jitter: 0.1 });
    for (const x of [-0.36, 0.36]) b.box(0.12, 0.09, 0.56, x, 0.045, 0, DARK);
    b.box(1.02, 0.06, 0.56, 0, 0.45, 0, hex);
    for (const x of [-0.3, 0, 0.3]) bush(b, rng, x, 0.57, 0, 0.17);
    bloom(b, rng, 0, 0.66, 0, 0.35, 7);
  },
  /** Once a clipped shrub; now a concrete tub gone to scrub. */
  topiary(b, rng, hex) {
    b.box(0.78, 0.55, 0.78, 0, 0.27, 0, hex, { ao: 0.65, tex: 'concrete' });
    b.box(0.86, 0.1, 0.86, 0, 0.58, 0, STONE, { tex: 'concrete' });
    bush(b, rng, -0.08, 0.72, 0.04, 0.25);
    bush(b, rng, 0.2, 0.66, -0.15, 0.15);
    b.cyl(0.015, 0.025, 0.7, 4, 0.1, 0.95, 0.08, 0x5a4636, { rz: -0.3 });
  },
  /** Not a planter at all: a dented street cabinet on a concrete plinth. */
  utility(b, rng) {
    b.box(0.86, 0.12, 0.6, 0, 0.06, 0, STONE, { tex: 'concrete' });
    b.box(0.72, 1.02, 0.44, 0, 0.63, 0, 0x626a60, { ao: 0.65, jitter: 0.1, tex: 'concrete' });
    b.box(0.8, 0.08, 0.52, 0, 1.17, 0, 0x494f49, { rx: 0.08 });
    b.box(0.03, 0.88, 0.02, 0, 0.62, 0.23, DARK);
    for (const y of [0.9, 0.96, 1.02]) b.box(0.24, 0.025, 0.02, -0.18, y, 0.23, DARK);
    b.box(0.2, 0.16, 0.015, 0.18, 0.86, 0.228, AMBER);
    b.box(rng.range(0.18, 0.3), 0.2, 0.012, rng.range(-0.15, 0.15), 0.45, 0.228, 0xa8a290, { rz: rng.range(-0.2, 0.2) });
    b.cyl(0.025, 0.025, 0.9, 4, 0.4, 0.5, -0.1, DARK, { bucket: 'metal' });
  },
};

export const BINS = {
  drum(b) {
    b.cyl(0.27, 0.23, 0.66, 10, 0, 0.33, 0, TEAL, { ao: 0.7 });
    b.cyl(0.3, 0.3, 0.1, 10, 0, 0.72, 0, DARK, { bucket: 'metal' });
  },
  twin(b) {
    for (const [x, hex] of [[-0.19, 0x4f77a8], [0.19, 0x6f9a5c]]) {
      b.box(0.34, 0.74, 0.4, x, 0.37, 0, hex, { ao: 0.7 });
      b.box(0.36, 0.08, 0.44, x, 0.8, 0, DARK, { rx: 0.14 });
      b.box(0.18, 0.05, 0.02, x, 0.62, 0.21, 0xf0e8dc);
    }
  },
  slats(b) {
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      b.box(0.11, 0.68, 0.045, Math.sin(a) * 0.26, 0.38, Math.cos(a) * 0.26, WOOD, { ry: a, jitter: 0.12 });
    }
    b.cyl(0.22, 0.22, 0.62, 8, 0, 0.35, 0, DARK);
    b.cyl(0.32, 0.32, 0.07, 10, 0, 0.76, 0, IRON, { bucket: 'metal' });
  },
};

/** Low park path lamps. */
export const PATH_LAMPS = [
  (b) => {
    b.cyl(0.05, 0.07, 1, 6, 0, 0.5, 0, DARK, { bucket: 'metal' });
    b.ico(0.15, 0, 0, 1.08, 0, WARM, { bucket: 'glow', boost: 2.8 });
    b.cone(0.22, 0.12, 8, 0, 1.28, 0, DARK);
  },
  (b) => {
    b.cyl(0.08, 0.11, 0.68, 8, 0, 0.34, 0, 0xe8dccb);
    b.cyl(0.13, 0.13, 0.16, 8, 0, 0.76, 0, WARM, { bucket: 'glow', boost: 2.4 });
    b.cone(0.31, 0.24, 10, 0, 0.96, 0, CORAL);
  },
  (b) => {
    b.box(0.1, 1.15, 0.1, 0, 0.57, 0, 0x8a5c46);
    b.box(0.26, 0.28, 0.26, 0, 1.28, 0, 0xffd9a0, { bucket: 'glow', boost: 2.2 });
    for (const x of [-0.13, 0.13]) for (const z of [-0.13, 0.13]) b.box(0.035, 0.3, 0.035, x, 1.28, z, DARK);
    b.box(0.36, 0.06, 0.36, 0, 1.46, 0, DARK);
  },
];

/** A cheap pavement table with odd seats; 'square' ones get a patched tarp. */
export function cafeTable(b, shape, hex) {
  b.cyl(0.34, 0.34, 0.05, 7, 0, 0.72, 0, 0x8d877a, { rz: 0.05, jitter: 0.2 });
  b.cyl(0.035, 0.035, 0.72, 5, 0, 0.36, 0, STEEL, { bucket: 'metal' });
  b.box(0.42, 0.05, 0.42, 0, 0.03, 0, DARK, { ry: 0.5 });
  if (shape === 'square') {
    // a tarp sagging off a bent pole
    b.cyl(0.03, 0.03, 1.3, 5, 0.03, 1.36, 0, STEEL, { bucket: 'metal', rz: -0.05 });
    b.box(1.14, 0.05, 1.02, 0.07, 2, 0, hex, { rz: -0.13, rx: 0.07, jitter: 0.16, tex: 'plaster' });
    b.box(0.34, 0.02, 0.3, 0.3, 2, 0.18, 0x77705e, { rz: -0.13, rx: 0.07 });
    b.box(0.5, 0.18, 0.03, -0.2, 1.86, 0.55, hex, { rz: -0.2, jitter: 0.2 });
  }
  b.cyl(0.06, 0.05, 0.14, 6, 0.15, 0.81, 0.05, 0x6e5238);
  b.box(0.16, 0.03, 0.13, -0.12, 0.76, -0.08, 0xa49c86, { ry: 0.7 });
  // an upturned crate and a plastic chair that does not match it
  b.box(0.3, 0.36, 0.3, -0.52, 0.18, 0.06, WOOD, { ry: 0.35, jitter: 0.18, tex: 'planks' });
  b.box(0.28, 0.05, 0.28, 0.52, 0.43, -0.03, 0x55584f);
  b.box(0.05, 0.36, 0.28, 0.65, 0.64, -0.03, 0x55584f, { rz: -0.12 });
  for (const x of [0.42, 0.62]) b.box(0.04, 0.42, 0.24, x, 0.21, -0.03, DARK);
}

/** Slim signs. None of them block a tile. */
export const SIGNPOSTS = {
  aframe(b, hex) {
    for (const s of [-1, 1]) {
      b.box(0.4, 0.62, 0.04, 0, 0.3, s * 0.11, 0x8a5c46, { rx: -s * 0.33 });
      b.box(0.31, 0.42, 0.015, 0, 0.33, s * 0.128, 0x2c3140, { rx: -s * 0.33 });
      b.box(0.2, 0.05, 0.012, 0, 0.42, s * 0.108, hex, { rx: -s * 0.33 });
    }
  },
  wayfinder(b) {
    b.cyl(0.045, 0.06, 2.2, 6, 0, 1.1, 0, DARK, { bucket: 'metal' });
    [[2.08, 0.3, TEAL], [1.84, -1.2, CORAL], [1.6, 1.9, AMBER]].forEach(([y, ry, hex]) => {
      b.at(0, y, 0, ry, () => {
        b.box(0.62, 0.18, 0.05, 0.31, 0, 0, hex);
        b.cone(0.127, 0.14, 4, 0.69, 0, 0, hex, { rz: -HALF_PI, scale: [1, 1, 0.3] });
        b.box(0.38, 0.035, 0.06, 0.31, 0, 0, 0xf3ead9);
      });
    });
    b.ico(0.08, 0, 0, 2.26, 0, AMBER);
  },
  street(b) {
    b.cyl(0.035, 0.045, 2.35, 6, 0, 1.17, 0, STEEL, { bucket: 'metal' });
    b.box(0.74, 0.17, 0.045, 0, 2.38, 0, 0x2f6f55);
    b.box(0.045, 0.17, 0.74, 0, 2.19, 0, 0x2f6f55);
    b.box(0.5, 0.035, 0.055, 0, 2.38, 0, 0xf3ead9);
    b.box(0.055, 0.035, 0.5, 0, 2.19, 0, 0xf3ead9);
  },
  parking(b) {
    b.cyl(0.035, 0.045, 1.75, 6, 0, 0.87, 0, STEEL, { bucket: 'metal' });
    b.cyl(0.25, 0.25, 0.06, 14, 0, 1.9, 0, 0x3d5f9c, { rx: HALF_PI });
    b.box(0.07, 0.28, 0.08, -0.06, 1.9, 0, 0xf3ead9);
    b.box(0.13, 0.13, 0.08, 0.04, 1.96, 0, 0xf3ead9);
  },
};
