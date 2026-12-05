// Decorative city outside the walk grid, split into districts that read
// differently: dull office blocks, brick old town, industrial works and low
// shops and sheds along the edge. Tall to the north and west only.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { createChunks } from './chunks.js';
import { OUTSKIRTS, WATER, WORLD } from './districts.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { house } from './houses.js';
import { METAL, DARK, CONCRETE, RUST, antenna, waterTank, parapet, acUnit, vent, stairHead, chimney } from './rooftops.js';

const HALF_PI = Math.PI / 2;

// Forms and materials step with the block index so neighbours contrast.
const cycle = (list, n) => list[((n % list.length) + list.length) % list.length];

function district(x, z) {
  if (z < WORLD.z0 && x > -20) return 'downtown';
  if (z < -20) return 'oldtown';
  if (x < WORLD.x0 && z < 30) return 'works';
  return 'rows';
}

function beacon(b, x, y, z, h) {
  b.cyl(0.05, 0.08, h, 4, x, y + h / 2, z, METAL);
  b.ico(0.15, 0, x, y + h + 0.1, z, 0xe0463c, { bucket: 'blink', boost: 3 });
}

/** Plant boxes on a roof centred at (x, y, z). */
function plant(b, x, y, z, w, d) {
  b.box(w * 0.32, 0.8, d * 0.3, x - w * 0.18, y + 0.4, z - d * 0.1, 0x77776e, { tex: 'corrugated' });
  acUnit(b, x + w * 0.22, y, z + d * 0.18);
  vent(b, x + w * 0.2, y, z - d * 0.24, 1.5);
}

const OFFICES = [
  // [facade, tint, trim]
  ['facade0', 0xe8e8de, 0x8a877b], ['facade6', 0xd8d0c0, 0x6e6a5e], ['facade1', 0xe6e0d2, 0x77746a],
  ['facade3', 0xd8d2c4, 0x5e5c54], ['facade0', 0xc2cac2, 0x8f8878], ['facade1', 0xcfc0b0, 0x6d5c50],
  ['facade5', 0xd6d4ca, 0x77776e],
];

function downtown(b, x, z, w, d, h, rng, gx, gz) {
  const [style, tint, trim] = cycle(OFFICES, gx * 3 + gz);
  const opts = { seed: rng() * 99, ao: 0.52 };
  const form = cycle(['slab', 'steps', 'block', 'wedge', 'twin'], gx + gz * 2);
  const cap = (cx, y, cw, cd) => b.box(cw + 0.22, 0.34, cd + 0.22, cx, y, z, trim, { tex: 'concrete' });
  if (form === 'steps') {
    let y = -0.1;
    [[1, 0.55], [0.74, 0.3], [0.5, 0.2]].forEach(([k, share]) => {
      b.facade(w * k, h * share, d * k, x, y, z, style, tint, opts);
      y += h * share;
      cap(x, y + 0.1, w * k, d * k);
      y += 0.2;
    });
    stairHead(b, x, y, z);
    beacon(b, x, y + 1, z, 1.8);
  } else if (form === 'block') {
    b.facade(w, h, d, x, -0.1, z, style, tint, opts);
    cap(x, h, w, d);
    for (const s of [-1, 1]) b.box(0.34, h + 0.2, 0.34, x + (s * w) / 2, h / 2, z + d / 2, trim, { ao: 0.55, tex: 'concrete' });
    plant(b, x, h + 0.15, z, w, d);
  } else if (form === 'wedge') {
    b.facade(w * 0.85, h, d, x, -0.1, z, style, tint, opts);
    b.prism([[-d / 2, 0], [d / 2, 0], [-d / 2, 1.8]], w * 0.85, x, h - 0.1, z, trim, { ao: 0.65, tex: 'corrugated' });
  } else if (form === 'twin') {
    for (const [side, k] of [[-1, 1], [1, 0.76]]) {
      const tx = x + side * w * 0.27;
      b.facade(w * 0.42, h * k, d * 0.8, tx, -0.1, z, style, tint, opts);
      cap(tx, h * k, w * 0.42, d * 0.8);
      vent(b, tx, h * k + 0.15, z, 1.6);
    }
    b.box(w * 0.2, 0.45, d * 0.4, x, h * 0.55, z, trim, { tex: 'concrete' });
    beacon(b, x - w * 0.27, h, z, 1.8);
  } else {
    b.facade(w, h, d * 0.72, x, -0.1, z, style, tint, opts);
    for (let y = 3; y < h; y += 2.8) cap(x, y, w, d * 0.72);
    cap(x, h + 0.04, w, d * 0.72);
    plant(b, x, h + 0.2, z, w, d * 0.72);
  }
}

