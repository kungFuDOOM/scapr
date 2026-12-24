// Parked cars (merged into scenery), drivable/police car mesh builder, and
// ambient city traffic across Downtown, West Ave and East Pkwy.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { EW_ROAD, NS_ROAD, WEST_ROAD, EAST_ROAD, ROAD_Y } from './layout.js';
import { drawDistance } from '../settings.js';

const TEAL = 0x3f8488;
const BONE = 0xe3dacb;
const CORAL = 0xd9745f;
const NAVY = 0x35476e;
const AMBER = 0xe6a845;
const SLATE = 0x767f8f;
const PLUM = 0x7d5a7a;
const SAGE = 0x8aa583;
const BRICK = 0xa8483f;
const SKY = 0x7fb2cf;
const TAXI = 0xf2bd33;
const GLASS = 0x1c2a44;
const TYRE = 0x1d1b26;
const METAL = 0x8d94a3;
const HALF_PI = Math.PI / 2;

const SIZES = {
  hatch: [2.1, 1.12], sedan: [2.6, 1.14], taxi: [2.6, 1.14], suv: [2.55, 1.24],
  pickup: [2.9, 1.2], van: [2.65, 1.22], truck: [3.7, 1.3], bus: [4.7, 1.32],
  coupe: [2.65, 1.18], roadster: [2.55, 1.2], police: [2.65, 1.16],
};

function wheels(b, w, axles, r = 0.27) {
  for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) {
    for (const z of axles) {
      b.cyl(r, r, 0.2, 10, x, r, z, TYRE, { rz: HALF_PI });
      b.cyl(r * 0.48, r * 0.48, 0.22, 8, x * 1.012, r, z, 0xc8c6cf, { rz: HALF_PI, bucket: 'metal' });
    }
  }
}

function lamps(b, w, length, y = 0.6) {
  const z = length / 2 + 0.01;
  for (const x of [-w * 0.31, w * 0.31]) {
    b.box(0.26, 0.11, 0.05, x, y, z, 0xfff0cc, { bucket: 'glow', boost: 2.4 });
    b.box(0.22, 0.12, 0.05, x, y, -z, 0xff4452, { bucket: 'glow', boost: 1.9 });
  }
  b.box(w * 0.34, 0.1, 0.04, 0, y - 0.1, z, TYRE);
  b.box(0.3, 0.12, 0.04, 0, y - 0.16, -z, BONE);
}

const paint = { bucket: 'metal', ao: 0.8 };

function hull(b, color, w, points) {
  b.prism(points, w, 0, 0, 0, color, paint);
  const length = Math.max(...points.map((p) => p[0])) - Math.min(...points.map((p) => p[0]));
  b.box(w - 0.06, 0.14, length - 0.1, 0, 0.3, 0, TYRE);
}

function cabin(b, color, w, [rear, front, topFront, topRear], y0, y1) {
  b.prism([[rear, y0], [front, y0], [topFront, y1], [topRear, y1]], w - 0.12, 0, 0, 0, GLASS, { bucket: 'metal' });
  b.prism([[topRear - 0.04, y1 - 0.02], [topFront + 0.04, y1 - 0.02], [topFront, y1 + 0.07], [topRear, y1 + 0.07]], w - 0.15, 0, 0, 0, color, paint);
  const mid = (topFront + topRear) / 2;
  for (const x of [-w / 2 + 0.058, w / 2 - 0.058]) b.box(0.03, y1 - y0, 0.09, x, (y0 + y1) / 2, mid, color, paint);
  for (const x of [-w / 2 - 0.04, w / 2 + 0.04]) b.box(0.09, 0.09, 0.15, x, y0 + 0.08, front - 0.1, color, paint);
}

