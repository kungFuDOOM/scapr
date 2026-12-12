// Read-only Solana SPL token membership gate.
// Supports Phantom and Wallet Standard wallets without ever requesting any
// transaction or signature that moves funds. Checks balance strictly via
// JSON-RPC `getTokenAccountsByOwner`, rechecks on load and wallet change,
// and caches verified results per browser session.
import { TOKEN_MINT, MIN_HOLD, RPC_URL } from '../config/membership.js';

const CACHE_KEY = 'scaper.membership.cache.v1';
const WALLET_KEY = 'scaper.membership.wallet.v1';

/** Sum uiAmount balances across parsed SPL token accounts from getTokenAccountsByOwner. */
export function parseTokenAccountsBalance(rpcResponse) {
  const accounts = rpcResponse?.result?.value;
  if (!Array.isArray(accounts)) return 0;
  let total = 0;
  for (const item of accounts) {
    const info = item?.account?.data?.parsed?.info;
    const amt = info?.tokenAmount;
    if (!amt) continue;
    const ui = Number.isFinite(amt.uiAmount) ? amt.uiAmount : Number(amt.uiAmountString ?? 0);
    if (Number.isFinite(ui) && ui > 0) total += ui;
  }
  return total;
}

/** Pure evaluation of membership state given config and wallet balance. */
export function evaluateMembership({ tokenMint = TOKEN_MINT, minHold = MIN_HOLD, wallet = null, balance = 0, error = null }) {
  const mint = String(tokenMint ?? '').trim();
  const required = Math.max(0, Number(minHold) || 0);
  if (!mint) {
    return {
      isMember: false,
      status: 'coming_soon',
      wallet: wallet || null,
      balance: 0,
      minHold: required,
      tokenMint: '',
      message: 'The Scaper Members coin is coming soon. Members skills will unlock automatically once live.',
    };
  }
  if (!wallet) {
    return {
      isMember: false,
      status: 'disconnected',
      wallet: null,
      balance: 0,
      minHold: required,
      tokenMint: mint,
      message: `Connect a Solana wallet holding at least ${required.toLocaleString('en-US')} tokens to unlock all 9 Members skills.`,
    };
  }
  if (error) {
    return {
      isMember: false,
      status: 'error',
      wallet,
      balance: 0,
      minHold: required,
      tokenMint: mint,
      message: `Could not verify token balance (${error}). Members skills remain locked.`,
    };
  }
  const safeBal = Number.isFinite(balance) ? Math.max(0, balance) : 0;
  const ok = safeBal >= required;
  return {
    isMember: ok,
    status: ok ? 'member' : 'insufficient',
    wallet,
    balance: safeBal,
    minHold: required,
    tokenMint: mint,
    message: ok
      ? `Membership active (${safeBal.toLocaleString('en-US')} tokens verified read-only).`
      : `Wallet holds ${safeBal.toLocaleString('en-US')} / ${required.toLocaleString('en-US')} required tokens.`,
  };
}

/** Perform a strictly read-only JSON-RPC getTokenAccountsByOwner query. */
export async function fetchSplBalance({ wallet, tokenMint, rpcUrl = RPC_URL, fetchFn = globalThis.fetch }) {
  if (!wallet || !tokenMint) return 0;
  if (typeof fetchFn !== 'function') throw new Error('Fetch unavailable');
  const res = await fetchFn(rpcUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'getTokenAccountsByOwner',
      params: [
        wallet,
        { mint: tokenMint },
        { encoding: 'jsonParsed' },
      ],
    }),
  });
  if (!res.ok) throw new Error(`RPC HTTP ${res.status}`);
  const json = await res.json();
  if (json?.error) throw new Error(json.error.message || 'RPC error');
  return parseTokenAccountsBalance(json);
}

