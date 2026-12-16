// Four crossings. Road bridges keep the sunken asphalt as their deck; footbridges
// bring their own planks because the ground mesh is cut away over the water.
import { BRIDGES } from './districts.js';
import { ROAD_Y } from './layout.js';
import { WATER_Y, surfaceHeight } from './terrain.js';

const STONE = 0x6a655c;
const STONE_DARK = 0x4a463e;
const MORTAR = 0x7a756c;
const STEEL = 0x3e4448;
const RUST = 0x7a4634;
const IRON = 0x2a2c2e;
const PLANK = [0x6e5840, 0x5e4c36, 0x7a6248, 0x564432];
const ROPE = 0x6a5438;
const POST = 0x4a382c;

function blockBox(grid, x0, z0, x1, z1) {
  const xStart = Math.floor(x0) + 0.5;
  const zStart = Math.floor(z0) + 0.5;
  for (let z = zStart; z < z1; z += 1) {
    for (let x = xStart; x < x1; x += 1) {
      if (x > x0 && x < x1 && z > z0 && z < z1) grid.blockTile(x, z);
    }
  }
}

function stoneArch(chunks, grid) {
  const bridge = BRIDGES[0];
  const spanA = [-71.5, -64.5];
  const spanB = [-64.5, -57.5];
  const sides = [-8.85, -3.15];
  for (const x of sides) {
    for (const [z0, z1] of [spanA, spanB]) {
      const b = chunks.at(x, (z0 + z1) / 2);
      const mid = (z0 + z1) / 2;
      const half = (z1 - z0) / 2;
      for (let i = -3; i <= 3; i++) {
        const az = mid + i * (half / 3.2);
        const bottom = -1.05 + (3 - Math.abs(i)) * 0.3;
        const top = -0.02;
        const h = top - bottom;
        b.box(0.95, h, half / 3 + 0.08, x, bottom + h / 2, az, i % 2 ? STONE : MORTAR, { tex: 'stone', jitter: 0.12, ao: 0.6 });
      }
      b.box(1.15, 1.15, 0.7, x, -0.7, z0, STONE_DARK, { tex: 'stone', ao: 0.5 });
      b.box(1.15, 1.15, 0.7, x, -0.7, z1, STONE_DARK, { tex: 'stone', ao: 0.5 });
    }
  }
  // parapets on the road edges, tall enough to read from the high camera
  for (const x of [-8.55, -3.45]) {
    const b = chunks.at(x, -64);
    b.box(0.42, 0.78, bridge.z1 - bridge.z0 - 1, x, ROAD_Y + 0.42, (bridge.z0 + bridge.z1) / 2, STONE, { tex: 'stone', jitter: 0.1, ao: 0.7 });
    for (let z = bridge.z0 + 1.2; z < bridge.z1 - 1; z += 2.4) {
      b.box(0.5, 0.28, 0.36, x, ROAD_Y + 0.9, z, MORTAR, { tex: 'stone' });
    }
  }
  blockBox(grid, -9, bridge.z0 + 1, -8.15, bridge.z1 - 1);
  blockBox(grid, -3.85, bridge.z0 + 1, -3, bridge.z1 - 1);
}

function steelTruss(chunks, grid) {
  const bridge = BRIDGES[1];
  const x0 = -114;
  const x1 = -94;
  const rise = 2.05;
  const y0 = ROAD_Y + 0.15;
  const y1 = y0 + rise;
  for (const z of [-5.55, -0.45]) {
    const b = chunks.at((x0 + x1) / 2, z);
    b.box(x1 - x0, 0.14, 0.16, (x0 + x1) / 2, y1, z, STEEL, { bucket: 'metal', tex: 'corrugated', ao: 0.75 });
    b.box(x1 - x0, 0.16, 0.2, (x0 + x1) / 2, y0, z, IRON, { bucket: 'metal', ao: 0.6 });
    b.box(x1 - x0, 0.22, 0.28, (x0 + x1) / 2, ROAD_Y - 0.28, z, 0x3a3834, { bucket: 'metal', tex: 'corrugated' });
    for (let x = x0; x <= x1; x += 3) {
      b.box(0.12, rise, 0.12, x, (y0 + y1) / 2, z, STEEL, { bucket: 'metal' });
    }
    for (let k = 0, x = x0; x < x1 - 0.1; x += 3, k++) {
      const len = Math.hypot(3, rise);
      const ang = (k % 2 ? 1 : -1) * Math.atan2(3, rise);
      b.box(0.07, len, 0.07, x + 1.5, (y0 + y1) / 2, z, k % 2 ? RUST : STEEL, { bucket: 'metal', rz: ang });
    }
  }
  for (const x of [-114, -94]) {
    const b = chunks.at(x, -3);
    b.box(0.22, rise + 0.2, 0.22, x, (y0 + y1) / 2, -5.55, RUST, { bucket: 'metal' });
    b.box(0.22, rise + 0.2, 0.22, x, (y0 + y1) / 2, -0.45, RUST, { bucket: 'metal' });
    b.box(0.16, 0.16, 5.1, x, y1 + 0.05, -3, STEEL, { bucket: 'metal' });
  }
  blockBox(grid, bridge.x0 + 2, -6, bridge.x1 - 2, -5.25);
  blockBox(grid, bridge.x0 + 2, -0.75, bridge.x1 - 2, 0);
}

