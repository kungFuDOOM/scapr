// The four street shops. They share a glazed, signed ground floor so each stays
// easy to read; everything around and above it differs.
import * as THREE from 'three';
import {
  DARK, METAL, CONCRETE, WARM, acUnit, antenna, solarRow, dish, roofBed, pergola, fireEscape, awning,
} from './rooftops.js';

const HALF_PI = Math.PI / 2;
const G = 3.05; // ground floor height

/** Glass front, door, side windows and the neon sign. */
function storefront(b, spec, w, d, { bays = 4, frame = DARK, transom = true } = {}) {
  const f = d / 2; // front plane
  b.box(w, G, d - 0.34, 0, G / 2, -0.17, spec.trim, { ao: 0.72 });
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) b.box(0.32, G, 0.34, x, G / 2, f - 0.17, spec.trim, { ao: 0.72 });
  b.box(w - 0.64, 0.72, 0.34, 0, G - 0.36, f - 0.17, spec.trim);
  b.box(w - 0.64, 0.3, 0.34, 0, 0.15, f - 0.17, DARK);
  const glassW = w - 0.64;
  const glassH = G - 0.72 - 0.3;
  b.panel(glassW, glassH, 0, 0.3 + glassH / 2, f - 0.24, `shop:${spec.id}`);
  for (let n = 0; n <= bays; n++) b.box(0.07, glassH, 0.08, -glassW / 2 + (n * glassW) / bays, 0.3 + glassH / 2, f - 0.18, frame, { bucket: 'metal' });
  if (transom) b.box(glassW, 0.06, 0.08, 0, 0.3 + glassH * 0.76, f - 0.175, frame, { bucket: 'metal' });
  const dx = glassW / 8;
  for (const s of [-0.12, 0.12]) b.box(0.05, 0.5, 0.06, dx + s, 1.05, f - 0.11, 0xf1d7a8, { bucket: 'metal' });
  b.box(glassW / 4, 0.1, 0.1, dx, 0.33, f - 0.15, METAL, { bucket: 'metal' });

  const signW = Math.min(w - 0.4, 4.4);
  b.box(signW + 0.18, signW / 4 + 0.16, 0.16, 0, G + 0.42, f + 0.08, DARK);
  b.panel(signW, signW / 4, 0, G + 0.42, f + 0.17, `sign:${spec.sign ?? spec.id}`);

  for (const side of [-1, 1]) {
    b.box(0.08, 1.5, d - 1.5, side * (w / 2 + 0.01), 1.25, -0.15, DARK);
    b.box(0.04, 1.32, d - 1.7, side * (w / 2 + 0.05), 1.25, -0.15, WARM, { bucket: 'glow', boost: 0.95, ao: 0.35 });
    b.box(0.07, 1.4, 0.08, side * (w / 2 + 0.08), 1.25, -0.15, DARK);
  }
}

