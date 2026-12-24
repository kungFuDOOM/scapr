// Cinder Yard: iron sheds, rail spurs and rolling stock, a travelling crane and
// everything that has been left lying about. The layout is in wildPlans.js.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { heightAt } from './layout.js';
import {
  FENCES, FLOODLIGHTS, HAZARD_KERBS, LOADING_DOCK, PIPE_RUN, RAILS, ROLLING_STOCK, SHEDS, STACKS, TANKS, WATER_TOWER,
  WEIGH_OFFICE, YARD_CLUTTER, YARD_CONTAINERS, YARD_CRANE, shedBounds, walkLine,
} from './wildPlans.js';

const HALF_PI = Math.PI / 2;
const DARK = 0x2b2824;
const IRON = 0x3c3a37;
const STEEL = 0x5f615c;
const RUST = 0x7a4a34;
const YELLOW = 0xc79a34;
const TIMBER = 0x76604a;
const BRICK = 0x7f5646;
const CONCRETE = 0x86806f;
const PATCHES = [0x7d4d36, 0x6b625a, 0x8a6a4c, 0x5a5f5c];
const CANS = [0x7a4336, 0x4b5a50, 0x6d6242, 0x48545c, 0x7a5a3c];

// ---------------------------------------------------------------- sheds
// Drawn round the origin with the ridge along x and the doors toward +z.

/** A roll-up door set back between posts, under a sloping hood. */
function bay(b, x, front, height, state) {
  const w = 2.7;
  const h = Math.min(3, height * 0.76);
  b.box(w, h, 0.06, x, h / 2, front + 0.03, 0x1b1917);
  const shut = [1, 0.62, 0.22][state];
  const drop = h * shut;
  b.box(w - 0.1, drop, 0.08, x, h - drop / 2, front + 0.08, 0x7c7467, { tex: 'concrete', ao: 0.8 });
  for (let y = h - 0.16; y > h - drop; y -= 0.24) b.box(w - 0.1, 0.05, 0.13, x, y, front + 0.1, 0x565047);
  if (shut === 1) b.box(0.9, 0.5, 0.05, x + 0.4, 0.4, front + 0.14, RUST, { tex: 'rusted' });
  for (const s of [-1, 1]) {
    b.box(0.26, h + 0.16, 0.42, x + s * (w / 2 + 0.1), h / 2, front + 0.18, IRON, { bucket: 'metal', ao: 0.7 });
    b.box(0.3, 0.95, 0.46, x + s * (w / 2 + 0.1), 0.48, front + 0.2, YELLOW, { tex: 'hazard' });
  }
  b.box(w + 0.5, 0.34, 0.44, x, h + 0.2, front + 0.18, IRON, { bucket: 'metal' });
  b.box(w + 0.8, 0.08, 1.15, x, h + 0.42, front + 0.62, 0x6b5648, { tex: 'rusted', rx: 0.24 });
  for (const s of [-1, 1]) b.box(0.06, 0.06, 1, x + s * (w / 2), h + 0.14, front + 0.6, IRON, { rx: -0.35 });
  b.box(0.24, 0.12, 0.2, x, h + 0.24, front + 0.46, 0xe0b070, { bucket: 'glow', boost: 1.8 });
}

function dirtyWindow(b, x, y, z, w = 1.1, h = 0.8) {
  b.box(w + 0.16, h + 0.16, 0.08, x, y, z + 0.02, 0x4a4640);
  b.box(w, h, 0.06, x, y, z + 0.06, 0x55625e, { bucket: 'metal', ao: 0.7 });
  b.box(w, 0.05, 0.05, x, y, z + 0.1, 0x3a3733);
  for (const s of [-0.17, 0.17]) b.box(0.05, h, 0.05, x + s * w, y, z + 0.1, 0x3a3733);
  b.box(w + 0.3, 0.07, 0.18, x, y - h / 2 - 0.1, z + 0.08, 0x6d685d);
}