const MODELS = {
  hatch(b, color, w) {
    hull(b, color, w, [[-1.05, 0.34], [1.05, 0.34], [1.05, 0.62], [0.9, 0.74], [0.5, 0.79], [-1.05, 0.8]]);
    cabin(b, color, w, [-1.04, 0.52, 0.12, -0.93], 0.78, 1.28);
    b.box(w - 0.2, 0.05, 0.16, 0, 1.34, -0.95, TYRE);
    wheels(b, w, [-0.68, 0.7], 0.25);
  },
  sedan(b, color, w) {
    hull(b, color, w, [[-1.3, 0.34], [1.3, 0.34], [1.3, 0.62], [1.18, 0.72], [0.55, 0.79], [-0.88, 0.82], [-1.3, 0.76]]);
    cabin(b, color, w, [-0.84, 0.6, 0.16, -0.5], 0.79, 1.18);
    wheels(b, w, [-0.82, 0.82]);
  },
  coupe(b, color, w) {
    hull(b, color, w, [[-1.32, 0.3], [1.32, 0.3], [1.32, 0.54], [1.12, 0.68], [0.46, 0.74], [-0.95, 0.77], [-1.32, 0.7]]);
    cabin(b, color, w, [-0.88, 0.5, 0.06, -0.52], 0.73, 1.08);
    b.box(w - 0.1, 0.06, 0.18, 0, 0.84, -1.2, TYRE);
    wheels(b, w + 0.03, [-0.85, 0.86], 0.26);
  },
  roadster(b, color, w) {
    hull(b, color, w, [[-1.27, 0.28], [1.27, 0.28], [1.27, 0.52], [1.05, 0.64], [0.42, 0.7], [-0.95, 0.72], [-1.27, 0.66]]);
    b.prism([[0.45, 0.69], [0.54, 0.69], [0.22, 1.02], [0.16, 1.02]], w - 0.14, 0, 0, 0, GLASS, { bucket: 'metal' });
    b.box(w - 0.22, 0.18, 0.9, 0, 0.62, -0.24, 0x26242d);
    b.box(w - 0.08, 0.05, 0.16, 0, 0.78, -1.16, TYRE);
    wheels(b, w + 0.04, [-0.84, 0.84], 0.25);
  },
  police(b, _color, w) {
    hull(b, 0x1d2942, w, [[-1.32, 0.34], [1.32, 0.34], [1.32, 0.62], [1.18, 0.72], [0.55, 0.79], [-0.88, 0.82], [-1.32, 0.76]]);
    cabin(b, 0xf2f4f8, w, [-0.84, 0.6, 0.16, -0.5], 0.79, 1.2);
    for (const x of [-w / 2 - 0.008, w / 2 + 0.008]) {
      b.box(0.02, 0.34, 1.08, x, 0.58, -0.05, 0xf2f4f8);
    }
    b.box(0.74, 0.07, 0.18, 0, 1.28, -0.15, TYRE);
    b.box(0.32, 0.13, 0.16, -0.2, 1.35, -0.15, 0xff3048, { bucket: 'glow', boost: 2.8 });
    b.box(0.32, 0.13, 0.16, 0.2, 1.35, -0.15, 0x2ca8ff, { bucket: 'glow', boost: 2.8 });
    wheels(b, w, [-0.84, 0.84]);
  },
  taxi(b, color, w) {
    MODELS.sedan(b, color, w);
    for (const x of [-w / 2 - 0.006, w / 2 + 0.006]) {
      for (let k = 0; k < 10; k++) b.box(0.015, 0.09, 0.15, x, 0.62 - (k % 2) * 0.09, -0.68 + k * 0.15, TYRE);
    }
    b.box(0.52, 0.06, 0.28, 0, 1.28, -0.17, TYRE);
    b.box(0.44, 0.18, 0.22, 0, 1.39, -0.17, 0xffe08a, { bucket: 'glow', boost: 1.8 });
  },
  suv(b, color, w) {
    hull(b, color, w, [[-1.27, 0.38], [1.27, 0.38], [1.27, 0.8], [1.12, 0.92], [-1.27, 0.96]]);
    cabin(b, color, w, [-1.26, 0.55, 0.28, -1.22], 0.93, 1.5);
    for (const x of [-w * 0.34, w * 0.34]) b.box(0.07, 0.07, 1.3, x, 1.66, -0.47, TYRE);
    for (const z of [-1, 0.05]) b.box(w * 0.75, 0.05, 0.07, 0, 1.63, z, TYRE);
    b.cyl(0.29, 0.29, 0.16, 12, 0, 0.82, -1.35, TYRE, { rx: HALF_PI });
    for (const x of [-w / 2, w / 2]) b.box(0.07, 0.14, 2.45, x, 0.42, 0, TYRE);
    wheels(b, w + 0.05, [-0.8, 0.82], 0.32);
  },
  pickup(b, color, w, rng) {
    hull(b, color, w, [[-1.45, 0.38], [1.45, 0.38], [1.45, 0.7], [1.38, 0.73], [-1.45, 0.69]]);
    b.box(w, 0.24, 1.3, 0, 0.74, 0.62, color, paint);
    cabin(b, color, w, [-0.06, 0.88, 0.66, 0.02], 0.85, 1.48);
    for (const x of [-w / 2 + 0.05, w / 2 - 0.05]) b.box(0.1, 0.38, 1.38, x, 0.84, -0.75, color, paint);
    b.box(w, 0.38, 0.1, 0, 0.84, -1.4, color, paint);
    b.box(w - 0.18, 0.04, 1.3, 0, 0.7, -0.74, 0x3a3844);
    b.box(w - 0.1, 0.07, 0.07, 0, 1.3, -0.12, TYRE);
    if (rng() > 0.35) {
      b.box(0.5, 0.4, 0.5, -0.17, 0.93, -0.6, 0xb67a58, { ry: 0.2, jitter: 0.15 });
      b.cyl(0.2, 0.2, 0.45, 9, 0.26, 0.95, -1.05, 0x4f8288);
    }
    wheels(b, w + 0.06, [-0.9, 0.95], 0.32);
  },
  van(b, color, w, rng, { stripe = BONE, rack = AMBER, vent = false } = {}) {
    hull(b, color, w, [[-1.32, 0.36], [1.32, 0.36], [1.32, 0.82], [1.14, 0.98], [0.68, 1.66], [-1.32, 1.66]]);
    b.prism([[1.1, 1.06], [1.14, 1.08], [0.76, 1.65], [0.72, 1.63]], w - 0.14, 0, 0, 0, GLASS, { bucket: 'metal' });
    for (const x of [-w / 2 - 0.005, w / 2 + 0.005]) {
      b.box(0.02, 0.42, 0.52, x, 1.32, 0.42, GLASS, { bucket: 'metal' });
      b.box(0.02, vent ? 0.3 : 0.09, 1.55, x, vent ? 0.74 : 0.8, -0.45, stripe);
      b.box(0.02, 0.9, 0.03, x * 1.002, 1.1, -0.08, TYRE);
    }
    b.box(w - 0.25, 0.4, 0.02, 0, 1.33, -1.33, GLASS, { bucket: 'metal' });
    if (vent) b.round(w - 0.3, 0.22, 1.35, 0.06, 0, 1.77, -0.5, stripe);
    else {
      for (const x of [-0.35, 0.35]) b.box(0.05, 0.05, 1.5, x, 1.75, -0.4, METAL);
      b.box(0.22, 0.05, 1.7, 0.1, 1.82, -0.35, rack);
    }
    wheels(b, w, [-0.85, 0.85], 0.28);
  },
  truck(b, color, w, rng, { box, stripe, roof, h = 1.65, length = 2.5, slashed = false, chiller = false }) {
    b.box(w - 0.4, 0.18, 3.5, 0, 0.45, 0, TYRE);
    b.prism([[0.82, 0.48], [1.85, 0.48], [1.85, 1.08], [1.68, 1.68], [0.82, 1.68]], w - 0.06, 0, 0, 0, color, paint);
    b.prism([[1.81, 1.14], [1.86, 1.16], [1.72, 1.64], [1.67, 1.62]], w - 0.2, 0, 0, 0, GLASS, { bucket: 'metal' });
    for (const x of [-w / 2 + 0.025, w / 2 - 0.025]) b.box(0.02, 0.42, 0.48, x, 1.35, 1.3, GLASS, { bucket: 'metal' });
    const rear = -1.85;
    const mid = rear + length / 2;
    const floor = 0.635;
    b.round(w + 0.14, h, length, 0.07, 0, floor + h / 2, mid, box, { ao: 0.78 });
    b.box(w - 0.12, 0.05, length - 0.3, 0, floor + h + 0.01, mid, roof);
    for (const x of [-w / 2 - 0.078, w / 2 + 0.078]) {
      if (slashed) {
        for (const dz of [-0.45, 0, 0.45]) b.box(0.016, h * 0.8, 0.2, x, floor + h / 2, mid + dz, stripe, { rx: 0.45 });
      } else {
        for (const y of [0.35, 0.62]) b.box(0.015, 0.17, length - 0.2, x, floor + y, mid, stripe);
        b.cyl(0.27, 0.27, 0.016, 12, x * 1.004, floor + h * 0.68, mid, color, { rz: HALF_PI });
      }
    }
    b.box(0.03, h - 0.2, 0.02, 0, floor + h / 2, rear - 0.01, TYRE);
    if (chiller) b.round(w - 0.3, 0.42, 0.34, 0.06, 0, floor + h - 0.2, rear + length + 0.16, METAL);
    wheels(b, w + 0.04, [-1.35, -0.72, 1.32], 0.3);
  },
  bus(b, color, w) {
    b.round(w, 0.72, 4.7, 0.13, 0, 0.74, 0, color, paint);
    b.box(w - 0.07, 0.62, 4.6, 0, 1.37, 0, GLASS, { bucket: 'metal' });
    b.round(w, 0.28, 4.7, 0.11, 0, 1.78, 0, BONE, paint);
    for (const z of [-2.27, -1.55, -0.8, -0.05, 0.7, 1.45, 2.27]) {
      for (const x of [-w / 2 + 0.035, w / 2 - 0.035]) b.box(0.055, 0.64, 0.11, x, 1.37, z, color, paint);
    }
    for (const x of [-w / 2 - 0.008, w / 2 + 0.008]) {
      b.box(0.015, 0.11, 4.4, x, 0.9, 0, BONE);
      b.box(0.02, 1.18, 0.5, x, 1.05, 1.82, GLASS, { bucket: 'metal' });
    }
    b.box(0.8, 0.17, 0.04, 0, 1.78, 2.36, 0xffc46a, { bucket: 'glow', boost: 2 });
    b.round(0.82, 0.18, 1.35, 0.06, 0, 2, -0.9, 0xb9bec8);
    b.round(0.7, 0.13, 0.7, 0.05, 0, 1.98, 0.9, 0xb9bec8);
    wheels(b, w + 0.02, [-1.45, 1.5], 0.32);
  },
};

