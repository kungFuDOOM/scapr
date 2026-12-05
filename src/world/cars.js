// Parked cars (merged into the scenery) and a few that cruise the two roads.
// Cars are purely visual: they never block walking.
import * as THREE from 'three';
import { createBatch } from './batch.js';
import { EW_ROAD, NS_ROAD, ROAD_Y } from './layout.js';

const TEAL = 0x3f8488;
const BONE = 0xe3dacb;
const CORAL = 0xd9745f;
const NAVY = 0x35476e;
const AMBER = 0xe6a845;
const SLATE = 0x767f8f;
const PLUM = 0x7d5a7a;
const GLASS = 0x1c2a44;
const TYRE = 0x1d1b26;

/** A car facing +z, built at the batch's current origin. */
function carModel(b, color, kind = 'sedan') {
  const van = kind === 'van';
  b.round(1.16, 0.42, 2.5, 0.14, 0, 0.53, 0, color, { bucket: 'metal', ao: 0.8 });
  b.box(1.1, 0.16, 2.4, 0, 0.3, 0, TYRE);
  const cabin = van ? { l: 1.75, h: 0.62, z: -0.28 } : kind === 'hatch' ? { l: 1.4, h: 0.46, z: -0.38 } : { l: 1.28, h: 0.44, z: -0.18 };
  b.round(1.04, cabin.h, cabin.l, 0.17, 0, 0.72 + cabin.h / 2, cabin.z, GLASS, { bucket: 'metal' });
  b.round(0.98, 0.09, cabin.l - 0.32, 0.04, 0, 0.75 + cabin.h, cabin.z - 0.03, color, { bucket: 'metal' });
  for (const x of [-0.515, 0.515]) b.box(0.03, cabin.h - 0.08, 0.09, x, 0.72 + cabin.h / 2, cabin.z, color, { bucket: 'metal' });
  for (const x of [-0.53, 0.53]) {
    for (const z of [-0.8, 0.8]) {
      b.cyl(0.27, 0.27, 0.2, 10, x, 0.27, z, TYRE, { rz: Math.PI / 2 });
      b.cyl(0.13, 0.13, 0.22, 8, x * 1.01, 0.27, z, 0xc8c6cf, { rz: Math.PI / 2, bucket: 'metal' });
    }
    b.box(0.09, 0.09, 0.16, x * 1.14, 0.8, cabin.z + cabin.l / 2 - 0.05, color, { bucket: 'metal' });
  }
  for (const x of [-0.36, 0.36]) {
    b.box(0.26, 0.11, 0.05, x, 0.57, 1.25, 0xfff0cc, { bucket: 'glow', boost: 2.4 });
    b.box(0.28, 0.09, 0.05, x, 0.6, -1.25, 0xff4452, { bucket: 'glow', boost: 1.9 });
  }
  b.box(0.4, 0.1, 0.04, 0, 0.5, 1.255, TYRE);
  b.box(0.3, 0.12, 0.04, 0, 0.45, -1.255, BONE);
  if (kind === 'taxi') b.box(0.42, 0.17, 0.24, 0, 1.33, -0.2, 0xffd36e, { bucket: 'glow', boost: 1.7 });
}

const HALF_PI = Math.PI / 2;
const PARKED = [
  // [x, z, heading, colour, kind]
  [2, -5.3, -HALF_PI, CORAL, 'hatch'], [8.7, -5.3, -HALF_PI, NAVY], [15.2, -5.3, -HALF_PI, BONE, 'van'],
  [-14.5, -5.3, -HALF_PI, SLATE], [11, -0.7, HALF_PI, TEAL], [16.6, -0.7, HALF_PI, AMBER, 'taxi'],
  [-16.5, -0.7, HALF_PI, PLUM, 'hatch'], [-8.3, -12, Math.PI, BONE], [-8.3, 8, Math.PI, TEAL, 'hatch'],
  [-8.3, 14, Math.PI, CORAL], [-3.7, -17, 0, SLATE, 'van'], [-3.7, 11, 0, NAVY, 'hatch'],
];

