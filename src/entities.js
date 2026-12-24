// Everything in the world that can be pointed at, behind one interface:
//   { id, kind, name, examine, actions: [{ id, verb, run? }], defaultAction,
//     position: { x, y, z }, hits }
// `name`, `examine`, `actions` and `position` may be getters. `hits` are
// invisible pick volumes, never added to the scene.
import * as THREE from 'three';
import { SPOT_AIM } from './world/spots.js';
import { LANDMARKS } from './world/landmarks.js';
import { LANDMARK_EXAMINE, NODE_EXAMINE } from './examine.js';

const geometry = new THREE.BoxGeometry(1, 1, 1);
const material = new THREE.MeshBasicMaterial();

function volume([x0, y0, z0, x1, y1, z1]) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.scale.set(x1 - x0, y1 - y0, z1 - z0);
  mesh.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  mesh.updateMatrixWorld(true);
  mesh.userData.box = new THREE.Box3(new THREE.Vector3(x0, y0, z0), new THREE.Vector3(x1, y1, z1));
  return mesh;
}

export function createEntities() {
  const list = [];
  const byId = new Map();
  const hits = [];
  const moving = []; // entities whose volume follows their position
  const handlers = new Map();

  /**
   * Register `spec` as an entity and return it. Give it pick volumes as `hits`
   * (meshes of your own), `boxes` (fixed volumes) or `size: [width, height]` (a
   * box standing at `position`, which may move: NPCs). `actions` defaults to
   * none and `defaultAction` to the first action.
   */
  function add(spec) {
    if (byId.has(spec.id)) remove(spec.id);
    const entity = spec;
    if (!('actions' in entity)) entity.actions = [];
    if (!('defaultAction' in entity)) {
      Object.defineProperty(entity, 'defaultAction', { enumerable: true, get: () => entity.actions[0]?.id ?? null });
    }
    if (!entity.hits && entity.boxes) entity.hits = entity.boxes.map(volume);
    if (!entity.position && entity.hits) {
      const { x, y, z } = entity.hits[0].position;
      entity.position = { x, y, z };
    }
    if (!entity.hits) {
      const [w, h] = entity.size ?? [1, 2];
      entity.hits = [volume([0, 0, 0, w, h, w])];
      moving.push(entity);
    }
    for (const hit of entity.hits) {
      hit.userData.entity = entity;
      hits.push(hit);
    }
    list.push(entity);
    byId.set(entity.id, entity);
    return entity;
  }

  function remove(id) {
    const entity = byId.get(id);
    if (!entity) return false;
    byId.delete(id);
    list.splice(list.indexOf(entity), 1);
    for (const hit of entity.hits) hits.splice(hits.indexOf(hit), 1);
    const k = moving.indexOf(entity);
    if (k >= 0) moving.splice(k, 1);
    return true;
  }

  /** Bring moving volumes up to date; call before testing a ray against `hits`. */
  function sync() {
    for (const { hits: [hit], position } of moving) {
      hit.position.set(position.x, (position.y ?? 0) + hit.scale.y / 2, position.z);
      hit.updateMatrixWorld(true);
      (hit.userData.box ??= new THREE.Box3()).setFromObject(hit);
    }
  }

  /** What to do for actions with this id that carry no `run` of their own. */
  const handle = (actionId, fn) => handlers.set(actionId, fn);

  /** Carry out one of an entity's actions; false if it does not offer it now. */
  function perform(entity, actionId) {
    const action = entity.actions.find((a) => a.id === actionId);
    const run = action?.run ?? handlers.get(actionId);
    if (!action || !run) return false;
    run(entity, action);
    return true;
  }

  return { list, hits, add, remove, get: (id) => byId.get(id) ?? null, sync, handle, perform };
}

// ---------------------------------------------------------------- gathering nodes

const COMMANDS = { tree: 'Chop down', rock: 'Mine', fishing: 'Fish' };
const TITLES = { oak: 'Oak tree' }; // where the node type's name is too short alone
const SPENT = {
  tree: (name) => `${name} stump`,
  rock: (name) => `Spent ${name.toLowerCase()}`,
  fishing: () => 'Quiet water',
};

/** One entity per gathering node, sharing its id. `entity.node` is the node. */
export function registerNodes(entities, nodes) {
  for (const node of nodes) {
    const { type, def } = node;
    const title = TITLES[type] ?? def.name;
    const actions = [{ id: 'gather', verb: COMMANDS[def.group] }];
    entities.add({
      id: node.id,
      kind: def.group,
      node,
      hits: [node.hit],
      get name() { return node.depleted ? SPENT[def.group](title) : title; },
      get examine() { return NODE_EXAMINE[type][node.depleted ? 1 : 0]; },
      get actions() { return node.depleted ? [] : actions; },
      get position() {
        const low = node.depleted && def.group !== 'fishing'; // stump or rubble
        return { x: node.x, y: (node.y ?? 0) + (low ? 0.3 : SPOT_AIM[type]), z: node.z };
      },
    });
  }
}

export function registerLandmarks(entities) {
  for (const data of LANDMARKS) entities.add({ ...data, examine: LANDMARK_EXAMINE[data.id] });
}