const LIVERY = {
  produce: { box: 0xe9b04a, stripe: 0x2f6f73, roof: 0xf3e3bc },
  chilled: { box: 0x5f93a6, stripe: 0xf3ead9, roof: 0xd8e4e8, h: 1.38, length: 2.35, slashed: true, chiller: true },
  parcel: { stripe: NAVY, vent: true },
  trade: { stripe: AMBER, rack: BONE },
};

function carModel(b, color, kind, rng, livery) {
  const safeKind = MODELS[kind] ? kind : 'sedan';
  const [length, w] = SIZES[safeKind];
  MODELS[safeKind](b, color, w, rng, LIVERY[livery]);
  lamps(b, w, safeKind === 'truck' ? length : length + 0.005, safeKind === 'bus' || safeKind === 'truck' ? 0.62 : 0.6);
}

/** Build a standalone drivable or police car mesh facing +z. */
export function buildCarMesh(materials, kind = 'hatch', color = CORAL, livery) {
  const safeKind = MODELS[kind] ? kind : 'sedan';
  const [length, width] = SIZES[safeKind];
  const hex = typeof color === 'string' ? parseInt(color.replace('#', ''), 16) : color;
  const b = createBatch();
  carModel(b, hex, safeKind, rngFor('drive', safeKind, hex), livery);
  b.decal(width + 0.7, length + 0.65, 0, 0.012, 0, 0x0d0a18, 'ao');
  return b.build(materials.shared);
}

