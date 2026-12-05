// The player: a rigged glTF character, path following and animation.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { createCharacterModel, findNode, MODELS } from './character-model.js';
import { DEFAULT_APPEARANCE } from './character.js';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';

const SPEED = 4.2;
const FADE = 0.2; // seconds to blend between animations
const SWING = 0.8; // seconds per chop; gather/system.js counts strikes at the same pace
const IMPACT = 0.75; // seconds into each swing at which the blow lands
const MAX_WALK_RATE = 1.9; // any faster and the walk turns frantic, so run instead
const TOOL_SCALE = 1.22; // makes the hatchet about 0.7 long

/** The batcher merges these with built-in primitives, which all carry UVs. */
function withUv(geometry) {
  const uv = new Float32Array(geometry.attributes.position.count * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/** Angular solid spanning a handful of corner points. */
const hull = (points) => withUv(new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))));

/** Mirror points with x > 0 to the other side, keeping those on the centre line. */
const both = (points) => points.flatMap(([x, y, z]) => (x ? [[x, y, z], [-x, y, z]] : [[x, y, z]]));

const IRON = { bucket: 'metal' };

/**
 * A hand tool with its grip at the origin: the haft runs along +z and the
 * working end hangs toward -y. `head` adds the iron parts.
 */
function buildTool(materials, head) {
  const WOOD = 0x8f6c48;
  const WRAP = 0x4f3d2e;
  const b = createBatch();
  const wedge = (points, hex) => b.add(hull(points), 0, 0, 0, hex, { jitter: 0.07, ...IRON });
  b.cyl(0.019, 0.022, 0.52, 6, 0, 0, 0.17, WOOD, { rx: Math.PI / 2 });
  b.cyl(0.027, 0.027, 0.1, 6, 0, 0, 0, WRAP, { rx: Math.PI / 2 });
  b.cyl(0.029, 0.024, 0.035, 6, 0, 0, -0.095, WRAP, { rx: Math.PI / 2 });
  head(wedge);
  return b.build(materials.shared);
}

/** Short poll behind the eye, bearded blade, pale honed edge. */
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

/** A long rod with its line hanging from the tip. */
function buildRod(materials) {
  const b = createBatch();
  const LIFT = 0.38; // radians above level
  const tipY = Math.sin(LIFT) * 1.3;
  const tipZ = Math.cos(LIFT) * 1.3;
  b.cyl(0.011, 0.024, 1.3, 6, 0, tipY / 2, tipZ / 2, 0xc58a4c, { rx: Math.PI / 2 - LIFT });
  b.cyl(0.029, 0.029, 0.14, 6, 0, 0, 0, 0x3a3d52, { rx: Math.PI / 2 - LIFT });
  b.cyl(0.05, 0.05, 0.035, 8, 0, -0.025, 0.13, 0xcfd3d6, { rz: Math.PI / 2, ...IRON });
  b.cyl(0.004, 0.004, 1.05, 3, 0, tipY - 0.525, tipZ, 0xe8f4ff);
  b.ico(0.04, 0, 0, tipY - 1.05, tipZ, 0xff6f5c);
  return b.build(materials.shared);
}

/** A hoop net on a short pole. */
function buildNet(materials) {
  const b = createBatch();
  b.cyl(0.018, 0.022, 0.8, 6, 0, 0, 0.3, 0x8f6c48, { rx: Math.PI / 2 });
  b.add(new THREE.TorusGeometry(0.2, 0.018, 5, 12), 0, 0, 0.9, 0xcfd3d6, { rx: Math.PI / 2, ...IRON });
  for (const k of [-0.12, -0.04, 0.04, 0.12]) {
    b.box(0.008, 0.008, 0.34, k, -0.07, 0.9, 0x9fd8cc);
    b.box(0.34, 0.008, 0.008, 0, -0.07, 0.9 + k, 0x9fd8cc);
  }
  return b.build(materials.shared);
}

/** Tools worked with an overhead swing; the others are simply held out. */
const SWUNG = new Set(['axe', 'pickaxe']);

/** Soft contact shadow, so the feet always read as grounded. */
function buildBlobShadow(materials) {
  const b = createBatch();
  b.decal(0.9, 0.9, 0, 0.012, 0, 0x090714, 'ao:round');
  b.decal(0.5, 0.5, 0, 0.0135, 0, 0x090714, 'ao:round');
  return b.build(materials.shared);
}

/** World positions of `node` at even steps through `clip`. */
function trace(model, mixer, clip, node, steps = 48) {
  const action = mixer.clipAction(clip).play();
  const points = [];
  for (let i = 0; i < steps; i++) {
    action.time = (i / steps) * clip.duration;
    mixer.update(0);
    model.updateMatrixWorld(true);
    points.push(node.getWorldPosition(new THREE.Vector3()));
  }
  action.stop();
  return points;
}

/** Put a tool in the right fist: haft out past the thumb, blade past the knuckles. */
function grip(model, tool) {
  model.updateMatrixWorld(true);
  const hand = findNode(model, 'MiddleHand.R');
  const inHand = (name) => hand.worldToLocal(findNode(model, name).getWorldPosition(new THREE.Vector3()));
  const knuckles = inHand('Fingers.R');
  const along = knuckles.clone().normalize();
  const thumb = inHand('Thumb1.R');
  thumb.addScaledVector(along, -thumb.dot(along)).normalize(); // square to the fingers
  const down = along.clone().negate(); // the tool's +y
  tool.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(down.clone().cross(thumb), down, thumb));
  tool.position.copy(knuckles).multiplyScalar(0.5);
  tool.scale.setScalar(TOOL_SCALE / hand.getWorldScale(new THREE.Vector3()).x); // bones carry the rig's scale
  tool.visible = false;
  hand.add(tool); // moves it out of any previous hand
}

