// A modal window over the HUD, for things bigger than a dock panel. It closes
// from its button, on Escape or with a tap on the dimmed surround.
import { button, el, icon } from './dom.js';

export function createWindow(root, key, title, { onOpen, onClose } = {}) {
  const shade = el('div', `window-shade ${key}-shade`, root);
  shade.hidden = true;
  const node = el('section', `window glass ${key}-window`, shade);
  node.setAttribute('role', 'dialog');
  node.setAttribute('aria-modal', 'true');
  node.setAttribute('aria-label', title);
  const head = el('div', 'panel-head', node);
  el('h2', '', head, title);
  const extra = el('span', 'extra', head);
  const dismiss = button('close', head, '', () => close());
  dismiss.setAttribute('aria-label', `Close ${title}`);
  icon('close', dismiss);
  const body = el('div', 'window-body', node);

  function close() {
    if (shade.hidden) return false;
    shade.hidden = true;
    if (node.contains(document.activeElement)) document.activeElement.blur();
    root.classList.toggle('window-open', Boolean(root.querySelector('.window-shade:not([hidden])')));
    onClose?.();
    return true;
  }
  function open() {
    if (!shade.hidden) return;
    shade.hidden = false;
    root.classList.add('window-open');
    onOpen?.();
  }

  // A press and release both on the surround; a drag out of the window is not one.
  let pressed = false;
  shade.addEventListener('pointerdown', (e) => { pressed = e.target === shade; });
  shade.addEventListener('click', (e) => {
    if (pressed && e.target === shade) close();
    pressed = false;
  });
  shade.addEventListener('contextmenu', (e) => e.preventDefault());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
  });

  return { node, extra, body, open, close, get isOpen() { return !shade.hidden; } };
}
