// The Exchange: buy and sell made-up tickers with play money, watch how each
// position is doing, and leave limit orders that fill when the price gets there.
import { button, el } from './dom.js';
import { createWindow } from './windows.js';
import { priceText } from './market.js';
import { ORDER_LIMIT } from './economy.js';

export const EXCHANGE_NOTICE = 'The Exchange is open. Play money only: closing a trade in profit trains Crafting.';
const fmt = new Intl.NumberFormat('en-US');
const cash = (n) => `${n < 0 ? '-' : ''}$${fmt.format(Math.abs(Math.round(n)))}`;
const signed = (n) => `${n < 0 ? '-' : '+'}$${fmt.format(Math.abs(Math.round(n)))}`;
const QUANTITIES = [[1, '1'], [10, '10'], [100, '100'], [Infinity, 'Max']];
const SPARK_W = 64;
const SPARK_H = 24;

/** XP for a closed trade comes from the profit, so churning shares teaches nothing. */
export const tradeXp = (profit) => (profit > 0 ? Math.min(160, Math.max(4, Math.round(profit / 4))) : 0);

/** A polyline for a price history, filling a 64 by 24 box. */
export function sparkPoints(history) {
  const low = Math.min(...history);
  const span = Math.max(...history) - low || 1;
  const last = Math.max(1, history.length - 1);
  return history
    .map((v, n) => `${((n / last) * SPARK_W).toFixed(1)},${(SPARK_H - 2 - ((v - low) / span) * (SPARK_H - 4)).toFixed(1)}`)
    .join(' ');
}

