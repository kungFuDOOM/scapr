// The six larger buildings inside the playable blocks, one silhouette each, all
// with shops or doors at grade. Every drawer works around the footprint centre;
// +z is the street side.
import {
  DARK, METAL, CONCRETE, RUST, BRICK, GLASS, acUnit, antenna, parapet, waterTank, dish, vent, pipeRun,
  chimney, stairHead, flatRoof, fireEscape, awning, litWindow, shopfront, tradeSign,
} from './rooftops.js';

const HALF_PI = Math.PI / 2;
const STONE = 0x948d7b;
const SLAB = 0x8c897f;

/** Rectangle with its corners cut off. */
const chamfered = (w, d, c) => [
  [-w / 2 + c, -d / 2], [w / 2 - c, -d / 2], [w / 2, -d / 2 + c], [w / 2, d / 2 - c],
  [w / 2 - c, d / 2], [-w / 2 + c, d / 2], [-w / 2, d / 2 - c], [-w / 2, -d / 2 + c],
];

/** Grimy stone shaft in three tiers with pilasters. */
function deco(b, { h, style, tint, crown }, w, d) {
  const base = 2.5;
  b.box(w + 0.15, base, d + 0.15, 0, base / 2, 0, STONE, { ao: 0.62, tex: 'stone' });
  b.box(w + 0.35, 0.22, d + 0.35, 0, base + 0.1, 0, SLAB, { tex: 'concrete' });
  const f = d / 2 + 0.08;
  litWindow(b, 0, 0.9, f, 1, 1.65, 0xa9875a, 0.65);
  b.box(1.9, 0.14, 0.55, 0, 2.05, f + 0.22, crown, { bucket: 'metal', tex: 'corrugated' });
  for (const [x, k] of [[-1.52, 0], [1.52, 5]]) shopfront(b, k, x, f, 1.4, { awn: false });

  let y = base + 0.2;
  for (const [k, top] of [[1, h * 0.58], [0.76, h * 0.82], [0.52, h]]) {
    const tw = w * k;
    const td = d * k;
    b.facade(tw, top - y, td, 0, y, 0, style, tint, { seed: k * 40, ao: 0.75 });
    const ph = top - y + 0.45;
    for (const t of [-0.5, -0.17, 0.17, 0.5]) {
      for (const s of [-1, 1]) {
        b.box(0.19, ph, 0.19, t * tw, y + ph / 2, (s * td) / 2, STONE, { ao: 0.65, tex: 'stone' });
        b.box(0.19, ph, 0.19, (s * tw) / 2, y + ph / 2, t * td, STONE, { ao: 0.65, tex: 'stone' });
      }
    }
    b.box(tw + 0.12, 0.2, td + 0.12, 0, top + 0.1, 0, SLAB, { tex: 'concrete' });
    y = top + 0.2;
  }
  acUnit(b, w * 0.4, h * 0.58 + 0.2, d * 0.18, 0.7);
  vent(b, -w * 0.4, h * 0.58 + 0.2, d * 0.28);
  stairHead(b, 0, y, 0, STONE);
  antenna(b, w * 0.18, y, -d * 0.16, 2.4);
}

