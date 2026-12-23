// Drivable city vehicles: every parked car, dealership display car, ambient
// traffic vehicle, Metro Patrol police cruiser, and owned garage ride is
// enterable, drivable, and exitable with unified physics & touch controls.
import * as THREE from 'three';
import { VEHICLE_BY_ID } from './catalog.js';
import { getVehicleSpec, computeEntryEffects, findNearestEnterable, computeExitSpot } from './entry.js';
import {
  MAX_STOP_TIME, bodyOverlap, brakeToStop, clampRollAway, collisionHalfExtents, groundSpeed, insideBody, stepVehicle,
  STEP_OUT_SPEED,
} from './physics.js';
import { resolveCityTraffic } from './avoid.js';
import { buildCarMesh, PARKED_CARS } from '../world/cars.js';
import { WORLD, isWater } from '../world/districts.js';
import { heightAt } from '../world/layout.js';
import { hasModifier, isTypingTarget } from '../movement.js';

export const DEALERSHIP_DISPLAY_CARS = [
  { id: 'car:dealership-roadster', kind: 'roadster', x: -53.5, z: -37.0, heading: 0.35, color: '#ff6b57', source: 'dealership' },
  { id: 'car:dealership-coupe', kind: 'coupe', x: -49.5, z: -37.0, heading: 0.35, color: '#2ec4b6', source: 'dealership' },
  { id: 'car:dealership-suv', kind: 'suv', x: -45.5, z: -37.0, heading: 0.35, color: '#f2bd33', source: 'dealership' },
];

const EXTRA_PARKED_SPAWNS = [
  // Downtown quick-access curb rides & parked Metro Patrol cruiser (all clear of traffic lanes)
  { id: 'car:downtown-hatch', kind: 'hatch', x: 3.5, z: -0.7, heading: Math.PI / 2, color: '#d9745f', source: 'parked' },
  { id: 'car:downtown-taxi', kind: 'taxi', x: -3.7, z: 5.8, heading: 0, color: '#f2bd33', source: 'parked' },
  { id: 'police:downtown-parked', kind: 'police', x: -0.2, z: -5.3, heading: -Math.PI / 2, color: '#1d2942', source: 'police' },
  // Outer district parked cars (curbside, clear of moving traffic lanes)
  { id: 'car:market-suv', kind: 'suv', x: -3.7, z: -31, heading: 0, color: '#35476e', source: 'parked' },
  { id: 'car:park-suv', kind: 'suv', x: 32, z: -0.7, heading: Math.PI / 2, color: '#4f7a5b', source: 'parked' },
  { id: 'car:suburbs-roadster', kind: 'roadster', x: 66.2, z: -23.5, heading: Math.PI, color: '#ff6b57', source: 'parked' },
  { id: 'car:suburbs-sedan', kind: 'sedan', x: 73.5, z: -21.8, heading: Math.PI / 2, color: '#8aa583', source: 'parked' },
  { id: 'car:suburbs-hatch', kind: 'hatch', x: 78, z: -25.2, heading: -Math.PI / 2, color: '#6b7aa1', source: 'parked' },
  { id: 'car:harbor-pickup', kind: 'pickup', x: 64.5, z: 27.6, heading: Math.PI / 2, color: '#c46a3a', source: 'parked' },
  { id: 'car:quarry-pickup', kind: 'pickup', x: -32, z: -5.3, heading: -Math.PI / 2, color: '#a8483f', source: 'parked' },
  { id: 'car:industrial-van', kind: 'van', x: -61.8, z: 12, heading: 0, color: '#7fb2cf', livery: 'parcel', source: 'parked' },
  { id: 'car:industrial-coupe', kind: 'coupe', x: -66.2, z: -24, heading: Math.PI, color: '#8f5ea8', source: 'parked' },
];

const RELEASE_RANGE = 70; // an abandoned traffic car goes back to work beyond this
const DRIFT_AWARD = 2.4; // metres of sideways slide that earn a drift bonus
const STEADY_WHEEL = 1.18; // the Steady Wheel buff on grip and acceleration

const HIDDEN_POS = { x: 0, y: -999, z: 0 };

