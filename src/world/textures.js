// Every texture in the world is drawn here on a canvas at load time.
import * as THREE from 'three';
import { seeded } from './batch.js';
import { EW_ROAD, NS_ROAD, PLAZA, PARK, ROCK_GARDEN, FOUNTAIN, SHOPS } from './layout.js';
import { TRAILS } from './districts.js';

export const GROUND_EXTENT = 28; // the painted ground covers +/- this many units
const FONT = '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export function texture(c, { repeat = false, anisotropy = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropy;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const pick = (rng, list) => list[Math.floor(rng() * list.length)];

// ---------------------------------------------------------------- facades

const FACADES = {
  // navy curtain wall
  facade0: { wall: '#2a3a55', glass: ['#35527a', '#2c466b', '#41618a'], frame: '#7f96ae', lit: 0.3, inset: [1, 2, 1, 5], seed: 11 },
  // teal glass with horizontal bands
  facade1: { wall: '#c9cbc6', glass: ['#2e6f78', '#357d84', '#285f6c'], frame: '#1d434c', lit: 0.26, inset: [0, 3, 0, 9], seed: 23 },
  // warm concrete with punched windows
  facade2: { wall: '#bfa393', glass: ['#38445c', '#2f3b52', '#46516a'], frame: '#efe1d0', lit: 0.34, inset: [7, 6, 7, 6], seed: 37 },
  // pale stone with tall windows
  facade3: { wall: '#d2c3ac', glass: ['#33485a', '#3c5568', '#2b3d4e'], frame: '#8d7f6c', lit: 0.3, inset: [9, 3, 9, 4], seed: 51 },
  // red brick walk-up with stone lintels
  facade4: { wall: '#a8604e', glass: ['#2f3a50', '#3a465e', '#283246'], frame: '#ecdcc8', lit: 0.36, inset: [8, 7, 8, 6], seed: 67, detail: 'brick' },
  // raw concrete with long ribbon windows
  facade5: { wall: '#aaa8a6', glass: ['#2b3b46', '#344653', '#25323d'], frame: '#4d5258', lit: 0.24, inset: [0, 9, 0, 8], seed: 71, detail: 'board' },
  // dark bronze glass
  facade6: { wall: '#3b2f33', glass: ['#7a5a48', '#8b6a50', '#654a42'], frame: '#d3ad77', lit: 0.2, inset: [2, 1, 2, 2], seed: 83 },
  // painted stucco with shutters
  facade7: { wall: '#eaded2', glass: ['#3a4a60', '#46586f', '#31405a'], frame: '#fdf6ea', lit: 0.3, inset: [10, 7, 10, 5], seed: 97, detail: 'shutter' },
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
  if (style.detail === 'brick') {
    for (let y = 0; y < c.height; y += 4) {
      for (let x = (y / 4) % 2 ? -4 : 0; x < c.width; x += 8) {
        g.fillStyle = pick(rng, ['rgba(60,20,20,0.22)', 'rgba(255,190,150,0.14)', 'rgba(0,0,0,0)']);
        g.fillRect(x, y, 7, 3);
      }
      g.fillStyle = 'rgba(235,215,200,0.22)';
      g.fillRect(0, y + 3, c.width, 1);
    }
  } else if (style.detail === 'board') {
    for (let y = 0; y < c.height; y += CH) {
      g.fillStyle = 'rgba(60,55,60,0.35)';
      g.fillRect(0, y, c.width, 2);
      for (let x = 3; x < c.width; x += 7) {
        g.fillStyle = 'rgba(70,65,70,0.12)';
        g.fillRect(x, y + 2, 2, CH - 2);
      }
    }
  }
  for (let row = 0; row < 16; row++) {
    const busy = rng() < 0.12; // a floor where people are working late
    let run = null;
    for (let col = 0; col < 8; col++) {
      const x = col * CW + l;
      const y = row * CH + t;
      const w = CW - l - r;
      const h = CH - t - b;
      g.fillStyle = pick(rng, style.glass);
      g.fillRect(x, y, w, h);
      const shine = g.createLinearGradient(x, y, x + w, y + h);
      shine.addColorStop(0, 'rgba(255,214,180,0.22)');
      shine.addColorStop(0.5, 'rgba(255,214,180,0)');
      g.fillStyle = shine;
      g.fillRect(x, y, w, h);
      g.strokeStyle = style.frame;
      g.lineWidth = 2;
      g.strokeRect(x + 1, y + 1, w - 2, h - 2);
      g.fillStyle = 'rgba(0,0,0,0.18)';
      g.fillRect(x, y + h, w, 2);

      const lit = rng() < (busy ? 0.85 : style.lit);
      if (lit) {
        const tone = run && rng() < 0.6 ? run : pick(rng, ['#ffc27a', '#ffd9a0', '#ffb063', '#ffe8c4', '#9fd6ff', '#c4e8ff']);
        run = tone;
        eg.globalAlpha = 0.5 + rng() * 0.5;
        eg.fillStyle = tone;
        eg.fillRect(x + 2, y + 2, w - 4, h - 4);
        eg.globalAlpha = 0.45;
        eg.fillStyle = '#000';
        if (rng() < 0.4) eg.fillRect(x + 2, y + 2, w - 4, (h - 4) * (0.3 + rng() * 0.3)); // blind
        if (rng() < 0.3) eg.fillRect(x + 4 + rng() * (w - 14), y + h * 0.55, 6, h * 0.4); // someone, or a plant
        eg.globalAlpha = 1;
        g.globalAlpha = 0.5;
        g.fillStyle = tone;
        g.fillRect(x + 2, y + 2, w - 4, h - 4);
        g.globalAlpha = 1;
      } else run = null;
      g.fillStyle = style.frame;
      if (w > 20 || style.detail === 'shutter') g.fillRect(x + w / 2 - 1, y, 2, h);
      if (style.detail === 'brick') {
        g.fillRect(x - 2, y - 3, w + 4, 3); // lintel
        g.fillRect(x - 1, y + h, w + 2, 2); // sill
      } else if (style.detail === 'shutter') {
        g.fillStyle = col % 3 ? '#5f938c' : '#4f847f';
        for (const sx of [x - 6, x + w + 1]) g.fillRect(sx, y, 5, h);
        g.fillStyle = '#c9b6a6';
        g.fillRect(x - 6, y + h, w + 12, 2);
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
    coffee: ['#ffdca8', '#c9784a', '#5a3328'],
    tech: ['#d6f4ff', '#5aa9c4', '#1e3350'],
    bank: ['#fff0cf', '#c9ab7c', '#4a4258'],
    gym: ['#ffe3b5', '#b5674a', '#2c2a3a'],
  };
  const [top, mid, dark] = themes[id];
  const bg = g.createLinearGradient(0, 0, 0, 256);
  bg.addColorStop(0, top);
  bg.addColorStop(0.65, mid);
  bg.addColorStop(1, dark);
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);
  const rect = (x, y, w, h, fill, r = 0) => {
    g.fillStyle = fill;
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
  };
  const dot = (x, y, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  rect(0, 214, 512, 42, 'rgba(20,14,24,0.55)');

  if (id === 'coffee') {
    for (const x of [90, 210, 330, 440]) {
      rect(x - 1, 0, 3, 52, '#4a2c22');
      rect(x - 18, 50, 36, 16, '#2f5d5a', 8);
      dot(x, 70, 8, '#fff6d8');
    }
    for (const y of [104, 134]) {
      rect(36, y, 190, 5, '#6a3f2e');
      for (let x = 44; x < 216; x += 19) rect(x, y - 17, 11, 17, pick(rng, ['#f6ead8', '#e07a5f', '#2f6f73', '#8a5a44']), 2);
    }
    rect(20, 165, 300, 60, '#5a3328', 4);
    rect(14, 158, 312, 10, '#e9c9a0', 3);
    rect(250, 122, 54, 38, '#2c3140', 5);
    for (const x of [350, 420]) {
      dot(x + 20, 146, 15, '#3a2530');
      rect(x, 158, 40, 52, '#3a2530', 12);
      rect(x - 4, 188, 52, 6, '#e9c9a0', 3);
    }
  } else if (id === 'tech') {
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 5; k++) {
        const x = 26 + k * 98;
        const y = 36 + row * 70;
        rect(x, y, 70, 44, '#16233a', 5);
        const s = g.createLinearGradient(x, y, x + 70, y + 44);
        s.addColorStop(0, pick(rng, ['#5ee0d0', '#8ab6ff', '#ff9d86']));
        s.addColorStop(1, pick(rng, ['#35508f', '#7b5fb0', '#1f7a85']));
        rect(x + 4, y + 4, 62, 36, s, 2);
        rect(x + 28, y + 44, 14, 9, '#16233a');
      }
    }
    for (const x of [40, 210, 380]) {
      rect(x, 176, 100, 10, '#f2fbff', 4);
      rect(x + 12, 186, 8, 34, '#1e3350');
      rect(x + 80, 186, 8, 34, '#1e3350');
      for (const dx of [18, 44, 70]) rect(x + dx, 156, 13, 21, '#18243c', 3);
    }
  } else if (id === 'bank') {
    for (const x of [30, 150, 340, 462]) {
      rect(x, 20, 24, 196, '#f1e2c4');
      rect(x - 6, 14, 36, 12, '#fff3d8');
      rect(x + 7, 26, 3, 186, 'rgba(120,96,70,0.35)');
    }
    dot(256, 82, 40, '#e9a23b');
    dot(256, 82, 31, '#fff0cf');
    g.strokeStyle = '#4a4258';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(256, 82);
    g.lineTo(256, 60);
    g.moveTo(256, 82);
    g.lineTo(273, 90);
    g.stroke();
    rect(190, 150, 132, 66, '#4a4258', 4);
    rect(184, 143, 144, 10, '#e9d3a8', 3);
    for (const x of [74, 388]) {
      rect(x, 128, 48, 88, '#2f6f73', 6);
      rect(x + 8, 138, 32, 24, '#bff5e8', 3);
      rect(x + 12, 172, 24, 5, '#ffd9a0');
    }
  } else {
    rect(0, 30, 512, 8, '#ff9d5c');
    for (const x of [60, 200]) {
      g.strokeStyle = '#221f30';
      g.lineWidth = 8;
      g.beginPath();
      g.moveTo(x, 214);
      g.lineTo(x + 70, 205);
      g.lineTo(x + 92, 118);
      g.lineTo(x + 66, 112);
      g.stroke();
      dot(x + 34, 118, 13, '#221f30');
      rect(x + 26, 130, 18, 46, '#221f30', 8);
      rect(x + 12, 168, 14, 38, '#221f30', 6);
      rect(x + 42, 165, 14, 34, '#221f30', 6);
    }
    for (const y of [120, 160]) {
      rect(340, y + 16, 150, 6, '#4a3d4c');
      for (let x = 348; x < 480; x += 34) {
        rect(x, y, 8, 18, '#221f30', 3);
        rect(x + 18, y, 8, 18, '#221f30', 3);
        rect(x + 6, y + 7, 14, 4, '#d8d3dd');
      }
    }
  }
  // reflection streaks across the glass
  g.fillStyle = 'rgba(255,255,255,0.1)';
  for (const x of [70, 300]) {
    g.beginPath();
    g.moveTo(x, 256);
    g.lineTo(x + 130, 0);
    g.lineTo(x + 165, 0);
    g.lineTo(x + 35, 256);
    g.fill();
  }
  return texture(c);
}

