// The six towers inside the playable blocks, one silhouette each. Every drawer
// works around the footprint centre; +z is the street side.
import {
  DARK, METAL, CONCRETE, WARM, acUnit, antenna, parapet, waterTank, dish, shrub,
  roofBed, pergola, fireEscape, awning, litWindow,
} from './rooftops.js';

const HALF_PI = Math.PI / 2;

/** Rectangle with its corners cut off. */
const chamfered = (w, d, c) => [
  [-w / 2 + c, -d / 2], [w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c],
  [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c],
];

/** Stone art-deco shaft in three tiers with pilasters and a spire. */
function deco(b, { h, style, tint, crown }, w, d) {
  const STONE = 0xd6c4a8;
  const base = 2.5;
  b.box(w + 0.15, base, d + 0.15, 0, base / 2, 0, STONE, { ao: 0.68 });
  b.box(w + 0.35, 0.2, d + 0.35, 0, base + 0.1, 0, 0xeadbc0);
  const f = d / 2 + 0.08;
  litWindow(b, 0, 0.9, f, 1.1, 1.7);
  b.cyl(0.62, 0.62, 0.08, 12, 0, 1.76, f - 0.01, 0xeadbc0, { rx: HALF_PI });
  b.box(1.9, 0.14, 0.55, 0, 2.05, f + 0.22, crown, { bucket: 'metal' });
  b.box(1.75, 0.06, 0.06, 0, 1.97, f + 0.47, WARM, { bucket: 'glow', boost: 2.4 });
  for (const x of [-1.55, 1.55]) litWindow(b, x, 1.2, f, 0.5, 1.5);

  let y = base + 0.2;
  for (const [k, top] of [[1, h * 0.58], [0.76, h * 0.82], [0.52, h]]) {
    const tw = w * k;
    const td = d * k;
    b.facade(tw, top - y, td, 0, y, 0, style, tint, { seed: k * 40, ao: 0.75 });
    const ph = top - y + 0.45;
    for (const t of [-0.5, -0.17, 0.17, 0.5]) {
      for (const s of [-1, 1]) {
        b.box(0.17, ph, 0.17, t * tw, y + ph / 2, (s * td) / 2, STONE, { ao: 0.7 });
        b.box(0.17, ph, 0.17, (s * tw) / 2, y + ph / 2, t * td, STONE, { ao: 0.7 });
      }
    }
    b.box(tw + 0.12, 0.2, td + 0.12, 0, top + 0.1, 0, 0xeadbc0);
    y = top + 0.2;
  }
  b.box(w * 0.36, 0.6, d * 0.36, 0, y + 0.3, 0, crown, { ao: 0.8 });
  b.cone(w * 0.24, 1.7, 4, 0, y + 1.45, 0, crown, { bucket: 'metal', ry: Math.PI / 4 });
  antenna(b, 0, y + 2.2, 0, 1.2);
}

/** Curtain-wall tower with cut corners, a stepped top and a slanted glass cap. */
function chamfer(b, { h, style, tint, crown }, w, d) {
  const lobby = 1.7;
  b.slab(chamfered(w - 0.7, d - 0.7, 0.9), lobby, 0, DARK, { ao: 0.7 });
  b.slab(chamfered(w - 0.62, d - 0.62, 0.9), 0.95, 0.3, WARM, { bucket: 'glow', ao: 0.4 });
  for (const [x, z] of chamfered(w - 0.1, d - 0.1, 1.1)) b.cyl(0.1, 0.12, lobby, 6, x, lobby / 2, z, 0xe2ddd8, { ao: 0.75 });
  b.slab(chamfered(w + 0.3, d + 0.3, 1.2), 0.22, lobby, crown);

  const low = h * 0.64;
  const high = h * 0.88;
  b.facadePoly(chamfered(w, d, 1.1), low - lobby - 0.22, lobby + 0.22, style, tint, { seed: 3 });
  b.slab(chamfered(w + 0.2, d + 0.2, 1.15), 0.24, low, 0xe2ddd8);
  for (const x of [-w * 0.34, w * 0.34]) shrub(b, x, low + 0.2, d * 0.34, 0.3);
  const uw = w * 0.74;
  const ud = d * 0.74;
  b.facadePoly(chamfered(uw, ud, 0.9), high - low - 0.24, low + 0.24, style, tint, { seed: 9, ao: 0.85 });
  b.slab(chamfered(uw + 0.16, ud + 0.16, 0.95), 0.16, high, crown, { bucket: 'glow', boost: 1.9 });
  // wedge cap, tallest at the back so the slope faces the street
  b.prism([[-ud * 0.4, 0], [ud * 0.4, 0], [ud * 0.4, 0.35], [-ud * 0.4, 2.1]], uw * 0.74, 0, high + 0.16, 0, 0x4f9aa4, { bucket: 'metal', ao: 0.6 });
  antenna(b, -uw * 0.22, high + 1.9, -ud * 0.32, 2.4);
  // light blade up one corner
  b.box(0.14, low - lobby - 0.6, 0.14, w / 2 - 0.52, (low + lobby) / 2, d / 2 - 0.52, crown, { bucket: 'glow', boost: 2.2, ry: Math.PI / 4 });
}

