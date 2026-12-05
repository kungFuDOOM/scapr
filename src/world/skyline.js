// Decorative city outside the walk grid, split into districts that read
// differently: glass downtown, brick old town, industrial works and a low,
// leafy residential edge. Tall to the north and west only.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { createChunks } from './chunks.js';
import { OUTSKIRTS, WATER, WORLD } from './districts.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { house } from './houses.js';
import { METAL, DARK, antenna, waterTank, parapet, acUnit } from './rooftops.js';

const HALF_PI = Math.PI / 2;

// Forms and materials step with the block index so neighbours contrast.
const cycle = (list, n) => list[((n % list.length) + list.length) % list.length];

function district(x, z) {
  if (z < WORLD.z0 && x > -20) return 'downtown';
  if (z < -20) return 'oldtown';
  if (x < WORLD.x0 && z < 30) return 'works';
  return 'homes';
}

const ellipse = (x, z, w, d, sides) => Array.from({ length: sides }, (_, k) => {
  const a = ((k + 0.5) / sides) * Math.PI * 2;
  return [x + (Math.cos(a) * w) / 2, z + (Math.sin(a) * d) / 2];
});

function beacon(b, x, y, z, h) {
  b.cyl(0.05, 0.08, h, 4, x, y + h / 2, z, METAL);
  b.ico(0.18, 0, x, y + h + 0.1, z, 0xff3b45, { bucket: 'blink', boost: 4 });
}

const GLASS_LOOKS = [
  // [facade, tint, crown]
  ['facade0', 0xffffff, 0xe6e2dc], ['facade6', 0xffe6c8, 0xd3ad77], ['facade1', 0xffffff, 0x2f6f73],
  ['facade3', 0xf4ead8, 0x4f5a70], ['facade0', 0x9fd0d8, 0xe07a5f], ['facade1', 0xe8b8a8, 0x6d5470],
  ['facade6', 0xc4ccf0, 0xe6e2dc],
];

function downtown(b, x, z, w, d, h, rng, gx, gz) {
  const [style, tint, crown] = cycle(GLASS_LOOKS, gx * 3 + gz);
  const opts = { seed: rng() * 99, ao: 0.55 };
  const form = cycle(['slab', 'steps', 'round', 'wedge', 'twin'], gx + gz * 2);
  if (form === 'steps') {
    let y = -0.1;
    [[1, 0.55], [0.74, 0.3], [0.48, 0.22]].forEach(([k, share]) => {
      b.facade(w * k, h * share, d * k, x, y, z, style, tint, opts);
      y += h * share;
      b.box(w * k + 0.2, 0.24, d * k + 0.2, x, y + 0.1, z, crown);
      y += 0.2;
    });
    beacon(b, x, y, z, 2.2);
  } else if (form === 'round') {
    const plan = ellipse(x, z, w, d, 10);
    b.facadePoly(plan, h, -0.1, style, tint, opts);
    b.slab(ellipse(x, z, w + 0.35, d + 0.35, 10), 0.3, h - 0.1, crown);
    b.slab(ellipse(x, z, w * 0.55, d * 0.55, 10), 0.8, h + 0.2, 0x9c98a6);
  } else if (form === 'wedge') {
    b.facade(w * 0.85, h, d, x, -0.1, z, style, tint, opts);
    b.prism([[-d / 2, 0], [d / 2, 0], [-d / 2, 3]], w * 0.85, x, h - 0.1, z, crown, { bucket: 'metal', ao: 0.6 });
  } else if (form === 'twin') {
    for (const [side, k] of [[-1, 1], [1, 0.76]]) {
      const tx = x + side * w * 0.27;
      b.facade(w * 0.42, h * k, d * 0.8, tx, -0.1, z, style, tint, opts);
      b.box(w * 0.46, 0.26, d * 0.84, tx, h * k, z, crown);
    }
    b.box(w * 0.2, 0.45, d * 0.4, x, h * 0.55, z, 0xd8d0c8);
    beacon(b, x - w * 0.27, h, z, 1.8);
  } else {
    b.facade(w, h, d * 0.7, x, -0.1, z, style, tint, opts);
    b.box(w + 0.2, 0.3, d * 0.7 + 0.2, x, h + 0.04, z, crown);
    for (const side of [-1, 1]) b.box(0.22, h + 1.2, d * 0.74, x + side * (w / 2 + 0.06), h / 2 + 0.5, z, crown, { ao: 0.6 });
    b.box(w * 0.4, 0.55, d * 0.35, x - w * 0.15, h + 0.45, z, 0x9c98a6);
  }
}

const MASONRY = [
  // [facade, tint, trim]
  ['facade4', 0xffffff, 0xe8d8c4], ['facade3', 0xfff2d8, 0x8a5a50], ['facade7', 0xb4d0b8, 0xf2e8d8],
  ['facade2', 0x9c8c98, 0xd8cfc4], ['facade7', 0xf2c474, 0x6f4a48], ['facade4', 0xb89088, 0x4f5f70],
  ['facade7', 0xa8bce0, 0xf4efe4],
];