function woodFoot(chunks) {
  const bridge = BRIDGES[2];
  const x0 = bridge.x0 + 0.15;
  const x1 = bridge.x1 - 0.15;
  const width = x1 - x0;
  let n = 0;
  for (let z = bridge.z0 + 0.2; z < bridge.z1 - 0.15; z += 0.46) {
    const b = chunks.at((x0 + x1) / 2, z);
    const deck = surfaceHeight((x0 + x1) / 2, z);
    b.box(width, 0.1, 0.38, (x0 + x1) / 2, deck - 0.02, z, PLANK[n % PLANK.length], { tex: 'planks', jitter: 0.1, ao: 0.75 });
    n += 1;
  }
  const mid = (bridge.z0 + bridge.z1) / 2;
  for (const x of [x0 + 0.08, x1 - 0.08]) {
    const b = chunks.at(x, mid);
    const rail = surfaceHeight(x, mid);
    b.box(0.12, 0.55, bridge.z1 - bridge.z0 - 0.6, x, rail + 0.32, mid, POST, { tex: 'planks', ao: 0.7 });
    for (let z = bridge.z0 + 1; z < bridge.z1; z += 3.2) {
      const py = surfaceHeight(x, z);
      b.box(0.22, 1.15, 0.22, x, py + 0.15, z, POST, { tex: 'planks' });
      b.box(0.16, 0.1, 0.16, x, py + 0.78, z, 0x3a2e24);
    }
  }
  // stringers under the planks
  chunks.at(-44, mid).box(0.16, 0.14, bridge.z1 - bridge.z0, -44.6, -0.08, mid, 0x3e3228, { tex: 'planks' });
  chunks.at(-44, mid).box(0.16, 0.14, bridge.z1 - bridge.z0, -43.4, -0.08, mid, 0x3e3228, { tex: 'planks' });
}

function ropePlank(chunks) {
  const bridge = BRIDGES[3];
  const z0 = bridge.z0 + 0.4;
  const z1 = bridge.z1 - 0.4;
  const span = z1 - z0;
  const sag = (t) => Math.sin(t * Math.PI) * 0.95;
  for (const x of [36.35, 39.65]) {
    for (let i = 0; i < 18; i++) {
      const t = i / 17;
      const z = z0 + span * t;
      const y = surfaceHeight(x, z) + 0.72 - sag(t) * 0.15;
      const nextT = (i + 1) / 17;
      const len = span / 17 + 0.05;
      chunks.at(x, z).box(0.06, 0.06, len, x, y, z + len / 2, ROPE, { tex: 'planks' });
      if (i % 3 === 0) chunks.at(x, z).box(0.05, 0.55, 0.05, x, y - 0.28, z, ROPE);
    }
  }
  let n = 0;
  for (let z = z0 + 0.15; z < z1; z += 0.55) {
    const t = (z - z0) / span;
    const y = surfaceHeight(38, z) - 0.02;
    const w = 2.5 - (n % 4 === 0 ? 0.35 : 0);
    chunks.at(38, z).box(w, 0.08, 0.32, 38, y, z, PLANK[n % PLANK.length], { tex: 'planks', jitter: 0.14, ao: 0.7 });
    n += 1;
  }
  for (const [x, z] of [[36.3, z0], [39.7, z0], [36.3, z1], [39.7, z1], [36.3, (z0 + z1) / 2], [39.7, (z0 + z1) / 2]]) {
    chunks.at(x, z).box(0.28, 1.35, 0.28, x, 0.6, z, POST, { tex: 'planks', ao: 0.65 });
    chunks.at(x, z).box(0.34, 0.1, 0.34, x, 1.28, z, 0x3a2e24);
  }
}

function abutments(chunks) {
  const stone = 0x5c574e;
  const dirt = 0x5a4636;
  const pier = (b, x, z, top, hex, tex) => {
    const h = Math.max(0.6, top - WATER_Y + 0.25);
    b.box(1.05, h, 1.35, x, top - h / 2 + 0.1, z, hex, { tex, ao: 0.55, jitter: 0.14 });
  };
  for (const bridge of BRIDGES) {
    const alongX = bridge.x1 - bridge.x0 > bridge.z1 - bridge.z0;
    if (alongX) {
      for (const x of [-110, -100]) {
        const b = chunks.at(x, -3);
        pier(b, x, -6.9, ROAD_Y + 0.15, 0x4a463e, 'stone');
        pier(b, x, 0.9, ROAD_Y + 0.15, 0x4a463e, 'stone');
      }
      continue;
    }
    const mx = (bridge.x0 + bridge.x1) / 2;
    const hex = bridge.kind === 'stone' ? stone : dirt;
    const tex = bridge.kind === 'stone' ? 'stone' : 'dirt';
    for (const z of [bridge.z0 + 1.5, bridge.z1 - 1.5]) {
      const top = bridge.drive ? ROAD_Y + 0.2 : surfaceHeight(mx, z);
      const b = chunks.at(mx, z);
      pier(b, bridge.x0 + 0.45, z, top, hex, tex);
      pier(b, bridge.x1 - 0.45, z, top, hex, tex);
    }
  }
}

export function buildBridges({ grid, chunks }) {
  stoneArch(chunks, grid);
  steelTruss(chunks, grid);
  woodFoot(chunks);
  ropePlank(chunks);
  abutments(chunks);
}