export function addParkedCars(b, grid) {
  for (const [x, z, heading, color, kind] of PARKED) {
    b.at(x, ROAD_Y, z, heading, () => carModel(b, color, kind));
    const along = Math.abs(Math.sin(heading)) > 0.5;
    const w = along ? 2.6 : 1.2;
    const d = along ? 1.2 : 2.6;
    b.decal(w + 0.7, d + 0.7, x, ROAD_Y + 0.012, z, 0x0d0a18, 'ao');
    // Walkable, but paths prefer to go around.
    grid.penalizeWhere((px, pz) => Math.abs(px - x) < w / 2 && Math.abs(pz - z) < d / 2);
  }
}

const HALF_LENGTH = 1.3;
const RANGE = 46;

export function createTraffic(materials) {
  const group = new THREE.Group();
  const mz = (EW_ROAD.z0 + EW_ROAD.z1) / 2;
  const mx = (NS_ROAD.x0 + NS_ROAD.x1) / 2;
  const cars = [
    { axis: 'x', dir: 1, lane: mz + 0.78, pos: -24, cruise: 4.2, color: AMBER, kind: 'taxi' },
    { axis: 'x', dir: -1, lane: mz - 0.78, pos: 9, cruise: 3.6, color: TEAL, kind: 'sedan' },
    { axis: 'z', dir: 1, lane: mx - 0.78, pos: -30, cruise: 3.9, color: CORAL, kind: 'hatch' },
    { axis: 'z', dir: -1, lane: mx + 0.78, pos: 17, cruise: 3.2, color: BONE, kind: 'van' },
  ];
  const b = createBatch();
  for (const car of cars) {
    carModel(b, car.color, car.kind);
    b.decal(1.9, 3.2, 0, 0.012, 0, 0x0d0a18, 'ao');
    b.decal(2.4, 3.6, 0, 0.03, 3, 0x6b4c2c, 'pool'); // headlight throw
    b.decal(1.6, 1.2, 0, 0.03, -1.7, 0x5a1020, 'pool');
    car.model = b.build(materials.shared);
    car.model.rotation.y = car.axis === 'x' ? car.dir * HALF_PI : car.dir > 0 ? 0 : Math.PI;
    car.speed = car.cruise;
    group.add(car.model);
  }

  const crossing = new Set(); // cars currently granted the intersection

  function update(dt, player) {
    for (const car of cars) {
      const along = car.axis === 'x';
      const [lo, hi] = along ? [NS_ROAD.x0, NS_ROAD.x1] : [EW_ROAD.z0, EW_ROAD.z1];
      const front = car.pos + car.dir * HALF_LENGTH;
      const gap = car.dir > 0 ? lo - front : front - hi; // distance to the junction
      const past = car.dir > 0 ? car.pos - HALF_LENGTH > hi : car.pos + HALF_LENGTH < lo;
      let desired = car.cruise;
      if (past || gap > 4) crossing.delete(car);
      else if (!crossing.has(car)) {
        if ([...crossing].every((other) => other.axis === car.axis)) crossing.add(car);
        else desired *= THREE.MathUtils.clamp((gap - 1.9) / 2, 0, 1);
      }
      // Stop politely for the player.
      const ahead = ((along ? player.x : player.z) - car.pos) * car.dir;
      const off = Math.abs((along ? player.z : player.x) - car.lane);
      if (off < 1 && ahead > 0 && ahead < 4.2) desired *= THREE.MathUtils.clamp((ahead - 2) / 2, 0, 1);

      car.speed += (desired - car.speed) * Math.min(1, dt * 5);
      car.pos += car.dir * car.speed * dt;
      if (car.pos * car.dir > RANGE) car.pos = -car.dir * RANGE;
      if (along) car.model.position.set(car.pos, ROAD_Y, car.lane);
      else car.model.position.set(car.lane, ROAD_Y, car.pos);
    }
  }
  update(0, { x: 0, z: 99 });

  return { group, update };
}
