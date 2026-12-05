// A tiny frames-per-second readout in the top bar, refreshed twice a second.
import { el } from './dom.js';

const PERIOD = 0.5; // seconds

export function createFpsCounter(parent) {
  const node = el('output', 'fps glass', parent);
  node.setAttribute('aria-label', 'Frames per second');
  node.hidden = true;
  let frames = 0;
  let time = 0;
  let value = 0;
  const write = () => { node.textContent = value ? `${value} fps` : '– fps'; };

  return {
    /** Call every frame with the real time it took. */
    tick(seconds) {
      if (seconds > 1) return; // the tab was away
      frames += 1;
      time += seconds;
      if (time < PERIOD) return;
      value = Math.round(frames / time);
      frames = time = 0;
      if (!node.hidden) write();
    },
    show(visible) {
      node.hidden = !visible;
      write();
    },
    get value() { return value; },
    get visible() { return !node.hidden; },
  };
}
