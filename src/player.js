// Chunky primitive character: model, path following and animation.
import * as THREE from 'three';
import { box, cylinder } from './world/materials.js';

const SPEED = 4.2;
const SKIN = 0xeab68c;
const SHIRT = 0xd9603f;
const PANTS = 0x3d5a80;
const BOOTS = 0x4a3426;

function limb(x, y, parent) {
  const pivot = new THREE.Group();
  pivot.position.set(x, y, 0);
  parent.add(pivot);
  return pivot;
}

function buildModel() {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const legs = [-0.14, 0.14].map((x) => {
    const leg = limb(x, 0.55, body);
    box(0.22, 0.45, 0.24, PANTS, 0, -0.22, 0, leg);
    box(0.24, 0.14, 0.32, BOOTS, 0, -0.48, 0.04, leg);
    return leg;
  });

  box(0.56, 0.55, 0.34, SHIRT, 0, 0.83, 0, body);
  box(0.58, 0.1, 0.36, BOOTS, 0, 0.6, 0, body);
  box(0.4, 0.4, 0.2, 0x6b7f3a, 0, 0.86, -0.27, body); // backpack
  box(0.42, 0.38, 0.38, SKIN, 0, 1.32, 0, body);
  box(0.46, 0.14, 0.42, 0x5a3a22, 0, 1.55, -0.01, body);
  box(0.46, 0.26, 0.1, 0x5a3a22, 0, 1.38, -0.19, body);
  for (const x of [-0.1, 0.1]) box(0.06, 0.07, 0.03, 0x24202a, x, 1.34, 0.2, body);

  const arms = [-0.39, 0.39].map((x) => {
    const arm = limb(x, 1.04, body);
    box(0.18, 0.3, 0.22, SHIRT, 0, -0.1, 0, arm);
    box(0.15, 0.25, 0.17, SKIN, 0, -0.36, 0, arm);
    return arm;
  });

  // Tools sit in the hand and point forward from it.
  const hand = arms[0];
  const tools = { axe: new THREE.Group(), pickaxe: new THREE.Group() };
  for (const tool of Object.values(tools)) {
    tool.position.set(0, -0.46, 0.05);
    tool.visible = false;
    cylinder(0.035, 0.035, 0.7, 5, 0x8a5a36, 0, 0, 0.28, tool).rotation.x = Math.PI / 2;
    hand.add(tool);
  }
  box(0.06, 0.28, 0.18, 0xc9d1d9, 0, -0.1, 0.55, tools.axe);
  box(0.08, 0.56, 0.09, 0x9aa3ad, 0, 0, 0.6, tools.pickaxe);

  return { root, body, legs, arms, tools };
}

export function createPlayer(grid, start = { x: -0.5, z: -1.5 }) {
  const { root, body, legs, arms, tools } = buildModel();
  root.position.set(start.x, 0, start.z);

  let path = [];
  let onArrive = null;
  let action = null; // 'axe' | 'pickaxe' while gathering
  let heading = 0;
  let stride = 0;
  let clock = 0;

  function setAction(tool) {
    action = tool;
    clock = 0;
    for (const [name, model] of Object.entries(tools)) model.visible = name === tool;
  }

  function follow(points, arrived = null) {
    setAction(null);
    path = points.slice();
    onArrive = arrived;
  }

  const face = (x, z) => { heading = Math.atan2(x - root.position.x, z - root.position.z); };

  function update(dt) {
    let step = SPEED * dt;
    const moving = path.length > 0;
    while (path.length && step > 0) {
      const next = path[0];
      const dx = next.x - root.position.x;
      const dz = next.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1e-4) face(next.x, next.z);
      if (dist <= step) {
        root.position.x = next.x;
        root.position.z = next.z;
        step -= dist;
        path.shift();
      } else {
        root.position.x += (dx / dist) * step;
        root.position.z += (dz / dist) * step;
        step = 0;
      }
    }
    if (!path.length && onArrive) {
      const done = onArrive;
      onArrive = null;
      done();
    }

    // Shortest-way turn toward the heading.
    const turn = Math.atan2(Math.sin(heading - root.rotation.y), Math.cos(heading - root.rotation.y));
    root.rotation.y += turn * Math.min(1, dt * 14);

    clock += dt;
    if (moving) stride += dt * 11;
    const swing = moving ? Math.sin(stride) * 0.75 : 0;
    legs[0].rotation.x = swing;
    legs[1].rotation.x = -swing;
    arms[1].rotation.x = swing * 0.8;
    arms[0].rotation.x = -swing * 0.8;
    body.position.y = moving ? Math.abs(Math.cos(stride)) * 0.07 : Math.sin(clock * 2.2) * 0.012;
    body.rotation.x = 0;
    if (action) {
      const t = (clock % 0.8) / 0.8;
      const lift = t < 0.65 ? t / 0.65 : 1 - (t - 0.65) / 0.35; // slow raise, quick strike
      arms[0].rotation.x = -0.5 - lift * 2;
      arms[1].rotation.x = -0.4 - lift * 0.9;
      body.rotation.x = (1 - lift) * 0.18;
    }
  }

  return {
    object: root,
    position: root.position,
    follow,
    face,
    setAction,
    update,
    get moving() { return path.length > 0; },
  };
}