const SIGNS = {
  coffee: { text: 'COFFEE', neon: '#ff9a6a', icon: 'cup' },
  tech: { text: 'TECH LAB', neon: '#4ff0e0', icon: 'chip' },
  bank: { text: 'BANK', neon: '#ffd071', icon: 'columns' },
  gym: { text: 'GYM', neon: '#ffab2e', icon: 'dumbbell' },
  cashcorner: { text: 'CASH CORNER', neon: '#8ff0a8', icon: 'chart' },
  exchange: { text: 'THE EXCHANGE', neon: '#6fe0ff', icon: 'chart' },
  bait: { text: 'BAIT & LINE', neon: '#8ff0d8', icon: 'fish' },
  millpark: { text: 'MILL PARK', neon: '#c6f08c', icon: 'leaf' },
  quarry: { text: 'QUARRY YARD', neon: '#ffc65c', icon: 'peak' },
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
    g.roundRect(x - 22, y - 22, 44, 44, 6);
    g.roundRect(x - 9, y - 9, 18, 18, 3);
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
    g.roundRect(x - 30, y - 24, 12, 48, 4);
    g.roundRect(x + 18, y - 24, 12, 48, 4);
    g.moveTo(x - 38, y - 12);
    g.lineTo(x - 38, y + 12);
    g.moveTo(x + 38, y - 12);
    g.lineTo(x + 38, y + 12);
  }
  g.stroke();
}

