// Painted ground textures for the districts outside Downtown (which keeps its
// own in textures.js). Painters draw in world units.
import { seeded } from './batch.js';
import { canvas, texture } from './textures.js';
import { EW_ROAD, NS_ROAD } from './layout.js';
import { BANK, EXCHANGE, DISTRICT_BY_ID, WATER } from './districts.js';

function brush(g, rng) {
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
  const disc = (x, z, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, z, r, 0, Math.PI * 2);
    g.fill();
  };
  const path = (points, width, edge, fill) => {
    g.lineCap = g.lineJoin = 'round';
    for (const [w, stroke] of [[width + 0.3, edge], [width, fill]]) {
      g.strokeStyle = stroke;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(...points[0]);
      points.slice(1).forEach((p) => g.lineTo(...p));
      g.stroke();
    }
  };
  /** Offset rows of rounded setts. */
  const cobbles = (x0, z0, x1, z1, w, h, colors, mortar) => {
    rect(x0, z0, x1, z1, mortar);
    let row = 0;
    for (let z = z0; z < z1; z += h, row++) {
      for (let x = x0 - (row % 2 ? w / 2 : 0); x < x1; x += w) {
        g.fillStyle = pick(colors);
        g.beginPath();
        g.roundRect(x + 0.04, z + 0.04, w - 0.08, h - 0.08, 0.1);
        g.fill();
      }
    }
  };
  /** Boards running east-west. */
  const planks = (x0, z0, x1, z1, colors) => {
    for (let z = z0; z < z1; z += 0.42) {
      for (let x = x0 - rng() * 2; x < x1;) {
        const len = 2 + rng() * 2.5;
        rect(Math.max(x0, x), z, Math.min(x1, x + len), Math.min(z1, z + 0.42), pick(colors));
        rect(Math.max(x0, x), z, Math.max(x0, x) + 0.05, Math.min(z1, z + 0.42), 'rgba(40,22,20,0.55)');
        x += len;
      }
      rect(x0, z, x1, z + 0.05, 'rgba(40,22,20,0.45)');
    }
  };
  return { rect, speckle, disc, path, cobbles, planks, pick };
}

/** Asphalt, lane paint and the listed crosswalks, clipped to the district. */
function roads(p, b, { crossX = [], crossZ = [] } = {}) {
  const { z0, z1 } = EW_ROAD;
  const { x0, x1, end } = NS_ROAD;
  const grain = ['rgba(20,18,30,0.22)', 'rgba(210,190,210,0.1)'];
  const paint = '#e9e1d6';
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  if (b.z0 < z1 && b.z1 > z0) {
    p.rect(b.x0, z0, b.x1, z1, '#4a4857');
    p.speckle(b.x0, z0, b.x1, z1, 9, grain, 0.04, 0.11);
    for (let v = Math.ceil(b.x0 / 1.9) * 1.9; v < b.x1; v += 1.9) p.rect(v, mz - 0.07, v + 1.05, mz + 0.07, '#f0bd66');
    for (const x of crossX) {
      p.rect(x - 0.2, z0, x + 1.8, z1, '#4a4857');
      for (let z = z0 + 0.25; z < z1 - 0.3; z += 0.78) p.rect(x, z, x + 1.6, z + 0.42, paint);
    }
  }
  if (b.x0 < x1 && b.x1 > x0 && b.z0 < end) {
    const to = Math.min(end, b.z1);
    p.rect(x0, b.z0, x1, to, '#4a4857');
    p.speckle(x0, b.z0, x1, to, 9, grain, 0.04, 0.11);
    for (let v = Math.ceil(b.z0 / 1.9) * 1.9; v + 1.05 < to; v += 1.9) p.rect(mx - 0.07, v, mx + 0.07, v + 1.05, '#f0bd66');
    for (const z of crossZ) {
      p.rect(x0, z - 0.2, x1, z + 1.8, '#4a4857');
      for (let x = x0 + 0.25; x < x1 - 0.3; x += 0.78) p.rect(x, z, x + 0.42, z + 1.6, paint);
    }
  }
}

