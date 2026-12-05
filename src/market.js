// Placeholder market: made-up tickers on a random walk. Nothing here is real,
// and nothing can be bought or sold.
const LISTINGS = [
  { symbol: 'LUMN', name: 'Lumen Grid', kind: 'Stock', price: 84.2, swing: 0.008 },
  { symbol: 'BREW', name: 'Daily Grind', kind: 'Stock', price: 23.75, swing: 0.006 },
  { symbol: 'VOLT', name: 'Voltway Transit', kind: 'Stock', price: 141.6, swing: 0.011 },
  { symbol: 'PIXC', name: 'Pixelcoin', kind: 'Crypto', price: 6.318, swing: 0.024 },
  { symbol: 'MOSS', name: 'Moss Token', kind: 'Crypto', price: 0.482, swing: 0.034 },
];
const HISTORY = 32;
const PERIOD = 1500;

export function createMarket() {
  const tickers = LISTINGS.map((listing) => ({ ...listing, open: listing.price, history: [listing.price] }));
  const listeners = [];

  function step() {
    for (const t of tickers) {
      // Random walk with a gentle pull back toward the opening price.
      const drift = (t.open - t.price) / t.open * 0.02;
      t.price = Math.max(t.open * 0.3, t.price * (1 + drift + (Math.random() - 0.5) * 2 * t.swing));
      t.history.push(t.price);
      if (t.history.length > HISTORY) t.history.shift();
    }
  }
  for (let k = 1; k < HISTORY; k++) step();
  setInterval(() => {
    step();
    listeners.forEach((fn) => fn());
  }, PERIOD);

  return { tickers, onTick: (fn) => listeners.push(fn) };
}
