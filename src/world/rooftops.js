// Reusable bits that go on and against buildings.
import * as THREE from 'three';
import { TRADE_SIGNS } from './textures.js';

export const DARK = 0x292a27;
export const METAL = 0x7d807c;
export const CONCRETE = 0x96928a;
export const WARM = 0xd9a96a;
export const RUST = 0x8a4f32;
export const BRICK = 0x7d4b3c;
export const GLASS = 0x2b3638;
const HALF_PI = Math.PI / 2;

export function acUnit(b, x, y, z, s = 1) {
  b.box(1 * s, 0.5 * s, 0.75 * s, x, y + 0.25 * s, z, 0x9a9b92, { ao: 0.7, tex: 'concrete' });
  b.cyl(0.25 * s, 0.25 * s, 0.05, 8, x, y + 0.52 * s, z, DARK);
  b.box(0.42 * s, 0.03, 0.06, x, y + 0.56 * s, z, METAL, { ry: 0.6 });
  b.box(0.86 * s, 0.05, 0.03, x, y + 0.22 * s, z + 0.39 * s, DARK);
}

export function antenna(b, x, y, z, h) {
  b.cyl(0.035, 0.07, h, 4, x, y + h / 2, z, METAL, { bucket: 'metal' });
  for (const k of [0.45, 0.7]) b.box(0.5, 0.04, 0.04, x, y + h * k, z, METAL, { bucket: 'metal' });
  b.ico(0.1, 0, x, y + h + 0.08, z, 0xe0463c, { bucket: 'blink', boost: 3 });
}

export function parapet(b, w, d, y, hex, h = 0.35, tex = 'brick') {
  for (const [bw, bd, x, z] of [
    [w + 0.16, 0.18, 0, d / 2], [w + 0.16, 0.18, 0, -d / 2],
    [0.18, d - 0.18, w / 2, 0], [0.18, d - 0.18, -w / 2, 0],
  ]) {
    b.box(bw, h, bd, x, y + h / 2, z, hex, { ao: 0.85, tex });
    b.box(bw + 0.06, 0.07, bd + 0.06, x, y + h, z, CONCRETE, { tex: 'concrete' });
  }
}

export function waterTank(b, x, y, z, s = 1, wood = 0x75604a) {
  for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
    b.box(0.08, 0.6 * s, 0.08, x + dx * s, y + 0.3 * s, z + dz * s, DARK);
  }
  b.cyl(0.48 * s, 0.48 * s, 0.85 * s, 8, x, y + 1.02 * s, z, wood, { ao: 0.7, jitter: 0.2, tex: 'planks' });
  for (const k of [0.8, 1.24]) b.cyl(0.495 * s, 0.495 * s, 0.05, 8, x, y + k * s, z, RUST, { bucket: 'metal' });
  b.cone(0.56 * s, 0.34 * s, 8, x, y + 1.61 * s, z, 0x4d4a43);
}

/** A stubby roof vent with a rain cap. */
export function vent(b, x, y, z, s = 1) {
  b.cyl(0.13 * s, 0.15 * s, 0.45 * s, 6, x, y + 0.22 * s, z, METAL, { bucket: 'metal' });
  b.cyl(0.25 * s, 0.25 * s, 0.09 * s, 6, x, y + 0.5 * s, z, 0x55574f);
}

/** A run of pipe along a roof, with an elbow down at each end. */
export function pipeRun(b, x, y, z, length, ry = 0, hex = RUST) {
  b.at(x, y, z, ry, () => {
    b.box(length, 0.14, 0.14, 0, 0.26, 0, hex, { bucket: 'metal' });
    for (const s of [-1, 1]) b.box(0.14, 0.34, 0.14, (s * length) / 2, 0.13, 0, hex, { bucket: 'metal' });
  });
}