/** Brick walk-up: two little shopfronts, a stoop, fire escapes and a water tower. */
function walkup(b, { h, style, tint, crown }, w, d) {
  const BRICK = 0x8c4c40;
  const base = 2.3;
  const f = d / 2;
  b.box(w, base, d, 0, base / 2, 0, BRICK, { ao: 0.7 });
  b.box(w + 0.18, 0.2, d + 0.18, 0, base + 0.05, 0, crown);
  b.facade(w, h - base, d, 0, base + 0.1, 0, style, tint, { seed: 13, ao: 0.75 });
  for (const [x, glow, colors] of [[-1.72, 0xffd9a0, [0x2f7f83, 0x3f9396]], [1.72, 0xbfe8ff, [0xe9a23b, 0xf2c063]]]) {
    litWindow(b, x, 0.95, f + 0.02, 1.45, 1.15, glow);
    awning(b, 1.8, x, 2.05, f, colors, 'dome');
  }
  // stoop and door
  for (let k = 0; k < 3; k++) b.box(1.2 - k * 0.14, 0.12, 0.2, 0, 0.06 + k * 0.12, f + 0.46 - k * 0.18, CONCRETE);
  b.box(0.82, 1.6, 0.08, 0, 1.14, f + 0.03, crown);
  b.box(0.62, 1.42, 0.06, 0, 1.08, f + 0.07, 0x2f5d5a);
  b.box(0.5, 0.22, 0.04, 0, 1.96, f + 0.08, WARM, { bucket: 'glow', boost: 1.4 });
  b.prism([[-0.02, 0], [0.4, 0], [-0.02, 0.28]], 1.1, 0, 2.05, f, 0x5d4a55);

  fireEscape(b, -1.35, f, 3.5, h - 1);
  b.at(w / 2, 0, 0, HALF_PI, () => fireEscape(b, 0.3, 0, 3.5, h - 1));
  // bracketed cornice
  b.box(w + 0.45, 0.24, d + 0.45, 0, h + 0.18, 0, crown);
  for (let x = -w / 2 + 0.2; x <= w / 2; x += 0.46) b.box(0.14, 0.2, 0.16, x, h - 0.02, f + 0.1, crown);
  b.box(w, 0.12, d, 0, h + 0.32, 0, 0x6d6674);
  parapet(b, w - 0.1, d - 0.1, h + 0.3, BRICK, 0.42);
  waterTank(b, w * 0.22, h + 0.36, -d * 0.12, 1.55);
  for (const x of [-w * 0.38, -w * 0.2]) {
    b.box(0.4, 1, 0.4, x, h + 0.85, -d * 0.28, BRICK, { ao: 0.75 });
    b.box(0.5, 0.1, 0.5, x, h + 1.38, -d * 0.28, DARK);
  }
  b.prism([[-0.55, 0], [0.55, 0], [0.55, 0.45], [-0.55, 0.95]], 1, -w * 0.28, h + 0.36, d * 0.18, 0x7d6a70);
}

