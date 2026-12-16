// Clustered cover for the outer biomes. Trees and rocks sit on the height field;
// grass, reeds and pebbles are instanced and culled with the player.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { createChunks } from './chunks.js';
import { decorTree } from './flora.js';
import {
  FISHING_LOCATIONS, ROCK_SPOTS, TREE_SPOTS, WORLD, districtAt, isWater, onBridge,
} from './districts.js';
import { heightAt, onRoad } from './layout.js';
import { courseRibbons, WATER_Y } from './terrain.js';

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

function card(b, x, y, z, h, canopy) {
  b.box(0.2, h * 0.4, 0.2, x, y + h * 0.18, z, 0x4e3c30, { tex: 'planks' });
  b.box(h * 0.55, h * 0.42, 0.07, x, y + h * 0.55, z, canopy, { bucket: 'leaf' });
  b.box(0.07, h * 0.42, h * 0.55, x, y + h * 0.55, z, canopy, { bucket: 'leaf' });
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

function yard(chunks, grid, kit) {
  const rust = 0x6e4034;
  const car = [0x5c4038, 0x3e4c48, 0x6a5c3c, 0x4a4e52];
  const gy = (x, z) => heightAt(x, z);
  for (const x of [-156.2, -148.2, -138.5]) {
    const b = chunks.at(x, 28);
    const y = gy(x, 28);
    b.box(0.1, 0.08, 36, x - 0.42, y + 0.06, 26, 0x2a2826, { bucket: 'metal' });
    b.box(0.1, 0.08, 36, x + 0.42, y + 0.06, 26, 0x2a2826, { bucket: 'metal' });
    for (let z = 10; z < 44; z += 1.05) b.box(1.55, 0.05, 0.18, x, y + 0.03, z, 0x4a4036, { tex: 'planks' });
  }
  const cars = [[-156.2, 16, 0], [-156.2, 30, 1], [-148.2, 18, 2], [-148.2, 34, 3], [-138.5, 24, 1], [-138.5, 38, 0]];
  cars.forEach(([x, z, k], n) => {
    blockBox(grid, x - 1.2, z - 2.2, x + 1.2, z + 2.2);
    const y = gy(x, z);
    const b = chunks.at(x, z);
    b.box(2.15, 2.25, 4.2, x, y + 1.2, z, car[k], { tex: 'corrugated', ao: 0.65, jitter: 0.08 });
    b.box(2.0, 0.65, 1.1, x, y + 2.05, z + 1.1, 0x2a3034, { bucket: 'metal' });
    b.box(2.25, 0.1, 4.3, x, y + 2.4, z, rust);
    if (n % 2) b.box(0.45, 0.4, 0.45, x + 0.5, y + 2.6, z - 1.2, 0x8a6840);
  });
  // gantry crane over the eastern spur
  {
    const x = -132;
    const z = 42;
    const y = gy(x, z);
    blockBox(grid, x - 0.6, z - 0.6, x + 0.6, z + 0.6);
    blockBox(grid, x + 6.4, z - 0.6, x + 7.6, z + 0.6);
    const b = chunks.at(x, z);
    b.box(0.45, 5.2, 0.45, x, y + 2.6, z, 0x8a4a32, { bucket: 'metal' });
    b.box(0.45, 5.2, 0.45, x + 7, y + 2.6, z, 0x8a4a32, { bucket: 'metal' });
    b.box(8.2, 0.28, 0.35, x + 3.5, y + 5.2, z, 0x4a4038, { bucket: 'metal' });
    b.box(0.08, 1.6, 0.08, x + 5.2, y + 4.2, z, 0x2a2826, { bucket: 'metal' });
    b.box(0.7, 0.45, 0.7, x + 5.2, y + 3.3, z, 0x6a5a32);
  }
  blockBox(grid, -172, 9, -167, 16);
  {
    const b = chunks.at(-169, 12);
    const y = gy(-169, 12);
    b.cyl(1.9, 1.9, 3.6, 10, -169, y + 1.8, 12, 0x5a4038, { bucket: 'metal', tex: 'corrugated' });
    b.cyl(1.35, 1.35, 0.22, 10, -169, y + 3.7, 12, 0x2e2c2a, { bucket: 'metal' });
    b.cyl(0.22, 0.22, 2.4, 6, -167.2, y + 2.4, 12, 0x4a4440, { rx: Math.PI / 2, tex: 'corrugated' });
  }
  const works = (x, z, w, d, h, wall) => {
    const y = gy(x, z);
    const b = chunks.at(x, z);
    const roof = 0x4a342c;
    const streak = 0x6a4030;
    const dark = 0x2a2824;
    b.box(w, h, d, x, y + h / 2, z, wall, { tex: 'corrugated', ao: 0.6, jitter: 0.08 });
    const ribs = Math.max(3, Math.round(w / 2.2));
    for (let i = 0; i < ribs; i++) {
      const sx = x - w / 2 + ((i + 0.5) * w) / ribs;
      b.box(0.1, h * 0.94, d + 0.08, sx, y + h * 0.48, z, 0x3a342e, { tex: 'corrugated', ao: 0.42 });
    }
    const teeth = Math.max(2, Math.round(d / 3.2));
    for (let i = 0; i < teeth; i++) {
      const zz = z - d / 2 + ((i + 0.4) * d) / teeth;
      b.box(w + 0.35, 0.14, (d / teeth) * 0.92, x, y + h + 0.62, zz, roof, { tex: 'corrugated', rx: 0.4, ao: 0.48 });
    }
    const doorW = Math.min(2.4, w * 0.38);
    b.box(doorW, Math.min(2.5, h * 0.58), 0.08, x - w * 0.14, y + 1.3, z + d / 2 + 0.05, dark, { tex: 'corrugated', ao: 0.72 });
    for (let k = 0; k < 4; k++) {
      b.box(doorW * 0.92, 0.05, 0.05, x - w * 0.14, y + 0.45 + k * 0.42, z + d / 2 + 0.1, 0x5a5048);
    }
    for (const s of [-1, 1]) {
      b.box(0.62, 0.48, 0.06, x + s * w * 0.28, y + h * 0.64, z + d / 2 + 0.05, 0x3a4442, { ao: 0.8 });
      b.box(0.7, 0.07, 0.07, x + s * w * 0.28, y + h * 0.64 + 0.28, z + d / 2 + 0.06, 0x4a4038);
    }
    b.box(0.26, h * 0.72, 0.06, x + w / 2 + 0.04, y + h * 0.38, z + d * 0.12, streak, { ao: 0.5 });
    b.box(0.14, h * 0.38, 0.05, x - w * 0.22, y + h * 0.58, z + d / 2 + 0.04, streak, { ao: 0.55 });
    b.box(w * 0.42, 0.5, 1.35, x + w * 0.08, y + 0.26, z + d / 2 + 0.8, 0x4a463e, { tex: 'concrete', ao: 0.7 });
    b.box(1.15, 0.1, 1.2, x + w * 0.08, y + 0.1, z + d / 2 + 1.65, 0x3e3a34, { rx: 0.16, tex: 'concrete' });
    b.box(0.85, 0.38, 0.65, x + w * 0.2, y + h + 0.95, z - d * 0.12, 0x3a3632, { tex: 'corrugated' });
    b.cyl(0.32, 0.32, 0.85, 6, x - w * 0.18, y + h + 1.05, z + d * 0.08, 0x4a4038, { tex: 'corrugated' });
    blockBox(grid, x - w / 2 + 0.3, z - d / 2 + 0.3, x + w / 2 - 0.3, z + d / 2 - 0.3);
  };
  works(-166, 24, 8, 11, 5.4, 0x5a4a3c);
  works(-166, 40, 7, 8, 4.6, 0x4e463c);
  works(-122, 22, 9, 9, 5.8, 0x6a5344);
  works(-148, -24, 10, 7, 4.6, 0x534840);
  works(-156, -36, 7.2, 6.2, 3.8, 0x5c5046);
  works(-124, -24, 6.4, 5.4, 4.2, 0x4a4642);
  chunks.at(-164, 34).cyl(1.45, 1.6, 8.2, 7, -164, gy(-164, 34) + 8.4, 34, 0x4a4038, { tex: 'stone', ao: 0.38 });
  chunks.at(-164, 34).cyl(1.75, 1.75, 0.42, 7, -164, gy(-164, 34) + 12.6, 34, 0x2c2a28, { tex: 'stone' });
  chunks.at(-120, 30).cyl(1.15, 1.25, 7.2, 7, -120, gy(-120, 30) + 7.4, 30, 0x3e3a36, { tex: 'stone', ao: 0.4 });
  chunks.at(-158, 36).cyl(1.7, 1.7, 3.4, 10, -158, gy(-158, 36) + 1.7, 36, 0x5a4038, { tex: 'corrugated', ao: 0.55 });
  chunks.at(-158, 36).cyl(1.15, 1.15, 0.2, 10, -158, gy(-158, 36) + 3.5, 36, 0x2e2c2a, { tex: 'corrugated' });
  const cans = [0x6a4034, 0x4a5044, 0x5a5340, 0x6a5848, 0x3e4448];
  for (let i = 0; i < 14; i++) {
    const x = -168 + (i % 7) * 3.6;
    const z = i < 7 ? 10 : -15;
    const y = gy(x, z);
    const b = chunks.at(x, z);
    b.box(3.2, 2.05, 2.15, x, y + 1.05, z, cans[i % cans.length], { tex: 'corrugated', ao: 0.58 });
    if (i % 2 === 0) b.box(3.0, 1.9, 2.0, x, y + 3.05, z, cans[(i + 2) % cans.length], { tex: 'corrugated', ao: 0.52 });
    if (i % 3 === 0) grid.blockTile(x, z);
  }
  for (let x = -168; x <= -120; x += 3.4) {
    const y = gy(x, 5);
    chunks.at(x, 5).box(0.18, 1.45, 0.18, x, y + 0.75, 5, 0x5a4634, { tex: 'planks', ao: 0.5 });
    chunks.at(x, 5).box(3.2, 0.1, 0.08, x + 1.6, y + 1.15, 5, 0x6a5644, { tex: 'planks' });
    chunks.at(x, 5).box(3.2, 0.1, 0.08, x + 1.6, y + 0.55, 5, 0x6a5644, { tex: 'planks' });
  }
  chunks.at(-150, 14).box(22, 0.72, 0.72, -150, gy(-150, 14) + 2.5, 14, 0x5a5648, { tex: 'corrugated', ao: 0.48 });
  chunks.at(-150, 14).box(0.72, 0.72, 12, -161, gy(-161, 14) + 2.5, 18, 0x5a5648, { tex: 'corrugated', ao: 0.48 });
  chunks.at(-140, -16).box(0.62, 0.62, 16, -140, gy(-140, -16) + 1.8, -16, 0x4a4440, { tex: 'corrugated', ao: 0.5 });
  kit.lamp(-138.5, 8.5, 0, 'curve');
  const rng = rngFor('yard-clutter');
  const piles = [[-150, 8], [-144, -8], [-158, 6], [-132, 12], [-126, -12], [-152, -18], [-140, 44], [-160, 36]];
  for (const [x, z] of piles) {
    if (onRoad(x, z) || isWater(x, z)) continue;
    const y = gy(x, z);
    const b = chunks.at(x, z);
    for (let n = 0; n < 3; n++) {
      b.box(0.7, 0.55, 0.7, x + (n - 1) * 0.55, y + 0.28 + (n === 1 ? 0.5 : 0), z + rng.range(-0.2, 0.2), 0x6a5344, { tex: 'planks', ry: rng() });
    }
    if (rng() > 0.4) b.cyl(0.28, 0.28, 0.7, 8, x + 0.8, y + 0.35, z + 0.4, 0x4a4038, { bucket: 'metal' });
    grid.blockTile(x, z);
  }
}

export function buildBiomes({ grid, chunks, kit, materials, culler }) {
  yard(chunks, grid, kit);

  const reserved = (x, z) => KEEP.some((s) => (s.x - x) ** 2 + (s.z - z) ** 2 < 6.2);
  const open = (x, z) => grid.walkableAt(x, z)
    && !onRoad(x, z)
    && !isWater(x, z)
    && !onBridge(x, z)
    && BIOMES.has(districtAt(x, z)?.id)
    && x > WORLD.x0 + 2 && x < WORLD.x1 - 2 && z > WORLD.z0 + 2 && z < WORLD.z1 - 2
    && !reserved(x, z);

  const detail = createChunks(28);
  const far = createChunks(42);
  const grass = [];
  const pebbles = [];
  const reeds = [];
  const pads = [];

  function plant(kind, x, z, s, rng) {
    const y = heightAt(x, z);
    decorTree(detail.at(x, z), kind, x, y, z, s, rng);
    card(far.at(x, z), x, y, z, 2.05 * s, CANOPY[kind] ?? 0x3a4c32);
  }

  function cluster(id, centers, radius, count, place) {
    const rng = rngFor('cluster', id);
    for (const [cx, cz] of centers) {
      for (let n = 0; n < count; n++) {
        const a = rng() * Math.PI * 2;
        const r = Math.sqrt(rng()) * radius;
        place(cx + Math.cos(a) * r, cz + Math.sin(a) * r, rng);
      }
    }
  }

  cluster('ash-grove', [
    [32, -98], [50, -86], [68, -104], [86, -90], [104, -102], [124, -88], [44, -110], [112, -112], [78, -78],
  ], 7.5, 8, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'ashwood') return;
    plant(rng.pick(['round', 'pine', 'columnar', 'bushy', 'umbrella', 'pine']), x, z, rng.range(0.85, 1.4), rng);
  });
  cluster('ash-edge', [[40, -78], [70, -76], [100, -78], [128, -76]], 5, 5, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'ashwood') return;
    plant('pine', x, z, rng.range(0.7, 1.15), rng);
  });

  const clearings = [[-46, -98, 8], [-118, -94, 7], [-8, -92, 6], [70, -96, 8], [110, 6, 6]];
  const inClearing = (x, z) => clearings.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < r * r);
  const highlandPath = [[-6, -80], [-18, -86], [-34, -80], [-52, -90], [-70, -82], [-88, -92], [-108, -84], [-128, -96], [-150, -86], [-164, -98]];
  const nearPath = (x, z) => {
    for (let i = 1; i < highlandPath.length; i++) {
      const [ax, az] = highlandPath[i - 1];
      const [bx, bz] = highlandPath[i];
      const dx = bx - ax;
      const dz = bz - az;
      const len2 = dx * dx + dz * dz || 1;
      const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / len2));
      if ((x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2 < 2.4 * 2.4) return true;
    }
    return false;
  };
  cluster('grey-outcrop', [
    [-28, -104], [-62, -108], [-90, -84], [-108, -110], [-142, -88], [-158, -106], [-16, -86], [-74, -96],
  ], 7, 8, (x, z, rng) => {
    if (!open(x, z) || inClearing(x, z) || nearPath(x, z) || districtAt(x, z)?.id !== 'greyreach') return;
    const y = heightAt(x, z);
    const roll = rng();
    const scale = roll < 0.28 ? [1.6, 0.38, 1.2] : roll < 0.55 ? [0.7, 1.55, 0.75] : [rng.range(0.85, 1.5), rng.range(0.55, 1.2), rng.range(0.7, 1.35)];
    const r = rng.range(0.55, 2.4);
    const hex = rng.pick([0x6a655c, 0x4e4a44, 0x7a6e62, 0x5c4638, 0x3e3c38]);
    const b = chunks.at(x, z);
    b.rock(r, x, y + r * scale[1] * 0.32, z, hex, { scale, ry: rng() * 6, rx: rng.range(-0.25, 0.25), ao: 0.48, jitter: 0.2 });
    if (rng() > 0.55) b.rock(r * 0.5, x + rng.range(-0.5, 0.5), y + r * 0.85, z, hex, { scale: [1.1, 0.65, 0.9], ry: rng() * 5, ao: 0.55 });
    if (r > 1.3 && scale[1] > 0.5) grid.blockTile(x, z);
  });
  cluster('grey-pine', [
    [-40, -100], [-58, -88], [-78, -104], [-96, -80], [-118, -98], [-138, -86], [-154, -102], [-24, -92],
  ], 6, 3, (x, z, rng) => {
    if (!open(x, z) || inClearing(x, z) || nearPath(x, z) || districtAt(x, z)?.id !== 'greyreach') return;
    plant(rng() > 0.25 ? 'pine' : 'columnar', x, z, rng.range(0.7, 1.25), rng);
  });
  // Faceted cliff masses on the slope the camera looks up. No boxes.
  for (const [x, z, face] of [[-100, -88, 0.4], [-78, -82, -0.2], [-56, -86, 0.6], [-124, -90, 0.2], [-146, -84, -0.5], [-34, -84, 0.8]]) {
    if (!open(x, z)) continue;
    const y = heightAt(x, z);
    const b = chunks.at(x, z);
    b.rock(2.6, x, y + 1.05, z, 0x5a564e, { scale: [1.35, 0.85, 0.5], ry: face, rx: 0.35, ao: 0.42, jitter: 0.16 });
    b.rock(1.7, x + 1.5, y + 1.7, z + 0.3, 0x4a463e, { scale: [0.75, 1.25, 0.6], ry: face + 0.4, ao: 0.4, jitter: 0.18 });
    b.rock(1.35, x - 1.3, y + 0.45, z + 0.7, 0x6a6458, { scale: [1.2, 0.42, 1.05], ry: face - 0.3, ao: 0.5 });
    b.rock(0.9, x + 0.4, y + 2.5, z - 0.2, 0x3e3c38, { scale: [0.9, 0.7, 0.8], ry: face, ao: 0.45 });
    grid.blockTile(x, z);
  }

  cluster('coast-wood', [[104, 18], [112, -8], [122, 14], [108, -24], [126, -16]], 4.5, 4, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'saltreach' || Math.abs(z + 3) < 3.2) return;
    const y = heightAt(x, z);
    if (rng() < 0.55) {
      chunks.at(x, z).box(rng.range(1.2, 2.1), 0.18, 0.32, x, y + 0.1, z, 0x6a5640, { tex: 'planks', ry: rng() * 3, ao: 0.7 });
    } else plant(rng() > 0.35 ? 'palm' : 'bushy', x, z, rng.range(0.75, 1.15), rng);
  });
  cluster('coast-pool', [[118, 20], [108, 4], [124, -12]], 2.2, 6, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'saltreach') return;
    const y = heightAt(x, z);
    chunks.at(x, z).rock(rng.range(0.25, 0.55), x, y + 0.12, z, 0x7a7264, { scale: [1, 0.45, 1], ry: rng() * 6 });
  });

  cluster('marsh-willow', [[-50, 84], [-78, 86], [-104, 83], [-132, 86], [-156, 84], [-64, 60], [-96, 58]], 4.2, 4, (x, z, rng) => {
    if (!open(x, z) || districtAt(x, z)?.id !== 'reedwash') return;
    plant(rng.pick(['umbrella', 'birch', 'round']), x, z, rng.range(0.85, 1.25), rng);
  });

  // ground cover: dense, but culled hard so phones only draw the near patch
  const coverRng = rngFor('cover');
  const tuft = (x0, z0, x1, z1, step, chance, bucket, colors, biome) => {
    for (let x = x0; x < x1; x += step) {
      for (let z = z0; z < z1; z += step) {
        if (coverRng() > chance) continue;
        const px = x + coverRng() * step * 0.7;
        const pz = z + coverRng() * step * 0.7;
        if (!open(px, pz) || districtAt(px, pz)?.id !== biome) continue;
        bucket.push({
          x: px, y: heightAt(px, pz), z: pz,
          s: 0.85 + coverRng() * 0.9, ry: coverRng() * 6,
          color: colors[(coverRng() * colors.length) | 0],
        });
      }
    }
  };
  const heather = [0x5c5840, 0x6a5844, 0x4a5434, 0x7a6850, 0x3e4a30];
  const scrub = [0x4a5a34, 0x3e4c2c, 0x5a6840, 0x2e3c28];
  for (let x = -162; x < 8; x += 2.5) {
    for (let z = -110; z < -76; z += 2.5) {
      if (coverRng() > 0.62) continue;
      const px = x + coverRng() * 1.4;
      const pz = z + coverRng() * 1.4;
      if (!open(px, pz) || nearPath(px, pz) || inClearing(px, pz)) continue;
      const patch = coverRng() > 0.72;
      grass.push({
        x: px, y: heightAt(px, pz), z: pz,
        s: patch ? 0.7 : 0.95, sy: patch ? 0.45 : 0.85, sx: patch ? 1.35 : 1,
        ry: coverRng() * 6,
        color: (patch ? heather : scrub)[(coverRng() * (patch ? heather.length : scrub.length)) | 0],
      });
    }
  }
  for (const [cx, cz] of [[32, -98], [68, -104], [104, -102], [86, -88], [124, -90]]) {
    tuft(cx - 8, cz - 7, cx + 8, cz + 7, 1.7, 0.72, grass, [0x3a4a30, 0x4a5834, 0x2e3c28, 0x556038], 'ashwood');
  }
  tuft(98, -36, 130, 26, 1.8, 0.62, grass, [0x6a6840, 0x5a5c38, 0x7a7048, 0x4e5834], 'saltreach');
  tuft(-168, 56, -28, 90, 2.05, 0.5, grass, [0x4a5438, 0x5a6840, 0x3e4a30], 'reedwash');

  // reeds hug the river, both banks
  const river = courseRibbons().find((c) => c.id === 'river');
  const reedRng = rngFor('reeds');
  for (const s of river.samples) {
    for (const side of [-1, 1]) {
      for (let k = 0; k < 4; k++) {
        const px = s.x + side * (s.half + 0.8 + k * 0.7) + reedRng.range(-0.3, 0.3);
        const pz = s.z + reedRng.range(-0.8, 0.8);
        if (!open(px, pz)) continue;
        reeds.push({
          x: px, y: heightAt(px, pz), z: pz,
          s: 0.85 + reedRng() * 0.7, ry: reedRng() * 6,
          color: reedRng.pick([0x5a6840, 0x4a5838, 0x6a7048, 0x3e4c30]),
        });
      }
    }
    if (reedRng() < 0.08 && !onBridge(s.x, s.z)) {
      const y = river.y + 0.07;
      chunks.at(s.x, s.z).box(3.4, 0.14, 1.15, s.x, y, s.z + (reedRng() - 0.5) * 2.2, 0x8a7858, {
        tex: 'dirt', ao: 0.75, ry: reedRng() * 1.4 - 0.4,
      });
    }
    if (reedRng() < 0.22 && !onBridge(s.x, s.z)) {
      pads.push({
        x: s.x + reedRng.range(-s.half * 0.6, s.half * 0.6),
        y: WATER_Y + 0.04,
        z: s.z + reedRng.range(-1.2, 1.2),
        s: 0.55 + reedRng() * 0.45, ry: reedRng() * 6, color: 0x3e5434,
      });
    }
  }
  const rockRng = rngFor('water-rock');
  for (const course of courseRibbons()) {
    for (const s of course.samples) {
      if (rockRng() > 0.18 || onBridge(s.x, s.z)) continue;
      const px = s.x + rockRng.range(-s.half * 0.55, s.half * 0.55);
      const pz = s.z + rockRng.range(-0.8, 0.8);
      chunks.at(px, pz).rock(rockRng.range(0.28, 0.7), px, course.y + 0.12, pz, rockRng.pick([0x5a564e, 0x6a6458, 0x4a463e]), {
        scale: [1, 0.55, 1], ry: rockRng() * 6, ao: 0.6,
      });
    }
  }

  const grassGeo = white(new THREE.ConeGeometry(0.18, 0.85, 5));
  grassGeo.translate(0, 0.4, 0);
  const reedGeo = white(new THREE.ConeGeometry(0.07, 1.15, 4));
  reedGeo.translate(0, 0.55, 0);
  const pebbleGeo = white(new THREE.IcosahedronGeometry(0.42, 0));
  const padGeo = white(new THREE.CircleGeometry(0.55, 6));
  padGeo.rotateX(-Math.PI / 2);
  const grassMat = materials.tune(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0, flatShading: true,
  }), { wind: true });
  const rockMat = materials.tune(new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.96, metalness: 0.03, flatShading: true,
  }), {});
  const padMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.85, metalness: 0, flatShading: true,
  });

  const cover = new THREE.Group();
  cover.add(chunked(grass, 42, (list) => instanced(grassGeo, grassMat, list, culler, 0.48)));
  cover.add(chunked(reeds, 42, (list) => instanced(reedGeo, grassMat, list, culler, 0.55)));
  cover.add(chunked(pebbles, 48, (list) => instanced(pebbleGeo, rockMat, list, culler, 0.5)));
  cover.add(chunked(pads, 50, (list) => instanced(padGeo, padMat, list, culler, 0.6)));

  if (open(-14.5, -88.5)) kit.lamp(-14.5, -88.5, 0.4);
  if (open(48.5, -90.5)) kit.lamp(48.5, -90.5, -0.5);
  if (open(104.5, 10.5)) kit.lamp(104.5, 10.5, Math.PI);
  if (open(-66.5, 82.5)) kit.lamp(-66.5, 82.5, 0.2);

  return {
    detail: detail.build(materials.shared, culler, { scale: 0.55 }),
    impostors: far.build(materials.shared, culler, { scale: 1.15, minScale: 0.4 }),
    cover,
  };
}
