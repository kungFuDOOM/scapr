// Every texture in the world is drawn here on a canvas at load time. They are
// small and sampled with hard texel edges, for a chunky, worn look.
import * as THREE from 'three';
import { seeded } from './batch.js';
import { groundTile } from './tiles.js';
import { EW_ROAD, NS_ROAD, PLAZA, PARK, ROCK_GARDEN, FOUNTAIN, SHOPS } from './layout.js';
import { TRAILS } from './districts.js';

export const GROUND_EXTENT = 28; // the painted ground covers +/- this many units
const FONT = '"Arial Narrow", "Roboto Condensed", system-ui, -apple-system, Arial, sans-serif';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function texture(c, { repeat = false, anisotropy = 4, pixel = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (pixel) t.magFilter = THREE.NearestFilter;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

/** Per-pixel brightness noise over a whole canvas, in `block`-pixel squares. */
function grime(g, w, h, rng, amount, block = 2) {
  for (let y = 0; y < h; y += block) {
    for (let x = 0; x < w; x += block) {
      const v = rng() - 0.5;
      g.fillStyle = v > 0 ? `rgba(220,210,185,${v * amount})` : `rgba(18,14,8,${-v * amount * 1.6})`;
      g.fillRect(x, y, block, block);
    }
  }
}

/**
 * Canvas fill patterns made from the ground tiles, 16 px to 2 world units like
 * the walls. `g` must already be scaled to world units at `ppu` pixels each.
 */
export function tilePatterns(g, ppu) {
  const cache = new Map();
  g.imageSmoothingEnabled = false;
  return (name, hex) => {
    const key = `${name}${hex}`;
    if (!cache.has(key)) {
      const p = g.createPattern(groundTile(name, hex), 'repeat');
      p.setTransform(new DOMMatrix().scale(1 / ppu));
      cache.set(key, p);
    }
    return cache.get(key);
  };
}

// ---------------------------------------------------------------- facades

const FACADES = {
  // 90s office block: concrete spandrels, grey-green glass
  facade0: { wall: '#6f716a', glass: ['#34443f', '#3d4c47', '#2c3a37'], frame: '#8c8e85', lit: 0.14, inset: [1, 3, 1, 9], seed: 11 },
  // stained concrete with horizontal bands
  facade1: { wall: '#8d8777', glass: ['#374446', '#415052', '#2e393c'], frame: '#4a4c47', lit: 0.12, inset: [0, 5, 0, 10], seed: 23, detail: 'board' },
  // dirty beige concrete with punched windows
  facade2: { wall: '#8c8070', glass: ['#2f3638', '#394042', '#272d30'], frame: '#a89f8c', lit: 0.17, inset: [7, 7, 7, 8], seed: 37 },
  // grey stone with tall windows
  facade3: { wall: '#88847a', glass: ['#2d383b', '#374245', '#252e31'], frame: '#5d5a52', lit: 0.14, inset: [9, 4, 9, 5], seed: 51, detail: 'stone' },
  // weathered red brick walk-up
  facade4: { wall: '#7f4c3d', glass: ['#2a3033', '#353b3d', '#22282b'], frame: '#a49880', lit: 0.18, inset: [8, 8, 8, 7], seed: 67, detail: 'brick' },
  // raw concrete with long ribbon windows
  facade5: { wall: '#7e7d76', glass: ['#2b3739', '#344043', '#252f31'], frame: '#4b4e4d', lit: 0.12, inset: [0, 10, 0, 9], seed: 71, detail: 'board' },
  // smoked bronze glass
  facade6: { wall: '#46433d', glass: ['#59513f', '#655b46', '#4a4436'], frame: '#7b715c', lit: 0.1, inset: [2, 2, 2, 4], seed: 83 },
  // soot-brown tenement brick with sash windows
  facade7: { wall: '#85705a', glass: ['#2d3234', '#383d3e', '#25292c'], frame: '#b0a690', lit: 0.2, inset: [10, 8, 10, 6], seed: 97, detail: 'brick' },
};

function facadeTextures(style) {
  const CW = 32;
  const CH = 32;
  const [c, g] = canvas(CW * 8, CH * 16);
  const [e, eg] = canvas(CW * 8, CH * 16);
  const rng = seeded(style.seed);
  g.fillStyle = style.wall;
  g.fillRect(0, 0, c.width, c.height);
  eg.fillStyle = '#000';
  eg.fillRect(0, 0, e.width, e.height);
  const [l, t, r, b] = style.inset;
  const brick = style.detail === 'brick';
  if (brick) {
    for (let y = 0; y < c.height; y += 4) {
      for (let x = (y / 4) % 2 ? -4 : 0; x < c.width; x += 8) {
        g.fillStyle = pick(rng, ['rgba(35,15,10,0.3)', 'rgba(215,160,120,0.18)', 'rgba(0,0,0,0)', 'rgba(25,25,20,0.14)']);
        g.fillRect(x, y, 7, 3);
      }
      g.fillStyle = 'rgba(190,178,158,0.28)';
      g.fillRect(0, y + 3, c.width, 1);
      for (let x = (y / 4) % 2 ? 3 : 7; x < c.width; x += 8) g.fillRect(x, y, 1, 3);
    }
  } else if (style.detail === 'stone') {
    for (let y = 0; y < c.height; y += 8) {
      for (let x = (y / 8) % 2 ? -8 : 0; x < c.width; x += 16) {
        g.fillStyle = pick(rng, ['rgba(40,36,28,0.2)', 'rgba(220,212,190,0.12)', 'rgba(0,0,0,0)']);
        g.fillRect(x, y, 16, 8);
        g.fillStyle = 'rgba(35,32,26,0.4)';
        g.fillRect(x, y, 1, 8);
        g.fillRect(x, y + 7, 16, 1);
      }
    }
  } else if (style.detail === 'board') {
    for (let y = 0; y < c.height; y += CH) {
      g.fillStyle = 'rgba(35,32,28,0.45)';
      g.fillRect(0, y, c.width, 2);
      for (let x = 3; x < c.width; x += 8) {
        g.fillStyle = 'rgba(45,40,34,0.14)';
        g.fillRect(x, y + 2, 2, CH - 2);
      }
    }
  }
  grime(g, c.width, c.height, rng, 0.2);
  // soot and rain streaks run down the whole face
  for (let n = 0; n < 90; n++) {
    g.fillStyle = `rgba(24,20,12,${0.08 + rng() * 0.16})`;
    g.fillRect(Math.floor(rng() * c.width), Math.floor(rng() * c.height), 2 + 2 * Math.floor(rng() * 3), 10 + rng() * 46);
  }
  for (let row = 0; row < 16; row++) {
    const busy = rng() < 0.08; // a floor where people are working late
    for (let col = 0; col < 8; col++) {
      const x = col * CW + l;
      const y = row * CH + t;
      const w = CW - l - r;
      const h = CH - t - b;
      g.fillStyle = pick(rng, style.glass);
      g.fillRect(x, y, w, h);
      // a hard-edged patch of reflected sky
      g.fillStyle = 'rgba(170,185,185,0.16)';
      for (let k = 0; k < h; k += 2) g.fillRect(x, y + k, Math.max(0, Math.min(w, w * 0.65 - k)), 2);

      const boarded = brick && rng() < 0.05;
      if (boarded) {
        g.fillStyle = '#6b5840';
        g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(30,22,14,0.6)';
        for (let k = 3; k < h; k += 5) g.fillRect(x, y + k, w, 1);
      } else if (rng() < (busy ? 0.75 : style.lit)) {
        const tone = pick(rng, ['#d9a866', '#cdbd8a', '#b98d58', '#a9b8a8']);
        eg.globalAlpha = 0.45 + rng() * 0.45;
        eg.fillStyle = tone;
        eg.fillRect(x + 2, y + 2, w - 4, h - 4);
        eg.globalAlpha = 0.6;
        eg.fillStyle = '#000';
        if (rng() < 0.5) eg.fillRect(x + 2, y + 2, w - 4, (h - 4) * (0.3 + rng() * 0.4)); // blind
        eg.globalAlpha = 1;
        g.globalAlpha = 0.5;
        g.fillStyle = tone;
        g.fillRect(x + 2, y + 2, w - 4, h - 4);
        g.globalAlpha = 1;
      }
      g.strokeStyle = style.frame;
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = style.frame;
      if (w > 20) g.fillRect(x + w / 2 - 1, y, 2, h);
      else g.fillRect(x, y + Math.floor(h / 2) - 1, w, 2); // sash rail
      g.fillStyle = 'rgba(0,0,0,0.38)';
      g.fillRect(x, y + h, w, 2);
      if (brick || style.detail === 'stone') {
        g.fillStyle = '#9b917c';
        g.fillRect(x - 2, y - 3, w + 4, 3); // lintel
        g.fillRect(x - 1, y + h, w + 2, 2); // sill
        if (rng() < 0.09) { // a window air conditioner, and its rust run
          g.fillStyle = '#9a9b94';
          g.fillRect(x + 2, y + h - 6, w - 4, 8);
          g.fillStyle = '#4b4d4a';
          for (let k = x + 4; k < x + w - 4; k += 3) g.fillRect(k, y + h - 5, 1, 5);
          g.fillStyle = 'rgba(110,60,25,0.4)';
          g.fillRect(x + 5, y + h + 2, 3, 6);
        }
      }
    }
  }
  return { map: texture(c, { repeat: true }), glow: texture(e, { repeat: true }) };
}

// ---------------------------------------------------------------- shops

function interior(id) {
  const [c, g] = canvas(512, 256);
  const rng = seeded(id.length * 97 + id.charCodeAt(0));
  const themes = {
    coffee: ['#b99a6c', '#77563c', '#372a22'],
    tech: ['#9fb1aa', '#5b7470', '#222c2e'],
    bank: ['#b8ad8e', '#7f735a', '#34322d'],
    gym: ['#b39c77', '#74553f', '#2a2723'],
  };
  const [top, mid, dark] = themes[id];
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, top);
  bg.addColorStop(0.65, mid);
  bg.addColorStop(1, dark);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);
  const rect = (x, y, w, h, fill) => {
    g.fillStyle = fill;
    g.fillRect(x, y, w, h);
  };
  const dot = (x, y, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  rect(0, 214, 512, 42, 'rgba(16,14,10,0.6)');

  if (id === 'coffee') {
    for (const x of [90, 210, 330, 440]) {
      rect(x - 2, 0, 4, 52, '#2e231b');
      rect(x - 18, 50, 36, 16, '#38443c');
      dot(x, 70, 8, '#e8d6a8');
    }
    for (const y of [104, 134]) {
      rect(36, y, 190, 6, '#4a3425');
      for (let x = 44; x < 216; x += 19) rect(x, y - 17, 11, 17, pick(rng, ['#b3a78c', '#8d5844', '#46605a', '#665040']));
    }
    rect(20, 165, 300, 60, '#49362a');
    rect(14, 158, 312, 10, '#9d845f');
    rect(250, 122, 54, 38, '#2a2c2e');
    for (const x of [350, 420]) {
      dot(x + 20, 146, 15, '#2c2320');
      rect(x, 158, 40, 52, '#2c2320');
      rect(x - 4, 188, 52, 6, '#9d845f');
    }
  } else if (id === 'tech') {
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 5; k++) {
        const x = 26 + k * 98;
        const y = 36 + row * 70;
        rect(x, y, 70, 50, '#a8a692'); // beige CRT casing
        rect(x + 8, y + 6, 54, 34, pick(rng, ['#3f6a5c', '#42586e', '#1f2b28']));
        rect(x + 24, y + 50, 22, 8, '#77766a');
      }
    }
    for (const x of [40, 210, 380]) {
      rect(x, 176, 100, 10, '#8c8a7c');
      rect(x + 12, 186, 8, 34, '#2a2e30');
      rect(x + 80, 186, 8, 34, '#2a2e30');
      for (const dx of [18, 44, 70]) rect(x + dx, 156, 13, 20, '#2f3436');
    }
  } else if (id === 'bank') {
    for (const x of [30, 150, 340, 462]) {
      rect(x, 20, 24, 196, '#a69c83');
      rect(x - 6, 14, 36, 12, '#c0b69a');
    }
    dot(256, 82, 40, '#8a7144');
    dot(256, 82, 31, '#c9bd9b');
    g.strokeStyle = '#35332e';
    g.lineWidth = 6;
    g.beginPath();
    g.moveTo(256, 82);
    g.lineTo(256, 60);
    g.moveTo(256, 82);
    g.lineTo(273, 90);
    g.stroke();
    rect(60, 150, 392, 66, '#3f362c');
    rect(54, 143, 404, 10, '#8f7c5a');
    for (let x = 70; x < 450; x += 16) rect(x, 100, 4, 44, '#54503f'); // teller bars
  } else {
    rect(0, 30, 512, 8, '#8f6034');
    for (const x of [60, 200]) {
      g.strokeStyle = '#201e1c';
      g.lineWidth = 10;
      g.beginPath();
      g.moveTo(x, 214);
      g.lineTo(x + 70, 205);
      g.lineTo(x + 92, 118);
      g.lineTo(x + 66, 112);
      g.stroke();
      dot(x + 34, 118, 13, '#201e1c');
      rect(x + 26, 130, 18, 46, '#201e1c');
      rect(x + 12, 168, 14, 38, '#201e1c');
      rect(x + 42, 165, 14, 34, '#201e1c');
    }
    for (const y of [120, 160]) {
      rect(340, y + 16, 150, 6, '#3b3430');
      for (let x = 348; x < 480; x += 34) {
        rect(x, y, 8, 18, '#201e1c');
        rect(x + 18, y, 8, 18, '#201e1c');
        rect(x + 6, y + 7, 14, 4, '#8e8b82');
      }
    }
  }
  // shrunk, then dirtied: soft shapes become big hard texels
  const [small, s] = canvas(128, 64);
  s.drawImage(c, 0, 0, 128, 64);
  s.fillStyle = 'rgba(22,22,16,0.22)';
  s.fillRect(0, 0, 128, 64);
  grime(s, 128, 64, rng, 0.2, 1);
  s.fillStyle = 'rgba(200,205,195,0.09)';
  for (const x of [18, 76]) {
    for (let y = 0; y < 64; y += 2) s.fillRect(x + (64 - y) / 2, y, 8, 2);
  }
  return texture(small);
}