/** Two sheet-iron slopes with laps, patches and a capped ridge. */
function pitchedRoof(b, rng, { w, d, h, rise, wall, roof, holes }) {
  const over = 0.55;
  const run = d / 2 + over;
  const pitch = Math.atan2(rise, d / 2);
  const slope = run / Math.cos(pitch);
  const drop = Math.tan(pitch) * over;
  b.prism([[-d / 2, 0], [d / 2, 0], [0, rise - 0.04]], w, 0, h, 0, wall, { tex: 'rusted', jitter: 0.05 });
  for (const s of [-1, 1]) {
    /** Lay something on this slope: `along` the ridge, `down` it from 0 to 1. */
    const lay = (sw, sl, along, down, lift, hex, opts) => b.box(sw, 0.1, sl, along, h + rise - (rise + drop) * down + lift, s * run * down, hex, { rx: s * pitch, ...opts });
    lay(w + 1, slope, 0, 0.5, 0.08, roof, { tex: 'corrugated', ao: 0.86 });
    for (let k = 0; k <= Math.round(w / 2.1); k++) {
      const x = -w / 2 - 0.4 + (k * (w + 0.8)) / Math.round(w / 2.1);
      lay(0.12, slope, x, 0.5, 0.14, 0x4b4038);
    }
    lay(w + 1, 0.1, 0, 0.52, 0.15, 0x4b4038);
    for (let k = 0; k < Math.round(w / 3); k++) {
      lay(rng.range(1, 1.9), slope * 0.36, rng.range(-w / 2 + 1, w / 2 - 1), rng.pick([0.26, 0.74]), 0.13, rng.pick(PATCHES), { tex: 'rusted' });
    }
    if (holes) {
      for (const [x, down] of [[-6.4, 0.3], [1.6, 0.68], [8.2, 0.36]]) {
        lay(1.5, slope * 0.24, x, down, 0.16, 0x1d1a17);
        for (const e of [-0.4, 0.1, 0.5]) lay(0.1, slope * 0.25, x + e, down, 0.18, 0x5d4a38); // bare battens
      }
    }
    b.box(w + 1.05, 0.16, 0.18, 0, h - drop + 0.02, s * (run + 0.06), 0x4a4640, { bucket: 'metal' }); // gutter
    for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) b.cyl(0.07, 0.07, h - 0.3, 5, x, h / 2, s * (d / 2 + 0.12), 0x4a4640, { bucket: 'metal' });
  }
  b.box(w + 1.05, 0.14, 0.5, 0, h + rise + 0.12, 0, 0x4e4740, { tex: 'rusted' });
  for (let x = -w / 2 + 2; x < w / 2 - 1; x += 4.2) {
    b.box(1.7, 0.62, 0.85, x, h + rise + 0.4, 0, 0x5a5248, { tex: 'corrugated', ao: 0.75 });
    b.prism([[-0.65, 0], [0.65, 0], [0, 0.36]], 1.95, x, h + rise + 0.7, 0, 0x4b433b, { tex: 'rusted' });
  }
  const vx = w / 2 - 1.6;
  b.cyl(0.24, 0.28, 1.5, 7, vx, h + rise * 0.6 + 0.5, d * 0.22, 0x565049, { bucket: 'metal' });
  b.cone(0.42, 0.34, 7, vx, h + rise * 0.6 + 1.45, d * 0.22, 0x47413b, { bucket: 'metal' });
}

/** North-light teeth: a glazed upright toward the camera, a long slope behind. */
function sawtoothRoof(b, rng, { w, d, h, rise, wall, roof, saw }) {
  const depth = d / saw;
  const pitch = Math.atan2(rise, depth);
  for (let k = 0; k < saw; k++) {
    const back = -d / 2 + k * depth;
    b.prism([[0, 0], [depth, 0], [depth, rise]], w, 0, h, back, wall, { tex: 'rusted', jitter: 0.05 });
    const slope = Math.hypot(depth, rise) + 0.35;
    b.box(w + 0.7, 0.1, slope, 0, h + rise / 2 + 0.1, back + depth / 2 + 0.06, roof, { tex: 'corrugated', rx: -pitch });
    b.box(w * 0.3, 0.1, slope * 0.4, rng.range(-w * 0.3, w * 0.3), h + rise * 0.4 + 0.16, back + depth * 0.4, rng.pick(PATCHES), { tex: 'rusted', rx: -pitch });
    const face = back + depth;
    b.box(w - 0.7, rise * 0.62, 0.07, 0, h + rise * 0.48, face + 0.03, 0x5b6a64, { bucket: 'metal', ao: 0.72 });
    for (let x = -w / 2 + 0.35; x <= w / 2 - 0.3; x += (w - 0.7) / 9) b.box(0.07, rise * 0.66, 0.08, x, h + rise * 0.48, face + 0.07, IRON);
    b.box(w - 0.6, 0.06, 0.08, 0, h + rise * 0.48, face + 0.07, IRON);
    b.box(w + 0.75, 0.16, 0.34, 0, h + rise + 0.08, face + 0.08, 0x4b433b, { tex: 'rusted' });
  }
  b.box(w + 0.5, 0.18, 0.3, 0, h + 0.02, d / 2 + 0.12, 0x4a4640, { bucket: 'metal' });
}

function shed(b, rng, spec) {
  const { w, d, h, wall, bays, saw } = spec;
  const front = d / 2;
  b.box(w, h + 0.4, d, 0, h / 2 - 0.2, 0, wall, { tex: 'rusted', ao: 0.8 });
  b.box(w + 0.24, 0.95, d + 0.24, 0, 0.12, 0, CONCRETE, { tex: 'concrete', ao: 0.7 });
  for (let x = -w / 2; x <= w / 2 + 0.01; x += w / Math.round(w / 3)) {
    if (bays.some((at) => Math.abs(at - x) < 1.75)) continue;
    b.box(0.2, h, 0.2, x, h / 2, front + 0.1, 0x4b443c, { bucket: 'metal' });
  }
  for (let z = -d / 2; z <= d / 2 + 0.01; z += d / 3) {
    for (const s of [-1, 1]) b.box(0.2, h, 0.2, s * (w / 2 + 0.06), h / 2, z, 0x4b443c, { bucket: 'metal' });
  }
  b.box(w + 0.12, 0.16, d + 0.12, 0, h * 0.86, 0, 0x54493e, { tex: 'rusted' });
  // rust running down from the sheet laps
  for (let k = 0; k < Math.round(w / 1.6); k++) {
    const len = rng.range(0.6, h * 0.5);
    b.box(rng.range(0.12, 0.34), len, 0.03, rng.range(-w / 2 + 0.3, w / 2 - 0.3), h * 0.84 - len / 2, front + 0.02, rng.pick([0x6e3f2a, 0x5c3a2a]));
  }
  (saw ? sawtoothRoof : pitchedRoof)(b, rng, spec);
  bays.forEach((x, k) => bay(b, x, front, h, (k + w) % 3 | 0));
  for (let k = 1; k < bays.length; k++) {
    const gap = bays[k] - bays[k - 1];
    if (gap > 5) for (const o of [-1.1, 1.1]) dirtyWindow(b, (bays[k] + bays[k - 1]) / 2 + o, h * 0.55, front);
  }
  // the gable end that faces the camera: windows, a flue and a meter box
  b.at(w / 2, 0, 0, HALF_PI, () => {
    for (const x of [-d * 0.25, d * 0.25]) dirtyWindow(b, x, h * 0.55, 0.02, 1.2, 0.95);
    if (!saw) b.cyl(0.42, 0.42, 0.12, 8, 0, h + spec.rise * 0.4, 0.04, 0x2c2925, { rx: HALF_PI });
    b.box(0.55, 0.75, 0.24, 0, 1.25, 0.12, 0x5d6259, { bucket: 'metal' });
    b.cyl(0.09, 0.09, h - 1.4, 6, 0, h / 2 + 0.75, 0.14, STEEL, { bucket: 'metal' });
  });
  // a service pipe along the front, over the hoods
  const y = h * 0.93;
  b.cyl(0.13, 0.13, w * 0.72, 6, -w * 0.08, y, front + 0.28, 0x6d6759, { bucket: 'metal', rz: HALF_PI });
  b.cyl(0.13, 0.13, y - 0.2, 6, w * 0.28, y / 2, front + 0.28, 0x6d6759, { bucket: 'metal' });
  for (let x = -w * 0.4; x < w * 0.28; x += 2.2) b.box(0.12, 0.36, 0.4, x, y, front + 0.2, IRON);
}

