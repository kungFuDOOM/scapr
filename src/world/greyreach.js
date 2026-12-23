// Greyreach Highlands: granite tors, broken ledges, cairns, dry-stone walls and
// what people left on the ridge. Where it all stands is in wildPlans.js.
import { rngFor } from './batch.js';
import { heightAt, onRoad } from './layout.js';
import { TRAILS } from './districts.js';
import {
  BENT_PINES, BOTHY, CAIRNS, CRAGS, SIGNPOSTS, STONES, SURVEY_CAMP, TORS, WATCHTOWER, WEATHER_STATION,
  clearOfView, cragLine, footing, trailDistance, walkLine, wallRuns,
} from './wildPlans.js';

const GRANITE = [0x8f8a7e, 0x7f7a6f, 0x9a9486, 0x757067, 0x868073];
const JOINT = 0x4c4841;
const WALLING = [0x847e72, 0x757065, 0x938c7d, 0x686359];
const TIMBER = 0x6b5743;
const TIMBER_DARK = 0x4c3d30;
const WIND = 0.35; // the way everything on the ridge leans

/** Slabs of granite piled on one another, split by dark joints. */
function tor(b, rng, s) {
  const piles = [[0, 0, 1.35, 5], [1.35, 0.35, 0.95, 3], [-1.25, 0.55, 0.85, 3], [0.25, -1.15, 1.0, 4], [0.5, 1.25, 0.65, 1]];
  for (const [px, pz, girth, slabs] of piles) {
    let y = -0.6;
    let r = girth;
    let x = px;
    let z = pz;
    for (let k = 0; k < slabs; k++) {
      const h = rng.range(0.55, 0.88);
      const opts = { ry: rng() * 6, rz: rng.range(-0.05, 0.05), scale: [1.12, 1, 0.92] };
      b.cyl(r * 0.93 * s, r * s, h * s, 7, x * s, (y + h / 2) * s, z * s, rng.pick(GRANITE), { ...opts, tex: 'rock', ao: 0.76, jitter: 0.14 });
      y += h;
      if (k < slabs - 1) b.cyl(r * 0.8 * s, r * 0.8 * s, 0.09 * s, 7, x * s, (y + 0.02) * s, z * s, JOINT, opts);
      y += 0.06;
      r *= rng.range(0.82, 1.04);
      x += rng.range(-0.14, 0.14);
      z += rng.range(-0.14, 0.14);
    }
  }
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + rng();
    const d = rng.range(1.9, 2.5) * s;
    const r = rng.range(0.22, 0.5) * s;
    b.rock(r, Math.sin(a) * d, r * 0.2, Math.cos(a) * d, rng.pick(GRANITE), { tex: 'rock', scale: [1.2, 0.7, 1], ry: rng() * 6, ao: 0.7, jitter: 0.16 });
  }
}

/** A ledge of tilted blocks breaking out of the slope, scree at its foot. */
function crag(chunks, spec, n) {
  const rng = rngFor('crag', n);
  const ry = spec[2];
  const steps = walkLine(cragLine(spec), 1.15);
  steps.forEach(({ x, z }, k) => {
    const y = footing(x, z, 0.7);
    const b = chunks.at(x, z);
    const tall = (1 - Math.abs(k - steps.length / 2) / steps.length) * rng.range(1.5, 2.1);
    b.at(x, y, z, ry, () => {
      b.box(rng.range(1.2, 1.6), tall, rng.range(1.1, 1.5), 0, tall / 2 - 0.4, 0, rng.pick(GRANITE), {
        tex: 'rock', rx: -0.12, rz: rng.range(-0.12, 0.12), ry: rng.range(-0.3, 0.3), ao: 0.66, jitter: 0.14,
      });
      if (rng() > 0.3) {
        b.box(rng.range(0.8, 1.2), tall * 0.55, 0.9, rng.range(-0.3, 0.3), tall * 0.2 - 0.2, 0.85, rng.pick(GRANITE), {
          tex: 'rock', rx: 0.14, ry: rng.range(-0.4, 0.4), ao: 0.66, jitter: 0.14,
        });
      }
      for (let i = 0; i < 2; i++) {
        const r = rng.range(0.14, 0.32);
        b.rock(r, rng.range(-0.7, 0.7), r * 0.3, rng.range(1.4, 2.2), rng.pick(GRANITE), { tex: 'rock', scale: [1.2, 0.7, 1], ry: rng() * 6 });
      }
    });
  });
}