function sign(id) {
  const { text, neon, icon } = SIGNS[id];
  const [c, g] = canvas(512, 128);
  g.fillStyle = '#141728';
  g.fillRect(0, 0, 512, 128);
  g.lineJoin = g.lineCap = 'round';
  g.shadowColor = neon;
  g.strokeStyle = neon;
  g.lineWidth = 5;
  g.shadowBlur = 18;
  g.beginPath();
  g.roundRect(9, 9, 494, 110, 22);
  g.stroke();
  g.font = `800 64px ${FONT}`;
  g.textBaseline = 'middle';
  const width = Math.min(330, g.measureText(text).width);
  const left = (512 - (width + 108)) / 2;
  drawIcon(g, icon, left + 40, 66);
  g.fillStyle = neon;
  for (let k = 0; k < 2; k++) g.fillText(text, left + 108, 68, 330);
  g.shadowBlur = 0;
  g.fillStyle = 'rgba(255,255,255,0.55)';
  g.fillText(text, left + 108, 68, 330);
  return texture(c);
}

function billboard() {
  const [c, g] = canvas(512, 256);
  const bg = g.createLinearGradient(0, 0, 512, 256);
  bg.addColorStop(0, '#2b2f66');
  bg.addColorStop(0.55, '#8a4a7d');
  bg.addColorStop(1, '#f08a6c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#ffd59a';
  g.beginPath();
  g.arc(400, 256, 90, Math.PI, 0);
  g.fill();
  g.fillStyle = '#1d2142';
  [[0, 60], [52, 92], [104, 44], [300, 38], [450, 74]].forEach(([x, h]) => g.fillRect(x, 256 - h, 46, h));
  g.fillStyle = '#fff4e6';
  g.textAlign = 'center';
  g.font = `900 100px ${FONT}`;
  g.fillText('SCAPER', 256, 128, 440); // max width keeps wide fallback fonts unclipped
  g.font = `600 30px ${FONT}`;
  g.fillText('city life, one tap at a time', 256, 178, 452);
  return texture(c);
}

function busAd() {
  const [c, g] = canvas(128, 192);
  const bg = g.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, '#2f8f94');
  bg.addColorStop(1, '#1f3f5c');
  g.fillStyle = bg;
  g.fillRect(0, 0, 128, 192);
  g.fillStyle = '#ffd59a';
  g.beginPath();
  g.arc(64, 74, 32, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.font = `800 30px ${FONT}`;
  g.fillText('BUS 7', 64, 146);
  g.font = `600 15px ${FONT}`;
  g.fillText('PARK LOOP', 64, 170);
  return texture(c);
}

// ---------------------------------------------------------------- tickers

// Invented listings, matching the placeholder market panel.
const QUOTES = [
  ['LUMN', '84.20', 1.4], ['BREW', '23.75', -0.6], ['VOLT', '141.60', 2.1], ['PIXC', '6.318', -3.2],
  ['MOSS', '0.482', 5.7], ['KITE', '58.04', 0.3], ['DOCK', '12.90', -1.1], ['QRRY', '33.45', 0.9],
];
const quoteColor = (change) => (change < 0 ? '#ff8f73' : '#6ff0c8');
const quoteText = (change) => `${change < 0 ? '▼' : '▲'}${Math.abs(change).toFixed(1)}%`;

/** The large board: a static table with little price lines. */
function marketBoard() {
  const [c, g] = canvas(512, 320);
  g.fillStyle = '#0d1226';
  g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#ffd071';
  g.font = `800 30px ${FONT}`;
  g.textBaseline = 'middle';
  g.fillText('MARKET BOARD', 20, 28, 330);
  g.font = `700 15px ${FONT}`;
  g.fillStyle = '#8f95c4';
  g.textAlign = 'right';
  g.fillText('PLAY MONEY', 494, 29, 120);
  const rng = seeded(77);
  QUOTES.forEach(([symbol, price, change], k) => {
    const y = 72 + k * 31;
    g.fillStyle = k % 2 ? '#131a36' : '#182042';
    g.fillRect(10, y - 14, 492, 29);
    g.textAlign = 'left';
    g.font = `800 21px ${FONT}`;
    g.fillStyle = '#f4efff';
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
  g.fillStyle = '#0a0e1f';
  g.fillRect(0, 0, 1024, 64);
  g.font = `800 28px ${FONT}`;
  g.textBaseline = 'middle';
  QUOTES.slice(0, 5).forEach(([symbol, price, change], k) => {
    const x = k * 205 + 10;
    g.fillStyle = '#f4efff';
    g.fillText(symbol, x, 22, 90);
    g.fillStyle = quoteColor(change);
    g.fillText(quoteText(change), x + 94, 22, 95);
    g.fillStyle = '#8f95c4';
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
  return texture(c);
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
  return texture(c);
}

// ---------------------------------------------------------------- ground

export function groundTexture(size, anisotropy) {
  const [c, g] = canvas(size, size);
  const E = GROUND_EXTENT;
  const rng = seeded(404);
  g.scale(size / (E * 2), size / (E * 2));
  g.translate(E, E); // draw in world units from here on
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

  // Paving everywhere, then paint over it.
  for (let z = -E; z < E; z++) {
    for (let x = -E; x < E; x++) rect(x, z, x + 1.02, z + 1.02, pick(rng, ['#a99d96', '#a29791', '#ada099', '#a69a95']));
  }
  g.strokeStyle = 'rgba(55,45,55,0.28)';
  g.lineWidth = 0.035;
  g.beginPath();
  for (let k = -E; k <= E; k++) {
    g.moveTo(k, -E);
    g.lineTo(k, E);
    g.moveTo(-E, k);
    g.lineTo(E, k);
  }
  g.stroke();
  speckle(-E, -E, E, E, 3500, ['rgba(60,50,60,0.16)', 'rgba(255,240,230,0.14)'], 0.03, 0.09);

  // Back alleys behind the shops.
  rect(-20, -15, -11, -13, '#7d747a');
  rect(-1, -15, 20, -13, '#7d747a');

  // Plaza: sand and clay pavers in rings around the middle.
  const plazaW = PLAZA.x1 - PLAZA.x0;
  const plazaD = PLAZA.z1 - PLAZA.z0;
  rect(PLAZA.x0, PLAZA.z0, PLAZA.x1, PLAZA.z1, '#c39a86');
  g.save();
  g.beginPath();
  g.rect(PLAZA.x0, PLAZA.z0, plazaW, plazaD);
  g.clip();
  for (let ring = 12; ring > 0; ring--) {
    const radius = ring * 0.62;
    const parts = Math.max(6, Math.round(radius * 7));
    for (let k = 0; k < parts; k++) {
      const a = (k / parts) * Math.PI * 2;
      const b = ((k + 1) / parts) * Math.PI * 2;
      g.beginPath();
      g.arc(PLAZA.cx, PLAZA.cz, radius, a, b);
      g.arc(PLAZA.cx, PLAZA.cz, radius - 0.62, b, a, true);
      g.closePath();
      g.fillStyle = ring === 4 ? pick(rng, ['#4b8385', '#528b8c']) : pick(rng, ['#cfa792', '#c4998a', '#d6b29a', '#bd9185']);
      g.fill();
      g.strokeStyle = 'rgba(80,50,55,0.35)';
      g.stroke();
    }
  }
  g.restore();
  g.strokeStyle = '#e8d3bd';
  g.lineWidth = 0.2;
  g.strokeRect(PLAZA.x0 + 0.1, PLAZA.z0 + 0.1, plazaW - 0.2, plazaD - 0.2);

  // Greens.
  const lawn = (x0, z0, x1, z1) => {
    rect(x0, z0, x1, z1, '#668a60');
    for (let x = x0; x < x1; x += 2) rect(x, z0, Math.min(x1, x + 1), z1, 'rgba(160,190,110,0.12)');
    speckle(x0, z0, x1, z1, (x1 - x0) * (z1 - z0) * 16, ['#729968', '#587c58', '#82a46b', '#4f7355'], 0.05, 0.16);
    g.strokeStyle = '#d9c5b0';
    g.lineWidth = 0.22;
    g.strokeRect(x0 + 0.11, z0 + 0.11, x1 - x0 - 0.22, z1 - z0 - 0.22);
  };
  lawn(PARK.x0, PARK.z0, E + 1, E + 1);
  lawn(-E - 1, ROCK_GARDEN.z0, ROCK_GARDEN.x1, E + 1);

  // Gravel bed for the rocks.
  g.save();
  g.fillStyle = '#9b8c86';
  g.beginPath();
  g.roundRect(-19.3, 10.4, 8, 9.2, 2.4);
  g.fill();
  g.clip();
  speckle(-20, 10, -11, 20, 900, ['#857875', '#b3a39a', '#776b6c'], 0.06, 0.17);
  g.restore();

  // Park paths to the fountain.
  const path = (points) => {
    g.lineCap = g.lineJoin = 'round';
    for (const [width, stroke] of [[1.9, '#b89d86'], [1.65, '#d5bda2']]) {
      g.strokeStyle = stroke;
      g.lineWidth = width;
      g.beginPath();
      g.moveTo(...points[0]);
      points.slice(1).forEach((p) => g.lineTo(...p));
      g.stroke();
    }
  };
  TRAILS.downtown.forEach(({ points }) => path(points));
  g.fillStyle = '#d5bda2';
  g.beginPath();
  g.arc(FOUNTAIN.x, FOUNTAIN.z, FOUNTAIN.r + 1, 0, Math.PI * 2);
  g.fill();

  // Roads.
  const { z0, z1 } = EW_ROAD;
  const { x0, x1 } = NS_ROAD;
  const asphalt = '#4a4857';
  rect(-E, z0, E, z1, asphalt);
  rect(x0, -E, x1, E, asphalt);
  const grain = ['rgba(20,18,30,0.2)', 'rgba(210,190,210,0.1)'];
  speckle(-E, z0, E, z1, 2400, grain, 0.04, 0.1);
  speckle(x0, -E, x1, E, 2400, grain, 0.04, 0.1);
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  const paint = '#e9e1d6';
  const clearOfX = (v) => v + 1.9 < x0 - 2.6 || v > x1 + 2.6;
  const clearOfZ = (v) => v + 1.9 < z0 - 2.6 || v > z1 + 2.6;
  for (let v = -E; v < E; v += 1.9) {
    if (clearOfX(v)) {
      rect(v, mz - 0.07, v + 1.05, mz + 0.07, '#f0bd66');
      for (const d of [-1.65, 1.65]) rect(v, mz + d - 0.035, v + 1.9, mz + d + 0.035, 'rgba(233,225,214,0.35)');
    }
    if (clearOfZ(v)) {
      rect(mx - 0.07, v, mx + 0.07, v + 1.05, '#f0bd66');
      for (const d of [-1.65, 1.65]) rect(mx + d - 0.035, v, mx + d + 0.035, v + 1.9, 'rgba(233,225,214,0.35)');
    }
  }
  // zebra crossings and stop lines
  for (const x of [x0 - 1.85, x1 + 0.25]) {
    for (let z = z0 + 0.25; z < z1 - 0.3; z += 0.78) rect(x, z, x + 1.6, z + 0.42, paint);
  }
  for (const z of [z0 - 1.85, z1 + 0.25]) {
    for (let x = x0 + 0.25; x < x1 - 0.3; x += 0.78) rect(x, z, x + 0.42, z + 1.6, paint);
  }
  rect(x0 - 2.45, mz, x0 - 2.2, z1 - 1.4, paint);
  rect(x1 + 2.2, z0 + 1.4, x1 + 2.45, mz, paint);
  rect(x0 + 1.4, z0 - 2.45, mx, z0 - 2.2, paint);
  rect(mx, z1 + 2.2, x1 - 1.4, z1 + 2.45, paint);
  // manholes and drains
  const manhole = (x, z) => {
    for (const [r, fill] of [[0.46, '#2f2d3a'], [0.38, '#6d6672'], [0.3, '#524d5b']]) {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(x, z, r, 0, Math.PI * 2);
      g.fill();
    }
    for (const d of [-0.13, 0, 0.13]) rect(x - 0.22, z + d - 0.018, x + 0.22, z + d + 0.018, '#77707c');
  };
  [[2.6, -2.4], [-14.5, -3.9], [-6.8, 5.5], [-5.1, -12], [13.2, -3.8], [-5.2, -1.8]].forEach(([x, z]) => manhole(x, z));
  for (const x of [0.6, 9, 17.2, -13.5]) {
    for (const z of [z0 + 0.08, z1 - 0.34]) {
      rect(x, z, x + 0.8, z + 0.26, '#262430');
      for (let k = 0.1; k < 0.8; k += 0.16) rect(x + k, z + 0.03, x + k + 0.05, z + 0.23, '#6d6672');
    }
  }

  // Soft light spill in front of each shop window.
  for (const s of SHOPS) {
    const x = s.x0 + s.w / 2;
    const z = s.z0 + s.d - 0.2;
    const grad = g.createRadialGradient(x, z, 0.2, x, z, s.w * 0.62);
    grad.addColorStop(0, 'rgba(255,190,120,0.6)');
    grad.addColorStop(1, 'rgba(255,190,120,0)');
    rect(x - s.w, z, x + s.w, z + 2.2, grad);
  }
  return texture(c, { anisotropy });
}

export function createTextures() {
  const facades = Object.fromEntries(Object.entries(FACADES).map(([k, v]) => [k, facadeTextures(v)]));
  const shops = Object.fromEntries(SHOPS.map((s) => [s.id, interior(s.id)]));
  const signs = Object.fromEntries(Object.keys(SIGNS).map((id) => [id, sign(id)]));
  signs.billboard = billboard();
  signs.bus = busAd();
  signs.board = marketBoard();
  signs.tape = tickerTape();
  return { facades, shops, signs, radial: radial(), soft: softRect() };
}