function smokestack(b, h, r, kind) {
  if (kind === 'steel') {
    b.cyl(r * 0.92, r, h, 9, 0, h / 2, 0, 0x5f5850, { bucket: 'metal', tex: 'rusted', ao: 0.8 });
    for (let y = 1.6; y < h; y += 2.1) b.cyl(r * 1.1, r * 1.1, 0.14, 9, 0, y, 0, 0x443e38, { bucket: 'metal' });
    b.cyl(r * 1.25, r, 0.4, 9, 0, h, 0, 0x2e2a27, { bucket: 'metal' });
    for (const a of [0.8, 2.9, 5]) b.cyl(0.02, 0.02, h * 0.62, 3, Math.sin(a) * h * 0.17, h * 0.3, Math.cos(a) * h * 0.17, 0x47433d, { ry: a, rx: -0.54 });
  } else {
    b.box(r * 2.5, 1.4, r * 2.5, 0, 0.5, 0, BRICK, { tex: 'brick', ao: 0.7 });
    b.cyl(r * 0.72, r, h - 1, 9, 0, h / 2 + 0.5, 0, BRICK, { tex: 'brick', ao: 0.82 });
    for (const [y, k] of [[h * 0.42, 0.95], [h * 0.7, 0.86]]) b.cyl(r * k, r * k, 0.13, 9, 0, y, 0, IRON, { bucket: 'metal' });
    b.cyl(r * 0.98, r * 0.78, 0.42, 9, 0, h + 0.05, 0, 0x6c4a3d, { tex: 'brick' });
    b.cyl(r * 0.86, r * 0.9, 0.3, 9, 0, h + 0.4, 0, 0x3a332e, { tex: 'brick' });
  }
  for (let y = 0.8; y < h - 0.5; y += 0.42) b.box(0.34, 0.04, 0.05, 0, y, r * (kind === 'steel' ? 1.02 : 1 - (y / h) * 0.24) + 0.08, IRON); // rungs
}

// ---------------------------------------------------------------- rails
// Rolling stock is drawn along z on a rail at y = 0.16.

function truckFrame(b) {
  b.box(1.5, 0.24, 4.7, 0, 0.72, 0, IRON, { bucket: 'metal' });
  for (const z of [-1.5, 1.5]) {
    b.box(1.35, 0.26, 1.35, 0, 0.5, z, DARK, { bucket: 'metal' });
    for (const dz of [-0.42, 0.42]) {
      for (const x of [-0.46, 0.46]) b.cyl(0.29, 0.29, 0.12, 9, x, 0.42, z + dz, 0x4c4640, { bucket: 'metal', rz: HALF_PI });
    }
  }
  for (const s of [-1, 1]) {
    b.box(1.7, 0.3, 0.14, 0, 0.74, s * 2.4, RUST, { tex: 'rusted' });
    b.box(0.2, 0.18, 0.36, 0, 0.7, s * 2.56, DARK, { bucket: 'metal' });
  }
}

