// Cash economy, clothing wardrobe, owned vehicles, and live market portfolio.
// Saved in localStorage under 'scaper.economy' while staying compatible with existing saves.
import { read, write } from './storage.js';

export const ECONOMY_KEY = 'scaper.economy';
export const STARTING_CASH = 250;

export const OUTFITS = [
  { id: 'street_hoodie', name: 'Sunset Streetwear', price: 120, shirt: '#e07a5f', pants: '#2a2a30', hat: 'cap', hatColor: '#2c8f86', desc: 'Coral hoodie, charcoal joggers & teal cap.' },
  { id: 'harbor_jacket', name: 'Harbor Windbreaker', price: 180, shirt: '#3d6fb6', pants: '#a68d66', hat: 'beanie', hatColor: '#e9a23b', desc: 'Cobalt shell, khaki cargo & gold beanie.' },
  { id: 'neon_runner', name: 'Metro Runner Fit', price: 240, shirt: '#2c8f86', pants: '#2c3350', hat: 'shades', hatColor: '#17141a', desc: 'Athletic teal jersey & dark shades.' },
  { id: 'exec_suit', name: 'Exchange Suit', price: 420, shirt: '#2b2d3a', pants: '#2a2a30', hat: 'shades', hatColor: '#e9a23b', desc: 'Sharp dark suit & gold-frame shades.' },
  { id: 'apex_racer', name: 'Apex Racing Kit', price: 580, shirt: '#b8404f', pants: '#2a2a30', hat: 'helmet', hatColor: '#e8e2da', desc: 'Crimson track jacket & pearl racing helmet.' },
  { id: 'gold_vip', name: 'Uptown VIP Fit', price: 900, shirt: '#e9a23b', pants: '#2c3350', hat: 'crown_cap', hatColor: '#ffd27a', desc: 'Gold bomber, navy slacks & gilded visor.' },
];

export const ITEM_PRICES = {
  logs: { buy: 0, sell: 14 },
  oak_logs: { buy: 0, sell: 28 },
  pine_logs: { buy: 0, sell: 46 },
  gold_logs: { buy: 0, sell: 110 },
  grey_stone: { buy: 0, sell: 12 },
  copper_ore: { buy: 0, sell: 26 },
  iron_ore: { buy: 0, sell: 52 },
  silver_shard: { buy: 0, sell: 125 },
  minnows: { buy: 0, sell: 15 },
  mackerel: { buy: 0, sell: 32 },
  tuna: { buy: 0, sell: 78 },
  coins: { buy: 0, sell: 1 }, // left over from old saves; quests now pay cash
  coffee_beans: { buy: 18, sell: 9 },
  spices: { buy: 15, sell: 7 },
  circuit_kit: { buy: 45, sell: 22 },
  energy_drink: { buy: 35, sell: 15 },
  grilled_fish: { buy: 0, sell: 42 },
  street_taco: { buy: 0, sell: 68 },
  tuna_bowl: { buy: 0, sell: 135 },
  espresso_cup: { buy: 0, sell: 24 },
  lockpick_set: { buy: 0, sell: 75 },
  signal_jammer: { buy: 0, sell: 160 },
  skate_deck: { buy: 0, sell: 85 },
  copper_gadget: { buy: 0, sell: 95 },
  hack_charge: { buy: 12, sell: 5 },
  copper_bar: { buy: 0, sell: 44 },
  steel_plate: { buy: 0, sell: 135 },
  focus_tonic: { buy: 0, sell: 110 },
  urban_herb: { buy: 22, sell: 18 },
};

export const ORDER_LIMIT = 8;
export const MAX_SHARES = 1_000_000;

const plain = (value) => (value && typeof value === 'object' && !Array.isArray(value) ? value : {});
const known = (list, ids) => (Array.isArray(list) ? [...new Set(list)].filter((id) => typeof id === 'string' && (!ids || ids.has(id))) : []);
const OUTFIT_IDS = new Set(OUTFITS.map((o) => o.id));

/** Holdings and their average cost, without anything that would turn a total into NaN. */
function cleanPortfolio(saved) {
  const holdings = {};
  const avgCost = {};
  for (const [symbol, raw] of Object.entries(plain(saved?.holdings))) {
    const shares = Math.floor(Number(raw));
    if (!(shares > 0)) continue;
    holdings[symbol] = Math.min(MAX_SHARES, shares);
    const cost = Number(plain(saved.avgCost)[symbol]);
    avgCost[symbol] = Number.isFinite(cost) && cost >= 0 ? cost : 0;
  }
  return { holdings, avgCost };
}