/**
 * Fit a freshly built character for play: measure its gait and swing, hand it
 * the tools. Returns `animate(dt, state)`.
 */
function createRig({ model, mixer, clip }, tools) {
  mixer.stopAllAction(); // measurements need one clip at a time

  /** Ground speed a gait clip was drawn for: the foot's reach over its time planted. */
  const foot = findNode(model, 'Foot.L');
  const pace = (gait, planted) => {
    const z = trace(model, mixer, gait, foot).map((p) => p.z);
    return (Math.max(...z) - Math.min(...z)) / (gait.duration * planted);
  };
  let gait = clip('Walk');
  let rate = SPEED / pace(gait, 0.55);
  if (rate > MAX_WALK_RATE) {
    gait = clip('Run');
    rate = SPEED / pace(gait, 0.4);
  }

  /** Where in a swing clip the blow lands: just after the hand moves fastest. */
  const hand = findNode(model, 'MiddleHand.R');
  const strikeAt = (swing) => {
    const points = trace(model, mixer, swing, hand);
    // No wrap-around step: a clip that ends away from its first pose would win.
    const speeds = points.slice(1).map((p, i) => p.distanceTo(points[i]));
    const fastest = speeds.indexOf(Math.max(...speeds));
    return ((fastest + 2) / points.length) * swing.duration;
  };
  const swing = clip('SwordSlash'); // the overhand chop serves for mining too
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
  actions.swing.timeScale = 0; // scrubbed by hand, to stay in step with gather/system.js
  const weights = { idle: 1, move: 0, swing: 0 };
  mixer.update(0);

  return function animate(dt, { moving, tool, swingClock }) {
    const state = moving ? 'move' : SWUNG.has(tool) ? 'swing' : 'idle';
    if (state === 'move' && weights.move === 0) actions.move.time = 0;
    let total = 0;
    for (const name in weights) {
      weights[name] = THREE.MathUtils.clamp(weights[name] + (name === state ? dt : -dt) / FADE, 0, 1);
      total += weights[name];
    }
    // Weights must sum to one, or the bind pose bleeds into the blend.
    for (const name in weights) actions[name].setEffectiveWeight(weights[name] / total);
    if (tool) {
      const t = strike + ((swingClock - IMPACT) / SWING) * swing.duration;
      actions.swing.time = THREE.MathUtils.euclideanModulo(t, swing.duration);
    }
    for (const [name, mesh] of Object.entries(tools)) mesh.visible = name === tool;
    mixer.update(dt);
  };
}

export function createPlayer(grid, materials, start = SPAWN, appearance = DEFAULT_APPEARANCE) {
  // Usable at once: the character joins this group when it has loaded.
  const root = new THREE.Group();
  root.position.set(start.x, heightAt(start.x, start.z), start.z);
  root.add(buildBlobShadow(materials));

  // One set of tools, passed from hand to hand when the character is swapped.
  const tools = {
    axe: buildHatchet(materials), pickaxe: buildPickaxe(materials), rod: buildRod(materials), net: buildNet(materials),
  };
  let character = null;
  let animate = null;
  let latest = 0; // so that only the newest requested appearance is applied
  let path = [];
  let onArrive = null;
  let action = null; // 'axe' | 'pickaxe' | 'rod' | 'net' while gathering
  let heading = Math.PI / 5;
  let clock = 0; // seconds since the current swing rhythm began
  let slip = 0; // leftover swing phase, eased out after the rhythm restarts
  root.rotation.y = heading;

  /** Dress the player. Recolours in place, or swaps models once the new one has loaded. */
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
      const rig = createRig(fresh, tools); // takes the tools before the old model goes
      character?.dispose();
      character = fresh;
      animate = rig;
      root.add(fresh.object);
    } catch (error) {
      console.error('Could not set up the player model:', error);
    }
  }
  setAppearance(appearance);

  function setAction(tool) {
    // Restarting the same swing shouldn't make the arm jump.
    slip = tool && tool === action ? THREE.MathUtils.euclideanModulo(clock + slip + SWING / 2, SWING) - SWING / 2 : 0;
    action = tool;
    clock = 0;
  }

  function follow(points, arrived = null) {
    setAction(null);
    path = points.slice();
    onArrive = arrived;
  }

  const face = (x, z) => { heading = Math.atan2(x - root.position.x, z - root.position.z); };

  /** Jump straight to (x, z), dropping any path or action. */
  function warp(x, z) {
    follow([]);
    root.position.set(x, heightAt(x, z), z);
  }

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
    slip *= Math.exp(-dt * 10);
    animate?.(dt, { moving, tool: action, swingClock: clock + slip });
  }

  return {
    object: root,
    position: root.position,
    follow,
    warp,
    face,
    setAction,
    setAppearance,
    update,
    get height() { return (character ?? MODELS[appearance.gender]).height; },
    get moving() { return path.length > 0; },
    get action() { return action; },
  };
}