const STOCK = {
  boxcar(b, rng, hex) {
    truckFrame(b);
    b.box(2, 1.72, 4.6, 0, 1.7, 0, hex, { tex: 'planks', ao: 0.7 });
    for (const s of [-1, 1]) {
      for (let z = -2.2; z <= 2.21; z += 0.88) b.box(0.07, 1.74, 0.09, s * 1.02, 1.7, z, 0x453a32);
      b.box(0.1, 1.5, 1.35, s * 1.05, 1.66, 0, 0x5f4a3b, { tex: 'rusted' });
      b.box(0.1, 0.09, 2.9, s * 1.09, 2.45, 0.4, IRON, { bucket: 'metal' });
      b.box(0.05, 0.36, 0.7, s * 1.06, 1.95, 1.55, 0xa99f88);
      b.box(1.9, 1.6, 0.06, 0, 1.7, s * 2.32, 0x5b4638, { tex: 'corrugated' });
    }
    b.at(0, 2.55, 0, HALF_PI, () => b.prism([[-1.12, 0], [1.12, 0], [0.62, 0.3], [-0.62, 0.3]], 4.9, 0, 0, 0, 0x584a40, { tex: 'tar' }));
    b.box(0.42, 0.07, 4.7, 0, 2.9, 0, TIMBER, { tex: 'planks' });
    b.box(0.8, 0.05, 0.9, rng.range(-0.3, 0.3), 2.87, -1.2, RUST, { tex: 'rusted' });
  },
  tanker(b, rng, hex) {
    truckFrame(b);
    b.cyl(0.92, 0.92, 4.3, 11, 0, 1.75, 0, hex, { bucket: 'metal', tex: 'rusted', rx: HALF_PI });
    for (const s of [-1, 1]) b.cyl(0.55, 0.92, 0.26, 11, 0, 1.75, s * 2.27, hex, { bucket: 'metal', rx: s * HALF_PI });
    for (const z of [-1.4, 0, 1.4]) b.cyl(0.96, 0.96, 0.1, 11, 0, 1.75, z, IRON, { bucket: 'metal', rx: HALF_PI });
    b.cyl(0.42, 0.42, 0.5, 9, 0, 2.75, 0, 0x54514b, { bucket: 'metal' });
    b.cyl(0.5, 0.5, 0.09, 9, 0, 3.02, 0, IRON, { bucket: 'metal' });
    b.box(0.1, 1.2, 0.4, 0.98, 1.7, 0.5, 0x2e2a26); // spilled oil
  },
  gondola(b, rng, hex) {
    truckFrame(b);
    for (const s of [-1, 1]) {
      b.box(0.1, 0.95, 4.6, s * 0.98, 1.3, 0, hex, { tex: 'rusted', ao: 0.75 });
      b.box(2, 0.95, 0.1, 0, 1.3, s * 2.28, hex, { tex: 'rusted', ao: 0.75 });
      b.box(0.18, 0.1, 4.7, s * 1, 1.8, 0, IRON, { bucket: 'metal' });
      for (let z = -2; z <= 2; z += 1) b.box(0.1, 0.95, 0.12, s * 1.06, 1.3, z, 0x453a32);
    }
    b.box(1.86, 0.5, 4.4, 0, 1.2, 0, 0x2e2b28, { tex: 'gravel' });
    for (let k = 0; k < 9; k++) b.rock(rng.range(0.3, 0.5), rng.range(-0.5, 0.5), 1.48, -1.8 + k * 0.45, 0x35312d, { tex: 'gravel', scale: [1.2, 0.7, 1], ry: rng() * 6, jitter: 0.2 });
  },
  flatcar(b) {
    truckFrame(b);
    b.box(2, 0.14, 4.7, 0, 0.92, 0, TIMBER, { tex: 'planks', ao: 0.85 });
    for (const [x, y] of [[-0.5, 1.2], [0, 1.2], [0.5, 1.2], [-0.25, 1.58], [0.25, 1.58]]) {
      b.cyl(0.22, 0.22, 4, 8, x, y, 0, 0x74604c, { bucket: 'metal', tex: 'rusted', rx: HALF_PI });
      for (const s of [-1, 1]) b.cyl(0.16, 0.16, 0.03, 8, x, y, s * 2.01, 0x191715, { rx: HALF_PI });
    }
    for (const s of [-1, 1]) for (const z of [-1.4, 1.4]) b.box(0.09, 0.85, 0.12, s * 0.86, 1.36, z, IRON, { bucket: 'metal' });
  },
  shunter(b, rng, hex) {
    truckFrame(b);
    b.box(1.9, 0.16, 4.9, 0, 0.92, 0, IRON, { bucket: 'metal' });
    b.box(1.3, 1.05, 2.7, 0, 1.5, 0.85, hex, { bucket: 'metal', ao: 0.75 });
    for (let z = 0; z < 2; z += 0.3) for (const s of [-1, 1]) b.box(0.05, 0.6, 0.14, s * 0.67, 1.5, z + 0.1, DARK);
    b.box(1.8, 1.9, 1.7, 0, 1.92, -1.4, hex, { bucket: 'metal', ao: 0.75 });
    b.box(2.1, 0.13, 2, 0, 2.93, -1.4, DARK, { tex: 'tar' });
    for (const s of [-1, 1]) b.box(0.05, 0.62, 1.1, s * 0.91, 2.3, -1.4, 0x33413f, { bucket: 'metal' });
    for (const z of [-2.27, -0.53]) b.box(1.2, 0.6, 0.05, 0, 2.35, z, 0x33413f, { bucket: 'metal' });
    b.cyl(0.13, 0.16, 0.8, 7, 0.3, 2.35, 1.3, DARK, { bucket: 'metal' });
    for (const s of [-1, 1]) b.box(1.86, 0.5, 0.1, 0, 0.86, s * 2.5, YELLOW, { tex: 'hazard' });
    b.box(0.26, 0.26, 0.12, 0, 1.75, 2.24, 0xf0d9a0, { bucket: 'glow', boost: 2 });
  },
};

