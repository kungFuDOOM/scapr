// Shops, towers and the skyline beyond the playable blocks.
import * as THREE from 'three';
import { createBatch, seeded } from './batch.js';
import { SHOPS, TOWERS } from './layout.js';

const DARK = 0x2a2c3a;
const METAL = 0x8d94a3;
const CONCRETE = 0xb9aca3;

function acUnit(b, x, y, z, s) {
  b.round(1 * s, 0.5 * s, 0.75 * s, 0.07, x, y + 0.25 * s, z, 0xaeb3bd, { ao: 0.75 });
  b.cyl(0.25 * s, 0.25 * s, 0.05, 10, x, y + 0.52 * s, z, DARK);
  b.box(0.42 * s, 0.03, 0.06, x, y + 0.56 * s, z, METAL, { ry: 0.6 });
}

function antenna(b, x, y, z, h) {
  b.cyl(0.035, 0.07, h, 5, x, y + h / 2, z, METAL, { bucket: 'metal' });
  for (const k of [0.45, 0.7]) b.box(0.5, 0.04, 0.04, x, y + h * k, z, METAL, { bucket: 'metal' });
  b.ico(0.11, 0, x, y + h + 0.08, z, 0xff3b45, { bucket: 'blink', boost: 4 });
}

function parapet(b, w, d, y, hex, h = 0.35) {
  for (const [bw, bd, x, z] of [
    [w + 0.16, 0.18, 0, d / 2], [w + 0.16, 0.18, 0, -d / 2],
    [0.18, d - 0.18, w / 2, 0], [0.18, d - 0.18, -w / 2, 0],
  ]) b.box(bw, h, bd, x, y + h / 2, z, hex, { ao: 0.85 });
}

function roof(b, w, d, y, rng) {
  b.box(w, 0.12, d, 0, y - 0.02, 0, 0x6d6674);
  acUnit(b, -w * 0.22, y + 0.04, -d * 0.18, 0.9 + rng() * 0.3);
  acUnit(b, w * 0.2, y + 0.04, d * 0.2, 0.7 + rng() * 0.2);
  if (rng() > 0.45) {
    // timber water tank
    const x = w * 0.2;
    const z = -d * 0.2;
    for (const [dx, dz] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) b.box(0.08, 0.5, 0.08, x + dx, y + 0.25, z + dz, DARK);
    b.cyl(0.48, 0.48, 0.8, 10, x, y + 0.9, z, 0xa8705a, { ao: 0.7, jitter: 0.12 });
    b.cone(0.56, 0.32, 10, x, y + 1.46, z, 0x5d4a55);
  } else {
    for (let k = 0; k < 3; k++) {
      b.box(0.55, 0.05, 0.8, -w * 0.28 + k * 0.65, y + 0.3, d * 0.22, 0x2d4a78, { bucket: 'metal', rx: 0.45 });
    }
  }
}

