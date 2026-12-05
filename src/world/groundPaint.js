// Painted ground textures for the districts outside Downtown (which keeps its
// own in textures.js). Painters draw in world units, filling with the shared
// chunky tiles.
import { seeded } from './batch.js';
import { canvas, texture, tilePatterns } from './textures.js';
import { EW_ROAD, NS_ROAD } from './layout.js';
import {
  APRON, BANK, EXCHANGE, DISTRICT_BY_ID, MARKET_ROUNDELS, QUARRY_BEDS, QUAY_DECKING, TRAILS, WATER,
} from './districts.js';

function brush(g, rng, tile) {
  const pick = (list) => list[Math.floor(rng() * list.length)];
  const rect = (x0, z0, x1, z1, fill) => {
    g.fillStyle = fill;
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
  };
  const speckle = (x0, z0, x1, z1, density, colors, min, max) => {
    const count = (x1 - x0) * (z1 - z0) * density;
    for (let k = 0; k < count; k++) {
      const s = min + rng() * (max - min);
      g.fillStyle = pick(colors);
      g.fillRect(x0 + rng() * (x1 - x0), z0 + rng() * (z1 - z0), s, s);
    }
  };
  /** Irregular stains and patches: clumps of small squares. */
  const stains = (x0, z0, x1, z1, count, color, reach) => {
    for (let n = 0; n < count; n++) {
      const x = x0 + rng() * (x1 - x0);
      const z = z0 + rng() * (z1 - z0);
      g.fillStyle = color;
      for (let k = 0; k < 14; k++) {
        const s = 0.12 + rng() * reach * 0.7;
        g.fillRect(x + (rng() - 0.5) * reach * 2, z + (rng() - 0.5) * reach * 2, s, s);
      }
    }
  };
  const disc = (x, z, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };
  const between = (lo, hi) => lo + rng() * (hi - lo);
  /** A lopsided polygon of about radius `r`. */
  const ragged = (x, z, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const d = r * between(0.5, 1.3);
      g.lineTo(x + Math.cos(a) * d, z + Math.sin(a) * d);
    }
    g.fill();
  };
  /** Call `fn(x, z, nx, nz)` every `step` units along a polyline; (nx, nz) is its normal. */
  const along = (points, step, fn) => {
    for (let k = 1; k < points.length; k++) {
      const [ax, az] = points[k - 1];
      const [bx, bz] = points[k];
      const len = Math.hypot(bx - ax, bz - az);
      for (let d = 0; d < len; d += step) {
        const t = d / len;
        fn(ax + (bx - ax) * t, az + (bz - az) * t, -(bz - az) / len, (bx - ax) / len);
      }
    }
  };
  const path = (points, width, edge, fill) => {
    g.lineCap = g.lineJoin = 'round';
    for (const [w, stroke] of [[width + 0.35, edge], [width, fill]]) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(...points[0]);
      points.slice(1).forEach((p) => g.lineTo(...p));
      g.stroke();
    }
  };
  /** Boards running east-west, grey with weather. */
  const planks = (x0, z0, x1, z1) => {
    rect(x0, z0, x1, z1, tile('planks', '#6e5c48'));
    for (let z = z0; z < z1 - 0.4; z += 0.5) {
      for (let x = x0 + rng() * 3; x < x1; x += 4 + rng() * 5) {
        rect(x, z, Math.min(x1, x + 1 + rng() * 2), z + 0.5, pick(['rgba(30,22,14,0.28)', 'rgba(175,165,140,0.2)']));
      }
    }
  };
  return { rect, speckle, stains, disc, path, planks, pick, tile, between, ragged, along };
}

const PAINT = '#aaa696';
const YELLOW = '#a2873f';
const WORN = ['#4a4943', '#5c5a52'];

/** Asphalt, lane paint and the listed crosswalks, clipped to the district. */
function roads(p, b, { crossX = [], crossZ = [] } = {}) {
  const { z0, z1 } = EW_ROAD;
  const { x0, x1, end } = NS_ROAD;
  const asphalt = p.tile('asphalt', '#474640');
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  const zebra = (a, c, d, e) => {
    p.rect(a, c, d, e, PAINT);
    p.speckle(a, c, d, e, 12, WORN, 0.07, 0.16);
  };
  if (b.z0 < z1 && b.z1 > z0) {
    p.rect(b.x0, z0, b.x1, z1, asphalt);
    p.stains(b.x0, z0 + 0.5, b.x1, z1 - 0.5, Math.round((b.x1 - b.x0) / 2), 'rgba(12,11,8,0.18)', 0.4);
    for (let v = Math.ceil(b.x0 / 1.9) * 1.9; v < b.x1; v += 1.9) p.rect(v, mz - 0.0625, v + 1.0625, mz + 0.0625, YELLOW);
    for (const x of crossX) {
      p.rect(x - 0.2, z0, x + 1.8, z1, asphalt);
      for (let z = z0 + 0.25; z < z1 - 0.3; z += 0.78) zebra(x, z, x + 1.6, z + 0.42);
    }
  }
  if (b.x0 < x1 && b.x1 > x0 && b.z0 < end) {
    const to = Math.min(end, b.z1);
    p.rect(x0, b.z0, x1, to, asphalt);
    p.stains(x0 + 0.5, b.z0, x1 - 0.5, to, Math.round((to - b.z0) / 2), 'rgba(12,11,8,0.18)', 0.4);
    for (let v = Math.ceil(b.z0 / 1.9) * 1.9; v + 1.05 < to; v += 1.9) p.rect(mx - 0.0625, v, mx + 0.0625, v + 1.0625, YELLOW);
    for (const z of crossZ) {
      p.rect(x0, z - 0.2, x1, z + 1.8, asphalt);
      for (let x = x0 + 0.25; x < x1 - 0.3; x += 0.78) zebra(x, z, x + 0.42, z + 1.6);
    }
  }
}