function cairn(b, rng, h) {
  const courses = Math.round(h / 0.24);
  for (let k = 0; k < courses; k++) {
    const t = k / courses;
    const r = 0.62 * (1 - t * 0.68);
    const y = t * h;
    for (let i = 0; i < (t < 0.55 ? 3 : 1); i++) {
      const a = i * 2.1 + k * 0.9;
      const off = t < 0.55 ? r * 0.42 : 0;
      b.rock(r * 0.72, Math.sin(a) * off, y + 0.08, Math.cos(a) * off, rng.pick(GRANITE), {
        tex: 'rock', scale: [1.15, 0.42 / (0.7 + r), 1], ry: rng() * 6, ao: 0.75, jitter: 0.16,
      });
    }
  }
}

function standingStone(b, rng, h) {
  if (h < 0.5) {
    b.box(0.95, 0.5, 2.3, 0.2, 0.12, 0.2, GRANITE[1], { tex: 'rock', ry: 0.7, rx: 0.06, ao: 0.7, jitter: 0.12 });
    return;
  }
  const lean = rng.range(-0.09, 0.09);
  b.cyl(0.42, 0.62, h + 0.5, 5, 0, h / 2 - 0.25, 0, rng.pick(GRANITE), { tex: 'rock', scale: [1.1, 1, 0.52], rz: lean, rx: lean * 0.6, ao: 0.68, jitter: 0.12 });
  b.rock(0.3, 0.55, 0.05, 0.2, GRANITE[3], { tex: 'rock', scale: [1.2, 0.6, 1], ry: rng() * 6 });
}

/** One metre of dry-stone wall: two leaning courses and a row of cope stones. */
function wallMetre(b, rng, height) {
  const low = height * 0.55;
  b.box(1.12, low + 0.5, 0.66, 0, low / 2 - 0.25, 0, rng.pick(WALLING), { tex: 'stone', ry: rng.range(-0.05, 0.05), ao: 0.66, jitter: 0.14 });
  if (height < 0.6) {
    for (let k = 0; k < 3; k++) {
      b.rock(0.2, rng.range(-0.5, 0.5), 0.1, rng.range(0.45, 0.9), rng.pick(WALLING), { tex: 'rock', scale: [1.2, 0.7, 1], ry: rng() * 6 });
    }
    return;
  }
  b.box(1.08, height - low, 0.5, 0, (height + low) / 2, 0, rng.pick(WALLING), { tex: 'stone', ry: rng.range(-0.06, 0.06), ao: 0.85, jitter: 0.14 });
  for (const x of [-0.38, 0, 0.38]) {
    b.box(0.3, 0.3, 0.52, x, height + 0.1, 0, rng.pick(WALLING), { rz: rng.range(0.1, 0.4), jitter: 0.16, tex: 'rock' });
  }
}

function dryWalls(chunks) {
  wallRuns().forEach((run, n) => {
    const rng = rngFor('wall', n);
    run.forEach(({ x, z, ry }, k) => {
      const end = k === 0 || k === run.length - 1;
      const height = end || rng() < 0.16 ? rng.range(0.3, 0.55) : rng.range(0.85, 1.12);
      const b = chunks.at(x, z);
      b.at(x, footing(x, z, 0.4), z, ry, () => wallMetre(b, rng, height));
    });
  });
}

/** A pine the wind has pushed over: every trunk and flag of needles leans one way. */
function bentPine(b, rng, s) {
  const bark = 0x5a4738;
  const needles = rng.pick([0x36462f, 0x3e4c30, 0x2f4030]);
  let x = 0;
  let y = -0.2;
  for (let k = 0; k < 4; k++) {
    const lean = 0.1 + k * 0.13;
    const h = 0.78 * s;
    b.cyl((0.13 - k * 0.024) * s, (0.17 - k * 0.026) * s, h * 1.08, 6, x + Math.sin(lean) * h * 0.5, y + Math.cos(lean) * h * 0.5, 0, bark, { rz: -lean, ao: 0.8 });
    x += Math.sin(lean) * h;
    y += Math.cos(lean) * h;
  }
  b.cyl(0.03 * s, 0.05 * s, 0.7 * s, 4, -0.15 * s, 1.35 * s, 0.1 * s, bark, { rz: 0.9 }); // a dead windward branch
  for (const [dx, dy, dz, r] of [[0.75, 1.75, 0.3, 0.62], [0.95, 2.2, -0.35, 0.7], [1.15, 2.72, 0.2, 0.66], [1.4, 3.1, -0.05, 0.5]]) {
    b.ico(r * s, 0, dx * s, dy * s, dz * s, needles, { bucket: 'leaf', scale: [1.55, 0.44, 1.05], rz: -0.12, ry: rng.range(-0.4, 0.4), ao: 0.62, jitter: 0.18 });
  }
}

