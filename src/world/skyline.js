// Decorative city outside the walk grid, split into districts that read
// differently: glass downtown, brick old town, industrial works and a low,
// leafy residential edge. Tall to the north and west only.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { METAL, DARK, antenna, waterTank, parapet, acUnit } from './rooftops.js';

const HALF_PI = Math.PI / 2;

function district(x, z) {
  if (z < -22 && x > -11) return 'downtown';
  if (z < -4) return 'oldtown';
  if (x < -22) return 'works';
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

function downtown(b, x, z, w, d, h, rng) {
  const style = rng.pick(['facade0', 'facade0', 'facade1', 'facade6']);
  const tint = rng.pick([0xffffff, 0xd4e6ee, 0xe6d7ea, 0xf2e2d4]);
  const crown = rng.pick([0xb9aca3, 0x4f8288, 0x8c7f9d, 0xe07a5f]);
  const opts = { seed: rng() * 99, ao: 0.55 };
  const form = rng.pick(['slab', 'steps', 'round', 'wedge', 'twin']);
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
    for (const side of [-1, 1]) b.box(0.22, h + 1.2, d * 0.74, x + side * (w / 2 + 0.06), h / 2 + 0.5, z, 0xd8d0c8, { ao: 0.6 });
    b.box(w * 0.4, 0.55, d * 0.35, x - w * 0.15, h + 0.45, z, 0x9c98a6);
  }
}

function oldtown(b, x, z, w, d, h, rng) {
  const style = rng.pick(['facade4', 'facade4', 'facade3', 'facade7', 'facade2']);
  const tint = style === 'facade7' ? rng.pick([0xf3d2b0, 0xd8c4e0, 0xf0b8a8]) : rng.pick([0xffffff, 0xf2ddd0, 0xdcc4bc]);
  const trim = rng.pick([0xe8d8c4, 0x8a5a50, 0xcdbfa8]);
  b.facade(w, h, d, x, -0.1, z, style, tint, { seed: rng() * 99, ao: 0.55 });
  b.box(w + 0.35, 0.28, d + 0.35, x, h + 0.02, z, trim);
  const roofType = rng.pick(['tank', 'tank', 'pitch', 'tier', 'chimneys']);
  const y = h + 0.14;
  if (roofType === 'tank') {
    parapet(b, w, d, y, trim, 0.3);
    waterTank(b, x + w * 0.18, y, z - d * 0.1, rng.range(1.2, 1.7), rng.pick([0xa8705a, 0x8d6a5c, 0x7f8c93]));
    acUnit(b, x - w * 0.24, y, z + d * 0.2);
  } else if (roofType === 'pitch') {
    b.prism([[-d / 2, 0], [d / 2, 0], [0, rng.range(1.2, 2.2)]], w, x, y, z, rng.pick([0x5d4a60, 0x8c4c46, 0x4f5f70]), { ao: 0.75 });
    b.box(0.4, 1.5, 0.4, x + w * 0.28, y + 0.9, z - d * 0.2, 0x8c4c40);
  } else if (roofType === 'tier') {
    b.facade(w * 0.6, 2.2, d * 0.6, x, y, z, style, tint, { seed: rng() * 99 });
    b.cone(w * 0.4, 1.4, 4, x, y + 2.9, z, 0x5f9c8c, { ry: Math.PI / 4 });
  } else {
    for (let k = 0; k < 4; k++) b.box(0.34, rng.range(0.5, 1.1), 0.34, x - w * 0.36 + k * w * 0.24, y + 0.4, z - d * 0.25, 0x8c4c40);
    b.box(w * 0.3, 0.7, d * 0.3, x, y + 0.35, z + d * 0.15, 0x9c8c90);
  }
}