function rails(chunks) {
  for (const { x, z0, z1, stop } of RAILS) {
    for (let from = z0; from < z1 - 0.01; from += 11) {
      const to = Math.min(z1, from + 11);
      const mid = (from + to) / 2;
      const b = chunks.at(x, mid);
      const y = heightAt(x, mid);
      for (const s of [-0.46, 0.46]) {
        b.box(0.1, 0.12, to - from, x + s, y + 0.12, mid, 0x6b5a4c, { bucket: 'metal' });
        b.box(0.05, 0.02, to - from, x + s, y + 0.19, mid, 0x9a958a, { bucket: 'metal' });
      }
      for (let z = from + 0.4; z < to; z += 0.95) b.box(1.65, 0.12, 0.3, x, heightAt(x, z) + 0.02, z, 0x54463a, { tex: 'planks', ry: Math.sin(z * 7) * 0.05 });
    }
    const b = chunks.at(x, stop);
    const s = stop === z0 ? -1 : 1;
    b.at(x, heightAt(x, stop), stop, 0, () => {
      for (const px of [-0.5, 0.5]) {
        b.box(0.16, 1.15, 0.16, px, 0.55, 0, IRON, { bucket: 'metal' });
        b.box(0.13, 1.3, 0.13, px, 0.45, s * 0.42, IRON, { bucket: 'metal', rx: -s * 0.75 });
      }
      b.box(1.7, 0.42, 0.24, 0, 0.95, -s * 0.1, YELLOW, { tex: 'hazard' });
    });
  }
}

// ---------------------------------------------------------------- the rest

function crane(b) {
  const { x0, x1, z0, z1, h } = YARD_CRANE;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  const paint = 0x8d7344;
  b.at(cx, heightAt(cx, cz), cz, 0, () => {
    const hx = (x1 - x0) / 2;
    const hz = (z1 - z0) / 2;
    const reach = Math.hypot(h, hz - 0.8);
    const lean = Math.atan2(hz - 0.8, h);
    for (const s of [-1, 1]) {
      const x = s * hx;
      for (const e of [-1, 1]) {
        b.box(0.34, reach, 0.34, x, h / 2, e * (hz + 0.8) / 2, paint, { bucket: 'metal', tex: 'rusted', rx: -e * lean });
        b.box(0.42, 1, 0.44, x, 0.5, e * (hz - 0.12), YELLOW, { tex: 'hazard' });
        b.cyl(0.24, 0.24, 0.2, 9, x, 0.24, e * (hz + 0.1), DARK, { bucket: 'metal', rz: HALF_PI });
      }
      b.box(0.24, 0.24, hz * 1.5, x, 1.9, 0, paint, { bucket: 'metal' });
      b.box(0.2, 0.2, hz * 1.05, x, 4.3, 0, paint, { bucket: 'metal' });
      for (const r of [0.62, -0.62]) b.box(0.1, 3, 0.1, x, 3.1, 0, 0x6e5a38, { bucket: 'metal', rx: r });
    }
    for (const z of [-0.8, 0.8]) {
      b.box(hx * 2 + 1.8, 0.34, 0.24, 0, h, z, paint, { bucket: 'metal', tex: 'rusted' });
      b.box(hx * 2 + 1.8, 0.14, 0.14, 0, h + 0.85, z, paint, { bucket: 'metal' });
      for (let k = 0; k < 8; k++) {
        const x = -hx - 0.4 + (k + 0.5) * ((hx * 2 + 0.8) / 8);
        b.box(0.08, 1.12, 0.08, x, h + 0.44, z, 0x6e5a38, { bucket: 'metal', rz: k % 2 ? 0.7 : -0.7 });
      }
    }
    b.box(1.1, 0.5, 2, 0.2, h + 0.3, 0, IRON, { bucket: 'metal' });
    b.cyl(0.26, 0.26, 1.1, 8, 0.2, h + 0.7, 0, 0x54504a, { bucket: 'metal', rx: HALF_PI });
    for (const z of [-0.12, 0.12]) b.cyl(0.025, 0.025, 2.9, 4, 0.2, h - 1.4, z, 0x24211e);
    b.box(0.44, 0.5, 0.44, 0.2, h - 3, 0, YELLOW, { tex: 'hazard' });
    b.box(0.08, 0.4, 0.08, 0.2, h - 3.4, 0, IRON, { bucket: 'metal' });
    b.box(1.1, 1.15, 1.2, hx - 0.1, h - 0.95, 0, 0x5c6a62, { bucket: 'metal', ao: 0.8 }); // the driver's box
    b.box(0.9, 0.5, 1.26, hx - 0.2, h - 0.75, 0, 0x2e3937, { bucket: 'metal' });
  });
}

function container(b, rng, stacked) {
  for (let k = 0; k < stacked; k++) {
    const hex = rng.pick(CANS);
    b.at(k * 0.12, k * 2.15, 0, rng.range(-0.03, 0.03), () => {
      b.box(4.9, 2.05, 2.05, 0, 1.08, 0, hex, { tex: 'rusted', ao: 0.72 });
      for (const y of [0.1, 2.06]) for (const z of [-1.02, 1.02]) b.box(5, 0.16, 0.14, 0, y, z, 0x453c34, { bucket: 'metal' });
      for (const x of [-2.45, 2.45]) for (const z of [-1.02, 1.02]) b.box(0.16, 2.1, 0.16, x, 1.08, z, 0x453c34, { bucket: 'metal' });
      for (const z of [-0.6, -0.2, 0.2, 0.6]) b.box(0.05, 1.8, 0.05, 2.49, 1.08, z, 0x8b8474, { bucket: 'metal' });
      b.box(1.5, 0.42, 0.03, -1.2, 1.5, 1.045, 0xa39a84); // a painted-out number
    });
  }
}