const MASONRY = [
  // [facade, tint, trim]
  ['facade4', 0xffffff, 0x8f8674], ['facade3', 0xdcd2bc, 0x6e4a3c], ['facade7', 0xc8cabc, 0x8a8576],
  ['facade2', 0xc2b4a8, 0x77706a], ['facade7', 0xe6d0ac, 0x5e463a], ['facade4', 0xc8b0a4, 0x66625a],
  ['facade7', 0xffffff, 0x96907e],
];
const BRICKS = [0x77493a, 0x6a4a3e, 0x82654e];

function oldtown(b, x, z, w, d, h, rng, gx, gz) {
  const [style, tint, trim] = cycle(MASONRY, gx * 3 + gz);
  const brick = cycle(BRICKS, gx + gz);
  b.facade(w, h, d, x, -0.1, z, style, tint, { seed: rng() * 99, ao: 0.52 });
  b.box(w + 0.35, 0.3, d + 0.35, x, h + 0.02, z, trim, { tex: 'stone' });
  const roofType = cycle(['tank', 'pitch', 'tier', 'flat', 'chimneys'], gx + gz * 2);
  const y = h + 0.14;
  if (roofType === 'tank') {
    // parapet() draws around the origin, so move it onto the block
    b.at(x, 0, z, 0, () => parapet(b, w, d, y, brick, 0.34));
    waterTank(b, x + w * 0.18, y, z - d * 0.1, rng.range(1.2, 1.7), rng.pick([0x75604a, 0x665446, 0x6e7270]));
    acUnit(b, x - w * 0.24, y, z + d * 0.2);
  } else if (roofType === 'pitch') {
    b.prism([[-d / 2, 0], [d / 2, 0], [0, rng.range(0.9, 1.5)]], w, x, y, z, rng.pick([0x55574f, 0x6e4a3e, 0x5a626a]), { ao: 0.75, tex: 'corrugated' });
    chimney(b, x + w * 0.28, y + 0.3, z - d * 0.2, 1.3, brick);
  } else if (roofType === 'tier') {
    b.facade(w * 0.6, 2.2, d * 0.6, x, y, z, style, tint, { seed: rng() * 99 });
    b.box(w * 0.6 + 0.25, 0.26, d * 0.6 + 0.25, x, y + 2.3, z, trim, { tex: 'stone' });
    vent(b, x - w * 0.36, y, z + d * 0.3, 1.5);
    antenna(b, x, y + 2.4, z, 1.6);
  } else if (roofType === 'flat') {
    b.at(x, 0, z, 0, () => parapet(b, w, d, y, brick, 0.5));
    stairHead(b, x - w * 0.15, y, z - d * 0.1);
    vent(b, x + w * 0.25, y, z + d * 0.2, 1.7);
  } else {
    for (let k = 0; k < 4; k++) chimney(b, x - w * 0.36 + k * w * 0.24, y, z - d * 0.25, rng.range(0.5, 1.1), brick, 0.34);
    b.box(w * 0.3, 0.7, d * 0.3, x, y + 0.35, z + d * 0.15, CONCRETE, { tex: 'plaster' });
  }
}

function works(b, x, z, w, d, h, rng, gx, gz) {
  const tall = Math.min(h, 7);
  const form = cycle(['sawtooth', 'silos', 'barrel', 'block'], gx + gz * 2);
  const hex = cycle([0xe8e4da, 0xc4a890, 0xaebcb4, 0xcfc4a4], gx * 3 + gz);
  if (form === 'silos') {
    const body = rng.pick([0x949084, 0x8a6c56, 0x6f7a7c]);
    for (const [dx, k] of [[-w * 0.26, 1], [w * 0.2, 0.82]]) {
      b.cyl(w * 0.22, w * 0.22, tall * k, 8, x + dx, (tall * k) / 2, z, body, { ao: 0.55, tex: 'corrugated' });
      b.cone(w * 0.24, 0.7, 8, x + dx, tall * k + 0.35, z, 0x55564f);
    }
    b.box(w * 0.5, 0.2, 0.3, x, tall * 0.7, z, DARK);
    return;
  }
  const low = form === 'block' ? tall : Math.min(tall, form === 'barrel' ? 3 : 4);
  b.facade(w + 0.8, low, d, x, -0.1, z, rng.pick(['facade5', 'facade5', 'facade2']), hex, { seed: rng() * 99, ao: 0.52 });
  b.box(w + 1, 0.24, d + 0.2, x, low, z, 0x5a5b54, { tex: 'concrete' });
  if (form === 'sawtooth') {
    const tooth = (w + 0.6) / 3;
    for (let k = 0; k < 3; k++) {
      const x0 = -(w + 0.6) / 2 + k * tooth;
      b.at(x, low + 0.1, z, HALF_PI, () => b.prism([[x0, 0], [x0 + tooth, 0], [x0 + 0.1, 1]], d - 0.4, 0, 0, 0, 0x6c706c, { tex: 'corrugated' }));
    }
  } else if (form === 'barrel') {
    // half-round warehouse vault
    const vault = new THREE.CylinderGeometry(0.5, 0.5, d, 8, 1, false, HALF_PI, Math.PI);
    vault.rotateX(HALF_PI);
    b.add(vault, x, low + 0.1, z, cycle([0x865846, 0x586c68, 0x8c8c84], gx + gz), { scale: [w + 0.8, Math.min(2.8, w * 0.55), 1], tex: 'corrugated' });
  } else {
    waterTank(b, x - w * 0.2, low + 0.1, z, 1.5, 0x77706a);
  }
  if (rng() > 0.45) {
    const ch = low + rng.range(3, 6);
    const cx = x + w * 0.34;
    b.cyl(0.28, 0.4, ch, 8, cx, ch / 2, z - d * 0.3, 0x7d4c3c, { ao: 0.55, tex: 'brick' });
    b.cyl(0.32, 0.32, 0.35, 8, cx, ch - 0.5, z - d * 0.3, RUST);
  }
}