function signpost(b, rng, headings) {
  b.box(0.17, 2.6, 0.17, 0, 1.05, 0, TIMBER_DARK, { tex: 'planks', rz: 0.03, ao: 0.7 });
  headings.forEach((heading, k) => {
    const y = 2.05 - k * 0.36;
    b.at(0, y, 0, heading, () => {
      b.box(1.05, 0.26, 0.07, 0.5, 0, 0.1, TIMBER, { tex: 'planks', jitter: 0.12 });
      b.cone(0.185, 0.24, 4, 1.13, 0, 0.1, TIMBER, { tex: 'planks', rz: -Math.PI / 2, rx: 0, scale: [1, 1, 0.27] });
      b.box(0.62, 0.05, 0.02, 0.48, 0.02, 0.145, 0xb8aa8c);
    });
  });
  for (let k = 0; k < 4; k++) b.rock(0.22, Math.sin(k * 1.6) * 0.26, 0.05, Math.cos(k * 1.6) * 0.26, rng.pick(GRANITE), { tex: 'rock', ry: k });
}

/** A broken ring of wall, lowest toward the camera so the inside shows. */
function watchtower(b, rng, r) {
  const pieces = 16;
  for (let k = 0; k < pieces; k++) {
    const a = (k / pieces) * Math.PI * 2;
    const toCamera = Math.cos(a - Math.PI / 4); // 1 where the camera stands
    if (Math.abs(a - 0.15) < 0.2) continue; // the doorway
    const h = Math.max(0.7, 3.1 - toCamera * 2.3 + rng.range(-0.5, 0.5));
    const x = Math.sin(a) * r;
    const z = Math.cos(a) * r;
    const width = (Math.PI * 2 * r) / pieces + 0.16;
    b.box(width, h + 0.9, 0.78, x, h / 2 - 0.45, z, rng.pick(WALLING), { tex: 'stone', ry: a, ao: 0.62, jitter: 0.1 });
    b.box(width * 0.6, 0.42, 0.66, x, h + 0.16, z, rng.pick(WALLING), { tex: 'stone', ry: a + 0.1, jitter: 0.12 });
  }
  for (const [x, z, ry] of [[-0.6, -0.8, 0.5], [0.4, -1.2, -0.3]]) b.box(0.2, 0.2, 3.2, x, 1.9, z, TIMBER_DARK, { tex: 'planks', ry, rx: 0.35 });
  for (let k = 0; k < 12; k++) {
    const d = rng.range(0.4, r + 1.6);
    const a = rng() * 6.28;
    b.box(rng.range(0.3, 0.6), 0.34, 0.4, Math.sin(a) * d, 0.12, Math.cos(a) * d, rng.pick(WALLING), { tex: 'stone', ry: rng() * 6, rz: rng.range(-0.3, 0.3) });
  }
}

function bothy(b, rng, w, d) {
  const wall = (len, h, x, z, ry) => b.box(len, h + 0.8, 0.5, x, h / 2 - 0.4, z, rng.pick(WALLING), { tex: 'stone', ry, ao: 0.62, jitter: 0.1 });
  wall(w, 2, 0, -d / 2, 0);
  wall(w * 0.32, 1.5, -w * 0.34, d / 2, 0);
  wall(w * 0.36, 1.1, w * 0.32, d / 2, 0);
  for (const side of [-1, 1]) {
    wall(d, 2, (side * w) / 2, 0, Math.PI / 2);
    b.prism([[-d / 2, 0], [d / 2, 0], [0, side < 0 ? 1.5 : 0.9]], 0.5, (side * w) / 2, 2, 0, rng.pick(WALLING), { tex: 'stone', jitter: 0.1 });
  }
  b.box(0.8, 1.3, 0.7, -w / 2, 3.9, 0, WALLING[1], { tex: 'stone', ao: 0.8 }); // the chimney still stands
  for (const [x, lean] of [[-1.6, 0.75], [-0.4, 0.8], [1.3, 0.55]]) b.box(0.13, 0.13, d * 0.66, x, 2.3, -d * 0.18, TIMBER_DARK, { tex: 'planks', rx: -lean });
  b.box(w - 0.6, 0.1, d - 0.6, 0, 0.1, 0, 0x5b5442, { tex: 'dirt' });
  b.box(1.4, 0.12, 0.9, 1.2, 0.3, 0.4, 0x5c5a54, { tex: 'planks', ry: 0.6, rz: 0.14 });
}

