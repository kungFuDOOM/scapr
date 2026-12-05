// The four street shops. They share a glazed, signed ground floor so each stays
// easy to read; everything around and above it differs.
import {
  DARK, METAL, CONCRETE, RUST, BRICK, acUnit, antenna, solarRow, dish, fireEscape, awning, chimney,
  parapet, pipeRun, vent, waterTank,
} from './rooftops.js';

const HALF_PI = Math.PI / 2;
const G = 3.05; // ground floor height
const ROOF = 0x55544d;

/** Glass front, door, side windows and the painted sign. */
function storefront(b, spec, w, d, { bays = 4, frame = DARK, transom = true, tex = 'brick' } = {}) {
  const f = d / 2; // front plane
  b.box(w, G, d - 0.34, 0, G / 2, -0.17, spec.trim, { ao: 0.68, tex });
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) b.box(0.32, G, 0.34, x, G / 2, f - 0.17, spec.trim, { ao: 0.68, tex });
  b.box(w - 0.64, 0.72, 0.34, 0, G - 0.36, f - 0.17, spec.trim, { tex });
  b.box(w - 0.64, 0.3, 0.34, 0, 0.15, f - 0.17, DARK, { tex: 'concrete' });
  const glassW = w - 0.64;
  const glassH = G - 0.72 - 0.3;
  b.panel(glassW, glassH, 0, 0.3 + glassH / 2, f - 0.24, `shop:${spec.id}`);
  for (let n = 0; n <= bays; n++) b.box(0.09, glassH, 0.08, -glassW / 2 + (n * glassW) / bays, 0.3 + glassH / 2, f - 0.18, frame, { bucket: 'metal' });
  if (transom) b.box(glassW, 0.07, 0.08, 0, 0.3 + glassH * 0.76, f - 0.175, frame, { bucket: 'metal' });
  const dx = glassW / 8;
  for (const s of [-0.12, 0.12]) b.box(0.05, 0.5, 0.06, dx + s, 1.05, f - 0.11, 0xa8946c, { bucket: 'metal' });
  b.box(glassW / 4, 0.1, 0.1, dx, 0.33, f - 0.15, METAL, { bucket: 'metal' });

  const signW = Math.min(w - 0.4, 4.4);
  b.box(signW + 0.18, signW / 4 + 0.16, 0.16, 0, G + 0.42, f + 0.08, DARK);
  b.panel(signW, signW / 4, 0, G + 0.42, f + 0.17, `sign:${spec.sign ?? spec.id}`);

  for (const side of [-1, 1]) {
    b.box(0.08, 1.5, d - 1.5, side * (w / 2 + 0.01), 1.25, -0.15, DARK);
    b.box(0.04, 1.32, d - 1.7, side * (w / 2 + 0.05), 1.25, -0.15, 0x8b7a58, { bucket: 'glow', boost: 0.6, ao: 0.35 });
    for (const z of [-0.8, -0.15, 0.5]) b.box(0.07, 1.4, 0.08, side * (w / 2 + 0.08), 1.25, z, DARK);
  }
}

/** Brick café house with a canvas awning, a fire escape and a rusty cup on the roof. */
function coffee(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  storefront(b, spec, w, d, { frame: 0x3d2a20 });
  awning(b, w - 0.2, 0, 2.42, f - 0.02, spec.awning);
  b.box(w + 0.18, 0.2, d + 0.08, 0, G + 0.02, -0.08, CONCRETE, { tex: 'stone' });
  b.facade(w - 0.1, h - G - 0.1, d - 0.4, 0, G + 0.1, -0.2, spec.upper, spec.tint, { seed: 1, ao: 0.8 });
  b.at((w - 0.1) / 2, 0, -0.2, HALF_PI, () => fireEscape(b, 0.2, 0, G + 0.5, h - 0.5, 1.5));
  b.box(w + 0.08, 0.18, d - 0.22, 0, h + 0.07, -0.2, 0x8f8674, { tex: 'stone' });
  b.box(w + 0.28, 0.16, d - 0.06, 0, h + 0.24, -0.2, spec.trim, { tex: 'brick' });
  const y = h + 0.32;
  b.box(w - 0.2, 0.06, d - 0.6, 0, y, -0.2, ROOF, { tex: 'tar' });
  acUnit(b, 1.3, y, -0.2, 0.95);
  chimney(b, 1.7, y, -d / 2 + 0.45, 1.15, BRICK);
  vent(b, 0.2, y, -1.1);
  pipeRun(b, 0.5, y, 0.7, 2);
  antenna(b, w * 0.42, y, -d * 0.4, 1.1);
  // rooftop cup, long past its last repaint
  const cx = -w * 0.32;
  const cz = f - 0.95;
  b.cyl(0.46, 0.34, 0.68, 8, cx, y + 0.5, cz, 0xa86a4c, { ao: 0.6, jitter: 0.2, tex: 'plaster' });
  b.box(0.12, 0.34, 0.12, cx - 0.58, y + 0.52, cz, 0x96603f);
  for (const dy of [0.35, 0.69]) b.box(0.2, 0.1, 0.12, cx - 0.48, y + dy, cz, 0x96603f);
  b.cyl(0.38, 0.38, 0.04, 8, cx, y + 0.86, cz, 0x33241c);
  b.cyl(0.62, 0.66, 0.1, 8, cx, y + 0.1, cz, 0x8a867a);
}

