// Pure vehicle specs, entry/heat/driver pull-out rules, nearest-car selection,
// and safe door exit placement (zero Three.js dependency, unit-tested).
import { VEHICLE_BY_ID } from './catalog.js';

export const EXTRA_VEHICLE_SPECS = {
  sedan: {
    id: 'sedan',
    name: 'Metro Sedan',
    kind: 'sedan',
    color: 0x8aa583,
    price: 0,
    maxSpeed: 14.2,
    accel: 12.8,
    brake: 18.5,
    turnRate: 2.45,
    grip: 8.0,
    role: 'Everyday city commuter sedan.',
  },
  truck: {
    id: 'truck',
    name: 'City Box Truck',
    kind: 'truck',
    color: 0x3f8488,
    price: 0,
    maxSpeed: 11.4,
    accel: 8.6,
    brake: 14.5,
    turnRate: 1.75,
    grip: 7.0,
    role: 'Heavy commercial freight truck.',
  },
  bus: {
    id: 'bus',
    name: 'Metro Transit Bus',
    kind: 'bus',
    color: 0x3f8488,
    price: 0,
    maxSpeed: 10.6,
    accel: 7.4,
    brake: 13.5,
    turnRate: 1.55,
    grip: 6.8,
    role: 'Full-length city transit bus.',
  },
  police: {
    id: 'police',
    name: 'Metro Patrol Cruiser',
    kind: 'police',
    color: 0x1d2942,
    price: 0,
    maxSpeed: 18.6,
    accel: 18.2,
    brake: 24.5,
    turnRate: 2.75,
    grip: 9.0,
    role: 'Metro Patrol interceptor cruiser.',
  },
};

export const ALL_VEHICLE_SPECS = { ...VEHICLE_BY_ID, ...EXTRA_VEHICLE_SPECS };

export function getVehicleSpec(kindOrId) {
  return ALL_VEHICLE_SPECS[kindOrId] ?? EXTRA_VEHICLE_SPECS.sedan;
}

/**
 * Determine Wanted Heat and driver pull-out effects when the player enters a car.
 * - Owned garage cars: 0 heat, no driver pull-out.
 * - Police cruisers (parked or active): +2★ heat; pulls out officer if occupied.
 * - Occupied traffic cars: +1★ heat; pulls out civilian driver who flees.
 * - Dealership display cars: +1★ heat unless player already owns that model.
 * - Unoccupied parked/street cars: +1★ heat unless player already owns that model.
 */
export function computeEntryEffects(car, ownsModel = false) {
  if (!car) return { heatDelta: 0, pullOutDriver: false, driverIsPolice: false, message: '' };
  const name = car.name ?? car.spec?.name ?? 'car';
  const source = car.source ?? 'parked';
  const occupied = Boolean(car.occupied);

  if (car.owned) {
    return { heatDelta: 0, pullOutDriver: false, driverIsPolice: false, message: '' };
  }

  if (source === 'police') {
    return {
      heatDelta: 2,
      pullOutDriver: occupied,
      driverIsPolice: true,
      message: occupied
        ? 'Took Metro Patrol cruiser! Officer stepped out — +2★ Wanted Heat.'
        : 'Took parked Metro Patrol cruiser! +2★ Wanted Heat.',
    };
  }

  if (occupied) {
    return {
      heatDelta: 1,
      pullOutDriver: true,
      driverIsPolice: false,
      message: `Took ${name} from traffic! Driver bolted — +1★ Wanted Heat.`,
    };
  }

  if (source === 'dealership') {
    if (ownsModel) return { heatDelta: 0, pullOutDriver: false, driverIsPolice: false, message: '' };
    return {
      heatDelta: 1,
      pullOutDriver: false,
      driverIsPolice: false,
      message: `Drove off with Motorway Motors display ${name}! +1★ Wanted Heat.`,
    };
  }

  if (ownsModel) {
    return { heatDelta: 0, pullOutDriver: false, driverIsPolice: false, message: '' };
  }

  return {
    heatDelta: 1,
    pullOutDriver: false,
    driverIsPolice: false,
    message: `Borrowed ${name}! +1★ Wanted Heat (buy rides at Motorway Motors).`,
  };
}

/**
 * Pick the nearest enterable vehicle to `pos`. Moving AI-driven cars receive a
 * small extra reach allowance so walking up to traffic or cruisers feels snappy.
 */
export function findNearestEnterable(vehicles, pos, maxDist = 4.8) {
  if (!pos || !Array.isArray(vehicles)) return null;
  let best = null;
  let bestDist = Infinity;
  for (const car of vehicles) {
    if (!car || car.available === false) continue;
    const limit = car.aiDriven ? maxDist + 0.9 : maxDist;
    const d = Math.hypot(car.x - pos.x, car.z - pos.z);
    if (d <= limit && d < bestDist) {
      bestDist = d;
      best = car;
    }
  }
  return best;
}

/**
 * Compute a safe walkable spot beside the car door for exiting or pulling out a driver.
 */
export function computeExitSpot(car, isWalkable, sideOffset = 1.55) {
  const cos = Math.cos(car.heading || 0);
  const sin = Math.sin(car.heading || 0);
  const candidates = [
    // Driver side (left)
    { x: car.x + cos * sideOffset, z: car.z - sin * sideOffset, dirX: cos, dirZ: -sin },
    // Passenger side (right)
    { x: car.x - cos * sideOffset, z: car.z + sin * sideOffset, dirX: -cos, dirZ: sin },
    // Wider left / right
    { x: car.x + cos * (sideOffset + 0.8), z: car.z - sin * (sideOffset + 0.8), dirX: cos, dirZ: -sin },
    { x: car.x - cos * (sideOffset + 0.8), z: car.z + sin * (sideOffset + 0.8), dirX: -cos, dirZ: sin },
    // Rear & front
    { x: car.x - sin * 2.4, z: car.z - cos * 2.4, dirX: -sin, dirZ: -cos },
    { x: car.x + sin * 2.4, z: car.z + cos * 2.4, dirX: sin, dirZ: cos },
  ];
  for (const c of candidates) {
    if (isWalkable(c.x, c.z)) return c;
  }
  return null;
}