/** Discover Solana Wallet Standard wallets plus Phantom/window.solana fallback. */
function discoverWallets() {
  const found = [];
  const seen = new Set();

  const addWallet = (entry) => {
    if (!entry || seen.has(entry.id)) return;
    seen.add(entry.id);
    found.push(entry);
  };

  // 1. Wallet Standard wallets registered on window
  const standardList = [];
  if (typeof window !== 'undefined') {
    const navWallets = navigator?.wallets;
    if (Array.isArray(navWallets)) {
      for (const w of navWallets) if (w) standardList.push(w);
    }
    try {
      window.dispatchEvent(new CustomEvent('wallet-standard:app-ready', {
        detail: {
          register(...wallets) {
            for (const w of wallets) if (w) standardList.push(w);
          },
        },
      }));
    } catch {
      // Non-browser or strict environment
    }
  }

  for (const w of standardList) {
    const connectFeat = w?.features?.['standard:connect'];
    const chains = Array.isArray(w?.chains) ? w.chains : [];
    const isSolana = !chains.length || chains.some((c) => String(c).startsWith('solana:'));
    if (!connectFeat || !isSolana) continue;
    addWallet({
      id: `std:${w.name || 'solana'}`,
      name: w.name || 'Solana Wallet',
      icon: w.icon || null,
      kind: 'standard',
      raw: w,
      async connect(silent = false) {
        const res = await connectFeat.connect(silent ? { silent: true } : undefined);
        const acct = res?.accounts?.[0] ?? w.accounts?.[0];
        return acct?.address || null;
      },
      async disconnect() {
        await w.features?.['standard:disconnect']?.disconnect?.();
      },
      subscribe(onChange) {
        const events = w.features?.['standard:events'];
        if (!events?.on) return () => {};
        return events.on('change', ({ accounts }) => {
          onChange(accounts?.[0]?.address || null);
        });
      },
    });
  }

  // 2. Direct Phantom or injected window.solana provider fallback
  const phantom = typeof window !== 'undefined' ? (window.phantom?.solana || (window.solana?.isPhantom ? window.solana : null)) : null;
  if (phantom && typeof phantom.connect === 'function') {
    addWallet({
      id: 'injected:phantom',
      name: 'Phantom',
      icon: null,
      kind: 'injected',
      raw: phantom,
      async connect(silent = false) {
        const res = await phantom.connect(silent ? { onlyIfTrusted: true } : undefined);
        return res?.publicKey?.toBase58?.() || res?.publicKey?.toString?.() || phantom.publicKey?.toBase58?.() || null;
      },
      async disconnect() {
        await phantom.disconnect?.();
      },
      subscribe(onChange) {
        const onAcct = (pk) => onChange(pk?.toBase58?.() || pk?.toString?.() || null);
        const onDisc = () => onChange(null);
        phantom.on?.('accountChanged', onAcct);
        phantom.on?.('disconnect', onDisc);
        return () => {
          phantom.removeListener?.('accountChanged', onAcct);
          phantom.removeListener?.('disconnect', onDisc);
        };
      },
    });
  }

  const genericSolana = typeof window !== 'undefined' && window.solana && window.solana !== phantom && typeof window.solana.connect === 'function'
    ? window.solana
    : null;
  if (genericSolana) {
    addWallet({
      id: 'injected:solana',
      name: genericSolana.isBackpack ? 'Backpack' : genericSolana.isSolflare ? 'Solflare' : 'Solana Wallet',
      icon: null,
      kind: 'injected',
      raw: genericSolana,
      async connect(silent = false) {
        const res = await genericSolana.connect(silent ? { onlyIfTrusted: true } : undefined);
        return res?.publicKey?.toBase58?.() || res?.publicKey?.toString?.() || genericSolana.publicKey?.toBase58?.() || null;
      },
      async disconnect() {
        await genericSolana.disconnect?.();
      },
      subscribe(onChange) {
        const onAcct = (pk) => onChange(pk?.toBase58?.() || pk?.toString?.() || null);
        const onDisc = () => onChange(null);
        genericSolana.on?.('accountChanged', onAcct);
        genericSolana.on?.('disconnect', onDisc);
        return () => {
          genericSolana.removeListener?.('accountChanged', onAcct);
          genericSolana.removeListener?.('disconnect', onDisc);
        };
      },
    });
  }

  return found;
}