export const PARKED_CARS = [
  { id: 'parked:ew-suv', x: 8.7, z: -5.3, heading: -HALF_PI, color: NAVY, kind: 'suv' },
  { id: 'parked:ew-truck', x: 15.2, z: -5.3, heading: -HALF_PI, color: TEAL, kind: 'truck', livery: 'produce' },
  { id: 'parked:ew-pickup', x: -14.5, z: -5.3, heading: -HALF_PI, color: BRICK, kind: 'pickup' },
  { id: 'parked:ew-sedan', x: 11, z: -0.7, heading: HALF_PI, color: SAGE, kind: 'sedan' },
  { id: 'parked:ew-taxi', x: 16.6, z: -0.7, heading: HALF_PI, color: TAXI, kind: 'taxi' },
  { id: 'parked:ew-van', x: -16.5, z: -0.7, heading: HALF_PI, color: SKY, kind: 'van', livery: 'parcel' },
  { id: 'parked:ns-sedan', x: -8.3, z: -12, heading: Math.PI, color: BONE, kind: 'sedan' },
  { id: 'parked:ns-hatch', x: -8.3, z: 8, heading: Math.PI, color: TEAL, kind: 'hatch' },
  { id: 'parked:ns-pickup', x: -8.3, z: 14, heading: Math.PI, color: AMBER, kind: 'pickup' },
  { id: 'parked:ns-van', x: -3.7, z: -17, heading: 0, color: PLUM, kind: 'van', livery: 'trade' },
  { id: 'parked:ns-suv', x: -3.7, z: 11, heading: 0, color: SLATE, kind: 'suv' },
];

