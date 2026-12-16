// Outer biomes: cliffs along the cuts, scattered cover, near trees and far cards.
// Gather nodes stay in districts.js; this is the scenery around them.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { createChunks } from './chunks.js';
import { decorTree } from './flora.js';
import {
  CANAL, COAST, FISHING_LOCATIONS, RAVINE, RIVER, ROCK_SPOTS, TREE_SPOTS, WORLD,
  districtAt, isWater,
} from './districts.js';
import { onRoad } from './layout.js';

const BIOMES = new Set(['greyreach', 'ashwood', 'saltreach', 'cinderyard', 'reedwash']);
const KEEP = [
  { x: -36.5, z: -86.5 }, { x: 78.5, z: -92.5 }, { x: 108.5, z: 8.5 },
  { x: -70.5, z: 86.5 }, { x: -146.5, z: 14.5 },
  ...FISHING_LOCATIONS.map((s) => s.stand),
  ...TREE_SPOTS, ...ROCK_SPOTS,
];

const CANOPY = {
  pine: 0x2c4030, round: 0x3a4c32, columnar: 0x314432, bushy: 0x4a5430,
  birch: 0x6a6238, umbrella: 0x3a4a34, palm: 0x4a5834,
};

function blockBox(grid, x0, z0, x1, z1) {
  for (let z = Math.floor(z0) + 0.5; z < z1; z += 1) {
    for (let x = Math.floor(x0) + 0.5; x < x1; x += 1) {
      if (x > x0 && x < x1 && z > z0 && z < z1) grid.blockTile(x, z);
    }
  }
}

function overlaps(a0, a1, gaps) {
  return gaps.some((g) => a0 < g[1] && a1 > g[0]);
}

function wallX(chunks, grid, z0, z1, x0, x1, y0, y1, gaps, color) {
  let n = 0;
  for (let x = x0; x < x1; x += 6) {
    const x2 = Math.min(x1, x + 6);
    n += 1;
    if (overlaps(x, x2, gaps)) continue;
    const drop = (n % 5) * 0.14;
    const top = y1 - drop;
    const h = Math.max(0.35, top - y0);
    const cx = (x + x2) / 2;
    const cz = (z0 + z1) / 2;
    const b = chunks.at(cx, cz);
    b.box(x2 - x - 0.15, h, z1 - z0, cx, y0 + h / 2, cz, n % 2 ? color : 0x3a3834, { tex: 'stone', jitter: 0.2, ao: 0.5 });
    b.rock(0.55 + (n % 3) * 0.15, cx + (n % 2 ? 0.8 : -0.6), y0 + 0.25, cz, 0x514e48, { scale: [1.3, 0.45, 0.9], ry: n });
    blockBox(grid, x, z0, x2, z1);
  }
}

function wallZ(chunks, grid, x0, x1, z0, z1, y0, y1, gaps, color) {
  for (let z = z0; z < z1; z += 6) {
    const z2 = Math.min(z1, z + 6);
    if (overlaps(z, z2, gaps)) continue;
    const h = y1 - y0;
    const cx = (x0 + x1) / 2;
    const cz = (z + z2) / 2;
    chunks.at(cx, cz).box(x1 - x0, h, z2 - z, cx, y0 + h / 2, cz, color, { tex: 'stone', jitter: 0.16, ao: 0.55 });
    blockBox(grid, x0, z, x1, z2);
  }
}

