// Quarry Yard: pit walls, a half-built concrete frame, cranes and site clutter.
import { rngFor } from './batch.js';
import { ROCK_SPOTS, STRUCTURES } from './districts.js';
import { onRoad } from './layout.js';

const DARK = 0x292a27;
const STEEL = 0x6c716e;
const CONCRETE = 0x8e8b81;
const AMBER = 0xac8228;
const ORANGE = 0xa45a2c;
const BONE = 0xb4ae9c;
const TIMBER = 0x82694a;
const ROCKFACE = [0x7e6650, 0x6e594a, 0x8c7459, 0x62524a];
const HALF_PI = Math.PI / 2;

export function buildQuarry({ grid, chunks, kit }) {
  // ---- terraced pit walls: x0, z0, x1, z1, height
  function bench(x0, z0, x1, z1, high, seed) {
    grid.blockRect(x0, z0, x1, z1);
    const rng = rngFor('face', seed, x0, z0);
    const alongZ = z1 - z0 > x1 - x0;
    const length = alongZ ? z1 - z0 : x1 - x0;
    for (let s = 0; s < length - 0.1; s += 2) {
      const span = Math.min(2, length - s);
      const w = alongZ ? x1 - x0 : span;
      const d = alongZ ? span : z1 - z0;
      const x = alongZ ? (x0 + x1) / 2 : x0 + s + span / 2;
      const z = alongZ ? z0 + s + span / 2 : (z0 + z1) / 2;
      const h = high * rng.range(0.82, 1.14);
      const b = chunks.at(x, z);
      b.box(w * 0.98, h, d + 0.1, x, h / 2 - 0.05, z, rng.pick(ROCKFACE), { ao: 0.5, jitter: 0.22, tex: 'stone' });
      b.box(w * 0.9, 0.14, d * 0.92, x, h, z, 0x94805f, { jitter: 0.14, tex: 'dirt' });
      b.rock(rng.range(0.3, 0.6), x + (alongZ ? w / 2 : rng.range(-0.8, 0.8)), 0.2, z + (alongZ ? rng.range(-0.8, 0.8) : -d / 2),
        rng.pick(ROCKFACE), { ry: rng() * 6, rx: rng(), jitter: 0.2 });
    }
  }
  // west face in two lifts
  bench(-60, -8, -58, 52, 4.4, 1);
  bench(-58, -8, -57, 52, 2.1, 2);
  bench(-60, -22, -58, -8, 3.2, 3);
  // a low southern lip, so it never hides the player
  bench(-57, 50, -22, 52, 1.35, 4);
  // ribs that split the pit into seams
  bench(-57, 25, -52, 26, 1.5, 5);
  bench(-39, 37, -38, 47, 1.3, 6);

  // ---- the half-built frame, scaffolding on its south face
  const blockFootprint = ({ x0, z0, x1, z1 }) => grid.blockRect(x0, z0, x1, z1);
  blockFootprint(STRUCTURES.frame);
  kit.shadow(-47, -15.5, 15, 12);
  const site = chunks.at(-47, -15);
  for (let floor = 0; floor < 3; floor++) {
    const y = floor * 2.5;
    const wide = floor === 2 ? 8 : 11.4;
    const mx = floor === 2 ? -48.7 : -47;
    site.box(wide, 0.28, 8, mx, y + 2.5, -15.7, CONCRETE, { ao: 0.85, jitter: 0.1, tex: 'concrete' });
    for (let x = -52.4; x <= -41.4; x += 3.65) {
      for (const z of [-19.4, -15.7, -12]) {
        if (floor === 2 && x > -45) continue;
        site.box(0.36, 2.5, 0.36, x, y + 1.25, z, 0x848178, { ao: 0.65, tex: 'concrete' });
      }
    }
  }
  for (const [x, z] of [[-44.9, -19.4], [-44.9, -15.7], [-41.45, -12], [-41.45, -19.4]]) {
    for (const d of [-0.09, 0.09]) site.box(0.03, 0.9, 0.03, x + d, x < -43 ? 5.9 : 8, z + d, 0x7e4a30);
  }
  site.box(5, 2.2, 0.2, -50, 1.25, -19.3, 0x825040, { jitter: 0.18, tex: 'brick' });
  site.box(0.2, 1.4, 3.4, -52.5, 0.8, -14, 0x825040, { jitter: 0.18, tex: 'brick' });
  for (let x = -52.8; x <= -41; x += 1.95) {
    for (const z of [-11.7, -11.1]) site.cyl(0.04, 0.04, 5.6, 5, x, 2.8, z, STEEL, { bucket: 'metal' });
  }
  for (const y of [1.7, 3.4, 5.1]) {
    site.box(11.9, 0.09, 0.66, -46.95, y, -11.4, TIMBER, { jitter: 0.12, tex: 'planks' });
    site.box(11.9, 0.05, 0.05, -46.95, y + 0.55, -11.08, AMBER);
  }
  for (const x of [-51.8, -48, -44]) site.box(0.05, 2.5, 0.05, x, 2.6, -11.1, STEEL, { bucket: 'metal', rz: 0.86 });
  site.box(1.6, 1.1, 0.05, -49, 4.1, -11.05, 0x45604e, { jitter: 0.2 });
  for (const x of [-50.5, -43.5]) {
    site.box(0.5, 0.3, 0.2, x, 2.35, -11.6, DARK);
    site.box(0.4, 0.2, 0.05, x, 2.35, -11.47, 0xfff0c8, { bucket: 'glow', boost: 2.4 });
  }
  kit.pool(-47, -9.6, 8, 0x6e5028);

  // ---- tower crane
  grid.blockRect(-37, -17, -34, -14);
  kit.shadow(-35.5, -15.5, 4.6, 4.6);
  kit.place(-35.5, -15.5, 0, (b) => {
    b.box(2.8, 0.5, 2.8, 0, 0.25, 0, CONCRETE, { tex: 'concrete' });
    for (const x of [-0.45, 0.45]) for (const z of [-0.45, 0.45]) b.box(0.14, 11.5, 0.14, x, 6, z, AMBER);
    for (let y = 1; y < 11.4; y += 1.15) {
      for (const [x, z, ry] of [[0, 0.45, 0], [0, -0.45, 0], [0.45, 0, HALF_PI], [-0.45, 0, HALF_PI]]) {
        b.box(1.38, 0.07, 0.07, x, y + 0.55, z, AMBER, { ry, rz: (Math.round(y) % 2 ? 1 : -1) * 0.86 });
      }
    }
    b.box(1.5, 0.9, 1.5, 0, 12.2, 0, BONE);
    b.box(1.2, 0.46, 0.05, 0, 12.3, 0.78, 0x9fe4ff, { bucket: 'glow', boost: 1.2 });
    b.box(17, 0.28, 0.42, -5.5, 12.85, 0, AMBER, { ry: 0.12 });
    b.box(1.8, 1, 1.1, 3.5, 12.3, -0.4, DARK);
    b.box(0.2, 2.2, 0.2, 0, 13.9, 0, AMBER);
    for (const [x, len, rz] of [[-3.6, 7.3, -1.36], [1.7, 3.9, 1.05]]) b.box(0.04, len, 0.04, x, 13.9, 0, DARK, { rz });
    b.box(0.03, 6.4, 0.03, -10.5, 9.6, 1.25, DARK);
    b.box(1.5, 0.5, 0.9, -10.5, 6.2, 1.25, CONCRETE);
    b.ico(0.17, 0, 0, 15.1, 0, 0xff3b45, { bucket: 'blink', boost: 4 });
  });

  // ---- site office
  blockFootprint(STRUCTURES.office);
  kit.shadow(-30, -19, 7.6, 5.2);
  kit.place(-30, -19, 0, (b) => {
    b.box(5.4, 2.3, 3.2, 0, 1.3, 0, 0x546a68, { ao: 0.65, jitter: 0.1, tex: 'corrugated' });
    b.box(5.6, 0.2, 3.4, 0, 2.52, 0, 0x7c4c34, { jitter: 0.2, tex: 'corrugated' });
    for (const x of [-2.4, 2.4]) b.box(0.4, 0.2, 3, x, 0.1, 0, DARK);
    b.box(0.95, 1.75, 0.08, -1.6, 1.03, 1.63, DARK);
    for (const x of [0.1, 1.65]) b.box(1.1, 0.75, 0.05, x, 1.55, 1.63, 0xa89466, { bucket: 'glow', boost: 0.7, ao: 0.5 });
    b.box(1.4, 0.18, 0.6, -1.6, 0.09, 1.95, TIMBER, { tex: 'planks' });
  });

  // ---- machines
  function mixer(x, z, ry) {
    grid.blockRect(x - 1, z - 1, x + 1, z + 1);
    kit.shadow(x, z, 2.6, 2.4);
    kit.place(x, z, ry, (b) => {
      for (const dx of [-0.6, 0.6]) b.cyl(0.34, 0.34, 0.2, 10, dx, 0.34, -0.2, DARK, { rz: HALF_PI });
      b.box(1.3, 0.14, 1.5, 0, 0.55, 0, STEEL, { bucket: 'metal' });
      for (const dx of [-0.52, 0.52]) b.box(0.1, 1, 0.14, dx, 1.05, 0, STEEL, { bucket: 'metal' });
      b.cyl(0.34, 0.6, 0.6, 12, 0, 1.2, -0.18, ORANGE, { rx: -0.9 });
      b.cyl(0.6, 0.6, 0.34, 12, 0, 1.46, 0.16, ORANGE, { rx: -0.9 });
      b.cyl(0.4, 0.6, 0.42, 12, 0, 1.68, 0.46, 0xd9763a, { rx: -0.9 });
      b.cyl(0.34, 0.34, 0.05, 12, 0, 1.82, 0.65, 0x8a8580, { rx: -0.9 });
      b.box(0.5, 0.4, 0.4, 0, 0.82, -0.62, AMBER);
    });
  }
  mixer(-38, -8, 0.8);
  mixer(-27, 31, -2.2);

  function excavator(x, z, ry) {
    grid.blockRect(x - 2, z - 2, x + 2, z + 2);
    kit.shadow(x, z, 4.6, 4.4);
    kit.place(x, z, ry, (b) => {
      for (const dx of [-0.85, 0.85]) {
        b.round(0.55, 0.62, 3, 0.26, dx, 0.34, 0, DARK);
        for (const dz of [-0.9, 0, 0.9]) b.cyl(0.16, 0.16, 0.6, 8, dx, 0.34, dz, STEEL, { rz: HALF_PI, bucket: 'metal' });
      }
      b.round(2.1, 0.8, 2.2, 0.18, 0, 1.12, -0.2, AMBER, { ao: 0.75 });
      b.box(0.95, 1.05, 1.1, -0.5, 2.03, 0.2, AMBER);
      b.box(0.8, 0.72, 0.05, -0.5, 2.1, 0.77, 0xa9dbe0, { bucket: 'glow', boost: 0.75 });
      b.box(1.1, 0.1, 1.25, -0.5, 2.6, 0.2, DARK);
      b.box(0.34, 2.4, 0.4, 0.5, 2.25, 1.3, AMBER, { rx: 0.75 });
      b.box(0.28, 2, 0.32, 0.5, 2.15, 2.5, AMBER, { rx: -0.62 });
      b.prism([[-0.45, 0.5], [0.3, 0.5], [0.45, -0.15], [-0.1, -0.2]], 0.95, 0.5, 1.15, 3.2, 0x8a8580, { bucket: 'metal' });
      b.cyl(0.1, 0.1, 0.7, 6, 0.65, 1.85, -1, DARK, { bucket: 'metal' });
      b.ico(0.1, 0, -0.5, 2.74, 0.2, ORANGE, { bucket: 'blink', boost: 3 });
    });
  }
  excavator(-36, 33, 2.4);
  excavator(-55, 8, 1.4);

  // dump truck waiting by the haul road
  grid.blockRect(-28, 40, -24, 46);
  kit.shadow(-26, 43, 4.4, 6.6);
  kit.place(-26, 43, 0.12, (b) => {
    for (const dx of [-1.05, 1.05]) for (const dz of [-1.7, -0.6, 1.8]) {
      b.cyl(0.55, 0.55, 0.42, 12, dx, 0.55, dz, DARK, { rz: HALF_PI });
      b.cyl(0.22, 0.22, 0.44, 8, dx, 0.55, dz, BONE, { rz: HALF_PI });
    }
    b.box(1.8, 0.35, 4.8, 0, 0.75, 0, 0x4a4d61);
    b.round(2.1, 1.35, 1.35, 0.2, 0, 1.6, 1.75, ORANGE, { ao: 0.75 });
    b.box(1.8, 0.55, 0.05, 0, 1.9, 2.44, 0xa9dbe0, { bucket: 'glow', boost: 0.8 });
    b.prism([[-1.6, 0], [1.2, 0], [1.45, 1.25], [-1.85, 1.25]], 2.2, 0, 1, -0.8, 0xd9763a, { ao: 0.7 });
    b.rock(1, 0, 2.15, -0.9, 0x8d8398, { scale: [0.95, 0.55, 1.35], jitter: 0.2 });
  });

  // ---- stockpiles: gravel heaps, pipes, pallets of block
  function heap(x, z, r, hex) {
    grid.blockWhere((px, pz) => Math.hypot(px - x, pz - z) < r * 0.85);
    kit.shadow(x, z, r * 2.8, r * 2.8);
    const b = chunks.at(x, z);
    b.cone(r, r * 0.95, 9, x, r * 0.47, z, hex, { ao: 0.6, jitter: 0.24, tex: 'gravel' });
    const rng = rngFor('heap', x, z);
    for (let k = 0; k < 9; k++) {
      const a = rng() * 6.3;
      b.rock(rng.range(0.09, 0.2), x + Math.cos(a) * r, 0.08, z + Math.sin(a) * r, hex, { ry: a, jitter: 0.2 });
    }
  }
  heap(-31, 38.5, 1.9, 0x7e7a70);
  heap(-34, 42, 1.4, 0x9a825e);
  heap(-29.5, -10.5, 1.3, 0x6e6a66);
  heap(-55, 16, 1.2, 0x88694c);

  function pipes(x, z) {
    grid.blockRect(x - 1.5, z - 1, x + 1.5, z + 1);
    kit.shadow(x, z, 3.8, 2.6);
    const b = chunks.at(x, z);
    for (const [dz, y] of [[-0.55, 0.28], [0, 0.28], [0.55, 0.28], [-0.28, 0.75], [0.28, 0.75]]) {
      b.cyl(0.27, 0.27, 2.8, 8, x, y, z + dz, 0x86635a, { rz: HALF_PI, jitter: 0.2, tex: 'concrete' });
      for (const dx of [-1.41, 1.41]) b.cyl(0.18, 0.18, 0.02, 8, x + dx, y, z + dz, 0x2e2c28, { rz: HALF_PI });
    }
  }
  pipes(-44.5, 6.5);
  pipes(-33, 46);

  for (const [x, z] of [[-55.5, -12.5], [-55.5, -15.5], [-39.5, -19.5], [-26.5, -12.5]]) {
    grid.blockTile(x, z);
    kit.shadow(x, z, 1.5, 1.5);
    const b = chunks.at(x, z);
    b.box(0.95, 0.14, 0.95, x, 0.07, z, TIMBER);
    for (let y = 0; y < 3; y++) b.box(0.84, 0.26, 0.84, x, 0.29 + y * 0.28, z, y % 2 ? 0x825040 : 0x905e48, { jitter: 0.18, tex: 'brick' });
  }
  kit.barrels(-25.5, -19.5);
  kit.crate(-33.5, -9.5);
  kit.crate(-24.5, 29.5);

  // ---- barriers and cones (single tiles)
  function barrier(x, z, ry) {
    kit.solid(x, z, ry, (b) => {
      b.box(0.92, 0.36, 0.14, 0, 0.62, 0, BONE);
      for (const dx of [-0.28, 0.08, 0.4]) b.box(0.15, 0.37, 0.15, dx, 0.62, 0, ORANGE, { rz: -0.5, scale: [1, 0.9, 1] });
      for (const dx of [-0.38, 0.38]) b.box(0.08, 0.6, 0.4, dx, 0.3, 0, DARK);
      b.ico(0.08, 0, -0.38, 0.88, 0, 0xffbe3d, { bucket: 'blink', boost: 3 });
    }, 1.2);
  }
  for (let x = -55.5; x < -29; x += 4) barrier(x, -7.5, 0);
  for (const [x, z, ry] of [[-23.5, 9.5, HALF_PI], [-23.5, 10.5, HALF_PI], [-23.5, 36.5, HALF_PI], [-23.5, 38.5, HALF_PI], [-23.5, 40.5, HALF_PI], [-23.5, 42.5, HALF_PI], [-23.5, -11.5, HALF_PI]]) {
    barrier(x, z, ry);
  }
  function cone(x, z) {
    kit.solid(x, z, 0, (b) => {
      b.cone(0.17, 0.55, 8, 0, 0.31, 0, ORANGE);
      b.cyl(0.095, 0.12, 0.1, 8, 0, 0.33, 0, BONE);
      b.box(0.4, 0.06, 0.4, 0, 0.03, 0, DARK);
    }, 0.6);
  }
  for (const [x, z] of [[-25.5, 1.5], [-25.5, 7.5], [-31.5, 1.5], [-39.5, 1.5], [-47.5, 1.5], [-51.5, 1.5], [-37.5, 29.5], [-34.5, 30.5]]) cone(x, z);

  // ---- gate, crossings and floodlights
  kit.gateway('quarry', -23.5, 4.5, HALF_PI, 4);
  kit.crossing('x', -25.6, -6, 0);
  kit.crossing('x', -37, -6, 0);
  for (const [x, z, ry] of [[-27.5, 14.5, -HALF_PI], [-39.5, 7.5, 0], [-39.5, 23.5, 0], [-56.5, 24.5, HALF_PI], [-56.5, 48.5, HALF_PI], [-41.5, 48.5, Math.PI], [-26.5, 24.5, -HALF_PI], [-38.5, -9.5, 0], [-55.5, -9.5, 0.8], [-24.5, -16.5, -HALF_PI]]) {
    kit.lamp(x, z, ry, 'twin');
  }

  // ---- rubble underfoot and dry scrub (walk-through)
  const rng = rngFor('rubble');
  for (let k = 0; k < 520; k++) {
    const x = -57 + rng() * 34.6;
    const z = -21.5 + rng() * 71;
    if (onRoad(x, z) || (z > -7.2 && z < 1.2) || ROCK_SPOTS.some((s) => Math.hypot(s.x - x, s.z - z) < 0.9)) continue;
    const b = chunks.at(x, z);
    if (k % 13 === 0) b.cone(0.09, 0.28, 3, x, 0.12, z, 0x857a46, { bucket: 'leaf', ry: rng() * 3 });
    else b.rock(0.04 + rng() * 0.1, x, 0.03, z, ROCKFACE[k % 4], { ry: rng() * 6, jitter: 0.2 });
  }

  // loose boulders along the north fence line
  for (let x = -57.5; x < -22; x += 2.2) {
    const r = rng.range(0.55, 1);
    grid.blockTile(x, -21.5);
    chunks.at(x, -21).rock(r, x, r * 0.4, -21.6, ROCKFACE[Math.floor(rng() * 4)], { ry: rng() * 6, scale: [1.15, 0.8, 0.8], jitter: 0.2, ao: 0.6 });
  }
}
