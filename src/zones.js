// Tracks which district the player is in and reports each entry once.
import { districtAt } from './world/districts.js';

const MARGIN = 1.2; // tiles past a border before it counts, so edges don't flicker
const REPEAT_MS = 8000; // don't announce the same district again this soon

export function createZones(onEnter) {
  let current = null;
  const announced = new Map();

  function update(position) {
    const next = districtAt(position.x, position.z, current ? MARGIN : 0);
    if (!next || next === current) return;
    current = next;
    const now = performance.now();
    if (now - (announced.get(next.id) ?? -Infinity) < REPEAT_MS) return;
    announced.set(next.id, now);
    onEnter(next);
  }

  /** Forget the history, so the next update announces wherever we are. */
  function reset() {
    current = null;
    announced.clear();
  }

  return { update, reset, get current() { return current; } };
}