function cliffs(chunks, grid) {
  const stone = 0x5c5852;
  const dark = 0x3e3c38;
  const mud = 0x4a4638;
  wallX(chunks, grid, -73.7, -72.15, RAVINE.x0, RAVINE.x1, -1.05, 0.55, [[-10.4, -1.6], [34.6, 41.4]], stone);
  wallX(chunks, grid, -57.85, -56.35, RAVINE.x0, RAVINE.x1, -1.05, 0.42, [[-10.4, -1.6], [34.6, 41.4]], dark);
  wallZ(chunks, grid, -113.9, -112.15, CANAL.z0, CANAL.z1, -0.75, 0.38, [[-7.4, 1.2]], stone);
  wallZ(chunks, grid, -97.85, -96.15, CANAL.z0, CANAL.z1, -0.75, 0.38, [[-7.4, 1.2]], dark);
  wallX(chunks, grid, 65.15, 65.85, RIVER.x0, RIVER.x1, -0.5, 0.02, [[-47.4, -40.6]], mud);
  wallX(chunks, grid, 78.15, 78.85, RIVER.x0, RIVER.x1, -0.5, 0.02, [[-47.4, -40.6]], mud);
}

function yard(chunks, grid, kit) {
  const rust = 0x6e4034;
  const car = [0x5c4038, 0x3e4c48, 0x6a5c3c, 0x4a4e52];
  for (const x of [-156.2, -148.2]) {
    const b = chunks.at(x, 28);
    b.box(0.12, 0.08, 40, x - 0.45, 0.08, 28, 0x2c2a28, { bucket: 'metal' });
    b.box(0.12, 0.08, 40, x + 0.45, 0.08, 28, 0x2c2a28, { bucket: 'metal' });
    for (let z = 8; z < 48; z += 1.15) b.box(1.7, 0.06, 0.22, x, 0.04, z, 0x4a4036, { tex: 'planks' });
  }
  const cars = [[-156.2, 16, 0], [-156.2, 28, 1], [-148.2, 22, 2], [-148.2, 36, 3], [-140, 30, 1]];
  cars.forEach(([x, z, k], n) => {
    blockBox(grid, x - 1.3, z - 2.4, x + 1.3, z + 2.4);
    const b = chunks.at(x, z);
    b.box(2.2, 2.3, 4.4, x, 1.35, z, car[k], { tex: 'corrugated', ao: 0.65, jitter: 0.08 });
    b.box(2.05, 0.7, 1.2, x, 2.15, z + 1.2, 0x2a3034, { bucket: 'metal' });
    b.box(2.3, 0.12, 4.5, x, 2.5, z, rust);
    if (n % 2) b.box(0.4, 0.4, 0.4, x + 0.6, 2.7, z - 1.4, 0x8a6840);
  });
  blockBox(grid, -166, 18, -160, 26);
  {
    const b = chunks.at(-163, 22);
    b.at(-163, 0, 22, 0.2, () => {
      b.cyl(1.5, 1.5, 3.2, 10, 0, 1.6, 0, 0x5a4038, { bucket: 'metal', tex: 'corrugated' });
      b.cyl(1.15, 1.15, 0.2, 10, 0, 3.3, 0, 0x2e2c2a, { bucket: 'metal' });
      b.cyl(0.18, 0.18, 1.4, 6, 1.3, 0.7, 0, 0x3a3c3e, { bucket: 'metal', rz: Math.PI / 2 });
    });
  }
  blockBox(grid, -154, -36, -146, -28);
  chunks.at(-150, -32).box(7.5, 3.1, 6.5, -150, 1.55, -32, 0x6a5648, { tex: 'corrugated', ao: 0.6 });
  chunks.at(-150, -32).box(7.8, 0.35, 6.8, -150, 3.2, -32, rust, { tex: 'corrugated' });
  kit.lamp(-138.5, 8.5, 0, 'curve');
  kit.crate(-142.5, -14.5);
  kit.barrels(-134.5, 14.5);
}

function card(b, x, z, h, canopy) {
  b.box(0.2, h * 0.4, 0.2, x, h * 0.18, z, 0x4e3c30, { tex: 'planks' });
  b.box(h * 0.58, h * 0.46, 0.07, x, h * 0.55, z, canopy, { bucket: 'leaf' });
  b.box(0.07, h * 0.46, h * 0.58, x, h * 0.55, z, canopy, { bucket: 'leaf' });
}

function white(geo) {
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3));
  return geo;
}