/** Two offset boxes of tinted glass over a steel canopy. */
function tech(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const PANEL = 0x9a9d96;
  storefront(b, spec, w, d, { bays: 2, frame: 0x6b7072, transom: false, tex: 'concrete' });
  b.box(w + 0.3, 0.14, 0.95, 0, 2.52, f + 0.4, PANEL, { bucket: 'metal', tex: 'corrugated' });
  b.box(w + 0.18, 0.2, d, 0, G + 0.02, -0.08, PANEL, { tex: 'concrete' });
  const waist = G + 1.35;
  b.facade(w - 1.1, waist - G - 0.1, d - 1.2, -0.3, G + 0.1, -0.45, spec.upper, spec.tint, { seed: 5 });
  const uw = w - 0.35;
  const ud = d - 0.5;
  b.box(uw + 0.3, 0.2, ud + 0.3, 0.2, waist, -0.05, PANEL, { tex: 'concrete' });
  b.facade(uw, h - waist - 0.1, ud, 0.2, waist + 0.1, -0.05, spec.upper, spec.tint, { seed: 17, ao: 0.85 });
  b.box(uw + 0.3, 0.26, ud + 0.3, 0.2, h + 0.1, -0.05, PANEL, { tex: 'concrete' });
  for (let k = 0; k < 4; k++) {
    b.box(0.14, h - waist, 0.24, 0.2 - uw / 2 + (k * uw) / 3, (h + waist) / 2, -0.05 + ud / 2 + 0.1, PANEL, { tex: 'concrete' });
  }
  const y = h + 0.23;
  solarRow(b, -1.7, y, 0.9, 3);
  dish(b, 1.9, y, -1.2, -0.7, 1.15);
  dish(b, 1.6, y, 0.7, 0.9, 0.7);
  acUnit(b, -1.5, y, -1.35, 0.9);
  acUnit(b, 0.1, y, -1.2, 1.1);
  pipeRun(b, 0, y, -0.2, 2.6, 0, METAL);
  antenna(b, 2.3, y, 0.4, 1.9);
  antenna(b, -2.3, y, -0.4, 1.2);
}

/** A squat stone-and-brick branch bank: heavy piers, a deep cornice, a clock. */
function bank(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const STONE = 0x948d7b;
  storefront(b, spec, w, d, { frame: 0x6e5c38, tex: 'stone' });
  for (let k = 0; k < 2; k++) b.box(w + 0.1 - k * 0.2, 0.08, 0.7 - k * 0.28, 0, 0.04 + k * 0.08, f + 0.35 - k * 0.14, CONCRETE, { tex: 'concrete' });
  for (const x of [-w / 2 + 0.2, -w * 0.16, w * 0.16, w / 2 - 0.2]) {
    b.box(0.34, 2.45, 0.3, x, 1.4, f + 0.12, STONE, { ao: 0.7, tex: 'stone' });
    b.box(0.46, 0.18, 0.42, x, 0.22, f + 0.12, STONE, { tex: 'stone' });
  }
  b.box(w + 0.2, 0.28, 0.5, 0, 2.76, f + 0.1, STONE, { tex: 'stone' });
  b.box(w + 0.18, 0.2, d + 0.08, 0, G + 0.02, -0.08, STONE, { tex: 'stone' });
  b.facade(w - 0.5, h - G - 0.1, d - 0.8, 0, G + 0.1, -0.35, spec.upper, spec.tint, { seed: 9, ao: 0.85 });
  for (const x of [-w / 2 + 0.28, w / 2 - 0.28]) {
    for (const z of [-d / 2 + 0.07, d / 2 - 0.77]) b.box(0.4, h - G, 0.4, x, G + (h - G) / 2, z, 0x7d4e3e, { ao: 0.8, tex: 'brick' });
  }
  b.box(w + 0.1, 0.42, d - 0.25, 0, h + 0.18, -0.2, STONE, { tex: 'stone' });
  const y = h + 0.39;
  b.at(0, 0, -0.2, 0, () => parapet(b, w - 0.4, d - 0.8, y, 0x7d4e3e, 0.42));
  b.box(1.5, 1, 0.3, 0, y + 0.5, f - 0.45, STONE, { tex: 'stone' });
  b.cyl(0.32, 0.32, 0.1, 10, 0, y + 0.55, f - 0.27, 0x6e5c38, { rx: HALF_PI, bucket: 'metal' });
  b.cyl(0.24, 0.24, 0.11, 10, 0, y + 0.55, f - 0.26, 0xc4bca2, { rx: HALF_PI });
  b.box(0.04, 0.2, 0.02, 0, y + 0.62, f - 0.19, DARK);
  acUnit(b, -1.5, y, -0.9, 0.9);
  vent(b, 1.6, y, -1.1, 1.2);
  pipeRun(b, 0.6, y, -0.3, 1.8);
}

