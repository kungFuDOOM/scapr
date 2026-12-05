import * as THREE from 'three';
import { box, cylinder, mesh } from './materials.js';
import { mergeStatic } from './static.js';

const GLASS = 0x9fdcf0;
const TRIM = 0xf4ecd8;
const WOOD = 0x7a5230;

// Footprints use whole-tile edges so they line up with the walk grid.
// `face` is the side with the door, in quarter turns: 0 = +z, 1 = +x, 2 = -z, 3 = -x.
export const BUILDINGS = [
  { kind: 'shop', x0: -10, z0: -9, w: 6, d: 5, h: 2.8, face: 0, wall: 0xe8c07a, roof: 0x3f7f78 },
  { kind: 'house', x0: 4, z0: -9, w: 5, d: 4, h: 2.4, face: 0, wall: 0xd9d2c3, roof: 0xb9503f },
  { kind: 'house', x0: -10, z0: 5, w: 4, d: 4, h: 2.3, face: 1, wall: 0x8fb3cf, roof: 0x4d5570 },
  { kind: 'office', x0: 5, z0: 4, w: 5, d: 5, h: 5.4, face: 2, wall: 0xb9c0c9, roof: 0x5c6573 },
  { kind: 'house', x0: 13, z0: -6, w: 4, d: 4, h: 2.2, face: 3, wall: 0xeadf9c, roof: 0x7a4d7e },
];

/** Gable roof: a triangular prism with its ridge along x. */
function gable(w, h, d, color, y, parent) {
  const shape = new THREE.Shape();
  shape.moveTo(-d / 2, 0);
  shape.lineTo(d / 2, 0);
  shape.lineTo(0, h);
  shape.closePath();
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: w, bevelEnabled: false });
  geometry.translate(0, 0, -w / 2);
  geometry.rotateY(Math.PI / 2);
  return mesh(geometry, color, 0, y, 0, parent);
}

function windowPane(x, y, z, parent, w = 0.7, h = 0.7) {
  box(w + 0.18, h + 0.18, 0.08, TRIM, x, y, z, parent);
  box(w, h, 0.12, GLASS, x, y, z, parent);
  box(0.07, h, 0.15, TRIM, x, y, z, parent);
}

function door(x, z, parent, color = WOOD) {
  box(1.1, 1.65, 0.08, TRIM, x, 0.82, z, parent);
  box(0.9, 1.52, 0.14, color, x, 0.76, z, parent);
  box(0.1, 0.1, 0.2, 0xe8c34a, x + 0.26, 0.75, z, parent);
  box(1.3, 0.12, 0.45, 0x9a958c, x, 0.06, z + 0.12, parent);
}

