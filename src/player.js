// The player: a rigged glTF character, path following and animation.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';

const MODEL_URL = `${import.meta.env.BASE_URL}models/player.glb`;
const SPEED = 4.2;
// World units. The shop doors top out at about 1.84, car roofs at about 1.25.
const HEIGHT = 1.6;
// Other materials keep their colour. Skin is set a touch light so it lands near #e8b796 at dusk.
const TINTS = { Shirt: 0x2c8f86, Pants: 0x4b6a9b, Skin: 0xf6cbaa };
const FADE = 0.2; // seconds to blend between animations
const SWING = 0.8; // seconds per chop; gather.js counts strikes at the same pace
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

/** Soft contact shadow, so the feet always read as grounded. */
function buildBlobShadow(materials) {
  const b = createBatch();
  b.decal(0.9, 0.9, 0, 0.012, 0, 0x090714, 'ao:round');
  b.decal(0.5, 0.5, 0, 0.0135, 0, 0x090714, 'ao:round');
  return b.build(materials.shared);
}

/** Find a node by name, ignoring the punctuation GLTFLoader strips or keeps. */
function findNode(root, name) {
  const plain = (s) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();
  let found = null;
  root.traverse((node) => {
    if (!found && plain(node.name) === plain(name)) found = node;
  });
  if (!found) throw new Error(`Player model has no node "${name}"`);
  return found;
}

/** Match clips by suffix, so "HumanArmature|Man_Walk" answers to "Walk". */
function findClip(clips, name) {
  const clip = clips.find((c) => new RegExp(`(^|[|_])${name}$`, 'i').test(c.name));
  if (!clip) throw new Error(`Player model has no "${name}" animation`);
  return clip;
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

/** Scale to HEIGHT and stand the feet on the ground, measured in the idle pose. */
function fitToGround(model, mixer, idle) {
  const action = mixer.clipAction(idle).play();
  mixer.update(0);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  action.stop();
  const scale = HEIGHT / (box.max.y - box.min.y);
  model.scale.multiplyScalar(scale);
  model.position.y = -box.min.y * scale;
  model.updateMatrixWorld(true);
}

function restyle(model) {
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    if (mesh.isSkinnedMesh) mesh.frustumCulled = false; // bind-pose bounds don't follow the bones
    const material = mesh.material.clone();
    if (material.name in TINTS) material.color.set(TINTS[material.name]);
    material.flatShading = true;
    material.metalness = 0; // the export is faintly metallic, which reads muddy here
    material.roughness = 0.86;
    mesh.material = material;
  });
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
  hand.add(tool);
}

/**
 * Prepare a loaded glTF. Returns `{ model, animate(dt, state) }`; the model
 * faces +z and is sized in world units.
 */
function createCharacter(gltf, materials) {
  const model = gltf.scene;
  const mixer = new THREE.AnimationMixer(model);
  const clip = (name) => findClip(gltf.animations, name);
  const idle = clip('Idle');
  restyle(model);
  fitToGround(model, mixer, idle);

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

  const tools = { axe: buildHatchet(materials), pickaxe: buildPickaxe(materials) };
  Object.values(tools).forEach((tool) => grip(model, tool));

  const actions = {
    idle: mixer.clipAction(idle),
    move: mixer.clipAction(gait),
    swing: mixer.clipAction(swing),
  };
  for (const action of Object.values(actions)) action.play().setEffectiveWeight(0);
  actions.idle.setEffectiveWeight(1);
  actions.move.timeScale = rate;
  actions.swing.timeScale = 0; // scrubbed by hand, to stay in step with gather.js
  const weights = { idle: 1, move: 0, swing: 0 };

  function animate(dt, { moving, tool, swingClock }) {
    const state = moving ? 'move' : tool ? 'swing' : 'idle';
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
  }

  return { model, animate };
}

export function createPlayer(grid, materials, start = SPAWN) {
  // Usable at once: the character joins this group when it has loaded.
  const root = new THREE.Group();
  root.position.set(start.x, heightAt(start.x, start.z), start.z);
  root.add(buildBlobShadow(materials));

  let character = null;
  let path = [];
  let onArrive = null;
  let action = null; // 'axe' | 'pickaxe' while gathering
  let heading = Math.PI / 5;
  let clock = 0; // seconds since the current swing rhythm began
  let slip = 0; // leftover swing phase, eased out after the rhythm restarts
  root.rotation.y = heading;

  new GLTFLoader().load(
    MODEL_URL,
    (gltf) => {
      try {
        character = createCharacter(gltf, materials);
        root.add(character.model);
      } catch (error) {
        console.error('Could not set up the player model:', error);
      }
    },
    undefined,
    (error) => console.error(`Could not load ${MODEL_URL}:`, error),
  );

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
    character?.animate(dt, { moving, tool: action, swingClock: clock + slip });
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
