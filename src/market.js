// The play-money market: made-up tickers on a random walk. Nothing here is real.
// Prices carry over between visits, so a portfolio does not jump on a reload.
import { read, write } from './storage.js';

export const MARKET_KEY = 'scaper.market';
export const LISTINGS = [
  { symbol: 'LUMN', name: 'Lumen Grid', kind: 'Stock', price: 84.2, swing: 0.008 },
  { symbol: 'BREW', name: 'Daily Grind', kind: 'Stock', price: 23.75, swing: 0.006 },
  { symbol: 'VOLT', name: 'Voltway Transit', kind: 'Stock', price: 141.6, swing: 0.011 },
  { symbol: 'PIXC', name: 'Pixelcoin', kind: 'Crypto', price: 6.318, swing: 0.024 },
  { symbol: 'MOSS', name: 'Moss Token', kind: 'Crypto', price: 0.482, swing: 0.034 },
];
const HISTORY = 48;
const PERIOD = 1500;
const SAVE_EVERY = 8; // ticks between saves
const FLOOR = 0.3; // prices stay between these multiples of the listing price
const CEILING = 3.2;

/** One tick of a random walk with a gentle pull back toward the listing price. */
export function nextPrice({ price, base, swing, trend = 0 }, random = Math.random) {
  const pull = ((base - price) / base) * 0.02;
  const next = price * (1 + pull + trend + (random() - 0.5) * 2 * swing);
  return Math.min(base * CEILING, Math.max(base * FLOOR, next));
}

export const priceText = (price) => `$${price.toFixed(price < 10 ? 3 : 2)}`;

export function createMarket({ random = Math.random, persist = true, live = true } = {}) {
  const saved = persist ? read(MARKET_KEY) : null;
  const tickers = LISTINGS.map((listing) => {
    const kept = Number(saved?.[listing.symbol]);
    const base = listing.price;
    const price = kept >= base * FLOOR && kept <= base * CEILING ? kept : base;
    return { ...listing, base, price, open: price, trend: 0, history: [price] };
  });
  const listeners = [];
  let ticks = 0;

  function step() {
    for (const t of tickers) {
      // Now and then a ticker catches a run that lasts a dozen ticks or so.
      if (random() < 0.05) t.trend = (random() - 0.5) * t.swing * 0.9;
      else t.trend *= 0.93;
      t.price = nextPrice(t, random);
      t.history.push(t.price);
      if (t.history.length > HISTORY) t.history.shift();
    }
  }
  // Start with a history that leads up to the price we were left with.
  for (const t of tickers) {
    const past = [t.price];
    const walk = { ...t };
    while (past.length < HISTORY) past.unshift(walk.price = nextPrice(walk, random));
    t.history = past;
    t.open = past[0];
  }

  function tick() {
    step();
    if (persist && ++ticks % SAVE_EVERY === 0) {
      write(MARKET_KEY, Object.fromEntries(tickers.map((t) => [t.symbol, t.price])));
    }
    listeners.forEach((fn) => fn());
  }
  if (live) setInterval(tick, PERIOD);

  return {
    tickers,
    tick,
    /** The price of a symbol now, or 0 if nothing trades under it. */
    quote: (symbol) => tickers.find((t) => t.symbol === symbol)?.price ?? 0,
    onTick: (fn) => listeners.push(fn),
  };
}