/** Brick café house with scalloped awning, window boxes and a roof garden. */
function coffee(b, spec, w, d, rng) {
  const { h } = spec;
  const f = d / 2;
  storefront(b, spec, w, d, { frame: 0x5a3328 });
  awning(b, w - 0.2, 0, 2.42, f - 0.02, spec.awning, 'scallop');
  b.box(w + 0.18, 0.2, d + 0.08, 0, G + 0.02, -0.08, 0xe3d5c5);
  b.facade(w - 0.1, h - G - 0.1, d - 0.4, 0, G + 0.1, -0.2, spec.upper, spec.tint, { seed: 1, ao: 0.8 });
  for (const x of [-1.5, 0, 1.5]) {
    b.box(0.8, 0.16, 0.2, x, G + 1.36, f - 0.32, 0x5a3328);
    for (const dx of [-0.24, 0, 0.24]) b.ico(0.11, 0, x + dx, G + 1.5, f - 0.29, rng.pick([0x6d9a6c, 0xe07a5f, 0xf6d58a]), { bucket: 'leaf' });
  }
  b.at((w - 0.1) / 2, 0, -0.2, HALF_PI, () => fireEscape(b, 0.2, 0, G + 0.5, h - 0.5, 1.5));
  // stepped brick cornice
  b.box(w + 0.08, 0.18, d - 0.22, 0, h + 0.07, -0.2, 0xe9d6bd);
  b.box(w + 0.28, 0.16, d - 0.06, 0, h + 0.24, -0.2, spec.trim);
  b.box(1.9, 0.5, 0.2, 0.4, h + 0.55, f - 0.4, spec.trim);
  b.cyl(0.45, 0.45, 0.2, 12, 0.4, h + 0.8, f - 0.4, spec.trim, { rx: HALF_PI });
  const y = h + 0.32;
  roofBed(b, 1.9, y, 0.2, 0.45, 2, rng);
  roofBed(b, -0.4, y, -d / 2 + 0.25, 2.4, 0.4, rng);
  pergola(b, 0.7, y, -0.7, 1.6, 1.3);
  b.cyl(0.3, 0.3, 0.05, 10, 0.7, y + 0.45, -0.7, 0xf0e2cf);
  antenna(b, w * 0.42, y, -d * 0.4, 1.1);
  // rooftop cup
  const cx = -w * 0.32;
  const cz = f - 0.95;
  b.cyl(0.46, 0.34, 0.68, 10, cx, y + 0.5, cz, 0xffa985, { bucket: 'glow', boost: 1.35, ao: 0.55 });
  b.add(new THREE.TorusGeometry(0.21, 0.065, 6, 10), cx - 0.46, y + 0.52, cz, 0xffa985, { bucket: 'glow', boost: 1.1 });
  b.cyl(0.38, 0.38, 0.04, 10, cx, y + 0.86, cz, 0x4a2a26);
  b.cyl(0.62, 0.66, 0.1, 12, cx, y + 0.1, cz, 0xf0e2cf);
}

/** Two offset glass volumes over a thin lit canopy. */
function tech(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const WHITE = 0xe6ecf0;
  storefront(b, spec, w, d, { bays: 2, frame: 0xaab6c8, transom: false });
  b.box(w + 0.3, 0.11, 0.95, 0, 2.52, f + 0.4, WHITE, { bucket: 'metal' });
  b.box(w + 0.2, 0.06, 0.06, 0, 2.43, f + 0.85, 0x4ff0e0, { bucket: 'glow', boost: 2.2 });
  b.box(w + 0.1, 0.18, d, 0, G + 0.02, -0.08, WHITE);
  const waist = G + 1.35;
  b.facade(w - 1.1, waist - G - 0.1, d - 1.2, -0.3, G + 0.1, -0.45, spec.upper, spec.tint, { seed: 5 });
  const uw = w - 0.35;
  const ud = d - 0.5;
  b.box(uw + 0.3, 0.2, ud + 0.3, 0.2, waist, -0.05, WHITE);
  b.facade(uw, h - waist - 0.1, ud, 0.2, waist + 0.1, -0.05, spec.upper, spec.tint, { seed: 17, ao: 0.85 });
  b.box(uw + 0.3, 0.22, ud + 0.3, 0.2, h + 0.1, -0.05, WHITE);
  for (let k = 0; k < 4; k++) {
    b.box(0.09, h - waist, 0.24, 0.2 - uw / 2 + (k * uw) / 3, (h + waist) / 2, -0.05 + ud / 2 + 0.1, WHITE);
  }
  b.box(uw + 0.34, 0.06, 0.06, 0.2, h + 0.1, ud / 2 + 0.12, 0x4ff0e0, { bucket: 'glow', boost: 2 });
  const y = h + 0.2;
  solarRow(b, -1.7, y, 0.9, 4);
  solarRow(b, -1.7, y, -0.15, 4);
  dish(b, 1.9, y, -1.2, -0.7, 1.15);
  acUnit(b, -1.5, y, -1.35, 0.9);
  b.ico(0.5, 1, 0.2, y + 0.4, -1.35, 0xdfe8ee);
  antenna(b, 2.3, y, 0.4, 1.9);
}