function works(b, x, z, w, d, h, rng) {
  const tall = Math.min(h, 7);
  const form = rng.pick(['sawtooth', 'sawtooth', 'silos', 'block']);
  const hex = rng.pick([0xffffff, 0xd8dde2, 0xe8d8c8]);
  if (form === 'silos') {
    const body = rng.pick([0xc2bcb4, 0xb58a74, 0x8e9aa2]);
    for (const [dx, k] of [[-w * 0.26, 1], [w * 0.2, 0.82]]) {
      b.cyl(w * 0.22, w * 0.22, tall * k, 10, x + dx, (tall * k) / 2, z, body, { ao: 0.6 });
      b.cone(w * 0.24, 0.7, 10, x + dx, tall * k + 0.35, z, 0x6d6674);
    }
    b.box(w * 0.5, 0.2, 0.3, x, tall * 0.7, z, DARK);
    return;
  }
  const low = form === 'block' ? tall : Math.min(tall, 4);
  b.facade(w + 0.8, low, d, x, -0.1, z, rng.pick(['facade5', 'facade5', 'facade2']), hex, { seed: rng() * 99, ao: 0.55 });
  b.box(w + 1, 0.22, d + 0.2, x, low, z, 0x666a78);
  if (form === 'sawtooth') {
    const tooth = (w + 0.6) / 3;
    for (let k = 0; k < 3; k++) {
      const x0 = -(w + 0.6) / 2 + k * tooth;
      b.at(x, low + 0.1, z, HALF_PI, () => b.prism([[x0, 0], [x0 + tooth, 0], [x0 + 0.1, 1]], d - 0.4, 0, 0, 0, 0x7d8494));
    }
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

function house(b, x, z, w, d, h, rng) {
  const wall = rng.pick([0xf0d8c0, 0xcfe0d4, 0xf2c4b4, 0xd8d0ea, 0xf3e4b8]);
  const roofHex = rng.pick([0x9d5a52, 0x4f6d7a, 0x6d5470, 0x6f7f5c]);
  const eaves = h * 0.68;
  const hw = w * 0.82;
  const hd = d * 0.7;
  b.facade(hw, eaves, hd, x, -0.1, z, 'facade7', wall, { seed: rng() * 99, ao: 0.65 });
  const rise = rng.range(0.9, 1.5);
  const profile = [[-hd / 2 - 0.25, 0], [hd / 2 + 0.25, 0], [0, rise]];
  if (rng() > 0.5) {
    b.prism(profile, hw + 0.3, x, eaves - 0.1, z, roofHex, { ao: 0.75 });
  } else {
    // hipped roof: turn the pyramid square to the walls before stretching it
    const hip = new THREE.ConeGeometry(Math.SQRT1_2, rise, 4);
    hip.rotateY(Math.PI / 4);
    b.add(hip, x, eaves - 0.1 + rise / 2, z, roofHex, { scale: [hw + 0.35, 1, hd + 0.35], ao: 0.75 });
  }
  b.box(0.32, 0.9, 0.32, x + hw * 0.28, eaves + rise * 0.6, z - hd * 0.18, 0x8c4c40);
}

export function createSkyline(materials) {
  const b = createBatch();
  for (let gx = -8; gx <= 8; gx++) {
    for (let gz = -8; gz <= 8; gz++) {
      const rng = rngFor('block', gx, gz);
      const x = gx * 8 + 3 + (rng() - 0.5) * 1.6;
      const z = gz * 8 + 1 + (rng() - 0.5) * 1.6;
      const w = rng.range(3.8, 6);
      const d = rng.range(3.8, 6);
      const reach = Math.max(Math.abs(x), Math.abs(z));
      if (Math.abs(x) - w / 2 < 20.8 && Math.abs(z) - d / 2 < 20.8) continue;
      if (Math.hypot(x, z) > 68) continue;
      // keep the roads open all the way to the horizon
      if ((z + d / 2 > -8 && z - d / 2 < 2) || (x + w / 2 > -11 && x - w / 2 < -1)) continue;
      const back = z < -22 || x < -22;
      const park = !back && reach < 34;
      if (park && rng() < 0.55) {
        const main = rng.pick(DECOR_KINDS); // each grove favours one species
        for (let t = 0; t < 5; t++) {
          const tx = x + (rng() - 0.5) * 6.4;
          const tz = z + (rng() - 0.5) * 6.4;
          if (Math.max(Math.abs(tx), Math.abs(tz)) < 22) continue;
          decorTree(b, t < 3 ? main : rng.pick(DECOR_KINDS), tx, -0.1, tz, rng.range(0.7, 1.2), rng);
        }
        continue;
      }
      let h;
      if (!back) h = rng.range(2.2, 4.4);
      else if (reach < 34) h = rng.range(4, 8);
      else h = 8 + rng() * rng() * 22;

      const area = district(x, z);
      if (area === 'downtown') downtown(b, x, z, w, d, back ? h * 1.1 : h, rng);
      else if (area === 'oldtown' && back) oldtown(b, x, z, w, d, Math.min(h, 17), rng);
      else if (area === 'works' && back) works(b, x, z, w, d, h, rng);
      else {
        house(b, x, z, w, d, h, rng);
        const tx = x + w * 0.55;
        const tz = z + d * 0.5;
        if (Math.max(Math.abs(tx), Math.abs(tz)) > 22) decorTree(b, rng.pick(DECOR_KINDS), tx, -0.1, tz, rng.range(0.6, 0.9), rng);
      }
      if (h > 17 && area !== 'works') antenna(b, x + w * 0.1, h + 0.2, z, 2.4);
    }
  }
  return b.build(materials.shared, { cast: false, receive: false });
}
