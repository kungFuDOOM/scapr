// The game-message log. Anything may call `log`; the HUD listens.
export const LOG_LIMIT = 100;

/** Oldest first: { text, kind } where kind is '' | 'good' | 'warn'. */
export const history = [];
const listeners = [];

export function log(message, kind = '') {
  const entry = { text: String(message), kind };
  history.push(entry);
  if (history.length > LOG_LIMIT) history.shift();
  for (let k = 0; k < listeners.length; k++) listeners[k](entry);
}

export const onMessage = (fn) => listeners.push(fn);
