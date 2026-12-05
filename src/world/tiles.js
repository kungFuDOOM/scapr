// Chunky 32 px material tiles, drawn once at load. Each is a field of
// multipliers (1 = unchanged), so one drawing serves two ways:
//  - walls: layers of a single texture array that 'solid' and 'metal' batches
//    multiply into their vertex colours (no extra materials or draw calls);
//  - ground: multiplied into a base colour to make canvas fill patterns.
import * as THREE from 'three';

export const TILE_PX = 32;
export const TILE_WORLD = 2; // one tile spans this many world units: 16 px each

/** Layer order of the texture array. 'flat' must stay first. */
export const TILE_NAMES = ['flat', 'brick', 'concrete', 'stone', 'corrugated', 'planks', 'tar', 'asphalt', 'paving', 'cobble', 'plaster', 'turf', 'dirt', 'gravel'];
export const TILE_LAYER = Object.fromEntries(TILE_NAMES.map((n, k) => [n, k]));

function rand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function paint(name) {
  const N = TILE_PX;
  const data = new Float32Array(N * N).fill(1);
  const rng = rand(900 + TILE_LAYER[name] * 131);
  const wrap = (v) => ((v % N) + N) % N;
  const mul = (x, y, k) => { data[wrap(y) * N + wrap(x)] *= k; };
  const set = (x, y, k) => { data[wrap(y) * N + wrap(x)] = k; };
  const fill = (x, y, w, h, k) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) set(x + i, y + j, k);
  };
  const grain = (amount) => {
    for (let k = 0; k < data.length; k++) data[k] *= 1 + (rng() - 0.5) * amount;
  };
  const blotches = (count, size, lo, hi) => {
    for (let n = 0; n < count; n++) {
      const cx = Math.floor(rng() * N);
      const cy = Math.floor(rng() * N);
      const r = 1 + Math.floor(rng() * size);
      const k = lo + rng() * (hi - lo);
      for (let y = -r; y <= r; y++) {
        for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r && rng() < 0.7) mul(cx + x, cy + y, k);
      }
    }
  };
  const crack = (length, k) => {
    let x = Math.floor(rng() * N);
    let y = Math.floor(rng() * N);
    for (let n = 0; n < length; n++) {
      mul(x, y, k);
      x += rng() < 0.7 ? 1 : 0;
      y += Math.floor(rng() * 3) - 1;
    }
  };
  /** Staggered blocks, `w` by `h` texels, with a mortar line on two sides. */
  const courses = (w, h, mortar, lo, hi) => {
    for (let row = 0; row * h < N; row++) {
      const shift = row % 2 ? w / 2 : 0;
      for (let x = 0; x < N; x += w) {
        const tone = lo + rng() * (hi - lo);
        fill(x + shift, row * h, w, h, tone);
        fill(x + shift, row * h, w, 1, mortar);
        fill(x + shift, row * h, 1, h, mortar);
        for (let i = 1; i < w; i++) mul(x + shift + i, row * h + h - 1, 1.08); // top edge catches light
      }
    }
  };

  if (name === 'brick') {
    courses(8, 4, 1.34, 0.76, 1.12);
    grain(0.16);
    blotches(7, 3, 0.74, 0.9);
  } else if (name === 'concrete') {
    grain(0.14);
    blotches(14, 3, 0.86, 1.1);
    fill(0, 0, N, 1, 0.76);
    fill(0, 0, 1, N, 0.82);
    for (const x of [7, 23]) for (const y of [7, 23]) set(x, y, 0.6);
    for (let n = 0; n < 5; n++) {
      const x = Math.floor(rng() * N);
      for (let y = 0; y < 6 + rng() * 14; y++) mul(x, N - 1 - y, 0.86); // run-off streak
    }
  } else if (name === 'stone') {
    courses(16, 8, 0.66, 0.84, 1.16);
    grain(0.18);
    blotches(8, 3, 0.8, 1.08);
  } else if (name === 'corrugated') {
    for (let x = 0; x < N; x++) fill(x, 0, 1, N, [1.22, 1.08, 0.88, 0.72][x % 4]);
    grain(0.1);
    blotches(9, 4, 0.7, 0.92);
    fill(0, 15, N, 1, 0.62);
  } else if (name === 'planks') {
    for (let y = 0; y < N; y += 8) {
      fill(0, y, N, 8, 0.86 + rng() * 0.3);
      fill(0, y, N, 1, 0.55);
      const joint = Math.floor(rng() * N);
      fill(joint, y, 1, 8, 0.6);
      set(joint + 2, y + 4, 0.5);
      for (let n = 0; n < 5; n++) {
        const x = Math.floor(rng() * N);
        const line = y + 2 + Math.floor(rng() * 5);
        for (let i = 0; i < 4 + rng() * 9; i++) mul(x + i, line, 0.82);
      }
    }
    grain(0.12);
  } else if (name === 'tar') {
    grain(0.34);
    blotches(8, 4, 0.78, 1.14);
    fill(0, 11, N, 1, 0.72);
  } else if (name === 'asphalt') {
    grain(0.3);
    blotches(6, 5, 0.86, 1.08);
    for (let n = 0; n < 40; n++) set(Math.floor(rng() * N), Math.floor(rng() * N), 1.38);
    crack(22, 0.62);
  } else if (name === 'paving') {
    for (let y = 0; y < N; y += 16) {
      for (let x = 0; x < N; x += 16) {
        fill(x, y, 16, 16, 0.9 + rng() * 0.2);
        fill(x, y, 16, 1, 0.64);
        fill(x, y, 1, 16, 0.64);
        fill(x + 1, y + 1, 15, 1, 1.14);
      }
    }
    grain(0.16);
    blotches(11, 2, 0.72, 0.92);
    crack(14, 0.7);
  } else if (name === 'cobble') {
    fill(0, 0, N, N, 0.6);
    for (let row = 0; row < 5; row++) {
      const y = Math.round((row * N) / 5);
      for (let x = row % 2 ? 4 : 0; x < N + (row % 2 ? 4 : 0); x += 8) {
        const tone = 0.84 + rng() * 0.36;
        fill(x + 1, y + 1, 6, 5, tone);
        fill(x + 2, y + 1, 4, 1, tone * 1.16);
        for (const [cx, cy] of [[1, 1], [6, 1], [1, 5], [6, 5]]) set(x + cx, y + cy, 0.74);
      }
    }
    grain(0.18);
  } else if (name === 'plaster') {
    grain(0.1);
    blotches(10, 4, 0.84, 1.08);
    // patches where the render has come away to show brick
    for (let n = 0; n < 2; n++) {
      const x = Math.floor(rng() * N);
      const y = Math.floor(rng() * N);
      for (let row = 0; row < 3; row++) {
        for (let i = 0; i < 9 - row * 2; i++) set(x + i + row, y + row * 3, 1.12);
        for (let i = 0; i < 9 - row * 2; i++) {
          set(x + i + row, y + row * 3 + 1, i % 4 ? 0.68 : 1.12);
          set(x + i + row, y + row * 3 + 2, i % 4 ? 0.68 : 1.12);
        }
      }
    }
    crack(18, 0.72);
  } else if (name === 'turf') {
    grain(0.3);
    blotches(26, 3, 0.8, 1.16);
    for (let n = 0; n < 70; n++) {
      const x = Math.floor(rng() * N);
      const y = Math.floor(rng() * N);
      set(x, y, 1.32);
      set(x, y + 1, 0.72);
    }
  } else if (name === 'dirt') {
    grain(0.24);
    blotches(18, 3, 0.84, 1.14);
    for (let n = 0; n < 22; n++) {
      const x = Math.floor(rng() * N);
      const y = Math.floor(rng() * N);
      fill(x, y, 2, 1, 1.34);
      fill(x, y + 1, 2, 1, 0.7);
    }
  } else if (name === 'gravel') {
    grain(0.2);
    for (let n = 0; n < 130; n++) {
      const x = Math.floor(rng() * N);
      const y = Math.floor(rng() * N);
      fill(x, y, 2, 2, 0.72 + rng() * 0.62);
      fill(x, y + 2, 2, 1, 0.66);
    }
  }
  return data;
}