/** Bolted panels with climbing holds, on the wall at +x. */
function climbingWall(b, x, z, y0, y1) {
  const rise = (y1 - y0) / 3;
  [0x56706c, 0x8f5c46, 0x55585c].forEach((hex, row) => {
    for (let col = 0; col < 2; col++) {
      const odd = (row + col) % 2;
      const pz = z - 0.65 + col * 1.3;
      const y = y0 + (row + 0.5) * rise;
      const out = odd ? 0.3 : 0.18;
      b.box(out, rise - 0.03, 1.27, x + out / 2, y, pz, odd ? hex : 0x8d887a, { ao: 0.75, tex: 'plaster' });
      for (const [dy, dz, tone] of [[-0.25, -0.35, 0xa8862f], [0.05, 0.3, 0xb5ae9a], [0.28, -0.08, 0x66815a]]) {
        b.ico(0.08, 0, x + out + 0.03, y + dy * rise, pz + dz, odd ? tone : hex);
      }
    }
  });
}

/** Converted works: sawtooth skylights, tie-rod canopy and a blade sign. */
function gym(b, spec, w, d) {
  const { h } = spec;
  const f = d / 2;
  const AMBER = spec.awning[0];
  const STEEL = 0x656a68;
  storefront(b, spec, w, d, { bays: 8, frame: 0x1f201d });
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) b.box(0.42, G, 0.12, x, G / 2, f + 0.02, BRICK, { ao: 0.7, tex: 'brick' });
  b.box(w, 0.09, 0.9, 0, 2.42, f + 0.4, AMBER, { bucket: 'metal', rx: 0.16, tex: 'corrugated' });
  for (const x of [-w / 2 + 0.5, 0, w / 2 - 0.5]) b.box(0.04, 0.04, 1.05, x, 2.82, f + 0.38, DARK, { bucket: 'metal', rx: 0.68 });
  b.box(w + 0.18, 0.22, d + 0.08, 0, G + 0.03, -0.08, DARK, { tex: 'concrete' });
  b.facade(w - 0.1, h - G - 0.1, d - 0.4, 0, G + 0.1, -0.2, spec.upper, spec.tint, { seed: 7, ao: 0.78 });
  for (let k = 0; k <= 3; k++) {
    b.box(0.3, h - G, 0.18, -w / 2 + 0.16 + (k * (w - 0.32)) / 3, G + (h - G) / 2, f - 0.37, BRICK, { ao: 0.7, tex: 'brick' });
  }
  b.box(w + 0.1, 0.2, d - 0.2, 0, h + 0.08, -0.2, spec.trim, { tex: 'concrete' });
  const y = h + 0.18;
  const tooth = (w - 0.2) / 3;
  const depth = d - 0.7;
  for (let k = 0; k < 3; k++) {
    const x = -w / 2 + 0.1 + k * tooth;
    b.at(0, y, -0.2, HALF_PI, () => b.prism([[x, 0], [x + tooth, 0], [x + 0.08, 1.15]], depth, 0, 0, 0, STEEL, { ao: 0.75, tex: 'corrugated' }));
    b.box(0.05, 0.78, depth - 0.35, x + 0.02, y + 0.56, -0.2, 0x7f8a78, { bucket: 'glow', boost: 0.65, ao: 0.5 });
  }
  climbingWall(b, (w - 0.1) / 2, -0.55, G + 0.14, h - 0.02);
  // vertical blade sign on the corner
  b.box(0.18, 2.5, 0.55, w / 2 + 0.08, h - 0.3, f - 0.55, DARK);
  for (let k = 0; k < 5; k++) b.box(0.22, 0.24, 0.42, w / 2 + 0.09, h - 1.2 + k * 0.45, f - 0.55, 0xb8893a, { bucket: 'glow', boost: 0.85 });
  for (const z of [-1.5, -0.8]) {
    b.cyl(0.14, 0.14, 1.5, 6, -w / 2 - 0.02, h + 0.2, z, METAL, { bucket: 'metal' });
    b.cyl(0.2, 0.2, 0.12, 6, -w / 2 - 0.02, h + 1, z, RUST);
  }
  waterTank(b, -w * 0.3, h + 0.9, -d * 0.18, 0.9);
}

const DESIGNS = { coffee, tech, bank, gym };

export function shop(b, spec, rng) {
  const w = spec.w - 0.3;
  const d = spec.d - 0.5;
  b.box(w + 0.1, 0.16, d + 0.2, 0, 0.08, 0, CONCRETE, { tex: 'concrete' });
  DESIGNS[spec.id](b, spec, w, d, rng);
}
