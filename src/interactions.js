// What pointing at the world does: the default action on a tap, the context menu
// on a right-click or long press, examining, and the actions of landmarks.
import * as THREE from 'three';
import { GROUND } from './examine.js';
import { log } from './messages.js';
import { districtAt, isWater } from './world/districts.js';
import { onRoad } from './world/layout.js';

const BANK_CLOSED = 'The counters are still being fitted. Banking opens soon.';

export function createInteractions({ world, camera, canvas, player, ui, menu, marker, walkTo, gather, gathering }) {
  const { entities, grid } = world;
  const ndc = new THREE.Vector2();
  const projected = new THREE.Vector3();

  /** Walk to an entity's `approach` tile, then call `arrived`. */
  function approach(entity, arrived) {
    gathering.stop();
    const target = entity.approach ?? entity.position;
    const { path, reached } = grid.findPath(player.position, target);
    if (!reached) {
      log("You can't reach that.", 'warn');
      player.follow(path);
      return;
    }
    marker.show(target.x, target.z, 'act');
    player.follow(path, () => {
      player.face(entity.position.x, entity.position.z);
      arrived();
    });
  }

  entities.handle('gather', (entity) => gather(entity.node));
  entities.handle('visit-bank', (entity) => approach(entity, () => log(BANK_CLOSED)));
  entities.handle('read-quotes', (entity) => approach(entity, () => ui.openPanel('market')));

  function groundAt({ x, z }) {
    if (isWater(x, z)) return GROUND.water;
    if (onRoad(x, z)) return GROUND.road;
    return GROUND[districtAt(x, z)?.id ?? 'city'];
  }

  const examine = (thing) => ui.notice(thing.examine);

  function toNdc(x, y) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    return ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  }

  /** A tap or left click at CSS pixel (x, y). */
  function tap(x, y) {
    const hit = world.pick(toNdc(x, y), camera);
    if (!hit) return;
    if (hit.primary) entities.perform(hit.primary, hit.primary.defaultAction);
    else if (hit.point) walkTo(hit.point);
  }

  /** Menu options: actions (default first), Walk here, Examine, Cancel. */
  function optionsFor({ entities: stack, point }) {
    const named = (entity) => ({ target: entity.name, tone: entity.kind, entityId: entity.id });
    const actions = stack.flatMap((entity) => [...entity.actions]
      .sort((a, b) => (b.id === entity.defaultAction) - (a.id === entity.defaultAction))
      .map((action) => ({
        ...named(entity), verb: action.verb, action: action.id, run: () => entities.perform(entity, action.id),
      })));
    const walk = point ? [{ verb: 'Walk here', action: 'walk', run: () => walkTo(point) }] : [];
    const looks = stack.map((entity) => ({ ...named(entity), verb: 'Examine', action: 'examine', run: () => examine(entity) }));
    if (!stack.length && point) {
      const ground = groundAt(point);
      looks.push({ verb: 'Examine', target: ground.name, tone: 'ground', action: 'examine', run: () => examine(ground) });
    }
    return [...actions, ...walk, ...looks, { verb: 'Cancel', action: 'cancel' }];
  }

  function show(hit, x, y, touch) {
    menu.open(optionsFor(hit), x, y, { touch, entities: hit.entities.map((e) => e.id), point: hit.point });
  }

  /** Open the menu for whatever is at CSS pixel (x, y). */
  function context(x, y, touch = false) {
    const hit = world.pick(toNdc(x, y), camera);
    if (hit) show(hit, x, y, touch);
    return Boolean(hit);
  }

  /** CSS-pixel position of a world point, or null if it is out of view. */
  function locate({ x, y, z }) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    projected.set(x, y, z).project(camera);
    if (Math.abs(projected.x) >= 1 || Math.abs(projected.y) >= 1 || Math.abs(projected.z) >= 1) return null;
    return { x: rect.left + ((projected.x + 1) / 2) * rect.width, y: rect.top + ((1 - projected.y) / 2) * rect.height };
  }

  /**
   * Open the menu on an entity by id, wherever it is: at its place on screen if
   * it can be pointed at there, otherwise mid-screen listing just that entity.
   */
  function contextFor(id, touch = false) {
    const entity = entities.get(id);
    if (!entity) return false;
    const spot = locate(entity.position);
    const hit = spot && world.pick(toNdc(spot.x, spot.y), camera);
    if (hit?.entities.includes(entity)) show(hit, spot.x, spot.y, touch);
    else {
      const { x, z } = entity.approach ?? entity.node?.stand ?? entity.position;
      show({ entities: [entity], point: { x, z } }, spot?.x ?? canvas.clientWidth / 2, spot?.y ?? canvas.clientHeight / 2, touch);
    }
    return true;
  }

  return { tap, context, contextFor, examine };
}