export function createExchangePanel(root, { market, economy, audio, onXp, onNotify, onOpen, onClose }) {
  let quantity = 1;
  const win = createWindow(root, 'exchange', 'The Exchange', {
    onOpen() {
      renderOrders();
      render();
      onOpen?.();
    },
    onClose,
  });

  const cashChip = el('span', 'badge cash-badge', win.extra, '$0');

  // ---- portfolio at a glance
  const summary = el('div', 'folio', win.body);
  const stat = (label, testid) => {
    const cell = el('div', '', summary);
    el('small', '', cell, label);
    const value = el('strong', '', cell, '$0');
    value.dataset.testid = testid;
    return value;
  };
  const worth = stat('Holdings', 'folio-value');
  const gain = stat('On paper', 'folio-gain');
  const realized = stat('Banked', 'folio-realized');

  // ---- how many shares each Buy and Sell moves
  const sizeRow = el('div', 'trade-size', win.body);
  el('span', '', sizeRow, 'Shares per trade');
  const choices = el('div', 'segmented', sizeRow);
  choices.setAttribute('role', 'group');
  choices.setAttribute('aria-label', 'Shares per trade');
  const toggles = QUANTITIES.map(([value, text]) => {
    const b = button('', choices, text, () => {
      quantity = value;
      render();
    });
    b.dataset.testid = `trade-qty-${text.toLowerCase()}`;
    return [value, b];
  });

  // ---- one card per ticker
  const list = el('div', 'tape-rows', win.body);
  const lines = market.tickers.map((t) => {
    const row = el('div', 'stock', list);
    row.dataset.symbol = t.symbol;
    const meta = el('div', 'stock-id', row);
    el('b', '', meta, t.symbol);
    el('small', '', meta, `${t.name} · ${t.kind}`);
    const spark = el('span', 'spark', row);
    spark.innerHTML = `<svg viewBox="0 0 ${SPARK_W} ${SPARK_H}" preserveAspectRatio="none" aria-hidden="true"><polyline/></svg>`;
    const quote = el('div', 'quote', row);
    const price = el('b', '', quote);
    const change = el('small', '', quote);
    const position = el('small', 'stock-pos', row);
    const actions = el('div', 'trade-btns', row);
    const buy = button('action primary sm', actions, 'Buy', () => tradeBuy(t));
    const sell = button('action sm', actions, 'Sell', () => tradeSell(t));
    buy.dataset.testid = `buy-${t.symbol}`;
    sell.dataset.testid = `sell-${t.symbol}`;
    return { t, row, line: spark.querySelector('polyline'), price, change, position, buy, sell };
  });

  const buySize = (t) => (quantity === Infinity ? economy.affordable(t.price) : quantity);
  const sellSize = (t) => Math.min(quantity, economy.holdings[t.symbol] ?? 0);

  function tradeBuy(t) {
    const size = buySize(t);
    const res = size > 0 ? economy.buyStock(t.symbol, t.price, size) : { ok: false, cost: Math.ceil(t.price) };
    if (!res.ok) {
      onNotify?.(res.cost ? `You need $${fmt.format(res.cost)} for that much ${t.symbol}.` : res.reason, 'warn');
      return;
    }
    audio?.play('cash');
    onNotify?.(`Bought ${fmt.format(res.shares)} ${t.symbol} for $${fmt.format(res.total)}.`, 'good');
    render();
  }

  function tradeSell(t) {
    const size = sellSize(t);
    if (size <= 0) return;
    const res = economy.sellStock(t.symbol, t.price, size);
    if (!res.ok) return;
    settle(res.profit);
    onNotify?.(`Sold ${fmt.format(res.shares)} ${t.symbol} for $${fmt.format(res.proceeds)} (${signed(res.profit)}).`, res.profit >= 0 ? 'good' : 'info');
    render();
  }

  function settle(profit) {
    audio?.play('cash');
    const xp = tradeXp(profit);
    if (xp) onXp?.('crafting', xp);
  }

  // ---- limit orders
  const desk = el('details', 'desk', win.body);
  const deskHead = el('summary', '', desk, 'Limit orders');
  const deskCount = el('span', 'extra', deskHead);
  const ticket = el('form', 'ticket', desk);
  ticket.noValidate = true;
  const pick = (label, options) => {
    const node = el('select', '', ticket);
    node.setAttribute('aria-label', label);
    for (const [value, text] of options) el('option', '', node, text).value = value;
    return node;
  };
  const side = pick('Order side', [['buy', 'Buy'], ['sell', 'Sell']]);
  const symbol = pick('Ticker', market.tickers.map((t) => [t.symbol, t.symbol]));
  const field = (label, testid, mode) => {
    const wrap = el('label', '', ticket);
    el('span', '', wrap, label);
    const input = el('input', '', wrap);
    Object.assign(input, { type: 'text', inputMode: mode, autocomplete: 'off', maxLength: 9 });
    input.dataset.testid = testid;
    return input;
  };
  const amount = field('Shares', 'order-qty', 'numeric');
  const limit = field('At price', 'order-limit', 'decimal');
  const place = el('button', 'action primary', ticket, 'Place');
  place.type = 'submit';
  place.dataset.testid = 'order-place';
  const openOrders = el('div', 'orders', desk);

  function suggest() {
    const price = market.quote(symbol.value);
    const target = price * (side.value === 'buy' ? 0.97 : 1.03);
    limit.value = target.toFixed(price < 10 ? 3 : 2);
  }
  amount.value = '1';
  suggest();
  side.addEventListener('change', suggest);
  symbol.addEventListener('change', suggest);

  ticket.addEventListener('submit', (e) => {
    e.preventDefault();
    const res = economy.placeOrder(side.value, symbol.value, Number(amount.value), Number(limit.value));
    if (!res.ok) {
      onNotify?.(res.reason, 'warn');
      return;
    }
    const { order } = res;
    audio?.play('click');
    onNotify?.(`Order placed: ${order.side} ${fmt.format(order.qty)} ${order.symbol} at ${priceText(order.limit)}.`, 'good');
    checkOrders(); // it may already be at the price
  });

  function renderOrders() {
    openOrders.replaceChildren();
    deskCount.textContent = `${economy.orders.length}/${ORDER_LIMIT}`;
    if (!economy.orders.length) {
      el('p', 'note', openOrders, 'No open orders. A buy sets its cash aside and a sell its shares until it fills or you cancel it.');
      return;
    }
    for (const order of economy.orders) {
      const row = el('div', 'order', openOrders);
      el('span', order.side === 'buy' ? 'side-buy' : 'side-sell', row, order.side === 'buy' ? 'Buy' : 'Sell');
      el('span', '', row, `${fmt.format(order.qty)} ${order.symbol} at ${priceText(order.limit)}`);
      button('action sm', row, 'Cancel', () => {
        if (economy.cancelOrder(order.id)) onNotify?.(`Order cancelled: ${order.symbol}.`, 'info');
      });
    }
  }

  function checkOrders() {
    for (const fill of economy.fillOrders(market.quote)) {
      const verb = fill.side === 'buy' ? 'Bought' : 'Sold';
      const note = fill.side === 'sell' ? ` (${signed(fill.profit)})` : '';
      if (fill.side === 'sell') settle(fill.profit);
      else audio?.play('cash');
      onNotify?.(`Order filled: ${verb.toLowerCase()} ${fmt.format(fill.qty)} ${fill.symbol} at ${priceText(fill.price)}${note}.`, 'good');
    }
  }

  const percent = (t) => (t.price / t.open - 1) * 100;

  function render() {
    if (!win.isOpen) return;
    cashChip.textContent = `$${fmt.format(economy.cash)}`;
    for (const [value, b] of toggles) b.setAttribute('aria-pressed', String(value === quantity));
    const folio = economy.valuePortfolio(market.quote);
    worth.textContent = cash(folio.value);
    gain.textContent = signed(folio.gain);
    gain.className = folio.gain < 0 ? 'loss' : 'gain';
    realized.textContent = signed(economy.realized);
    realized.className = economy.realized < 0 ? 'loss' : 'gain';

    for (const { t, row, line, price, change, position, buy, sell } of lines) {
      const p = percent(t);
      const shares = economy.holdings[t.symbol] ?? 0;
      const average = economy.avgCost[t.symbol] ?? 0;
      row.classList.toggle('down', p < 0);
      line.setAttribute('points', sparkPoints(t.history));
      price.textContent = priceText(t.price);
      change.textContent = `${p < 0 ? '▼' : '▲'} ${Math.abs(p).toFixed(2)}%`;
      const paper = (t.price - average) * shares;
      position.textContent = shares > 0
        ? `${fmt.format(shares)} held · avg ${priceText(average)} · ${signed(paper)}`
        : 'None held';
      position.classList.toggle('loss', shares > 0 && paper < 0);
      position.classList.toggle('gain', shares > 0 && paper >= 0);
      const size = buySize(t);
      buy.textContent = quantity === Infinity ? `Buy ${fmt.format(size)}` : 'Buy';
      buy.disabled = size < 1 || economy.cash < Math.ceil(t.price * size);
      sell.disabled = shares <= 0;
      sell.textContent = quantity === Infinity ? 'Sell all' : 'Sell';
    }
  }

  let orderKey = '';
  market.onTick(() => {
    checkOrders();
    render();
  });
  economy.onChange(() => {
    const key = JSON.stringify(economy.orders);
    if (key !== orderKey) {
      orderKey = key;
      renderOrders();
    }
    render();
  });

  return { open: win.open, close: win.close, get isOpen() { return win.isOpen; } };
}
