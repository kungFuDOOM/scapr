// The bag: 28 slots, saved between visits. Only stackable items share a slot.
import { ITEMS, ITEM_ALIASES } from './items.js';
import { read, write } from './storage.js';

export const SLOTS = 28;
const KEY = 'scaper.bag';
const MAX_STACK = 2 ** 31 - 1;

/** A saved slot back as { id, qty }, or null if empty or unknown. */
function revive(entry) {
  const id = ITEM_ALIASES[entry?.id] ?? entry?.id;
  if (!Object.hasOwn(ITEMS, id ?? '')) return null;
  const qty = ITEMS[id].stackable ? Math.min(MAX_STACK, Math.max(1, Math.floor(entry.qty) || 1)) : 1;
  return { id, qty };
}

export function createInventory() {
  const saved = read(KEY);
  /** Each slot is null or { id, qty }. */
  const slots = Array.from({ length: SLOTS }, (_, k) => revive(saved?.[k]));
  const listeners = [];

  function changed() {
    write(KEY, slots);
    listeners.forEach((fn) => fn());
  }

  const count = () => slots.reduce((n, s) => n + (s ? 1 : 0), 0);
  const isFull = () => !slots.includes(null);
  const stackOf = (id) => (ITEMS[id].stackable ? slots.find((s) => s?.id === id) : undefined);
  /** Is there room for at least one more of `id`? */
  const canAdd = (id) => Boolean(stackOf(id)) || !isFull();

  /** Adds up to `n`; returns how many fitted. */
  function add(id, n = 1) {
    n = Math.floor(n);
    if (!Object.hasOwn(ITEMS, id) || !(n >= 1)) return 0;
    let added = 0;
    if (ITEMS[id].stackable) {
      let stack = stackOf(id);
      if (!stack) {
        const index = slots.indexOf(null);
        if (index < 0) return 0;
        stack = slots[index] = { id, qty: 0 };
      }
      added = Math.min(n, MAX_STACK - stack.qty);
      stack.qty += added;
    } else {
      for (let k = 0; k < SLOTS && added < n; k++) {
        if (slots[k]) continue;
        slots[k] = { id, qty: 1 };
        added++;
      }
    }
    if (added) changed();
    return added;
  }

  /** Empties a slot and returns what was in it. */
  function remove(index) {
    const entry = slots[index];
    if (!entry) return null;
    slots[index] = null;
    changed();
    return entry;
  }

  /**
   * Take up to `n` of `id` out of the bag, from slot `first` if it holds that
   * item and then in slot order; returns how many came out.
   */
  function take(id, n = 1, first = -1) {
    n = Math.floor(n);
    let taken = 0;
    for (let k = -1; k < SLOTS && taken < n; k++) {
      const index = k < 0 ? first : k;
      const entry = slots[index];
      if (!entry || entry.id !== id) continue;
      const amount = Math.min(entry.qty, n - taken);
      entry.qty -= amount;
      taken += amount;
      if (!entry.qty) slots[index] = null;
    }
    if (taken) changed();
    return taken;
  }

  return {
    slots,
    take,
    count,
    isFull,
    canAdd,
    add,
    remove,
    countOf: (id) => slots.reduce((n, s) => n + (s?.id === id ? s.qty : 0), 0),
    clear() {
      slots.fill(null);
      changed();
    },
    onChange: (fn) => listeners.push(fn),
  };
}
