// Market Square: the Bank, The Exchange, stalls and the paved square.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { BANK, EXCHANGE, STALLS } from './districts.js';
import {
  awning, DARK, CONCRETE, METAL, RUST, BRICK, acUnit, antenna, solarRow, vent, pipeRun, chimney, stairHead,
  parapet, litWindow,
} from './rooftops.js';

const STONE = 0x948d7b;
const LIGHT = 0xa49c88;
const SOOT = 0x6f6a5e;
const BRONZE = 0x6e5c38;
const STEEL = 0x70767a;
const FRAME = 0x8b8e87;
const SIGNAL = 0x6fa29a;
const TIMBER = 0x6a4e3a;
const HALF_PI = Math.PI / 2;

/** Rusticated stone and brick bank with a squat clock tower, facing +z. */
function bankModel(b, w, d) {
  const f = d / 2 - 1.3; // wall behind the piers
  const front = d / 2 - 0.5; // pier line
  b.box(w, 0.2, d, 0, 0.1, 0, CONCRETE, { tex: 'concrete' });
  b.box(w - 0.3, 0.2, d - 0.3, 0, 0.25, -0.1, SOOT, { tex: 'stone' });
  b.box(w - 0.8, 4.5, d - 1.9, 0, 2.6, -0.65, BRICK, { ao: 0.65, jitter: 0.08, tex: 'brick' });
  b.box(w - 0.7, 1.15, d - 1.8, 0, 0.9, -0.65, SOOT, { ao: 0.75, tex: 'stone' });
  // barred windows and the doors
  for (const x of [-5.1, -3.1, 3.1, 5.1]) {
    b.box(1.15, 2.5, 0.1, x, 2.5, f + 0.04, LIGHT, { tex: 'stone' });
    litWindow(b, x, 2.45, f + 0.08, 0.8, 2.1, 0x8d7c58, 0.6);
    for (const dx of [-0.24, 0.24]) b.box(0.05, 2.15, 0.05, x + dx, 2.45, f + 0.16, DARK, { bucket: 'metal' });
    b.box(1.3, 0.16, 0.24, x, 1.28, f + 0.1, LIGHT, { tex: 'stone' });
    b.box(1.35, 0.26, 0.2, x, 3.86, f + 0.08, LIGHT, { tex: 'stone' });
  }
  b.box(2.5, 3, 0.12, 0, 1.85, f + 0.03, STONE, { tex: 'stone' });
  b.box(2.2, 2.75, 0.1, 0, 1.72, f + 0.06, BRONZE, { bucket: 'metal' });
  for (const x of [-0.52, 0.52]) {
    b.box(0.92, 2.5, 0.08, x, 1.6, f + 0.1, 0x41362a, { tex: 'planks' });
    litWindow(b, x, 2.1, f + 0.14, 0.5, 0.8, 0xa88c5c, 0.65);
    b.box(0.07, 0.5, 0.08, x * 0.28, 1.3, f + 0.2, 0xa4905c, { bucket: 'metal' });
  }
  // square stone piers
  for (const x of [-5.9, -4.1, -2.1, -1.35, 1.35, 2.1, 4.1, 5.9]) {
    if (Math.abs(x) === 2.1) continue;
    b.box(0.76, 0.34, 0.76, x, 0.5, front, SOOT, { tex: 'stone' });
    b.box(0.52, 3.55, 0.52, x, 2.4, front, STONE, { ao: 0.65, tex: 'stone' });
    b.box(0.72, 0.26, 0.72, x, 4.26, front, LIGHT, { tex: 'stone' });
  }
  b.box(w - 0.1, 0.34, d - 0.1, 0, 4.55, 0, LIGHT, { tex: 'concrete' });
  // frieze carrying the name
  b.box(w - 0.5, 1.5, d - 0.5, 0, 5.46, -0.1, STONE, { ao: 0.8, tex: 'stone' });
  b.box(5.3, 1.38, 0.1, 0, 5.46, d / 2 - 0.3, DARK);
  b.panel(5.1, 1.275, 0, 5.46, d / 2 - 0.23, 'sign:bank');
  for (const x of [-4.6, -3.3, 3.3, 4.6]) litWindow(b, x, 5.46, d / 2 - 0.31, 0.6, 0.7, 0x56605c, 0.55);
  b.box(w + 0.3, 0.36, d + 0.2, 0, 6.38, 0, SOOT, { tex: 'concrete' });
  const roof = 6.56;
  b.box(w - 0.2, 0.08, d - 0.2, 0, roof, 0, 0x56554e, { tex: 'tar' });
  b.at(0, 0, 0, 0, () => parapet(b, w - 0.3, d - 0.3, roof, BRICK, 0.5));
  // clock tower
  b.box(3.5, 2.4, 3, 0, roof + 1.2, -0.9, BRICK, { ao: 0.75, tex: 'brick' });
  for (const x of [-1.7, 1.7]) b.box(0.4, 2.45, 0.4, x, roof + 1.22, 0.55, STONE, { tex: 'stone' });
  b.box(3.85, 0.3, 3.35, 0, roof + 2.55, -0.9, LIGHT, { tex: 'stone' });
  b.cone(2.4, 1.2, 4, 0, roof + 3.3, -0.9, 0x4b5a52, { ry: Math.PI / 4, tex: 'corrugated', ao: 0.8 });
  b.cyl(0.04, 0.06, 0.8, 4, 0, roof + 4.1, -0.9, METAL, { bucket: 'metal' });
  b.cyl(0.8, 0.8, 0.12, 10, 0, roof + 1.35, 0.62, BRONZE, { rx: HALF_PI, bucket: 'metal' });
  b.cyl(0.66, 0.66, 0.13, 10, 0, roof + 1.35, 0.64, 0xc0b89e, { rx: HALF_PI });
  b.box(0.08, 0.46, 0.03, 0, roof + 1.55, 0.72, DARK);
  b.box(0.34, 0.08, 0.03, 0.15, roof + 1.35, 0.72, DARK);
  // roof plant either side
  acUnit(b, -4.2, roof, -1.2, 1.4);
  vent(b, -5.3, roof, 0.9, 1.6);
  pipeRun(b, -3.9, roof, 1.1, 2.2);
  stairHead(b, 4.1, roof, -1.4, SOOT);
  chimney(b, 5.4, roof, 0.8, 1.3);
  vent(b, 2.9, roof, 1.4, 1.2);
  for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) {
    // iron lanterns either side of the steps
    b.box(0.5, 0.9, 0.5, x, 0.75, d / 2 - 0.3, SOOT, { tex: 'stone' });
    b.box(0.1, 0.55, 0.1, x, 1.45, d / 2 - 0.3, DARK, { bucket: 'metal' });
    b.box(0.28, 0.32, 0.28, x, 1.86, d / 2 - 0.3, 0xcfae72, { bucket: 'glow', boost: 1.3 });
    b.box(0.42, 0.08, 0.42, x, 2.06, d / 2 - 0.3, DARK);
  }
}

