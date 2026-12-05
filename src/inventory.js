// 28-slot inventory. Every item takes one slot.
export const SLOTS = 28;

export const ITEMS = {
  logs: {
    name: 'Logs',
    icon: '<svg viewBox="0 0 32 32"><path fill="#8a5a36" d="M5 12l17-7 6 8-17 8z"/><path fill="#6a4226" d="M11 21l17-8v6l-17 8z"/><path fill="#e0bb80" d="M5 12l6 9v6l-6-9z"/></svg>',
  },
  ore: {
    name: 'Ore',
    icon: '<svg viewBox="0 0 32 32"><path fill="#8b8f96" d="M4 22l5-12 10-4 9 9-3 11-13 2z"/><path fill="#a9adb4" d="M9 10l10-4-2 10z"/><path fill="#e39a52" d="M11 18l5-2 2 5-5 2zM20 12l4 3-3 3z"/></svg>',
  },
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
