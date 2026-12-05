// Market Square: the Bank, The Exchange, stalls and the paved square.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { BANK, EXCHANGE } from './districts.js';
import { awning, DARK, CONCRETE, WARM, acUnit, antenna, solarRow } from './rooftops.js';

const STONE = 0xeadcc4;
const LIGHT = 0xf6ecd8;
const COPPER = 0x5f9c8c;
const STEEL = 0x8f9bb0;
const FRAME = 0xdde6ef;
const CYAN = 0x6fe0ff;
const TIMBER = 0x8a5e46;
const HALF_PI = Math.PI / 2;

/** Stone temple front, facing +z, centred on the batch origin. */
function bankModel(b, w, d) {
  const f = d / 2 - 1.3; // wall behind the colonnade
  const front = d / 2 - 0.5; // column line
  b.box(w, 0.2, d, 0, 0.1, 0, CONCRETE);
  b.box(w - 0.3, 0.2, d - 0.3, 0, 0.25, -0.1, STONE);
  b.box(w - 0.8, 4.5, d - 1.9, 0, 2.6, -0.65, 0xd9c8ad, { ao: 0.7, jitter: 0.05 });
  // tall windows and the doors
  for (const x of [-5.1, -3.1, 3.1, 5.1]) {
    b.box(1.05, 2.7, 0.08, x, 2.2, f + 0.02, TIMBER);
    b.box(0.85, 2.5, 0.05, x, 2.2, f + 0.07, 0xffd59a, { bucket: 'glow', boost: 1.1, ao: 0.45 });
    b.box(0.06, 2.5, 0.04, x, 2.2, f + 0.11, TIMBER);
    b.box(0.85, 0.06, 0.04, x, 2.6, f + 0.11, TIMBER);
  }
  b.box(2.3, 2.9, 0.1, 0, 1.8, f + 0.02, 0xb89a62, { bucket: 'metal' });
  for (const x of [-0.52, 0.52]) {
    b.box(0.92, 2.5, 0.08, x, 1.6, f + 0.07, 0x3d3348);
    b.box(0.58, 1.6, 0.04, x, 1.85, f + 0.12, 0xffe2b0, { bucket: 'glow', boost: 1.25, ao: 0.5 });
    b.box(0.07, 0.5, 0.08, x * 0.28, 1.4, f + 0.16, 0xf1d7a8, { bucket: 'metal' });
  }
  // colonnade
  for (const x of [-5.9, -4.1, -2.1, -1.35, 1.35, 2.1, 4.1, 5.9]) {
    if (Math.abs(x) === 2.1) continue;
    b.box(0.72, 0.22, 0.72, x, 0.46, front, LIGHT);
    b.cyl(0.23, 0.29, 3.6, 12, x, 2.35, front, STONE, { ao: 0.72 });
    b.box(0.74, 0.24, 0.74, x, 4.26, front, LIGHT);
  }
  b.box(w - 0.1, 0.34, d - 0.1, 0, 4.55, 0, LIGHT);
  // frieze carrying the name
  b.box(w - 0.5, 1.5, d - 0.5, 0, 5.46, -0.1, 0xd9c8ad, { ao: 0.85 });
  b.box(5.3, 1.38, 0.1, 0, 5.46, d / 2 - 0.3, DARK);
  b.panel(5.1, 1.275, 0, 5.46, d / 2 - 0.23, 'sign:bank');
  for (const x of [-4.6, 4.6]) {
    b.cyl(0.46, 0.46, 0.12, 14, x, 5.46, d / 2 - 0.3, 0xe9a23b, { rx: HALF_PI, bucket: 'metal' });
    b.cyl(0.27, 0.27, 0.14, 14, x, 5.46, d / 2 - 0.29, LIGHT, { rx: HALF_PI });
  }
  b.box(w + 0.1, 0.26, d + 0.1, 0, 6.34, 0, LIGHT);
  b.at(0, 6.47, d / 2 - 0.7, HALF_PI, () => {
    b.prism([[-w / 2, 0], [w / 2, 0], [0, 2]], 0.7, 0, 0, 0, LIGHT);
    b.prism([[-w / 2 + 1.5, 0.22], [w / 2 - 1.5, 0.22], [0, 1.5]], 0.74, 0, 0, 0, 0xcdbb98);
  });
  b.cyl(0.4, 0.4, 0.8, 14, 0, 7.15, d / 2 - 0.7, 0xe9a23b, { rx: HALF_PI, bucket: 'metal' });
  // copper dome on a drum
  b.cyl(2.5, 2.6, 1, 16, 0, 6.95, -1, STONE, { ao: 0.8 });
  b.add(new THREE.SphereGeometry(2.3, 16, 6, 0, Math.PI * 2, 0, HALF_PI), 0, 7.45, -1, COPPER, { bucket: 'metal', ao: 0.6 });
  b.cyl(0.3, 0.4, 0.6, 8, 0, 9.95, -1, LIGHT);
  b.cone(0.36, 0.7, 8, 0, 10.6, -1, COPPER, { bucket: 'metal' });
  for (const x of [-w / 2 + 0.5, w / 2 - 0.5]) {
    b.box(0.6, 0.5, 0.6, x, 6.72, -d / 2 + 0.6, STONE);
    b.ico(0.34, 0, x, 7.28, -d / 2 + 0.6, STONE);
    // lanterns either side of the steps
    b.box(0.5, 0.9, 0.5, x, 0.75, d / 2 - 0.3, STONE);
    b.ico(0.24, 0, x, 1.42, d / 2 - 0.3, WARM, { bucket: 'glow', boost: 2.4 });
  }
}