// Painted boards: [text, board, lettering, icon].
const SIGNS = {
  coffee: ['COFFEE', '#5a3a2a', '#d8c49a', 'cup'],
  tech: ['TECH LAB', '#2f4246', '#c3cdbd', 'chip'],
  bank: ['BANK', '#4a463c', '#cdb77e', 'columns'],
  gym: ['GYM', '#2d2b28', '#c9923c', 'dumbbell'],
  cashcorner: ['CASH CORNER', '#33463a', '#c9c9a0', 'chart'],
  exchange: ['THE EXCHANGE', '#2b3a44', '#b9c9c9', 'chart'],
  bait: ['BAIT & LINE', '#34525a', '#d3c8a8', 'fish'],
  millpark: ['MILL PARK', '#3d4a2c', '#cfc59a', 'leaf'],
  quarry: ['QUARRY YARD', '#8a6a28', '#26221c', 'peak'],
};

function drawIcon(g, icon, x, y) {
  g.beginPath();
  if (icon === 'chart') {
    g.moveTo(x - 32, y + 24);
    g.lineTo(x - 12, y + 2);
    g.lineTo(x + 4, y + 12);
    g.lineTo(x + 30, y - 22);
    g.moveTo(x + 12, y - 24);
    g.lineTo(x + 31, y - 23);
    g.lineTo(x + 30, y - 4);
  } else if (icon === 'fish') {
    g.moveTo(x - 28, y);
    g.quadraticCurveTo(x - 4, y - 30, x + 18, y);
    g.quadraticCurveTo(x - 4, y + 30, x - 28, y);
    g.moveTo(x + 18, y);
    g.lineTo(x + 34, y - 16);
    g.lineTo(x + 34, y + 16);
    g.closePath();
  } else if (icon === 'leaf') {
    g.moveTo(x - 26, y + 26);
    g.quadraticCurveTo(x - 30, y - 28, x + 28, y - 28);
    g.quadraticCurveTo(x + 28, y + 28, x - 26, y + 26);
    g.lineTo(x + 8, y - 8);
  } else if (icon === 'peak') {
    g.moveTo(x - 34, y + 24);
    g.lineTo(x - 10, y - 22);
    g.lineTo(x + 4, y + 2);
    g.lineTo(x + 14, y - 10);
    g.lineTo(x + 34, y + 24);
    g.closePath();
  } else if (icon === 'cup') {
    g.moveTo(x - 24, y - 8);
    g.lineTo(x - 18, y + 24);
    g.lineTo(x + 12, y + 24);
    g.lineTo(x + 18, y - 8);
    g.closePath();
    g.moveTo(x + 17, y - 1);
    g.arc(x + 19, y + 6, 10, -1.4, 1.6);
    for (const dx of [-12, 4]) {
      g.moveTo(x + dx, y - 17);
      g.bezierCurveTo(x + dx + 9, y - 23, x + dx - 8, y - 28, x + dx + 2, y - 36);
    }
  } else if (icon === 'chip') {
    g.rect(x - 22, y - 22, 44, 44);
    g.rect(x - 9, y - 9, 18, 18);
    for (const d of [-12, 0, 12]) {
      g.moveTo(x + d, y - 22);
      g.lineTo(x + d, y - 34);
      g.moveTo(x + d, y + 22);
      g.lineTo(x + d, y + 34);
      g.moveTo(x - 22, y + d);
      g.lineTo(x - 34, y + d);
      g.moveTo(x + 22, y + d);
      g.lineTo(x + 34, y + d);
    }
  } else if (icon === 'columns') {
    g.moveTo(x - 32, y - 12);
    g.lineTo(x, y - 32);
    g.lineTo(x + 32, y - 12);
    g.closePath();
    for (const d of [-20, 0, 20]) {
      g.moveTo(x + d, y - 3);
      g.lineTo(x + d, y + 18);
    }
    g.moveTo(x - 32, y + 28);
    g.lineTo(x + 32, y + 28);
  } else {
    g.moveTo(x - 18, y);
    g.lineTo(x + 18, y);
    g.rect(x - 30, y - 24, 12, 48);
    g.rect(x + 18, y - 24, 12, 48);
    g.moveTo(x - 38, y - 12);
    g.lineTo(x - 38, y + 12);
    g.moveTo(x + 38, y - 12);
    g.lineTo(x + 38, y + 12);
  }
  g.stroke();
}