function tower(b, spec, k) {
  const { w: tw, d: td, h, style, tint, crown } = spec;
  const w = tw - 0.4;
  const d = td - 0.4;
  const rng = seeded(500 + k * 31);
  const base = 1.5;
  const main = spec.setback ? h * 0.68 : h;

  // lobby
  b.box(w + 0.1, 0.18, d + 0.1, 0, 0.09, 0, CONCRETE);
  b.box(w - 0.3, base, d - 0.3, 0, base / 2, 0, DARK, { ao: 0.7 });
  for (let n = 0; n <= 4; n++) {
    const x = -(w - 0.3) / 2 + ((w - 0.3) * n) / 4;
    for (const z of [-d / 2 + 0.1, d / 2 - 0.1]) b.box(0.16, base, 0.16, x, base / 2, z, CONCRETE, { ao: 0.8 });
  }
  b.box(w - 0.6, base * 0.6, 0.04, 0, base * 0.45, d / 2 - 0.13, 0xffc98c, { bucket: 'glow', boost: 1.15, ao: 0.4 });
  b.box(0.04, base * 0.6, d - 0.6, w / 2 - 0.13, base * 0.45, 0, 0xffc98c, { bucket: 'glow', boost: 0.8, ao: 0.4 });
  b.box(w + 0.35, 0.22, d + 0.35, 0, base + 0.11, 0, crown, { ao: 0.9 });

  const body = (bw, bh, bd, y) => {
    b.facade(bw, bh, bd, 0, y, 0, style, tint, { seed: k + y, ao: y < 3 ? 0.62 : 0.9 });
    for (const x of [-bw / 2, bw / 2]) {
      for (const z of [-bd / 2, bd / 2]) b.box(0.18, bh, 0.18, x, y + bh / 2, z, spec.setback ? 0xd8d0c8 : CONCRETE, { ao: 0.65 });
    }
    b.box(bw + 0.24, 0.24, bd + 0.24, 0, y + bh + 0.12, 0, crown, { ao: 0.9 });
    return y + bh + 0.24;
  };

  let top = body(w, main - base, d, base + 0.22);
  if (spec.setback) {
    for (const x of [-w * 0.4, w * 0.4]) b.ico(0.34, 0, x, top + 0.26, d * 0.4, 0x5f8a66, { bucket: 'leaf', jitter: 0.2 });
    top = body(w * 0.7, h - main, d * 0.7, top);
    roof(b, w * 0.7, d * 0.7, top, rng);
    parapet(b, w * 0.7, d * 0.7, top, CONCRETE);
    b.box(w * 0.7 + 0.28, 0.07, 0.07, 0, top - 0.12, d * 0.35 + 0.14, crown, { bucket: 'glow', boost: 2.4 });
    b.box(0.07, 0.07, d * 0.7 + 0.28, w * 0.35 + 0.14, top - 0.12, 0, crown, { bucket: 'glow', boost: 2.4 });
    antenna(b, -w * 0.12, top, -d * 0.1, 2.8);
  } else {
    roof(b, w, d, top, rng);
    parapet(b, w, d, top, CONCRETE);
    if (h > 9) antenna(b, -w * 0.3, top, d * 0.25, 1.6 + rng());
  }

  if (spec.balconies) {
    for (let y = 2.7; y < h - 0.8; y += 1.8) {
      for (const x of [-w * 0.24, w * 0.24]) {
        b.box(1.7, 0.1, 0.55, x, y, d / 2 + 0.28, 0xe5d8c8);
        b.box(1.7, 0.4, 0.05, x, y + 0.25, d / 2 + 0.54, 0x9fc9c8, { bucket: 'clear' });
        b.box(1.72, 0.05, 0.07, x, y + 0.47, d / 2 + 0.54, DARK);
        b.ico(0.17, 0, x + 0.6, y + 0.2, d / 2 + 0.3, 0x6d9a6c, { bucket: 'leaf' });
      }
    }
  }
}

function awning(b, width, y, z, [a, c]) {
  const n = Math.round(width / 0.5);
  const step = width / n;
  for (let k = 0; k < n; k++) {
    const x = -width / 2 + (k + 0.5) * step;
    const hex = k % 2 ? c : a;
    b.box(step, 0.07, 0.95, x, y, z + 0.42, hex, { rx: 0.34 });
    b.box(step, 0.2, 0.05, x, y - 0.25, z + 0.87, hex);
  }
}

