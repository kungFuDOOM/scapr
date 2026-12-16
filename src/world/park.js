// Mill Park: worn turf, the brick mill and its pond, an old pavilion and the wood edge.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { BANDSTAND, POND, STRUCTURES, TREE_SPOTS } from './districts.js';
import { onRoad } from './layout.js';

const DARK = 0x292a27;
const STONE = 0x8f8a7c;
const WOOD = 0x7d6246;
const TIMBER = 0x57412f;
const BRICK = 0x7a4739;
const IRON = 0x37433a;
const WARM = 0xd9a968;
const HALF_PI = Math.PI / 2;

// Keep planting off the painted paths.
const PATHS = [
  [[22, 15], [28, 15], [34, 12], [40, 11], [43, 3], [43, -3]],
  [[31, 13.5], [31, -3], [31, -12], [33, -22], [38, -33], [46, -39], [50, -47], [56, -47]],
  [[31, -12], [38, -15], [41, -12], [43, -3]],
  [[22, -9], [31, -9]],
  [[22, -30], [27, -36], [38, -33]],
  [[38, -51], [38, -33]],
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
  pond.cyl(POND.r, POND.r, 0.05, 24, POND.x, 0.025, POND.z, 0x2e4a42, { bucket: 'metal' });
  pond.cyl(POND.r * 0.62, POND.r * 0.62, 0.02, 20, POND.x - 0.5, 0.055, POND.z - 0.4, 0x3c584c, { bucket: 'metal' });
  for (let k = 0; k < 38; k++) {
    const a = (k / 38) * Math.PI * 2;
    pond.rock(rng.range(0.22, 0.42), POND.x + Math.cos(a) * POND.r, 0.08, POND.z + Math.sin(a) * POND.r,
      rng.pick([0x767269, 0x857e70, 0x66645c]), { ry: rng() * 6, scale: [1, 0.65, 1] });
  }
  for (const [dx, dz, r] of [[-1.8, 1.2, 0.42], [-1, 2, 0.3], [1.5, -1.6, 0.38], [0.4, 1.1, 0.26], [-2.2, -1.5, 0.34]]) {
    pond.cyl(r, r, 0.02, 7, POND.x + dx, 0.08, POND.z + dz, 0x52663a, { bucket: 'leaf' });
  }
  for (let k = 0; k < 22; k++) {
    const a = 2.6 + (k % 11) * 0.09 + (k > 10 ? 2.4 : 0);
    const r = POND.r - 0.35 - (k % 3) * 0.2;
    pond.cone(0.05, 0.7 + rng() * 0.4, 3, POND.x + Math.cos(a) * r, 0.4, POND.z + Math.sin(a) * r, 0x77743e, { bucket: 'leaf' });
  }

  // ---- the old mill beside it, wheel dipping into the water
  const { mill } = STRUCTURES;
  grid.blockRect(mill.x0, mill.z0, mill.x1, mill.z1);
  kit.shadow(53.5, -14, 7.4, 10);
  kit.place(53.5, -14, 0, (b) => {
    const H = 5.6; // eaves
    const R = 2.45; // wheel
    const AXLE = 2.35;
    b.box(4.4, H, 6.4, 0.2, H / 2, 0, BRICK, { ao: 0.55, jitter: 0.1, tex: 'brick' });
    b.box(4.6, 0.7, 6.6, 0.2, 0.35, 0, STONE, { jitter: 0.12, tex: 'stone' });
    b.at(0.2, H, 0, HALF_PI, () => b.prism([[-2.5, 0], [2.5, 0], [0, 2.5]], 6.9, 0, 0, 0, 0x54564f, { ao: 0.75, tex: 'corrugated' }));
    for (const [y, z] of [[1.4, -1.9], [1.4, 1.9], [3.1, -1.9], [3.1, 0], [3.1, 1.9], [4.75, -1.9], [4.75, 0], [4.75, 1.9]]) {
      b.box(0.1, 0.86, 0.76, -2.02, y, z, 0x9a917c, { tex: 'stone' });
      const boarded = y < 2 && z > 0;
      if (boarded) b.box(0.05, 0.66, 0.56, -2.09, y, z, WOOD, { tex: 'planks' });
      else b.box(0.05, 0.66, 0.56, -2.09, y, z, 0xa48c60, { bucket: 'glow', boost: 0.65, ao: 0.5 });
      b.box(0.07, 0.66, 0.05, -2.11, y, z, DARK);
    }
    for (const x of [-0.9, 1.3]) {
      b.box(0.8, 0.9, 0.1, x, 2.9, 3.23, 0x9a917c, { tex: 'stone' });
      b.box(0.6, 0.7, 0.05, x, 2.9, 3.3, 0x59625a, { bucket: 'glow', boost: 0.65, ao: 0.5 });
      b.box(0.05, 0.7, 0.05, x, 2.9, 3.32, DARK);
    }
    b.box(1.1, 1.7, 0.12, 0.2, 0.85, 3.23, TIMBER, { tex: 'planks' });
    b.box(4.54, 0.22, 6.54, 0.2, 4.02, 0, STONE, { tex: 'stone' }); // band between floors
    b.box(0.7, 2.2, 0.7, 1.3, 7.7, -1.7, BRICK, { tex: 'brick' });
    b.box(0.82, 0.14, 0.82, 1.3, 8.84, -1.7, STONE);
    // the tall engine-house stack, seen from across the park
    b.box(1.35, 1.1, 1.35, -1.25, 0.55, 3.35, STONE, { tex: 'stone' });
    b.box(1.05, 9.8, 1.05, -1.25, 5.9, 3.35, 0x8c4c38, { ao: 0.7, jitter: 0.1, tex: 'brick' });
    for (const y of [8.4, 10.75]) b.box(1.28, 0.24, 1.28, -1.25, y, 3.35, STONE, { tex: 'stone' });
    b.box(0.7, 0.3, 0.7, -1.25, 11, 3.35, DARK);
    // water wheel on the pond side
    for (const x of [-2.55, -3.15]) {
      const rim = new THREE.TorusGeometry(R, 0.14, 4, 16);
      rim.rotateY(HALF_PI);
      b.add(rim, x, AXLE, 0, TIMBER);
      for (let k = 0; k < 4; k++) b.box(0.12, R * 1.95, 0.17, x, AXLE, 0, TIMBER, { rx: (k * Math.PI) / 4 });
    }
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * Math.PI * 2;
      b.box(0.84, 0.52, 0.09, -2.85, AXLE + Math.cos(a) * R, Math.sin(a) * R, WOOD, { rx: a, jitter: 0.15 });
    }
    b.cyl(0.2, 0.2, 1.4, 8, -2.6, AXLE, 0, DARK, { rz: HALF_PI, bucket: 'metal' });
    // a plank flume on trestles, carried out across the pond to the wheel
    b.box(5.8, 0.14, 0.78, -5.8, 5.05, 0, WOOD, { jitter: 0.14, tex: 'planks' });
    for (const z of [-0.4, 0.4]) b.box(5.8, 0.42, 0.1, -5.8, 5.28, z, TIMBER, { tex: 'planks' });
    for (const x of [-4.2, -6.4, -8.5]) {
      for (const z of [-0.45, 0.45]) b.box(0.18, 5, 0.18, x, 2.5, z, TIMBER, { tex: 'planks' });
      b.box(0.14, 0.14, 1.1, x, 3, 0, TIMBER);
    }
    b.box(0.12, 0.5, 0.5, -3, 4.8, 0, 0x6f857c, { bucket: 'metal', jitter: 0.2 }); // the spill
  });

  // ---- the old pavilion (still the bandstand to the rest of the game)
  grid.blockWhere((x, z) => Math.hypot(x - BANDSTAND.x, z - BANDSTAND.z) < 2.2);
  kit.shadow(BANDSTAND.x, BANDSTAND.z, 6.4, 6.4);
  kit.place(BANDSTAND.x, BANDSTAND.z, 0, (b) => {
    b.cyl(2.1, 2.25, 0.65, 8, 0, 0.32, 0, BRICK, { ao: 0.65, tex: 'brick' });
    b.cyl(2.16, 2.16, 0.08, 8, 0, 0.68, 0, STONE, { tex: 'planks' });
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      const [x, z] = [Math.sin(a) * 1.85, Math.cos(a) * 1.85];
      b.box(0.36, 0.9, 0.36, x, 1.12, z, BRICK, { ry: a, tex: 'brick' });
      b.box(0.2, 2.2, 0.2, x, 2.62, z, TIMBER, { ry: a, tex: 'planks' });
      // a waist rail, missing a length here and there
      if (k !== 2 && k !== 7) {
        const m = a + Math.PI / 8;
        b.box(1.4, 0.14, 0.1, Math.sin(m) * 1.71, 1.45, Math.cos(m) * 1.71, IRON, { ry: m });
      }
    }
    b.cyl(2.45, 2.45, 0.42, 8, 0, 3.86, 0, TIMBER, { tex: 'planks' });
    b.cone(2.9, 1.5, 8, 0, 4.8, 0, 0x8c4e34, { ao: 0.7, jitter: 0.26, tex: 'corrugated' });
    b.cyl(0.72, 0.72, 0.72, 8, 0, 5.55, 0, TIMBER, { tex: 'planks' });
    b.cone(1.15, 0.85, 8, 0, 6.3, 0, 0x6a4030, { jitter: 0.22, tex: 'corrugated' });
    b.box(0.1, 1, 0.1, 0, 7.1, 0, IRON);
    b.box(0.7, 0.2, 0.05, 0.18, 7.4, 0, IRON, { ry: 0.5 });
    b.ico(0.16, 0, 0, 3.5, 0, 0xcfae72, { bucket: 'glow', boost: 1.4 });
  });

  // ---- gate, crossings, lamps and seats
  kit.gateway('millpark', 23.5, 15, -HALF_PI, 4);
  kit.crossing('x', 24, -6, 0);
  kit.crossing('x', 42.2, -6, 0);
  // the same posts, patched up over the years: most now timber, some dead
  [[26.5, 12.5], [33.5, 9.5], [41.5, 12.5], [44.5, 2.5], [29.5, 3.5], [29.5, -9.5], [40.5, -16.5], [32.5, -25.5], [39.5, -35.5], [47.5, -43.5], [25.5, -33.5]]
    .forEach(([x, z], n) => {
      if (n % 3 === 0) {
        kit.lamp(x, z, 0.8, 'heritage');
        return;
      }
      const rand = rngFor('parklamp', x, z);
      const dead = n % 4 === 1;
      kit.solid(x, z, rand() * 6, (b) => {
        const tip = rand.range(-0.09, 0.09);
        const top = -Math.sin(tip) * 1.35;
        b.box(0.17, 2.75, 0.17, 0, 1.36, 0, TIMBER, { rz: tip, jitter: 0.14, tex: 'planks' });
        b.box(0.55, 0.09, 0.09, top + 0.2, 2.66, 0, DARK, { bucket: 'metal' });
        if (dead) b.box(0.22, 0.2, 0.22, top + 0.45, 2.5, 0, DARK);
        else b.box(0.22, 0.2, 0.22, top + 0.45, 2.5, 0, WARM, { bucket: 'glow', boost: 1.8 });
      });
      if (!dead) kit.pool(x, z, 3.6, 0x5e3e24);
    });
  for (const [x, z, ry, style] of [
    [34.5, 14.5, 2.5, 'log'], [40.5, 16.5, -2, 'slat'], [47.5, -7.5, Math.PI, 'slat'], [40.5, -9.5, 0.8, 'loop'],
    [33.5, 3.5, 0, 'slat'],[36.5, -31.5, 0.6, 'log'], [53.5, -45.5, 0, 'log'],
  ]) kit.bench(x, z, ry, style, IRON);
  kit.bin(32.5, 14.5, 'slats');
  kit.bin(29.5, -7.5, 'drum');
  // rough scrub by the gate and pond, straight out of the dirt
  for (const [x, z] of [[24.5, 12.5], [24.5, 17.5], [44.5, -7.5]]) {
    kit.solid(x, z, 0, (b) => {
      const rand = rngFor('scrub', x, z);
      decorTree(b, 'bushy', 0, 0, 0, rand.range(0.85, 1.05), rand);
      for (let n = 0; n < 4; n++) b.rock(0.1, Math.sin(n * 1.7) * 0.4, 0.04, Math.cos(n * 1.7) * 0.4, STONE, { ry: n });
    }, 1.5);
  }

  // old fire pits and the planks people sat on
  for (const [x, z] of [[52.5, 2.7], [27.5, -23.5]]) {
    kit.place(x, z, 0.4, (b) => {
      b.cyl(0.5, 0.5, 0.03, 7, 0, 0.02, 0, 0x26221c);
      for (let k = 0; k < 7; k++) b.rock(0.12, Math.sin(k * 0.9) * 0.52, 0.06, Math.cos(k * 0.9) * 0.52, STONE, { ry: k });
      b.box(1.1, 0.1, 0.24, 0.1, 0.07, -0.95, WOOD, { ry: 0.2, tex: 'planks' });
    });
  }

  // ---- the wood edge: blocking trees that thicken toward the north and east
  const wood = (x, z) => {
    if (!clear(x, z, 1.9) || pathDistance(x, z) < 2) return;
    grid.blockTile(x, z);
    const tree = rngFor('wood', x, z);
    const kind = tree() < 0.62 ? 'pine' : tree.pick(DECOR_KINDS);
    decorTree(chunks.at(x, z), kind, x, 0, z, tree.range(1.15, 1.7), tree);
    kit.shadow(x, z, 2.5, 2.5);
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
  for (let x = 23.5; x < 58; x += 2) {
    if (x > 34 && x < 42) continue; // gap for the Ashwood rope bridge
    wood(x, -51.5);
  }

  // ---- grass, flowers, ferns and shrubs (walk-through)
  for (let k = 0; k < 1500; k++) {
    const x = 22.3 + rng() * 37.4;
    const z = -51.5 + rng() * 73;
    if (!clear(x, z, 0.8) || pathDistance(x, z) < 1.2) continue;
    const b = chunks.at(x, z);
    const woodland = z < -22 && x > 33;
    if (k % 11 === 0 && !woodland) {
      // dry weeds gone to seed
      for (let n = 0; n < 4; n++) {
        const px = x + rng() * 0.5 - 0.25;
        const pz = z + rng() * 0.5 - 0.25;
        b.cyl(0.012, 0.012, 0.2, 3, px, 0.1, pz, 0x5e5e36);
        b.ico(0.035, 0, px, 0.21, pz, [0x8e8250, 0x7a6a44, 0x98906c][k % 3]);
      }
    } else if (k % 29 === 1) {
      b.ico(0.28, 0, x, 0.14, z, rng.pick([0x445a34, 0x586438, 0x3a4c36]), { bucket: 'leaf', ao: 0.55, jitter: 0.18 });
    } else if (woodland && k % 17 === 2) {
      // toadstools
      b.cyl(0.04, 0.05, 0.14, 5, x, 0.07, z, 0xb0a68e);
      b.cone(0.13, 0.11, 7, x, 0.18, z, 0x8a5a3c);
    } else {
      b.cone(0.07, 0.2 + rng() * 0.14, 3, x, 0.09, z, (woodland ? [0x3e5030, 0x56582e, 0x32442e] : [0x60703a, 0x475832, 0x7c7442])[k % 3],
        { bucket: 'leaf', ry: rng() * 3 });
    }
  }
  // fallen logs and stumps in the wood
  for (const [x, z, ry] of [[43.5, -35.5, 0.5], [54.5, -31.5, 1.9], [37.5, -48.5, -0.4]]) {
    grid.blockTile(x, z);
    kit.place(x, z, ry, (b) => {
      b.cyl(0.3, 0.34, 1.7, 8, 0, 0.3, 0, TIMBER, { rz: HALF_PI, ao: 0.7 });
      for (const s of [-1, 1]) b.cyl(0.25, 0.25, 0.04, 8, s * 0.86, 0.3, 0, 0x9c8260, { rz: HALF_PI });
      b.ico(0.2, 0, 0.3, 0.55, 0.05, 0x4c6034, { bucket: 'leaf', scale: [1.8, 0.5, 1] });
    });
    kit.shadow(x, z, 2.4, 1.4);
  }
}
