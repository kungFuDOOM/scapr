// The player: a rigged glTF character, path following, animation, fitness sprint
// scaling, vehicle visibility toggling, and 3D boutique head accessories.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { createCharacterModel, findNode, gaitPace, trace, MODELS } from './character-model.js';
import { DEFAULT_APPEARANCE } from './character.js';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';
import { slideMove } from './movement.js';

const SPEED = 4.2;
const FADE = 0.2;
const SWING = 0.8;
const IMPACT = 0.75;
const MAX_WALK_RATE = 1.9;
const TOOL_SCALE = 1.22;

function withUv(geometry) {
  const uv = new Float32Array(geometry.attributes.position.count * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

const hull = (points) => withUv(new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))));
const both = (points) => points.flatMap(([x, y, z]) => (x ? [[x, y, z], [-x, y, z]] : [[x, y, z]]));
const IRON = { bucket: 'metal' };

function buildTool(materials, head) {
  const WOOD = 0x8f6c48;
  const WRAP = 0x4f3d2e;
  const b = createBatch({ graded: false });
  const wedge = (points, hex) => b.add(hull(points), 0, 0, 0, hex, { jitter: 0.07, ...IRON });
  b.cyl(0.019, 0.022, 0.52, 6, 0, 0, 0.17, WOOD, { rx: Math.PI / 2 });
  b.cyl(0.027, 0.027, 0.1, 6, 0, 0, 0, WRAP, { rx: Math.PI / 2 });
  b.cyl(0.029, 0.024, 0.035, 6, 0, 0, -0.095, WRAP, { rx: Math.PI / 2 });
  head(wedge);
  return b.build(materials.shared);
}

const buildHatchet = (materials) => buildTool(materials, (wedge) => {
  wedge(both([[0.024, 0.055, 0.352], [0.024, 0.055, 0.418], [0.028, -0.035, 0.346], [0.028, -0.035, 0.422]]), 0x575b63);
  wedge(both([[0.019, -0.025, 0.35], [0.019, -0.025, 0.418], [0.009, -0.15, 0.3], [0.008, -0.138, 0.452], [0.009, -0.162, 0.39]]), 0x7d828b);
  wedge([[0.01, -0.148, 0.299], [-0.01, -0.148, 0.299], [0, -0.19, 0.29], [0, -0.205, 0.39], [0.01, -0.16, 0.39], [-0.01, -0.16, 0.39], [0, -0.17, 0.462], [0.009, -0.136, 0.453], [-0.009, -0.136, 0.453]], 0xcfd3d6);
});

const buildPickaxe = (materials) => buildTool(materials, (wedge) => {
  wedge(both([[0.028, 0.045, 0.358], [0.028, 0.045, 0.432], [0.028, -0.045, 0.358], [0.028, -0.045, 0.432]]), 0x575b63);
  for (const s of [-1, 1]) {
    const m = (points) => points.map(([x, y, z]) => [x, s * y, z]);
    wedge(m(both([[0.021, 0.035, 0.365], [0.021, 0.035, 0.425], [0.012, 0.15, 0.352], [0.012, 0.15, 0.398]])), 0x7d828b);
    wedge(m(both([[0.012, 0.145, 0.352], [0.012, 0.145, 0.398], [0, 0.255, 0.318]])), 0xcfd3d6);
  }
});

function buildRod(materials) {
  const b = createBatch({ graded: false });
  const LIFT = 0.38;
  const tipY = Math.sin(LIFT) * 1.3;
  const tipZ = Math.cos(LIFT) * 1.3;
  b.cyl(0.011, 0.024, 1.3, 6, 0, tipY / 2, tipZ / 2, 0xc58a4c, { rx: Math.PI / 2 - LIFT });
  b.cyl(0.029, 0.029, 0.14, 6, 0, 0, 0, 0x3a3d52, { rx: Math.PI / 2 - LIFT });
  b.cyl(0.05, 0.05, 0.035, 8, 0, -0.025, 0.13, 0xcfd3d6, { rz: Math.PI / 2, ...IRON });
  b.cyl(0.004, 0.004, 1.05, 3, 0, tipY - 0.525, tipZ, 0xe8f4ff);
  b.ico(0.04, 0, 0, tipY - 1.05, tipZ, 0xff6f5c);
  return b.build(materials.shared);
}