export function createVehicles({
  world, player, economy, skills, pedestrians, getFocusBonus, isBlocked,
  onEnter, onExit, onStopping, onSteal, onDriveProgress, onHorn, onBump,
}) {
  const { grid, materials, entities, traffic } = world;
  const group = new THREE.Group();
  const vehicles = [];
  let active = null;
  let ownedCar = null;
  let policeApi = null;
  let bumpCooldown = 0;
  let xpDistance = 0;
  let driftDistance = 0;
  let stopping = 0; // seconds spent braking to let the driver out, 0 when not
  let honkPulse = 0;

  const keys = { up: false, down: false, left: false, right: false, handbrake: false };
  const touch = { up: false, down: false, left: false, right: false, handbrake: false };
  let touchSteer = 0;
  let coasting = null;
  let collisionCar = null;

  function tileFree(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < WORLD.x0 + 0.8 || x > WORLD.x1 - 0.8 || z < WORLD.z0 + 0.8 || z > WORLD.z1 - 0.8) return false;
    if (isWater(x, z)) return false;
    return grid.walkableAt(x, z);
  }

  function isDryWalkable(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < WORLD.x0 + 1.2 || x > WORLD.x1 - 1.2 || z < WORLD.z0 + 1.2 || z > WORLD.z1 - 1.2) return false;
    if (isWater(x, z)) return false;
    return grid.walkableAt(x, z);
  }

  function overlap(x, z, heading, kind) {
    const [halfLength, halfWidth] = collisionHalfExtents(kind);
    const fx = Math.sin(heading);
    const fz = Math.cos(heading);
    const rx = fz;
    const rz = -fx;
    const points = [
      [x, z],
      [x + fx * halfLength, z + fz * halfLength],
      [x - fx * halfLength * 0.75, z - fz * halfLength * 0.75],
      [x + rx * halfWidth, z + rz * halfWidth],
      [x - rx * halfWidth, z - rz * halfWidth],
    ];
    let blocked = 0;
    for (let i = 0; i < points.length; i++) {
      if (!tileFree(points[i][0], points[i][1])) blocked += 1;
    }
    return blocked;
  }

  // Cars standing still are solid. Moving traffic is not: it gives way to us instead.
  const standing = (car) => car !== active && car !== coasting && !car.aiDriven && car.available !== false;

  function parkedOverlap(x, z, heading) {
    let depth = 0;
    const body = { x, z, heading, kind: collisionCar?.spec?.kind };
    for (let i = 0; i < vehicles.length; i++) {
      const other = vehicles[i];
      if (other === collisionCar || !standing(other)) continue;
      if (Math.abs(other.x - x) > 4 || Math.abs(other.z - z) > 4) continue;
      depth += bodyOverlap(body, { x: other.x, z: other.z, heading: other.heading, kind: other.spec.kind });
    }
    return depth;
  }

  /** Is this point inside a standing car? Walkers steered by hand go around. */
  function blocksWalker(x, z) {
    for (let i = 0; i < vehicles.length; i++) {
      if (standing(vehicles[i]) && insideBody(vehicles[i], x, z, 0.1)) return true;
    }
    return false;
  }

  // True when the body fits, or when the move climbs out of an overlap it already has.
  function carFits(x, z, heading = 0) {
    const kind = collisionCar?.spec?.kind;
    const next = overlap(x, z, heading, kind) + parkedOverlap(x, z, heading);
    if (next === 0) return true;
    if (!collisionCar) return false;
    const current = overlap(collisionCar.x, collisionCar.z, collisionCar.heading, kind)
      + parkedOverlap(collisionCar.x, collisionCar.z, collisionCar.heading);
    return next < current || (current > 0 && Math.abs(next - current) < 1e-6);
  }

  function placeCar(car, dt) {
    const ground = heightAt(car.x, car.z);
    const mesh = car.mesh;
    const gap = ground - mesh.position.y;
    const y = Math.abs(gap) < 0.012 || Math.abs(gap) > 2
      ? ground
      : mesh.position.y + gap * Math.min(1, dt * 12);
    mesh.position.set(car.x, y, car.z);
    mesh.rotation.y = car.heading;
  }

  function park(car) {
    car.speed = 0;
    car.vx = 0;
    car.vz = 0;
    car.steer = 0;
    car.drifting = false;
  }

  function simulate(car, input, level, dt, spec = car.spec) {
    collisionCar = car;
    const result = stepVehicle(car, input, spec, dt, carFits, level);
    collisionCar = null;
    placeCar(car, dt);
    return result;
  }

  function driveInput() {
    const throttle = (keys.up || touch.up ? 1 : 0) - (keys.down || touch.down ? 1 : 0);
    const digital = (keys.left || touch.left ? 1 : 0) - (keys.right || touch.right ? 1 : 0);
    const steer = touchSteer !== 0 ? touchSteer : digital;
    return {
      throttle: Math.max(-1, Math.min(1, throttle)),
      steer: Math.max(-1, Math.min(1, steer)),
      handbrake: keys.handbrake || touch.handbrake,
    };
  }

  function releaseTouch() {
    touch.up = touch.down = touch.left = touch.right = touch.handbrake = false;
    touchSteer = 0;
  }

  function displayName(car) {
    if (car.owned) return `Your ${car.spec.name}`;
    if (car.source === 'dealership') return `${car.spec.name} (Display)`;
    return car.spec.name;
  }

  function registerCarEntity(car) {
    const isLarge = car.spec.kind === 'bus' || car.spec.kind === 'truck';
    const entity = entities.add({
      id: car.id,
      kind: 'prop',
      size: isLarge ? [3.2, 2.2] : [2.4, 1.8],
      object: car.mesh,
      car,
      get name() { return displayName(car); },
      get examine() {
        const extra = car.source === 'dealership'
          ? 'Motorway Motors display car. Press E or F to take it for a spin.'
          : car.source === 'police'
            ? 'Metro Patrol interceptor. Taking it will draw heat.'
            : car.occupied
              ? 'Occupied city vehicle. Press E or F to pull the driver out.'
              : `${car.spec.role} Press E or F to get in.`;
        return `${car.spec.name} — ${extra}`;
      },
      get position() {
        return car.available ? car.mesh.position : HIDDEN_POS;
      },
      get actions() {
        return car.available ? [{ id: 'drive', verb: 'Drive' }] : [];
      },
    });
    car.entity = entity;
  }

  function spawnVehicle({
    id, kind, vehicleId, x, z, heading, color, livery,
    source = 'parked', owned = false, occupied = false,
  }) {
    const spec = getVehicleSpec(vehicleId ?? kind);
    const paintColor = color ?? spec.color;
    const mesh = buildCarMesh(materials, spec.kind, paintColor, livery ?? spec.livery);
    mesh.position.set(x, heightAt(x, z), z);
    mesh.rotation.y = heading;
    group.add(mesh);

    const car = {
      id,
      vehicleId: spec.id,
      name: spec.name,
      spec,
      source,
      owned,
      occupied,
      aiDriven: false,
      available: true,
      color: paintColor,
      livery: livery ?? spec.livery,
      x,
      z,
      heading,
      speed: 0,
      steer: 0,
      vx: 0,
      vz: 0,
      drifting: false,
      mesh,
      entity: null,
      trafficRef: null,
      policeRef: null,
    };
    registerCarEntity(car);
    vehicles.push(car);
    return car;
  }

  // 1. All 11 downtown curb parked cars (previously static scenery)
  for (const p of PARKED_CARS) {
    spawnVehicle({
      id: p.id,
      kind: p.kind,
      x: p.x,
      z: p.z,
      heading: p.heading,
      color: p.color,
      livery: p.livery,
      source: 'parked',
    });
  }

  // 2. Motorway Motors dealership display cars
  for (const d of DEALERSHIP_DISPLAY_CARS) {
    spawnVehicle(d);
  }

  // 3. Outer-district parked cars + parked Metro Patrol cruiser
  for (const s of EXTRA_PARKED_SPAWNS) {
    spawnVehicle(s);
  }

  // 4. All ambient moving traffic cars (live meshes from world.traffic)
  if (traffic?.cars) {
    for (const tCar of traffic.cars) {
      const spec = getVehicleSpec(tCar.kind);
      const car = {
        id: tCar.id,
        vehicleId: spec.id,
        name: spec.name,
        spec,
        source: 'traffic',
        owned: false,
        occupied: true,
        aiDriven: true,
        available: true,
        color: tCar.color,
        livery: tCar.livery,
        x: tCar.x,
        z: tCar.z,
        heading: tCar.heading,
        speed: tCar.speed,
        steer: 0,
        vx: 0,
        vz: 0,
        drifting: false,
        mesh: tCar.model,
        entity: null,
        trafficRef: tCar,
        policeRef: null,
      };
      registerCarEntity(car);
      vehicles.push(car);
    }
  }

  // 5. Attach active pursuing Metro Patrol police cruisers once police is created
  function attachPolice(police) {
    policeApi = police;
    const spec = getVehicleSpec('police');
    for (const cruiser of police.getAllCruisers()) {
      const car = {
        id: cruiser.id,
        vehicleId: spec.id,
        name: spec.name,
        spec,
        source: 'police',
        owned: false,
        occupied: true,
        aiDriven: true,
        available: Boolean(cruiser.active),
        color: spec.color,
        livery: undefined,
        x: cruiser.x,
        z: cruiser.z,
        heading: cruiser.heading,
        speed: cruiser.speed,
        steer: 0,
        vx: 0,
        vz: 0,
        drifting: false,
        mesh: cruiser.mesh,
        entity: null,
        trafficRef: null,
        policeRef: cruiser,
      };
      registerCarEntity(car);
      vehicles.push(car);
    }
  }

  function syncAiVehicles() {
    for (let i = 0; i < vehicles.length; i++) {
      const car = vehicles[i];
      if (car.trafficRef && !car.trafficRef.hijacked) {
        car.x = car.trafficRef.x;
        car.z = car.trafficRef.z;
        car.heading = car.trafficRef.heading;
        car.speed = car.trafficRef.speed;
        car.aiDriven = true;
        car.available = true;
        car.occupied = true;
      } else if (car.policeRef && !car.policeRef.hijacked) {
        car.x = car.policeRef.x;
        car.z = car.policeRef.z;
        car.heading = car.policeRef.heading;
        car.speed = car.policeRef.speed;
        car.aiDriven = true;
        car.available = Boolean(car.policeRef.active);
        car.occupied = Boolean(car.policeRef.active);
      }
    }
  }

  function findOpenSpotNear(px, pz) {
    const candidates = [
      [px + 2.4, pz], [px - 2.4, pz], [px, pz + 2.4], [px, pz - 2.4],
      [px + 3.6, pz + 1.6], [px - 3.6, pz - 1.6], [px + 1.6, pz - 3.2], [px - 1.6, pz + 3.2],
    ];
    for (const [cx, cz] of candidates) {
      if (carFits(cx, cz, 0)) return { x: cx, z: cz };
    }
    const safe = grid.nearestWalkable(px, pz);
    return safe ?? { x: px, z: pz };
  }

  function rebuildMesh(car, color) {
    const oldMesh = car.mesh;
    const fresh = buildCarMesh(materials, car.spec.kind, color, car.livery ?? car.spec.livery);
    fresh.position.copy(oldMesh.position);
    fresh.rotation.copy(oldMesh.rotation);
    group.remove(oldMesh);
    oldMesh.traverse((node) => node.geometry?.dispose()); // the materials are shared
    group.add(fresh);
    car.mesh = fresh;
    car.color = color;
    if (car.entity) car.entity.object = fresh;
  }

  function summonOwned(vehicleId, color) {
    const spec = VEHICLE_BY_ID[vehicleId] ?? VEHICLE_BY_ID[economy.activeVehicle] ?? VEHICLE_BY_ID.hatch;
    const paint = color ?? economy.getVehicleColor(spec.id) ?? spec.color;
    const spot = findOpenSpotNear(player.position.x, player.position.z);
    if (ownedCar) {
      if (active === ownedCar) exit();
      ownedCar.vehicleId = spec.id;
      ownedCar.name = spec.name;
      ownedCar.spec = spec;
      ownedCar.livery = spec.livery;
      ownedCar.x = spot.x;
      ownedCar.z = spot.z;
      ownedCar.speed = 0;
      ownedCar.vx = 0;
      ownedCar.vz = 0;
      ownedCar.heading = player.heading;
      ownedCar.mesh.position.set(spot.x, heightAt(spot.x, spot.z), spot.z);
      ownedCar.mesh.rotation.y = ownedCar.heading;
      rebuildMesh(ownedCar, paint);
      return ownedCar;
    }
    ownedCar = spawnVehicle({
      id: 'car:owned-garage',
      vehicleId: spec.id,
      x: spot.x,
      z: spot.z,
      heading: player.heading,
      color: paint,
      source: 'owned',
      owned: true,
    });
    return ownedCar;
  }

  function repaintOwned(vehicleId, color) {
    if (ownedCar && ownedCar.vehicleId === vehicleId) rebuildMesh(ownedCar, color);
  }

  function getNearest(pos = player.position, maxDist = 4.8) {
    syncAiVehicles();
    return findNearestEnterable(vehicles, pos, maxDist);
  }

  function enter(car) {
    syncAiVehicles();
    if (!car || active === car || car.available === false) return false;
    if (active) exit();
    stopping = 0;

    const ownsModel = Boolean(car.owned || economy.ownsVehicle(car.vehicleId));
    const effects = computeEntryEffects(car, ownsModel);

    // Detach from traffic or police AI so player owns full control of this car
    if (car.trafficRef && !car.trafficRef.hijacked) {
      traffic?.hijack(car.trafficRef);
    }
    if (car.policeRef && !car.policeRef.hijacked) {
      policeApi?.takeOverCruiser(car.policeRef);
    }
    car.aiDriven = false;
    car.available = true;

    // Pull out NPC driver (civilian or Metro Patrol officer) so they run/walk away
    if (effects.pullOutDriver) {
      const pullSpot = computeExitSpot(car, isDryWalkable, 1.6)
        ?? { x: car.x + Math.cos(car.heading) * 1.6, z: car.z - Math.sin(car.heading) * 1.6, dirX: Math.cos(car.heading), dirZ: -Math.sin(car.heading) };
      pedestrians?.spawnFleeingNpc({
        x: pullSpot.x,
        z: pullSpot.z,
        dirX: pullSpot.dirX,
        dirZ: pullSpot.dirZ,
        police: effects.driverIsPolice,
      });
    }
    car.occupied = false;

    if (coasting === car) coasting = null;
    active = car;
    const carry = Math.max(-3.5, Math.min(car.spec.maxSpeed * 0.7, car.speed || 0));
    active.speed = carry;
    active.steer = 0;
    active.drifting = false;
    active.vx = Math.sin(car.heading) * carry;
    active.vz = Math.cos(car.heading) * carry;
    active.mesh.visible = true;
    player.stop();
    player.setVisible(false);
    player.snap(car.x, car.z);

    if (effects.heatDelta > 0) {
      onSteal?.({ car, ...effects });
    }
    onEnter?.(car, effects);
    return true;
  }

  function exitSpot(car) {
    return computeExitSpot(car, isDryWalkable, 1.75)
      ?? computeExitSpot(car, isDryWalkable, 2.45)
      ?? grid.nearestWalkable(
        car.x + Math.cos(car.heading || 0) * 2.2,
        car.z - Math.sin(car.heading || 0) * 2.2,
      )
      ?? { x: car.x, z: car.z, dirX: Math.cos(car.heading || 0), dirZ: -Math.sin(car.heading || 0) };
  }

  /**
   * Get out as soon as the car has stopped. At speed it brakes hard first, so
   * nobody bails out of a rolling car; asking again while it brakes changes nothing.
   */
  function requestExit() {
    if (!active) return false;
    if (groundSpeed(active) <= STEP_OUT_SPEED) return exit();
    if (!stopping) {
      stopping = 1e-6;
      releaseTouch();
      onStopping?.(active);
    }
    return true;
  }

  /** Get out this instant. Whatever speed is left is cut to a harmless roll. */
  function exit() {
    if (!active) return false;
    const car = active;
    stopping = 0;
    clampRollAway(car);
    car.aiDriven = false;
    car.available = true;
    car.steer = 0;
    active = null;
    releaseTouch();

    const moving = Math.abs(car.speed) > 0.35 || Math.hypot(car.vx, car.vz) > 0.35;
    if (coasting && coasting !== car) park(coasting);
    if (moving) coasting = car;
    else {
      park(car);
      if (coasting === car) coasting = null;
    }

    const spot = exitSpot(car);
    player.stop();
    player.snap(spot.x, spot.z);
    if (Number.isFinite(spot.dirX) && Number.isFinite(spot.dirZ)) {
      player.face(spot.x + spot.dirX, spot.z + spot.dirZ);
    }
    player.setVisible(true);
    onExit?.(car);
    return true;
  }

  function enterNearest() {
    if (active) return requestExit();
    const near = getNearest(player.position, 4.8);
    return near ? enter(near) : false;
  }

  function honk() {
    if (!active) return;
    honkPulse = 0.6;
    onHorn?.({ x: active.x, z: active.z, isPolice: active.source === 'police' });
  }

  function setControl(key, value) {
    if (key === 'steer') {
      const steer = Number(value);
      touchSteer = Number.isFinite(steer) ? Math.max(-1, Math.min(1, steer)) : 0;
      return;
    }
    if (Object.prototype.hasOwnProperty.call(touch, key)) touch[key] = Boolean(value);
  }

  function onKey(e, down) {
    if (document.body.dataset.state !== 'play') return;
    if (down && (isTypingTarget(e.target) || hasModifier(e))) return;
    const k = e.key.toLowerCase();
    const drivingKey = k === 'w' || k === 'a' || k === 's' || k === 'd'
      || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright'
      || k === ' ';
    if (active && drivingKey) e.preventDefault();
    if (down && !e.repeat && (k === 'e' || k === 'f')) {
      if (isBlocked?.()) return;
      enterNearest();
      return;
    }
    if (down && !e.repeat && k === 'h' && active) {
      honk();
      return;
    }
    if (k === 'w' || k === 'arrowup') keys.up = down;
    else if (k === 's' || k === 'arrowdown') keys.down = down;
    else if (k === 'a' || k === 'arrowleft') keys.left = down;
    else if (k === 'd' || k === 'arrowright') keys.right = down;
    else if (k === ' ') keys.handbrake = down;
  }
  window.addEventListener('keydown', (e) => onKey(e, true));
  window.addEventListener('keyup', (e) => onKey(e, false));
  window.addEventListener('blur', () => {
    for (const k of Object.keys(keys)) keys[k] = false;
    releaseTouch();
  });

  function update(dt) {
    syncAiVehicles();
    const stepDt = Math.min(0.1, Math.max(0, dt));
    if (bumpCooldown > 0) bumpCooldown = Math.max(0, bumpCooldown - stepDt);
    if (honkPulse > 0) honkPulse = Math.max(0, honkPulse - stepDt);

    releaseAbandoned();

    if (coasting && coasting !== active && !coasting.aiDriven) {
      collisionCar = coasting;
      brakeToStop(coasting, coasting.spec, stepDt, carFits);
      collisionCar = null;
      placeCar(coasting, stepDt);
      if (Math.abs(coasting.speed) < 0.12 && Math.hypot(coasting.vx, coasting.vz) < 0.12) {
        park(coasting);
        coasting = null;
      }
    }

    if (!active) return { driving: false, speedKmh: 0, honkPulse: 0, car: null };

    if (stopping) {
      const car = active;
      stopping += stepDt;
      collisionCar = car;
      const halted = brakeToStop(car, car.spec, stepDt, carFits);
      collisionCar = null;
      placeCar(car, stepDt);
      player.snap(car.x, car.z);
      if (halted || stopping > MAX_STOP_TIME) {
        exit();
        return { driving: false, speedKmh: 0, honkPulse: 0, car: null };
      }
      return { driving: true, stopping: true, speedKmh: Math.round(groundSpeed(car) * 7.2), honkPulse, car };
    }

    const { spec } = active;
    const tuned = getFocusBonus?.()
      ? { ...spec, grip: spec.grip * STEADY_WHEEL, accel: spec.accel * STEADY_WHEEL }
      : spec;
    const { bumped, distance, driftScore } = simulate(active, driveInput(), skills.level('focus'), stepDt, tuned);
    player.snap(active.x, active.z);

    if (bumped && bumpCooldown <= 0) {
      bumpCooldown = 0.65;
      onBump?.(active);
    }
    const speedKmh = Math.round(Math.hypot(active.vx, active.vz) * 7.2);
    // Both build up over distance, so the rate does not depend on the frame rate.
    xpDistance += distance;
    driftDistance += driftScore;
    if (xpDistance >= 14) {
      onDriveProgress?.(xpDistance, driftDistance >= DRIFT_AWARD);
      xpDistance = 0;
      driftDistance = 0;
    }
    return { driving: true, speedKmh, honkPulse, car: active };
  }

  // Traffic and patrol cars the player left behind go back to their rounds once
  // nobody can see it happen; otherwise a few joyrides would empty the streets.
  function releaseAbandoned() {
    for (let i = 0; i < vehicles.length; i++) {
      const car = vehicles[i];
      if (car === active || car === coasting) continue;
      const away = Math.hypot(car.x - player.position.x, car.z - player.position.z) > RELEASE_RANGE;
      if (!away) continue;
      if (car.trafficRef?.hijacked) traffic.release(car.trafficRef, player.position);
      else if (car.policeRef?.hijacked) policeApi?.releaseCruiser(car.policeRef);
    }
  }

  // Cars between the chase camera and the driven car hide it at a stop.
  // Parked meshes are ours to toggle; traffic and police refresh their own
  // visibility earlier in the frame, and we only hide them on top of that.
  function revealDriver(camera) {
    for (let i = 0; i < vehicles.length; i++) {
      const car = vehicles[i];
      if (car._blockingSight && !car.trafficRef && !car.policeRef) {
        car.mesh.visible = true;
        car._blockingSight = false;
      }
    }
    if (!active || !camera) return;
    const cam = camera.position;
    const dx = active.x - cam.x;
    const dz = active.z - cam.z;
    const len2 = dx * dx + dz * dz;
    if (len2 < 4) return;
    for (let i = 0; i < vehicles.length; i++) {
      const car = vehicles[i];
      if (car === active || !car.mesh?.visible || car.available === false) continue;
      const t = ((car.x - cam.x) * dx + (car.z - cam.z) * dz) / len2;
      if (t < 0.06 || t > 0.92) continue;
      const px = cam.x + dx * t;
      const pz = cam.z + dz * t;
      if (Math.hypot(car.x - px, car.z - pz) > 1.55) continue;
      car.mesh.visible = false;
      car._blockingSight = true;
    }
  }

  // Runs after traffic and police have moved, so their meshes cannot sit inside
  // the driven car. Hijacked cars are the player's and are left alone.
  function resolveContacts() {
    const blockers = [];
    if (active) blockers.push(active);
    if (coasting && coasting !== active) blockers.push(coasting);
    resolveCityTraffic({
      blockers,
      traffic: traffic?.cars ?? [],
      police: policeApi?.getAllCruisers?.() ?? [],
    });
    for (let i = 0; i < vehicles.length; i++) {
      const car = vehicles[i];
      if (car === active) continue;
      const src = car.trafficRef || car.policeRef;
      if (!src || src.hijacked) continue;
      car.x = src.x;
      car.z = src.z;
      car.heading = src.heading;
      car.speed = src.speed;
    }
  }

  return {
    group,
    attachPolice,
    update,
    enter,
    exit,
    requestExit,
    enterNearest,
    blocksWalker,
    summonOwned,
    repaintOwned,
    setControl,
    honk,
    resolveContacts,
    revealDriver,
    isDriving: () => Boolean(active),
    isStopping: () => stopping > 0,
    getActive: () => active,
    getNearest,
    getVehicles: () => vehicles.filter((c) => c.available && !(c.source === 'police' && c.aiDriven)),
    getAllVehicles: () => {
      syncAiVehicles();
      return vehicles;
    },
  };
}
