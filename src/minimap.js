// The minimap and compass in the top-right corner of the HUD. The city is a
// picture painted once (world/mapImage.js); each redraw lays it under the player,
// turned so that up is the way the camera looks, and dots the live things on top.
import { createMapImage, MAP_VOID } from './world/mapImage.js';
import { BANK, EXCHANGE, WORLD } from './world/districts.js';
import { ICONS } from './icons.js';

export const VIEW_RADIUS = 40; // tiles from the player to the edge of the map
const INTERVAL = 0.1; // seconds between redraws, at most
const SLOP = 12; // px a press may wander and still count as a click
const TAU = Math.PI * 2;

const NODE_COLORS = {
  tree: '#a8f06a', oak: '#e3b160', pine: '#4ee6b4', golden: '#ffd129',
  stone: '#e8e6ee', copper: '#ff9244', iron: '#e2553f', silver: '#b8e4ff',
};
const colorOf = (node) => NODE_COLORS[node.type] ?? `#${node.def.tint.toString(16).padStart(6, '0')}`;

/** Places marked with a badge that stays upright however the map is turned. */
const BADGES = [
  {
    id: 'bank', spec: BANK, fill: '#ffcb5c',
    glyph(g) {
      g.moveTo(2.4, -2.4);
      g.bezierCurveTo(-4, -5.2, -4, 0.2, 0, 0);
      g.bezierCurveTo(4, -0.2, 4, 5.2, -2.4, 2.4);
      g.moveTo(0, -5);
      g.lineTo(0, 5);
    },
  },
  {
    id: 'exchange', spec: EXCHANGE, fill: '#6fe3ee',
    glyph(g) {
      g.moveTo(-4, 3);
      g.lineTo(-1, -0.5);
      g.lineTo(1, 1.2);
      g.lineTo(4, -3);
      g.moveTo(1, -3.4);
      g.lineTo(4.2, -3.2);
      g.lineTo(4.2, 0);
    },
  },
].map((b) => ({ ...b, x: b.spec.x0 + b.spec.w / 2, z: b.spec.z0 + b.spec.d / 2 }));

/**
 * `root` is the HUD's corner element. `onPress()` runs on every press and returns
 * true if the press was spent dismissing something; `onWalk(x, z)` takes the
 * world point clicked; `onNorth()` is the compass.
 */
