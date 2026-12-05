// Mill Park: lawns, the old mill and its pond, a bandstand and the wood edge.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { TREE_SPOTS } from './districts.js';
import { onRoad } from './layout.js';

const DARK = 0x2c2d40;
const STONE = 0xd2c4b6;
const WOOD = 0xb67a58;
const TIMBER = 0x7c5240;
const BRICK = 0xa8604e;
const TEAL = 0x2f7f83;
const CORAL = 0xdd7260;
const HALF_PI = Math.PI / 2;

export const POND = { x: 47.5, z: -14, r: 4.6 };
const BANDSTAND = { x: 37, z: 15.5 };

// Keep planting off the painted paths.
const PATHS = [
  [[22, 15], [28, 15], [34, 12], [40, 11], [43, 3], [43, -3]],
  [[31, 13.5], [31, -3], [31, -12], [33, -22], [38, -33], [46, -39], [50, -47], [56, -47]],
  [[31, -12], [38, -15], [41, -12], [43, -3]],
  [[22, -9], [31, -9]],
  [[22, -30], [27, -36], [38, -33]],
];

function pathDistance(x, z) {
  let best = Infinity;
  for (const path of PATHS) {
    for (let k = 1; k < path.length; k++) {
      const [ax, az] = path[k - 1];
      const [bx, bz] = path[k];
      const t = THREE.MathUtils.clamp(((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1);
      best = Math.min(best, Math.hypot(x - ax - (bx - ax) * t, z - az - (bz - az) * t));
    }
  }
  return best;
}

export function buildPark({ grid, chunks, kit }) {
  const rng = rngFor('millpark');
  const clear = (x, z, pad) =>
    !onRoad(x, z) && !(z > -7.2 && z < 1.2)
    && Math.hypot(x - POND.x, z - POND.z) > POND.r + 1.6
    && Math.hypot(x - BANDSTAND.x, z - BANDSTAND.z) > 3.6
    && !(x > 49 && x < 58 && z > -20 && z < -8)
    && TREE_SPOTS.every((s) => Math.hypot(s.x - x, s.z - z) > pad);

  // ---- the pond
  grid.blockWhere((x, z) => Math.hypot(x - POND.x, z - POND.z) < POND.r);
  const pond = chunks.at(POND.x, POND.z);
  pond.cyl(POND.r, POND.r, 0.05, 24, POND.x, 0.025, POND.z, 0x2c6e7e, { bucket: 'metal' });
  pond.cyl(POND.r * 0.62, POND.r * 0.62, 0.02, 20, POND.x - 0.5, 0.055, POND.z - 0.4, 0x3f8a92, { bucket: 'metal' });
  for (let k = 0; k < 38; k++) {
    const a = (k / 38) * Math.PI * 2;
    pond.rock(rng.range(0.22, 0.42), POND.x + Math.cos(a) * POND.r, 0.08, POND.z + Math.sin(a) * POND.r,
      rng.pick([0x9d93a4, 0xaa9c9a, 0x8d8398]), { ry: rng() * 6, scale: [1, 0.65, 1] });
  }
  for (const [dx, dz, r] of [[-1.8, 1.2, 0.42], [-1, 2, 0.3], [1.5, -1.6, 0.38], [0.4, 1.1, 0.26], [-2.2, -1.5, 0.34]]) {
    pond.cyl(r, r, 0.02, 9, POND.x + dx, 0.08, POND.z + dz, 0x5f9460, { bucket: 'leaf' });
    if (r > 0.35) pond.ico(0.11, 0, POND.x + dx, 0.17, POND.z + dz, 0xf0b6bd, { bucket: 'glow', boost: 0.9 });
  }
  for (let k = 0; k < 22; k++) {
    const a = 2.6 + (k % 11) * 0.09 + (k > 10 ? 2.4 : 0);
    const r = POND.r - 0.35 - (k % 3) * 0.2;
    pond.cone(0.05, 0.7 + rng() * 0.4, 3, POND.x + Math.cos(a) * r, 0.4, POND.z + Math.sin(a) * r, 0x8da266, { bucket: 'leaf' });
  }

  // ---- the old mill beside it, wheel dipping into the water
  grid.blockRect(51, -18, 56, -10);
  kit.shadow(53.5, -14, 7.4, 10);
  kit.place(53.5, -14, 0, (b) => {
    b.box(4.4, 4.2, 6.4, 0.2, 2.1, 0, BRICK, { ao: 0.6, jitter: 0.1 });
    b.box(4.6, 0.5, 6.6, 0.2, 0.25, 0, STONE, { jitter: 0.12 });
    b.at(0.2, 4.2, 0, HALF_PI, () => b.prism([[-2.5, 0], [2.5, 0], [0, 2.2]], 6.9, 0, 0, 0, 0x55485e, { ao: 0.75 }));
    for (const [y, z] of [[1.4, -1.9], [1.4, 1.9], [3.1, -1.9], [3.1, 0], [3.1, 1.9]]) {
      b.box(0.1, 0.86, 0.76, -2.02, y, z, 0xefe2cc);
      b.box(0.05, 0.66, 0.56, -2.09, y, z, 0xffcf8c, { bucket: 'glow', boost: 1.05, ao: 0.5 });
    }
    for (const x of [-0.9, 1.3]) {
      b.box(0.8, 0.9, 0.1, x, 2.9, 3.23, 0xefe2cc);
      b.box(0.6, 0.7, 0.05, x, 2.9, 3.3, 0xffcf8c, { bucket: 'glow', boost: 1.05, ao: 0.5 });
    }
    b.box(1.1, 1.7, 0.12, 0.2, 0.85, 3.23, TIMBER);
    b.box(0.7, 2, 0.7, 1.3, 6.1, -1.7, 0x8c4c40);
    // water wheel on the pond side
    for (const x of [-2.55, -3.15]) {
      const rim = new THREE.TorusGeometry(1.9, 0.11, 4, 16);
      rim.rotateY(HALF_PI);
      b.add(rim, x, 1.85, 0, TIMBER);
      for (let k = 0; k < 4; k++) b.box(0.1, 3.7, 0.14, x, 1.85, 0, TIMBER, { rx: (k * Math.PI) / 4 });
    }
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      b.box(0.8, 0.42, 0.08, -2.85, 1.85 + Math.cos(a) * 1.9, Math.sin(a) * 1.9, WOOD, { rx: a, jitter: 0.15 });
    }
    b.cyl(0.18, 0.18, 1.4, 8, -2.6, 1.85, 0, DARK, { rz: HALF_PI, bucket: 'metal' });
  });

  // ---- bandstand
  grid.blockWhere((x, z) => Math.hypot(x - BANDSTAND.x, z - BANDSTAND.z) < 2.2);
  kit.shadow(BANDSTAND.x, BANDSTAND.z, 6.4, 6.4);
  kit.pool(BANDSTAND.x, BANDSTAND.z, 7, 0x6e4a2c, 0.03);
  kit.place(BANDSTAND.x, BANDSTAND.z, 0, (b) => {
    b.cyl(2.1, 2.25, 0.45, 8, 0, 0.22, 0, STONE, { ao: 0.75 });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      b.cyl(0.07, 0.09, 2.5, 6, Math.sin(a) * 1.85, 1.7, Math.cos(a) * 1.85, 0xf3ead9);
      b.ico(0.1, 0, Math.sin(a) * 1.9, 2.85, Math.cos(a) * 1.9, 0xffc17a, { bucket: 'glow', boost: 2.6 });
    }
    b.cyl(2.35, 2.35, 0.2, 8, 0, 3.02, 0, 0xf3ead9);
    b.cone(2.5, 1.35, 8, 0, 3.78, 0, TEAL, { ao: 0.75 });
    b.ico(0.18, 0, 0, 4.6, 0, 0xeaa740, { bucket: 'metal' });
  });

  // ---- gate, crossings, lamps and seats
  kit.gateway('millpark', 23.5, 15, -HALF_PI, 4);
  kit.crossing('x', 24, -6, 0);
  kit.crossing('x', 42.2, -6, 0);
  for (const [x, z] of [[26.5, 12.5], [33.5, 9.5], [41.5, 12.5], [44.5, 2.5], [29.5, 3.5], [29.5, -9.5], [40.5, -16.5], [32.5, -25.5], [39.5, -35.5], [47.5, -43.5], [25.5, -33.5]]) {
    kit.lamp(x, z, 0.8, 'heritage');
  }
  for (const [x, z, ry, style] of [
    [34.5, 14.5, 2.5, 'log'], [40.5, 16.5, -2, 'slat'], [47.5, -7.5, Math.PI, 'slat'], [40.5, -9.5, 0.8, 'loop'],
    [33.5, 3.5, 0, 'slat'],[36.5, -31.5, 0.6, 'log'], [53.5, -45.5, 0, 'log'],
  ]) kit.bench(x, z, ry, style, TEAL);
  kit.bin(32.5, 14.5, 'slats');
  kit.bin(29.5, -7.5, 'drum');
  for (const [x, z] of [[24.5, 12.5], [24.5, 17.5], [44.5, -7.5]]) kit.planter(x, z, 'tree');

  // picnic blankets
  for (const [x, z, hex] of [[52.5, 2.7, CORAL],[27.5, -23.5, 0xeaa740]]) {
    kit.place(x, z, 0.4, (b) => {
      b.box(1.7, 0.03, 1.4, 0, 0.02, 0, hex);
      for (const d of [-0.45, 0.15]) b.box(1.72, 0.034, 0.16, 0, 0.022, d, 0xf6ead9);
      b.box(0.4, 0.28, 0.3, 0.35, 0.17, -0.2, WOOD);
    });
  }

  // ---- the wood edge: blocking trees that thicken toward the north and east
  const wood = (x, z) => {
    if (!clear(x, z, 1.9) || pathDistance(x, z) < 2) return;
    grid.blockTile(x, z);
    const tree = rngFor('wood', x, z);
    const kind = tree() < 0.62 ? 'pine' : tree.pick(DECOR_KINDS.filter((k) => k !== 'palm'));
    decorTree(chunks.at(x, z), kind, x, 0, z, tree.range(0.85, 1.35), tree);
    kit.shadow(x, z, 2, 2);
  };
  for (let x = 23.5; x < 60; x += 3) {
    for (let z = -50.5; z < -16; z += 3) {
      const depth = Math.max((-20 - z) / 30, (x - 34) / 26);
      if (rng() < depth * 0.72) wood(x + Math.floor(rng() * 2), z + Math.floor(rng() * 2));
    }
  }
  for (let z = -50.5; z < 22; z += 2) {
    if (z > -19 && z < -9) continue;
    wood(59.5, z);
    if (rng() < 0.4) wood(57.5, z + 1);
  }
  for (let x = 23.5; x < 58; x += 2) wood(x, -51.5);

  // ---- grass, flowers, ferns and shrubs (walk-through)
  for (let k = 0; k < 1500; k++) {
    const x = 22.3 + rng() * 37.4;
    const z = -51.5 + rng() * 73;
    if (!clear(x, z, 0.8) || pathDistance(x, z) < 1.2) continue;
    const b = chunks.at(x, z);
    const woodland = z < -22 && x > 33;
    if (k % 11 === 0 && !woodland) {
      const hex = [CORAL, 0xf7d98e, 0xf3ece4, 0xc58fc4][k % 4];
      for (let n = 0; n < 4; n++) {
        const px = x + rng() * 0.5 - 0.25;
        const pz = z + rng() * 0.5 - 0.25;
        b.cyl(0.012, 0.012, 0.16, 3, px, 0.08, pz, 0x4f7a52);
        b.ico(0.055, 0, px, 0.18, pz, hex, { bucket: 'glow', boost: 0.55 });
      }
    } else if (k % 29 === 1) {
      b.ico(0.28, 0, x, 0.14, z, rng.pick([0x5f8f68, 0x78a06a, 0x4d8070]), { bucket: 'leaf', ao: 0.55, jitter: 0.18 });
    } else if (woodland && k % 17 === 2) {
      // toadstools
      b.cyl(0.04, 0.05, 0.14, 5, x, 0.07, z, 0xf0e6d6);
      b.cone(0.13, 0.11, 7, x, 0.18, z, 0xd9604f);
    } else {
      b.cone(0.07, 0.2 + rng() * 0.14, 3, x, 0.09, z, (woodland ? [0x557a52, 0x6a7f48, 0x44684c] : [0x7fa46a, 0x5c8660, 0x93ad6c])[k % 3],
        { bucket: 'leaf', ry: rng() * 3 });
    }
  }
  // fallen logs and stumps in the wood
  for (const [x, z, ry] of [[43.5, -35.5, 0.5], [54.5, -31.5, 1.9], [37.5, -48.5, -0.4]]) {
    grid.blockTile(x, z);
    kit.place(x, z, ry, (b) => {
      b.cyl(0.3, 0.34, 1.7, 8, 0, 0.3, 0, TIMBER, { rz: HALF_PI, ao: 0.7 });
      for (const s of [-1, 1]) b.cyl(0.25, 0.25, 0.04, 8, s * 0.86, 0.3, 0, 0xe0bd92, { rz: HALF_PI });
      b.ico(0.2, 0, 0.3, 0.55, 0.05, 0x6d8e58, { bucket: 'leaf', scale: [1.8, 0.5, 1] });
    });
    kit.shadow(x, z, 2.4, 1.4);
  }
}
