// 28-slot inventory. Every item takes one slot.
export const SLOTS = 28;

export const ITEMS = {
  logs: { name: 'Logs' }, // icons live in icons.js, keyed by item id
  ore: { name: 'Ore' },
};

export function createInventory() {
  const slots = new Array(SLOTS).fill(null);
  const listeners = [];
  const changed = () => listeners.forEach((fn) => fn());
  const count = () => slots.filter(Boolean).length;
  const isFull = () => !slots.includes(null);

  return {
    slots,
    count,
    isFull,
    /** Returns false if there was no room. */
    add(item) {
      const index = slots.indexOf(null);
      if (index < 0) return false;
      slots[index] = item;
      changed();
      return true;
    },
    remove(index) {
      const item = slots[index];
      slots[index] = null;
      changed();
      return item;
    },
    clear() {
      slots.fill(null);
      changed();
    },
    onChange: (fn) => listeners.push(fn),
  };
}