function harbor(g, p, b) {
  // stained concrete yard
  p.rect(b.x0, b.z0, b.x1, WATER.z0, p.tile('concrete', '#74746d'));
  p.stains(b.x0, b.z0, b.x1, WATER.z0, 90, 'rgba(30,30,24,0.16)', 0.9);
  p.stains(40, 23, b.x1, WATER.z0, 22, 'rgba(120,66,30,0.28)', 0.7); // rust
  // timber promenade along the water
  const [promenade, boardwalk] = QUAY_DECKING;
  p.planks(promenade.x0, promenade.z0, promenade.x1, promenade.z1);
  p.planks(boardwalk.x0, boardwalk.z0, boardwalk.x1, boardwalk.z1); // down from the park
  // dock yard markings
  p.rect(40, 31.4, 60, 31.65, '#a5843a');
  for (let x = 40; x < 60; x += 1.2) p.rect(x, 33.2, x + 0.6, WATER.z0, '#a5843a');
  p.rect(41, 23, 59, 23.14, '#a4a496');
  roads(p, b, { crossZ: [24.2] });
  // turning apron at the end of the road
  p.disc(APRON.x, APRON.z, APRON.r, p.tile('concrete', '#8d8b81'));
  p.disc(APRON.x, APRON.z, APRON.r - 0.25, p.tile('asphalt', '#474640'));
  p.disc(APRON.x, APRON.z + 0.4, 1.1, p.tile('concrete', '#6c6c65'));
  // wet patches and the stone lip of the quay
  p.stains(b.x0, 30.5, b.x1, 33.2, 30, 'rgba(25,40,40,0.24)', 0.5);
  p.rect(b.x0, WATER.z0 - 0.5, b.x1, WATER.z0, p.tile('stone', '#8a867a'));
}

function park(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('turf', '#505c37'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 190, 'rgba(112,90,58,0.46)', 1.2);
  p.stains(b.x0, b.z0, b.x1, b.z1, 170, 'rgba(30,42,22,0.44)', 1.3);
  p.stains(b.x0, b.z0, b.x1, b.z1, 70, 'rgba(92,100,40,0.4)', 0.8); // moss
  // bare spots worn right through to the earth
  const bare = p.tile('dirt', '#75624a');
  for (let n = 0; n < 46; n++) p.ragged(p.between(b.x0, b.x1), p.between(-24, b.z1), p.between(0.5, 1.5), bare);
  // bare leaf-littered floor under the trees to the north
  const floor = g.createLinearGradient(0, -16, 0, -30);
  floor.addColorStop(0, 'rgba(58,48,32,0)');
  floor.addColorStop(1, 'rgba(58,48,32,0.74)');
  p.rect(32, b.z0, b.x1, -16, floor);
  p.speckle(33, b.z0, b.x1, -22, 6, ['#6e5232', '#80683c', '#3b4228', '#55432e'], 0.1, 0.2);
  const EDGE = p.tile('gravel', '#5d533e');
  const DIRT = p.tile('dirt', '#85725a');
  for (const t of TRAILS.park) {
    const fill = t.wild ? p.tile('dirt', '#6d5b42') : DIRT;
    p.path(t.points, t.width * 0.82, EDGE, fill);
    // ragged verges: the track bulges, pinches and spills gravel into the turf
    p.along(t.points, 0.55, (x, z, nx, nz) => {
      for (const side of [-1, 1]) {
        const off = side * (t.width / 2 + p.between(-0.3, 0.25));
        p.ragged(x + nx * off, z + nz * off, p.between(0.12, 0.45), p.pick([EDGE, fill, fill]));
      }
      const mid = p.between(-0.4, 0.4) * t.width;
      p.speckle(x + nx * mid - 0.3, z + nz * mid - 0.3, x + nx * mid + 0.3, z + nz * mid + 0.3, 7, ['#5d533e', '#9a8d74', '#4c5434'], 0.08, 0.18);
    });
  }
  p.disc(37, 15.5, 2.9, EDGE);
  p.disc(37, 15.5, 2.65, p.tile('cobble', '#77736a'));
  p.disc(47.5, -14, 5.7, p.tile('gravel', '#665b46')); // pond bank
  p.disc(47.5, -14, 5.25, p.tile('dirt', '#4a4632'));
  p.stains(32, 20.4, 60, 21.6, 20, 'rgba(110,90,60,0.5)', 0.5);
  roads(p, b, { crossX: [24, 30.2, 42.2] });
}

