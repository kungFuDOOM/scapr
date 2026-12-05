// Ground, paths, pond and decorative props.
import * as THREE from 'three';
import { box, cylinder, cone, blob, mesh, seeded } from './materials.js';
import { HALF, toCell, cellCenter } from './grid.js';
import { BUILDINGS } from './buildings.js';

export const POND = { x: 11, z: 14, rx: 4.6, rz: 3.2 };

const inEllipse = (x, z, pad = 0) =>
  ((x - POND.x) / (POND.rx + pad)) ** 2 + ((z - POND.z) / (POND.rz + pad)) ** 2 <= 1;

function flat(w, d, color, x, y, z, parent) {
  const m = mesh(new THREE.PlaneGeometry(w, d), color, x, y, z, parent);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = false;
  return m;
}

function disc(rx, rz, color, y, parent) {
  const m = mesh(new THREE.CircleGeometry(1, 16), color, POND.x, y, POND.z, parent);
  m.rotation.x = -Math.PI / 2;
  m.scale.set(rx, rz, 1);
  m.castShadow = false;
  return m;
}

/** Flat inside the town, lumpy outside it. */
function heightAt(x, z) {
  const edge = Math.max(Math.abs(x), Math.abs(z)) - (HALF + 2);
  if (edge <= 0) return 0;
  return Math.min(edge / 8, 1) * (1.4 + Math.sin(x * 0.31) * Math.cos(z * 0.27) * 1.4);
}