function tank(b, r, h) {
  b.cyl(r + 0.2, r + 0.2, 0.4, 12, 0, 0, 0, CONCRETE, { tex: 'concrete' });
  b.cyl(r, r, h, 12, 0, h / 2, 0, 0x7d6c58, { bucket: 'metal', tex: 'rusted', ao: 0.72 });
  b.cone(r + 0.12, 0.7, 12, 0, h + 0.33, 0, 0x5d4f43, { bucket: 'metal', tex: 'rusted' });
  for (const y of [h * 0.33, h * 0.68]) b.cyl(r + 0.05, r + 0.05, 0.12, 12, 0, y, 0, 0x4b443c, { bucket: 'metal' });
  for (let y = 0.4; y < h; y += 0.36) b.box(0.4, 0.04, 0.05, 0, y, r + 0.1, IRON);
  b.cyl(0.16, 0.16, 1.6, 6, r + 0.5, 0.55, 0.3, STEEL, { bucket: 'metal', rz: HALF_PI });
}

function waterTower(b, h, r) {
  for (const a of [0.785, 2.356, 3.927, 5.498]) {
    b.box(0.24, h + 0.3, 0.24, Math.sin(a) * r * 0.82, h / 2, Math.cos(a) * r * 0.82, 0x594d41, { bucket: 'metal', ry: a, rx: -0.07 });
  }
  for (const y of [h * 0.35, h * 0.72]) for (const s of [-1, 1]) {
    b.box(r * 1.35, 0.13, 0.13, 0, y, s * r * 0.62, 0x594d41, { bucket: 'metal' });
    b.box(0.13, 0.13, r * 1.35, s * r * 0.62, y, 0, 0x594d41, { bucket: 'metal' });
    b.box(0.07, h * 0.52, 0.07, 0, h * 0.53, s * r * 0.62, 0x4a4037, { bucket: 'metal', rz: 0.75 });
    b.box(0.07, h * 0.52, 0.07, s * r * 0.62, h * 0.53, 0, 0x4a4037, { bucket: 'metal', rx: 0.75 });
  }
  b.cyl(r + 0.25, r + 0.25, 0.2, 12, 0, h, 0, TIMBER, { tex: 'planks' });
  b.cyl(r, r, 2.6, 12, 0, h + 1.4, 0, 0x7b6048, { tex: 'corrugated', ao: 0.78 });
  for (const y of [0.5, 1.4, 2.3]) b.cyl(r + 0.05, r + 0.05, 0.1, 12, 0, h + y, 0, IRON, { bucket: 'metal' });
  b.cone(r + 0.35, 1, 12, 0, h + 3.2, 0, 0x5b4a40, { tex: 'rusted' });
  b.cyl(0.18, 0.18, h, 7, 0, h / 2, 0, STEEL, { bucket: 'metal' });
}

function fence(chunks, [x0, x1, z, kind]) {
  for (const { x } of walkLine([[x0, z], [x1, z]], 2)) {
    const b = chunks.at(x, z);
    const rng = rngFor('fence', x, z);
    b.at(x, heightAt(x, z), z, 0, () => {
      b.box(0.13, 2.2, 0.13, -1, 0.95, 0, 0x4a453e, { bucket: 'metal' });
      if (kind === 'sheet') {
        b.box(1.98, 1.75, 0.07, 0, 0.95, 0.07, rng.pick([0x7a6452, 0x6d6a60, 0x82583f, 0x66695f]), { tex: 'rusted', ao: 0.7, rz: rng.range(-0.02, 0.02) });
        b.box(2, 0.09, 0.09, 0, 1.45, 0, 0x4a453e);
      } else {
        for (const y of [0.12, 1.9]) b.box(2, 0.06, 0.06, 0, y, 0, 0x5c574e, { bucket: 'metal' });
        for (let k = 0; k < 7; k++) {
          for (const s of [-1, 1]) b.box(0.025, 2.0, 0.02, -0.86 + k * 0.29, 1, s * 0.01, 0x77736a, { bucket: 'metal', rz: s * 0.5 });
        }
      }
      b.box(0.05, 0.05, 0.42, -1, 2.1, 0.14, 0x4a453e, { rx: 0.7 });
    });
  }
  for (const x of [x0, x1]) {
    chunks.at(x, z).box(0.3, 2.5, 0.3, x, heightAt(x, z) + 1.1, z, IRON, { bucket: 'metal' });
    chunks.at(x, z).box(0.36, 0.7, 0.36, x, heightAt(x, z) + 0.4, z, YELLOW, { tex: 'hazard' });
  }
}

