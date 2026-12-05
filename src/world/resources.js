// Gatherable trees and rocks: model, hit area, depletion and respawn.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { CHOPPABLE, choppableTree } from './flora.js';
import { TREES, ROCKS } from './layout.js';

export const RESOURCE_TYPES = {
  tree: {
    name: 'Tree', skill: 'woodcutting', item: 'logs', xp: 25, verb: 'Chopping', tool: 'axe',
    yields: [3, 5], respawn: 14, gone: 'The tree falls, leaving a stump.', wait: 'That stump needs time to regrow.',
  },
  rock: {
    name: 'Rock', skill: 'mining', item: 'ore', xp: 30, verb: 'Mining', tool: 'pickaxe',
    yields: [1, 3], respawn: 11, gone: 'The rock is mined out.', wait: 'That rock has no ore left yet.',
  },
};

const TRUNK = 0x7a5348;

/** Builds each tree shape once; every tree is a clone sharing its geometry. */
function treeFactory(b, materials) {
  const shapes = new Map();
  b.cyl(0.2, 0.27, 0.34, 9, 0, 0.17, 0, TRUNK, { ao: 0.7 });
  b.cyl(0.185, 0.185, 0.03, 9, 0, 0.355, 0, 0xe6c093);
  b.cyl(0.08, 0.08, 0.032, 9, 0, 0.36, 0, 0xc79a72);
  b.box(0.13, 0.08, 0.4, 0.3, 0.05, 0.25, 0xd6a877, { ry: 0.8 });
  b.box(0.08, 0.05, 0.24, -0.28, 0.03, 0.2, 0xe6c093, { ry: -0.5 });
  const stump = b.build(materials.shared);

  return (rng, index) => {
    const k = index % CHOPPABLE.length;
    if (!shapes.has(k)) {
      choppableTree(b, CHOPPABLE[k], rngFor('canopy', k));
      shapes.set(k, b.build(materials.shared));
    }
    const full = shapes.get(k).clone();
    const empty = stump.clone();
    const size = rng.range(0.9, 1.08);
    full.scale.set(size, size * rng.range(0.92, 1.08), size);
    full.rotation.y = rng() * Math.PI * 2;
    empty.rotation.y = rng() * Math.PI * 2;
    // The hit box is the same for every tree, whatever it looks like.
    return { full, empty, hit: [1.3, 3.3], shade: 2.5 * size };
  };
}

function rockModel(b, rng, materials) {
  const spin = rng() * 6;
  const stone = (r, x, y, z, hex, scale) => b.rock(r, x, y, z, hex, { scale, ry: rng() * 6, rx: rng() * 0.5, ao: 0.62, jitter: 0.16 });
  b.at(0, 0, 0, spin, () => {
    stone(0.56, 0, 0.34, 0, 0x8d8398, [1, 0.88, 0.92]);
    stone(0.35, 0.42, 0.2, 0.2, 0xa89ca8);
    stone(0.27, -0.42, 0.15, 0.27, 0x766c84);
    stone(0.22, -0.18, 0.13, -0.44, 0x9d93a4);
    // copper-gold ore crystals
    for (const [x, y, z, s] of [[0.08, 0.84, 0.1, 1.15], [-0.34, 0.6, 0.24, 0.9], [0.33, 0.55, -0.28, 1], [0.54, 0.36, 0.28, 0.75], [-0.38, 0.5, -0.24, 0.8]]) {
      b.add(new THREE.OctahedronGeometry(0.14 * s), x, y, z, 0xffa54e, { bucket: 'glow', boost: 1.35, ao: 0.45, scale: [0.75, 1.35, 0.75], rx: z * 1.2, rz: -x * 1.2 });
    }
  });
  const full = b.build(materials.shared);

  stone(0.46, 0, 0.07, 0, 0x625a70, [1, 0.38, 0.9]);
  stone(0.18, 0.42, 0.06, 0.2, 0x766c84);
  stone(0.13, -0.38, 0.05, -0.18, 0x8d8398);
  const empty = b.build(materials.shared);
  return { full, empty, hit: [1.4, 1.2], shade: 1.9 };
}

const hitGeometry = new THREE.BoxGeometry(1, 1, 1);
const hitMaterial = new THREE.MeshBasicMaterial();

export function createResources(grid, materials) {
  const group = new THREE.Group();
  const list = [];
  const batch = createBatch();
  const ground = createBatch();
  const treeModel = treeFactory(batch, materials);

  function add(type, x, z, index) {
    const def = RESOURCE_TYPES[type];
    const rng = rngFor(type, x, z);
    const model = type === 'tree' ? treeModel(rng, index) : rockModel(batch, rng, materials);
    const root = new THREE.Group();
    root.add(model.full, model.empty);
    const [width, height] = model.hit;
    // Invisible, generous hit box so small targets are easy to tap.
    const hit = new THREE.Mesh(hitGeometry, hitMaterial);
    hit.scale.set(width, height, width);
    hit.position.y = height / 2;
    hit.visible = false;
    root.add(hit);
    root.position.set(x, 0, z);
    model.empty.visible = false;
    group.add(root);
    ground.decal(model.shade, model.shade, x, 0.016, z, 0x0f1420, 'ao:round');

    const roll = () => def.yields[0] + Math.floor(Math.random() * (def.yields[1] - def.yields[0] + 1));
    const node = {
      type, def, x, z, hit,
      remaining: roll(),
      timer: 0,
      shake: 0,
      get depleted() { return this.remaining <= 0; },
      /** Remove one unit. Returns true if that emptied the node. */
      take() {
        this.remaining -= 1;
        if (this.remaining > 0) return false;
        this.timer = def.respawn;
        model.full.visible = false;
        model.empty.visible = true;
        hit.scale.y = 0.8;
        hit.position.y = 0.4;
        return true;
      },
      update(dt) {
        if (this.shake > 0) {
          this.shake = Math.max(0, this.shake - dt);
          model.full.rotation.z = Math.sin(this.shake * 45) * this.shake * (type === 'tree' ? 0.25 : 0.12);
        }
        if (!this.depleted) return;
        this.timer -= dt;
        if (this.timer > 0) return;
        this.remaining = roll();
        model.full.visible = true;
        model.empty.visible = false;
        hit.scale.y = height;
        hit.position.y = height / 2;
      },
    };
    hit.userData.resource = node;
    list.push(node);
    grid.blockWhere((px, pz) => px === x && pz === z);
  }

  TREES.forEach(([x, z], k) => add('tree', x, z, k));
  ROCKS.forEach(([x, z], k) => add('rock', x, z, k));
  group.add(ground.build(materials.shared));

  return { group, list, hits: list.map((n) => n.hit), update: (dt) => list.forEach((n) => n.update(dt)) };
}