function cleanOrders(saved) {
  if (!Array.isArray(saved?.orders)) return [];
  return saved.orders.filter((o) => o && (o.side === 'buy' || o.side === 'sell') && typeof o.symbol === 'string'
    && Number.isInteger(o.qty) && o.qty > 0 && Number.isFinite(o.limit) && o.limit > 0
    && Number.isFinite(o.held) && o.held >= 0)
    .slice(0, ORDER_LIMIT)
    .map(({ side, symbol, qty, limit, held }, k) => ({ id: k + 1, side, symbol, qty, limit, held }));
}

export function createEconomyState(saved) {
  const cash = Number.isFinite(saved?.cash) ? Math.max(0, Math.floor(saved.cash)) : STARTING_CASH;
  const ownedVehicles = known(saved?.ownedVehicles);
  const activeVehicle = typeof saved?.activeVehicle === 'string' && ownedVehicles.includes(saved.activeVehicle)
    ? saved.activeVehicle
    : (ownedVehicles[0] ?? null);
  const vehicleColors = { ...plain(saved?.vehicleColors) };
  const ownedOutfits = known(saved?.ownedOutfits, OUTFIT_IDS);
  const equippedOutfit = typeof saved?.equippedOutfit === 'string' ? saved.equippedOutfit : null;
  const equippedAccessory = typeof saved?.equippedAccessory === 'string' ? saved.equippedAccessory : '';
  const accessoryColor = typeof saved?.accessoryColor === 'string' ? saved.accessoryColor : '#2c8f86';
  const { holdings, avgCost } = cleanPortfolio(saved);
  const orders = cleanOrders(saved);
  const realized = Number.isFinite(saved?.realized) ? Math.round(saved.realized) : 0;
  const completedJobs = Number.isFinite(saved?.completedJobs) ? Math.max(0, Math.floor(saved.completedJobs)) : 0;
  const completedHeists = Number.isFinite(saved?.completedHeists) ? Math.max(0, Math.floor(saved.completedHeists)) : 0;
  return {
    cash,
    ownedVehicles,
    activeVehicle,
    vehicleColors,
    ownedOutfits,
    equippedOutfit,
    equippedAccessory,
    accessoryColor,
    holdings,
    avgCost,
    orders,
    realized,
    completedJobs,
    completedHeists,
  };
}

