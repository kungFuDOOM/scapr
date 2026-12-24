// What pointing at the world does: the default action on a tap, the context menu
// on a right-click or long press, examining, and all landmark/vehicle actions.
import * as THREE from 'three';
import { GROUND } from './examine.js';
import { log } from './messages.js';
import { districtAt, isWater, bridgeAt } from './world/districts.js';
import { onRoad } from './world/layout.js';

export function createInteractions({
  world, camera, canvas, player, ui, menu, marker, walkTo, gather, gathering,
  openBank, openExchange, openCity, vehicles, jobs, police, isDriving,
}) {
  const { entities, grid } = world;
  const ndc = new THREE.Vector2();
  const projected = new THREE.Vector3();

  function approach(entity, arrived) {
    if (isDriving?.()) vehicles?.exit();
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
  entities.handle('bank', (entity) => approach(entity, openBank));
  entities.handle('exchange', (entity) => approach(entity, openExchange));
  entities.handle('motors', (entity) => approach(entity, () => openCity?.('motors')));
  entities.handle('threads', (entity) => approach(entity, () => openCity?.('threads')));
  entities.handle('mart', (entity) => approach(entity, () => openCity?.('mart')));
  entities.handle('cook', (entity) => approach(entity, () => openCity?.('craft')));
  entities.handle('craft', (entity) => approach(entity, () => openCity?.('craft')));
  entities.handle('recharge-focus', (entity) => approach(entity, () => jobs?.rechargeFocus(999, 'Focus recharged at Coffee House!')));
  entities.handle('train', (entity) => approach(entity, () => jobs?.trainFitness()));
  entities.handle('hack', (entity) => approach(entity, () => jobs?.practiceHack()));
  entities.handle('boating', (entity) => approach(entity, () => jobs?.startMemberActivity('boating_harbor')));
  entities.handle('parkour', (entity) => approach(entity, () => jobs?.startMemberActivity('parkour_rooftop')));
  entities.handle('bounty', (entity) => approach(entity, () => jobs?.startMemberActivity('bounty_board')));
  entities.handle('clear-heat', (entity) => approach(entity, () => {
    const res = police?.payFine();
    if (res?.ok) log(`Pay-N-Clear respray complete (-$${res.cost}). Heat cleared!`, 'good');
    else log(res?.reason ?? 'All clear — no Wanted Heat right now.', 'info');
  }));
  entities.handle('drive', (entity) => {
    if (!entity.car) return;
    if (Math.hypot(entity.car.x - player.position.x, entity.car.z - player.position.z) < 5.2) {
      vehicles?.enter(entity.car);
      return;
    }
    approach(entity, () => vehicles?.enter(entity.car));
  });

  function groundAt({ x, z }) {
    if (isWater(x, z)) return GROUND.water;
    const bridge = bridgeAt(x, z);
    if (bridge?.kind === 'stone') return GROUND['stone-bridge'];
    if (bridge?.kind === 'steel') return GROUND['steel-bridge'];
    if (bridge?.kind === 'wood') return GROUND['wood-bridge'];
    if (bridge?.kind === 'rope') return GROUND['rope-bridge'];
    if (onRoad(x, z)) return GROUND.road;
    return GROUND[districtAt(x, z)?.id ?? 'city'];
  }

  const examine = (thing) => ui.notice(thing.examine);

  function toNdc(x, y) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    return ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
  }

  function tap(x, y) {
    const hit = world.pick(toNdc(x, y), camera);
    if (!hit) return;
    if (hit.primary) entities.perform(hit.primary, hit.primary.defaultAction);
    else if (hit.point && !isDriving?.()) walkTo(hit.point);
  }

  /** The entity a click at (x, y) would act on, and the words for it. */
  function hover(x, y) {
    const hit = world.pick(toNdc(x, y), camera);
    const entity = hit?.primary;
    if (!entity) return null;
    const action = entity.actions.find((a) => a.id === entity.defaultAction);
    return action ? { entity, verb: action.verb, name: entity.name, tone: entity.kind } : null;
  }

  function optionsFor({ entities: stack, point }) {
    const named = (entity) => ({ target: entity.name, tone: entity.kind, entityId: entity.id });
    const actions = stack.flatMap((entity) => [...entity.actions]
      .sort((a, b) => (b.id === entity.defaultAction) - (a.id === entity.defaultAction))
      .map((action) => ({
        ...named(entity), verb: action.verb, action: action.id, run: () => entities.perform(entity, action.id),
      })));
    const walk = point && !isDriving?.() ? [{ verb: 'Walk here', action: 'walk', run: () => walkTo(point) }] : [];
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

  function context(x, y, touch = false) {
    const hit = world.pick(toNdc(x, y), camera);
    if (hit) show(hit, x, y, touch);
    return Boolean(hit);
  }

  function locate({ x, y, z }) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    projected.set(x, y, z).project(camera);
    if (Math.abs(projected.x) >= 1 || Math.abs(projected.y) >= 1 || Math.abs(projected.z) >= 1) return null;
    return { x: rect.left + ((projected.x + 1) / 2) * rect.width, y: rect.top + ((1 - projected.y) / 2) * rect.height };
  }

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

  return { tap, hover, context, contextFor, examine };
}