function shop(b, spec, k) {
  const w = spec.w - 0.3;
  const d = spec.d - 0.5;
  const h = spec.h;
  const f = d / 2; // front plane
  const rng = seeded(900 + k * 17);
  const G = 3.05; // ground floor height

  b.box(w + 0.1, 0.16, d + 0.2, 0, 0.08, 0, CONCRETE);
  b.box(w, G, d - 0.34, 0, G / 2, -0.17, spec.trim, { ao: 0.72 });
  // frame around the glass front
  for (const x of [-w / 2 + 0.16, w / 2 - 0.16]) b.box(0.32, G, 0.34, x, G / 2, f - 0.17, spec.trim, { ao: 0.72 });
  b.box(w - 0.64, 0.72, 0.34, 0, G - 0.36, f - 0.17, spec.trim);
  b.box(w - 0.64, 0.3, 0.34, 0, 0.15, f - 0.17, DARK);
  const glassW = w - 0.64;
  const glassH = G - 0.72 - 0.3;
  b.panel(glassW, glassH, 0, 0.3 + glassH / 2, f - 0.24, `shop:${spec.id}`);
  for (let n = 0; n <= 4; n++) b.box(0.07, glassH, 0.08, -glassW / 2 + (n * glassW) / 4, 0.3 + glassH / 2, f - 0.18, DARK, { bucket: 'metal' });
  b.box(glassW, 0.06, 0.08, 0, 0.3 + glassH * 0.76, f - 0.175, DARK, { bucket: 'metal' });
  // door in one bay
  const dx = glassW / 8;
  for (const s of [-0.12, 0.12]) b.box(0.05, 0.5, 0.06, dx + s, 1.05, f - 0.11, 0xf1d7a8, { bucket: 'metal' });
  b.box(glassW / 4, 0.1, 0.1, dx, 0.33, f - 0.15, METAL, { bucket: 'metal' });

  awning(b, w - 0.2, 2.42, f - 0.02, spec.awning);

  // neon sign above the awning
  const signW = Math.min(w - 0.4, 4.4);
  b.box(signW + 0.18, signW / 4 + 0.16, 0.16, 0, G + 0.42, f + 0.08, DARK);
  b.panel(signW, signW / 4, 0, G + 0.42, f + 0.17, `sign:${spec.id}`);

  // side windows on the east and west walls
  for (const side of [-1, 1]) {
    b.box(0.08, 1.5, d - 1.5, side * (w / 2 + 0.01), 1.25, -0.15, DARK);
    b.box(0.04, 1.32, d - 1.7, side * (w / 2 + 0.05), 1.25, -0.15, 0xffc58a, { bucket: 'glow', boost: 0.95, ao: 0.35 });
    b.box(0.07, 1.4, 0.08, side * (w / 2 + 0.08), 1.25, -0.15, DARK);
  }

  // upper floors, set back behind the sign
  b.box(w + 0.18, 0.2, d + 0.08, 0, G + 0.02, -0.08, 0xe3d5c5);
  b.facade(w - 0.1, h - G - 0.1, d - 0.4, 0, G + 0.1, -0.2, spec.upper, spec.tint, { seed: k * 2 + 1, ao: 0.8 });
  for (const x of [-(w - 0.1) / 2, (w - 0.1) / 2]) {
    for (const z of [-d / 2, d / 2 - 0.4]) b.box(0.2, h - G, 0.2, x, G + (h - G) / 2, z, spec.trim);
  }
  b.at(0, 0, -0.2, 0, () => {
    b.box(w + 0.1, 0.2, d - 0.2, 0, h + 0.08, 0, spec.trim);
    parapet(b, w - 0.1, d - 0.45, h + 0.16, spec.trim, 0.3);
    roof(b, w - 0.4, d - 0.75, h + 0.2, rng);
  });

  if (spec.id === 'bank') {
    for (const x of [-w / 2 + 0.16, -w / 4, w / 4, w / 2 - 0.16]) {
      b.cyl(0.13, 0.16, 2.1, 10, x, 1.05, f + 0.16, 0xeadcc4, { ao: 0.7 });
      b.box(0.4, 0.14, 0.4, x, 2.17, f + 0.16, 0xf4e8d2);
    }
  }
  if (spec.id === 'coffee') {
    antenna(b, w * 0.4, h + 0.2, -d * 0.35, 1.1);
    // rooftop cup
    b.cyl(0.42, 0.32, 0.62, 10, -w * 0.34, h + 0.9, f - 0.65, 0xffa985, { bucket: 'glow', boost: 1.35, ao: 0.55 });
    b.add(new THREE.TorusGeometry(0.2, 0.06, 6, 10), -w * 0.34 - 0.42, h + 0.92, f - 0.65, 0xffa985, { bucket: 'glow', boost: 1.1 });
    b.cyl(0.35, 0.35, 0.04, 10, -w * 0.34, h + 1.23, f - 0.65, 0x4a2a26);
  }
}