/** Large, gently varied grass field. Flat inside the town, lumpy outside it. */
export function createGround() {
  const rng = seeded(7);
  const geometry = new THREE.PlaneGeometry(100, 100, 50, 50).toNonIndexed();
  geometry.rotateX(-Math.PI / 2);
  const pos = geometry.attributes.position;
  for (let v = 0; v < pos.count; v++) {
    const x = pos.getX(v);
    const z = pos.getZ(v);
    pos.setY(v, heightAt(x, z));
  }
  const colors = new Float32Array(pos.count * 3);
  const shades = [0x79bb55, 0x72b34f, 0x81c25b, 0x6dad4c].map((c) => new THREE.Color(c));
  for (let v = 0; v < pos.count; v += 3) {
    const c = shades[Math.floor(rng() * shades.length)];
    for (let k = 0; k < 3; k++) c.toArray(colors, (v + k) * 3);
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  const ground = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
  ground.receiveShadow = true;
  return ground;
}

export function createWater() {
  const group = new THREE.Group();
  disc(POND.rx, POND.rz, 0x3f9fd0, 0.07, group);
  const glints = [];
  for (const [x, z] of [[-1.8, -0.6], [1.4, 1.1], [0.2, -1.5], [2.3, -0.4]]) {
    glints.push(flat(0.9, 0.09, 0xbfe9f7, POND.x + x, 0.085, POND.z + z, group));
  }
  return {
    group,
    update(time) {
      glints.forEach((g, k) => {
        g.scale.x = 0.6 + 0.4 * Math.sin(time * 1.3 + k * 1.9);
        g.position.y = 0.085 + 0.005 * Math.sin(time * 2 + k);
      });
    },
  };
}

/** All props that never change. Props inside the town also block their tile. */
export function createScenery(grid) {
  const group = new THREE.Group();
  const rng = seeded(1234);

  // Roads and plaza.
  flat(HALF * 2 + 8, 3, 0xc9ae7c, 0, 0.012, 0, group);
  flat(3, HALF * 2 + 8, 0xc9ae7c, 0, 0.016, 0, group);
  flat(7, 7, 0xb8b2a4, 0, 0.022, 0, group);
  for (let i = -3; i < 3; i++) {
    for (let j = -3; j < 3; j++) if ((i + j) % 2 === 0) flat(0.94, 0.94, 0xc8c2b3, i + 0.5, 0.028, j + 0.5, group);
  }
  // Doorstep paths.
  flat(1.2, 2.6, 0xc9ae7c, -8.6, 0.014, -2.8, group);
  flat(1.2, 3.6, 0xc9ae7c, 5.6, 0.014, -3.2, group);
  flat(4.8, 1.2, 0xc9ae7c, -3.8, 0.014, 7.6, group);
  flat(1.2, 2.6, 0xc9ae7c, 7.5, 0.014, 2.7, group);
  flat(11.6, 1.2, 0xc9ae7c, 7.2, 0.018, -4.4, group);

  // Pond shore, reeds and lily pads.
  disc(POND.rx + 0.75, POND.rz + 0.75, 0xd9c58e, 0.04, group);
  grid.blockWhere((x, z) => inEllipse(x, z, 0.3));
  for (let k = 0; k < 18; k++) {
    const a = (k / 18) * Math.PI * 2 + rng() * 0.2;
    const x = POND.x + Math.cos(a) * (POND.rx + 0.15);
    const z = POND.z + Math.sin(a) * (POND.rz + 0.15);
    if (k % 3 === 0) blob(0.25 + rng() * 0.2, 0x98958c, x, 0.12, z, group);
    else if (k % 3 === 1) {
      for (let r = 0; r < 3; r++) cone(0.06, 0.6 + rng() * 0.3, 4, 0x4f8a3a, x + rng() * 0.3 - 0.15, 0.35, z + rng() * 0.3 - 0.15, group);
    }
  }
  for (const [x, z] of [[-2.2, 0.8], [1.9, -1.2], [0.4, 1.7]]) {
    cylinder(0.34, 0.34, 0.04, 8, 0x4c9b48, POND.x + x, 0.1, POND.z + z, group);
    blob(0.1, 0xf5b6cd, POND.x + x + 0.08, 0.18, POND.z + z, group);
  }

  const block = (x, z) => {
    const c = toCell(x, z);
    const target = cellCenter(c.i, c.j);
    grid.blockWhere((px, pz) => px === target.x && pz === target.z);
  };

  // Well in the plaza.
  block(2.5, 2.5);
  cylinder(0.48, 0.52, 0.6, 8, 0x9a958c, 2.5, 0.3, 2.5, group);
  cylinder(0.34, 0.34, 0.04, 8, 0x2f6f95, 2.5, 0.62, 2.5, group);
  for (const s of [-0.4, 0.4]) box(0.1, 1.2, 0.1, 0x7a5230, 2.5 + s, 0.9, 2.5, group);
  cone(0.75, 0.5, 4, 0xb9503f, 2.5, 1.7, 2.5, group).rotation.y = Math.PI / 4;

  // Lamp posts and benches around the plaza.
  for (const [x, z] of [[-2.5, -2.5], [2.5, -2.5], [-2.5, 2.5], [-2.5, 10.5], [2.5, -10.5]]) {
    block(x, z);
    cylinder(0.07, 0.1, 2.2, 6, 0x39404e, x, 1.1, z, group);
    box(0.3, 0.34, 0.3, 0xffe6a0, x, 2.35, z, group);
    cone(0.28, 0.22, 4, 0x39404e, x, 2.63, z, group).rotation.y = Math.PI / 4;
  }
  for (const x of [-4.5, 4.5]) {
    block(x, 2.5);
    box(0.9, 0.12, 0.4, 0x9a6b3f, x, 0.42, 2.5, group);
    box(0.9, 0.35, 0.08, 0x9a6b3f, x, 0.72, 2.7, group);
    for (const s of [-0.35, 0.35]) box(0.08, 0.4, 0.36, 0x39404e, x + s, 0.2, 2.5, group);
  }
  // Crates and barrels beside the shop.
  for (const [x, z] of [[-3.5, -5.5], [-3.5, -6.5]]) {
    block(x, z);
    box(0.7, 0.7, 0.7, 0xb0854f, x, 0.35, z, group);
    box(0.74, 0.12, 0.74, 0x8a6339, x, 0.35, z, group);
  }
  block(-3.5, -7.5);
  cylinder(0.32, 0.32, 0.8, 8, 0x8a5a36, -3.5, 0.4, -7.5, group);
  cylinder(0.34, 0.34, 0.08, 8, 0x4a4f58, -3.5, 0.55, -7.5, group);

  // Fence along the southern field.
  for (let x = -12.5; x <= -3.5; x += 1) {
    block(x, 13.5);
    box(0.14, 0.75, 0.14, 0xd9c9a3, x - 0.45, 0.37, 13.5, group);
    for (const y of [0.3, 0.58]) box(1, 0.09, 0.07, 0xd9c9a3, x, y, 13.5, group);
  }

  // Grass tufts and flowers (walk-through).
  const onRoad = (x, z) => Math.abs(x) < 2 || Math.abs(z) < 2 || Math.max(Math.abs(x), Math.abs(z)) < 4;
  const onBuilding = (x, z) => BUILDINGS.some((b) => x > b.x0 - 0.3 && x < b.x0 + b.w + 0.3 && z > b.z0 - 0.3 && z < b.z0 + b.d + 0.3);
  for (let k = 0; k < 150; k++) {
    const x = rng() * 38 - 19;
    const z = rng() * 38 - 19;
    if (onRoad(x, z) || onBuilding(x, z) || inEllipse(x, z, 1)) continue;
    if (k % 4 === 0) {
      blob(0.09, [0xf2d04b, 0xf08fb0, 0xffffff][k % 3], x, 0.14, z, group).castShadow = false;
    } else {
      cone(0.1, 0.28, 3, 0x5c9c40, x, 0.12, z, group).castShadow = false;
    }
  }

  // Border forest outside the walkable tile (decoration only).
  for (let k = 0; k < 170; k++) {
    const side = k % 4;
    const along = rng() * 56 - 28;
    const out = HALF + 1 + rng() * 9;
    const x = side < 2 ? along : side === 2 ? out : -out;
    const z = side < 2 ? (side === 0 ? out : -out) : along;
    if (Math.abs(x) < 2.6 || Math.abs(z) < 2.6) continue; // keep roads open
    const y = heightAt(x, z) - 0.15;
    const s = 0.9 + rng() * 0.8;
    cylinder(0.15 * s, 0.2 * s, s, 5, 0x6f4a2c, x, y + s / 2, z, group);
    cone(0.9 * s, 2 * s, 6, rng() > 0.5 ? 0x3f7d46 : 0x356b3f, x, y + s * 1.8, z, group);
  }

  return group;
}