/** Pale stone temple front: steps, colonnade, pediment and a copper dome. */
function bank(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const STONE = 0xeadcc4;
  const LIGHT = 0xf4e8d2;
  const COPPER = 0x5f9c8c;
  storefront(b, spec, w, d, { frame: 0xb89a62 });
  for (let k = 0; k < 2; k++) b.box(w + 0.1 - k * 0.2, 0.08, 0.7 - k * 0.28, 0, 0.04 + k * 0.08, f + 0.35 - k * 0.14, CONCRETE);
  for (const x of [-w / 2 + 0.16, -w * 0.31, -w * 0.13, w * 0.13, w * 0.31, w / 2 - 0.16]) {
    b.box(0.38, 0.16, 0.38, x, 0.22, f + 0.18, LIGHT);
    b.cyl(0.12, 0.15, 2.3, 10, x, 1.45, f + 0.18, STONE, { ao: 0.72 });
    b.box(0.4, 0.14, 0.4, x, 2.66, f + 0.18, LIGHT);
  }
  b.box(w + 0.2, 0.2, 0.55, 0, 2.82, f + 0.12, LIGHT);
  b.box(w + 0.18, 0.2, d + 0.08, 0, G + 0.02, -0.08, LIGHT);
  b.facade(w - 0.5, h - G - 0.1, d - 0.8, 0, G + 0.1, -0.35, spec.upper, spec.tint, { seed: 9, ao: 0.85 });
  for (const x of [-w / 2 + 0.28, w / 2 - 0.28]) {
    for (const z of [-d / 2 + 0.07, d / 2 - 0.77]) b.box(0.34, h - G, 0.34, x, G + (h - G) / 2, z, STONE);
  }
  b.box(w + 0.1, 0.28, d - 0.25, 0, h + 0.12, -0.2, LIGHT);
  const y = h + 0.26;
  b.at(0, y, f - 0.55, HALF_PI, () => {
    b.prism([[-w / 2 - 0.05, 0], [w / 2 + 0.05, 0], [0, 1.15]], 0.45, 0, 0, 0, LIGHT);
    b.prism([[-w / 2 + 0.7, 0.13], [w / 2 - 0.7, 0.13], [0, 0.86]], 0.49, 0, 0, 0, 0xcdbb98);
  });
  b.cyl(0.24, 0.24, 0.54, 12, 0, y + 0.45, f - 0.55, 0xe9a23b, { rx: HALF_PI, bucket: 'metal' });
  b.cyl(1.35, 1.42, 0.55, 14, 0, y + 0.27, -0.7, STONE, { ao: 0.8 });
  b.add(new THREE.SphereGeometry(1.25, 14, 5, 0, Math.PI * 2, 0, HALF_PI), 0, y + 0.55, -0.7, COPPER, { bucket: 'metal', ao: 0.6 });
  b.cyl(0.18, 0.24, 0.36, 8, 0, y + 1.9, -0.7, LIGHT);
  b.cone(0.22, 0.42, 8, 0, y + 2.28, -0.7, COPPER, { bucket: 'metal' });
  for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) b.ico(0.24, 0, x, y + 0.24, -1.4, STONE);
}

/** Faceted climbing panels with bright holds, on the wall at +x. */
function climbingWall(b, x, z, y0, y1) {
  const rise = (y1 - y0) / 3;
  [0x3f8488, 0xe0795c, 0x55607c].forEach((hex, row) => {
    for (let col = 0; col < 2; col++) {
      const odd = (row + col) % 2;
      const pz = z - 0.65 + col * 1.3;
      const y = y0 + (row + 0.5) * rise;
      const out = odd ? 0.3 : 0.18;
      b.box(out, rise - 0.03, 1.27, x + out / 2, y, pz, odd ? hex : 0xd8d0c4, { ao: 0.8 });
      for (const [dy, dz, tone] of [[-0.25, -0.35, 0xf2bd33], [0.05, 0.3, 0xf4efe4], [0.28, -0.08, 0x8fd08a]]) {
        b.ico(0.08, 0, x + out + 0.03, y + dy * rise, pz + dz, odd ? tone : hex);
      }
    }
  });
}