export function chimney(b, x, y, z, h = 1.1, hex = BRICK, s = 0.42) {
  b.box(s, h, s, x, y + h / 2, z, hex, { ao: 0.75, tex: 'brick' });
  b.box(s + 0.12, 0.1, s + 0.12, x, y + h, z, CONCRETE);
  b.cyl(0.08, 0.1, 0.24, 6, x, y + h + 0.16, z, RUST);
}

/** A hut over the stairs, with its door. */
export function stairHead(b, x, y, z, hex = CONCRETE) {
  b.box(1.1, 0.95, 0.95, x, y + 0.47, z, hex, { ao: 0.75, tex: 'plaster' });
  b.box(1.24, 0.1, 1.08, x, y + 0.99, z, 0x45463f, { tex: 'tar' });
  b.box(0.42, 0.68, 0.05, x - 0.2, y + 0.34, z + 0.49, DARK);
}

/** Tar roof with a parapet and a seeded scatter of plant. Centred on the batch origin. */
export function flatRoof(b, w, d, y, hex, rng, { tank = false, tex = 'brick' } = {}) {
  b.box(w, 0.1, d, 0, y + 0.05, 0, 0x56554e, { tex: 'tar' });
  parapet(b, w, d, y, hex, 0.34, tex);
  const top = y + 0.1;
  if (tank) waterTank(b, w * 0.2, top, -d * 0.16, Math.min(1.3, w * 0.28));
  else stairHead(b, w * 0.2, top, -d * 0.18);
  acUnit(b, -w * 0.24, top, d * 0.14, rng.range(0.65, 0.9));
  vent(b, -w * 0.28, top, -d * 0.26, rng.range(0.8, 1.15));
  vent(b, w * 0.3, top, d * 0.24, 0.8);
  pipeRun(b, 0, top, d * 0.32, w * 0.36);
}

export function solarRow(b, x, y, z, count) {
  for (let k = 0; k < count; k++) {
    b.box(0.55, 0.05, 0.8, x + k * 0.65, y + 0.3, z, 0x2c3a48, { bucket: 'metal', rx: 0.45 });
    b.box(0.06, 0.26, 0.06, x + k * 0.65, y + 0.14, z - 0.1, DARK);
  }
}

export function dish(b, x, y, z, ry = 0.6, s = 1) {
  b.cyl(0.04, 0.05, 0.45 * s, 4, x, y + 0.22 * s, z, DARK, { bucket: 'metal' });
  b.cyl(0.42 * s, 0.14 * s, 0.14 * s, 8, x, y + 0.55 * s, z, 0xaeada4, { rx: 0.9, ry, bucket: 'metal' });
}

export function shrub(b, x, y, z, r, hex = 0x55643c) {
  b.ico(r, 0, x, y + r * 0.8, z, hex, { bucket: 'leaf', ao: 0.55, jitter: 0.24, ry: x * 7 + z });
}

/** Landings, rails and ladders on a wall. Call inside `b.at` facing the wall's +z. */
export function fireEscape(b, x, z, y0, y1, step = 1.8) {
  let flip = 1;
  for (let y = y0; y <= y1; y += step) {
    b.box(1.35, 0.07, 0.5, x, y, z + 0.27, DARK, { bucket: 'metal' });
    b.box(1.35, 0.05, 0.05, x, y + 0.45, z + 0.51, DARK, { bucket: 'metal' });
    for (const dx of [-0.65, -0.22, 0.22, 0.65]) b.box(0.04, 0.45, 0.04, x + dx, y + 0.22, z + 0.51, DARK, { bucket: 'metal' });
    if (y + step <= y1) {
      b.box(0.09, Math.hypot(step, 0.9), 0.2, x, y + step / 2, z + 0.34, RUST, { bucket: 'metal', rz: flip * Math.atan2(0.9, step) });
      flip = -flip;
    }
  }
}

/**
 * Shop awnings. `shape`: 'stripe' (flat canvas with a ragged valance), 'tin'
 * (corrugated sheet) or 'dome' (barrel hood). Hangs from the wall plane z.
 */
