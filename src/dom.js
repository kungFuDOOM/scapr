// Small helpers for building the HUD.
import { ICONS } from './icons.js';

export function el(tag, className, parent, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  parent?.append(node);
  return node;
}

/** `name` is a key of ICONS; the markup is static. */
export function icon(name, parent, className = 'icon') {
  const node = el('span', className, parent);
  node.innerHTML = ICONS[name];
  return node;
}

export function button(className, parent, text, onClick) {
  const b = el('button', className, parent, text);
  b.type = 'button';
  b.addEventListener('click', onClick);
  return b;
}
