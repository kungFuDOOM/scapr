// The bare character: loads the rigged glTF models (once each) and builds
// tinted, animated instances for the game and the creator preview.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js';

// Heights are in world units. The shop doors top out at about 1.84, car roofs at about 1.25.
export const MODELS = {
  guy: { file: 'player.glb', height: 1.6 },
  woman: { file: 'woman.glb', height: 1.52 },
};

// Dusk lighting pulls skin darker and ruddier, so it is set a touch light:
// #f6cbaa on the model lands near #e8b796 on screen. Every skin tone gets the
// same per-channel lift.
const SKIN_LIFT = [0xf6 / 0xe8, 0xcb / 0xb7, 0xaa / 0x96];

function duskSkin(hex) {
  const channels = SKIN_LIFT.map((lift, i) => {
    const value = parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
    return Math.min(255, Math.round(value * lift)).toString(16).padStart(2, '0');
  });
  return `#${channels.join('')}`;
}

/** Material colours by name. Anything not listed (eyes, shoes, socks) keeps its own. */
const tintsFor = ({ skin, hair, shirt, pants }) => ({
  Skin: duskSkin(skin),
  Hair: hair,
  HairBase: hair,
  Shirt: shirt,
  Pants: pants,
});

const loads = new Map();

/** The parsed glTF for a gender, fetched on first use and then shared. */
function loadModel(gender) {
  if (!loads.has(gender)) {
    const url = `${import.meta.env.BASE_URL}models/${MODELS[gender].file}`;
    const load = new GLTFLoader().loadAsync(url).catch((error) => {
      loads.delete(gender); // try again next time
      throw new Error(`Could not load ${url}`, { cause: error });
    });
    loads.set(gender, load);
  }
  return loads.get(gender);
}

/** Find a node by name, ignoring the punctuation GLTFLoader strips or keeps. */
export function findNode(root, name) {
  const plain = (s) => s.replace(/[^a-z0-9]/gi, '').toLowerCase();
  let found = null;
  root.traverse((node) => {
    if (!found && plain(node.name) === plain(name)) found = node;
  });
  if (!found) throw new Error(`Character model has no node "${name}"`);
  return found;
}

/** World positions of `node` at even steps through `clip`. */
export function trace(model, mixer, clip, node, steps = 48) {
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

/**
 * Ground speed a gait clip was drawn for: the left foot's reach over the share of
 * the cycle it is planted. Stop other clips first.
 */
export function gaitPace(model, mixer, gait, planted) {
  const z = trace(model, mixer, gait, findNode(model, 'Foot.L')).map((p) => p.z);
  return (Math.max(...z) - Math.min(...z)) / (gait.duration * planted);
}

/** Match clips by suffix, so "HumanArmature|Man_Walk" answers to "Walk". */
function findClip(clips, name) {
  const clip = clips.find((c) => new RegExp(`(^|[|_])${name}$`, 'i').test(c.name));
  if (!clip) throw new Error(`Character model has no "${name}" animation`);
  return clip;
}

/** Scale to `height` and stand the feet on the ground, measured in the idle pose. */
function fitToGround(model, mixer, idle, height) {
  const action = mixer.clipAction(idle).play();
  mixer.update(0);
  model.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(model);
  action.stop();
  const scale = height / (box.max.y - box.min.y);
  model.scale.multiplyScalar(scale);
  model.position.y = -box.min.y * scale;
  model.updateMatrixWorld(true);
}

/**
 * Give an instance its own geometry and materials, so tints never leak between
 * instances and disposing one never touches the shared download.
 */
function restyle(model) {
  model.traverse((mesh) => {
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    if (mesh.isSkinnedMesh) mesh.frustumCulled = false; // bind-pose bounds don't follow the bones
    mesh.geometry = mesh.geometry.clone();
    const material = mesh.material.clone();
    material.flatShading = true;
    material.metalness = 0; // the export is faintly metallic, which reads muddy here
    material.roughness = 0.86;
    mesh.material = material;
  });
}

/**
 * Build a character from an appearance, playing its idle animation. `object`
 * stands on y = 0, faces +z and is sized in world units.
 */
export async function createCharacterModel(appearance) {
  const { gender } = appearance;
  const { height } = MODELS[gender];
  const gltf = await loadModel(gender);
  const model = cloneSkinned(gltf.scene);
  restyle(model);

  const mixer = new THREE.AnimationMixer(model);
  const clip = (name) => findClip(gltf.animations, name);
  fitToGround(model, mixer, clip('Idle'), height);
  mixer.clipAction(clip('Idle')).play();
  mixer.update(0);

  const object = new THREE.Group();
  object.add(model);

  /** Recolour in place. */
  function tint(next) {
    const colours = tintsFor(next);
    model.traverse((mesh) => {
      if (mesh.isMesh && mesh.material.name in colours) mesh.material.color.set(colours[mesh.material.name]);
    });
  }
  tint(appearance);

  function dispose() {
    mixer.stopAllAction();
    mixer.uncacheRoot(model);
    object.removeFromParent();
    model.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.geometry.dispose();
      mesh.material.dispose();
      mesh.skeleton?.dispose();
    });
  }

  return { object, model, mixer, clip, gender, height, tint, dispose, update: (dt) => mixer.update(dt) };
}
