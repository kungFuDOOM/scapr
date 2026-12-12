// The Exchange: live simulated city market where players buy & sell shares with
// in-game cash, build a portfolio, and level up Trading.
import { button, el } from './dom.js';
import { createWindow } from './windows.js';

export const EXCHANGE_NOTICE = 'The Exchange is live! Buy & sell city tickers for cash and Crafting XP.';
const fmt = new Intl.NumberFormat('en-US');

export function createExchangePanel(root, { market, economy, audio, onXp, onNotify, onOpen, onClose }) {
  const win = createWindow(root, 'exchange', 'The Exchange', {
    onOpen() {
      render();
      onOpen?.();
    },
    onClose,
  });

  const cashChip = el('span', 'badge cash-badge', win.extra, '$0');
  const summary = el('div', 'exchange-bar', win.body);
  const portVal = el('strong', '', summary, 'Portfolio: $0');
  el('small', '', summary, 'Simulated play-money market · +Crafting XP');

  const tape = el('div', 'tape', win.body);
  tape.setAttribute('aria-hidden', 'true');
  const run = el('div', 'tape-run', tape);
  const chips = [0, 1].flatMap(() => market.tickers.map((t) => ({ t, node: el('span', '', run) })));

  const rows = el('div', 'tape-rows', win.body);
  const lines = market.tickers.map((t) => {
    const row = el('div', 'tape-row live', rows);
    const meta = el('div', 'tr-meta', row);
    el('b', '', meta, t.symbol);
    const owned = el('small', '', meta, t.name);
    const quote = el('div', 'tr-quote', row);
    const price = el('span', '', quote);
    const change = el('em', '', quote);
    const btns = el('div', 'trade-btns', row);

    const buy1 = button('action primary sm', btns, 'Buy', () => tradeBuy(t, 1));
    const sell1 = button('action sm', btns, 'Sell', () => tradeSell(t, 1));
    const sellAll = button('action sm', btns, 'All', () => tradeSell(t, economy.holdings[t.symbol] ?? 0));
    return { t, row, owned, price, change, buy1, sell1, sellAll };
  });

  function tradeBuy(t, qty) {
    const res = economy.buyStock(t.symbol, t.price, qty);
    if (!res.ok) {
      onNotify?.(`Need $${res.cost} to buy ${t.symbol}.`, 'warn');
      return;
    }
    audio?.play('cash');
    onXp?.('crafting', Math.max(8, Math.round(res.total / 12)));
    onNotify?.(`Bought ${res.shares} ${t.symbol} for $${res.total}.`, 'good');
    render();
  }

  function tradeSell(t, qty) {
    if (qty <= 0) return;
    const res = economy.sellStock(t.symbol, t.price, qty);
    if (!res.ok) return;
    audio?.play('cash');
    onXp?.('crafting', Math.max(10, Math.round(res.proceeds / 10)));
    const pnl = res.profit >= 0 ? `+$${res.profit}` : `-$${Math.abs(res.profit)}`;
    onNotify?.(`Sold ${res.shares} ${t.symbol} for $${res.proceeds} (${pnl}).`, res.profit >= 0 ? 'good' : 'info');
    render();
  }

  const percent = (t) => (t.price / t.open - 1) * 100;
  const changeText = (p) => `${p < 0 ? '▼' : '▲'} ${Math.abs(p).toFixed(2)}%`;

  function render() {
    if (!win.isOpen) return;
    cashChip.textContent = `$${fmt.format(economy.cash)}`;
    let holdingsTotal = 0;

    for (const { t, node } of chips) {
      const p = percent(t);
      node.textContent = `${t.symbol} ${changeText(p)}`;
      node.classList.toggle('down', p < 0);
    }
    for (const { t, row, owned, price, change, buy1, sell1, sellAll } of lines) {
      const p = percent(t);
      const shares = economy.holdings[t.symbol] ?? 0;
      holdingsTotal += Math.round(shares * t.price);
      owned.textContent = shares > 0 ? `${t.name} · ${shares} sh` : t.name;
      price.textContent = `$${t.price.toFixed(t.price < 10 ? 3 : 2)}`;
      change.textContent = changeText(p);
      row.classList.toggle('down', p < 0);
      buy1.disabled = economy.cash < Math.ceil(t.price);
      sell1.disabled = shares <= 0;
      sellAll.disabled = shares <= 0;
    }
    portVal.textContent = `Portfolio: $${fmt.format(holdingsTotal)}`;
  }

  market.onTick(render);
  economy.onChange(render);

  return { open: win.open, close: win.close, get isOpen() { return win.isOpen; } };
}
