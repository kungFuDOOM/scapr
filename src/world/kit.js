// Props shared by the outer districts. Each one draws into the chunk that holds
// it and blocks its own tiles.
import { LIGHTS, BENCHES, PLANTERS, BINS } from './furniture.js';
import { rngFor } from './batch.js';
import { heightAt } from './layout.js';

const DARK = 0x292a27;
const WOOD = 0x80654a;
const AMBER = 0x9a7a30;
const WARM = 0xd9a968;

export function trafficLightModel(b, green) {
  b.cyl(0.07, 0.1, 2.8, 6, 0, 1.4, 0, DARK, { bucket: 'metal' });
  b.round(0.28, 0.78, 0.24, 0.06, 0, 3.05, 0, DARK);
  [0xff4d4d, 0xffbe3d, 0x4dffc0].forEach((hex, k) => {
    const on = green ? k === 2 : k === 0;
    b.box(0.13, 0.13, 0.05, 0, 3.3 - k * 0.24, 0.13, hex, { bucket: 'glow', boost: on ? 3 : 0.16 });
  });
  b.box(0.2, 0.26, 0.12, 0, 1.15, 0.1, AMBER);
}

export function createKit(grid, chunks) {
  // City ground is level; out in the biomes a prop has to stand on the hill.
  const ground = (x, z) => Math.max(0, heightAt(x, z));
  const shadow = (x, z, w, d, y = 0.014) => chunks.at(x, z).decal(w, d, x, y + ground(x, z), z, 0x120d22, 'ao:round');
  const pool = (x, z, size, hex, y = 0.026) => chunks.at(x, z).decal(size, size, x, y + ground(x, z), z, hex, 'pool');
  /** Draw `fn(b)` at (x, z) turned by `ry`, standing on the ground. */
  const place = (x, z, ry, fn, y = ground(x, z)) => {
    const b = chunks.at(x, z);
    b.at(x, y, z, ry, () => fn(b));
  };

  function solid(x, z, ry, fn, size = 0.9) {
    grid.blockTile(x, z);
    place(x, z, ry, fn);
    shadow(x, z, size, size);
  }

  function lamp(x, z, ry = 0, style = 'heritage') {
    let reach = 0;
    solid(x, z, ry, (b) => { reach = LIGHTS[style](b); });
    pool(x + Math.sin(ry) * reach, z + Math.cos(ry) * reach, 5.2, style === 'curve' ? 0x4f5f74 : 0x7d4a26);
  }

  const signal = (x, z, ry, green) => solid(x, z, ry, (b) => trafficLightModel(b, green), 0.7);

  /** A pair of signals either side of a crossing. `axis` is the road's. */
  function crossing(axis, at, lo, hi) {
    if (axis === 'x') {
      signal(at + 0.5, lo - 0.5, 0, true);
      signal(at + 0.5, hi + 0.5, Math.PI, false);
    } else {
      signal(lo - 0.5, at + 0.5, Math.PI / 2, false);
      signal(hi + 0.5, at + 0.5, -Math.PI / 2, true);
    }
  }

  const bench = (x, z, ry, style, hex = 0x55607c) => solid(x, z, ry, (b) => BENCHES[style](b, hex), 1.3);
  const planter = (x, z, style, hex = 0x948f82) => solid(x, z, 0, (b) => PLANTERS[style](b, rngFor('planter', x, z), hex), 1.5);
  const bin = (x, z, style) => solid(x, z, 0, (b) => BINS[style](b), 0.8);

  function bollard(x, z, y = ground(x, z)) {
    const b = chunks.at(x, z);
    b.cyl(0.09, 0.12, 0.45, 8, x, y + 0.22, z, DARK, { bucket: 'metal' });
    b.cyl(0.13, 0.13, 0.09, 8, x, y + 0.47, z, DARK, { bucket: 'metal' });
    b.cyl(0.1, 0.1, 0.05, 8, x, y + 0.34, z, WARM, { bucket: 'glow', boost: 1.5 });
  }

  function crate(x, z) {
    const rng = rngFor('crate', x, z);
    solid(x, z, rng.range(-0.3, 0.3), (b) => {
      b.box(0.74, 0.7, 0.74, 0, 0.35, 0, WOOD, { jitter: 0.16, ao: 0.65, tex: 'planks' });
      for (const y of [0.1, 0.6]) b.box(0.78, 0.07, 0.78, 0, y, 0, 0x54402e);
      if (rng() > 0.45) b.box(0.48, 0.46, 0.48, 0.06, 0.93, 0, 0x8e7454, { ry: rng(), jitter: 0.15, tex: 'planks' });
    }, 1.2);
  }

  function barrels(x, z) {
    solid(x, z, rngFor('barrels', x, z)() * 6, (b) => {
      for (const [dx, dz, hex] of [[-0.2, 0.08, 0x4a625e], [0.22, -0.1, 0x84503a], [0.1, 0.26, 0x8e7438]]) {
        b.cyl(0.2, 0.2, 0.7, 10, dx, 0.35, dz, hex, { ao: 0.7 });
        b.cyl(0.215, 0.215, 0.05, 10, dx, 0.5, dz, DARK, { bucket: 'metal' });
      }
    }, 1.2);
  }

  /** A lit name board on two posts, facing `ry`; walk underneath it. */
  function gateway(id, x, z, ry, span = 4) {
    for (const side of [-1, 1]) {
      const px = x + Math.cos(ry) * side * (span / 2);
      const pz = z - Math.sin(ry) * side * (span / 2);
      grid.blockTile(px, pz);
      shadow(px, pz, 0.8, 0.8);
    }
    place(x, z, ry, (b) => {
      for (const side of [-1, 1]) {
        b.box(0.22, 3.5, 0.22, side * (span / 2), 1.75, 0, DARK, { bucket: 'metal' });
        b.ico(0.16, 0, side * (span / 2), 3.66, 0, WARM, { bucket: 'glow', boost: 2.2 });
      }
      const w = span - 0.5;
      b.box(w + 0.2, w / 4 + 0.16, 0.14, 0, 3.05, 0, DARK);
      b.panel(w, w / 4, 0, 3.05, 0.08, `sign:${id}`);
      b.panel(w, w / 4, 0, 3.05, -0.08, `sign:${id}`, { ry: Math.PI });
    });
  }

  return { shadow, pool, place, solid, lamp, signal, crossing, bench, planter, bin, bollard, crate, barrels, gateway };
}