/** Builds one building facing +z, then rotates it into place. */
function building({ kind, x0, z0, w, d, h, face, wall, roof }) {
  const g = new THREE.Group();
  const sideways = face % 2 === 1;
  const width = (sideways ? d : w) - 0.5;
  const depth = (sideways ? w : d) - 0.5;
  const front = depth / 2;

  box(width + 0.2, 0.3, depth + 0.2, 0x8d877d, 0, 0.15, 0, g);
  box(width, h, depth, wall, 0, h / 2, 0, g);

  if (kind === 'office') {
    box(width + 0.25, 0.3, depth + 0.25, roof, 0, h + 0.15, 0, g);
    box(1.4, 0.6, 1.1, 0x8a929e, -0.8, h + 0.6, -0.6, g);
    box(0.9, 0.35, 0.9, 0x707884, 1.1, h + 0.48, 0.7, g);
    cylinder(0.04, 0.04, 1.4, 5, 0x444a55, 1.1, h + 1.2, -1, g);
    for (const y of [2.55, 3.7, 4.8]) {
      for (const x of [-1.45, 0, 1.45]) {
        windowPane(x, y, front, g, 0.85, 0.6);
        windowPane(x, y, -front, g, 0.85, 0.6);
      }
      for (const z of [-1.2, 1.2]) {
        box(0.1, 0.65, 0.9, GLASS, width / 2, y, z, g);
        box(0.1, 0.65, 0.9, GLASS, -width / 2, y, z, g);
      }
    }
    door(0, front, g, 0x35607a);
    box(2.2, 0.16, 0.8, 0x2f6fb0, 0, 1.9, front + 0.35, g);
    windowPane(-1.55, 1, front, g, 0.8, 0.9);
    windowPane(1.55, 1, front, g, 0.8, 0.9);
  } else {
    gable(width + 0.45, kind === 'shop' ? 1.35 : 1.6, depth + 0.55, roof, h, g);
    box(0.5, 1.2, 0.5, 0x9b6a58, width / 4, h + 1.05, -depth / 5, g);
    box(0.62, 0.15, 0.62, 0x6e4a3e, width / 4, h + 1.7, -depth / 5, g);
    for (const side of [-1, 1]) {
      box(0.1, 0.7, 0.8, GLASS, (side * width) / 2, 1.35, 0, g);
      box(0.14, 0.1, 1, TRIM, (side * width) / 2, 0.95, 0, g);
    }
    windowPane(0, 1.35, -front, g);
    if (kind === 'shop') {
      door(-1.65, front, g);
      windowPane(0.85, 1.05, front, g, 2.1, 0.9);
      // Striped awning and a hanging sign board.
      for (let k = 0; k < 10; k++) {
        const stripe = box(width / 10, 0.1, 0.95, k % 2 ? TRIM : 0xd2564a, -width / 2 + (k + 0.5) * (width / 10), 1.98, front + 0.42, g);
        stripe.rotation.x = 0.28;
      }
      box(2.2, 0.5, 0.12, 0x3a3f4c, 0, 2.48, front + 0.06, g);
      for (const x of [-0.6, 0, 0.6]) box(0.3, 0.22, 0.16, 0xf2c94c, x, 2.48, front + 0.06, g);
    } else {
      door(-width / 5, front, g);
      windowPane(width / 4, 1.3, front, g);
      box(0.95, 0.2, 0.25, WOOD, width / 4, 0.78, front + 0.1, g);
      for (const k of [-0.28, 0, 0.28]) box(0.14, 0.14, 0.14, 0xe56b8a, width / 4 + k, 0.95, front + 0.12, g);
    }
  }

  g.position.set(x0 + w / 2, 0, z0 + d / 2);
  g.rotation.y = (face * Math.PI) / 2;
  return g;
}

const FADED = 0.25;
// Points around the player (height, sideways offset) that should stay visible.
const SIGHTS = [[0.3, 0], [1.5, 0], [0.9, -0.5], [0.9, 0.5]];

export function createBuildings(grid) {
  const group = new THREE.Group();
  const list = BUILDINGS.map((b) => {
    const source = new THREE.Group();
    source.add(building(b));
    const model = mergeStatic(source);
    // Own materials, so each building can fade by itself.
    for (const m of model.children) m.material = m.material.clone();
    group.add(model);
    grid.blockWhere((x, z) => x > b.x0 && x < b.x0 + b.w && z > b.z0 && z < b.z0 + b.d);
    return { meshes: model.children, bounds: new THREE.Box3().setFromObject(model), opacity: 1, hiding: false };
  });

  const ray = new THREE.Ray();
  const sight = new THREE.Vector3();
  const entry = new THREE.Vector3();

  /** Fade whatever stands between the camera and the player. */
  function fade(dt, camera, target) {
    camera.updateMatrixWorld();
    for (const item of list) item.hiding = false;
    for (const [height, side] of SIGHTS) {
      sight.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(side).add(target);
      sight.y += height;
      const length = camera.position.distanceTo(sight);
      ray.origin.copy(camera.position);
      ray.direction.subVectors(sight, camera.position).normalize();
      for (const item of list) {
        if (ray.intersectBox(item.bounds, entry) && entry.distanceTo(camera.position) < length) item.hiding = true;
      }
    }
    const k = 1 - Math.exp(-dt * 10);
    for (const item of list) {
      const goal = item.hiding ? FADED : 1;
      if (item.opacity === goal) continue;
      item.opacity += (goal - item.opacity) * k;
      if (Math.abs(goal - item.opacity) < 0.01) item.opacity = goal;
      const transparent = item.opacity < 1;
      for (const { material } of item.meshes) {
        material.opacity = item.opacity;
        if (material.transparent === transparent) continue;
        material.transparent = transparent;
        material.depthWrite = !transparent;
        material.needsUpdate = true;
      }
    }
  }

  /** Meshes that block taps. Faded buildings let taps through. */
  const solid = () => list.filter((item) => !item.hiding).flatMap((item) => item.meshes);

  return { group, fade, solid };
}
