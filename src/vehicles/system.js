// Drivable city vehicles: every parked car, dealership display car, ambient
// traffic vehicle, Metro Patrol police cruiser, and owned garage ride is
// enterable, drivable, and exitable with unified physics & touch controls.
import * as THREE from 'three';
import { VEHICLE_BY_ID } from './catalog.js';
import { getVehicleSpec, computeEntryEffects, findNearestEnterable, computeExitSpot } from './entry.js';
import { stepVehicle } from './physics.js';
import { buildCarMesh, PARKED_CARS } from '../world/cars.js';
import { WORLD, isWater } from '../world/districts.js';
import { heightAt } from '../world/layout.js';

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

const HIDDEN_POS = { x: 0, y: -999, z: 0 };

export function createVehicles({
  world, player, economy, skills, pedestrians, getFocusBonus,
  onEnter, onExit, onSteal, onDriveProgress, onHorn, onBump,
}) {
  const { grid, materials, entities, traffic } = world;
  const group = new THREE.Group();
  const vehicles = [];
  let active = null;
  let ownedCar = null;
  let policeApi = null;
  let bumpCooldown = 0;
  let xpDistance = 0;
  let honkPulse = 0;

  const keys = { up: false, down: false, left: false, right: false, handbrake: false };
  const touch = { up: false, down: false, left: false, right: false, handbrake: false };

  function isDryWalkable(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < WORLD.x0 + 1.5 || x > WORLD.x1 - 1.5 || z < WORLD.z0 + 1.5 || z > WORLD.z1 - 1.5) return false;
    if (isWater(x, z)) return false;
    return grid.walkableAt(x, z);
  }

  function canOccupy(x, z) {
    if (!isDryWalkable(x, z)) return false;
    const m = 0.35;
    return grid.walkableAt(x - m, z - m)
      && grid.walkableAt(x + m, z - m)
      && grid.walkableAt(x - m, z + m)
      && grid.walkableAt(x + m, z + m);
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
      [px + 2.2, pz], [px - 2.2, pz], [px, pz + 2.2], [px, pz - 2.2],
      [px + 3.5, pz + 1.5], [px - 3.5, pz - 1.5], [px, -2.2], [3.5, -2.2],
    ];
    for (const [cx, cz] of candidates) {
      if (canOccupy(cx, cz)) return { x: cx, z: cz };
    }
    const safe = grid.nearestWalkable(px, pz);
    return safe ?? { x: 3.5, z: -2.2 };
  }

  function rebuildMesh(car, color) {
    const oldMesh = car.mesh;
    const fresh = buildCarMesh(materials, car.spec.kind, color, car.livery ?? car.spec.livery);
    fresh.position.copy(oldMesh.position);
    fresh.rotation.copy(oldMesh.rotation);
    group.remove(oldMesh);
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

    active = car;
    active.vx = 0;
    active.vz = 0;
    active.speed = 0;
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

  function exit() {
    if (!active) return false;
    const car = active;
    car.speed = 0;
    car.vx = 0;
    car.vz = 0;
    car.drifting = false;
    car.aiDriven = false;
    car.available = true;
    active = null;

    const spot = computeExitSpot(car, isDryWalkable, 1.5)
      ?? grid.nearestWalkable(car.x, car.z)
      ?? { x: car.x, z: car.z };
    player.snap(spot.x, spot.z);
    player.setVisible(true);
    onExit?.(car);
    return true;
  }

  function enterNearest() {
    if (active) return exit();
    const near = getNearest(player.position, 4.8);
    return near ? enter(near) : false;
  }

  function honk() {
    if (!active) return;
    honkPulse = 0.6;
    onHorn?.({ x: active.x, z: active.z, isPolice: active.source === 'police' });
  }

  function setControl(key, down) {
    if (key in touch) touch[key] = Boolean(down);
  }

  function onKey(e, down) {
    if (document.body.dataset.state !== 'play') return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (down && !e.repeat && (k === 'e' || k === 'f')) {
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
    for (const k of Object.keys(touch)) touch[k] = false;
  });

  function update(dt) {
    syncAiVehicles();
    if (bumpCooldown > 0) bumpCooldown -= dt;
    if (honkPulse > 0) honkPulse = Math.max(0, honkPulse - dt);
    if (!active) return { driving: false, speedKmh: 0, honkPulse: 0, car: null };

    const input = {
      throttle: (keys.up || touch.up ? 1 : 0) - (keys.down || touch.down ? 1 : 0),
      steer: (keys.left || touch.left ? 1 : 0) - (keys.right || touch.right ? 1 : 0),
      handbrake: keys.handbrake || touch.handbrake,
    };
    const focusBonus = getFocusBonus?.() ? 10 : 0;
    const drivingLevel = skills.level('focus') + focusBonus;
    const { bumped, distance, driftScore } = stepVehicle(active, input, active.spec, dt, canOccupy, drivingLevel);
    active.mesh.position.set(active.x, heightAt(active.x, active.z), active.z);
    active.mesh.rotation.y = active.heading;
    player.snap(active.x, active.z);

    if (bumped && bumpCooldown <= 0) {
      bumpCooldown = 0.65;
      onBump?.(active);
    }
    const speedKmh = Math.round(Math.abs(active.speed) * 7.2);
    xpDistance += distance;
    if (xpDistance >= 14 || driftScore > 0.35) {
      onDriveProgress?.(xpDistance, driftScore, speedKmh);
      xpDistance = 0;
    }
    return { driving: true, speedKmh, honkPulse, car: active };
  }

  return {
    group,
    attachPolice,
    update,
    enter,
    exit,
    enterNearest,
    summonOwned,
    repaintOwned,
    setControl,
    honk,
    isDriving: () => Boolean(active),
    getActive: () => active,
    getNearest,
    getVehicles: () => vehicles.filter((c) => c.available && !(c.source === 'police' && c.aiDriven)),
    getAllVehicles: () => {
      syncAiVehicles();
      return vehicles;
    },
  };
}