/** 90s office block: cut corners, smoked glass between concrete bands. */
function chamfer(b, { h, style, tint, crown }, w, d) {
  const lobby = 1.9;
  b.slab(chamfered(w - 0.5, d - 0.5, 0.9), lobby, 0, 0x55564f, { ao: 0.7, tex: 'stone' });
  b.slab(chamfered(w - 0.42, d - 0.42, 0.9), 0.95, 0.3, GLASS, { bucket: 'metal' });
  litWindow(b, 0, 0.8, d / 2 - 0.19, 1.5, 1.4, 0x8e9a8a, 0.55);
  tradeSign(b, 2, -1.75, 1.55, d / 2 - 0.17, 1.35);
  tradeSign(b, 6, 1.75, 1.55, d / 2 - 0.17, 1.35);
  b.slab(chamfered(w + 0.3, d + 0.3, 1.2), 0.26, lobby, SLAB, { tex: 'concrete' });

  const low = h * 0.64;
  const high = h * 0.88;
  b.facadePoly(chamfered(w, d, 1.1), low - lobby - 0.26, lobby + 0.26, style, tint, { seed: 3 });
  for (let y = lobby + 2.5; y < low - 1; y += 2.7) b.slab(chamfered(w + 0.12, d + 0.12, 1.13), 0.16, y, SLAB, { tex: 'concrete' });
  b.slab(chamfered(w + 0.2, d + 0.2, 1.15), 0.3, low, SLAB, { tex: 'concrete' });
  acUnit(b, -w * 0.36, low + 0.3, d * 0.18, 0.6);
  vent(b, w * 0.34, low + 0.3, d * 0.34);
  const uw = w * 0.74;
  const ud = d * 0.74;
  b.facadePoly(chamfered(uw, ud, 0.9), high - low - 0.3, low + 0.3, style, tint, { seed: 9, ao: 0.85 });
  b.slab(chamfered(uw + 0.16, ud + 0.16, 0.95), 0.5, high, crown, { tex: 'concrete' });
  const y = high + 0.5;
  b.box(uw * 0.5, 1, ud * 0.45, 0, y + 0.5, -0.2, 0x6c6e68, { tex: 'corrugated' });
  acUnit(b, uw * 0.26, y, ud * 0.24, 0.9);
  dish(b, -uw * 0.3, y, ud * 0.22, 0.5);
  antenna(b, -uw * 0.14, y + 1, -0.2, 2.8);
  antenna(b, uw * 0.14, y + 1, -0.3, 1.7);
}

/** Brick walk-up: two little shopfronts, a stoop, fire escapes and a water tower. */
function walkup(b, { h, style, tint, crown }, w, d) {
  const base = 2.45;
  const f = d / 2;
  b.box(w, base, d, 0, base / 2, 0, 0x6e4236, { ao: 0.65, tex: 'brick' });
  b.box(w + 0.18, 0.2, d + 0.18, 0, base + 0.05, 0, STONE, { tex: 'stone' });
  b.facade(w, h - base, d, 0, base + 0.1, 0, style, tint, { seed: 13, ao: 0.75 });
  shopfront(b, 1, -1.72, f + 0.04, 1.8);
  shopfront(b, 3, 1.72, f + 0.04, 1.8);
  // stoop and door
  for (let k = 0; k < 3; k++) b.box(1.2 - k * 0.14, 0.12, 0.2, 0, 0.06 + k * 0.12, f + 0.46 - k * 0.18, CONCRETE, { tex: 'concrete' });
  b.box(0.82, 1.6, 0.08, 0, 1.14, f + 0.03, STONE, { tex: 'stone' });
  b.box(0.62, 1.42, 0.06, 0, 1.08, f + 0.07, 0x3a4a40, { tex: 'planks' });
  litWindow(b, 0, 1.96, f + 0.06, 0.5, 0.22);

  fireEscape(b, -1.35, f, 3.5, h - 1);
  b.at(w / 2, 0, 0, HALF_PI, () => fireEscape(b, 0.3, 0, 3.5, h - 1));
  // bracketed cornice
  b.box(w + 0.45, 0.24, d + 0.45, 0, h + 0.18, 0, crown, { tex: 'concrete' });
  for (let x = -w / 2 + 0.2; x <= w / 2; x += 0.46) b.box(0.14, 0.2, 0.16, x, h - 0.02, f + 0.1, crown);
  b.box(w, 0.12, d, 0, h + 0.32, 0, 0x56554e, { tex: 'tar' });
  parapet(b, w - 0.1, d - 0.1, h + 0.3, BRICK, 0.42);
  waterTank(b, w * 0.22, h + 0.36, -d * 0.12, 1.55);
  for (const x of [-w * 0.38, -w * 0.2]) chimney(b, x, h + 0.36, -d * 0.28, 1);
  stairHead(b, -w * 0.24, h + 0.36, d * 0.16);
}