const CLUTTER = {
  coil(b) {
    for (const [x, r] of [[-0.35, 0.55], [0.45, 0.45]]) {
      b.cyl(r, r, 0.62, 11, x, r, 0, 0x7b6350, { bucket: 'metal', tex: 'rusted', rx: HALF_PI });
      b.cyl(r * 0.45, r * 0.45, 0.64, 9, x, r, 0, 0x201d1a, { rx: HALF_PI });
    }
  },
  pipes(b) {
    for (const [z, y] of [[-0.34, 0.2], [0, 0.2], [0.34, 0.2], [-0.17, 0.5], [0.17, 0.5]]) b.cyl(0.17, 0.17, 2.6, 7, 0, y, z, 0x6f5e4e, { bucket: 'metal', tex: 'rusted', rz: HALF_PI });
    for (const x of [-0.9, 0.9]) b.box(0.14, 0.14, 1.2, x, 0.04, 0, TIMBER);
  },
  pallets(b, rng) {
    for (let k = 0; k < 4; k++) {
      b.box(1.15, 0.05, 1, rng.range(-0.05, 0.05), 0.16 + k * 0.18, 0, 0x88704f, { tex: 'planks', ry: rng.range(-0.1, 0.1) });
      for (const z of [-0.4, 0, 0.4]) b.box(1.1, 0.12, 0.1, 0, 0.07 + k * 0.18, z, 0x5e4c38);
    }
  },
  scrap(b, rng) {
    b.rock(0.95, 0, 0.1, 0, 0x54483e, { tex: 'gravel', scale: [1.2, 0.5, 1], jitter: 0.2 });
    for (let k = 0; k < 11; k++) {
      b.box(rng.range(0.4, 1.1), 0.06, rng.range(0.25, 0.7), rng.range(-0.8, 0.8), rng.range(0.25, 0.65), rng.range(-0.7, 0.7), rng.pick(PATCHES), {
        tex: 'rusted', ry: rng() * 6, rx: rng.range(-0.7, 0.7), rz: rng.range(-0.6, 0.6),
      });
    }
    b.cyl(0.4, 0.4, 0.13, 10, 0.5, 0.62, 0.35, 0x4b4238, { bucket: 'metal', rx: 0.8 });
  },
  coal(b, rng) {
    b.cone(1.35, 1.05, 8, 0, 0.42, 0, 0x2b2826, { tex: 'gravel', jitter: 0.24 });
    for (let k = 0; k < 9; k++) b.rock(rng.range(0.1, 0.22), Math.sin(k * 0.7) * 1.4, 0.08, Math.cos(k * 0.7) * 1.4, 0x322e2b, { ry: k });
  },
  wheels(b) {
    for (const z of [-0.5, 0, 0.5]) {
      b.cyl(0.07, 0.07, 1.2, 6, 0, 0.36, z, 0x5b5148, { bucket: 'metal', rz: HALF_PI });
      for (const x of [-0.46, 0.46]) b.cyl(0.36, 0.36, 0.11, 10, x, 0.36, z, 0x6a4c3b, { bucket: 'metal', rz: HALF_PI });
    }
  },
};

function weighOffice(b, { w, d, h }) {
  b.box(w, h + 0.4, d, 0, h / 2 - 0.2, 0, BRICK, { tex: 'brick', ao: 0.72 });
  b.box(w + 0.2, 0.5, d + 0.2, 0, 0.05, 0, CONCRETE, { tex: 'concrete' });
  b.prism([[-d / 2, 0], [d / 2, 0], [0, 1.05]], w, 0, h, 0, BRICK, { tex: 'brick' });
  const pitch = Math.atan2(1.05, d / 2);
  for (const s of [-1, 1]) b.box(w + 0.7, 0.12, 2.15, 0, h + 0.46, s * d * 0.27, 0x57504a, { tex: 'tar', rx: s * pitch });
  b.box(w + 0.75, 0.13, 0.32, 0, h + 1.13, 0, 0x443f3a);
  b.box(0.55, 1.7, 0.55, -w / 2 + 0.6, h + 0.9, -0.5, BRICK, { tex: 'brick' });
  b.cyl(0.13, 0.16, 0.4, 6, -w / 2 + 0.6, h + 1.9, -0.5, 0x6d4c3c);
  b.box(0.85, 1.75, 0.1, -0.8, 0.95, d / 2 + 0.03, 0x4c5a50, { tex: 'planks' });
  dirtyWindow(b, 0.7, 1.45, d / 2, 1.1, 0.85);
  b.at(w / 2, 0, 0, HALF_PI, () => dirtyWindow(b, 0, 1.45, 0, 1.2, 0.85));
  b.box(1.7, 0.42, 0.06, 0.1, h - 0.12, d / 2 + 0.08, 0xa8977a);
  b.box(1.4, 0.07, 0.02, 0.1, h - 0.12, d / 2 + 0.12, 0x3f3a34);
}

function loadingDock(b, rng) {
  const { x0, z0, x1, z1, h } = LOADING_DOCK;
  const cx = (x0 + x1) / 2;
  const cz = (z0 + z1) / 2;
  b.at(cx, heightAt(cx, cz), cz, 0, () => {
    const w = x1 - x0;
    const d = z1 - z0;
    b.box(w, h + 0.3, d, 0, h / 2 - 0.15, 0, CONCRETE, { tex: 'concrete', ao: 0.7 });
    b.box(w, 0.2, 0.09, 0, h - 0.08, d / 2 + 0.03, YELLOW, { tex: 'hazard' });
    for (const x of [-1.4, 0, 1.4]) b.box(0.24, 0.42, 0.14, x, h - 0.42, d / 2 + 0.06, 0x23211f);
    b.box(0.85, 0.75, 0.8, -1.5, h + 0.38, -0.1, TIMBER, { tex: 'planks', ry: 0.15, ao: 0.75 });
    b.box(0.6, 0.5, 0.6, -1.45, h + 1, -0.1, 0x8a7052, { tex: 'planks', ry: -0.2 });
    b.box(0.7, 0.6, 0.7, -0.5, h + 0.3, 0.05, 0x6b5641, { tex: 'planks', ry: rng.range(-0.2, 0.2) });
    for (const [x, hex] of [[0.8, 0x5a6a5e], [1.35, 0x84503a]]) {
      b.cyl(0.25, 0.25, 0.76, 9, x, h + 0.38, 0, hex, { bucket: 'metal', tex: 'rusted' });
      b.cyl(0.27, 0.27, 0.05, 9, x, h + 0.5, 0, DARK, { bucket: 'metal' });
    }
  });
}