function buildNet(materials) {
  const b = createBatch({ graded: false });
  b.cyl(0.018, 0.022, 0.8, 6, 0, 0, 0.3, 0x8f6c48, { rx: Math.PI / 2 });
  b.add(new THREE.TorusGeometry(0.2, 0.018, 5, 12), 0, 0, 0.9, 0xcfd3d6, { rx: Math.PI / 2, ...IRON });
  for (const k of [-0.12, -0.04, 0.04, 0.12]) {
    b.box(0.008, 0.008, 0.34, k, -0.07, 0.9, 0x9fd8cc);
    b.box(0.34, 0.008, 0.008, 0, -0.07, 0.9 + k, 0x9fd8cc);
  }
  return b.build(materials.shared);
}

const SWUNG = new Set(['axe', 'pickaxe']);

export function buildBlobShadow(materials) {
  const b = createBatch({ graded: false });
  b.decal(0.9, 0.9, 0, 0.012, 0, 0x090714, 'ao:round');
  b.decal(0.5, 0.5, 0, 0.0135, 0, 0x090714, 'ao:round');
  return b.build(materials.shared);
}

function grip(model, tool) {
  model.updateMatrixWorld(true);
  const hand = findNode(model, 'MiddleHand.R');
  const inHand = (name) => hand.worldToLocal(findNode(model, name).getWorldPosition(new THREE.Vector3()));
  const knuckles = inHand('Fingers.R');
  const along = knuckles.clone().normalize();
  const thumb = inHand('Thumb1.R');
  thumb.addScaledVector(along, -thumb.dot(along)).normalize();
  const down = along.clone().negate();
  tool.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(down.clone().cross(thumb), down, thumb));
  tool.position.copy(knuckles).multiplyScalar(0.5);
  tool.scale.setScalar(TOOL_SCALE / hand.getWorldScale(new THREE.Vector3()).x);
  tool.visible = false;
  hand.add(tool);
}

function createRig({ model, mixer, clip }, tools) {
  mixer.stopAllAction();

  let gait = clip('Walk');
  let rate = SPEED / gaitPace(model, mixer, gait, 0.55);
  if (rate > MAX_WALK_RATE) {
    gait = clip('Run');
    rate = SPEED / gaitPace(model, mixer, gait, 0.4);
  }

  const hand = findNode(model, 'MiddleHand.R');
  const strikeAt = (swing) => {
    const points = trace(model, mixer, swing, hand);
    const speeds = points.slice(1).map((p, i) => p.distanceTo(points[i]));
    const fastest = speeds.indexOf(Math.max(...speeds));
    return ((fastest + 2) / points.length) * swing.duration;
  };
  const swing = clip('SwordSlash');
  const strike = strikeAt(swing);

  Object.values(tools).forEach((tool) => grip(model, tool));

  const actions = {
    idle: mixer.clipAction(clip('Idle')),
    move: mixer.clipAction(gait),
    swing: mixer.clipAction(swing),
  };
  for (const action of Object.values(actions)) action.play().setEffectiveWeight(0);
  actions.idle.setEffectiveWeight(1);
  actions.move.timeScale = rate;
  actions.swing.timeScale = 0;
  const weights = { idle: 1, move: 0, swing: 0 };
  mixer.update(0);
  const states = Object.keys(weights);
  const held = Object.entries(tools);

  return function animate(dt, moving, tool, swingClock, speedScale = 1) {
    actions.move.timeScale = rate * speedScale;
    const state = moving ? 'move' : SWUNG.has(tool) ? 'swing' : 'idle';
    if (state === 'move' && weights.move === 0) actions.move.time = 0;
    let total = 0;
    for (let k = 0; k < states.length; k++) {
      const name = states[k];
      weights[name] = THREE.MathUtils.clamp(weights[name] + (name === state ? dt : -dt) / FADE, 0, 1);
      total += weights[name];
    }
    for (let k = 0; k < states.length; k++) actions[states[k]].setEffectiveWeight(weights[states[k]] / total);
    if (tool) {
      const t = strike + ((swingClock - IMPACT) / SWING) * swing.duration;
      actions.swing.time = THREE.MathUtils.euclideanModulo(t, swing.duration);
    }
    for (let k = 0; k < held.length; k++) held[k][1].visible = held[k][0] === tool;
    mixer.update(dt);
  };
}

