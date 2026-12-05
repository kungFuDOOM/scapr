// The bank window: stored stacks above (or left), the bag below (or right). Tap
// to move the chosen quantity across; hold or right-click a bag item to send all
// of its kind.
import { button, el } from './dom.js';
import { BANK_STACKS } from './bank.js';
import { SLOTS } from './inventory.js';
import { ITEMS } from './items.js';
import { ICONS } from './icons.js';
import { createWindow } from './windows.js';

const HOLD = 450; // ms, as for the context menu
const DRIFT = 10; // px a held finger may wander
const QUANTITIES = [[1, '1'], [5, '5'], [Infinity, 'All']];

const compact = new Intl.NumberFormat('en-US', { notation: 'compact' });
const number = new Intl.NumberFormat('en-US');

/** `onHold` runs after a long press or a right-click; that press is then spent. */
function holdable(node, onHold) {
  let timer = 0;
  let held = false;
  let start = null;
  const cancel = () => clearTimeout(timer);
  node.addEventListener('pointerdown', (e) => {
    cancel();
    held = false;
    if (e.button !== 0) return;
    start = { x: e.clientX, y: e.clientY };
    timer = setTimeout(() => {
      held = true;
      onHold();
    }, HOLD);
  });
  node.addEventListener('pointermove', (e) => {
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > DRIFT) cancel();
  });
  for (const type of ['pointerup', 'pointercancel', 'pointerleave']) node.addEventListener(type, cancel);
  node.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    cancel();
    if (!held) onHold();
    if (e.button !== 2) held = true; // a touch long press: swallow its click
  });
  /** Was this click the tail of a long press? */
  return (e) => {
    const spent = held && e.detail !== 0;
    held = false;
    return spent;
  };
}

/** Put item `id` x `qty` (or nothing) into a slot button, touching the DOM only on change. */
function fill(slot, id, qty, showQty) {
  const key = id ? `${id}:${qty}` : '';
  if (slot.dataset.item === key) return;
  slot.dataset.item = key;
  slot.innerHTML = id ? ICONS[id] : ''; // static markup
  if (id && showQty) el('b', 'qty', slot, compact.format(qty));
  const label = id ? `${ITEMS[id].name}${showQty ? ` x ${number.format(qty)}` : ''}` : 'Empty slot';
  slot.setAttribute('aria-label', label);
  slot.title = id ? label : '';
}

export function createBankPanel(root, { bank, inventory, onOpen, onClose }) {
  let quantity = 1;
  let last = null; // the bag item "Deposit all" refers to
  const win = createWindow(root, 'bank', 'Bank', {
    onOpen() {
      last = null;
      render();
      onOpen?.();
    },
    onClose,
  });

  // ---- stored items
  const vault = el('div', 'vault', win.body);
  const bar = el('div', 'bank-bar', vault);
  el('h3', '', bar, 'Stored');
  const choices = el('div', 'segmented', bar);
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Quantity per tap');
  const toggles = QUANTITIES.map(([value, text]) => {
    const b = button('', choices, text, () => setQuantity(value));
    b.dataset.testid = `bank-qty-${text.toLowerCase()}`;
    return [value, b];
  });
  const scroller = el('div', 'bank-scroll', vault);
  const stored = el('div', 'bank-grid', scroller);
  const empty = el('p', 'note', scroller, 'Nothing stored yet. Tap something in your bag to deposit it.');
  const tiles = new Map(); // item id -> button

  function setQuantity(value) {
    quantity = value;
    for (const [v, b] of toggles) b.setAttribute('aria-pressed', String(v === quantity));
  }
  setQuantity(1);

  function tileFor(id) {
    let tile = tiles.get(id);
    if (!tile) {
      tile = button('slot', stored, '', () => bank.withdraw(id, quantity));
      tile.dataset.bankItem = id;
      tiles.set(id, tile);
    }
    return tile;
  }

  // ---- the bag
  const pocket = el('div', 'pocket', win.body);
  const pocketBar = el('div', 'bank-bar', pocket);
  el('h3', '', pocketBar, 'Your bag');
  const used = el('span', 'extra', pocketBar);
  const grid = el('div', 'bag-grid', pocket);
  const slots = Array.from({ length: SLOTS }, (_, index) => {
    const slot = button('slot', grid, '', (e) => {
      if (spent(e)) return;
      const entry = inventory.slots[index];
      if (!entry) return;
      last = entry.id;
      bank.deposit(entry.id, quantity, index);
      render();
    });
    const spent = holdable(slot, () => {
      const entry = inventory.slots[index];
      if (!entry) return;
      last = entry.id;
      bank.deposit(entry.id, Infinity, index);
      render();
    });
    return slot;
  });
  const actions = el('div', 'bank-actions', pocket);
  const allOfType = button('action', actions, '', () => {
    if (last) bank.deposit(last, Infinity);
    render();
  });
  allOfType.dataset.testid = 'deposit-type';
  const everything = button('action', actions, 'Deposit all items', () => bank.depositAll());
  everything.dataset.testid = 'deposit-all';

  function render() {
    if (!win.isOpen) return;
    for (const [id, tile] of tiles) {
      if (bank.items[id]) continue;
      tile.remove();
      tiles.delete(id);
    }
    for (const [id, qty] of Object.entries(bank.items)) fill(tileFor(id), id, qty, true);
    empty.hidden = tiles.size > 0;
    slots.forEach((slot, index) => {
      const entry = inventory.slots[index];
      fill(slot, entry?.id, entry?.qty, Boolean(entry && ITEMS[entry.id].stackable));
    });
    const count = inventory.count();
    used.textContent = `${count}/${SLOTS}`;
    used.classList.toggle('full', count === SLOTS);
    win.extra.textContent = `${bank.stacks()}/${BANK_STACKS} stacks`;
    const have = last && inventory.countOf(last) > 0;
    allOfType.disabled = !have;
    allOfType.textContent = have ? `Deposit all ${ITEMS[last].name}` : 'Deposit all of one';
    everything.disabled = count === 0;
  }
  inventory.onChange(render);
  bank.onChange(render);

  return {
    open: win.open,
    close: win.close,
    setQuantity: (value) => setQuantity(value === 'all' ? Infinity : value),
    get isOpen() { return win.isOpen; },
    /** A snapshot for tests. */
    get state() {
      return { open: win.isOpen, quantity: quantity === Infinity ? 'all' : quantity, items: { ...bank.items } };
    },
  };
}