/** Flaked paint, rust runs and dirt over a finished board. */
function wear(g, w, h, rng, under) {
  grime(g, w, h, rng, 0.22, 2);
  g.fillStyle = under;
  for (let n = 0; n < (w * h) / 700; n++) g.fillRect(rng() * w, rng() * h, 2 + rng() * 4, 2);
  for (let n = 0; n < w / 36; n++) {
    g.fillStyle = 'rgba(96,52,22,0.32)';
    g.fillRect(rng() * w, 0, 2, 8 + rng() * h * 0.7);
  }
}

function sign(id) {
  const [text, board, ink, icon] = SIGNS[id];
  const [c, g] = canvas(256, 64);
  const rng = seeded(id.length * 53 + id.charCodeAt(1));
  g.fillStyle = board;
  g.fillRect(0, 0, 256, 64);
  g.strokeStyle = ink;
  g.lineWidth = 2;
  g.strokeRect(4, 4, 248, 56);
  g.font = `900 34px ${FONT}`;
  g.textBaseline = 'middle';
  const width = Math.min(184, g.measureText(text).width);
  const left = (256 - (width + 46)) / 2;
  g.save();
  g.translate(left + 16, 33);
  g.scale(0.48, 0.48);
  g.lineWidth = 8;
  drawIcon(g, icon, 0, 0);
  g.restore();
  g.fillStyle = 'rgba(0,0,0,0.5)';
  g.fillText(text, left + 48, 36, 184);
  g.fillStyle = ink;
  g.fillText(text, left + 46, 34, 184);
  wear(g, 256, 64, rng, board);
  return texture(c);
}

