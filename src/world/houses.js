// Low city fabric round the edge of the map: tenements over shops, row stores,
// warehouses, workshop sheds and slab blocks. Few, bold shapes per building.
// Each is drawn around the batch origin with +z toward the street.
import { decorTree } from './flora.js';
import {
  DARK, METAL, CONCRETE, RUST, acUnit, chimney, fireEscape, flatRoof, litWindow, parapet, shopfront, shrub,
  tradeSign, vent, waterTank,
} from './rooftops.js';

const HALF_PI = Math.PI / 2;
const GROUND = -0.16; // the city floor past the districts
const BRICKS = [0x7f4c3d, 0x6e4a3d, 0x8a6a52, 0x74645a, 0x85543f, 0x5f4a44];
const CONCRETES = [0x8d887c, 0x7a7b74, 0x97917f, 0x6f6d66];
const SHEETS = [0x6a746e, 0x865c46, 0x78766b, 0x5a6a5e, 0x6f7a80];
const RENDERS = [0x9a8c6c, 0x7c8272, 0x8d7260, 0x8a867a];
const TINTS = [0xffffff, 0xd6cec2, 0xc2bcb0, 0xe8d8ca, 0xcfd2c8];

const pick = (list, n) => list[((n % list.length) + list.length) % list.length];

/** Shop at grade, two or three floors of sash windows, a cluttered tar roof. */
function tenement(b, w, d, { k, rng }) {
  const G = 2.5;
  const h = 4.7 + (k % 3) * 0.55;
  const brick = pick(BRICKS, k);
  b.box(w + 0.08, G - GROUND, d + 0.08, 0, (G + GROUND) / 2, 0, brick, { ao: 0.65, tex: 'brick' });
  b.box(w + 0.24, 0.2, d + 0.24, 0, G, 0, CONCRETE, { tex: 'concrete' });
  b.facade(w, h - G, d, 0, G + 0.1, 0, k % 2 ? 'facade4' : 'facade7', pick(TINTS, k), { seed: k * 7, ao: 0.82 });
  b.box(w + 0.3, 0.26, d + 0.3, 0, h + 0.12, 0, pick(CONCRETES, k), { tex: 'stone' });
  flatRoof(b, w, d, h + 0.2, brick, rng, { tank: k % 3 !== 1 });
  const half = w / 2 - 0.12;
  shopfront(b, k, -half / 2, d / 2 + 0.06, half);
  shopfront(b, k + 3, half / 2, d / 2 + 0.06, half, { awn: k % 4 === 0 });
  b.at(w / 2, 0, 0, HALF_PI, () => fireEscape(b, 0, 0, G + 0.5, h - 0.6, 1.4));
  chimney(b, -w * 0.4, h + 0.2, -d * 0.4, 1.2, brick);
}

/** Two or three narrow stores shoulder to shoulder, each its own height. */
function rowStores(b, w, d, { k, rng }) {
  const n = w > 4.8 ? 3 : 2;
  const uw = w / n;
  for (let u = 0; u < n; u++) {
    const x = -w / 2 + (u + 0.5) * uw;
    const h = [3.2, 4.6, 3.8][(u + k) % 3];
    const style = (u + k) % 3;
    const wall = style === 0 ? pick(RENDERS, k + u) : pick(BRICKS, k + u * 2);
    const tex = style === 0 ? 'plaster' : 'brick';
    const deep = d - (u % 2) * 0.3;
    b.box(uw - 0.03, h - GROUND, deep, x, (h + GROUND) / 2, 0, wall, { ao: 0.65, tex });
    const f = deep / 2;
    shopfront(b, k + u * 3, x, f + 0.05, uw - 0.22);
    const rows = h > 4 ? [2.95, 3.9] : [h - 0.48];
    for (const y of rows) {
      for (const dx of [-uw * 0.22, uw * 0.22]) {
        litWindow(b, x + dx, y, f + 0.02, uw * 0.26, 0.5, rng() < 0.2 ? 0xc29a60 : 0x4b575a, 0.55);
        b.box(uw * 0.34, 0.09, 0.14, x + dx, y - 0.34, f + 0.05, CONCRETE);
      }
    }
    b.at(x, 0, 0, 0, () => {
      b.box(uw - 0.05, 0.1, deep, 0, h + 0.05, 0, 0x55544d, { tex: 'tar' });
      parapet(b, uw - 0.22, deep - 0.16, h, wall, 0.32 + (u % 2) * 0.18, tex);
      if (u % 2) acUnit(b, 0, h + 0.1, -deep * 0.15, 0.75);
      else vent(b, uw * 0.18, h + 0.1, -deep * 0.2, 1.1);
    });
    if (style !== 1) chimney(b, x + uw * 0.28, h + 0.1, -deep * 0.34, 0.85, pick(BRICKS, k), 0.34);
  }
}