function buildAccessoryMesh(hat, colorHex, materials) {
  if (!hat || hat === 'none') return null;
  const hex = typeof colorHex === 'string' ? parseInt(colorHex.replace('#', ''), 16) : (colorHex ?? 0x3ecfb6);
  const b = createBatch({ graded: false });
  if (hat === 'cap' || hat === 'crown_cap') {
    b.cyl(0.145, 0.155, 0.09, 10, 0, 0.05, 0, hex);
    b.box(0.22, 0.025, 0.16, 0, 0.015, 0.12, hex);
    if (hat === 'crown_cap') b.box(0.16, 0.03, 0.03, 0, 0.095, 0.12, 0xffd27a, { bucket: 'metal' });
  } else if (hat === 'beanie') {
    b.cyl(0.135, 0.155, 0.13, 10, 0, 0.06, 0, hex);
    b.ico(0.045, 0, 0, 0.14, 0, 0xf2ede4);
  } else if (hat === 'shades' || hat === 'visor') {
    b.box(0.27, 0.065, 0.07, 0, -0.04, 0.14, hex, { bucket: 'metal' });
  } else if (hat === 'helmet') {
    b.cyl(0.165, 0.175, 0.16, 12, 0, 0.04, 0, hex, { bucket: 'metal' });
    b.box(0.24, 0.07, 0.05, 0, 0.01, 0.15, 0x1e293b, { bucket: 'metal' });
  }
  return b.build(materials.shared, { receive: false });
}