function oldtown(b, x, z, w, d, h, rng, gx, gz) {
  const [style, tint, trim] = cycle(MASONRY, gx * 3 + gz);
  b.facade(w, h, d, x, -0.1, z, style, tint, { seed: rng() * 99, ao: 0.55 });
  b.box(w + 0.35, 0.28, d + 0.35, x, h + 0.02, z, trim);
  const roofType = cycle(['tank', 'pitch', 'tier', 'mansard', 'chimneys'], gx + gz * 2);
  const y = h + 0.14;
  if (roofType === 'tank') {
    // parapet() draws around the origin, so move it onto the block
    b.at(x, 0, z, 0, () => parapet(b, w, d, y, trim, 0.3));
    waterTank(b, x + w * 0.18, y, z - d * 0.1, rng.range(1.2, 1.7), rng.pick([0xa8705a, 0x8d6a5c, 0x7f8c93]));
    acUnit(b, x - w * 0.24, y, z + d * 0.2);
  } else if (roofType === 'pitch') {
    b.prism([[-d / 2, 0], [d / 2, 0], [0, rng.range(1.2, 2.2)]], w, x, y, z, rng.pick([0x5d4a60, 0x8c4c46, 0x4f5f70]), { ao: 0.75 });
    b.box(0.4, 1.5, 0.4, x + w * 0.28, y + 0.9, z - d * 0.2, 0x8c4c40);
  } else if (roofType === 'tier') {
    b.facade(w * 0.6, 2.2, d * 0.6, x, y, z, style, tint, { seed: rng() * 99 });
    b.cone(w * 0.4, 1.4, 4, x, y + 2.9, z, 0x5f9c8c, { ry: Math.PI / 4 });
  } else if (roofType === 'mansard') {
    const roof = new THREE.CylinderGeometry(Math.SQRT1_2 * 0.68, Math.SQRT1_2, 1.5, 4);
    roof.rotateY(Math.PI / 4);
    b.add(roof, x, y + 0.75, z, rng.pick([0x4a4e66, 0x3f6468, 0x6a4658]), { scale: [w + 0.2, 1, d + 0.2], ao: 0.75 });
    b.box(w * 0.72, 0.14, d * 0.72, x, y + 1.55, z, trim);
    for (const dx of [-w * 0.22, w * 0.22]) b.box(0.6, 0.65, 0.35, x + dx, y + 0.65, z + d * 0.42, trim);
  } else {
    for (let k = 0; k < 4; k++) b.box(0.34, rng.range(0.5, 1.1), 0.34, x - w * 0.36 + k * w * 0.24, y + 0.4, z - d * 0.25, 0x8c4c40);
    b.box(w * 0.3, 0.7, d * 0.3, x, y + 0.35, z + d * 0.15, 0x9c8c90);
  }
}

function works(b, x, z, w, d, h, rng, gx, gz) {
  const tall = Math.min(h, 7);
  const form = cycle(['sawtooth', 'silos', 'barrel', 'block'], gx + gz * 2);
  const hex = cycle([0xffffff, 0xd99a78, 0x9cc0bc, 0xe8d49c], gx * 3 + gz);
  if (form === 'silos') {
    const body = rng.pick([0xc2bcb4, 0xb58a74, 0x8e9aa2]);
    for (const [dx, k] of [[-w * 0.26, 1], [w * 0.2, 0.82]]) {
      b.cyl(w * 0.22, w * 0.22, tall * k, 10, x + dx, (tall * k) / 2, z, body, { ao: 0.6 });
      b.cone(w * 0.24, 0.7, 10, x + dx, tall * k + 0.35, z, 0x6d6674);
    }
    b.box(w * 0.5, 0.2, 0.3, x, tall * 0.7, z, DARK);
    return;
  }
  const low = form === 'block' ? tall : Math.min(tall, form === 'barrel' ? 3 : 4);
  b.facade(w + 0.8, low, d, x, -0.1, z, rng.pick(['facade5', 'facade5', 'facade2']), hex, { seed: rng() * 99, ao: 0.55 });
  b.box(w + 1, 0.22, d + 0.2, x, low, z, 0x666a78);
  if (form === 'sawtooth') {
    const tooth = (w + 0.6) / 3;
    for (let k = 0; k < 3; k++) {
      const x0 = -(w + 0.6) / 2 + k * tooth;
      b.at(x, low + 0.1, z, HALF_PI, () => b.prism([[x0, 0], [x0 + tooth, 0], [x0 + 0.1, 1]], d - 0.4, 0, 0, 0, 0x7d8494));
    }
  } else if (form === 'barrel') {
    // half-round warehouse vault
    const vault = new THREE.CylinderGeometry(0.5, 0.5, d, 12, 1, false, HALF_PI, Math.PI);
    vault.rotateX(HALF_PI);
    b.add(vault, x, low + 0.1, z, cycle([0xb5654a, 0x4f8288, 0xb8bcc4], gx + gz), { scale: [w + 0.8, Math.min(2.8, w * 0.55), 1] });
  } else {
    b.cyl(0.8, 0.8, 0.8, 10, x - w * 0.2, low + 0.5, z, 0x9c98a6);
  }
  if (rng() > 0.45) {
    const ch = low + rng.range(3, 6);
    const cx = x + w * 0.34;
    b.cyl(0.28, 0.4, ch, 8, cx, ch / 2, z - d * 0.3, 0xa5604e, { ao: 0.6 });
    b.cyl(0.32, 0.32, 0.35, 8, cx, ch - 0.5, z - d * 0.3, 0xf0e2cf);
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
          decorTree(b, t < 3 ? main : rng.pick(DECOR_KINDS), tx, -0.1, tz, rng.range(0.7, 1.2), rng);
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
