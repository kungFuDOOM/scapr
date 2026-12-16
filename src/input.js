// Pointer, touch, wheel and keyboard input on the game canvas.
const MOUSE_SLOP = 6; // px of travel before a press stops counting as a click
const TOUCH_SLOP = 10;
const LONG_PRESS = 450; // ms a still finger takes to open the context menu
const MAC = /Mac/.test(navigator.platform); // where ctrl+click is a right-click

/**
 * `onTap(x, y)` and `onContext(x, y, touch)` take client pixels; the latter is a
 * right-click or a long press. `onPress()` runs on every press and returns true
 * if the press was spent dismissing something, so it must not also tap.
 */
export function createInput(element, {
  enabled, onPress, onTap, onContext, onRotate, onTwist, onZoom, allowLookKeys = () => true,
}) {
  const pointers = new Map();
  let gestured = false; // true once this press became a drag or multi-touch
  let spent = false; // true if this press must not end in a tap
  let held = false; // true once this press became a long press
  let holdTimer = 0;
  let pinch = null;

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

  const measure = () => {
    const [a, b] = [...pointers.values()];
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
    const dismissed = onPress();
    if (pointers.size === 0) {
      gestured = held = false;
      spent = dismissed;
    }
    const button = MAC && e.ctrlKey && e.pointerType === 'mouse' && e.button === 0 ? 2 : e.button;
    const pointer = { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, button };
    pointers.set(e.pointerId, pointer);
    element.setPointerCapture(e.pointerId);
    cancelHold();
    if (pointers.size > 1) {
      gestured = true;
      held = false;
      pinch = measure();
    } else if (e.pointerType !== 'mouse' && button === 0) {
      startHold(pointer);
    }
  }

  function move(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    if (held) return; // the menu is up; the finger may wander

    if (pointers.size > 1) {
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
    const wasGesture = gestured;
    if (Math.hypot(p.x - p.startX, p.y - p.startY) > (touch ? TOUCH_SLOP : MOUSE_SLOP)) {
      gestured = true;
      cancelHold();
    }
    // Touch drags rotate; with a mouse only the right or middle button does.
    if (gestured && (touch || p.button === 2 || p.button === 1)) {
      if (wasGesture) onRotate(dx, dy);
      else onRotate(p.x - p.startX, p.y - p.startY);
    }
  }

  function release(e, cancelled) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    pointers.delete(e.pointerId);
    cancelHold();
    pinch = pointers.size > 1 ? measure() : null;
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
  element.addEventListener('contextmenu', (e) => e.preventDefault());
  element.addEventListener('wheel', (e) => {
    e.preventDefault();
    if (!enabled()) return;
    const pixels = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
    // Trackpad pinches arrive as ctrl+wheel with small deltas.
    onZoom(Math.exp(pixels * (e.ctrlKey ? 0.01 : 0.0012)));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (!enabled()) return; // the menus need the arrow keys
    if (!allowLookKeys()) return; // arrows steer the car while driving
    if (e.key === 'ArrowLeft') onRotate(24, 0);
    else if (e.key === 'ArrowRight') onRotate(-24, 0);
    else if (e.key === 'ArrowUp') onZoom(0.9);
    else if (e.key === 'ArrowDown') onZoom(1.1);
    else return;
    e.preventDefault();
  });
}
