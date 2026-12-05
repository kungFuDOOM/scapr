// The townsfolk: rigged characters who potter round their home tile, stop and
// face the player to talk, and cost nothing much when the player is far away.
import * as THREE from 'three';
import { createCharacterModel, gaitPace } from '../character-model.js';
import { NPC_EXAMINE } from '../examine.js';
import { log } from '../messages.js';
import { drawDistance } from '../settings.js';
import { buildBlobShadow } from '../player.js';
import { heightAt, onRoad } from '../world/layout.js';
import { NPCS } from './data.js';
import { dress } from './outfits.js';

const SPEED = 1.25;
const ACTIVE = 34; // tiles from the focus within which they move and animate
const NEAR = 18; // within this the skeleton is posed every frame
const FAR_STEP = 1 / 20; // seconds between poses beyond it
const BOUND = 2.5; // radius of the sphere tested against the view, with room to spare
const FADE = 0.25; // seconds to blend between standing and walking
const PAUSE = [1.8, 6]; // seconds between strolls

const between = ([lo, hi]) => lo + Math.random() * (hi - lo);

export function createNPCs({ world, player, marker }) {
  const { grid, materials, entities, scene } = world;
  const group = new THREE.Group();
  scene.add(group);
  let frozen = false;

  const list = NPCS.map((def) => {
    const home = grid.nearestWalkable(def.home.x, def.home.z);
    const root = new THREE.Group();
    root.position.set(home.x, heightAt(home.x, home.z), home.z);
    root.add(buildBlobShadow(materials));
    group.add(root);
    const npc = {
      id: def.id,
      def,
      name: def.name,
      home,
      root,
      position: root.position,
      path: [],
      wait: between(PAUSE),
      heading: 0.3,
      held: false, // the player is on the way over
      talking: false,
      character: null,
      walk: null,
      idle: null,
      stride: 0, // blend toward the walk clip, 0 to 1
      posing: 0, // seconds of animation not yet applied to the skeleton
      inView: true,
      get moving() { return npc.path.length > 0; },
    };
    root.rotation.y = npc.heading;
    load(npc);
    return npc;
  });

  async function load(npc) {
    try {
      const character = await createCharacterModel(npc.def.appearance);
      const { mixer, clip, model } = character;
      dress(character, npc.def.outfit, materials);
      mixer.stopAllAction(); // measure the walk alone
      const gait = clip('Walk');
      // measured with the model still unrotated, at the origin
      const rate = SPEED / gaitPace(model, mixer, gait, 0.55);
      npc.idle = mixer.clipAction(clip('Idle')).play();
      npc.walk = mixer.clipAction(gait).play();
      npc.walk.timeScale = rate;
      npc.walk.setEffectiveWeight(0);
      npc.idle.time = Math.random() * clip('Idle').duration; // not all breathing in step
      mixer.update(0);
      npc.character = character;
      npc.root.add(character.object);
    } catch (error) {
      console.error(`Could not set up ${npc.name}:`, error);
    }
  }

  const get = (id) => list.find((n) => n.id === id || n.id === `npc:${id}`) ?? null;

  const face = (npc, x, z) => { npc.heading = Math.atan2(x - npc.position.x, z - npc.position.z); };

  /**
   * Walk over to an NPC, who waits, then call `arrived`. Anything else the player
   * does on the way releases them.
   */
  function visit(npc, arrived) {
    const { path, reached } = grid.findPathAdjacent(player.position, npc.position);
    if (!reached) {
      log("You can't reach that.", 'warn');
      player.follow(path);
      return false;
    }
    marker.show(npc.position.x, npc.position.z, 'act');
    player.follow(path, () => {
      npc.held = false;
      player.face(npc.position.x, npc.position.z);
      face(npc, player.position.x, player.position.z);
      arrived();
    }, () => { npc.held = false; });
    npc.held = true; // after follow, which may release an earlier visit
    npc.path.length = 0;
    return true;
  }

  function setTalking(npc, talking) {
    npc.talking = talking;
    npc.path.length = 0;
    if (talking) face(npc, player.position.x, player.position.z);
    else npc.wait = between(PAUSE);
  }

  /** Set off for a nearby walkable tile, if the dice find a good one. */
  function stroll(npc) {
    const { home, def } = npc;
    const angle = Math.random() * Math.PI * 2;
    const reach = def.radius * (0.35 + Math.random() * 0.65);
    const x = Math.floor(home.x + Math.cos(angle) * reach) + 0.5;
    const z = Math.floor(home.z + Math.sin(angle) * reach) + 0.5;
    if (Math.hypot(x - home.x, z - home.z) > def.radius || !grid.walkableAt(x, z) || onRoad(x, z)) return;
    const { path, reached } = grid.findPath(npc.position, { x, z });
    // No long way round: that would take them far from home.
    if (!reached || path.some((p) => Math.hypot(p.x - home.x, p.z - home.z) > def.radius + 1)) return;
    npc.path = path;
  }

  function advance(npc, dt) {
    let step = SPEED * dt;
    const { path, position } = npc;
    while (path.length && step > 0) {
      const next = path[0];
      const dx = next.x - position.x;
      const dz = next.z - position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1e-4) face(npc, next.x, next.z);
      if (dist <= step) {
        position.x = next.x;
        position.z = next.z;
        step -= dist;
        path.shift();
        if (!path.length) npc.wait = between(PAUSE);
      } else {
        position.x += (dx / dist) * step;
        position.z += (dz / dist) * step;
        step = 0;
      }
    }
  }

  const frustum = new THREE.Frustum();
  const viewProjection = new THREE.Matrix4();
  const bound = new THREE.Sphere(new THREE.Vector3(), BOUND);

  /**
   * `focus` is what the camera is looking at; distance is measured from it.
   * Skinned meshes cannot be culled by their own bounds, so those outside
   * `camera`'s view are hidden (and not posed) here.
   */
  function update(dt, focus, camera) {
    const { cull } = drawDistance();
    if (camera) {
      // last frame's view, which the sphere's slack covers
      frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    }
    for (let k = 0; k < list.length; k++) {
      const npc = list[k];
      const dx = npc.position.x - focus.x;
      const dz = npc.position.z - focus.z;
      const away = dx * dx + dz * dz;
      npc.root.visible = away < cull * cull;
      bound.center.set(npc.position.x, npc.position.y + 1, npc.position.z);
      npc.inView = npc.root.visible && (!camera || frustum.intersectsSphere(bound));
      if (npc.character) npc.character.object.visible = npc.inView;
      if (away > ACTIVE * ACTIVE && !npc.held && !npc.talking) continue;
      if (npc.talking) face(npc, player.position.x, player.position.z);
      else if (!npc.held) {
        if (npc.path.length) advance(npc, dt);
        else if (!frozen) {
          npc.wait -= dt;
          if (npc.wait <= 0) {
            npc.wait = between(PAUSE);
            stroll(npc);
          }
        }
      }
      npc.position.y += (heightAt(npc.position.x, npc.position.z) - npc.position.y) * Math.min(1, dt * 16);
      const turn = npc.heading - npc.root.rotation.y;
      npc.root.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 10);
      if (!npc.character) continue;
      const goal = npc.path.length ? 1 : 0;
      npc.stride = Math.min(1, Math.max(0, npc.stride + (goal ? dt : -dt) / FADE));
      npc.posing = Math.min(0.5, npc.posing + dt);
      if (!npc.inView || (away > NEAR * NEAR && npc.posing < FAR_STEP)) continue;
      npc.walk.setEffectiveWeight(npc.stride);
      npc.idle.setEffectiveWeight(1 - npc.stride);
      npc.character.update(npc.posing);
      npc.posing = 0;
    }
  }

  /**
   * Add each of them to the entity registry. `talk(npc)` and `bank(npc)` are what
   * their actions do.
   */
  function register({ talk, bank }) {
    for (const npc of list) {
      const actions = [{ id: 'talk', verb: 'Talk to', run: () => talk(npc) }];
      if (npc.def.bank) actions.push({ id: 'bank', verb: 'Bank', run: () => bank(npc) });
      entities.add({ id: npc.id, kind: 'npc', name: npc.name, examine: NPC_EXAMINE[npc.id], actions, position: npc.position, size: [0.95, 1.85] });
    }
  }

  return {
    list,
    get,
    register,
    visit,
    setTalking,
    update,
    /** Stop (or resume) the pottering, for tests and screenshots. */
    freeze(value = true) {
      frozen = value;
      if (value) for (const npc of list) npc.path.length = 0;
    },
    get frozen() { return frozen; },
  };
}
