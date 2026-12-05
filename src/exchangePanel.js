// The Exchange, not yet open: a notice and a make-believe ticker. No trading.
import { el } from './dom.js';
import { createWindow } from './windows.js';

export const EXCHANGE_NOTICE = 'The Exchange opens soon. Play money only.';

/** `market` is the shared simulated one from market.js. */
export function createExchangePanel(root, { market, onOpen, onClose }) {
  const win = createWindow(root, 'exchange', 'The Exchange', {
    onOpen() {
      render();
      onOpen?.();
    },
    onClose,
  });
  el('span', 'badge', win.extra, 'Play money');
  el('p', 'exchange-notice', win.body, EXCHANGE_NOTICE);
  const tape = el('div', 'tape', win.body);
  tape.setAttribute('aria-hidden', 'true');
  const run = el('div', 'tape-run', tape);
  // two copies, so the scroll can wrap without a gap
  const chips = [0, 1].flatMap(() => market.tickers.map((t) => ({ t, node: el('span', '', run) })));
  const rows = el('div', 'tape-rows', win.body);
  const lines = market.tickers.map((t) => {
    const row = el('div', 'tape-row', rows);
    el('b', '', row, t.symbol);
    el('small', '', row, t.name);
    return { t, row, price: el('span', '', row), change: el('em', '', row) };
  });
  el('p', 'note', win.body, 'Faux ticker. Made-up prices with no real value. There is nothing to buy or sell yet.');

  const percent = (t) => (t.price / t.open - 1) * 100;
  const change = (p) => `${p < 0 ? '▼' : '▲'} ${Math.abs(p).toFixed(2)}%`;

  function render() {
    if (!win.isOpen) return;
    for (const { t, node } of chips) {
      const p = percent(t);
      node.textContent = `${t.symbol} ${change(p)}`;
      node.classList.toggle('down', p < 0);
    }
    for (const { t, row, price, change: cell } of lines) {
      const p = percent(t);
      price.textContent = `$${t.price.toFixed(t.price < 10 ? 3 : 2)}`;
      cell.textContent = change(p);
      row.classList.toggle('down', p < 0);
    }
  }
  market.onTick(render);

  return { open: win.open, close: win.close, get isOpen() { return win.isOpen; } };
}