/** Concrete slabs stacked off-centre on a recessed ground floor, beside a core. */
function stacked(b, { h, style, tint, crown }, w, d) {
  const base = 2.3;
  for (const x of [-w * 0.4, w * 0.4]) {
    for (const z of [-d * 0.38, d * 0.4]) b.box(0.46, base, 0.46, x, base / 2, z, SLAB, { ao: 0.6, tex: 'concrete' });
  }
  b.box(w * 0.78, base, d * 0.7, 0, base / 2, -0.2, 0x55564f, { ao: 0.7, tex: 'concrete' });
  shopfront(b, 4, 0.75, d * 0.35 - 0.17, 2.4, { awn: false });

  const shifts = [[0, 0], [0.34, -0.12], [-0.12, 0.14], [0.26, -0.05]];
  const each = (h - base) / shifts.length;
  shifts.forEach(([dx, dz], k) => {
    const y = base + k * each;
    const bw = w - (k % 2 ? 0.75 : 0.45);
    const bd = d - (k % 2 ? 0.35 : 0.75);
    b.box(bw + 0.32, 0.38, bd + 0.32, dx, y + 0.19, dz, SLAB, { ao: 0.85, tex: 'concrete' });
    b.facade(bw, each - 0.38, bd, dx, y + 0.38, dz, style, tint, { seed: k * 11, ao: 0.7 });
    if (k % 2) b.box(bw * 0.5, 0.14, 0.06, dx - 0.2, y + 0.18, dz + bd / 2 + 0.18, crown);
  });
  b.box(w - 0.1, 0.34, d - 0.4, 0.1, h + 0.17, 0, SLAB, { tex: 'concrete' });
  // service core with a dim stair slit
  const cx = -w / 2 + 0.45;
  const cz = d / 2 - 0.55;
  b.box(1.05, h + 1.5, 1.15, cx, (h + 1.5) / 2, cz, 0x77756c, { ao: 0.55, tex: 'concrete' });
  b.box(0.18, h - 1.4, 0.05, cx, h / 2 + 0.6, cz + 0.59, 0x7c8a7a, { bucket: 'glow', boost: 0.7, ao: 0.6 });
  b.box(1.2, 0.18, 1.3, cx, h + 1.58, cz, DARK);
  antenna(b, cx, h + 1.66, cz, 2.9);
  const y = h + 0.34;
  acUnit(b, 1, y, 0.7, 1.2);
  acUnit(b, 1.4, y, -0.8, 0.9);
  waterTank(b, -0.1, y, -d * 0.22, 1.1);
  pipeRun(b, 0.6, y, 0, 2.4);
  dish(b, 2.1, y, 1.2, -0.5, 1.1);
}

