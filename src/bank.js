// Bank storage: item id -> quantity, saved between visits. A placeholder until
// the bank itself opens (Market Square, BANK.entrance).
import { ITEMS } from './items.js';
import { read, write } from './storage.js';

const KEY = 'scaper.bank';

export function createBank() {
  const items = Object.fromEntries(Object.entries(read(KEY) ?? {})
    .filter(([id, qty]) => Object.hasOwn(ITEMS, id) && Number.isInteger(qty) && qty > 0));
  write(KEY, items);

  /** Change the stored quantity of `id`; returns the new total. */
  function adjust(id, delta) {
    if (!Object.hasOwn(ITEMS, id)) return 0;
    const total = Math.max(0, (items[id] ?? 0) + Math.trunc(delta));
    if (total) items[id] = total;
    else delete items[id];
    write(KEY, items);
    return total;
  }

  return { items, adjust, countOf: (id) => items[id] ?? 0 };
}
