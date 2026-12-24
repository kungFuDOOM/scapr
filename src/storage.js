// Guarded localStorage with JSON values. Storage can be blocked (private modes,
// strict cookie settings), so the last written value is also held in memory.
const PREFIX = 'scaper.';
const OLD_KEY = /^scapr[._:-]/;
const memory = new Map();

/** Move keys from the old 'scapr' spelling to 'scaper.', never overwriting. */
function migrate() {
  try {
    const store = window.localStorage;
    const old = [];
    for (let k = 0; k < store.length; k++) if (OLD_KEY.test(store.key(k))) old.push(store.key(k));
    for (const key of old) {
      const next = PREFIX + key.replace(OLD_KEY, '');
      if (store.getItem(next) === null) store.setItem(next, store.getItem(key));
      store.removeItem(key);
    }
  } catch {
    // Nothing to migrate if storage is unavailable.
  }
}
migrate(); // on import, so it runs before anything reads a key

/** The stored value, or null if there is none (or it cannot be read). */
export function read(key) {
  if (memory.has(key)) return memory.get(key);
  try {
    return JSON.parse(window.localStorage.getItem(key));
  } catch {
    return null;
  }
}

/** Everything that counts as progress. Display settings are not on the list. */
export const SAVE_KEYS = ['scaper.character.v1', 'scaper.skills', 'scaper.bag', 'scaper.bank', 'scaper.quests', 'scaper.economy', 'scaper.market'];

const erased = new Set();

/**
 * Remove these keys for good. Later writes to them are ignored, so nothing still
 * running can bring them back before the page reloads.
 */
export function erase(keys) {
  for (const key of keys) {
    erased.add(key);
    memory.delete(key);
    try {
      window.localStorage.removeItem(key);
    } catch {
      // Storage is unavailable, so there is nothing saved to remove.
    }
  }
}

export function write(key, value) {
  if (erased.has(key)) return;
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Kept for this visit only.
  }
}