/** Four angled lamps on a pole, as over any marshalling yard. */
function yardLamp(b) {
  b.box(0.5, 0.5, 0.5, 0, 0.1, 0, CONCRETE, { tex: 'concrete' });
  b.cyl(0.07, 0.12, 5, 6, 0, 2.6, 0, 0x55524b, { bucket: 'metal' });
  b.box(1.3, 0.1, 0.1, 0, 5, 0.06, 0x55524b, { bucket: 'metal' });
  for (const x of [-0.45, 0.45]) {
    b.cone(0.3, 0.3, 8, x, 4.92, 0.24, 0x47504a, { bucket: 'metal', rx: 0.5 });
    b.cyl(0.21, 0.21, 0.04, 8, x, 4.79, 0.31, 0xf0d3a0, { bucket: 'glow', boost: 2.6, rx: 0.5 });
  }
  b.box(0.3, 0.42, 0.18, 0, 1.3, 0.14, 0x5d6259, { bucket: 'metal' });
}

/**
 * Returns the sheds as a group of their own: each one fades by itself when it
 * comes between the camera and the player, like the buildings downtown.
 */
export function buildCinderYard({ chunks, kit, materials, occluders, culler }) {
  const put = (x, z, ry, draw) => {
    const b = chunks.at(x, z);
    b.at(x, heightAt(x, z), z, ry, () => draw(b, rngFor('yard', x, z)));
  };
  const sheds = new THREE.Group();
  const batch = createBatch();
  for (const spec of SHEDS) {
    const { x, z, axis } = spec;
    batch.at(x, heightAt(x, z), z, axis === 'x' ? 0 : HALF_PI, () => shed(batch, rngFor('shed', spec.id), spec));
    for (const [sx, sz, h, r, kind, owner] of STACKS) {
      if (owner === spec.id) batch.at(sx, heightAt(sx, sz), sz, 0, () => smokestack(batch, h, r, kind));
    }
    const model = batch.build(materials.make);
    occluders.register(model);
    sheds.add(model);
    culler.add(model);
    const box = shedBounds(spec);
    chunks.at(x, z).decal(box.x1 - box.x0 + 2, box.z1 - box.z0 + 2, x, heightAt(x, z) + 0.03, z, 0x100e08, 'ao');
  }
  for (const [x, z, h, r, kind, owner] of STACKS) if (!owner) put(x, z, 0, (b) => smokestack(b, h, r, kind));

  rails(chunks);
  for (const [kind, x, z, hex] of ROLLING_STOCK) {
    put(x, z, 0, (b, rng) => STOCK[kind](b, rng, hex));
    kit.shadow(x, z, 3.2, 6);
  }
  crane(chunks.at(YARD_CRANE.x0, YARD_CRANE.z0));
  for (const [x, z, stacked, along] of YARD_CONTAINERS) put(x, z, along === 'x' ? 0 : HALF_PI, (b, rng) => container(b, rng, stacked));
  for (const [x, z, r, h] of TANKS) put(x, z, 0, (b) => tank(b, r, h));
  put(WATER_TOWER.x, WATER_TOWER.z, 0, (b) => waterTower(b, WATER_TOWER.h, WATER_TOWER.r));
  put(WEIGH_OFFICE.x, WEIGH_OFFICE.z, 0, (b) => weighOffice(b, WEIGH_OFFICE));
  loadingDock(chunks.at(LOADING_DOCK.x0, LOADING_DOCK.z0), rngFor('dock'));
  FENCES.forEach((run) => fence(chunks, run));

  // one length of flue per leg of the run
  walkLine(PIPE_RUN.points, 1e6).forEach(({ x, z, ry }, k) => {
    const [[ax, az], [bx, bz]] = [PIPE_RUN.points[k], PIPE_RUN.points[k + 1]];
    const length = Math.hypot(bx - ax, bz - az) + 0.3;
    put(x, z, ry, (b) => b.cyl(PIPE_RUN.r, PIPE_RUN.r, length, 8, 0, PIPE_RUN.y, 0, 0x74695a, { bucket: 'metal', tex: 'rusted', rz: HALF_PI }));
  });
  for (const [x, z] of PIPE_RUN.trestles) {
    put(x, z, 0, (b) => {
      for (const s of [-1, 1]) b.box(0.13, PIPE_RUN.y, 0.13, s * 0.32, PIPE_RUN.y / 2 - 0.15, 0, IRON, { bucket: 'metal', rz: s * 0.07 });
      b.box(0.9, 0.13, 0.2, 0, PIPE_RUN.y - 0.32, 0, IRON, { bucket: 'metal' });
      b.box(0.08, 1.7, 0.08, 0, 1.6, 0, IRON, { bucket: 'metal', rz: 0.4 });
    });
  }

  for (const [x0, z0, x1, z1] of HAZARD_KERBS) {
    const x = (x0 + x1) / 2;
    const z = (z0 + z1) / 2;
    chunks.at(x, z).box(x1 - x0, 0.3, z1 - z0, x, heightAt(x, z) + 0.03, z, YELLOW, { tex: 'hazard', jitter: 0.08 });
  }
  for (const [x, z, ry] of FLOODLIGHTS) {
    put(x, z, ry, yardLamp);
    kit.pool(x + Math.sin(ry) * 1.6, z + Math.cos(ry) * 1.6, 7, 0x7d5a30);
  }
  for (const [kind, x, z] of YARD_CLUTTER) {
    if (kind === 'crates') kit.crate(x, z);
    else if (kind === 'drums') kit.barrels(x, z);
    else {
      put(x, z, rngFor('clutter', x, z).range(-0.5, 0.5), CLUTTER[kind]);
      kit.shadow(x, z, 2.4, 2.4);
    }
  }
  return sheds;
}