function weatherStation(b) {
  const pale = 0x9a978c;
  for (const [x, z] of [[-0.3, -0.3], [0.3, -0.3], [0, 0.34]]) b.cyl(0.035, 0.045, 7, 5, x, 3.4, z, 0x74756f, { bucket: 'metal' });
  for (let y = 0.8; y < 6.8; y += 0.8) {
    b.box(0.66, 0.045, 0.045, 0, y, -0.3, 0x74756f, { bucket: 'metal' });
    for (const s of [-1, 1]) b.box(0.045, 0.045, 0.72, s * 0.15, y + 0.3, 0.02, 0x74756f, { bucket: 'metal', ry: s * 0.44 });
  }
  b.box(1.5, 0.05, 0.05, 0, 6.6, 0, 0x5a5b56, { bucket: 'metal' });
  for (const x of [-0.7, 0.7]) b.ico(0.13, 0, x, 6.75, 0, 0x7b5140, { bucket: 'metal' });
  b.box(0.62, 0.7, 0.62, 1.1, 1.35, 0.6, pale, { tex: 'planks', ao: 0.8 });
  b.box(0.8, 0.09, 0.8, 1.1, 1.76, 0.6, 0x6d6a60);
  for (const [x, z] of [[0.85, 0.35], [1.35, 0.35], [0.85, 0.85], [1.35, 0.85]]) b.box(0.07, 1.3, 0.07, x, 0.5, z, TIMBER_DARK);
}

function surveyCamp(chunks) {
  const { tent, fire, table, crates, tripod } = SURVEY_CAMP;
  const place = ([x, z, ry = 0], r, draw) => {
    const b = chunks.at(x, z);
    b.at(x, footing(x, z, r), z, ry, () => draw(b, rngFor('camp', x, z)));
  };
  place(tent, 0.6, (b) => {
    const canvas = 0x96876a;
    b.prism([[-1.25, 0], [1.25, 0], [0, 1.85]], 2.7, 0, 0.05, 0, canvas, { tex: 'plaster', ao: 0.72, jitter: 0.06 });
    b.prism([[-0.55, 0], [0.55, 0], [0, 1.35]], 0.04, 1.36, 0.08, 0, 0x2f2a24);
    b.box(3.1, 0.07, 0.07, 0, 1.9, 0, TIMBER_DARK);
    b.box(2.9, 0.3, 2.7, 0, -0.1, 0, 0x5c5342, { tex: 'planks' });
    for (const x of [-1.3, 1.3]) for (const s of [-1, 1]) b.box(0.03, 0.03, 0.9, x, 0.35, s * 1.55, 0x8d7f63, { rx: s * 0.75 });
  });
  place(fire, 0.3, (b, rng) => {
    for (let k = 0; k < 8; k++) b.rock(0.17, Math.sin(k * 0.785) * 0.46, 0.08, Math.cos(k * 0.785) * 0.46, rng.pick(GRANITE), { tex: 'rock', ry: k });
    b.cyl(0.36, 0.36, 0.06, 7, 0, 0.05, 0, 0x26221e);
    for (const ry of [0.3, 1.4, 2.5]) b.cyl(0.055, 0.065, 0.7, 5, 0, 0.15, 0, 0x40332a, { rz: Math.PI / 2 - 0.15, ry });
    b.ico(0.1, 0, 0.04, 0.14, 0, 0xc05a24, { bucket: 'glow', boost: 1.5 });
  });
  place(table, 0.4, (b) => {
    b.box(1.15, 0.07, 0.75, 0, 0.78, 0, TIMBER, { tex: 'planks' });
    for (const x of [-0.45, 0.45]) b.box(0.07, 0.9, 0.62, x, 0.35, 0, TIMBER_DARK);
    b.box(0.68, 0.02, 0.48, -0.1, 0.83, 0, 0xb9ac8b, { ry: 0.2 });
    b.cyl(0.08, 0.1, 0.22, 6, 0.42, 0.92, 0.12, 0xd9a968, { bucket: 'glow', boost: 1.3 });
  });
  place(crates, 0.4, (b) => {
    b.box(0.72, 0.6, 0.6, 0, 0.26, 0, TIMBER, { tex: 'planks', ao: 0.7, ry: 0.2 });
    b.box(0.5, 0.42, 0.46, 0.06, 0.78, 0, 0x7a6248, { tex: 'planks', ry: -0.3 });
  });
  place(tripod, 0.2, (b) => {
    for (const a of [0.2, 2.3, 4.4]) b.cyl(0.03, 0.035, 1.5, 4, Math.sin(a) * 0.24, 0.68, Math.cos(a) * 0.24, 0x8a6e42, { ry: a, rx: -0.33 });
    b.box(0.2, 0.2, 0.32, 0, 1.52, 0, 0x4d5a54, { bucket: 'metal' });
    b.cyl(0.05, 0.05, 0.16, 6, 0, 1.52, 0.22, 0x23211e, { bucket: 'metal', rx: Math.PI / 2 });
  });
}