function instanced(geometry, material, spots, culler, cullScale) {
  if (!spots.length) return null;
  const mesh = new THREE.InstancedMesh(geometry, material, spots.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < spots.length; i++) {
    const s = spots[i];
    dummy.position.set(s.x, s.y || 0, s.z);
    dummy.rotation.set(s.rx || 0, s.ry || 0, 0);
    dummy.scale.set(s.sx || s.s || 1, s.sy || s.s || 1, s.sz || s.s || 1);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.setHex(s.color);
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.instanceColor.needsUpdate = true;
  mesh.computeBoundingBox();
  mesh.computeBoundingSphere();
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  culler.add(mesh, cullScale);
  return mesh;
}

function chunked(spots, size, build) {
  const groups = new Map();
  for (const s of spots) {
    const key = `${Math.floor(s.x / size)},${Math.floor(s.z / size)}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(s);
  }
  const root = new THREE.Group();
  for (const list of groups.values()) {
    const mesh = build(list);
    if (mesh) root.add(mesh);
  }
  return root;
}

export function buildBiomes({ grid, chunks, kit, materials, culler }) {
  cliffs(chunks, grid);
  yard(chunks, grid, kit);

  const reserved = (x, z) => KEEP.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < 7.8);
  const open = (x, z) => grid.walkableAt(x, z)
    && !onRoad(x, z)
    && !isWater(x, z)
    && BIOMES.has(districtAt(x, z)?.id)
    && x > WORLD.x0 + 2 && x < WORLD.x1 - 2 && z > WORLD.z0 + 2 && z < WORLD.z1 - 2
    && !reserved(x, z);

  const detail = createChunks(28);
  const far = createChunks(42);
  const grass = [];
  const pebbles = [];
  const reeds = [];

  function plant(kind, x, z, s, rng) {
    decorTree(detail.at(x, z), kind, x, 0, z, s, rng);
    card(far.at(x, z), x, z, 2.1 * s, CANOPY[kind] ?? 0x3a4c32);
  }

  function field(id, x0, z0, x1, z1, step, chance, fn) {
    const rng = rngFor('biome', id);
    for (let x = x0; x < x1; x += step) {
      for (let z = z0; z < z1; z += step) {
        if (rng() > chance) continue;
        const px = x + rng.range(-step * 0.32, step * 0.32);
        const pz = z + rng.range(-step * 0.32, step * 0.32);
        fn(px, pz, rng);
      }
    }
  }

  field('ash-tree', 22, -112, 142, -76, 8, 0.62, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'ashwood') return;
    const kind = rng.pick(['round', 'pine', 'columnar', 'bushy', 'umbrella']);
    plant(kind, x, z, rng.range(0.85, 1.35), rng);
  });
  field('ash-grass', 22, -112, 142, -76, 3.2, 0.4, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'ashwood') return;
    grass.push({ x, z, s: rng.range(0.7, 1.35), ry: rng() * 6, color: rng.pick([0x3a4a30, 0x4a5834, 0x2e3c28, 0x556038]) });
  });

  field('high-rock', -166, -112, 10, -76, 6.5, 0.58, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'greyreach') return;
    const big = rng() > 0.4;
    const r = big ? rng.range(0.85, 1.45) : rng.range(0.28, 0.5);
    const b = chunks.at(x, z);
    const hex = rng.pick([0x6a655c, 0x514e48, 0x7a756c, 0x5a4038]);
    b.rock(r, x, r * 0.45, z, hex, { scale: [1, rng.range(0.5, 0.9), 1], ry: rng() * 6, ao: 0.6, jitter: 0.14 });
    if (big) {
      b.rock(r * 0.62, x + 0.15, r * 1.05, z - 0.1, hex, { scale: [0.9, 0.7, 0.9], ry: rng() * 4, ao: 0.65 });
      grid.blockTile(x, z);
    }
  });
  field('high-grass', -166, -112, 10, -76, 4.5, 0.22, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'greyreach') return;
    grass.push({ x, z, s: rng.range(0.45, 0.8), ry: rng() * 6, color: rng.pick([0x5a5a40, 0x4a4838, 0x6a6848]) });
  });

  field('coast-palm', 98, -40, 130, 28, 9, 0.42, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'saltreach' || Math.abs(z + 3) < 4) return;
    if (rng() < 0.35) {
      chunks.at(x, z).box(rng.range(1.1, 1.8), 0.22, 0.35, x, 0.12, z, 0x6a5844, { tex: 'planks', ry: rng() * 3, ao: 0.7 });
      return;
    }
    plant(rng() > 0.4 ? 'palm' : 'bushy', x, z, rng.range(0.8, 1.2), rng);
  });
  field('coast-grass', 96, -44, 132, 30, 3.4, 0.28, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'saltreach') return;
    grass.push({ x, z, s: rng.range(0.55, 1.05), ry: rng() * 6, color: rng.pick([0x6a6840, 0x5a5c38, 0x7a7048]) });
    if (rng() > 0.82) pebbles.push({ x: x + 0.4, z, s: 0.22, sy: 0.12, ry: rng() * 6, color: 0x8a7e6c });
  });

  field('marsh-tree', -166, 80, -28, 90, 9, 0.5, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'reedwash') return;
    plant(rng.pick(['umbrella', 'round', 'birch']), x, z, rng.range(0.8, 1.2), rng);
  });
  field('marsh-reed', -166, 58, -28, 64, 2.4, 0.45, (x, z, rng) => {
    if (!grid.walkableAt(x, z) || onRoad(x, z) || districtAt(x, z)?.id !== 'reedwash') return;
    reeds.push({ x, z, s: rng.range(0.8, 1.4), ry: rng() * 6, color: rng.pick([0x5a6840, 0x4a5838, 0x6a7048]) });
  });
  field('marsh-reed-s', -166, 80, -28, 90, 2.6, 0.4, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'reedwash') return;
    reeds.push({ x, z, s: rng.range(0.7, 1.3), ry: rng() * 6, color: rng.pick([0x5a6840, 0x4a5838, 0x6e6844]) });
  });

  field('yard-scrap', -166, -46, -118, 48, 8, 0.18, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'cinderyard') return;
    if (rng() > 0.5) kit.crate(x, z);
    else chunks.at(x, z).rock(rng.range(0.3, 0.55), x, 0.2, z, 0x4a4038, { scale: [1.2, 0.4, 1], ry: rng() * 6 });
  });

  const grassGeo = white(new THREE.ConeGeometry(0.08, 0.48, 4));
  grassGeo.translate(0, 0.24, 0);
  const reedGeo = white(new THREE.ConeGeometry(0.05, 0.9, 4));
  reedGeo.translate(0, 0.45, 0);
  const pebbleGeo = white(new THREE.IcosahedronGeometry(0.28, 0));
  const grassMat = materials.tune(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true,
  }), { wind: true });
  const rockMat = materials.tune(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0.04, flatShading: true,
  }), {});

  const cover = new THREE.Group();
  cover.add(chunked(grass, 36, (list) => instanced(grassGeo, grassMat, list, culler, 0.62)));
  cover.add(chunked(reeds, 36, (list) => instanced(reedGeo, grassMat, list, culler, 0.7)));
  cover.add(chunked(pebbles, 40, (list) => instanced(pebbleGeo, rockMat, list, culler, 0.75)));

  // a few lamps so the biomes are not just empty ground after dark
  if (open(-14.5, -84.5)) kit.lamp(-14.5, -84.5, 0.4);
  if (open(46.5, -84.5)) kit.lamp(46.5, -84.5, -0.6);
  if (open(102.5, 6.5)) kit.lamp(102.5, 6.5, Math.PI);
  if (open(-62.5, 82.5)) kit.lamp(-62.5, 82.5, 0);

  return {
    detail: detail.build(materials.shared, culler, { scale: 0.58 }),
    impostors: far.build(materials.shared, culler, { scale: 1.2, minScale: 0.42 }),
    cover,
  };
}