function harbor(g, p, b) {
  // concrete yard
  p.cobbles(b.x0, b.z0, b.x1, WATER.z0, 2, 2, ['#8f98a0', '#949da4', '#89929b'], '#6c747e');
  p.speckle(b.x0, b.z0, b.x1, WATER.z0, 5, ['rgba(40,50,65,0.2)', 'rgba(220,235,240,0.14)'], 0.04, 0.13);
  // timber promenade along the water
  p.planks(b.x0, 29, 40, WATER.z0, ['#a97c5c', '#b28563', '#9d7153', '#bb8e6a']);
  p.planks(4.5, b.z0, 11.5, 29, ['#a97c5c', '#b28563', '#9d7153']); // boardwalk down from the park
  // dock yard markings
  p.rect(40, 31.4, 60, 31.65, '#f2bd45');
  for (let x = 40; x < 60; x += 1.2) p.rect(x, 33.2, x + 0.6, WATER.z0, '#f2bd45');
  p.rect(41, 23, 59, 23.14, '#dfe6ea');
  roads(p, b, { crossZ: [24.2] });
  // turning apron at the end of the road
  p.disc(-6, 30, 4, '#c9cdd0');
  p.disc(-6, 30, 3.75, '#4a4857');
  p.disc(-6, 30.4, 1.1, '#8f98a0');
  // wet patches and the stone lip of the quay
  for (let k = 0; k < 26; k++) p.disc(b.x0 + ((k * 31.7) % 80), 30.5 + ((k * 7.3) % 3), 0.2 + (k % 4) * 0.12, 'rgba(60,90,120,0.22)');
  p.rect(b.x0, WATER.z0 - 0.45, b.x1, WATER.z0, '#c9c2b8');
  for (let x = b.x0; x < b.x1; x += 1.5) p.rect(x, WATER.z0 - 0.45, x + 0.05, WATER.z0, '#847e7a');
}

function park(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, '#5f8657');
  for (let x = b.x0; x < b.x1; x += 4) p.rect(x, b.z0, x + 2, b.z1, 'rgba(165,196,105,0.13)');
  p.speckle(b.x0, b.z0, b.x1, b.z1, 11, ['#6f9960', '#537a50', '#80a566', '#4b6f4c'], 0.06, 0.18);
  // woodland floor under the trees to the north
  const floor = g.createLinearGradient(0, -16, 0, -30);
  floor.addColorStop(0, 'rgba(62,62,44,0)');
  floor.addColorStop(1, 'rgba(62,62,44,0.82)');
  p.rect(32, b.z0, b.x1, -16, floor);
  p.speckle(33, b.z0, b.x1, -22, 5, ['#8a6a45', '#a5814c', '#4a5636', '#6e5a3e'], 0.08, 0.22);
  const EDGE = '#8d7b5e';
  const DIRT = '#c2a47e';
  p.path([[22, 15], [28, 15], [34, 12], [40, 11], [43, 3], [43, -3]], 2, EDGE, DIRT);
  p.path([[31, 13.5], [31, 3], [31, -3]], 1.8, EDGE, DIRT);
  p.path([[31, -3], [31, -12], [33, -22], [38, -33], [46, -39], [50, -47], [56, -47]], 1.4, EDGE, '#a98c68');
  p.path([[31, -12], [38, -15], [41, -12], [43, -6], [43, -3]], 1.5, EDGE, DIRT);
  p.path([[22, -9], [31, -9]], 1.6, EDGE, DIRT);
  p.path([[22, -30], [27, -36], [38, -33]], 1.3, EDGE, '#a98c68');
  p.disc(37, 15.5, 2.9, EDGE);
  p.disc(37, 15.5, 2.65, DIRT);
  p.disc(47.5, -14, 5.7, '#8d7b5e'); // pond bank
  p.disc(47.5, -14, 5.25, '#6a6a55');
  p.speckle(32, 20, 60, 22, 14, ['#e8d77a', '#e79aa8', '#f3ece4'], 0.07, 0.13);
  roads(p, b, { crossX: [24, 30.2, 42.2] });
}