export function createMinimap(root, { world, player, view, onPress, onWalk, onNorth }) {
  const map = createMapImage(world.grid);
  const mapWidth = map.canvas.width / map.scale;
  const mapHeight = map.canvas.height / map.scale;

  const canvas = document.createElement('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', 'Map. Click to walk there.');
  canvas.dataset.testid = 'minimap';
  const compass = document.createElement('button');
  compass.type = 'button';
  compass.className = 'north glass';
  compass.title = 'Face north';
  compass.setAttribute('aria-label', 'Face north');
  compass.dataset.testid = 'compass';
  compass.innerHTML = ICONS.compass; // static markup
  const needle = compass.firstElementChild;
  compass.addEventListener('click', onNorth);
  root.append(canvas, compass);

  const g = canvas.getContext('2d');
  let size = 0; // CSS px across
  let ratio = 1;
  let round = false;
  let dirty = true;
  let wait = 0;
  const drawn = { x: 0, z: 0, yaw: 0, state: 0 }; // what is on the canvas now
  const shown = { nodes: 0, npcs: 0, badges: [] };

  /** Match the backing store to the size on screen. */
  function measure() {
    size = canvas.clientWidth;
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixels = Math.round(size * ratio);
    if (canvas.width !== pixels) canvas.width = canvas.height = pixels;
    round = getComputedStyle(canvas).borderTopLeftRadius.endsWith('%');
    dirty = true;
  }

  function resize() {
    measure();
    refresh();
  }

  // Nodes grouped by colour, so each colour is one path.
  const groups = new Map();
  for (const node of world.spots.list) {
    const color = colorOf(node);
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(node);
  }
  const layers = [...groups].map(([color, nodes]) => ({ color, nodes }));

  /** A number that changes when any dot appears, vanishes or moves. */
  function dotState() {
    let sum = 0;
    const nodes = world.spots.list;
    for (let k = 0; k < nodes.length; k++) {
      const n = nodes[k];
      if (!n.depleted) sum += (k + 1) * 1.37 + n.x * 3.1 + n.z * 7.3;
    }
    const { list } = world.entities;
    for (let k = 0; k < list.length; k++) {
      if (list[k].kind === 'npc') sum += 1000 + list[k].position.x * 11.7 + list[k].position.z * 13.9;
    }
    return sum;
  }

  const moved = (state) => Math.abs(player.position.x - drawn.x) > 0.05
    || Math.abs(player.position.z - drawn.z) > 0.05
    || Math.abs(view.yaw - drawn.yaw) > 0.004
    || state !== drawn.state;

  function addDot(x, z, r) {
    g.moveTo(x + r, z);
    g.arc(x, z, r, 0, TAU);
  }

  function paintDots(color, width) {
    g.lineWidth = width;
    g.strokeStyle = 'rgba(18,14,30,0.85)';
    g.stroke();
    g.fillStyle = color;
    g.fill();
  }

  function draw() {
    const { x, z } = player.position;
    const { yaw } = view;
    drawn.x = x;
    drawn.z = z;
    drawn.yaw = yaw;
    dirty = false;
    needle.style.transform = `rotate(${yaw.toFixed(3)}rad)`;

    const half = size / 2;
    const k = half / VIEW_RADIUS; // px per tile
    const reach = VIEW_RADIUS * (round ? 1 : Math.SQRT2) + 1;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = MAP_VOID;
    g.fillRect(0, 0, size, size);

    // ---- everything below is drawn in world units
    g.translate(half, half);
    g.rotate(yaw);
    g.scale(k, k);
    g.translate(-x, -z);
    g.drawImage(map.canvas, map.x0, map.z0, mapWidth, mapHeight);

    const dot = Math.max(1.5, size / 70) / k;
    const outline = 1.6 / k;
    shown.nodes = 0;
    for (let n = 0; n < layers.length; n++) {
      const { color, nodes } = layers[n];
      g.beginPath();
      for (let m = 0; m < nodes.length; m++) {
        const node = nodes[m];
        if (node.depleted || Math.abs(node.x - x) > reach || Math.abs(node.z - z) > reach) continue;
        addDot(node.x, node.z, dot);
        shown.nodes++;
      }
      paintDots(color, outline);
    }

    shown.npcs = 0;
    g.beginPath();
    const { list } = world.entities;
    for (let n = 0; n < list.length; n++) {
      if (list[n].kind !== 'npc') continue;
      const at = list[n].position;
      if (Math.abs(at.x - x) > reach || Math.abs(at.z - z) > reach) continue;
      addDot(at.x, at.z, dot * 1.15);
      shown.npcs++;
    }
    paintDots('#ffee3d', outline);

    // ---- badges and the player, in screen pixels
    const cos = Math.cos(yaw);
    const sin = Math.sin(yaw);
    const badge = Math.max(0.8, Math.min(1.1, size / 140));
    shown.badges.length = 0;
    for (let n = 0; n < BADGES.length; n++) {
      const b = BADGES[n];
      const sx = ((b.x - x) * cos - (b.z - z) * sin) * k;
      const sy = ((b.x - x) * sin + (b.z - z) * cos) * k;
      if (round ? Math.hypot(sx, sy) > half - 6 : Math.max(Math.abs(sx), Math.abs(sy)) > half - 6) continue;
      shown.badges.push(b.id);
      g.setTransform(ratio * badge, 0, 0, ratio * badge, ratio * (half + sx), ratio * (half + sy));
      g.beginPath();
      g.arc(0, 0, 7.5, 0, TAU);
      paintDots(b.fill, 2.4);
      g.beginPath();
      b.glyph(g);
      g.lineWidth = 1.5;
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = '#2a1c34';
      g.stroke();
    }

    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.beginPath();
    g.arc(half, half, Math.max(3, size / 38), 0, TAU);
    paintDots('#ffffff', 3);
  }

  /** Redraw now if anything has changed. */
  function refresh() {
    // The HUD may have only just appeared, ahead of the resize observer.
    if (!size) measure();
    if (!size) return;
    const state = dotState();
    if (!dirty && !moved(state)) return;
    drawn.state = state;
    draw();
  }

  /** Call every frame; redraws at most ten times a second. */
  function update(dt) {
    wait -= dt;
    if (wait > 0) return;
    wait = INTERVAL;
    refresh();
  }

  /** The world point under client pixel (px, py), as the map is drawn now. */
  function worldAt(px, py) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return null;
    const k = rect.width / 2 / VIEW_RADIUS;
    const sx = (px - rect.left - rect.width / 2) / k;
    const sy = (py - rect.top - rect.height / 2) / k;
    const cos = Math.cos(drawn.yaw);
    const sin = Math.sin(drawn.yaw);
    return { x: drawn.x + sx * cos + sy * sin, z: drawn.z - sx * sin + sy * cos };
  }

  /** Client pixel where world point (x, z) is drawn, or null if it can't be clicked. */
  function pointOf(x, z) {
    refresh();
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return null;
    const k = rect.width / 2 / VIEW_RADIUS;
    const cos = Math.cos(drawn.yaw);
    const sin = Math.sin(drawn.yaw);
    const px = rect.left + rect.width / 2 + ((x - drawn.x) * cos - (z - drawn.z) * sin) * k;
    const py = rect.top + rect.height / 2 + ((x - drawn.x) * sin + (z - drawn.z) * cos) * k;
    return document.elementFromPoint(px, py) === canvas ? { x: px, y: py } : null;
  }

  let press = null; // { id, x, y }
  canvas.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const dismissed = onPress();
    press = !dismissed && e.button === 0 && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  });
  canvas.addEventListener('pointerup', (e) => {
    e.stopPropagation();
    const start = press;
    press = null;
    if (!start || start.id !== e.pointerId || Math.hypot(e.clientX - start.x, e.clientY - start.y) > SLOP) return;
    const at = worldAt(e.clientX, e.clientY);
    if (!at) return;
    onWalk(
      Math.min(WORLD.x1 - 0.5, Math.max(WORLD.x0 + 0.5, at.x)),
      Math.min(WORLD.z1 - 0.5, Math.max(WORLD.z0 + 0.5, at.z)),
    );
  });
  canvas.addEventListener('pointercancel', () => { press = null; });
  for (const type of ['contextmenu', 'wheel']) {
    canvas.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  }

  new ResizeObserver(resize).observe(canvas);

  return {
    update,
    refresh,
    pointOf,
    worldAt,
    /** A snapshot for tests. */
    get state() {
      refresh();
      const { left, top, width, height } = canvas.getBoundingClientRect();
      return {
        rect: { x: left, y: top, width, height }, round, radius: VIEW_RADIUS,
        center: { x: drawn.x, z: drawn.z }, yaw: drawn.yaw,
        nodes: shown.nodes, npcs: shown.npcs, badges: [...shown.badges],
      };
    },
    /** The whole-city picture, as a data URL. */
    mapImage: () => map.canvas.toDataURL(),
  };
}
