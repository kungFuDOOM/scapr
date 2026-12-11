// Drivable city vehicles: street cars across all 8 districts, owned garage
// summoning & repainting, keyboard + touch driving controls, and Driving XP.
import * as THREE from 'three';
import { VEHICLE_BY_ID } from './catalog.js';
import { stepVehicle } from './physics.js';
import { buildCarMesh } from '../world/cars.js';
import { WORLD, isWater } from '../world/districts.js';
import { heightAt } from '../world/layout.js';

const STREET_SPAWNS = [
  { id: 'car:downtown-hatch', vehicleId: 'hatch', x: 3.5, z: -2.2, heading: Math.PI / 2, color: '#d9745f' },
  { id: 'car:downtown-taxi', vehicleId: 'taxi', x: -4.8, z: 6.5, heading: 0, color: '#f2bd33' },
  { id: 'car:westside-coupe', vehicleId: 'coupe', x: -49.5, z: -35.5, heading: Math.PI / 2, color: '#2ec4b6' },
  { id: 'car:market-suv', vehicleId: 'suv', x: -4.8, z: -31, heading: Math.PI, color: '#35476e' },
  { id: 'car:park-suv', vehicleId: 'suv', x: 32, z: -2.2, heading: Math.PI / 2, color: '#4f7a5b' },
  { id: 'car:suburbs-roadster', vehicleId: 'roadster', x: 64.5, z: -23.5, heading: Math.PI, color: '#ff6b57' },
  { id: 'car:suburbs-hatch', vehicleId: 'hatch', x: 78, z: -23.5, heading: -Math.PI / 2, color: '#6b7aa1' },
  { id: 'car:harbor-pickup', vehicleId: 'pickup', x: 64.5, z: 26.5, heading: Math.PI / 2, color: '#c46a3a' },
  { id: 'car:quarry-pickup', vehicleId: 'pickup', x: -32, z: -2.2, heading: -Math.PI / 2, color: '#a8483f' },
  { id: 'car:industrial-van', vehicleId: 'van', x: -64, z: 12, heading: 0, color: '#7fb2cf' },
  { id: 'car:industrial-coupe', vehicleId: 'coupe', x: -64, z: -24, heading: Math.PI, color: '#8f5ea8' },
];

