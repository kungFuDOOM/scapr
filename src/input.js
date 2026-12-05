// Pointer, touch, wheel and keyboard input on the game canvas.
import * as THREE from 'three';

const MOUSE_SLOP = 6; // px of travel before a press stops counting as a click
const TOUCH_SLOP = 10;

export function createInput(element, { enabled, onTap, onRotate, onTwist, onZoom }) {
  const pointers = new Map();
  let gestured = false; // true once this press became a drag or multi-touch
  let pinch = null;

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
    if (pointers.size === 0) gestured = false;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, button: e.button });
    element.setPointerCapture(e.pointerId);
    if (pointers.size > 1) {
      gestured = true;
      pinch = measure();
    }
  }

  function move(e) {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    p.x = e.clientX;
    p.y = e.clientY;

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
    if (Math.hypot(p.x - p.startX, p.y - p.startY) > (touch ? TOUCH_SLOP : MOUSE_SLOP)) gestured = true;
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
    pinch = pointers.size > 1 ? measure() : null;
    if (cancelled || gestured || pointers.size > 0 || p.button !== 0) return;
    const rect = element.getBoundingClientRect();
    onTap(new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    ));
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
    if (e.key === 'ArrowLeft') onRotate(24, 0);
    else if (e.key === 'ArrowRight') onRotate(-24, 0);
    else if (e.key === 'ArrowUp') onZoom(0.9);
    else if (e.key === 'ArrowDown') onZoom(1.1);
    else return;
    e.preventDefault();
  });
}