/** Concrete slabs stacked off-centre on stilts beside a service core. */
function stacked(b, { h, style, tint, crown }, w, d) {
  const SLAB = 0xcbc4be;
  const stilts = 2.2;
  for (const x of [-w * 0.38, w * 0.38]) {
    for (const z of [-d * 0.36, d * 0.36]) b.box(0.42, stilts, 0.42, x, stilts / 2, z, SLAB, { ao: 0.65 });
  }
  b.box(w * 0.55, stilts, d * 0.5, 0, stilts / 2, -0.2, DARK, { ao: 0.7 });
  b.box(w * 0.57, 1.1, d * 0.52, 0, 0.85, -0.2, 0x9fd6ff, { bucket: 'glow', boost: 0.75, ao: 0.35 });

  const shifts = [[0, 0], [0.34, -0.12], [-0.12, 0.14], [0.26, -0.05]];
  const each = (h - stilts) / shifts.length;
  shifts.forEach(([dx, dz], k) => {
    const y = stilts + k * each;
    const bw = w - (k % 2 ? 0.75 : 0.45);
    const bd = d - (k % 2 ? 0.35 : 0.75);
    b.box(bw + 0.32, 0.34, bd + 0.32, dx, y + 0.17, dz, SLAB, { ao: 0.85 });
    b.facade(bw, each - 0.34, bd, dx, y + 0.34, dz, style, tint, { seed: k * 11, ao: 0.7 });
    if (k % 2) b.box(bw + 0.34, 0.08, 0.08, dx, y + 0.17, dz + bd / 2 + 0.17, crown, { bucket: 'glow', boost: 1.6 });
  });
  b.box(w - 0.1, 0.34, d - 0.4, 0.1, h + 0.17, 0, SLAB);
  // service core with a lit stair slit
  const cx = -w / 2 + 0.45;
  const cz = d / 2 - 0.55;
  b.box(1.05, h + 1.5, 1.15, cx, (h + 1.5) / 2, cz, 0x9a9594, { ao: 0.6 });
  b.box(0.18, h - 1.4, 0.05, cx, h / 2 + 0.6, cz + 0.59, crown, { bucket: 'glow', boost: 1.5, ao: 0.6 });
  b.box(1.2, 0.18, 1.3, cx, h + 1.58, cz, DARK);
  antenna(b, cx, h + 1.66, cz, 2.9);
  // landing pad
  b.cyl(1.35, 1.35, 0.14, 14, 0.8, h + 0.42, -0.1, 0x55586a);
  b.cyl(1.12, 1.12, 0.02, 14, 0.8, h + 0.5, -0.1, crown);
  b.cyl(1, 1, 0.025, 14, 0.8, h + 0.505, -0.1, 0x55586a);
  for (const x of [0.46, 1.14]) b.box(0.14, 0.02, 0.9, x, h + 0.53, -0.1, 0xf0e8dc);
  b.box(0.7, 0.02, 0.14, 0.8, h + 0.53, -0.1, 0xf0e8dc);
  dish(b, -0.9, h + 0.34, -d * 0.28, -0.5, 1.2);
}

/** Painted apartments stepping back into roof gardens over a colonnade. */
function terrace(b, { h, style, tint, crown }, w, d, rng) {
  const TRIM = 0xf2e6d6;
  const arcade = 2;
  b.box(w - 0.9, arcade, d - 0.9, -0.45, arcade / 2, -0.45, 0x7a5a60, { ao: 0.7 });
  for (let z = -d / 2 + 0.2; z <= d / 2; z += (d - 0.34) / 4) b.cyl(0.13, 0.15, arcade, 8, w / 2 - 0.15, arcade / 2, z, TRIM, { ao: 0.75 });
  for (let x = -w / 2 + 0.2; x < w / 2 - 0.5; x += (w - 0.34) / 3) b.cyl(0.13, 0.15, arcade, 8, x, arcade / 2, d / 2 - 0.15, TRIM, { ao: 0.75 });
  for (const x of [-1.3, 0.4]) litWindow(b, x, 0.9, d / 2 - 0.88, 1, 1.3);
  b.at(w / 2 - 0.9, 0, 0, HALF_PI, () => {
    for (const x of [-1.2, 0.8]) litWindow(b, x, 0.9, 0.02, 1.1, 1.3);
  });
  b.box(w + 0.12, 0.26, d + 0.12, 0, arcade + 0.13, 0, TRIM);

  const tiers = [
    [w, d, 0, 0, arcade + 0.26, h * 0.46],
    [w - 1.25, d - 1.8, -0.62, -0.9, h * 0.46, h * 0.73],
    [w - 2.35, d - 3.3, -1.17, -1.65, h * 0.73, h],
  ];
  tiers.forEach(([tw, td, x, z, y0, y1], k) => {
    b.facade(tw, y1 - y0, td, x, y0, z, style, tint, { seed: 30 + k, ao: 0.78 });
    b.box(tw + 0.16, 0.18, td + 0.16, x, y1 + 0.02, z, TRIM);
    const next = tiers[k + 1];
    if (!next) return;
    const y = y1 + 0.11;
    b.box(tw, 0.5, 0.05, x, y + 0.25, z + td / 2, 0x9fc9c8, { bucket: 'clear' });
    b.box(tw + 0.06, 0.06, 0.08, x, y + 0.52, z + td / 2, crown);
    b.box(0.08, 0.06, td, x + tw / 2, y + 0.52, z, crown);
    b.box(0.05, 0.5, td, x + tw / 2, y + 0.25, z, 0x9fc9c8, { bucket: 'clear' });
    roofBed(b, x - 0.3, y, z + td / 2 - 0.35, tw * 0.55, 0.36, rng);
    roofBed(b, x + tw / 2 - 0.35, y, z - 0.35, 0.36, td * 0.5, rng);
    // a small potted tree on the corner
    b.cyl(0.05, 0.07, 0.7, 5, x + tw / 2 - 0.45, y + 0.35, z + td / 2 - 0.45, 0x6b4a42);
    shrub(b, x + tw / 2 - 0.45, y + 0.55, z + td / 2 - 0.45, 0.4, k ? 0xe0a458 : 0x578a62);
  });
  const [tw, td, x, z, , top] = tiers[2];
  pergola(b, x, top + 0.1, z, tw - 0.5, td - 0.5);
  acUnit(b, 1.35, h * 0.46 + 0.11, -d * 0.36, 0.7);
}