function quarry(g, p, b) {
  p.rect(b.x0, b.z0, b.x1, b.z1, '#a98664');
  for (let k = 0; k < 90; k++) {
    const x = b.x0 + ((k * 17.3) % 38);
    const z = b.z0 + ((k * 29.9) % 74);
    p.disc(x, z, 1 + (k % 5) * 0.55, ['rgba(130,95,70,0.28)', 'rgba(205,170,130,0.24)', 'rgba(100,80,75,0.2)'][k % 3]);
  }
  p.speckle(b.x0, b.z0, b.x1, b.z1, 9, ['#8d6f55', '#c3a27c', '#766256', '#b4a08c'], 0.06, 0.2);
  // gravel beds under each seam
  for (const [x, z, r, tone] of [[-33.5, 12, 7, '#9d9690'], [-45, 16, 6.5, '#b07f5e'], [-50, 33, 7, '#77655f'], [-53, 44, 4.6, '#8b8794']]) {
    p.disc(x, z, r, tone);
    p.speckle(x - r * 0.7, z - r * 0.7, x + r * 0.7, z + r * 0.7, 7, ['rgba(40,30,35,0.3)', 'rgba(255,240,220,0.22)'], 0.08, 0.2);
  }
  // haul road and tyre tracks
  p.path([[-27, 0], [-28, 6], [-30, 22], [-38, 27], [-46, 25], [-52, 24]], 2.6, '#8a6c52', '#bd9d78');
  for (const off of [-0.65, 0.65]) {
    p.path([[-27 + off, 0], [-28 + off, 6], [-30 + off, 22], [-38, 27 + off], [-46, 25 + off], [-52, 24 + off]], 0.16, 'rgba(0,0,0,0)', 'rgba(80,56,44,0.5)');
  }
  p.path([[-38, 27], [-40, 36], [-46, 43], [-51, 43]], 1.8, '#8a6c52', '#b2926f');
  // concrete pad of the building site
  p.cobbles(-55, -21, -37, -8.5, 3, 3, ['#a8a49f', '#b0aca6', '#a19d99'], '#857f7c');
  p.speckle(-55, -21, -37, -8.5, 3, ['rgba(60,50,45,0.25)'], 0.08, 0.24);
  roads(p, b, { crossX: [-25.6, -37] });
  // hazard stripes at the gate
  for (let z = 1; z < 7.5; z += 0.7) p.rect(-24, z, -23.3, z + 0.35, z % 1.4 < 0.7 ? '#e9b23c' : '#3a3440');
}

function marketSquare(g, p, b) {
  p.cobbles(b.x0, b.z0, b.x1, b.z1, 0.9, 0.6, ['#ab9aa8', '#b9a7ad', '#a2939f', '#c4b0ac', '#9d909f'], '#6f6270');
  // two squares either side of the road, with concentric pavers
  for (const [cx, cz] of [[9.5, -31], [-19.5, -31]]) {
    for (const [r, fill] of [[5.4, '#e3cdb4'], [5.1, '#8f7690'], [3.6, '#e3cdb4'], [3.3, '#b89a96'], [1.3, '#4b8385']]) p.disc(cx, cz, r, fill);
    g.strokeStyle = 'rgba(70,50,70,0.45)';
    g.lineWidth = 0.06;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * 1.3, cz + Math.sin(a) * 1.3);
      g.lineTo(cx + Math.cos(a) * 5.1, cz + Math.sin(a) * 5.1);
      g.stroke();
    }
  }
  // pale stone forecourts
  for (const f of [BANK, EXCHANGE]) {
    const dark = f === EXCHANGE;
    p.cobbles(f.x0 - 1, f.z0 + f.d, f.x0 + f.w + 1, f.z0 + f.d + 3, 1.5, 1.5,
      dark ? ['#7f8b9f', '#8793a6'] : ['#e4d5bd', '#d9c8b0'], dark ? '#525c70' : '#a8967e');
    p.rect(f.entrance.x - 1, f.z0 + f.d, f.entrance.x + 1, f.z0 + f.d + 4.5, dark ? '#4fa8b8' : '#b5655a');
  }
  roads(p, b, { crossZ: [-25.4, -37.4] });
}

const PAINTERS = { harbor, park, quarry, market: marketSquare };

export function districtTexture(id, pixelsPerUnit, anisotropy) {
  const b = DISTRICT_BY_ID[id].bounds;
  const [c, g] = canvas(Math.round((b.x1 - b.x0) * pixelsPerUnit), Math.round((b.z1 - b.z0) * pixelsPerUnit));
  g.scale(pixelsPerUnit, pixelsPerUnit);
  g.translate(-b.x0, -b.z0);
  PAINTERS[id](g, brush(g, seeded(500 + id.length * 31 + id.charCodeAt(0))), b);
  return texture(c, { anisotropy });
}
