// The context menu: a small glass list at the pointer. It knows nothing of the
// world; interactions.js decides what goes in it.
const EDGE = 8; // px kept clear of the screen edges
const FINGER = 16; // px between a long-pressing finger and the menu

/**
 * Options are { verb, target?, tone?, run? }; the first is the default and is
 * shown in bold. One without `run` only closes the menu.
 */
export function createContextMenu(root) {
  const menu = document.createElement('div');
  menu.className = 'context-menu glass';
  menu.setAttribute('role', 'menu');
  menu.setAttribute('aria-label', 'Actions');
  menu.tabIndex = -1;
  menu.hidden = true;
  root.append(menu);

  let shown = null; // { options, x, y, meta }
  let previousFocus = null;
  let armed = null; // the row that was pressed since the menu opened

  function close() {
    if (!shown) return false;
    shown = null;
    const held = menu.contains(document.activeElement);
    menu.hidden = true;
    menu.replaceChildren();
    if (held) {
      document.activeElement?.blur();
      if (previousFocus?.isConnected && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
    }
    previousFocus = null;
    return true;
  }

  function choose(index) {
    const option = shown?.options[index];
    if (!option) return false;
    close();
    option.run?.();
    return true;
  }

  function row(option, index) {
    const item = document.createElement('button');
    item.type = 'button';
    item.setAttribute('role', 'menuitem');
    item.tabIndex = -1;
    if (index === 0) item.className = 'default';
    const verb = document.createElement('span');
    verb.textContent = option.verb;
    item.append(verb);
    if (option.target) {
      const target = document.createElement('span');
      target.className = `tone-${option.tone}`;
      target.textContent = option.target;
      item.append(' ', target);
    }
    item.addEventListener('pointerdown', () => { armed = item; });
    item.addEventListener('click', (e) => {
      // The release that ends a long press must not pick whatever it lands on.
      if (e.detail === 0 || armed === item) choose(index);
    });
    return item;
  }

  /** Show `options` at (x, y) in CSS pixels, kept wholly on screen. */
  function open(options, x, y, { touch = false, ...meta } = {}) {
    close();
    shown = { options, x, y, meta };
    armed = null;
    previousFocus = document.activeElement;
    menu.replaceChildren(...options.map(row));
    menu.classList.toggle('touch', touch);
    menu.hidden = false;
    menu.scrollTop = 0;
    const width = menu.offsetWidth;
    const height = menu.offsetHeight;
    const maxX = root.clientWidth - width - EDGE;
    const maxY = root.clientHeight - height - EDGE;
    // A mouse gets the menu hanging from the cursor; a finger must not cover it.
    let top = touch ? y + FINGER : y - EDGE;
    if (touch && top > maxY) top = y - FINGER - height;
    menu.style.left = `${Math.max(EDGE, Math.min(maxX, x - width / 2))}px`;
    menu.style.top = `${Math.max(EDGE, Math.min(maxY, top))}px`;
    menu.focus({ preventScroll: true });
  }

  function step(by) {
    const rows = [...menu.children];
    const at = rows.indexOf(document.activeElement);
    const next = at < 0 ? (by > 0 ? 0 : rows.length - 1) : (at + by + rows.length) % rows.length;
    rows[next].focus();
  }

  // Ahead of every other key handler, so an open menu owns Escape and arrows.
  window.addEventListener('keydown', (e) => {
    if (!shown) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowDown') step(1);
    else if (e.key === 'ArrowUp') step(-1);
    else if (e.key === 'Enter' && document.activeElement === menu) choose(0);
    else if (e.key === 'Tab') return void close();
    else if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  // Presses on the canvas are left to input.js, which swallows the tap.
  window.addEventListener('pointerdown', (e) => {
    if (shown && !menu.contains(e.target) && e.target.tagName !== 'CANVAS') close();
  }, true);
  window.addEventListener('wheel', (e) => {
    if (!menu.contains(e.target)) close();
  }, { capture: true, passive: true });
  window.addEventListener('resize', close);
  menu.addEventListener('contextmenu', (e) => e.preventDefault());

  return {
    open,
    close,
    choose,
    get isOpen() { return Boolean(shown); },
    /** A snapshot for tests and other features. */
    get state() {
      if (!shown) return { open: false, options: [] };
      const { left, top, width, height } = menu.getBoundingClientRect();
      return {
        open: true,
        x: shown.x,
        y: shown.y,
        rect: { x: left, y: top, width, height },
        ...shown.meta,
        options: shown.options.map(({ verb, target, tone, entityId, action }, index) => ({
          index, label: target ? `${verb} ${target}` : verb, verb, target, tone, entityId, action, default: index === 0,
        })),
      };
    },
  };
}