export function createMembershipGate({
  tokenMint = TOKEN_MINT,
  minHold = MIN_HOLD,
  rpcUrl = RPC_URL,
  fetchFn = globalThis.fetch,
  storage = typeof window !== 'undefined' ? window.sessionStorage : null,
  walletsProvider = discoverWallets,
} = {}) {
  const listeners = [];
  const memoryCache = new Map();
  let activeAdapter = null;
  let unsubscribeWallet = null;
  let state = evaluateMembership({ tokenMint, minHold, wallet: null, balance: 0 });
  let checking = false;

  const cacheKey = (wallet) => `${wallet}:${String(tokenMint ?? '').trim()}:${minHold}`;

  function readCache(wallet) {
    const key = cacheKey(wallet);
    if (memoryCache.has(key)) return memoryCache.get(key);
    try {
      const raw = storage?.getItem?.(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (parsed && parsed.key === key) {
        memoryCache.set(key, parsed.value);
        return parsed.value;
      }
    } catch {
      // Storage unavailable
    }
    return null;
  }

  function writeCache(wallet, value) {
    const key = cacheKey(wallet);
    memoryCache.set(key, value);
    try {
      storage?.setItem?.(CACHE_KEY, JSON.stringify({ key, value }));
    } catch {
      // Ignore storage errors
    }
  }

  function clearCache() {
    memoryCache.clear();
    try {
      storage?.removeItem?.(CACHE_KEY);
    } catch {
      // Ignore storage errors
    }
  }

  function notify() {
    const snap = getState();
    for (const fn of listeners) fn(snap);
  }

  function getState() {
    return {
      ...state,
      checking,
      walletName: activeAdapter?.name || null,
      wallets: walletsProvider().map((w) => ({ id: w.id, name: w.name })),
    };
  }

  async function verifyWallet(wallet, { force = false } = {}) {
    const mint = String(tokenMint ?? '').trim();
    if (!mint) {
      state = evaluateMembership({ tokenMint: '', minHold, wallet, balance: 0 });
      notify();
      return getState();
    }
    if (!wallet) {
      state = evaluateMembership({ tokenMint: mint, minHold, wallet: null, balance: 0 });
      notify();
      return getState();
    }
    if (!force) {
      const cached = readCache(wallet);
      if (cached) {
        state = cached;
        notify();
        return getState();
      }
    }
    checking = true;
    notify();
    try {
      const balance = await fetchSplBalance({ wallet, tokenMint: mint, rpcUrl, fetchFn });
      state = evaluateMembership({ tokenMint: mint, minHold, wallet, balance });
      writeCache(wallet, state);
    } catch (err) {
      state = evaluateMembership({
        tokenMint: mint,
        minHold,
        wallet,
        balance: 0,
        error: err?.message || 'RPC unavailable',
      });
    } finally {
      checking = false;
      notify();
    }
    return getState();
  }

  function bindAdapter(adapter) {
    unsubscribeWallet?.();
    activeAdapter = adapter;
    if (!adapter) return;
    unsubscribeWallet = adapter.subscribe?.((nextAddress) => {
      clearCache();
      if (nextAddress) {
        try { storage?.setItem?.(WALLET_KEY, adapter.id); } catch {}
        verifyWallet(nextAddress, { force: true });
      } else {
        try { storage?.removeItem?.(WALLET_KEY); } catch {}
        state = evaluateMembership({ tokenMint, minHold, wallet: null, balance: 0 });
        notify();
      }
    }) || null;
  }

  async function connect(walletId = null) {
    const available = walletsProvider();
    const chosen = walletId ? available.find((w) => w.id === walletId) : available[0];
    if (!chosen) {
      const msg = 'No Solana wallet detected. Install Phantom or any Wallet Standard Solana wallet to connect.';
      state = { ...evaluateMembership({ tokenMint, minHold, wallet: null, balance: 0 }), message: msg };
      notify();
      return { ok: false, reason: msg, state: getState() };
    }
    try {
      const address = await chosen.connect(false);
      if (!address) throw new Error('No wallet account returned');
      bindAdapter(chosen);
      try { storage?.setItem?.(WALLET_KEY, chosen.id); } catch {}
      await verifyWallet(address, { force: false });
      return { ok: true, wallet: address, state: getState() };
    } catch (err) {
      const reason = err?.message || 'Wallet connection cancelled';
      notify();
      return { ok: false, reason, state: getState() };
    }
  }

  async function disconnect() {
    try {
      await activeAdapter?.disconnect?.();
    } catch {
      // Ignore provider disconnect errors
    }
    unsubscribeWallet?.();
    unsubscribeWallet = null;
    activeAdapter = null;
    clearCache();
    try { storage?.removeItem?.(WALLET_KEY); } catch {}
    state = evaluateMembership({ tokenMint, minHold, wallet: null, balance: 0 });
    notify();
    return getState();
  }

  async function recheckOnLoad() {
    const mint = String(tokenMint ?? '').trim();
    const available = walletsProvider();
    const preferredId = (() => {
      try { return storage?.getItem?.(WALLET_KEY) || null; } catch { return null; }
    })();
    const candidate = (preferredId && available.find((w) => w.id === preferredId)) || available[0];
    if (candidate) {
      try {
        const address = await candidate.connect(true);
        if (address) {
          bindAdapter(candidate);
          return await verifyWallet(address, { force: false });
        }
      } catch {
        // Silent connect not trusted yet — stay cleanly disconnected
      }
    }
    state = evaluateMembership({ tokenMint: mint, minHold, wallet: null, balance: 0 });
    notify();
    return getState();
  }

  async function refresh() {
    if (!state.wallet) return recheckOnLoad();
    clearCache();
    return verifyWallet(state.wallet, { force: true });
  }

  return {
    get isMember() { return Boolean(state.isMember); },
    get status() { return state.status; },
    get wallet() { return state.wallet; },
    getState,
    connect,
    disconnect,
    recheckOnLoad,
    refresh,
    verifyWallet,
    onChange(fn) {
      listeners.push(fn);
      return () => {
        const idx = listeners.indexOf(fn);
        if (idx >= 0) listeners.splice(idx, 1);
      };
    },
  };
}
