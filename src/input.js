// Pointer, touch, wheel and keyboard input on the game canvas. The keyboard and
// the floating thumb stick both end up in `stick`, which main.js turns into a
// camera-relative walk every frame.
import {
  STICK_RADIUS, hasModifier, inStickZone, isTypingTarget, keysToStick, lookKey, secondFinger, thumbToStick, walkKey,
} from './movement.js';

const MOUSE_SLOP = 6; // px of travel before a press stops counting as a click
const TOUCH_SLOP = 10;
const LONG_PRESS = 450; // ms a still finger takes to open the context menu
const MAC = /Mac/.test(navigator.platform); // where ctrl+click is a right-click
const TURN_SPEED = 300; // px of drag per second that a held camera key is worth
const ZOOM_SPEED = 1.4;

/**
 * `onTap(x, y)` and `onContext(x, y, touch)` take client pixels; the latter is a
 * right-click or a long press. `onPress()` runs on every press and returns true
 * if the press was spent dismissing something, so it must not also tap.
 * `canWalk()` is false while driving or behind a window; keys are still tracked,
 * so a key held through either picks up again afterwards.
 */
export function createInput(element, {
  enabled, canWalk = () => true, root = document.body,
  onPress, onTap, onContext, onRotate, onTwist, onZoom, onHover,
}) {
  const pointers = new Map();
  let gestured = false; // true once this press became a drag or multi-touch
  let spent = false; // true if this press must not end in a tap
  let held = false; // true once this press became a long press
  let holdTimer = 0;
  let pinch = null;

  // ---- floating thumb stick
  const base = document.createElement('div');
  base.className = 'stick';
  base.dataset.testid = 'move-stick';
  base.setAttribute('aria-hidden', 'true');
  base.hidden = true;
  const knob = document.createElement('i');
  base.append(knob);
  root.append(base);
  let stickPointer = null; // the pointer id steering the stick
  let thumb = { x: 0, y: 0 };

  function startStick(id, pointer) {
    stickPointer = id;
    pointer.role = 'stick';
    base.hidden = false;
    base.style.transform = `translate(${pointer.startX}px, ${pointer.startY}px)`;
    moveStick(pointer);
  }

  function moveStick(pointer) {
    const dx = pointer.x - pointer.startX;
    const dy = pointer.y - pointer.startY;
    thumb = thumbToStick(dx, dy);
    const scale = Math.min(1, STICK_RADIUS / (Math.hypot(dx, dy) || 1));
    knob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  }

  function endStick() {
    stickPointer = null;
    thumb = { x: 0, y: 0 };
    base.hidden = true;
  }

  const cancelHold = () => clearTimeout(holdTimer);

  function startHold(pointer) {
    holdTimer = setTimeout(() => {
      if (!enabled() || gestured || pointers.size !== 1) return;
      held = spent = true;
      try {
        navigator.vibrate?.(10);
      } catch { /* haptics are a nicety */ }
      onContext(pointer.startX, pointer.startY, true);
    }, LONG_PRESS);
  }

  const looking = () => [...pointers.values()].filter((p) => p.role !== 'stick');
  const measure = () => {
    const [a, b] = looking();
    return {
      dist: Math.hypot(b.x - a.x, b.y - a.y),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
    };
  };

  function down(e) {
    if (!enabled()) return;
    e.preventDefault();
    const active = document.activeElement;
    if (active && active !== document.body) active.blur?.();
    const dismissed = onPress();
    if (pointers.size === 0) {
      gestured = held = false;
      spent = dismissed;
    }
    const touch = e.pointerType !== 'mouse';
    const button = MAC && e.ctrlKey && !touch && e.button === 0 ? 2 : e.button;
    const { clientWidth: width, clientHeight: height } = element;
    const pointer = {
      x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, button, at: performance.now(),
      role: 'look', zone: touch && canWalk() && inStickZone(e.clientX, e.clientY, width, height),
    };
    const first = [...pointers.entries()][0];
    pointers.set(e.pointerId, pointer);
    try {
      element.setPointerCapture(e.pointerId);
    } catch { /* the pointer may already be gone */ }
    cancelHold();
    onHover?.(null);
    if (first) {
      const [firstId, firstPointer] = first;
      const second = secondFinger({
        firstInStickZone: firstPointer.zone, stickActive: stickPointer !== null,
        gapMs: pointer.at - firstPointer.at, secondX: e.clientX, width,
      });
      gestured = true;
      held = false;
      if (second === 'look' && stickPointer === null) startStick(firstId, firstPointer);
      // A finger that landed for a pinch must not turn into a stick half way.
      if (second === 'pinch') for (const p of pointers.values()) p.zone = false;
      pointer.zone = false;
      pinch = looking().length > 1 ? measure() : null;
    } else if (touch && button === 0) {
      startHold(pointer);
    }
  }

  function move(e) {
    const p = pointers.get(e.pointerId);
    if (!p) {
      if (e.pointerType === 'mouse' && enabled()) onHover?.({ x: e.clientX, y: e.clientY });
      return;
    }
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (held) return; // the menu is up; the finger may wander

    if (p.role === 'stick') {
      moveStick(p);
      return;
    }
    if (looking().length > 1) {
      const next = measure();
      if (pinch) {
        if (next.dist > 0 && pinch.dist > 0) onZoom(pinch.dist / next.dist);
        const turn = next.angle - pinch.angle;
        onTwist(Math.atan2(Math.sin(turn), Math.cos(turn)));
        onRotate((next.x - pinch.x) * 0.7, (next.y - pinch.y) * 0.7);
      }
      pinch = next;
      return;
    }

    const touch = e.pointerType !== 'mouse';
    const travelled = Math.hypot(p.x - p.startX, p.y - p.startY) > (touch ? TOUCH_SLOP : MOUSE_SLOP);
    if (travelled && !p.dragging) {
      p.dragging = true;
      gestured = true;
      cancelHold();
      if (p.zone && stickPointer === null) {
        startStick(e.pointerId, p);
        return;
      }
      if (touch || p.button === 2 || p.button === 1) onRotate(p.x - p.startX, p.y - p.startY);
      return;
    }
    // Touch drags rotate; with a mouse only the right or middle button does.
    if (p.dragging && (touch || p.button === 2 || p.button === 1)) onRotate(dx, dy);
  }

  function release(e, cancelled) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    cancelHold();
    if (e.pointerId === stickPointer) endStick();
    pinch = looking().length > 1 ? measure() : null;
    if (cancelled || gestured || pointers.size > 0 || !enabled()) return;
    // A right button that never dragged opens the menu; one that did, rotated.
    if (p.button === 2) {
      if (!held) onContext(e.clientX, e.clientY, false);
    } else if (p.button === 0 && !spent) {
      onTap(e.clientX, e.clientY);
    }
  }

  element.addEventListener('pointerdown', down);
  element.addEventListener('pointermove', move);
  element.addEventListener('pointerup', (e) => release(e, false));
  element.addEventListener('pointercancel', (e) => release(e, true));
  element.addEventListener('lostpointercapture', (e) => release(e, true));
  element.addEventListener('pointerleave', () => onHover?.(null));
  element.addEventListener('contextmenu', (e) => e.preventDefault());
  element.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!enabled()) return;
    const pixels = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    // Trackpad pinches arrive as ctrl+wheel with small deltas.
    onZoom(Math.exp(pixels * (e.ctrlKey ? 0.01 : 0.0012)));
  }, { passive: false });

  // ---- keyboard
  const walk = { up: false, down: false, left: false, right: false };
  const look = {
    turnLeft: false, turnRight: false, zoomIn: false, zoomOut: false, tiltUp: false, tiltDown: false,
  };
  const pressed = new Map(); // key code -> [set, name], so W and Up can overlap

  function sync() {
    for (const set of [walk, look]) for (const name in set) set[name] = false;
    for (const [set, name] of pressed.values()) set[name] = true;
  }

  function clearKeys() {
    pressed.clear();
    sync();
  }

  window.addEventListener('keydown', (e) => {
    if (!enabled() || e.defaultPrevented || hasModifier(e) || isTypingTarget(e.target)) return;
    const step = walkKey(e);
    const turn = step ? null : lookKey(e);
    if (!step && !turn) return;
    pressed.set(e.code || e.key, step ? [walk, step] : [look, turn]);
    sync();
    // The arrows would otherwise scroll the page or walk through menu buttons.
    if (canWalk() || turn) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (!pressed.delete(e.code || e.key)) return;
    sync();
  });
  // macOS never sends keyup for keys held with cmd, so a chord lets go of them all.
  window.addEventListener('keydown', (e) => {
    if (hasModifier(e) && pressed.size) clearKeys();
  });
  window.addEventListener('focusin', (e) => {
    if (isTypingTarget(e.target)) clearKeys();
  });

  function reset() {
    clearKeys();
    cancelHold();
    pointers.clear();
    pinch = null;
    endStick();
  }
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) reset();
  });

  return {
    reset,
    /** Held camera keys turn, tilt and zoom smoothly. */
    update(dt) {
      if (!enabled()) return;
      const turn = (look.turnLeft ? 1 : 0) - (look.turnRight ? 1 : 0);
      const tilt = (look.tiltUp ? 1 : 0) - (look.tiltDown ? 1 : 0);
      if (turn || tilt) onRotate(turn * TURN_SPEED * dt, tilt * TURN_SPEED * 0.6 * dt);
      const zoom = (look.zoomOut ? 1 : 0) - (look.zoomIn ? 1 : 0);
      if (zoom) onZoom(Math.exp(zoom * ZOOM_SPEED * dt));
    },
    /** The walk being asked for, x right and y forward, or null. */
    get stick() {
      if (!enabled() || !canWalk()) return null;
      if (stickPointer !== null) return thumb.x || thumb.y ? thumb : null;
      const stick = keysToStick(walk);
      return stick.x || stick.y ? stick : null;
    },
    get stickVisible() { return !base.hidden; },
  };
}