/** A 90s trading block: concrete and tinted glass, the market board over the doors. */
function exchangeModel(b, w, d) {
  const f = d / 2;
  b.box(w, 0.2, d, 0, 0.1, 0, 0x74766e, { tex: 'concrete' });
  // glazed lobby
  b.box(w - 0.8, 2.5, d - 1.4, 0, 1.45, -0.5, 0x2b3434);
  for (let x = -5.4; x <= 5.5; x += 1.2) {
    if (Math.abs(x) < 1.3) continue;
    b.box(1.02, 2.1, 0.05, x, 1.4, f - 1.17, 0x5f7672, { bucket: 'glow', boost: 0.6, ao: 0.35 });
  }
  b.box(2.2, 2.3, 0.1, 0, 1.35, f - 1.17, FRAME, { bucket: 'metal' });
  for (const x of [-0.5, 0.5]) b.box(0.9, 2.05, 0.06, x, 1.28, f - 1.1, 0x8fa49a, { bucket: 'glow', boost: 0.7, ao: 0.5 });
  for (const x of [-w / 2 + 0.35, -3, 3, w / 2 - 0.35]) b.box(0.36, 2.6, 0.36, x, 1.5, f - 0.45, FRAME, { ao: 0.7, tex: 'concrete' });
  // canopy with the scrolling tape along its lip
  b.box(w + 0.4, 0.26, d + 0.1, 0, 2.9, 0, FRAME, { tex: 'concrete' });
  b.box(w + 0.1, 0.72, 0.16, 0, 3.37, f - 0.02, DARK);
  b.panel(w - 0.1, 0.62, 0, 3.37, f + 0.07, 'sign:tape');
  // upper floors
  b.facade(w - 0.6, 6.2, d - 1, 0, 3, -0.4, 'facade0', 0xdde0d6, { seed: 41, ao: 0.75 });
  b.box(w - 0.3, 0.3, d - 0.7, 0, 9.3, -0.4, FRAME, { tex: 'concrete' });
  b.facade(w - 3.4, 4.4, d - 2.4, -0.8, 9.4, -0.8, 'facade1', 0xd8d4c8, { seed: 13, ao: 0.85 });
  b.box(w - 3.1, 0.3, d - 2.1, -0.8, 13.9, -0.8, FRAME, { tex: 'concrete' });
  for (const x of [-w / 2 + 0.3, -w / 4, w / 4, w / 2 - 0.3]) b.box(0.28, 6.3, 0.34, x, 6.15, f - 0.82, FRAME, { ao: 0.7, tex: 'concrete' });
  // the market board
  b.box(6.9, 4.35, 0.2, -1.5, 6.4, f - 0.66, DARK);
  b.panel(6.6, 4.1, -1.5, 6.4, f - 0.54, 'sign:board');
  // name sign
  b.box(4.4, 1.2, 0.2, 2.4, 9.95, f - 0.6, DARK);
  b.panel(4.24, 1.06, 2.4, 9.95, f - 0.48, 'sign:exchange');
  for (const [x, h] of [[3.9, 2.4], [4.5, 3.4], [5.1, 4.4]]) b.box(0.38, h, 0.12, x, 4.2 + h / 2, f - 0.6, SIGNAL, { bucket: 'glow', boost: 0.75, ao: 0.35 });
  solarRow(b, 3.2, 9.45, -1.6, 4);
  acUnit(b, 4.7, 9.45, 0.9, 1.2);
  acUnit(b, -3, 14.05, -1.4);
  vent(b, -4.2, 14.05, 0.1, 1.6);
  stairHead(b, 0.2, 14.05, -1.3, FRAME);
  antenna(b, 1.8, 14, -1, 3);
  antenna(b, -1.6, 14, 0.3, 1.8);
}