export function createEconomy({ persist = true } = {}) {
  const state = createEconomyState(persist ? read(ECONOMY_KEY) : null);
  const listeners = [];

  function changed() {
    if (persist) write(ECONOMY_KEY, state);
    listeners.forEach((fn) => fn(state));
  }

  function addCash(amount) {
    const delta = Math.floor(amount);
    if (!(delta > 0)) return false;
    state.cash += delta;
    changed();
    return true;
  }

  function spendCash(amount) {
    const cost = Math.floor(amount);
    if (!(cost >= 0) || state.cash < cost) return false;
    state.cash -= cost;
    changed();
    return true;
  }

  function payFine(amount) {
    const fine = Math.min(state.cash, Math.max(0, Math.floor(amount)));
    state.cash -= fine;
    changed();
    return fine;
  }

  const ownsVehicle = (vehicleId) => state.ownedVehicles.includes(vehicleId);

  function selectVehicle(vehicleId) {
    if (!state.ownedVehicles.includes(vehicleId)) return false;
    state.activeVehicle = vehicleId;
    changed();
    return true;
  }

  function buyVehicle(vehicleId, price, color) {
    if (state.ownedVehicles.includes(vehicleId)) return { ok: false, reason: 'Already owned.' };
    if (!spendCash(price)) return { ok: false, reason: 'Not enough cash.' };
    state.ownedVehicles.push(vehicleId);
    state.activeVehicle = vehicleId;
    if (color != null) state.vehicleColors[vehicleId] = color;
    changed();
    return { ok: true };
  }

  function paintVehicle(vehicleId, color) {
    if (!state.ownedVehicles.includes(vehicleId)) return false;
    state.vehicleColors[vehicleId] = color;
    changed();
    return true;
  }

  const getVehicleColor = (vehicleId) => state.vehicleColors[vehicleId];
  const ownsOutfit = (outfitId) => state.ownedOutfits.includes(outfitId);

  function equipOutfit(outfitId) {
    if (!state.ownedOutfits.includes(outfitId)) return false;
    const outfit = OUTFITS.find((o) => o.id === outfitId);
    state.equippedOutfit = outfitId;
    if (outfit) {
      state.equippedAccessory = outfit.hat ?? '';
      if (outfit.hatColor) state.accessoryColor = outfit.hatColor;
    }
    changed();
    return true;
  }

  function buyOutfit(outfitOrId) {
    const outfit = typeof outfitOrId === 'string' ? OUTFITS.find((o) => o.id === outfitOrId) : outfitOrId;
    if (!outfit) return { ok: false, reason: 'Unknown outfit.' };
    if (state.ownedOutfits.includes(outfit.id)) {
      equipOutfit(outfit.id);
      return { ok: true, alreadyOwned: true };
    }
    if (!spendCash(outfit.price)) return { ok: false, reason: 'Not enough cash.' };
    state.ownedOutfits.push(outfit.id);
    state.equippedOutfit = outfit.id;
    state.equippedAccessory = outfit.hat ?? '';
    if (outfit.hatColor) state.accessoryColor = outfit.hatColor;
    changed();
    return { ok: true, alreadyOwned: false };
  }

  function setAccessory(hat, hatColor) {
    state.equippedAccessory = hat || '';
    if (hatColor) state.accessoryColor = hatColor;
    changed();
  }

  const validTrade = (price, qty) => Number.isFinite(price) && price > 0 && Number.isFinite(qty) && qty >= 1;

  function receiveShares(symbol, price, shares) {
    const prevQty = state.holdings[symbol] ?? 0;
    const prevAvg = state.avgCost[symbol] ?? price;
    const nextQty = prevQty + shares;
    state.holdings[symbol] = nextQty;
    state.avgCost[symbol] = (prevAvg * prevQty + price * shares) / nextQty;
  }

  function releaseShares(symbol, shares) {
    state.holdings[symbol] = (state.holdings[symbol] ?? 0) - shares;
    if (state.holdings[symbol] > 0) return;
    delete state.holdings[symbol];
    delete state.avgCost[symbol];
  }

  /** The most whole shares `cash` covers at `price`. */
  function affordable(price) {
    if (!validTrade(price, 1)) return 0;
    let shares = Math.min(MAX_SHARES, Math.floor(state.cash / price));
    if (Math.ceil(price * shares) > state.cash) shares -= 1;
    return Math.max(0, shares);
  }

  function buyStock(symbol, price, qty = 1) {
    if (!validTrade(price, qty)) return { ok: false, cost: 0, reason: 'Not a valid order.' };
    const shares = Math.max(1, Math.floor(qty));
    if ((state.holdings[symbol] ?? 0) + shares > MAX_SHARES) return { ok: false, cost: 0, reason: 'Position limit reached.' };
    const total = Math.ceil(price * shares);
    if (!spendCash(total)) return { ok: false, cost: total, reason: 'Not enough cash.' };
    receiveShares(symbol, price, shares);
    changed();
    return { ok: true, total, cost: total, shares };
  }

  function sellStock(symbol, price, qty = 1) {
    if (!validTrade(price, qty)) return { ok: false, reason: 'Not a valid order.' };
    const prevQty = state.holdings[symbol] ?? 0;
    const shares = Math.min(prevQty, Math.max(1, Math.floor(qty)));
    if (shares <= 0) return { ok: false, reason: 'No shares held.' };
    const proceeds = Math.floor(price * shares);
    const basis = (state.avgCost[symbol] ?? price) * shares;
    const profit = Math.round(proceeds - basis);
    releaseShares(symbol, shares);
    state.cash += proceeds;
    state.realized += profit;
    changed();
    return { ok: true, proceeds, revenue: proceeds, profit, shares };
  }

  // ---- limit orders. A buy sets its cash aside and a sell its shares, so an
  // order can always be honoured. `held` is that cash, or the shares' average cost.
  function placeOrder(side, symbol, qty, limit) {
    const shares = Math.floor(qty);
    if (!validTrade(limit, shares) || shares > MAX_SHARES || (side !== 'buy' && side !== 'sell')) {
      return { ok: false, reason: 'Not a valid order.' };
    }
    if (state.orders.length >= ORDER_LIMIT) return { ok: false, reason: `Only ${ORDER_LIMIT} open orders at once.` };
    let held;
    if (side === 'buy') {
      held = Math.ceil(limit * shares);
      if (state.cash < held) return { ok: false, cost: held, reason: `Need $${held} set aside for that order.` };
      state.cash -= held;
    } else {
      if ((state.holdings[symbol] ?? 0) < shares) return { ok: false, reason: 'You do not hold that many shares.' };
      held = state.avgCost[symbol] ?? 0;
      releaseShares(symbol, shares);
    }
    const order = { id: state.orders.reduce((top, o) => Math.max(top, o.id), 0) + 1, side, symbol, qty: shares, limit, held };
    state.orders.push(order);
    changed();
    return { ok: true, order };
  }

  function dropOrder(id) {
    const index = state.orders.findIndex((o) => o.id === id);
    return index < 0 ? null : state.orders.splice(index, 1)[0];
  }

  function cancelOrder(id) {
    const order = dropOrder(id);
    if (!order) return false;
    if (order.side === 'buy') state.cash += order.held;
    else receiveShares(order.symbol, order.held, order.qty);
    changed();
    return true;
  }

  /** Fill every order the market has reached. `quote(symbol)` is the price now. */
  function fillOrders(quote) {
    const filled = [];
    for (const order of [...state.orders]) {
      const price = quote(order.symbol);
      if (!(price > 0)) continue;
      if (order.side === 'buy' ? price > order.limit : price < order.limit) continue;
      dropOrder(order.id);
      if (order.side === 'buy') {
        const cost = Math.min(order.held, Math.ceil(price * order.qty));
        state.cash += order.held - cost; // a better price than asked for
        receiveShares(order.symbol, price, order.qty);
        filled.push({ ...order, price, total: cost, profit: 0 });
      } else {
        const proceeds = Math.floor(price * order.qty);
        const profit = Math.round(proceeds - order.held * order.qty);
        state.cash += proceeds;
        state.realized += profit;
        filled.push({ ...order, price, total: proceeds, profit });
      }
    }
    if (filled.length) changed();
    return filled;
  }

  /** Worth of everything held at the market's prices, and the gain on paper. */
  function valuePortfolio(quote) {
    let value = 0;
    let cost = 0;
    for (const [symbol, shares] of Object.entries(state.holdings)) {
      const price = quote(symbol);
      if (!(price > 0)) continue;
      value += price * shares;
      cost += (state.avgCost[symbol] ?? price) * shares;
    }
    return { value: Math.round(value), gain: Math.round(value - cost), cost: Math.round(cost) };
  }

  function recordJob(isHeist = false) {
    if (isHeist) state.completedHeists += 1;
    else state.completedJobs += 1;
    changed();
  }

  function recordHeist() {
    recordJob(true);
  }

  function getPortfolio() {
    const out = {};
    for (const sym of Object.keys(state.holdings)) {
      out[sym] = { shares: state.holdings[sym], avgCost: state.avgCost[sym] ?? 0 };
    }
    return out;
  }

  return {
    get cash() { return state.cash; },
    get ownedVehicles() { return state.ownedVehicles; },
    get activeVehicle() { return state.activeVehicle; },
    get vehicleColors() { return state.vehicleColors; },
    get ownedOutfits() { return state.ownedOutfits; },
    get equippedOutfit() { return state.equippedOutfit; },
    get equippedAccessory() { return state.equippedAccessory; },
    get accessoryColor() { return state.accessoryColor; },
    get holdings() { return state.holdings; },
    get avgCost() { return state.avgCost; },
    get portfolio() { return getPortfolio(); },
    get orders() { return state.orders; },
    get realized() { return state.realized; },
    get completedJobs() { return state.completedJobs; },
    get completedHeists() { return state.completedHeists; },
    addCash,
    spendCash,
    payFine,
    ownsVehicle,
    selectVehicle,
    buyVehicle,
    paintVehicle,
    getVehicleColor,
    setVehicleColor: paintVehicle,
    ownsOutfit,
    equipOutfit,
    buyOutfit,
    setAccessory,
    buyStock,
    sellStock,
    affordable,
    placeOrder,
    cancelOrder,
    fillOrders,
    valuePortfolio,
    recordJob,
    recordHeist,
    onChange: (fn) => listeners.push(fn),
  };
}