/** Converted warehouse: sawtooth skylights, tie-rod canopy and a blade sign. */
function gym(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const AMBER = spec.awning[0];
  const STEEL = 0x737b8c;
  storefront(b, spec, w, d, { bays: 8, frame: 0x1f212c });
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) b.box(0.42, G, 0.12, x, G / 2, f + 0.02, 0x96564a, { ao: 0.7 });
  for (let k = 0; k < 14; k++) {
    const x = -w / 2 + ((k + 0.5) * w) / 14;
    b.box(w / 14, 0.08, 0.9, x, 2.42, f + 0.4, k % 2 ? AMBER : 0xd18e2c, { bucket: 'metal', rx: 0.16 });
  }
  for (const x of [-w / 2 + 0.5, 0, w / 2 - 0.5]) b.box(0.04, 0.04, 1.05, x, 2.82, f + 0.38, DARK, { bucket: 'metal', rx: 0.68 });
  b.box(w + 0.18, 0.22, d + 0.08, 0, G + 0.03, -0.08, DARK);
  b.facade(w - 0.1, h - G - 0.1, d - 0.4, 0, G + 0.1, -0.2, spec.upper, spec.tint, { seed: 7, ao: 0.78 });
  for (let k = 0; k <= 3; k++) {
    b.box(0.26, h - G, 0.18, -w / 2 + 0.14 + (k * (w - 0.28)) / 3, G + (h - G) / 2, f - 0.37, 0x96564a, { ao: 0.7 });
  }
  b.box(w + 0.1, 0.2, d - 0.2, 0, h + 0.08, -0.2, spec.trim);
  const y = h + 0.18;
  const tooth = (w - 0.2) / 3;
  const depth = d - 0.7;
  for (let k = 0; k < 3; k++) {
    const x = -w / 2 + 0.1 + k * tooth;
    b.at(0, y, -0.2, HALF_PI, () => b.prism([[x, 0], [x + tooth, 0], [x + 0.08, 1.15]], depth, 0, 0, 0, STEEL, { ao: 0.75 }));
    b.box(0.05, 0.78, depth - 0.35, x + 0.02, y + 0.56, -0.2, 0xffe0ac, { bucket: 'glow', boost: 1.1, ao: 0.5 });
  }
  climbingWall(b, (w - 0.1) / 2, -0.55, G + 0.14, h - 0.02);
  // vertical blade sign on the corner
  b.box(0.18, 2.5, 0.55, w / 2 + 0.08, h - 0.3, f - 0.55, DARK);
  for (let k = 0; k < 5; k++) b.box(0.22, 0.24, 0.42, w / 2 + 0.09, h - 1.2 + k * 0.45, f - 0.55, AMBER, { bucket: 'glow', boost: 1.9 });
  for (const z of [-1.5, -0.8]) {
    b.cyl(0.14, 0.14, 1.5, 8, -w / 2 - 0.02, h + 0.2, z, METAL, { bucket: 'metal' });
    b.cyl(0.2, 0.2, 0.12, 8, -w / 2 - 0.02, h + 1, z, DARK);
  }
}

const DESIGNS = { coffee, tech, bank, gym };

export function shop(b, spec, rng) {
  const w = spec.w - 0.3;
  const d = spec.d - 0.5;
  b.box(w + 0.1, 0.16, d + 0.2, 0, 0.08, 0, CONCRETE);
  DESIGNS[spec.id](b, spec, w, d, rng);
}