function quarry(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('dirt', '#86705a'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 150, 'rgba(66,50,38,0.2)', 1.3);
  p.stains(b.x0, b.z0, b.x1, b.z1, 110, 'rgba(176,160,132,0.18)', 1.2);
  // gravel beds under each seam
  const TONES = ['#7f7a70', '#8a6449', '#665850', '#716f74'];
  QUARRY_BEDS.forEach(([x, z, r], k) => p.disc(x, z, r, p.tile('gravel', TONES[k])));
  // haul road and tyre tracks
  const [haul, spur] = TRAILS.quarry;
  p.path(haul.points, haul.width, p.tile('gravel', '#675543'), p.tile('dirt', '#94806a'));
  for (const off of [-0.65, 0.65]) {
    // sideways on the north-south leg, then north-south on the east-west one
    const rut = haul.points.map(([x, z], k) => (k < 3 ? [x + off, z] : [x, z + off]));
    p.path(rut, 0.1875, 'rgba(0,0,0,0)', 'rgba(56,42,30,0.55)');
  }
  p.path(spur.points, spur.width, p.tile('gravel', '#675543'), p.tile('dirt', '#8d7862'));
  // concrete pad of the building site
  p.rect(-55, -21, -37, -8.5, p.tile('concrete', '#8b8980'));
  p.stains(-54, -20, -38, -9.5, 28, 'rgba(70,52,34,0.28)', 0.8);
  roads(p, b, { crossX: [-25.6, -37] });
  // hazard stripes at the gate
  for (let z = 1; z < 7.5; z += 0.7) p.rect(-24, z, -23.3125, z + 0.3125, z % 1.4 < 0.7 ? '#a8842f' : '#2c2a24');
}

function marketSquare(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, p.tile('cobble', '#77716a'));
  p.stains(b.x0, b.z0, b.x1, b.z1, 70, 'rgba(48,40,28,0.2)', 0.9);
  // two squares either side of the road, with concentric pavers
  for (const [cx, cz] of MARKET_ROUNDELS) {
    p.disc(cx, cz, 5.4, p.tile('stone', '#8d8879'));
    p.disc(cx, cz, 5, p.tile('cobble', '#765c4d'));
    p.disc(cx, cz, 3.4, p.tile('stone', '#8d8879'));
    p.disc(cx, cz, 3.05, p.tile('cobble', '#6c675f'));
    p.disc(cx, cz, 1.3, p.tile('paving', '#585a54'));
    p.stains(cx - 4, cz - 4, cx + 4, cz + 4, 14, 'rgba(40,32,20,0.2)', 0.6);
  }
  // years of trade: spilt straw, old dye and mismatched repairs among the stalls
  p.stains(b.x0, -36, b.x1, -24, 26, 'rgba(138,112,56,0.34)', 0.5);
  p.stains(b.x0, -36, b.x1, -24, 14, 'rgba(128,62,44,0.28)', 0.45);
  p.stains(b.x0, -36, b.x1, -24, 12, 'rgba(56,88,80,0.28)', 0.45);
  for (let n = 0; n < 16; n++) {
    const [x, z] = [p.between(b.x0, b.x1 - 3), p.between(b.z0 + 12, b.z1 - 3)];
    p.rect(x, z, x + p.between(0.8, 2.6), z + p.between(0.6, 1.6), p.tile('cobble', p.pick(['#6a5245', '#5f5c55', '#827a6c'])));
  }
  // flagged forecourts
  for (const f of [BANK, EXCHANGE]) {
    const dark = f === EXCHANGE;
    p.rect(f.x0 - 1, f.z0 + f.d, f.x0 + f.w + 1, f.z0 + f.d + 3, p.tile('paving', dark ? '#66696a' : '#8b8576'));
    p.rect(f.entrance.x - 1, f.z0 + f.d, f.entrance.x + 1, f.z0 + f.d + 4.5, p.tile('stone', dark ? '#4b5456' : '#6e5546'));
  }
  roads(p, b, { crossZ: [-25.4, -37.4] });
}

const PAINTERS = { harbor, park, quarry, market: marketSquare };

export function districtTexture(id, ppu, anisotropy) {
  const b = DISTRICT_BY_ID[id].bounds;
  const [c, g] = canvas(Math.round((b.x1 - b.x0) * ppu), Math.round((b.z1 - b.z0) * ppu));
  g.scale(ppu, ppu);
  g.translate(-b.x0, -b.z0);
  PAINTERS[id](g, brush(g, seeded(500 + id.length * 31 + id.charCodeAt(0)), tilePatterns(g, ppu)), b);
  return texture(c, { anisotropy });
}