const RANGE = 88;
const RELEASE_CLEARANCE = 60;
const U_TURN = NS_ROAD.end - 0.8;

export function createTraffic(materials) {
  const group = new THREE.Group();
  const mz = (EW_ROAD.z0 + EW_ROAD.z1) / 2;
  const mx = (NS_ROAD.x0 + NS_ROAD.x1) / 2;
  const wmx = (WEST_ROAD.x0 + WEST_ROAD.x1) / 2;
  const emx = (EAST_ROAD.x0 + EAST_ROAD.x1) / 2;
  const cars = [
    { id: 'traffic:ew-taxi', axis: 'x', dir: 1, lane: mz + 0.85, pos: -26, cruise: 4.3, color: TAXI, kind: 'taxi', min: -RANGE, max: RANGE },
    { id: 'traffic:ew-bus', axis: 'x', dir: -1, lane: mz - 0.85, pos: 14, cruise: 3.4, color: TEAL, kind: 'bus', min: -RANGE, max: RANGE },
    { id: 'traffic:ew-coupe', axis: 'x', dir: 1, lane: mz + 0.85, pos: 48, cruise: 4.6, color: SKY, kind: 'coupe', min: -RANGE, max: RANGE },
    { id: 'traffic:ns-hatch', axis: 'z', dir: 1, lane: mx - 0.85, pos: -30, cruise: 3.9, color: CORAL, kind: 'hatch', min: -RANGE, max: U_TURN, uturn: true },
    { id: 'traffic:ns-truck', axis: 'z', dir: -1, lane: mx + 0.85, pos: 17, cruise: 3.2, color: PLUM, kind: 'truck', livery: 'chilled', min: -RANGE, max: U_TURN, uturn: true },
    { id: 'traffic:west-pickup', axis: 'z', dir: 1, lane: wmx - 0.85, pos: -32, cruise: 3.8, color: AMBER, kind: 'pickup', min: -46, max: 46 },
    { id: 'traffic:east-sedan', axis: 'z', dir: -1, lane: emx + 0.85, pos: 18, cruise: 4.0, color: SAGE, kind: 'sedan', min: -46, max: 28 },
  ];
  const b = createBatch();
  for (const car of cars) {
    car.start = { pos: car.min, dir: 1, lane: car.dir > 0 ? car.lane : car.lane - 1.7 };
    if (car.axis === 'x') car.start = { pos: -car.dir * RANGE, dir: car.dir, lane: car.lane };
    const [length, width] = SIZES[car.kind];
    car.half = length / 2;
    carModel(b, car.color, car.kind, rngFor('traffic', car.kind, car.pos), car.livery);
    b.decal(width + 0.75, length + 0.7, 0, 0.012, 0, 0x0d0a18, 'ao');
    b.decal(2.4, 3.6, 0, 0.03, car.half + 1.7, 0x6b4c2c, 'pool');
    b.decal(1.6, 1.2, 0, 0.03, -car.half - 0.4, 0x5a1020, 'pool');
    car.model = b.build(materials.shared);
    car.model.rotation.y = car.axis === 'x' ? car.dir * HALF_PI : car.dir > 0 ? 0 : Math.PI;
    car.speed = car.cruise;
    car.turn = null;
    car.hijacked = false;
    car.x = car.axis === 'x' ? car.pos : car.lane;
    car.z = car.axis === 'x' ? car.lane : car.pos;
    car.heading = car.model.rotation.y;
    car.model.position.set(car.x, ROAD_Y, car.z);
    group.add(car.model);
  }

  const crossing = new Set();
  function junctionFree(car) {
    for (let k = 0; k < cars.length; k++) {
      if (cars[k].hijacked) continue;
      if (cars[k].axis !== car.axis && crossing.has(cars[k])) return false;
    }
    return true;
  }

  function hijack(car) {
    if (!car || car.hijacked) return;
    car.hijacked = true;
    car.turn = null;
    car.speed = 0;
    crossing.delete(car);
    car.model.visible = true;
  }

  /** Put a hijacked car back at the start of its route. False if that is in view. */
  function release(car, player) {
    if (!car?.hijacked) return false;
    const { pos, dir, lane } = car.start;
    const x = car.axis === 'x' ? pos : lane;
    const z = car.axis === 'x' ? lane : pos;
    if (Math.hypot(x - player.x, z - player.z) < RELEASE_CLEARANCE) return false;
    Object.assign(car, { hijacked: false, turn: null, pos, dir, lane, x, z, speed: car.cruise });
    car.model.rotation.y = car.heading = car.axis === 'x' ? car.dir * HALF_PI : 0;
    car.model.position.set(x, ROAD_Y, z);
    return true;
  }

  function turnRound(car, dt) {
    car.turn += (2.4 * dt) / 1.5;
    const t = Math.min(Math.PI, car.turn);
    car.model.position.set(mx - Math.cos(t) * 0.85, ROAD_Y, U_TURN + Math.sin(t) * 2);
    car.model.rotation.y = Math.atan2(Math.sin(t) * 0.85, Math.cos(t) * 2);
    car.x = car.model.position.x;
    car.z = car.model.position.z;
    car.heading = car.model.rotation.y;
    if (car.turn < Math.PI) return;
    car.turn = null;
    car.dir = -1;
    car.lane = mx + 0.85;
    car.pos = U_TURN;
    car.speed = 2.4;
  }

  function update(dt, player) {
    const { cull } = drawDistance();
    for (let k = 0; k < cars.length; k++) {
      const car = cars[k];
      if (car.hijacked) continue;
      const { position } = car.model;
      car.model.visible = Math.hypot(position.x - player.x, position.z - player.z) < cull;
      if (car.turn !== null) {
        turnRound(car, dt);
        continue;
      }
      const along = car.axis === 'x';
      let desired = car.cruise;
      if (along || car.uturn) {
        const lo = along ? NS_ROAD.x0 : EW_ROAD.z0;
        const hi = along ? NS_ROAD.x1 : EW_ROAD.z1;
        const front = car.pos + car.dir * car.half;
        const gap = car.dir > 0 ? lo - front : front - hi;
        const past = car.dir > 0 ? car.pos - car.half > hi : car.pos + car.half < lo;
        if (past || gap > 4) crossing.delete(car);
        else if (!crossing.has(car)) {
          if (junctionFree(car)) crossing.add(car);
          else desired *= THREE.MathUtils.clamp((gap - 1.9) / 2, 0, 1);
        }
      }
      const front = car.pos + car.dir * car.half;
      const ahead = ((along ? player.x : player.z) - front) * car.dir;
      const off = Math.abs((along ? player.z : player.x) - car.lane);
      if (off < 1.35 && ahead > -1.8 && ahead < 3.4) desired *= THREE.MathUtils.clamp((ahead - 0.7) / 2, 0, 1);
      // Ease up gently if the player walks right up alongside the door
      const playerDist = Math.hypot(position.x - player.x, position.z - player.z);
      if (playerDist < 3.4) desired = Math.min(desired, 0.8);

      car.speed += (desired - car.speed) * Math.min(1, dt * 5);
      car.pos += car.dir * car.speed * dt;
      if (car.uturn && car.dir > 0 && car.pos >= U_TURN) {
        car.turn = 0;
        crossing.delete(car);
        continue;
      }
      if (!along && car.uturn && car.pos < -RANGE) {
        car.dir = 1;
        car.lane = mx - 0.85;
        car.pos = -RANGE;
      } else if (!along && !car.uturn) {
        if (car.pos > car.max) { car.pos = car.max; car.dir = -1; car.lane += 1.7; }
        else if (car.pos < car.min) { car.pos = car.min; car.dir = 1; car.lane -= 1.7; }
      } else if (along && car.pos * car.dir > RANGE) car.pos = -car.dir * RANGE;
      if (!along) car.model.rotation.y = car.dir > 0 ? 0 : Math.PI;
      if (along) position.set(car.pos, ROAD_Y, car.lane);
      else position.set(car.lane, ROAD_Y, car.pos);
      car.x = position.x;
      car.z = position.z;
      car.heading = car.model.rotation.y;
    }
  }
  update(0, { x: 0, z: 99 });

  return { group, update, cars, hijack, release };
}