export function buildMarketSquare({ grid, chunks, kit, materials, occluders }) {
  const group = new THREE.Group();
  const batch = createBatch();
  for (const [spec, model] of [[BANK, bankModel], [EXCHANGE, exchangeModel]]) {
    const cx = spec.x0 + spec.w / 2;
    const cz = spec.z0 + spec.d / 2;
    batch.at(cx, 0, cz, 0, () => model(batch, spec.w, spec.d));
    const built = batch.build(materials.make);
    occluders.register(built);
    group.add(built);
    grid.blockRect(spec.x0, spec.z0, spec.x0 + spec.w, spec.z0 + spec.d);
    chunks.at(cx, cz).decal(spec.w + 2, spec.d + 2, cx, 0.012, cz, 0x100e08, 'ao');
    kit.pool(spec.entrance.x, spec.entrance.z - 0.2, 6, spec === BANK ? 0x6a5434 : 0x3a5452);
  }

  // ---- stalls, under sun-faded canvas
  const CLOTH = [[0x8a5038, 0x6e4a3c], [0x47695f, 0x475950], [0x987e38, 0x776840], [0x75604c, 0x5e5a50], [0x99896a, 0x7e7058]];
  const GOODS = {
    fruit: [0xb8703c, 0xa0463a, 0x7d8c42, 0xb89c42],
    bread: [0xa8814e, 0x91663c, 0xb59668, 0x7c5334],
    flowers: [0x9c6a62, 0xb09a5c, 0x7c6a80, 0xaaa690],
    gadgets: [0x5a827a, 0x66788c, 0x42464c, 0xa4a8a0],
    pots: [0x8a5442, 0x4f6a68, 0x9a7c40, 0x62525c],
  };
  const KINDS = Object.keys(GOODS);
  STALLS.forEach(([x, z], k) => {
    grid.blockRect(x - 1.5, z - 0.5, x + 1.5, z + 0.5);
    kit.shadow(x, z, 4.2, 2.2);
    const rng = rngFor('stall', x, z);
    const kind = KINDS[k % KINDS.length];
    kit.place(x, z, 0, (b) => {
      for (const dx of [-1.32, 1.32]) {
        b.box(0.12, 2.35, 0.12, dx, 1.17, -0.42, TIMBER, { tex: 'planks' });
        b.box(0.12, 1.95, 0.12, dx, 0.97, 0.42, TIMBER, { tex: 'planks' });
      }
      b.box(2.7, 0.82, 0.78, 0, 0.41, 0, rng.pick([0x80674c, 0x6c5844, 0x5e6460]), { ao: 0.65, jitter: 0.14, tex: 'planks' });
      b.box(2.82, 0.09, 0.9, 0, 0.87, 0, 0x9a8260, { tex: 'planks' });
      awning(b, 2.9, 0, 2.34, -0.38, CLOTH[k % CLOTH.length], k % 4 === 2 ? 'tin' : 'stripe');
      for (let n = 0; n < 12; n++) {
        const px = -1.1 + (n % 6) * 0.44;
        const pz = n < 6 ? -0.2 : 0.18;
        const hex = GOODS[kind][(n + k) % 4];
        if (kind === 'gadgets') b.box(0.26, 0.16 + (n % 3) * 0.08, 0.2, px, 1.02, pz, hex);
        else if (kind === 'pots') b.cyl(0.13, 0.09, 0.24, 6, px, 1.04, pz, hex);
        else if (kind === 'bread') b.box(0.32, 0.17, 0.22, px, 1.01, pz, hex, { ry: rng() });
        else {
          for (let m = 0; m < 3; m++) b.ico(0.085, 0, px + (m - 1) * 0.1, 0.98 + (m === 1 ? 0.09 : 0), pz, hex);
        }
      }
      // patches on the canvas, a sacking skirt, a replaced board and a full sack
      const cloth = CLOTH[(k + 2) % CLOTH.length][0];
      if (k % 4 !== 2) {
        for (const px of [-0.7, 0.55]) {
          b.box(rng.range(0.3, 0.55), 0.02, rng.range(0.25, 0.4), px + rng.range(-0.3, 0.3), 2.39, 0.04,
            px < 0 ? 0x5c5446 : cloth, { rx: 0.34, jitter: 0.2 });
        }
      }
      b.box(rng.range(0.8, 1.4), 0.58, 0.03, rng.range(-0.6, 0.6), 0.5, 0.41, cloth, { rz: rng.range(-0.07, 0.07), jitter: 0.24, ao: 0.6, tex: 'plaster' });
      b.box(0.2, 0.74, 0.03, rng.range(-1.15, 1.15), 0.42, 0.43, 0x4a3a2c, { rz: rng.range(-0.12, 0.12), tex: 'planks' });
      b.ico(0.22, 0, 1.16, 0.18, 0.5, 0x8a7a5a, { scale: [1, 0.8, 0.8], jitter: 0.18 });
      // a crate under the counter and one bare bulb
      b.box(0.55, 0.42, 0.4, rng.range(-0.9, 0.9), 0.21, 0.55, 0x80694c, { ry: rng(), tex: 'planks' });
      b.box(0.012, 0.3, 0.012, 0.9, 2.02, -0.1, DARK);
      b.ico(0.07, 0, 0.9, 1.84, -0.1, 0xd8b878, { bucket: 'glow', boost: 1.6 });
    });
  });
  kit.crate(-27.5, -28.5);
  kit.crate(19.5, -27.5);
  kit.barrels(-11.5, -33.5);

  // ---- clock post in the east square
  kit.solid(17.5, -38.5, 0, (b) => {
    b.cyl(0.32, 0.42, 0.45, 8, 0, 0.22, 0, 0x33403a);
    b.cyl(0.09, 0.12, 3.2, 6, 0, 2, 0, 0x33403a, { bucket: 'metal' });
    b.box(0.86, 0.86, 0.36, 0, 3.95, 0, 0x33403a);
    for (const s of [-1, 1]) {
      b.cyl(0.34, 0.34, 0.04, 10, 0, 3.95, s * 0.2, 0xc4bca2, { rx: HALF_PI });
      b.box(0.04, 0.25, 0.02, 0, 4.05, s * 0.23, DARK);
      b.box(0.19, 0.04, 0.02, 0.08, 3.95, s * 0.23, DARK);
    }
    b.cone(0.62, 0.36, 4, 0, 4.58, 0, 0x33403a, { ry: Math.PI / 4 });
  });

  // ---- standing quote screen beside The Exchange
  grid.blockRect(-30, -39, -26, -38);
  kit.shadow(-28, -38.5, 4.6, 1.6);
  kit.place(-28, -38.5, 0.22, (b) => {
    for (const x of [-1.35, 1.35]) b.box(0.16, 1.3, 0.16, x, 0.65, 0, STEEL, { bucket: 'metal' });
    b.box(3.35, 2.2, 0.2, 0, 2.25, 0, DARK);
    b.panel(3.15, 1.97, 0, 2.25, 0.12, 'sign:board');
    b.panel(3.15, 1.97, 0, 2.25, -0.12, 'sign:board', { ry: Math.PI });
    b.box(3.4, 0.12, 0.3, 0, 3.4, 0, RUST, { tex: 'corrugated' });
  });
  kit.pool(-27.7, -37.4, 4, 0x3a5452);

  // ---- street furniture
  kit.crossing('z', -25.4, -9, -3);
  kit.crossing('z', -37.4, -9, -3);
  for (const z of [-29.5, -43.5, -50.5]) {
    kit.lamp(-9.5, z, HALF_PI, 'heritage');
    kit.lamp(-2.5, z, -HALF_PI, 'heritage');
  }
  for (const x of [-29.5, -12.5, 1.5, 18.5]) kit.lamp(x, -23.5, Math.PI, 'curve');
  kit.planter(1.5, -38.5, 'utility');
  kit.planter(-11.5, -46.5, 'utility');
  kit.barrels(19.5, -46.5);
  kit.crate(-29.5, -46.5);
  // squat stone blocks that keep carts off the steps
  for (const x of [4.5, 14.5, -24.5, -14.5]) {
    kit.solid(x, -38.5, 0, (b) => {
      b.box(0.62, 0.2, 0.62, 0, 0.1, 0, SOOT, { tex: 'stone' });
      b.box(0.42, 0.56, 0.42, 0, 0.46, 0, STONE, { ry: x * 0.03, ao: 0.7, jitter: 0.14, tex: 'stone' });
      b.box(0.5, 0.1, 0.5, 0, 0.78, 0, SOOT, { ry: x * 0.03, tex: 'stone' });
    });
  }
  for (const [x, z, ry] of [[5.5, -23.5, 0], [13.5, -23.5, 0], [-18.5, -23.5, 0], [20.5, -34.5, -HALF_PI], [-29.5, -33.5, HALF_PI]]) {
    kit.bench(x, z, ry, 'loop', 0x44524a);
  }
  kit.bin(8.5, -23.5, 'twin');
  kit.bin(-12.5, -27.5, 'slats');
  // a back wall of brick piers and railings closes the square to the north
  for (let x = -1.5; x <= 20; x += 2.5) {
    const b = chunks.at(x, -50);
    grid.blockTile(x, -51.5);
    b.box(0.6, 1.25, 0.6, x, 0.62, -51.3, BRICK, { ao: 0.65, tex: 'brick' });
    b.box(0.72, 0.14, 0.72, x, 1.31, -51.3, STONE, { tex: 'concrete' });
    if (x + 2.5 <= 20) {
      for (const y of [0.45, 0.95]) b.box(1.9, 0.06, 0.06, x + 1.25, y, -51.3, DARK, { bucket: 'metal' });
      for (let n = 0.55; n < 2; n += 0.28) b.box(0.04, 0.95, 0.04, x + n, 0.55, -51.3, DARK, { bucket: 'metal' });
    }
  }
  // overhead cables with a few work lamps over the stall rows
  for (const [x0, x1] of [[-27, -12], [1, 19]]) {
    const z = -30.5;
    for (const x of [x0, x1]) {
      grid.blockTile(x, z);
      chunks.at(x, z).box(0.14, 3.8, 0.14, x, 1.9, z, TIMBER, { tex: 'planks' });
    }
    const n = 12;
    const height = (t) => 3.65 - Math.sin(t * Math.PI) * 0.45;
    for (let k = 0; k < n; k++) {
      const a = k / n;
      const c = (k + 1) / n;
      const x = x0 + (x1 - x0) * (a + c) / 2;
      const run = (x1 - x0) / n;
      const rise = height(c) - height(a);
      chunks.at(x, z).box(Math.hypot(run, rise), 0.025, 0.025, x, (height(a) + height(c)) / 2, z, DARK, { rz: Math.atan2(rise, run) });
      if (k % 4 === 2) chunks.at(x, z).box(0.2, 0.16, 0.2, x, (height(a) + height(c)) / 2 - 0.12, z, 0xd8b878, { bucket: 'glow', boost: 1.4 });
    }
  }
  return group;
}
