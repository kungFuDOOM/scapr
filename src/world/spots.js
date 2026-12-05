// Gathering spots in the outer districts: distinct trees and ores, instanced per
// type. Nothing is gathered from them yet; `setDepleted` is there for that.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { choppableTree } from './flora.js';
import { FISHING_SPOTS, TREE_SPOTS, TREE_TYPES, ROCK_SPOTS, ROCK_TYPES } from './districts.js';

const HALF_PI = Math.PI / 2;

function trunk(b, radius, height, hex) {
  b.cyl(radius * 0.7, radius, height, 8, 0, height / 2, 0, hex, { ao: 0.65 });
  for (const a of [0.3, 1.9, 3.5, 5]) {
    b.cone(radius * 0.55, radius * 2, 4, Math.sin(a) * radius, 0.12, Math.cos(a) * radius, hex, { rx: -0.6, ry: a, ao: 0.7 });
  }
}

const leafy = (b, rng) => (r, x, y, z, hex, scale = [1, 1, 1]) =>
  b.ico(r, 1, x, y, z, hex, { bucket: 'leaf', ao: 0.6, jitter: 0.14, scale, ry: rng() * 6 });

function stump(b, radius, bark) {
  b.cyl(radius, radius * 1.3, 0.36, 9, 0, 0.18, 0, bark, { ao: 0.7 });
  b.cyl(radius * 0.92, radius * 0.92, 0.03, 9, 0, 0.375, 0, 0xe6c093);
}

/** Model, depleted model, tap box [width, height] and shadow size per type. */
const MODELS = {
  tree: {
    full: (b, rng) => choppableTree(b, ['round', 'fresh'], rng),
    empty: (b) => stump(b, 0.19, 0x7a5348),
    hit: [1.4, 3.4], shade: 2.5, aim: 2.1,
  },
  oak: {
    full(b, rng) {
      const leaf = leafy(b, rng);
      trunk(b, 0.36, 1.6, 0x5f4338);
      for (const [x, y, rz] of [[0.45, 1.7, -0.8], [-0.45, 1.65, 0.85], [0.05, 1.9, -0.1]]) b.cyl(0.09, 0.15, 1, 6, x, y, 0, 0x5f4338, { rz });
      leaf(1.05, 0, 2.65, 0, 0x4f7040, [1.15, 0.8, 1.1]);
      leaf(0.78, 1.05, 2.35, 0.15, 0x5f8048, [1, 0.75, 1]);
      leaf(0.76, -1.05, 2.4, -0.1, 0x466438, [1, 0.75, 1]);
      leaf(0.7, 0.15, 2.4, 0.9, 0x668a4c, [1, 0.75, 1]);
      leaf(0.68, -0.2, 2.45, -0.85, 0x55783e);
      leaf(0.72, 0.1, 3.35, 0, 0x789a54, [1.1, 0.8, 1.1]);
      for (let k = 0; k < 9; k++) {
        const a = k * 0.72;
        b.ico(0.065, 0, Math.sin(a) * (1.15 + (k % 2) * 0.3), 1.95 + (k % 3) * 0.22, Math.cos(a) * 1.15, 0xc99a4a);
      }
    },
    empty: (b) => stump(b, 0.36, 0x5f4338),
    hit: [2.2, 4], shade: 3.8, aim: 2.6,
  },
  pine: {
    full(b, rng) {
      trunk(b, 0.23, 1.5, 0x6e4a3a);
      [[1.2, 1.5, 1.85, 0x264f46], [1.02, 1.4, 2.65, 0x2d5a4e], [0.84, 1.3, 3.42, 0x356656], [0.64, 1.15, 4.15, 0x3f735e], [0.42, 1.05, 4.85, 0x4c8268]]
        .forEach(([r, h, y, hex]) => b.cone(r, h, 8, 0, y, 0, hex, { bucket: 'leaf', ao: 0.55, jitter: 0.14, ry: rng() * 6 }));
    },
    empty: (b) => stump(b, 0.23, 0x6e4a3a),
    hit: [1.7, 5.4], shade: 2.9, aim: 2.8,
  },
  golden: {
    full(b, rng) {
      const leaf = leafy(b, rng);
      trunk(b, 0.24, 1.5, 0xcbb9a4);
      for (const [x, rz] of [[0.36, -0.7], [-0.34, 0.72]]) b.cyl(0.06, 0.1, 0.9, 5, x, 1.65, 0, 0xcbb9a4, { rz });
      leaf(0.85, 0, 2.35, 0, 0xe0a52c, [1.1, 0.9, 1.1]);
      leaf(0.58, 0.75, 2.05, 0.1, 0xf0bc3a);
      leaf(0.56, -0.74, 2.15, -0.1, 0xd9952a);
      leaf(0.62, 0.05, 3.1, 0, 0xffd35a, [1, 0.95, 1]);
      leaf(0.36, -0.1, 3.75, 0.05, 0xffe27e);
      // glints, and fallen leaves around the foot
      for (let k = 0; k < 16; k++) {
        const a = k * 2.4;
        const r = 0.65 + (k % 4) * 0.17;
        b.add(new THREE.OctahedronGeometry(0.075), Math.sin(a) * r, 1.8 + (k % 7) * 0.3, Math.cos(a) * r * 0.9, 0xfff0a8, { bucket: 'glow', boost: 2.4 });
      }
      for (let k = 0; k < 12; k++) {
        const a = k * 1.7;
        b.box(0.14, 0.015, 0.09, Math.sin(a) * (0.5 + (k % 3) * 0.3), 0.025, Math.cos(a) * (0.5 + (k % 4) * 0.22), 0xf0bc3a, { ry: a, bucket: 'glow', boost: 0.8 });
      }
    },
    empty: (b) => stump(b, 0.24, 0xcbb9a4),
    hit: [1.8, 4.1], shade: 2.9, aim: 2.4,
  },
};

