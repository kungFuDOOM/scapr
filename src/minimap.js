// The minimap and compass in the top-right corner of the HUD. Draws the city
// map, gathering nodes, NPCs, shop badges, drivable cars, police cruisers, and
// a clamped golden job objective marker.
import { createMapImage, MAP_VOID } from './world/mapImage.js';
import { BANK, EXCHANGE, WORLD } from './world/districts.js';
import { EXTRA_STRUCTURES } from './world/industrial.js';
import { ICONS } from './icons.js';

export const VIEW_RADIUS = 44;
const INTERVAL = 0.1;
const SLOP = 12;
const TAU = Math.PI * 2;

const NODE_COLORS = {
  tree: '#a8f06a', oak: '#e3b160', pine: '#4ee6b4', golden: '#ffd129',
  stone: '#e8e6ee', copper: '#ff9244', iron: '#e2553f', silver: '#b8e4ff',
};
const colorOf = (node) => NODE_COLORS[node.type] ?? `#${node.def.tint.toString(16).padStart(6, '0')}`;

const BADGES = [
  {
    id: 'bank', x: BANK.x0 + BANK.w / 2, z: BANK.z0 + BANK.d / 2, fill: '#ffcb5c',
    glyph(g) {
      g.moveTo(2.4, -2.4);
      g.bezierCurveTo(-4, -5.2, -4, 0.2, 0, 0);
      g.bezierCurveTo(4, -0.2, 4, 5.2, -2.4, 2.4);
      g.moveTo(0, -5);
      g.lineTo(0, 5);
    },
  },
  {
    id: 'exchange', x: EXCHANGE.x0 + EXCHANGE.w / 2, z: EXCHANGE.z0 + EXCHANGE.d / 2, fill: '#6fe3ee',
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
  {
    id: 'motors',
    x: (EXTRA_STRUCTURES.motors.x0 + EXTRA_STRUCTURES.motors.x1) / 2,
    z: (EXTRA_STRUCTURES.motors.z0 + EXTRA_STRUCTURES.motors.z1) / 2,
    fill: '#5fe0d0',
    glyph(g) {
      g.rect(-4, -1.5, 8, 3.5);
      g.moveTo(-2.5, -1.5);
      g.lineTo(-1.2, -3.8);
      g.lineTo(1.2, -3.8);
      g.lineTo(2.5, -1.5);
    },
  },
  {
    id: 'threads',
    x: (EXTRA_STRUCTURES.threads.x0 + EXTRA_STRUCTURES.threads.x1) / 2,
    z: (EXTRA_STRUCTURES.threads.z0 + EXTRA_STRUCTURES.threads.z1) / 2,
    fill: '#ff96b0',
    glyph(g) {
      g.moveTo(-3.6, -2.2);
      g.lineTo(-1.4, -3.6);
      g.lineTo(1.4, -3.6);
      g.lineTo(3.6, -2.2);
      g.lineTo(2.2, 3.8);
      g.lineTo(-2.2, 3.8);
      g.closePath();
    },
  },
];

export function createMinimap(root, { world, player, view, getMarkers, onPress, onWalk, onNorth }) {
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
  compass.innerHTML = ICONS.compass;
  const needle = compass.firstElementChild;
  compass.addEventListener('click', onNorth);
  root.append(canvas, compass);

  const g = canvas.getContext('2d');
  let size = 0;
  let ratio = 1;
  let round = false;
  let dirty = true;
  let wait = 0;
  const drawn = { x: 0, z: 0, yaw: 0, state: 0 };
  const shown = { nodes: 0, npcs: 0, badges: [] };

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

  const groups = new Map();
  for (const node of world.spots.list) {
    const color = colorOf(node);
    if (!groups.has(color)) groups.set(color, []);
    groups.get(color).push(node);
  }
  const layers = [...groups].map(([color, nodes]) => ({ color, nodes }));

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
    const m = getMarkers?.();
    if (m) {
      if (m.objective) sum += 5000 + m.objective.x * 17 + m.objective.z * 19;
      if (m.cruisers?.length) {
        for (const c of m.cruisers) sum += 9000 + Math.round(c.x * 2) * 3 + Math.round(c.z * 2) * 5;
      }
      if (m.cars?.length) {
        for (const c of m.cars) sum += Math.round(c.x) * 2 + Math.round(c.z) * 3;
      }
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
    const k = half / VIEW_RADIUS;
    const reach = VIEW_RADIUS * (round ? 1 : Math.SQRT2) + 1;
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = MAP_VOID;
    g.fillRect(0, 0, size, size);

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

    // Live markers: drivable cars & active Metro Patrol cruisers
    const markers = getMarkers?.();
    if (markers?.cars?.length) {
      g.beginPath();
      for (const c of markers.cars) {
        if (Math.abs(c.x - x) > reach || Math.abs(c.z - z) > reach) continue;
        addDot(c.x, c.z, dot * 1.15);
      }
      paintDots('#5fe0d0', outline);
    }
    if (markers?.cruisers?.length) {
      const flash = Math.floor(performance.now() / 220) % 2 === 0;
      g.beginPath();
      for (const c of markers.cruisers) {
        if (Math.abs(c.x - x) > reach || Math.abs(c.z - z) > reach) continue;
        addDot(c.x, c.z, dot * 1.65);
      }
      paintDots(flash ? '#ff4057' : '#3ca8ff', outline * 1.2);
    }

    // Screen-space badges, clamped objective beacon, and player dot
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

    if (markers?.objective) {
      let sx = ((markers.objective.x - x) * cos - (markers.objective.z - z) * sin) * k;
      let sy = ((markers.objective.x - x) * sin + (markers.objective.z - z) * cos) * k;
      const limit = half - 8;
      const len = Math.hypot(sx, sy);
      if (len > limit) {
        sx = (sx / len) * limit;
        sy = (sy / len) * limit;
      }
      g.setTransform(ratio, 0, 0, ratio, ratio * (half + sx), ratio * (half + sy));
      g.beginPath();
      g.moveTo(0, -6.5);
      g.lineTo(5.5, 0);
      g.lineTo(0, 6.5);
      g.lineTo(-5.5, 0);
      g.closePath();
      paintDots('#ffd147', 2.4);
    }

    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.beginPath();
    g.arc(half, half, Math.max(3, size / 38), 0, TAU);
    paintDots('#ffffff', 3);
  }

  function refresh() {
    if (!size) measure();
    if (!size) return;
    const state = dotState();
    if (!dirty && !moved(state)) return;
    drawn.state = state;
    draw();
  }

  function update(dt) {
    wait -= dt;
    if (wait > 0) return;
    wait = INTERVAL;
    refresh();
  }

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

  let press = null;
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
    get state() {
      refresh();
      const { left, top, width, height } = canvas.getBoundingClientRect();
      return {
        rect: { x: left, y: top, width, height }, round, radius: VIEW_RADIUS,
        center: { x: drawn.x, z: drawn.z }, yaw: drawn.yaw,
        nodes: shown.nodes, npcs: shown.npcs, badges: [...shown.badges],
      };
    },
    mapImage: () => map.canvas.toDataURL(),
  };
}
