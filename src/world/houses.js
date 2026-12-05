// Low residential scenery: five house types with their own massing, roof and
// planting. Each is drawn around the batch origin with +z toward the street.
import * as THREE from 'three';
import { decorTree } from './flora.js';
import { DARK, CONCRETE, acUnit, litWindow, parapet, shrub } from './rooftops.js';

const HALF_PI = Math.PI / 2;
const TRIM = 0xf6efe2;
const BRICK = 0x8c4c40;
const STONE = 0x9c9298;
const WALLS = [0x93b890, 0x6fa3b0, 0xe6b24c, 0xc4685a, 0x8394c4, 0xf4f1ea, 0xe8958a, 0xa886b0];
const ROOFS = [0x45495f, 0xa14a40, 0x3d6a78, 0x5c7650, 0x7a5240, 0x6d5072, 0xc0704a];

/** Gable roof with its ridge along x; `wall` fills the two end triangles. */
function gable(b, w, d, y, rise, roof, wall) {
  b.prism([[-d / 2 - 0.22, 0], [d / 2 + 0.22, 0], [0, rise]], w + 0.2, 0, y, 0, roof, { ao: 0.75 });
  b.prism([[-d / 2 + 0.06, 0.01], [d / 2 - 0.06, 0.01], [0, rise - 0.17]], w + 0.24, 0, y, 0, wall);
}

/** Hipped roof: a pyramid turned square to the walls, then stretched. */
function hip(b, w, d, y, rise, roof) {
  const g = new THREE.ConeGeometry(Math.SQRT1_2, rise, 4);
  g.rotateY(Math.PI / 4);
  b.add(g, 0, y + rise / 2, 0, roof, { scale: [w + 0.5, 1, d + 0.5], ao: 0.75 });
}

function flatRoof(b, w, d, y, hex) {
  b.box(w, 0.1, d, 0, y + 0.05, 0, 0x6d6674);
  parapet(b, w, d, y, hex, 0.34);
}

function chimney(b, x, y0, y1, z, hex = BRICK, s = 0.34) {
  b.box(s, y1 - y0, s, x, (y0 + y1) / 2, z, hex, { ao: 0.75 });
  b.box(s + 0.1, 0.08, s + 0.1, x, y1, z, DARK);
}

const door = (b, x, z, hex, h = 1) => b.box(0.5, h, 0.08, x, h / 2, z, hex);
const pane = (b, x, y, z, w = 0.55, h = 0.55) => litWindow(b, x, y, z, w, h, 0xffd9a0, 0.85);

/** Window on both side walls of a block that is `w` wide. */
function sidePanes(b, w, y) {
  for (const s of [-1, 1]) b.at((s * w) / 2, 0, 0, s * HALF_PI, () => pane(b, 0, y, 0.02));
}

/** Wide, single storey, deep hipped roof and a full front porch. */
function bungalow(b, w, d, { wall, roof }) {
  const bw = w * 0.96;
  const bd = d * 0.6;
  const z = -d * 0.14;
  const front = z + bd / 2;
  b.at(0, 0, z, 0, () => {
    b.box(bw, 1.45, bd, 0, 0.68, 0, wall, { ao: 0.7 });
    hip(b, bw, bd, 1.4, 0.95, roof);
    sidePanes(b, bw, 0.85);
  });
  for (const x of [-bw * 0.3, bw * 0.3]) pane(b, x, 0.82, front + 0.02, 0.8, 0.6);
  door(b, 0, front + 0.03, roof);
  const pz = front + 0.55;
  b.box(bw, 0.14, 1.05, 0, 0.02, pz, CONCRETE);
  b.box(bw + 0.1, 0.12, 1.15, 0, 1.36, pz, TRIM, { rx: 0.13 });
  for (const x of [-0.48, -0.17, 0.17, 0.48]) b.box(0.1, 1.32, 0.1, x * bw, 0.66, pz + 0.43, TRIM);
  chimney(b, bw * 0.24, 1.5, 2.75, z - bd * 0.15);
}

