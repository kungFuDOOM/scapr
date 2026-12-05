// Bank storage (item id -> quantity, saved between visits) and the moves between
// it and the bag. The panel is bankPanel.js.
import { ITEMS } from './items.js';
import { read, write } from './storage.js';
import { log } from './messages.js';

const KEY = 'scaper.bank';
export const BANK_STACKS = 200;

export function createBank(inventory) {
  const items = Object.fromEntries(Object.entries(read(KEY) ?? {})
    .filter(([id, qty]) => Object.hasOwn(ITEMS, id) && Number.isInteger(qty) && qty > 0)
    .slice(0, BANK_STACKS));
  write(KEY, items);
  const listeners = [];

  const stacks = () => Object.keys(items).length;
  const hasRoom = (id) => Object.hasOwn(items, id) || stacks() < BANK_STACKS;

  /** Change the stored quantity of `id`; returns the new total. */
  function adjust(id, delta) {
    if (!Object.hasOwn(ITEMS, id)) return 0;
    const total = Math.max(0, (items[id] ?? 0) + Math.trunc(delta));
    if (!total) delete items[id];
    else if (hasRoom(id)) items[id] = total;
    write(KEY, items);
    listeners.forEach((fn) => fn());
    return items[id] ?? 0;
  }

  /** Move up to `n` of `id` from the bag (slot `first` first); returns how many. */
  function deposit(id, n = 1, first = -1) {
    if (!Object.hasOwn(ITEMS, id)) return 0;
    if (!hasRoom(id)) {
      log('Your bank is full.', 'warn');
      return 0;
    }
    const moved = inventory.take(id, n, first);
    if (moved) adjust(id, moved);
    return moved;
  }

  /** Empty the bag into the bank; returns how many items moved. */
  function depositAll() {
    const ids = [...new Set(inventory.slots.filter(Boolean).map((s) => s.id))];
    return ids.reduce((sum, id) => sum + deposit(id, Infinity), 0);
  }

  /** Move up to `n` of `id` into the bag, as far as it has room; returns how many. */
  function withdraw(id, n = 1) {
    const wanted = Math.floor(Math.min(n, items[id] ?? 0));
    if (!(wanted >= 1)) return 0;
    const moved = inventory.add(id, wanted);
    if (moved) adjust(id, -moved);
    if (moved < wanted) log('Your bag is full.', 'warn');
    return moved;
  }

  return {
    items,
    adjust,
    deposit,
    depositAll,
    withdraw,
    stacks,
    countOf: (id) => items[id] ?? 0,
    onChange: (fn) => listeners.push(fn),
  };
}