/** Glass and steel, with the market board over the doors. */
function exchangeModel(b, w, d) {
  const f = d / 2;
  b.box(w, 0.2, d, 0, 0.1, 0, 0x8a93a8);
  // glazed lobby
  b.box(w - 0.8, 2.5, d - 1.4, 0, 1.45, -0.5, 0x26324f);
  for (let x = -5.4; x <= 5.5; x += 1.2) {
    if (Math.abs(x) < 1.3) continue;
    b.box(1.02, 2.1, 0.05, x, 1.4, f - 1.17, 0x9fdcf0, { bucket: 'glow', boost: 0.85, ao: 0.35 });
  }
  b.box(2.2, 2.3, 0.1, 0, 1.35, f - 1.17, FRAME, { bucket: 'metal' });
  for (const x of [-0.5, 0.5]) b.box(0.9, 2.05, 0.06, x, 1.28, f - 1.1, 0xd6f6ff, { bucket: 'glow', boost: 1.1, ao: 0.5 });
  for (const x of [-w / 2 + 0.35, -3, 3, w / 2 - 0.35]) b.cyl(0.14, 0.14, 2.6, 8, x, 1.5, f - 0.45, FRAME, { bucket: 'metal' });
  // canopy with the scrolling tape along its lip
  b.box(w + 0.4, 0.22, d + 0.1, 0, 2.9, 0, FRAME, { bucket: 'metal' });
  b.box(w + 0.1, 0.72, 0.16, 0, 3.37, f - 0.02, DARK);
  b.panel(w - 0.1, 0.62, 0, 3.37, f + 0.07, 'sign:tape');
  // upper floors
  b.facade(w - 0.6, 6.2, d - 1, 0, 3, -0.4, 'facade1', 0xdff4ff, { seed: 41, ao: 0.8 });
  b.box(w - 0.3, 0.24, d - 0.7, 0, 9.3, -0.4, FRAME, { bucket: 'metal' });
  b.facade(w - 3.4, 4.4, d - 2.4, -0.8, 9.4, -0.8, 'facade0', 0xffffff, { seed: 13, ao: 0.85 });
  b.box(w - 3.1, 0.24, d - 2.1, -0.8, 13.9, -0.8, FRAME, { bucket: 'metal' });
  b.box(w - 3.05, 0.09, 0.09, -0.8, 14.05, d / 2 - 1.85, CYAN, { bucket: 'glow', boost: 2.2 });
  for (const x of [-w / 2 + 0.3, w / 2 - 0.3]) b.box(0.22, 6.8, 0.5, x, 6.2, f - 0.8, FRAME, { bucket: 'metal' });
  // the market board
  b.box(6.9, 4.35, 0.2, -1.5, 6.4, f - 0.78, DARK);
  b.panel(6.6, 4.1, -1.5, 6.4, f - 0.66, 'sign:board');
  // name sign
  b.box(4.4, 1.2, 0.2, 2.4, 9.95, f - 0.6, DARK);
  b.panel(4.24, 1.06, 2.4, 9.95, f - 0.48, 'sign:exchange');
  for (const [x, h] of [[3.9, 2.4], [4.5, 3.4], [5.1, 4.4]]) b.box(0.38, h, 0.12, x, 4.2 + h / 2, f - 0.82, CYAN, { bucket: 'glow', boost: 1.1, ao: 0.35 });
  solarRow(b, 3.2, 9.4, -1.6, 4);
  acUnit(b, -3, 14, -1.4);
  antenna(b, 1.8, 14, -1, 3);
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
    chunks.at(cx, cz).decal(spec.w + 2, spec.d + 2, cx, 0.012, cz, 0x120d22, 'ao');
    kit.pool(spec.entrance.x, spec.entrance.z - 0.2, 6, spec === BANK ? 0x7d522c : 0x2f5f78);
  }

  // ---- stalls
  const CLOTH = [[0xe07a5f, 0xf3e5d3], [0x2f8f94, 0xf0e2cf], [0xe9a23b, 0x7a4a5a], [0x7d6ab0, 0xefe6f4], [0x5f9460, 0xf3ecd2]];
  const GOODS = {
    fruit: [0xf08a45, 0xd9534f, 0x9fc25a, 0xf2c94c],
    bread: [0xd9a066, 0xc4854a, 0xe8bd82, 0xa86d42],
    flowers: [0xe79aa8, 0xf7d98e, 0xc58fc4, 0xf3ece4],
    gadgets: [0x5ee0d0, 0x8ab6ff, 0x3d4660, 0xdfe6ee],
    pots: [0xb5604e, 0x4f8288, 0xd2a248, 0x6d5470],
  };
  const KINDS = Object.keys(GOODS);
  [[-25.5, -33.5], [-20.5, -33.5], [-15.5, -33.5], [-23.5, -27.5], [-15.5, -27.5], [2.5, -33.5], [7.5, -27.5], [12.5, -27.5], [16.5, -33.5], [2.5, -27.5]]
    .forEach(([x, z], k) => {
      grid.blockRect(x - 1.5, z - 0.5, x + 1.5, z + 0.5);
      kit.shadow(x, z, 4.2, 2.2);
      kit.pool(x, z + 1, 3.6, 0x6e4528);
      const rng = rngFor('stall', x, z);
      const kind = KINDS[k % KINDS.length];
      kit.place(x, z, 0, (b) => {
        for (const dx of [-1.32, 1.32]) {
          b.box(0.1, 2.35, 0.1, dx, 1.17, -0.42, TIMBER);
          b.box(0.1, 1.95, 0.1, dx, 0.97, 0.42, TIMBER);
        }
        b.box(2.7, 0.82, 0.78, 0, 0.41, 0, rng.pick([0xb67a58, 0x9a6a55, 0x6d7890]), { ao: 0.7, jitter: 0.1 });
        b.box(2.82, 0.09, 0.9, 0, 0.87, 0, 0xe6c8a0);
        awning(b, 2.9, 0, 2.34, -0.38, CLOTH[k % CLOTH.length], k % 3 === 1 ? 'scallop' : 'stripe');
        for (let n = 0; n < 12; n++) {
          const px = -1.1 + (n % 6) * 0.44;
          const pz = n < 6 ? -0.2 : 0.18;
          const hex = GOODS[kind][(n + k) % 4];
          if (kind === 'gadgets') b.box(0.26, 0.16 + (n % 3) * 0.08, 0.2, px, 1.02, pz, hex);
          else if (kind === 'pots') b.cyl(0.13, 0.09, 0.24, 8, px, 1.04, pz, hex);
          else if (kind === 'bread') b.round(0.32, 0.17, 0.22, 0.07, px, 1.01, pz, hex, { ry: rng() });
          else {
            for (let m = 0; m < 3; m++) b.ico(0.085, 0, px + (m - 1) * 0.1, 0.98 + (m === 1 ? 0.09 : 0), pz, hex);
          }
        }
        b.box(2.2, 0.05, 0.05, 0, 1.92, -0.36, WARM, { bucket: 'glow', boost: 2.2 });
      });
    });
  kit.crate(-27.5, -28.5);
  kit.crate(19.5, -27.5);
  kit.barrels(-11.5, -33.5);

  // ---- clock post in the east square
  kit.solid(17.5, -38.5, 0, (b) => {
    b.cyl(0.32, 0.42, 0.45, 8, 0, 0.22, 0, 0x2f4a48);
    b.cyl(0.09, 0.12, 3.2, 8, 0, 2, 0, 0x2f4a48, { bucket: 'metal' });
    b.box(0.86, 0.86, 0.36, 0, 3.95, 0, 0x2f4a48);
    for (const s of [-1, 1]) {
      b.cyl(0.34, 0.34, 0.04, 16, 0, 3.95, s * 0.2, 0xfff1cf, { rx: HALF_PI, bucket: 'glow', boost: 1.2 });
      b.box(0.04, 0.25, 0.02, 0, 4.05, s * 0.23, DARK);
      b.box(0.19, 0.04, 0.02, 0.08, 3.95, s * 0.23, DARK);
    }
    b.cone(0.62, 0.36, 4, 0, 4.58, 0, 0x2f4a48, { ry: Math.PI / 4 });
  });

  // ---- standing quote screen beside The Exchange
  grid.blockRect(-30, -39, -26, -38);
  kit.shadow(-28, -38.5, 4.6, 1.6);
  kit.place(-28, -38.5, 0.22, (b) => {
    for (const x of [-1.35, 1.35]) b.box(0.16, 1.3, 0.16, x, 0.65, 0, STEEL, { bucket: 'metal' });
    b.box(3.35, 2.2, 0.2, 0, 2.25, 0, DARK);
    b.panel(3.15, 1.97, 0, 2.25, 0.12, 'sign:board');
    b.panel(3.15, 1.97, 0, 2.25, -0.12, 'sign:board', { ry: Math.PI });
    b.box(3.4, 0.09, 0.26, 0, 3.4, 0, CYAN, { bucket: 'glow', boost: 1.8 });
  });
  kit.pool(-27.7, -37.4, 4, 0x2f5f78);

  // ---- street furniture
  kit.crossing('z', -25.4, -9, -3);
  kit.crossing('z', -37.4, -9, -3);
  for (const z of [-29.5, -43.5, -50.5]) {
    kit.lamp(-9.5, z, HALF_PI, 'heritage');
    kit.lamp(-2.5, z, -HALF_PI, 'heritage');
  }
  for (const x of [-29.5, -12.5, 1.5, 18.5]) kit.lamp(x, -23.5, Math.PI, 'curve');
  for (const [x, z] of [[1.5, -38.5], [-29.5, -46.5], [19.5, -46.5], [-11.5, -46.5]]) kit.planter(x, z, 'tree');
  for (const [x, z] of [[4.5, -38.5], [14.5, -38.5], [-24.5, -38.5], [-14.5, -38.5]]) kit.planter(x, z, 'topiary', 0xcdbfa8);
  for (const [x, z, ry] of [[5.5, -23.5, 0], [13.5, -23.5, 0], [-18.5, -23.5, 0], [20.5, -34.5, -HALF_PI], [-29.5, -33.5, HALF_PI]]) {
    kit.bench(x, z, ry, 'loop', 0x7d6ab0);
  }
  kit.bin(8.5, -23.5, 'twin');
  kit.bin(-12.5, -27.5, 'slats');
  for (let x = -1.5; x <= 20; x += 2.5) {
    const b = chunks.at(x, -50);
    grid.blockTile(x, -51.5);
    b.cyl(0.32, 0.38, 0.5, 8, x, 0.25, -51.3, 0xcdbfa8);
    b.ico(0.46, 0, x, 0.85, -51.3, 0x5f8f68, { bucket: 'leaf', ao: 0.55, jitter: 0.18 });
  }
  // strings of bunting over the stall rows
  const flags = [0xe07a5f, 0xf6d58a, 0x5ee0d0, 0xc58fc4];
  for (const [x0, x1] of [[-27, -12], [1, 19]]) {
    const z = -30.5;
    for (const x of [x0, x1]) {
      grid.blockTile(x, z);
      chunks.at(x, z).cyl(0.05, 0.07, 3.7, 6, x, 1.85, z, DARK, { bucket: 'metal' });
    }
    const n = Math.round((x1 - x0) / 0.62);
    for (let k = 1; k < n; k++) {
      const t = k / n;
      const x = x0 + (x1 - x0) * t;
      const y = 3.65 - Math.sin(t * Math.PI) * 0.55;
      chunks.at(x, z).cone(0.13, 0.28, 3, x, y - 0.14, z, flags[k % 4], { rx: Math.PI, bucket: 'glow', boost: 0.8, scale: [1, 1, 0.2] });
      if (k % 3 === 0) chunks.at(x, z).ico(0.07, 0, x, y + 0.03, z, WARM, { bucket: 'glow', boost: 3 });
    }
  }
  return group;
}