/** Playable-area buildings. Each is its own model so it can fade by itself. */
export function createBuildings(grid, materials, occluders) {
  const group = new THREE.Group();
  const batch = createBatch();
  const ground = createBatch();

  const place = (spec, draw, k) => {
    const cx = spec.x0 + spec.w / 2;
    const cz = spec.z0 + spec.d / 2;
    batch.at(cx, 0, cz, 0, () => draw(batch, spec, k));
    const model = batch.build(materials.make);
    occluders.register(model);
    group.add(model);
    grid.blockWhere((x, z) => x > spec.x0 && x < spec.x0 + spec.w && z > spec.z0 && z < spec.z0 + spec.d);
    ground.decal(spec.w + 1.6, spec.d + 1.6, cx, 0.012, cz, 0x120d22, 'ao');
  };
  SHOPS.forEach((s, k) => place(s, shop, k));
  TOWERS.forEach((t, k) => place(t, tower, k));
  group.add(ground.build(materials.shared));
  return group;
}

/** Decorative skyline outside the walk grid. Tall to the north and west only. */
export function createSkyline(materials) {
  const b = createBatch();
  const rng = seeded(2024);
  const styles = ['facade0', 'facade1', 'facade2', 'facade3'];
  const tints = [0xffffff, 0xf2ddd0, 0xd4e6ee, 0xe6d7ea];
  const crowns = [0xb9aca3, 0xc9806d, 0x4f8288, 0x8c7f9d];
  for (let gx = -8; gx <= 8; gx++) {
    for (let gz = -8; gz <= 8; gz++) {
      const x = gx * 8 + 3 + (rng() - 0.5) * 1.6;
      const z = gz * 8 + 1 + (rng() - 0.5) * 1.6;
      const w = 3.8 + rng() * 2.2;
      const d = 3.8 + rng() * 2.2;
      const reach = Math.max(Math.abs(x), Math.abs(z));
      if (Math.abs(x) - w / 2 < 20.8 && Math.abs(z) - d / 2 < 20.8) continue;
      if (Math.hypot(x, z) > 68) continue;
      // keep the roads open all the way to the horizon
      if ((z + d / 2 > -8 && z - d / 2 < 2) || (x + w / 2 > -11 && x - w / 2 < -1)) continue;
      const back = z < -22 || x < -22;
      const park = !back && reach < 34;
      if (park && rng() < 0.55) {
        for (let t = 0; t < 4; t++) {
          const tx = x + (rng() - 0.5) * 6;
          const tz = z + (rng() - 0.5) * 6;
          if (Math.max(Math.abs(tx), Math.abs(tz)) < 22) continue;
          const s = 0.8 + rng() * 0.5;
          b.cyl(0.12 * s, 0.18 * s, 1.1 * s, 5, tx, 0.5 * s, tz, 0x6b4a42);
          b.ico(0.95 * s, 0, tx, 1.7 * s, tz, [0x5c8a69, 0x6f9a68, 0xd49a5a][Math.floor(rng() * 3)], { bucket: 'leaf', ao: 0.55 });
        }
        continue;
      }
      let h;
      if (!back) h = 2.2 + rng() * 2.2;
      else if (reach < 34) h = 4 + rng() * 4;
      else h = 8 + rng() * rng() * 22;
      const k = Math.floor(rng() * 4);
      b.facade(w, h, d, x, -0.1, z, styles[k], tints[Math.floor(rng() * 4)], { seed: gx * 5 + gz, ao: 0.55 });
      b.box(w + 0.2, 0.3, d + 0.2, x, h + 0.04, z, crowns[k]);
      b.box(w * 0.4, 0.55, d * 0.35, x - w * 0.15, h + 0.45, z, 0x9c98a6);
      if (h > 17) {
        b.cyl(0.05, 0.08, 2.4, 4, x + w * 0.2, h + 1.4, z, METAL);
        b.ico(0.18, 0, x + w * 0.2, h + 2.7, z, 0xff3b45, { bucket: 'blink', boost: 4 });
      }
    }
  }
  return b.build(materials.shared, { cast: false, receive: false });
}