const lump = (b, rng) => (r, x, y, z, hex, scale = [1, 1, 1]) =>
  b.rock(r, x, y, z, hex, { scale, ry: rng() * 6, rx: rng() * 0.5, ao: 0.62, jitter: 0.16 });

function rubble(b, rng, hex) {
  const stone = lump(b, rng);
  stone(0.46, 0, 0.07, 0, hex, [1, 0.38, 0.9]);
  stone(0.18, 0.42, 0.06, 0.2, hex);
  stone(0.13, -0.38, 0.05, -0.18, hex);
}

Object.assign(MODELS, {
  stone: {
    full(b, rng) {
      const stone = lump(b, rng);
      stone(0.6, 0, 0.36, 0, 0xa9a8ac, [1.05, 0.9, 0.95]);
      stone(0.38, 0.45, 0.24, 0.22, 0xc4c2c4);
      stone(0.3, -0.46, 0.18, 0.24, 0x8f8f96);
      stone(0.25, -0.18, 0.16, -0.46, 0xb8b6ba);
      stone(0.3, -0.12, 0.78, 0.02, 0xcfcdce);
    },
    empty: (b, rng) => rubble(b, rng, 0x8f8f96),
    hit: [1.4, 1.2], shade: 2, aim: 0.5,
  },
  copper: {
    full(b, rng) {
      const stone = lump(b, rng);
      stone(0.56, 0, 0.34, 0, 0x9a6a54, [1, 0.9, 0.95]);
      stone(0.34, 0.42, 0.22, 0.2, 0xb07a5c);
      stone(0.28, -0.44, 0.16, 0.22, 0x85584a);
      for (const [x, y, z, r] of [[0.1, 0.8, 0.14, 0.2], [-0.34, 0.6, 0.28, 0.17], [0.36, 0.56, -0.26, 0.19], [0.56, 0.36, 0.34, 0.13], [-0.42, 0.45, -0.24, 0.15], [-0.02, 0.45, 0.52, 0.15]]) {
        b.rock(r, x, y, z, 0xf0884a, { bucket: 'metal', ry: x * 9, rx: z * 7, jitter: 0.2 });
      }
      for (const [x, y, z] of [[0.18, 0.92, 0.2], [-0.4, 0.68, 0.36]]) b.ico(0.055, 0, x, y, z, 0x6fe0c0, { bucket: 'glow', boost: 0.9 });
    },
    empty: (b, rng) => rubble(b, rng, 0x85584a),
    hit: [1.4, 1.2], shade: 2, aim: 0.5,
  },
  iron: {
    full(b, rng) {
      const stone = lump(b, rng);
      stone(0.5, -0.05, 0.38, 0, 0x4a4450, [0.95, 1.15, 0.9]);
      b.box(0.46, 0.92, 0.42, 0.18, 0.5, -0.08, 0x3c3844, { ry: 0.5, rz: -0.28, jitter: 0.2, ao: 0.6 });
      b.box(0.34, 0.66, 0.34, -0.4, 0.34, 0.2, 0x55495a, { ry: 1.1, rz: 0.34, jitter: 0.2, ao: 0.6 });
      stone(0.26, 0.48, 0.18, 0.3, 0x3c3844);
      for (const [x, y, z] of [[0.3, 0.96, 0.08], [-0.14, 0.72, 0.38], [-0.5, 0.62, 0.34], [0.42, 0.5, 0.26], [0.1, 0.4, 0.46], [0.46, 0.7, -0.24]]) {
        b.rock(0.1, x, y, z, 0xc2603c, { bucket: 'metal', ry: x * 11, jitter: 0.25 });
      }
    },
    empty: (b, rng) => rubble(b, rng, 0x4a4450),
    hit: [1.4, 1.3], shade: 2, aim: 0.55,
  },
  silver: {
    full(b, rng) {
      const stone = lump(b, rng);
      stone(0.56, 0, 0.22, 0, 0x6a6680, [1.1, 0.62, 1]);
      stone(0.28, 0.46, 0.14, 0.24, 0x7c7894);
      for (const [x, z, h, lean] of [[0, 0, 1.25, 0], [0.32, 0.12, 0.85, -0.45], [-0.34, 0.06, 0.92, 0.42], [0.04, 0.34, 0.66, 0.1], [-0.12, -0.32, 0.8, 0.18]]) {
        b.cyl(0.12, 0.15, h, 6, x, 0.3 + h / 2, z, 0xdce8ff, { bucket: 'metal', rz: lean, rx: z * 1.1, ao: 0.7 });
        b.add(new THREE.OctahedronGeometry(0.14), x - Math.sin(lean) * h * 0.5, 0.3 + h / 2 + Math.cos(lean) * h * 0.56, z + z * h * 0.55, 0xc6f4ff,
          { bucket: 'glow', boost: 1.8, ao: 0.6, scale: [0.85, 1.5, 0.85] });
      }
      for (let k = 0; k < 6; k++) {
        b.add(new THREE.OctahedronGeometry(0.05), Math.sin(k * 1.9) * 0.66, 0.35 + (k % 4) * 0.3, Math.cos(k * 1.9) * 0.62, 0xffffff, { bucket: 'glow', boost: 3 });
      }
    },
    empty: (b, rng) => rubble(b, rng, 0x6a6680),
    hit: [1.4, 1.8], shade: 2, aim: 0.8,
  },
});