/** Low pastel apartments under a pitched tile roof, with balconies. */
function gable(b, { h, style, tint, crown }, w, d) {
  const CREAM = 0xf0e2cf;
  const base = 2;
  const eaves = 4.05;
  const f = d / 2;
  b.box(w, base, d, 0, base / 2, 0, CREAM, { ao: 0.72 });
  for (const x of [-1.85, -0.65]) litWindow(b, x, 0.9, f + 0.02, 0.95, 1.15, 0xffd9a0);
  litWindow(b, 1.9, 0.95, f + 0.02, 0.9, 1.1, 0xffd9a0);
  b.box(0.8, 1.55, 0.08, 0.7, 0.78, f + 0.03, crown);
  b.cyl(0.4, 0.4, 0.08, 12, 0.7, 1.55, f + 0.025, crown, { rx: HALF_PI });
  awning(b, 2.5, -1.25, 1.88, f, [0x2f6f73, 0xf3ead9], 'scallop');
  b.box(w + 0.14, 0.18, d + 0.14, 0, base + 0.04, 0, 0xffffff);
  b.facade(w, eaves - base, d, 0, base + 0.1, 0, style, tint, { seed: 5, ao: 0.85 });
  for (const x of [-w * 0.26, w * 0.26]) {
    const y = 2.4;
    b.box(1.7, 0.1, 0.55, x, y, f + 0.28, CREAM);
    b.box(1.72, 0.05, 0.07, x, y + 0.47, f + 0.53, DARK);
    for (let dx = -0.8; dx <= 0.81; dx += 0.32) b.box(0.04, 0.46, 0.04, x + dx, y + 0.24, f + 0.53, DARK);
    shrub(b, x + 0.6, y + 0.05, f + 0.3, 0.17);
  }
  b.box(w + 0.12, 0.16, d + 0.12, 0, eaves + 0.14, 0, 0xffffff);

  const rise = h - eaves + 0.35;
  const y = eaves + 0.2;
  b.prism([[-f - 0.3, 0], [f + 0.3, 0], [0, rise]], w + 0.24, 0, y, 0, crown, { ao: 0.72 });
  b.prism([[-f + 0.15, 0.02], [f - 0.15, 0.02], [0, rise - 0.24]], w + 0.28, 0, y, 0, CREAM);
  b.box(w + 0.4, 0.12, 0.16, 0, y + rise, 0, 0x6f3c3a);
  for (const x of [-1.4, 1.2]) {
    const z = f * 0.5;
    const dy = y + rise * 0.52;
    b.box(0.8, 0.72, 0.7, x, dy, z, CREAM, { ao: 0.8 });
    b.at(x, dy + 0.36, z, HALF_PI, () => b.prism([[-0.5, 0], [0.5, 0], [0, 0.36]], 0.84, 0, 0, 0, 0x6f3c3a));
    litWindow(b, x, dy, z + 0.36, 0.4, 0.4);
  }
  for (const x of [-w * 0.34, w * 0.36]) {
    b.box(0.36, 1.1, 0.36, x, y + rise * 0.75, -f * 0.35, 0x8c4c40, { ao: 0.8 });
    b.box(0.46, 0.09, 0.46, x, y + rise * 0.75 + 0.58, -f * 0.35, DARK);
  }
  b.cyl(0.05, 0.05, 0.5, 5, 0.15, y + rise + 0.25, 0, METAL, { bucket: 'metal' });
}

const DESIGNS = { deco, chamfer, walkup, stacked, terrace, gable };

export function tower(b, spec, rng) {
  const w = spec.w - 0.4;
  const d = spec.d - 0.4;
  b.box(w + 0.1, 0.18, d + 0.1, 0, 0.09, 0, CONCRETE);
  DESIGNS[spec.design](b, spec, w, d, rng);
}