/** Three narrow row houses: different colours, heights and rooflines. */
function rowhouses(b, w, d, { wall, roof, k }) {
  const uw = (w + 0.2) / 3;
  const ud = d * 0.66;
  const flat = k % 3;
  for (let n = 0; n < 3; n++) {
    const x = (n - 1) * uw;
    const h = [2.5, 3.5, 3][(n + k) % 3];
    const paint = n === 1 ? WALLS[(k + 3) % WALLS.length] : n === 2 ? WALLS[(k + 5) % WALLS.length] : wall;
    b.facade(uw - 0.04, h, ud, x, -0.1, 0, 'facade7', paint, { seed: k + n * 5, ao: 0.75 });
    b.at(x, 0, 0, 0, () => {
      if (n === flat) {
        flatRoof(b, uw - 0.06, ud, h - 0.1, TRIM);
        b.box(uw + 0.02, 0.14, 0.2, 0, h - 0.2, ud / 2 + 0.08, TRIM);
      } else {
        // front-facing gable
        b.at(0, 0, 0, HALF_PI, () => gable(b, ud, uw - 0.3, h - 0.12, 1.15, ROOFS[(k + n) % ROOFS.length], paint));
      }
      door(b, 0, ud / 2 + 0.03, roof, 0.95);
      b.box(0.66, 0.1, 0.34, 0, 1.08, ud / 2 + 0.16, TRIM);
      b.box(0.7, 0.14, 0.4, 0, 0.02, ud / 2 + 0.2, CONCRETE);
    });
    chimney(b, x + uw * 0.46, h - 0.2, h + 0.95, -ud * 0.25, BRICK, 0.24);
  }
}

/** Small flat-roofed apartment block with balconies and roof plant. */
function apartment(b, w, d, { wall, roof, k }) {
  const aw = w * 0.88;
  const ad = d * 0.7;
  const h = 4.3 + (k % 3) * 0.55;
  const style = ['facade4', 'facade2', 'facade3'][k % 3];
  const tint = style === 'facade4' ? 0xffffff : wall;
  b.facade(aw, h, ad, 0, -0.1, 0, style, tint, { seed: k * 7, ao: 0.7 });
  flatRoof(b, aw, ad, h - 0.1, TRIM);
  b.box(1, 0.8, 0.9, -aw * 0.22, h + 0.4, -ad * 0.12, wall);
  b.box(1.1, 0.1, 1, -aw * 0.22, h + 0.84, -ad * 0.12, roof);
  acUnit(b, aw * 0.24, h, ad * 0.1, 0.8);
  for (let y = 1.55; y < h - 0.9; y += 1.2) {
    for (const x of [-aw * 0.25, aw * 0.25]) {
      b.box(aw * 0.34, 0.1, 0.5, x, y, ad / 2 + 0.25, TRIM);
      b.box(aw * 0.34, 0.32, 0.06, x, y + 0.2, ad / 2 + 0.48, roof);
    }
  }
  door(b, 0, ad / 2 + 0.03, DARK, 1.05);
  b.box(1.2, 0.1, 0.6, 0, 1.18, ad / 2 + 0.3, roof);
}

/** Small cottage under a very steep roof, with dormers and an end chimney. */
function cottage(b, w, d, { wall, roof }) {
  const cw = w * 0.7;
  const cd = d * 0.56;
  const eaves = 1.35;
  const rise = 2.05;
  b.box(cw, eaves + 0.1, cd, 0, eaves / 2 - 0.05, 0, wall, { ao: 0.7 });
  gable(b, cw, cd, eaves, rise, roof, wall);
  for (const x of [-cw * 0.24, cw * 0.24]) {
    const y = eaves + rise * 0.36;
    const z = cd * 0.36;
    b.box(0.62, 0.6, 0.55, x, y, z, TRIM, { ao: 0.8 });
    b.at(x, y + 0.3, z, HALF_PI, () => b.prism([[-0.4, 0], [0.4, 0], [0, 0.38]], 0.68, 0, 0, 0, roof));
    pane(b, x, y, z + 0.29, 0.3, 0.32);
    pane(b, x * 1.25, 0.78, cd / 2 + 0.02, 0.45, 0.48);
  }
  door(b, 0, cd / 2 + 0.03, 0x5a3b34, 0.98);
  chimney(b, cw / 2 + 0.2, -0.1, eaves + rise + 0.45, 0, STONE, 0.48);
  const fz = cd / 2 + 0.9;
  for (let x = -w * 0.46; x <= w * 0.47; x += 0.3) {
    if (Math.abs(x) > 0.4) b.box(0.09, 0.45, 0.06, x, 0.17, fz, TRIM);
  }
  for (const s of [-1, 1]) b.box(w * 0.46 - 0.4, 0.06, 0.05, s * (w * 0.23 + 0.2), 0.27, fz, TRIM);
}

