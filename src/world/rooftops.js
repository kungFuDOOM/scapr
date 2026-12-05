// Reusable bits that go on and against buildings.
import * as THREE from 'three';

export const DARK = 0x2a2c3a;
export const METAL = 0x8d94a3;
export const CONCRETE = 0xb9aca3;
export const WARM = 0xffc58a;
const HALF_PI = Math.PI / 2;

export function acUnit(b, x, y, z, s = 1) {
  b.round(1 * s, 0.5 * s, 0.75 * s, 0.07, x, y + 0.25 * s, z, 0xaeb3bd, { ao: 0.75 });
  b.cyl(0.25 * s, 0.25 * s, 0.05, 10, x, y + 0.52 * s, z, DARK);
  b.box(0.42 * s, 0.03, 0.06, x, y + 0.56 * s, z, METAL, { ry: 0.6 });
}

export function antenna(b, x, y, z, h) {
  b.cyl(0.035, 0.07, h, 5, x, y + h / 2, z, METAL, { bucket: 'metal' });
  for (const k of [0.45, 0.7]) b.box(0.5, 0.04, 0.04, x, y + h * k, z, METAL, { bucket: 'metal' });
  b.ico(0.11, 0, x, y + h + 0.08, z, 0xff3b45, { bucket: 'blink', boost: 4 });
}

export function parapet(b, w, d, y, hex, h = 0.35) {
  for (const [bw, bd, x, z] of [
    [w + 0.16, 0.18, 0, d / 2], [w + 0.16, 0.18, 0, -d / 2],
    [0.18, d - 0.18, w / 2, 0], [0.18, d - 0.18, -w / 2, 0],
  ]) b.box(bw, h, bd, x, y + h / 2, z, hex, { ao: 0.85 });
}

export function waterTank(b, x, y, z, s = 1, wood = 0xa8705a) {
  for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) {
    b.box(0.08, 0.6 * s, 0.08, x + dx * s, y + 0.3 * s, z + dz * s, DARK);
  }
  b.cyl(0.48 * s, 0.48 * s, 0.85 * s, 10, x, y + 1.02 * s, z, wood, { ao: 0.7, jitter: 0.12 });
  for (const k of [0.8, 1.24]) b.cyl(0.495 * s, 0.495 * s, 0.05, 10, x, y + k * s, z, DARK, { bucket: 'metal' });
  b.cone(0.56 * s, 0.34 * s, 10, x, y + 1.61 * s, z, 0x5d4a55);
}

export function solarRow(b, x, y, z, count) {
  for (let k = 0; k < count; k++) {
    b.box(0.55, 0.05, 0.8, x + k * 0.65, y + 0.3, z, 0x2d4a78, { bucket: 'metal', rx: 0.45 });
    b.box(0.06, 0.26, 0.06, x + k * 0.65, y + 0.14, z - 0.1, DARK);
  }
}

export function dish(b, x, y, z, ry = 0.6, s = 1) {
  b.cyl(0.04, 0.05, 0.45 * s, 5, x, y + 0.22 * s, z, DARK, { bucket: 'metal' });
  b.cyl(0.42 * s, 0.14 * s, 0.14 * s, 10, x, y + 0.55 * s, z, 0xe4e2e8, { rx: 0.9, ry, bucket: 'metal' });
}

export function shrub(b, x, y, z, r, hex = 0x6d9a6c) {
  b.ico(r, 0, x, y + r * 0.8, z, hex, { bucket: 'leaf', ao: 0.6, jitter: 0.2, ry: x * 7 + z });
}

/** Planter box with greenery, for roofs and terraces. */
export function roofBed(b, x, y, z, w, d, rng) {
  b.box(w, 0.24, d, x, y + 0.12, z, 0x9a6a55, { ao: 0.8 });
  const n = Math.max(2, Math.round(Math.max(w, d) / 0.38));
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n - 0.5;
    shrub(b, x + (w > d ? t * w : 0), y + 0.18, z + (w > d ? 0 : t * d), rng.range(0.15, 0.24),
      rng.pick([0x6d9a6c, 0x578a62, 0x8fae66, 0xd48a6a]));
  }
}

export function pergola(b, x, y, z, w, d) {
  for (const dx of [-w / 2, w / 2]) {
    for (const dz of [-d / 2, d / 2]) b.box(0.08, 1.05, 0.08, x + dx, y + 0.52, z + dz, 0x8a5c46);
    b.box(0.09, 0.09, d + 0.2, x + dx, y + 1.08, z, 0x8a5c46);
  }
  for (let k = 0; k <= 4; k++) b.box(w + 0.3, 0.06, 0.09, x, y + 1.16, z - d / 2 + (k * d) / 4, 0xb67a58);
  shrub(b, x - w / 2, y + 0.9, z - d / 2, 0.22);
}

/** Landings, rails and ladders on a wall. Call inside `b.at` facing the wall's +z. */
export function fireEscape(b, x, z, y0, y1, step = 1.8) {
  let flip = 1;
  for (let y = y0; y <= y1; y += step) {
    b.box(1.35, 0.07, 0.5, x, y, z + 0.27, DARK, { bucket: 'metal' });
    b.box(1.35, 0.05, 0.05, x, y + 0.45, z + 0.51, DARK, { bucket: 'metal' });
    for (const dx of [-0.65, -0.22, 0.22, 0.65]) b.box(0.04, 0.45, 0.04, x + dx, y + 0.22, z + 0.51, DARK, { bucket: 'metal' });
    if (y + step <= y1) {
      b.box(0.09, Math.hypot(step, 0.9), 0.2, x, y + step / 2, z + 0.34, DARK, { bucket: 'metal', rz: flip * Math.atan2(0.9, step) });
      flip = -flip;
    }
  }
}

/**
 * Shop awnings. `shape`: 'stripe' (flat valance), 'scallop' (rounded flaps) or
 * 'dome' (barrel hood). Hangs from the wall plane z.
 */
export function awning(b, width, x, y, z, [a, c], shape = 'stripe') {
  const n = Math.max(2, Math.round(width / 0.5));
  const step = width / n;
  for (let k = 0; k < n; k++) {
    const sx = x - width / 2 + (k + 0.5) * step;
    const hex = k % 2 ? c : a;
    if (shape === 'dome') {
      const hood = new THREE.CylinderGeometry(0.55, 0.55, step, 8, 1, false, 0, HALF_PI);
      b.add(hood, sx, y - 0.3, z, hex, { rz: HALF_PI });
      b.box(step, 0.1, 0.04, sx, y - 0.34, z + 0.55, hex);
      continue;
    }
    b.box(step, 0.07, 0.95, sx, y, z + 0.42, hex, { rx: 0.34 });
    if (shape === 'scallop') b.cyl(step / 2, step / 2, 0.05, 10, sx, y - 0.17, z + 0.87, hex, { rx: HALF_PI });
    else b.box(step, 0.2, 0.05, sx, y - 0.25, z + 0.87, hex);
  }
}

/** Lit window or doorway with a dark frame, on a wall facing +z. */
export function litWindow(b, x, y, z, w, h, hex = WARM, boost = 1) {
  b.box(w + 0.12, h + 0.12, 0.06, x, y, z, DARK);
  b.box(w, h, 0.04, x, y, z + 0.035, hex, { bucket: 'glow', boost, ao: 0.4 });
  b.box(0.05, h, 0.05, x, y, z + 0.06, DARK);
}