export const TRADE_SIGNS = [
  ['PAWN & LOAN', '#6b3c2c', '#d9c690'], ['NOODLE HOUSE', '#3a4636', '#d2cba6'],
  ['KEYS CUT', '#8d742f', '#25211a'], ['LAUNDRY', '#3c5058', '#d4d6c8'],
  ['HARDWARE', '#4a443c', '#cf9a55'], ['VIDEO RENTAL', '#33334a', '#c9b95e'],
  ['PHONE REPAIR', '#a29a84', '#3a342c'], ['GROCERY', '#55402c', '#d8cdaa'],
];

/** All the small painted shop signs on one sheet, a row each, to share a material. */
function tradeSigns() {
  const [c, g] = canvas(128, 32 * TRADE_SIGNS.length);
  const rng = seeded(61);
  TRADE_SIGNS.forEach(([text, board, ink], k) => {
    const y = k * 32;
    g.save();
    g.beginPath();
    g.rect(0, y, 128, 32);
    g.clip();
    g.translate(0, y);
    g.fillStyle = board;
    g.fillRect(0, 0, 128, 32);
    g.fillStyle = ink;
    g.fillRect(3, 3, 122, 1);
    g.fillRect(3, 28, 122, 1);
    g.font = `900 17px ${FONT}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 64, 16, 116);
    wear(g, 128, 32, rng, board);
    g.restore();
  });
  return texture(c);
}

function billboard() {
  const [c, g] = canvas(256, 128);
  g.fillStyle = '#44514c';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#8c6f3c';
  g.fillRect(0, 88, 256, 40);
  g.fillStyle = '#2b302e';
  [[0, 30], [26, 46], [52, 22], [150, 19], [196, 52], [225, 37]].forEach(([x, h]) => g.fillRect(x, 88 - h, 23, h));
  g.fillStyle = '#ddd2b0';
  g.textAlign = 'center';
  g.font = `900 52px ${FONT}`;
  g.fillText('SCAPER', 128, 64, 220); // max width keeps wide fallback fonts unclipped
  g.fillStyle = '#201c14';
  g.font = `700 15px ${FONT}`;
  g.fillText('city life, one tap at a time', 128, 110, 226);
  wear(g, 256, 128, seeded(5), '#b4ab92');
  return texture(c);
}

function busAd() {
  const [c, g] = canvas(64, 96);
  g.fillStyle = '#3d565a';
  g.fillRect(0, 0, 64, 96);
  g.fillStyle = '#b59a5e';
  g.fillRect(16, 20, 32, 32);
  g.fillStyle = '#e2dcc6';
  g.textAlign = 'center';
  g.font = `900 17px ${FONT}`;
  g.fillText('BUS 7', 32, 72);
  g.font = `700 9px ${FONT}`;
  g.fillText('PARK LOOP', 32, 86);
  wear(g, 64, 96, seeded(7), '#2c3a3c');
  return texture(c);
}

// ---------------------------------------------------------------- tickers

// Invented listings, matching the placeholder market panel.
const QUOTES = [
  ['LUMN', '84.20', 1.4], ['BREW', '23.75', -0.6], ['VOLT', '141.60', 2.1], ['PIXC', '6.318', -3.2],
  ['MOSS', '0.482', 5.7], ['KITE', '58.04', 0.3], ['DOCK', '12.90', -1.1], ['QRRY', '33.45', 0.9],
];
const quoteColor = (change) => (change < 0 ? '#e07a52' : '#8fc98a');
const quoteText = (change) => `${change < 0 ? '▼' : '▲'}${Math.abs(change).toFixed(1)}%`;

/** The large board: a static table with little price lines. */
function marketBoard() {
  const [c, g] = canvas(512, 320);
  g.fillStyle = '#10130f';
  g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#d9a648';
  g.font = `800 30px ${FONT}`;
  g.textBaseline = 'middle';
  g.fillText('MARKET BOARD', 20, 28, 330);
  g.font = `700 15px ${FONT}`;
  g.fillStyle = '#8f9486';
  g.textAlign = 'right';
  g.fillText('PLAY MONEY', 494, 29, 120);
  const rng = seeded(77);
  QUOTES.forEach(([symbol, price, change], k) => {
    const y = 72 + k * 31;
    g.fillStyle = k % 2 ? '#171c16' : '#1e241c';
    g.fillRect(10, y - 14, 492, 29);
    g.textAlign = 'left';
    g.font = `800 21px ${FONT}`;
    g.fillStyle = '#d8d6c4';
    g.fillText(symbol, 22, y, 90);
    g.fillText(price, 134, y, 90);
    g.fillStyle = g.strokeStyle = quoteColor(change);
    g.fillText(quoteText(change), 250, y, 100);
    g.lineWidth = 2;
    g.beginPath();
    for (let n = 0; n <= 10; n++) {
      const py = y + 8 - (n / 10) * (change < 0 ? -12 : 12) - (change < 0 ? 14 : 0) + (rng() - 0.5) * 9;
      if (n) g.lineTo(380 + n * 11, py);
      else g.moveTo(380, py);
    }
    g.stroke();
  });
  return texture(c);
}

/** One strip of quotes; the material scrolls it sideways. */
function tickerTape() {
  const [c, g] = canvas(1024, 64);
  g.fillStyle = '#0d100c';
  g.fillRect(0, 0, 1024, 64);
  g.font = `800 28px ${FONT}`;
  g.textBaseline = 'middle';
  QUOTES.slice(0, 5).forEach(([symbol, price, change], k) => {
    const x = k * 205 + 10;
    g.fillStyle = '#d8d6c4';
    g.fillText(symbol, x, 22, 90);
    g.fillStyle = quoteColor(change);
    g.fillText(quoteText(change), x + 94, 22, 95);
    g.fillStyle = '#8f9486';
    g.fillText(price, x, 50, 150);
  });
  return texture(c, { repeat: true });
}

// ---------------------------------------------------------------- effects

/** Soft radial falloff, white in the middle. */
function radial(size = 128) {
  const [c, g] = canvas(size, size);
  const r = size / 2;
  const grad = g.createRadialGradient(r, r, 0, r, r, r);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.55, 'rgba(255,255,255,0.4)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return texture(c, { pixel: false });
}

/** Rounded-rectangle softness, used for contact shadows under boxes. */
function softRect() {
  const [c, g] = canvas(128, 128);
  g.shadowColor = '#fff';
  g.shadowBlur = 22;
  g.shadowOffsetX = 1000;
  g.fillStyle = '#fff';
  g.beginPath();
  g.roundRect(-1000 + 22, 22, 84, 84, 12);
  g.fill();
  return texture(c, { pixel: false });
}

// ---------------------------------------------------------------- ground

/** Downtown's painted ground, `ppu` canvas pixels to the world unit. */
export function groundTexture(ppu, anisotropy) {
  const E = GROUND_EXTENT;
  const [c, g] = canvas(E * 2 * ppu, E * 2 * ppu);
  const rng = seeded(404);
  g.scale(ppu, ppu);
  g.translate(E, E); // draw in world units from here on
  const tile = tilePatterns(g, ppu);
  const rect = (x0, z0, x1, z1, fill) => {
    g.fillStyle = fill;
    g.fillRect(x0, z0, x1 - x0, z1 - z0);
  };
  const speckle = (x0, z0, x1, z1, count, colors, min, max) => {
    for (let k = 0; k < count; k++) {
      const s = min + rng() * (max - min);
      g.fillStyle = pick(rng, colors);
      g.fillRect(x0 + rng() * (x1 - x0 - s), z0 + rng() * (z1 - z0 - s), s, s);
    }
  };
  /** Irregular stains: clumps of small squares. */
  const stains = (x0, z0, x1, z1, count, color, reach) => {
    for (let n = 0; n < count; n++) {
      const x = x0 + rng() * (x1 - x0);
      const z = z0 + rng() * (z1 - z0);
      speckle(x - reach, z - reach, x + reach, z + reach, 14, [color], 0.12, reach * 0.8);
    }
  };

  // Dirty slab paving everywhere, then paint over it.
  rect(-E, -E, E, E, tile('paving', '#7c7970'));
  stains(-E, -E, E, E, 90, 'rgba(45,38,25,0.1)', 0.8);
  speckle(-E, -E, E, E, 700, ['#4b4a44', '#9a9585', '#6a5a3c'], 0.06, 0.13); // litter and gum

  // Back alleys behind the shops.
  rect(-20, -15, -11, -13, tile('asphalt', '#55534b'));
  rect(-1, -15, 20, -13, tile('asphalt', '#55534b'));
  stains(-1, -15, 20, -13, 16, 'rgba(20,18,12,0.2)', 0.5);

  // Plaza: municipal brick pavers, cracked and badly patched.
  const plazaW = PLAZA.x1 - PLAZA.x0;
  const plazaD = PLAZA.z1 - PLAZA.z0;
  rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, tile('cobble', '#7a5e4e'));
  // repairs in whatever was on the lorry
  for (const [x, z, w, d, name, hex] of [
    [0.4, 3.1, 2.2, 1.4, 'concrete', '#77756d'], [5.8, 2.6, 1.3, 2.1, 'paving', '#6e6a62'], [3.1, 7.6, 2.8, 1.1, 'asphalt', '#4c4a43'],
    [7.9, 4.4, 1.5, 1.2, 'cobble', '#665f56'], [0.1, 6.4, 1.1, 1.7, 'cobble', '#6b4b40'], [5.2, 5.5, 0.9, 0.9, 'concrete', '#84817a'],
  ]) rect(x, z, x + w, z + d, tile(name, hex));
  // kerb stones round the edge, some lost
  const kerb = (x0, z0, x1, z1) => { if (rng() > 0.18) rect(x0, z0, x1, z1, tile('stone', '#858074')); };
  for (let x = PLAZA.x0; x < PLAZA.x1 - 0.5; x += 1) {
    for (const z of [PLAZA.z0, PLAZA.z1 - 0.35]) kerb(x + 0.04, z, x + 0.96, z + 0.35);
  }
  for (let z = PLAZA.z0 + 0.35; z < PLAZA.z1 - 1; z += 1) {
    for (const x of [PLAZA.x0, PLAZA.x1 - 0.35]) kerb(x, z + 0.04, x + 0.35, z + 0.96);
  }
  // cracks wandering across the pavers
  g.strokeStyle = 'rgba(28,22,16,0.7)';
  g.lineWidth = 0.07;
  for (let n = 0; n < 16; n++) {
    let x = PLAZA.x0 + 0.5 + rng() * (plazaW - 1);
    let z = PLAZA.z0 + 0.5 + rng() * (plazaD - 1);
    let a = rng() * Math.PI * 2;
    g.beginPath();
    g.moveTo(x, z);
    for (let k = 0; k < 5; k++) {
      a += (rng() - 0.5) * 1.5;
      x = Math.min(PLAZA.x1, Math.max(PLAZA.x0, x + Math.cos(a) * 0.36));
      z = Math.min(PLAZA.z1, Math.max(PLAZA.z0, z + Math.sin(a) * 0.36));
      g.lineTo(x, z);
    }
    g.stroke();
  }
  // drain covers
  for (const [x, z] of [[4.4, 3.6], [1.6, 8.4]]) {
    rect(x, z, x + 0.8, z + 0.8, '#383731');
    for (let k = 0.12; k < 0.7; k += 0.18) rect(x + 0.1, z + k, x + 0.7, z + k + 0.07, '#6a675d');
  }
  stains(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, 30, 'rgba(35,28,18,0.17)', 0.6);
  speckle(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, 110, ['#3f3e38', '#a29c8a', '#6a5a3c'], 0.05, 0.12);

  // City turf: patchy, mossy, worn through to dirt.
  const turf = (x0, z0, x1, z1) => {
    rect(x0, z0, x1, z1, tile('turf', '#55603b'));
    stains(x0 + 1, z0 + 1, x1 - 1, z1 - 1, Math.round(((x1 - x0) * (z1 - z0)) / 14), 'rgba(116,92,60,0.5)', 0.8);
    stains(x0 + 1, z0 + 1, x1 - 1, z1 - 1, Math.round(((x1 - x0) * (z1 - z0)) / 22), 'rgba(38,52,28,0.42)', 0.9);
    g.strokeStyle = tile('concrete', '#85827a');
    g.lineWidth = 0.25;
    g.strokeRect(x0 + 0.125, z0 + 0.125, x1 - x0 - 0.25, z1 - z0 - 0.25);
  };
  turf(PARK.x0, PARK.z0, E + 1, E + 1);
  turf(-E - 1, ROCK_GARDEN.z0, ROCK_GARDEN.x1, E + 1);

  // Gravel bed for the rocks.
  g.beginPath();
  g.roundRect(-19.3, 10.4, 8, 9.2, 2.4);
  g.fillStyle = tile('gravel', '#7b7468');
  g.fill();

  // Packed-dirt paths to the fountain.
  const path = (points) => {
    g.lineCap = g.lineJoin = 'round';
    for (const [width, stroke] of [[1.95, tile('gravel', '#61563f')], [1.6, tile('dirt', '#84735a')]]) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...points[0]);
      points.slice(1).forEach((p) => g.lineTo(...p));
      g.stroke();
    }
  };
  TRAILS.downtown.forEach(({ points }) => path(points));
  g.fillStyle = tile('cobble', '#77736a');
  g.beginPath();
  g.arc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 1, 0, Math.PI * 2);
  g.fill();

  // Roads.
  const { z0, z1 } = EW_ROAD;
  const { x0, x1 } = NS_ROAD;
  const asphalt = tile('asphalt', '#474640');
  rect(-E, z0, E, z1, asphalt);
  rect(x0, -E, x1, E, asphalt);
  // patched repairs and tyre-darkened lanes
  rect(8, -5.2, 11.5, -3.4, tile('asphalt', '#3a3a36'));
  rect(-7.8, 13, -6, 17.5, tile('asphalt', '#535049'));
  for (const d of [-2.2, -1, 1, 2.2]) {
    rect(-E, (z0 + z1) / 2 + d - 0.2, E, (z0 + z1) / 2 + d + 0.2, 'rgba(15,14,10,0.14)');
    rect((x0 + x1) / 2 + d - 0.2, -E, (x0 + x1) / 2 + d + 0.2, E, 'rgba(15,14,10,0.14)');
  }
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  const paint = '#aaa696';
  const clearOfX = (v) => v + 1.9 < x0 - 2.6 || v > x1 + 2.6;
  const clearOfZ = (v) => v + 1.9 < z0 - 2.6 || v > z1 + 2.6;
  for (let v = -E; v < E; v += 1.9) {
    if (clearOfX(v)) rect(v, mz - 0.0625, v + 1.0625, mz + 0.0625, '#a2873f');
    if (clearOfZ(v)) rect(mx - 0.0625, v, mx + 0.0625, v + 1.0625, '#a2873f');
  }
  // zebra crossings and stop lines
  const crossings = [];
  for (const x of [x0 - 1.85, x1 + 0.25]) {
    for (let z = z0 + 0.25; z < z1 - 0.3; z += 0.78) crossings.push([x, z, x + 1.6, z + 0.42]);
  }
  for (const z of [z0 - 1.85, z1 + 0.25]) {
    for (let x = x0 + 0.25; x < x1 - 0.3; x += 0.78) crossings.push([x, z, x + 0.42, z + 1.6]);
  }
  crossings.push([x0 - 2.45, mz, x0 - 2.2, z1 - 1.4], [x1 + 2.2, z0 + 1.4, x1 + 2.45, mz],
    [x0 + 1.4, z0 - 2.45, mx, z0 - 2.2], [mx, z1 + 2.2, x1 - 1.4, z1 + 2.45]);
  for (const [a, b, d, e] of crossings) {
    rect(a, b, d, e, paint);
    speckle(a, b, d, e, 9, ['#4a4943', '#5c5a52'], 0.07, 0.16); // paint worn through
  }
  stains(-E, z0 + 0.5, E, z1 - 0.5, 34, 'rgba(12,11,8,0.2)', 0.4);
  stains(x0 + 0.5, -E, x1 - 0.5, E, 34, 'rgba(12,11,8,0.2)', 0.4);
  // manholes and drains
  const manhole = (x, z) => {
    for (const [r, fill] of [[0.46, '#24231f'], [0.38, '#5d574c'], [0.3, '#454137']]) {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.fill();
    }
    for (const d of [-0.1875, 0, 0.1875]) rect(x - 0.25, z + d - 0.03, x + 0.25, z + d + 0.03, '#716a5b');
  };
  [[2.6, -2.4], [-14.5, -3.9], [-6.8, 5.5], [-5.1, -12], [13.2, -3.8], [-5.2, -1.8]].forEach(([x, z]) => manhole(x, z));
  for (const x of [0.625, 9, 17.25, -13.5]) {
    for (const z of [z0 + 0.0625, z1 - 0.3125]) {
      rect(x, z, x + 0.8125, z + 0.25, '#1f1e1b');
      for (let k = 0.125; k < 0.8; k += 0.1875) rect(x + k, z + 0.0625, x + k + 0.0625, z + 0.1875, '#656052');
    }
  }

  // A little light spill in front of each shop window.
  for (const s of SHOPS) {
    const x = s.x0 + s.w / 2;
    const z = s.z0 + s.d - 0.2;
    const grad = g.createRadialGradient(x, z, 0.2, x, z, s.w * 0.55);
    grad.addColorStop(0, 'rgba(205,160,95,0.28)');
    grad.addColorStop(1, 'rgba(205,160,95,0)');
    rect(x - s.w, z, x + s.w, z + 2, grad);
  }
  return texture(c, { anisotropy });
}

export function createTextures() {
  const facades = Object.fromEntries(Object.entries(FACADES).map(([k, v]) => [k, facadeTextures(v)]));
  const shops = Object.fromEntries(SHOPS.map((s) => [s.id, interior(s.id)]));
  const signs = Object.fromEntries(Object.keys(SIGNS).map((id) => [id, sign(id)]));
  signs.trade = tradeSigns();
  signs.billboard = billboard();
  signs.bus = busAd();
  signs.board = marketBoard();
  signs.tape = tickerTape();
  return { facades, shops, signs, radial: radial(), soft: softRect() };
}