export function createVehicles({
  world, player, economy, skills,
  onEnter, onExit, onBorrow, onDriveProgress, onHorn, onBump,
}) {
  const { grid, materials, entities } = world;
  const group = new THREE.Group();
  const vehicles = [];
  let active = null;
  let ownedCar = null;
  let bumpCooldown = 0;
  let xpDistance = 0;
  let honkPulse = 0;

  const keys = { up: false, down: false, left: false, right: false, handbrake: false };
  const touch = { up: false, down: false, left: false, right: false, handbrake: false };

  function canOccupy(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
    if (x < WORLD.x0 + 1.5 || x > WORLD.x1 - 1.5 || z < WORLD.z0 + 1.5 || z > WORLD.z1 - 1.5) return false;
    if (isWater(x, z)) return false;
    const m = 0.35;
    return grid.walkableAt(x, z)
      && grid.walkableAt(x - m, z - m)
      && grid.walkableAt(x + m, z - m)
      && grid.walkableAt(x - m, z + m)
      && grid.walkableAt(x + m, z + m);
  }

  function registerCarEntity(car) {
    const entity = entities.add({
      id: car.id,
      name: car.owned ? `Your ${car.spec.name}` : car.spec.name,
      kind: 'prop',
      examine: `${car.spec.name} — ${car.spec.role}. Press E or tap Drive to hop in.`,
      object: car.mesh,
      position: car.mesh.position,
      actions: [{ id: 'drive', verb: 'Drive' }],
      car,
    });
    car.entity = entity;
  }

  function spawnVehicle({ id, vehicleId, x, z, heading, color, owned = false }) {
    const spec = VEHICLE_BY_ID[vehicleId] ?? VEHICLE_BY_ID.hatch;
    const paintColor = color ?? spec.color;
    const mesh = buildCarMesh(materials, spec.kind, paintColor, spec.livery);
    mesh.position.set(x, heightAt(x, z), z);
    mesh.rotation.y = heading;
    group.add(mesh);

    const car = {
      id,
      vehicleId: spec.id,
      name: spec.name,
      spec,
      owned,
      color: paintColor,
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
    };
    registerCarEntity(car);
    vehicles.push(car);
    return car;
  }

  for (const s of STREET_SPAWNS) spawnVehicle(s);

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
    const fresh = buildCarMesh(materials, car.spec.kind, color, car.spec.livery);
    fresh.position.copy(oldMesh.position);
    fresh.rotation.copy(oldMesh.rotation);
    group.remove(oldMesh);
    group.add(fresh);
    car.mesh = fresh;
    car.color = color;
    if (car.entity) {
      car.entity.object = fresh;
      car.entity.position = fresh.position;
      car.entity.name = car.owned ? `Your ${car.spec.name}` : car.spec.name;
    }
  }

  function summonOwned(vehicleId, color) {
    const spec = VEHICLE_BY_ID[vehicleId] ?? VEHICLE_BY_ID[economy.activeVehicle] ?? VEHICLE_BY_ID.metro_hatch;
    const paint = color ?? economy.getVehicleColor(spec.id) ?? spec.color;
    const spot = findOpenSpotNear(player.position.x, player.position.z);
    if (ownedCar) {
      if (active === ownedCar) exit();
      ownedCar.vehicleId = spec.id;
      ownedCar.name = spec.name;
      ownedCar.spec = spec;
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
      owned: true,
    });
    return ownedCar;
  }

  function repaintOwned(vehicleId, color) {
    if (ownedCar && ownedCar.vehicleId === vehicleId) rebuildMesh(ownedCar, color);
  }

  function getNearest(pos = player.position, maxDist = 4.6) {
    let best = null;
    let bestDist = maxDist;
    for (const car of vehicles) {
      const d = Math.hypot(car.x - pos.x, car.z - pos.z);
      if (d < bestDist) {
        bestDist = d;
        best = car;
      }
    }
    return best;
  }

  function enter(car) {
    if (!car || active === car) return false;
    active = car;
    active.vx = 0;
    active.vz = 0;
    active.speed = 0;
    player.stop();
    player.setVisible(false);
    player.snap(car.x, car.z);
    if (!car.owned && !economy.ownsVehicle(car.vehicleId)) {
      onBorrow?.(car);
    }
    onEnter?.(car);
    return true;
  }

  function exit() {
    if (!active) return false;
    const car = active;
    car.speed = 0;
    car.vx = 0;
    car.vz = 0;
    car.drifting = false;
    active = null;
    // Place player politely beside the driver door
    const sideX = car.x + Math.cos(car.heading) * 1.45;
    const sideZ = car.z - Math.sin(car.heading) * 1.45;
    const out = grid.walkableAt(sideX, sideZ) && !isWater(sideX, sideZ)
      ? { x: sideX, z: sideZ }
      : (grid.nearestWalkable(car.x, car.z) ?? { x: car.x, z: car.z });
    player.snap(out.x, out.z);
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
    onHorn?.({ x: active.x, z: active.z });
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
    if (bumpCooldown > 0) bumpCooldown -= dt;
    if (honkPulse > 0) honkPulse = Math.max(0, honkPulse - dt);
    if (!active) return { driving: false, speedKmh: 0, honkPulse: 0 };

    const input = {
      throttle: (keys.up || touch.up ? 1 : 0) - (keys.down || touch.down ? 1 : 0),
      steer: (keys.left || touch.left ? 1 : 0) - (keys.right || touch.right ? 1 : 0),
      handbrake: keys.handbrake || touch.handbrake,
    };
    const drivingLevel = skills.level('driving');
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
    getVehicles: () => vehicles,
  };
}