/** Tenement stepping back from the street over a row of shops. */
function terrace(b, { h, style, tint, crown }, w, d, rng) {
  const base = 2.45;
  const f = d / 2;
  b.box(w, base, d, 0, base / 2, 0, 0x7a6a58, { ao: 0.65, tex: 'brick' });
  shopfront(b, 6, -1.12, f + 0.04, 2);
  shopfront(b, 7, 1.12, f + 0.04, 2);
  b.at(w / 2, 0, 0, HALF_PI, () => {
    shopfront(b, 1, -1.3, 0.04, 2.1);
    shopfront(b, 4, 1.3, 0.04, 2.1, { awn: false });
  });
  b.box(w + 0.14, 0.24, d + 0.14, 0, base + 0.12, 0, SLAB, { tex: 'concrete' });

  const tiers = [
    [w, d, 0, 0, base + 0.24, h * 0.58],
    [w - 1.2, d - 1.7, -0.6, -0.85, h * 0.58 + 0.2, h * 0.8],
    [w - 2.3, d - 3.2, -1.15, -1.6, h * 0.8 + 0.2, h],
  ];
  tiers.forEach(([tw, td, x, z, y0, y1], k) => {
    b.facade(tw, y1 - y0, td, x, y0, z, style, tint, { seed: 30 + k, ao: 0.78 });
    b.box(tw + 0.16, 0.2, td + 0.16, x, y1 + 0.1, z, crown, { tex: 'stone' });
  });
  // roof plant on each setback
  vent(b, 1.8, h * 0.58 + 0.2, 1.4);
  acUnit(b, 1.5, h * 0.58 + 0.2, -0.4, 0.85);
  pipeRun(b, -0.6, h * 0.58 + 0.2, 1.9, 2.4);
  waterTank(b, 0.6, h * 0.8 + 0.2, -1.8, 0.8);
  const [tw, td, x, z, , top] = tiers[2];
  b.at(x, 0, z, 0, () => flatRoof(b, tw, td, top + 0.2, BRICK, rng));
  b.at(0, 0, 0, 0, () => fireEscape(b, 1.3, f, 3.5, h * 0.58 - 0.7, 1.3));
}

/** Low brick trading house: shops below, a painted wall sign and big roof vents. */
function gable(b, { h, style, tint, crown }, w, d) {
  const base = 2.45;
  const f = d / 2;
  b.box(w, base, d, 0, base / 2, 0, 0x6d5446, { ao: 0.65, tex: 'brick' });
  shopfront(b, 0, -1.85, f + 0.04, 1.65);
  shopfront(b, 2, 0, f + 0.04, 1.65, { awn: false });
  shopfront(b, 5, 1.85, f + 0.04, 1.65);
  b.box(w + 0.14, 0.2, d + 0.14, 0, base + 0.04, 0, SLAB, { tex: 'stone' });
  b.facade(w, h - base - 0.1, d, 0, base + 0.1, 0, style, tint, { seed: 5, ao: 0.85 });
  for (let k = 0; k <= 3; k++) b.box(0.24, h - base, 0.14, -w / 2 + 0.12 + (k * (w - 0.24)) / 3, (h + base) / 2, f + 0.04, crown, { ao: 0.75, tex: 'brick' });
  b.box(w + 0.28, 0.3, d + 0.28, 0, h + 0.1, 0, SLAB, { tex: 'concrete' });
  const y = h + 0.25;
  b.box(w - 0.1, 0.08, d - 0.1, 0, y, 0, 0x56554e, { tex: 'tar' });
  parapet(b, w - 0.12, d - 0.12, y, crown, 0.4);
  b.box(2.9, 0.95, 0.16, 0, y + 0.85, f - 0.2, DARK);
  tradeSign(b, 4, 0, y + 0.85, f - 0.08, 2.7);
  for (const x of [-w * 0.34, w * 0.36]) chimney(b, x, y, -f * 0.55, 1.15);
  for (const x of [-0.9, 0.5]) vent(b, x, y, -0.4, 1.6);
  acUnit(b, 1.8, y, 0.4);
  stairHead(b, -1.7, y, 0.35);
  b.at(-w / 2, 0, 0, -HALF_PI, () => {
    awning(b, 2.2, 0, 1.85, 0.02, [RUST, RUST], 'tin');
    b.box(1.8, 1.65, 0.06, 0, 0.84, 0.04, METAL, { tex: 'corrugated' });
  });
}

const DESIGNS = { deco, chamfer, walkup, stacked, terrace, gable };

export function tower(b, spec, rng) {
  const w = spec.w - 0.3;
  const d = spec.d - 0.4;
  b.box(w + 0.1, 0.18, d + 0.1, 0, 0.09, 0, CONCRETE, { tex: 'concrete' });
  DESIGNS[spec.design](b, spec, w, d, rng);
}
