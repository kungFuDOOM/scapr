// Gatherable trees and rocks: model, hit area, depletion and respawn.
import * as THREE from 'three';
import { box, cylinder, cone, blob, seeded } from './materials.js';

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

// Tile-centre coordinates.
const TREES = [
  [-14.5, -3.5], [-17.5, -5.5], [-14.5, -8.5], [-17.5, -11.5], [-13.5, -13.5], [-9.5, -14.5],
  [-5.5, -12.5], [-15.5, 3.5], [-13.5, 6.5], [-17.5, 8.5], [-14.5, 10.5], [-16.5, 15.5],
  [-10.5, 16.5], [-5.5, 17.5], [-4.5, 11.5], [3.5, 11.5], [4.5, 17.5], [17.5, 4.5],
  [14.5, 6.5], [18.5, 9.5], [-3.5, -17.5],
];
const ROCKS = [
  [11.5, -11.5], [13.5, -13.5], [15.5, -10.5], [16.5, -15.5], [12.5, -17.5], [8.5, -15.5],
  [18.5, -12.5], [4.5, -14.5], [17.5, 17.5], [-18.5, -17.5],
];

function treeModel(rng) {
  const root = new THREE.Group();
  const full = new THREE.Group();
  const empty = new THREE.Group();
  root.add(full, empty);
  const pine = rng() > 0.55;
  cylinder(0.17, 0.24, 1.2, 6, 0x7a5230, 0, 0.6, 0, full);
  if (pine) {
    cone(0.95, 1.1, 7, 0x3f8f4a, 0, 1.55, 0, full);
    cone(0.75, 1, 7, 0x4aa054, 0, 2.15, 0, full);
    cone(0.5, 0.9, 7, 0x57b25e, 0, 2.75, 0, full);
  } else {
    blob(0.9, 0x5aa83f, 0, 1.85, 0, full);
    blob(0.62, 0x6fbb48, 0.45, 2.35, 0.2, full);
    blob(0.55, 0x4c9638, -0.5, 2.15, -0.25, full);
  }
  cylinder(0.22, 0.28, 0.34, 6, 0x7a5230, 0, 0.17, 0, empty);
  cylinder(0.19, 0.19, 0.03, 6, 0xd9b57a, 0, 0.35, 0, empty);
  box(0.12, 0.08, 0.42, 0x6a4527, 0.2, 0.04, 0.22, empty).rotation.y = 0.8;
  return { root, full, empty, hit: [1.3, 3] };
}

function rockModel(rng) {
  const root = new THREE.Group();
  const full = new THREE.Group();
  const empty = new THREE.Group();
  root.add(full, empty);
  const base = blob(0.55, 0x8b8f96, 0, 0.32, 0, full);
  base.scale.set(1, 0.85, 0.9);
  base.rotation.y = rng() * 3;
  blob(0.34, 0x9da1a8, 0.36, 0.2, 0.2, full);
  blob(0.25, 0x777b83, -0.38, 0.14, 0.28, full);
  for (const [x, y, z] of [[0.1, 0.74, 0.12], [-0.34, 0.5, 0.25], [0.3, 0.45, -0.32], [0.52, 0.32, 0.28]]) {
    blob(0.13, 0xd98a45, x, y, z, full);
  }
  const rubble = blob(0.5, 0x5f636a, 0, 0.1, 0, empty);
  rubble.scale.set(1, 0.45, 0.9);
  blob(0.18, 0x6c7077, 0.4, 0.08, 0.2, empty);
  return { root, full, empty, hit: [1.3, 1.2] };
}

const hitGeometry = new THREE.BoxGeometry(1, 1, 1);
const hitMaterial = new THREE.MeshBasicMaterial();

export function createResources(grid) {
  const group = new THREE.Group();
  const rng = seeded(99);
  const list = [];

  function add(type, x, z) {
    const def = RESOURCE_TYPES[type];
    const model = type === 'tree' ? treeModel(rng) : rockModel(rng);
    const [width, height] = model.hit;
    // Invisible, generous hit box so small targets are easy to tap.
    const hit = new THREE.Mesh(hitGeometry, hitMaterial);
    hit.scale.set(width, height, width);
    hit.position.y = height / 2;
    hit.visible = false;
    model.root.add(hit);
    model.root.position.set(x, 0, z);
    model.empty.visible = false;
    group.add(model.root);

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
          model.full.rotation.z = Math.sin(this.shake * 45) * this.shake * 0.25;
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

  TREES.forEach(([x, z]) => add('tree', x, z));
  ROCKS.forEach(([x, z]) => add('rock', x, z));

  return { group, list, hits: list.map((n) => n.hit), update: (dt) => list.forEach((n) => n.update(dt)) };
}