export function createPlayer(grid, materials, start = SPAWN, appearance = DEFAULT_APPEARANCE) {
  const root = new THREE.Group();
  root.position.set(start.x, heightAt(start.x, start.z), start.z);
  root.add(buildBlobShadow(materials));

  const tools = {
    axe: buildHatchet(materials), pickaxe: buildPickaxe(materials), rod: buildRod(materials), net: buildNet(materials),
  };
  let character = null;
  let animate = null;
  let latest = 0;
  let path = [];
  let onArrive = null;
  let onCancel = null;
  let action = null;
  let heading = Math.PI / 5;
  let clock = 0;
  let slip = 0;
  let speedScale = 1;
  let walkListener = null;
  let accessory = null;
  let currentHat = { hat: null, color: null };
  const steer = { x: 0, z: 0, active: false }; // a held key or thumb stick, in world space
  let solidAt = null; // extra obstacles (parked cars) that the grid does not hold
  const open = (x, z) => grid.walkableAt(x, z) && !solidAt?.(x, z);
  root.rotation.y = heading;

  function attachAccessory() {
    if (accessory) {
      accessory.parent?.remove(accessory);
      accessory = null;
    }
    if (!currentHat.hat || currentHat.hat === 'none') return;
    accessory = buildAccessoryMesh(currentHat.hat, currentHat.color, materials);
    if (!accessory) return;
    if (character?.model) {
      const head = findNode(character.model, 'Head');
      if (head) {
        const s = 1 / head.getWorldScale(new THREE.Vector3()).x;
        accessory.scale.setScalar(s);
        accessory.position.set(0, 0.18 * s, 0);
        head.add(accessory);
        return;
      }
    }
    accessory.position.set(0, 1.65, 0);
    root.add(accessory);
  }

  async function setAppearance(next) {
    const wanted = { ...next };
    const ticket = ++latest;
    if (character?.gender === wanted.gender) {
      character.tint(wanted);
      return;
    }
    try {
      const fresh = await createCharacterModel(wanted);
      if (ticket !== latest) {
        fresh.dispose();
        return;
      }
      const rig = createRig(fresh, tools);
      character?.dispose();
      character = fresh;
      animate = rig;
      root.add(fresh.object);
      attachAccessory();
    } catch (error) {
      console.error('Could not set up the player model:', error);
    }
  }
  setAppearance(appearance);

  function setAccessory(hat, color) {
    currentHat = { hat, color };
    attachAccessory();
  }

  function setAction(tool) {
    slip = tool && tool === action ? THREE.MathUtils.euclideanModulo(clock + slip + SWING / 2, SWING) - SWING / 2 : 0;
    action = tool;
    clock = 0;
  }

  function follow(points, arrived = null, cancelled = null) {
    const dropped = onCancel;
    setAction(null);
    path = points.slice();
    onArrive = arrived;
    onCancel = cancelled;
    dropped?.();
  }

  function stop() {
    steer.active = false;
    follow([]);
  }

  /**
   * Walk by hand along (x, z), whose length up to 1 is the pace, until called
   * with zeroes. The first step drops any click-to-move path and its errand.
   */
  function steerBy(x, z) {
    const active = Boolean(x || z);
    if (active && (path.length || onArrive || action)) follow([]);
    steer.x = x;
    steer.z = z;
    steer.active = active;
  }

  const face = (x, z) => { heading = Math.atan2(x - root.position.x, z - root.position.z); };

  function warp(x, z) {
    stop();
    root.position.set(x, heightAt(x, z), z);
  }

  function snap(x, z) {
    root.position.set(x, heightAt(x, z), z);
  }

  function setVisible(visible) {
    root.visible = Boolean(visible);
  }

  function setSpeedScale(scale) {
    speedScale = Math.max(0.7, Math.min(1.6, scale || 1));
  }

  function onWalkDistance(fn) {
    walkListener = fn;
  }

  function update(dt) {
    let step = SPEED * speedScale * dt;
    let moving = path.length > 0;
    let moved = 0;
    let pace = 1;
    if (steer.active) {
      const { x, z } = root.position;
      pace = Math.min(1, Math.hypot(steer.x, steer.z));
      const next = slideMove(x, z, steer.x * step, steer.z * step, open);
      root.position.x = next.x;
      root.position.z = next.z;
      moved = next.moved;
      // Face where the feet go along a wall, or the wall itself when stuck.
      if (moved > step * 0.2) face(next.x + (next.x - x), next.z + (next.z - z));
      else face(next.x + steer.x, next.z + steer.z);
      moving = moved > step * 0.08;
    }
    while (path.length && step > 0) {
      const next = path[0];
      const dx = next.x - root.position.x;
      const dz = next.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1e-4) face(next.x, next.z);
      if (dist <= step) {
        root.position.x = next.x;
        root.position.z = next.z;
        moved += dist;
        step -= dist;
        path.shift();
      } else {
        root.position.x += (dx / dist) * step;
        root.position.z += (dz / dist) * step;
        moved += step;
        step = 0;
      }
    }
    if (moved > 0) walkListener?.(moved);
    if (!path.length && onArrive) {
      const done = onArrive;
      onArrive = onCancel = null;
      done();
    }
    root.position.y += (heightAt(root.position.x, root.position.z) - root.position.y) * Math.min(1, dt * 16);

    const turn = Math.atan2(Math.sin(heading - root.rotation.y), Math.cos(heading - root.rotation.y));
    root.rotation.y += turn * Math.min(1, dt * 14);

    clock += dt;
    slip *= Math.exp(-dt * 10);
    animate?.(dt, moving, action, clock + slip, speedScale * Math.max(0.6, pace));
  }

  return {
    object: root,
    position: root.position,
    follow,
    stop,
    steerBy,
    setObstacles(test) { solidAt = test; },
    warp,
    snap,
    face,
    setAction,
    setAppearance,
    setAccessory,
    setVisible,
    setSpeedScale,
    onWalkDistance,
    update,
    get heading() { return heading; },
    get height() { return (character ?? MODELS[appearance.gender]).height; },
    get moving() { return path.length > 0 || steer.active; },
    get steering() { return steer.active; },
    get action() { return action; },
  };
}
