// Chunky low-poly character in modern clothes: model, path following, animation.
import * as THREE from 'three';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';

const SPEED = 4.2;
const SKIN = 0xf0bd98;
const HAIR = 0x4a2c2c;
const HOODIE = 0x16d3bd; // bright teal body with deep trim, to stand off the pavement
const HOODIE_DARK = 0x0b5360;
const SCALE = 1.25; // visual only: movement and pathfinding ignore it
const JEANS = 0x3d5a8c;
const SHOE = 0xe8685a;
const SOLE = 0xfbf6ee;
const PACK = 0xf0a63c;
const PACK_DARK = 0xb87430;
const HIP = 0.74;

function buildModel(materials) {
  const b = createBatch();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  function part(parent, x, y, z, draw) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    draw();
    pivot.add(b.build(materials.shared));
    parent.add(pivot);
    return pivot;
  }

  const torso = part(body, 0, HIP, 0, () => {
    b.round(0.46, 0.17, 0.31, 0.06, 0, 0.04, 0, JEANS);
    b.round(0.56, 0.58, 0.37, 0.14, 0, 0.35, 0, HOODIE, { ao: 0.8 });
    b.round(0.54, 0.09, 0.38, 0.03, 0, 0.1, 0, HOODIE_DARK);
    b.round(0.34, 0.17, 0.05, 0.02, 0, 0.23, 0.19, HOODIE_DARK); // pouch pocket
    for (const x of [-0.07, 0.07]) {
      b.box(0.022, 0.2, 0.022, x, 0.48, 0.2, SOLE);
      b.box(0.035, 0.045, 0.035, x, 0.37, 0.2, SOLE);
    }
    // hood, bunched behind the neck
    b.round(0.46, 0.25, 0.2, 0.09, 0, 0.62, -0.2, HOODIE, { rx: -0.3, ao: 0.8 });
    b.round(0.32, 0.1, 0.1, 0.04, 0, 0.72, -0.23, HOODIE_DARK, { rx: -0.3 });
    const collar = new THREE.TorusGeometry(0.15, 0.055, 5, 12);
    collar.rotateX(Math.PI / 2);
    b.add(collar, 0, 0.65, 0.01, HOODIE_DARK);
    // backpack and straps
    b.round(0.43, 0.46, 0.23, 0.1, 0, 0.29, -0.3, PACK, { ao: 0.75 });
    b.round(0.3, 0.18, 0.08, 0.03, 0, 0.19, -0.43, PACK_DARK);
    b.box(0.2, 0.025, 0.02, 0, 0.45, -0.42, SOLE);
    for (const x of [-0.18, 0.18]) {
      b.box(0.075, 0.46, 0.03, x, 0.39, 0.19, PACK_DARK);
      b.box(0.075, 0.03, 0.38, x, 0.645, 0, PACK_DARK);
    }
  });

  const head = part(torso, 0, 0.66, 0.01, () => {
    b.cyl(0.085, 0.095, 0.12, 8, 0, 0.03, 0, SKIN, { ao: 0.7 });
    b.round(0.52, 0.48, 0.46, 0.17, 0, 0.3, 0, SKIN, { ao: 0.86 });
    // hair: cap, back, sides and a swept fringe
    b.round(0.57, 0.2, 0.52, 0.09, 0, 0.52, -0.025, HAIR);
    b.round(0.55, 0.34, 0.18, 0.08, 0, 0.35, -0.19, HAIR, { ao: 0.75 });
    for (const x of [-0.255, 0.255]) b.round(0.08, 0.23, 0.28, 0.03, x, 0.4, -0.06, HAIR);
    b.round(0.36, 0.11, 0.13, 0.05, -0.07, 0.5, 0.2, HAIR, { rz: 0.18 });
    b.round(0.18, 0.1, 0.11, 0.04, 0.17, 0.53, 0.19, HAIR, { rz: -0.35 });
    for (const x of [-0.115, 0.115]) {
      b.round(0.062, 0.082, 0.03, 0.012, x, 0.3, 0.23, 0x231c2e);
      b.box(0.02, 0.02, 0.01, x + 0.014, 0.32, 0.248, 0xffffff, { bucket: 'glow' });
      b.box(0.085, 0.025, 0.02, x, 0.385, 0.232, HAIR);
      b.box(0.075, 0.035, 0.012, x * 1.5, 0.22, 0.229, 0xee9a88);
      b.round(0.06, 0.1, 0.08, 0.025, x * 2.3, 0.27, 0, SKIN);
    }
    b.box(0.09, 0.022, 0.015, 0, 0.17, 0.231, 0x9a5250);
  });

  const legs = [-0.135, 0.135].map((x) => {
    const thigh = part(body, x, HIP, 0, () => b.round(0.215, 0.39, 0.235, 0.07, 0, -0.17, 0, JEANS, { ao: 0.88 }));
    const knee = part(thigh, 0, -0.34, 0, () => {
      b.round(0.2, 0.31, 0.215, 0.06, 0, -0.13, 0, JEANS, { ao: 0.8 });
      b.box(0.215, 0.055, 0.23, 0, -0.265, 0, 0x6c87b5); // turn-up
      b.round(0.23, 0.12, 0.34, 0.05, 0, -0.32, 0.045, SHOE);
      b.round(0.255, 0.07, 0.37, 0.025, 0, -0.368, 0.05, SOLE);
      b.box(0.11, 0.015, 0.1, 0, -0.254, 0.09, SOLE, { rx: 0.18 });
    });
    return { thigh, knee };
  });

  const arms = [-0.365, 0.365].map((x) => {
    const shoulder = part(torso, x, 0.53, 0, () => b.round(0.18, 0.34, 0.21, 0.08, 0, -0.12, 0, HOODIE, { ao: 0.86 }));
    shoulder.rotation.z = Math.sign(x) * 0.08;
    const elbow = part(shoulder, 0, -0.27, 0, () => {
      b.round(0.165, 0.24, 0.19, 0.06, 0, -0.09, 0, HOODIE, { ao: 0.85 });
      b.round(0.175, 0.065, 0.2, 0.025, 0, -0.2, 0, HOODIE_DARK);
      b.round(0.13, 0.14, 0.15, 0.055, 0, -0.29, 0.005, SKIN);
    });
    return { shoulder, elbow };
  });

  const tool = (draw) => {
    const group = part(arms[0].elbow, 0, -0.29, 0.03, () => {
      b.cyl(0.03, 0.036, 0.68, 6, 0, 0, 0.27, 0xb98259, { rx: Math.PI / 2 });
      b.cyl(0.042, 0.042, 0.18, 6, 0, 0, 0.02, 0x2c2d40, { rx: Math.PI / 2 });
      draw();
    });
    group.visible = false;
    return group;
  };
  const tools = {
    axe: tool(() => {
      b.box(0.07, 0.26, 0.15, 0, -0.1, 0.54, 0xe56a55, { bucket: 'metal' });
      b.box(0.045, 0.3, 0.1, 0, -0.24, 0.55, 0xe4e8ee, { bucket: 'metal' });
      b.box(0.08, 0.1, 0.12, 0, 0.06, 0.54, 0x4a4d61, { bucket: 'metal' });
    }),
    pickaxe: tool(() => {
      b.box(0.1, 0.13, 0.12, 0, 0, 0.6, 0xe9a63c, { bucket: 'metal' });
      for (const s of [-1, 1]) {
        b.box(0.07, 0.24, 0.08, 0, s * 0.16, 0.585, 0xaeb6c4, { bucket: 'metal', rx: -s * 0.18 });
        b.cone(0.042, 0.14, 4, 0, s * 0.33, 0.54, 0xe4e8ee, { bucket: 'metal', rx: s > 0 ? -0.35 : Math.PI + 0.35 });
      }
    }),
  };

  // Soft contact shadow, so the feet always read as grounded.
  b.decal(1.15, 1.15, 0, 0.022, 0, 0x090714, 'ao:round');
  b.decal(0.7, 0.7, 0, 0.024, 0, 0x090714, 'ao:round');
  root.add(b.build(materials.shared));

  return { root, body, torso, head, legs, arms, tools };
}