export function awning(b, width, x, y, z, [a, c], shape = 'stripe') {
  if (shape === 'tin') {
    b.box(width, 0.07, 0.98, x, y, z + 0.42, a, { rx: 0.28, tex: 'corrugated', ao: 0.9 });
    b.box(width, 0.08, 0.05, x, y - 0.14, z + 0.88, RUST);
    return;
  }
  const n = Math.max(2, Math.round(width / 0.9));
  const step = width / n;
  for (let k = 0; k < n; k++) {
    const sx = x - width / 2 + (k + 0.5) * step;
    const hex = k % 2 ? c : a;
    if (shape === 'dome') {
      const hood = new THREE.CylinderGeometry(0.55, 0.55, step, 6, 1, false, 0, HALF_PI);
      b.add(hood, sx, y - 0.3, z, hex, { rz: HALF_PI });
      b.box(step, 0.1, 0.04, sx, y - 0.34, z + 0.55, hex);
      continue;
    }
    b.box(step, 0.07, 0.95, sx, y, z + 0.42, hex, { rx: 0.34, jitter: 0.14, tex: 'plaster' });
    b.box(step - 0.02, 0.13 + (k % 3) * 0.04, 0.05, sx, y - 0.22 - (k % 3) * 0.02, z + 0.87, hex, { jitter: 0.14 });
  }
}

/** Lit window or doorway with a dark frame, on a wall facing +z. */
export function litWindow(b, x, y, z, w, h, hex = WARM, boost = 0.75) {
  b.box(w + 0.12, h + 0.12, 0.06, x, y, z, DARK);
  b.box(w, h, 0.04, x, y, z + 0.035, hex, { bucket: 'glow', boost, ao: 0.4 });
  b.box(0.05, h, 0.05, x, y, z + 0.06, DARK);
  b.box(w, 0.04, 0.05, x, y + h * 0.14, z + 0.06, DARK);
}

/** One of the small painted shop signs, `w` wide, facing +z at (x, y, z). */
export function tradeSign(b, k, x, y, z, w) {
  const n = TRADE_SIGNS.length;
  const row = ((k % n) + n) % n;
  b.box(w + 0.1, w / 4 + 0.1, 0.08, x, y, z, DARK);
  b.panel(w, w / 4, x, y, z + 0.05, 'sign:trade', { uv: [0, 1 - (row + 1) / n, 1, 1 - row / n] });
}

const CANVAS = [[0x7e4436, 0x6d3c31], [0x45584a, 0x3d4e42], [0x8a7440, 0x7a6638], [0x45525c, 0x3c4850], [0x93876c, 0x7f755e]];

/**
 * A street-level shop front `w` wide on a wall facing +z at plane z: dim
 * glazing, a door, a canvas or tin awning and a painted board.
 */
export function shopfront(b, k, x, z, w, { awn = true } = {}) {
  const n = Math.abs(k);
  b.box(w, 1.72, 0.07, x, 0.86, z, DARK);
  const door = n % 2 ? -1 : 1;
  const glass = w * 0.56;
  litWindow(b, x - door * w * 0.18, 0.92, z + 0.03, glass, 1.05, n % 3 ? 0x6f7a6a : 0xb98f58, n % 3 ? 0.55 : 0.7);
  b.box(w * 0.24, 1.36, 0.05, x + door * w * 0.31, 0.68, z + 0.06, [0x554535, 0x3d4a48, 0x5e372e][n % 3], { tex: 'planks' });
  b.box(w, 0.2, 0.12, x, 0.1, z + 0.04, CONCRETE, { tex: 'concrete' });
  if (awn) awning(b, w + 0.1, x, 1.72, z, CANVAS[n % CANVAS.length], n % 4 === 1 ? 'tin' : 'stripe');
  tradeSign(b, n, x, 2.13, z + 0.07, Math.min(w - 0.1, 2.4));
}
