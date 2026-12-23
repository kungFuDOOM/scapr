// On-foot steering: which keys walk, how they turn into a world direction for
// the current camera, and how a body slides along walls. Pure logic, no DOM or
// rendering imports, so all of it is unit-tested.

/** Physical-key first, so WASD stays a diamond on AZERTY and friends. */
const WALK_CODES = {
  KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right',
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
};
const WALK_KEYS = {
  w: 'up', s: 'down', a: 'left', d: 'right',
  arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right',
};
const LOOK_KEYS = {
  q: 'turnLeft', r: 'turnRight', '=': 'zoomIn', '+': 'zoomIn', '-': 'zoomOut', _: 'zoomOut',
  pageup: 'tiltUp', pagedown: 'tiltDown',
};

const TYPING = new Set(['INPUT', 'TEXTAREA', 'SELECT']);

/** True when a key press belongs to a text field rather than to the game. */
export function isTypingTarget(target) {
  if (!target) return false;
  return TYPING.has(target.tagName) || Boolean(target.isContentEditable);
}

/** Browser and system shortcuts (ctrl+W, cmd+S, alt+left) are never ours. */
export const hasModifier = (e) => Boolean(e.ctrlKey || e.metaKey || e.altKey);

export function walkKey(e) {
  return WALK_CODES[e.code] ?? WALK_KEYS[String(e.key ?? '').toLowerCase()] ?? null;
}

export function lookKey(e) {
  return LOOK_KEYS[String(e.key ?? '').toLowerCase()] ?? null;
}

/** Held keys to a stick: x to the right, y away from the camera, length at most 1. */
export function keysToStick({ up, down, left, right }) {
  const x = (right ? 1 : 0) - (left ? 1 : 0);
  const y = (up ? 1 : 0) - (down ? 1 : 0);
  const length = Math.hypot(x, y);
  return length > 1 ? { x: x / length, y: y / length } : { x, y };
}

export const STICK_RADIUS = 46; // px of thumb travel for a full-speed walk
const STICK_DEAD = 0.16;

/** Thumb offset in pixels (y down) to a stick, with a dead zone and no jump at its edge. */
export function thumbToStick(dx, dy, radius = STICK_RADIUS) {
  const reach = Math.hypot(dx, dy) / radius;
  if (!(reach > STICK_DEAD)) return { x: 0, y: 0 };
  const strength = Math.min(1, (reach - STICK_DEAD) / (1 - STICK_DEAD));
  // A thumb that leans clearly means "walk"; a crawl reads as a stuck stick.
  const pace = 0.45 + 0.55 * strength;
  const length = Math.hypot(dx, dy);
  return { x: (dx / length) * pace, y: (-dy / length) * pace };
}

/**
 * Turn a stick into a world direction for a camera at `yaw`. The camera sits at
 * focus + (sin yaw, cos yaw), so away from it is the negative of that.
 */
export function stickToWorld(stick, yaw) {
  const sin = Math.sin(yaw);
  const cos = Math.cos(yaw);
  return { x: stick.x * cos - stick.y * sin, z: -stick.x * sin - stick.y * cos };
}

export const BODY_RADIUS = 0.28;
const DIAGONAL = BODY_RADIUS * Math.SQRT1_2;
const PROBES = [
  [0, 0], [BODY_RADIUS, 0], [-BODY_RADIUS, 0], [0, BODY_RADIUS], [0, -BODY_RADIUS],
  [DIAGONAL, DIAGONAL], [-DIAGONAL, DIAGONAL], [DIAGONAL, -DIAGONAL], [-DIAGONAL, -DIAGONAL],
];
const STRIDE = 0.12; // a sweep never skips more ground than this between checks

/** How hard a body at (x, z) presses on solid ground, and which way that lies. */
function crowding(x, z, open) {
  let hits = 0;
  let px = 0;
  let pz = 0;
  for (let i = 0; i < PROBES.length; i++) {
    if (open(x + PROBES[i][0], z + PROBES[i][1])) continue;
    hits += i === 0 ? 20 : 1;
    px += PROBES[i][0];
    pz += PROBES[i][1];
  }
  return { hits, px, pz };
}

/**
 * Walk from (x, z) along (dx, dz), sliding along anything solid. `open(x, z)`
 * says whether a point is free. Somebody already pressed against a wall (a path
 * may end there) can always walk back out, never further in.
 */
export function slideMove(x, z, dx, dz, open) {
  const length = Math.hypot(dx, dz);
  if (!(length > 0) || !Number.isFinite(length)) return { x, z, moved: 0 };
  const steps = Math.max(1, Math.ceil(length / STRIDE));
  const sx = dx / steps;
  const sz = dz / steps;
  const startX = x;
  const startZ = z;
  let here = crowding(x, z, open);
  const attempt = (nx, nz) => {
    const there = crowding(nx, nz, open);
    if (there.hits > here.hits && there.hits > 0) return false;
    // One small step back may touch as much wall as before: it only has to lead
    // away from (or along) what is being pressed on.
    if (there.hits > 0 && there.hits === here.hits && (nx - x) * here.px + (nz - z) * here.pz > 1e-9) return false;
    x = nx;
    z = nz;
    here = there;
    return true;
  };
  for (let i = 0; i < steps; i++) {
    if (attempt(x + sx, z + sz)) continue;
    // Try the longer leg first, so walls are followed rather than jittered on.
    const xFirst = Math.abs(sx) >= Math.abs(sz);
    const alongX = () => Math.abs(sx) > 1e-6 && attempt(x + sx, z);
    const alongZ = () => Math.abs(sz) > 1e-6 && attempt(x, z + sz);
    if (xFirst ? alongX() || alongZ() : alongZ() || alongX()) continue;
    break;
  }
  return { x, z, moved: Math.hypot(x - startX, z - startZ) };
}

/**
 * What a second finger means. A thumb resting in the stick zone plus a later
 * press on the right is "walk and look"; two fingers landing together pinch.
 */
export function secondFinger({ firstInStickZone, stickActive, gapMs, secondX, width }) {
  if (stickActive) return 'look';
  if (firstInStickZone && gapMs > 140 && secondX > width * 0.5) return 'look';
  return 'pinch';
}

/** The floating stick appears anywhere in the lower left of the screen. */
export const inStickZone = (x, y, width, height) => x < width * 0.45 && y > height * 0.3;