export const SKYLINE_LATTICE = { gx0: -13, gx1: 12, gz0: -13, gz1: 11 };

/**
 * Where the filler block at lattice position (gx, gz) stands, or null if there
 * is none. `rng` carries on into the block's design. The minimap draws these too.
 */
export function skylinePlot(gx, gz) {
  const rng = rngFor('block', gx, gz);
  const x = gx * 8 + 3 + (rng() - 0.5) * 1.6;
  const z = gz * 8 + 1 + (rng() - 0.5) * 1.6;
  const w = rng.range(3.8, 6);
  const d = rng.range(3.8, 6);
  const [x0, x1, z0, z1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
  // The solid north-west blocks sit inside the walk grid; nothing else does.
  const corner = x1 < OUTSKIRTS.x1 - 0.5 && z1 < OUTSKIRTS.z1 - 0.5;
  if (!corner && x1 > WORLD.x0 - 1 && x0 < WORLD.x1 + 1 && z1 > WORLD.z0 - 1 && z0 < WORLD.z1 + 1) return null;
  if (z1 > WATER.z0 - 1 && x1 > WATER.x0 - 2) return null; // the sea
  if (Math.hypot(x / 1.2, z) > 94) return null;
  // keep the roads open all the way to the horizon
  if ((z1 > -8 && z0 < 2) || (z < 0 && x1 > -11 && x0 < -1)) return null;
  return { rng, x, z, w, d, corner };
}

export function createSkyline(materials, culler) {
  const chunks = createChunks(40);
  const { gx0, gx1, gz0, gz1 } = SKYLINE_LATTICE;
  for (let gx = gx0; gx <= gx1; gx++) {
    for (let gz = gz0; gz <= gz1; gz++) {
      const plot = skylinePlot(gx, gz);
      if (!plot) continue;
      const { rng, x, z, w, d, corner } = plot;
      const b = chunks.at(x, z);
      if (x > WORLD.x1 && rng() < 0.65) {
        const main = rng.pick(DECOR_KINDS); // each grove favours one species
        for (let t = 0; t < 5; t++) {
          const tx = x + (rng() - 0.5) * 6.4;
          const tz = z + (rng() - 0.5) * 6.4;
          if (tx < WORLD.x1 + 0.8) continue;
          decorTree(b, t < 3 ? main : rng.pick(DECOR_KINDS), tx, -0.1, tz, rng.range(0.8, 1.3), rng);
        }
        continue;
      }
      const back = corner || z < WORLD.z0 || x < WORLD.x0;
      const beyond = Math.max(WORLD.z0 - z, WORLD.x0 - x);
      let h;
      if (!back) h = rng.range(2.2, 4.4);
      else if (corner) h = rng.range(4.5, 10);
      else if (beyond < 14) h = rng.range(4, 8);
      else h = 8 + rng() * rng() * 22;

      const area = district(x, z);
      if (area === 'downtown') downtown(b, x, z, w, d, back ? h * 1.1 : h, rng, gx, gz);
      else if (area === 'oldtown' && back) oldtown(b, x, z, w, d, Math.min(h, 17), rng, gx, gz);
      else if (area === 'works' && back) works(b, x, z, w, d, h, rng, gx, gz);
      else house(b, x, z, w, d, rng, gx, gz);
      if (h > 17 && area !== 'works') antenna(b, x + w * 0.1, h + 0.2, z, 2.4);
    }
  }
  // The backdrop stays visible further out than street-level detail.
  return chunks.build(materials.shared, culler, { scale: 1.45, cast: false, receive: false });
}
