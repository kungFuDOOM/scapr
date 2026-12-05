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

export function write(key, value) {
  memory.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Kept for this visit only.
  }
}
