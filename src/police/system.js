// Metro Patrol police response and lighthearted Wanted/Heat system.
// Cruisers spawn on nearby avenues when Heat >= 1★, pursue smoothly, and clear
// out if you break line-of-sight or pay a Pay-N-Clear fine.
import * as THREE from 'three';
import { createHeatState, addHeat as mutateAddHeat, clearHeat as mutateClearHeat, stepHeat, fineForStars } from './heat.js';
import { buildCarMesh } from '../world/cars.js';
import { WORLD, isWater } from '../world/districts.js';
import { heightAt, SPAWN } from '../world/layout.js';

const SPAWN_POINTS = [
  { x: -6, z: -20 },
  { x: 28, z: -3 },
  { x: -34, z: -3 },
  { x: 64, z: -10 },
  { x: -64, z: 6 },
];
const LOST_RANGE = 62; // a cruiser left this far behind is replaced by a closer one
const SPAWN_REACH = 52; // spawn points farther than this are no use to anybody
const REPATH = 1.1; // seconds between route checks around buildings
const RETRY = 2.5; // seconds before trying again where no cruiser can get in

export function createPolice({ world, economy, player, vehicles, onChange, onEvaded, onBusted }) {
  const { grid, materials } = world;
  const group = new THREE.Group();
  const state = createHeatState();

  const cruisers = [0, 1, 2, 3].map((idx) => {
    const mesh = buildCarMesh(materials, 'police', 0x1d2942);
    mesh.visible = false;
    group.add(mesh);
    const sp = SPAWN_POINTS[idx % SPAWN_POINTS.length];
    return {
      id: `police:cruiser-${idx}`,
      idx,
      mesh,
      active: false,
      hijacked: false,
      x: sp.x,
      z: sp.z,
      heading: 0,
      speed: 0,
      route: [],
      repath: idx * 0.3,
      retry: 0,
    };
  });

  const driveable = (x, z) => x > WORLD.x0 + 2 && x < WORLD.x1 - 2 && z > WORLD.z0 + 2 && z < WORLD.z1 - 2
    && !isWater(x, z) && grid.walkableAt(x, z);

  /** Open ground out of sight of the player, for the country with no spawn points. */
  function openGround(target, turn) {
    for (let k = 0; k < 16; k++) {
      const angle = turn + k * 2.4;
      const x = target.x + Math.sin(angle) * 34;
      const z = target.z + Math.cos(angle) * 34;
      if (driveable(x, z) && driveable(x + 1, z) && driveable(x - 1, z) && driveable(x, z + 1)) return { x, z };
    }
    return null;
  }

  function spawnCruiserNear(cruiser, target) {
    // Choose a spawn point 22..44 tiles away from the player
    let best = null;
    let bestScore = Infinity;
    for (const sp of SPAWN_POINTS) {
      const d = Math.hypot(sp.x - target.x, sp.z - target.z);
      const score = Math.abs(d - 30);
      if (d < SPAWN_REACH && score < bestScore) {
        bestScore = score;
        best = sp;
      }
    }
    best ??= openGround(target, cruiser.idx * 1.9);
    if (!best) {
      cruiser.active = cruiser.mesh.visible = false;
      cruiser.retry = RETRY;
      return false;
    }
    const spread = best.x + (cruiser.idx - 1) * 2.4;
    cruiser.x = driveable(spread, best.z) ? spread : best.x;
    cruiser.z = best.z;
    cruiser.route = [];
    cruiser.repath = 0;
    cruiser.heading = Math.atan2(target.x - cruiser.x, target.z - cruiser.z);
    cruiser.speed = 4.5;
    cruiser.active = true;
    cruiser.hijacked = false;
    cruiser.mesh.visible = true;
    cruiser.mesh.position.set(cruiser.x, heightAt(cruiser.x, cruiser.z), cruiser.z);
    cruiser.mesh.rotation.y = cruiser.heading;
    return true;
  }

  /** Where to steer: straight at the player, or along the streets to them. */
  function nextWaypoint(c, target, dt) {
    c.repath -= dt;
    if (c.repath <= 0) {
      c.repath = REPATH;
      const clear = !grid.lineClear || grid.lineClear(c, target);
      c.route = clear ? [] : grid.findPath(c, target).path;
    }
    while (c.route.length && Math.hypot(c.route[0].x - c.x, c.route[0].z - c.z) < 1.8) c.route.shift();
    return c.route[0] ?? target;
  }

  function hideCruisers() {
    for (const c of cruisers) {
      if (c.hijacked) continue;
      c.active = false;
      c.mesh.visible = false;
    }
  }

  function takeOverCruiser(cruiser) {
    if (!cruiser || cruiser.hijacked) return false;
    cruiser.hijacked = true;
    cruiser.active = false;
    cruiser.speed = 0;
    cruiser.mesh.visible = true;
    return true;
  }

  /** An abandoned cruiser rejoins the force. */
  function releaseCruiser(cruiser) {
    if (!cruiser?.hijacked) return false;
    cruiser.hijacked = false;
    cruiser.active = false;
    cruiser.mesh.visible = false;
    return true;
  }

  let empTimer = 0;

  function addHeat(delta, reason = '') {
    mutateAddHeat(state, delta, reason);
    onChange?.(state, reason);
  }

  function reduceHeat(delta = 1, reason = 'hack') {
    if (state.stars <= 0) return false;
    state.stars = Math.max(0, state.stars - delta);
    if (state.stars === 0) {
      mutateClearHeat(state);
      hideCruisers();
    }
    onChange?.(state, reason);
    return true;
  }

  function empStun(seconds = 6) {
    empTimer = Math.max(empTimer, seconds);
    return true;
  }

  function clearHeat(reason = '') {
    mutateClearHeat(state);
    empTimer = 0;
    hideCruisers();
    onChange?.(state, reason);
  }

  function payFine() {
    if (state.stars <= 0) return { ok: false, reason: 'No heat to clear.' };
    const cost = fineForStars(state.stars);
    if (!economy.spendCash(cost)) {
      return { ok: false, reason: `Need $${cost} to settle Metro Patrol citation.` };
    }
    clearHeat('paid');
    return { ok: true, cost };
  }

  function update(dt, playerPos, isDriving, carSpeed = 0, evadeMultiplier = 1) {
    if (empTimer > 0) empTimer = Math.max(0, empTimer - dt);
    if (state.stars <= 0) {
      hideCruisers();
      return;
    }

    const desiredCount = Math.min(3, state.stars);
    let policeSeeing = false;
    let cornered = false;
    let activeAssigned = 0;

    for (let i = 0; i < cruisers.length; i++) {
      const c = cruisers[i];
      if (c.hijacked) continue;
      if (activeAssigned >= desiredCount) {
        c.active = false;
        c.mesh.visible = false;
        continue;
      }
      activeAssigned += 1;
      if (!c.active) {
        c.retry -= dt;
        if (c.retry > 0 || !spawnCruiserNear(c, playerPos)) continue;
      }

      const dx = playerPos.x - c.x;
      const dz = playerPos.z - c.z;
      const dist = Math.hypot(dx, dz);

      if (empTimer > 0) {
        c.speed *= Math.max(0, 1 - dt * 4);
        continue;
      }

      // Respawn cruiser closer if player sped way across the map while seen
      if (dist > LOST_RANGE) {
        spawnCruiserNear(c, playerPos);
        continue;
      }

      if (dist < 22) policeSeeing = true;
      if (dist < 4.2 && (!isDriving || Math.abs(carSpeed) < 2.2)) cornered = true;

      // While the player is driving, swing wide and hold a gap instead of
      // parking on top of their car. On foot, close in as before.
      let aimX = dx;
      let aimZ = dz;
      const hold = isDriving ? 5.2 : 3.6;
      if (dist > 9) {
        const next = nextWaypoint(c, playerPos, dt);
        aimX = next.x - c.x;
        aimZ = next.z - c.z;
      }
      if (isDriving && dist < 9) {
        const flank = (i % 2 === 0 ? 1 : -1) * (dist < hold ? 3.6 : 1.8);
        const inv = 1 / (dist || 1);
        aimX += -dz * inv * flank;
        aimZ += dx * inv * flank;
      }
      const targetAngle = Math.atan2(aimX, aimZ);
      const diff = Math.atan2(Math.sin(targetAngle - c.heading), Math.cos(targetAngle - c.heading));
      c.heading += diff * Math.min(1, dt * 3.4);

      const maxSpeed = 5.4 + state.stars * 1.15;
      const desiredSpeed = dist > hold ? maxSpeed : dist > hold - 1.1 ? maxSpeed * 0.28 : 0;
      c.speed += (desiredSpeed - c.speed) * Math.min(1, dt * 3.5);

      const nx = c.x + Math.sin(c.heading) * c.speed * dt;
      const nz = c.z + Math.cos(c.heading) * c.speed * dt;
      if (driveable(nx, nz)) {
        c.x = nx;
        c.z = nz;
      } else {
        // Slide gently around buildings/curbs
        c.heading += (i % 2 ? 1 : -1) * 1.6 * dt;
        c.speed *= 0.65;
      }

      c.mesh.position.set(c.x, heightAt(c.x, c.z), c.z);
      c.mesh.rotation.y = c.heading;
    }

    const prevStars = state.stars;
    const outcome = stepHeat(state, dt * (policeSeeing ? 1 : evadeMultiplier), { policeSeeing, cornered });
    onChange?.(state);

    if (outcome === 'evaded') {
      hideCruisers();
      onEvaded?.(prevStars);
    } else if (outcome === 'busted') {
      const fine = economy.payFine(fineForStars(prevStars));
      if (vehicles.isDriving()) vehicles.exit();
      player.warp(SPAWN.x, SPAWN.z);
      clearHeat('busted');
      onBusted?.(fine, prevStars);
    }
  }

  return {
    group,
    state,
    addHeat,
    reduceHeat,
    empStun,
    clearHeat,
    payFine,
    fineForStars: () => fineForStars(state.stars),
    update,
    takeOverCruiser,
    releaseCruiser,
    getAllCruisers: () => cruisers,
    getCruisers: () => cruisers.filter((c) => c.active && !c.hijacked),
  };
}