/** Two-storey house with a lower attached garage and driveway. */
function garageHouse(b, w, d, { wall, roof, k }) {
  const mw = w * 0.6;
  const md = d * 0.66;
  const gw = w * 0.44;
  const gd = d * 0.54;
  const mx = -w * 0.22;
  const gx = mx + mw / 2 + gw / 2;
  b.facade(mw, 2.8, md, mx, -0.1, 0, 'facade7', wall, { seed: k * 3, ao: 0.75 });
  b.at(mx, 0, 0, 0, () => {
    if (k % 2) hip(b, mw, md, 2.65, 1.25, roof);
    else b.at(0, 0, 0, HALF_PI, () => gable(b, md, mw, 2.65, 1.4, roof, wall));
  });
  chimney(b, mx - mw * 0.26, 2.8, 4.3, -md * 0.2);
  door(b, mx, md / 2 + 0.03, DARK);
  b.box(0.9, 0.1, 0.5, mx, 1.15, md / 2 + 0.22, roof, { rx: 0.2 });
  b.at(gx, 0, 0.1, 0, () => {
    b.box(gw, 1.4, gd, 0, 0.65, 0, TRIM, { ao: 0.7 });
    flatRoof(b, gw, gd, 1.34, roof);
    b.box(gw * 0.78, 1, 0.06, 0, 0.5, gd / 2 + 0.03, 0x6f7486);
    for (const y of [0.3, 0.55, 0.8]) b.box(gw * 0.78, 0.035, 0.08, 0, y, gd / 2 + 0.035, DARK);
    b.box(gw * 0.82, 0.06, 1.1, 0, -0.06, gd / 2 + 0.58, 0x77737f);
  });
}

/** Draw, footprint-relative planting: [kind, x, z, size]. */
const TYPES = [
  [bungalow, [['palm', -0.56, 0.42, 0.85], ['bushy', 0.55, -0.42, 0.7]]],
  [rowhouses, [['columnar', -0.5, 0.58, 0.65], ['columnar', 0.5, 0.58, 0.8]]],
  [apartment, [['umbrella', 0.58, 0.46, 0.85]]],
  [cottage, [['blossom', -0.56, 0.2, 0.85], ['birch', 0.52, -0.44, 0.8]]],
  [garageHouse, [['pine', -0.6, -0.38, 1.05], ['round', -0.52, 0.5, 0.55]]],
];

const mod = (n, m) => ((n % m) + m) % m;

/**
 * A home on skyline block (gx, gz). Type and colours step with the block index,
 * so neighbouring blocks never repeat each other.
 */
export function house(b, x, z, w, d, rng, gx, gz) {
  const [draw, planting] = TYPES[mod(gx + gz * 2, TYPES.length)];
  const k = mod(gx * 3 + gz * 5, 24);
  const look = { k, wall: WALLS[mod(gx * 3 + gz, WALLS.length)], roof: ROOFS[mod(gx + gz * 3, ROOFS.length)] };
  // front doors face into town
  const sideways = Math.abs(x) > Math.abs(z);
  const ry = sideways ? (x > 0 ? -HALF_PI : HALF_PI) : z > 0 ? Math.PI : 0;
  const hw = sideways ? d : w;
  const hd = sideways ? w : d;
  b.at(x, 0, z, ry, () => draw(b, hw, hd, look));
  const cos = Math.round(Math.cos(ry));
  const sin = Math.round(Math.sin(ry));
  for (const [kind, px, pz, size] of planting) {
    const tx = x + px * hw * cos + pz * hd * sin;
    const tz = z - px * hw * sin + pz * hd * cos;
    if (Math.max(Math.abs(tx), Math.abs(tz)) > 22) decorTree(b, kind, tx, -0.1, tz, size * rng.range(0.9, 1.1), rng);
  }
  const hx = x + (rng() - 0.5) * w;
  const hz = z + (rng() > 0.5 ? 1 : -1) * (d * 0.5 + 0.5);
  if (Math.max(Math.abs(hx), Math.abs(hz)) > 22) shrub(b, hx, -0.1, hz, rng.range(0.3, 0.45));
}