const cache = new Map();
const field = (name) => {
  if (!cache.has(name)) cache.set(name, paint(name));
  return cache.get(name);
};

const byte = (v) => Math.max(0, Math.min(255, Math.round(v)));

/** A canvas tile: the pattern `name` painted over the colour `hex` ('#rrggbb'). */
export function groundTile(name, hex) {
  const c = document.createElement('canvas');
  c.width = c.height = TILE_PX;
  const g = c.getContext('2d');
  const image = g.createImageData(TILE_PX, TILE_PX);
  const base = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  field(name).forEach((m, k) => {
    for (let n = 0; n < 3; n++) image.data[k * 4 + n] = byte(base[n] * m);
    image.data[k * 4 + 3] = 255;
  });
  g.putImageData(image, 0, 0);
  return c;
}

/** The wall tiles as one array texture, stored linear with 128 meaning x1. */
export function createTileArray() {
  const data = new Uint8Array(TILE_PX * TILE_PX * 4 * TILE_NAMES.length);
  TILE_NAMES.forEach((name, layer) => {
    field(name).forEach((m, k) => {
      const at = (layer * TILE_PX * TILE_PX + k) * 4;
      data[at] = data[at + 1] = data[at + 2] = byte(m * 128);
      data[at + 3] = 255;
    });
  });
  const t = new THREE.DataArrayTexture(data, TILE_PX, TILE_PX, TILE_NAMES.length);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.magFilter = THREE.NearestFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