export const SPOT_AIM = Object.fromEntries([...Object.entries(MODELS).map(([k, v]) => [k, v.aim]), ['fishing', -0.4]]);

const hitGeometry = new THREE.BoxGeometry(1, 1, 1);
const hitMaterial = new THREE.MeshBasicMaterial();
const HIDDEN = new THREE.Matrix4().makeScale(0, 0, 0);

/** An invisible box, never added to the scene, that taps are tested against. */
function hitBox(spot, w, h, y) {
  const hit = new THREE.Mesh(hitGeometry, hitMaterial);
  hit.scale.set(w, h, w);
  hit.position.set(spot.x, y, spot.z);
  hit.updateMatrixWorld(true);
  hit.userData.spot = spot;
  return hit;
}

export function createSpots(grid, materials, culler) {
  const group = new THREE.Group();
  const list = [];
  const hits = [];
  const batch = createBatch();
  const ground = createBatch();
  const dummy = new THREE.Object3D();
  const names = { ...TREE_TYPES, ...ROCK_TYPES };

  for (const type of Object.keys(names)) {
    const model = MODELS[type];
    const all = [...TREE_SPOTS, ...ROCK_SPOTS].filter((s) => s.type === type);
    if (!all.length) continue;
    const typeGroup = new THREE.Group();
    const instanced = (draw) => {
      draw(batch, rngFor('spot-model', type));
      return batch.build(materials.shared).children.map((source) => {
        const mesh = new THREE.InstancedMesh(source.geometry, source.material, all.length);
        mesh.castShadow = source.castShadow;
        mesh.receiveShadow = source.receiveShadow;
        typeGroup.add(mesh);
        return mesh;
      });
    };
    const full = instanced(model.full);
    const empty = instanced(model.empty);
    const placed = all.map((s) => {
      const rng = rngFor('spot', s.id);
      const size = rng.range(0.92, 1.08);
      dummy.position.set(s.x, 0, s.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(size, size * rng.range(0.94, 1.08), size);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });
    placed.forEach((matrix, k) => {
      full.forEach((m) => m.setMatrixAt(k, matrix));
      empty.forEach((m) => m.setMatrixAt(k, matrix));
    });
    // Bounds must cover every instance, so take them before hiding any.
    for (const mesh of [...full, ...empty]) {
      mesh.computeBoundingBox();
      mesh.computeBoundingSphere();
    }

    all.forEach((data, k) => {
      let depleted = false;
      const spot = {
        ...data,
        name: names[type].name,
        get depleted() { return depleted; },
        setDepleted(value) {
          depleted = value;
          for (const [meshes, shown] of [[full, !value], [empty, value]]) {
            for (const mesh of meshes) {
              mesh.setMatrixAt(k, shown ? placed[k] : HIDDEN);
              mesh.instanceMatrix.needsUpdate = true;
            }
          }
        },
      };
      spot.setDepleted(false);
      list.push(spot);
      const [w, h] = model.hit;
      spot.hit = hitBox(spot, w, h, h / 2);
      hits.push(spot.hit);
      grid.blockTile(data.x, data.z);
      ground.decal(model.shade, model.shade, data.x, 0.016, data.z, 0x0f1420, 'ao:round');
    });
    group.add(typeGroup);
    culler.add(typeGroup);
  }

  const shadows = ground.build(materials.shared);
  group.add(shadows);

  for (const data of FISHING_SPOTS) {
    const spot = { ...data, name: 'Fishing spot', depleted: false };
    spot.hit = hitBox(spot, 1.5, 0.5, -0.3);
    list.push(spot);
    hits.push(spot.hit);
  }

  return { group, list, hits };
}