/** Loose stone along both edges of the paths, so they read as worn in. */
function trailStones(chunks) {
  const rng = rngFor('trail-stones');
  for (const { width, points } of TRAILS.greyreach) {
    for (const { x, z, ry } of walkLine(points, 1.5)) {
      for (const side of [-1, 1]) {
        if (rng() > 0.62) continue;
        const off = side * (width * 0.5 + rng.range(0.05, 0.75));
        const px = x + Math.sin(ry) * off;
        const pz = z + Math.cos(ry) * off;
        if (onRoad(px, pz) || trailDistance('greyreach', px, pz) < width * 0.45) continue;
        const r = rng.range(0.1, 0.26);
        chunks.at(px, pz).rock(r, px, heightAt(px, pz) + r * 0.15, pz, rng.pick(GRANITE), { tex: 'rock', scale: [1.25, 0.6, 1], ry: rng() * 6, ao: 0.75, jitter: 0.15 });
      }
    }
  }
}

/** Half-buried boulders scattered on the open slope, kept out of every view. */
function boulders(chunks, grid, open) {
  const rng = rngFor('boulders');
  for (let n = 0; n < 190; n++) {
    const x = rng.range(-168, 14);
    const z = rng.range(-113, -77);
    const r = rng() < 0.3 ? rng.range(0.6, 1.05) : rng.range(0.25, 0.55);
    if (!open(x, z) || trailDistance('greyreach', x, z) < 1.7 + r || !clearOfView(x, z, r * 1.4, 1.2 + r)) continue;
    const b = chunks.at(x, z);
    const y = heightAt(x, z);
    const hex = rng.pick(GRANITE);
    b.rock(r, x, y + r * 0.22, z, hex, { tex: 'rock', scale: [1.25, 0.8, 1], ry: rng() * 6, rx: rng.range(-0.2, 0.2), ao: 0.68, jitter: 0.16 });
    if (r > 0.6) {
      b.rock(r * 0.45, x + r * 1.1, heightAt(x + r * 1.1, z) + r * 0.1, z + r * 0.3, hex, { tex: 'rock', scale: [1.1, 0.7, 1], ry: rng() * 6, ao: 0.7 });
      grid.blockTile(x, z);
    }
  }
}

export function buildGreyreach({ grid, chunks, open }) {
  const stand = (x, z, r, ry, draw) => {
    const b = chunks.at(x, z);
    b.at(x, footing(x, z, r), z, ry, () => draw(b, rngFor('greyreach', x, z)));
  };
  for (const [x, z, s] of TORS) stand(x, z, s, WIND, (b, rng) => tor(b, rng, s));
  CRAGS.forEach((spec, n) => crag(chunks, spec, n));
  for (const [x, z, h] of CAIRNS) stand(x, z, 0.4, 0, (b, rng) => cairn(b, rng, h));
  for (const { x, z, h, ry } of STONES) stand(x, z, 0.4, ry, (b, rng) => standingStone(b, rng, h));
  for (const [x, z, s] of BENT_PINES) stand(x, z, 0.2, WIND, (b, rng) => bentPine(b, rng, s));
  for (const [x, z, headings] of SIGNPOSTS) stand(x, z, 0.2, 0, (b, rng) => signpost(b, rng, headings));
  dryWalls(chunks);
  stand(WATCHTOWER.x, WATCHTOWER.z, 1.5, 0, (b, rng) => watchtower(b, rng, WATCHTOWER.r));
  stand(BOTHY.x, BOTHY.z, 1.5, 0, (b, rng) => bothy(b, rng, BOTHY.w, BOTHY.d));
  stand(WEATHER_STATION.x, WEATHER_STATION.z, 0.4, 0, weatherStation);
  surveyCamp(chunks);
  trailStones(chunks);
  boulders(chunks, grid, open);
}