export function createPlayer(grid, materials, start = SPAWN) {
  const { root, body, torso, head, legs, arms, tools } = buildModel(materials);
  root.position.set(start.x, heightAt(start.x, start.z), start.z);
  root.scale.setScalar(SCALE);

  let path = [];
  let onArrive = null;
  let action = null; // 'axe' | 'pickaxe' while gathering
  let heading = Math.PI / 5;
  let stride = 0;
  let gait = 0; // 0 standing, 1 walking
  let clock = 0;
  root.rotation.y = heading;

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
    // Step up and down the curbs.
    root.position.y += (heightAt(root.position.x, root.position.z) - root.position.y) * Math.min(1, dt * 16);

    // Shortest-way turn toward the heading.
    const turn = Math.atan2(Math.sin(heading - root.rotation.y), Math.cos(heading - root.rotation.y));
    root.rotation.y += turn * Math.min(1, dt * 14);

    clock += dt;
    if (moving) stride += dt * 11;
    gait += ((moving ? 1 : 0) - gait) * Math.min(1, dt * 12);
    const wave = Math.sin(stride);
    const breath = Math.sin(clock * 2.3);

    legs.forEach(({ thigh, knee }, k) => {
      const side = k ? -1 : 1;
      thigh.rotation.x = wave * side * 0.65 * gait;
      knee.rotation.x = Math.max(0, Math.cos(stride) * -side) * 1.05 * gait;
    });
    arms.forEach(({ shoulder, elbow }, k) => {
      const side = k ? 1 : -1;
      shoulder.rotation.x = wave * side * 0.6 * gait + breath * 0.03 * (1 - gait);
      elbow.rotation.x = -0.12 - 0.5 * gait;
    });
    body.position.y = Math.abs(Math.cos(stride)) * 0.075 * gait + (breath - 1) * 0.008 * (1 - gait);
    torso.rotation.x = 0.08 * gait;
    torso.rotation.y = wave * 0.09 * gait;
    torso.scale.y = 1 + breath * 0.012 * (1 - gait);
    head.rotation.x = -0.04 * gait + breath * 0.015;
    head.rotation.y = -torso.rotation.y + Math.sin(clock * 0.55) ** 3 * 0.35 * (1 - gait) * (action ? 0 : 1);

    if (action) {
      const t = (clock % 0.8) / 0.8;
      const lift = t < 0.65 ? t / 0.65 : 1 - (t - 0.65) / 0.35; // slow raise, quick strike
      arms[0].shoulder.rotation.x = -0.45 - lift * 1.9;
      arms[0].elbow.rotation.x = -0.15 - lift * 0.45;
      arms[1].shoulder.rotation.x = -0.45 - lift * 1.1;
      arms[1].elbow.rotation.x = -0.5;
      torso.rotation.x = (1 - lift) * 0.28 - 0.06;
      torso.rotation.y = lift * 0.2;
      legs[0].thigh.rotation.x = -0.25;
      legs[1].thigh.rotation.x = 0.2;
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