/** Long low shed in brick or sheet steel, loading doors on a concrete dock. */
function warehouse(b, w, d, { k, rng }) {
  const h = 2.9 + (k % 2) * 0.35;
  const metal = k % 2 === 0;
  const wall = metal ? pick(SHEETS, k) : pick(BRICKS, k);
  b.box(w, h - GROUND, d, 0, (h + GROUND) / 2, 0, wall, { ao: 0.6, tex: metal ? 'corrugated' : 'brick' });
  b.prism([[-d / 2 - 0.16, 0], [d / 2 + 0.16, 0], [0, 1.05]], w + 0.16, 0, h, 0, pick(SHEETS, k + 2), { tex: 'corrugated', ao: 0.8 });
  for (const x of [-w * 0.25, w * 0.2]) vent(b, x, h + 0.9, 0, 1.2);
  const f = d / 2;
  b.box(w + 0.1, 0.34, 0.6, 0, 0.01, f + 0.28, CONCRETE, { tex: 'concrete' });
  for (const x of [-w * 0.25, w * 0.2]) {
    b.box(w * 0.32, 1.75, 0.08, x, 1.05, f + 0.03, pick(SHEETS, k + (x > 0 ? 3 : 1)), { tex: 'corrugated' });
    b.box(w * 0.36, 0.14, 0.16, x, 1.98, f + 0.05, DARK);
    for (const s of [-1, 1]) b.box(0.1, 0.22, 0.14, x + s * w * 0.18, 0.22, f + 0.6, 0xa5843a);
  }
  tradeSign(b, k + 4, -w * 0.02, 2.4, f + 0.06, Math.min(w * 0.6, 2.6));
  b.at(w / 2, 0, 0, HALF_PI, () => {
    for (const x of [-d * 0.26, d * 0.2]) litWindow(b, x, h - 0.7, 0.02, d * 0.28, 0.45, 0x55605c, 0.5);
  });
  if (rng() < 0.5) chimney(b, -w * 0.36, h + 0.2, -d * 0.22, 1.9, 0x6f4638, 0.5);
}

/** Sheet-steel workshop under a lean-to roof, with the yard kept beside it. */
function workshop(b, w, d, { k }) {
  const bw = w * 0.7;
  const x = -w * 0.15;
  const sheet = pick(SHEETS, k + 1);
  b.box(bw, 2.5 - GROUND, d * 0.86, x, (2.5 + GROUND) / 2, -d * 0.07, sheet, { ao: 0.6, tex: 'corrugated' });
  b.prism([[-d * 0.46, 0], [d * 0.46, 0], [-d * 0.46, 0.85], ], bw + 0.2, x, 2.5, -d * 0.07, pick(SHEETS, k + 3), { tex: 'corrugated' });
  const f = d * 0.36;
  b.box(bw * 0.56, 1.8, 0.08, x - bw * 0.1, 0.88, f + 0.03, 0x4c4d46, { tex: 'corrugated' });
  litWindow(b, x + bw * 0.34, 1.35, f + 0.02, bw * 0.18, 0.55, 0xb99358, 0.6);
  tradeSign(b, k + 2, x - bw * 0.1, 2.12, f + 0.09, bw * 0.6);
  b.cyl(0.11, 0.11, 2.1, 6, x + bw * 0.3, 3.7, -d * 0.36, RUST, { bucket: 'metal' });
  b.cyl(0.2, 0.2, 0.1, 6, x + bw * 0.3, 4.78, -d * 0.36, DARK);
  // yard: drums, pallets and a rack of pipe behind a block wall
  const yx = w * 0.36;
  for (const [dx, dz, hex] of [[-0.2, 0.2, 0x4f6a68], [0.24, 0.05, 0x8a5638], [0.05, 0.55, 0x77704a]]) {
    b.cyl(0.22, 0.22, 0.72, 8, yx + dx, 0.2, dz * d * 0.4, hex, { ao: 0.7 });
  }
  for (let n = 0; n < 4; n++) b.box(0.85, 0.13, 0.7, yx, GROUND + 0.1 + n * 0.19, -d * 0.18, 0x80694c, { tex: 'planks' });
  for (let n = 0; n < 3; n++) b.cyl(0.1, 0.1, d * 0.5, 6, yx - 0.25 + n * 0.25, GROUND + 0.14, -d * 0.22, METAL, { rx: HALF_PI, bucket: 'metal' });
  b.box(0.16, 0.85, d * 0.86, w / 2, 0.27, -d * 0.07, pick(CONCRETES, k), { tex: 'stone' });
}

/** Four storeys of raw slab with a stair core and boxes hung off the face. */
function slabBlock(b, w, d, { k, rng }) {
  const h = 5 + (k % 2) * 0.6;
  const concrete = pick(CONCRETES, k);
  const bw = w - 0.7;
  const x = -0.35;
  b.box(bw + 0.06, 2.2, d - 0.1, x, 0.94, -0.05, concrete, { ao: 0.65, tex: 'concrete' });
  b.facade(bw, h - 2.1, d - 0.15, x, 2.1, -0.07, 'facade2', pick(TINTS, k + 2), { seed: k * 5, ao: 0.82 });
  for (let y = 2.1; y < h; y += 0.95) b.box(bw + 0.22, 0.11, d + 0.05, x, y, -0.07, concrete, { tex: 'concrete' });
  b.box(0.75, h + 0.9 - GROUND, d * 0.55, w / 2 - 0.38, (h + 0.9 + GROUND) / 2, -d * 0.1, concrete, { ao: 0.6, tex: 'concrete' });
  b.box(0.2, h - 1.4, 0.05, w / 2 - 0.38, h / 2 + 0.55, d * 0.18, 0x57625e, { bucket: 'glow', boost: 0.7 });
  b.at(x, 0, -0.07, 0, () => flatRoof(b, bw, d - 0.15, h, concrete, rng, { tank: k % 2 === 0, tex: 'concrete' }));
  shopfront(b, k + 5, x, d / 2, bw - 0.25);
  for (const [dx, y] of [[-bw * 0.3, 2.75], [bw * 0.22, 3.7], [-bw * 0.05, 4.6]]) {
    b.box(0.46, 0.3, 0.28, x + dx, y, d / 2 + 0.02, 0x93948c);
    b.box(0.07, 0.5, 0.03, x + dx + 0.12, y - 0.38, d / 2 - 0.04, RUST);
  }
}

const TYPES = [tenement, warehouse, rowStores, workshop, slabBlock];

const mod = (n, m) => ((n % m) + m) % m;

/**
 * A building on skyline block (gx, gz). Type and colours step with the block
 * index, so neighbouring blocks never repeat each other.
 */
export function house(b, x, z, w, d, rng, gx, gz) {
  const draw = TYPES[mod(gx + gz * 2, TYPES.length)];
  const k = mod(gx * 3 + gz * 5, 24);
  // front doors face into town
  const sideways = Math.abs(x) > Math.abs(z);
  const ry = sideways ? (x > 0 ? -HALF_PI : HALF_PI) : z > 0 ? Math.PI : 0;
  const hw = (sideways ? d : w) + 0.55; // built close, to read as a street wall
  const hd = (sideways ? w : d) * 0.94;
  b.decal(w + 2.4, d + 2.4, x, -0.145 + mod(gx + gz, 3) * 0.002, z, 0x66635b, 'solid', { tex: k % 2 ? 'paving' : 'asphalt' });
  b.at(x, 0, z, ry, () => draw(b, hw, hd, { k, rng }));

  // what grows here grows by accident
  const tx = x + (rng() - 0.5) * w;
  const tz = z + (rng() > 0.5 ? 1 : -1) * (d * 0.5 + 0.9);
  if (Math.max(Math.abs(tx), Math.abs(tz)) <= 22) return;
  if (rng() < 0.22) decorTree(b, rng() < 0.5 ? 'pine' : 'bushy', tx, GROUND, tz, rng.range(0.65, 0.9), rng);
  else if (rng() < 0.5) shrub(b, tx, GROUND, tz, rng.range(0.2, 0.32));
  else waterTank(b, tx, GROUND, tz, 0.55, 0x6b5b48);
}
