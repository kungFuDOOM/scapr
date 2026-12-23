import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_ROLL_AWAY, MAX_STOP_TIME, STEP_OUT_SPEED, brakeToStop, clampRollAway, groundSpeed, stepVehicle,
} from './vehicles/physics.js';
import {
  BODY_RADIUS, hasModifier, isTypingTarget, keysToStick, slideMove, stickToWorld, thumbToStick, walkKey,
} from './movement.js';
import { resolveCityTraffic } from './vehicles/avoid.js';
import {
  ALL_VEHICLE_SPECS, getVehicleSpec, computeEntryEffects, findNearestEnterable, computeExitSpot,
} from './vehicles/entry.js';
import { createHeatState, addHeat, stepHeat } from './police/heat.js';
import { createEconomy, OUTFITS } from './economy.js';
import {
  SKILLS, FREE_SKILLS, MEMBER_SKILLS, MAX_LEVEL, MAX_XP, MAX_TOTAL_LEVEL, HITPOINTS_START_XP,
  xpForLevel, levelForXp, migrateSavedSkills, computeTotalLevel, createSkills,
} from './skills.js';
import { TOKEN_MINT, MIN_HOLD, RPC_URL } from './config/membership.js';
import {
  parseTokenAccountsBalance, evaluateMembership, fetchSplBalance, createMembershipGate,
} from './membership/gate.js';

test('vehicle physics accelerates forward, turns, and stops on blocked tiles', () => {
  const spec = { maxSpeed: 14, accel: 12, brake: 18, turnRate: 2.5, grip: 8 };
  const state = { x: 0, z: 0, heading: 0, speed: 0, steer: 0, vx: 0, vz: 0, drifting: false };
  const open = () => true;
  for (let i = 0; i < 20; i++) {
    stepVehicle(state, { throttle: 1, steer: 0, handbrake: false }, spec, 0.05, open, 1);
  }
  assert.ok(state.z > 2, 'car should move forward along +z');
  assert.ok(state.speed > 5, 'car should build forward speed');

  const blocked = stepVehicle(state, { throttle: 1, steer: 0, handbrake: false }, spec, 0.05, () => false, 1);
  assert.equal(blocked.bumped, true, 'car reports bump when tile is blocked');
});

test('bust and paid citation clear wanted heat and update the meter', async () => {
  const store = new Map();
  const storage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key),
    key: (index) => [...store.keys()][index] ?? null,
    get length() { return store.size; },
  };
  globalThis.localStorage = storage;
  globalThis.window = {
    matchMedia: () => ({ matches: false }),
    localStorage: storage,
    addEventListener() {},
    removeEventListener() {},
  };
  if (!globalThis.navigator) globalThis.navigator = { hardwareConcurrency: 8, deviceMemory: 8 };

  const THREE = await import('three');
  const { createPolice } = await import('./police/system.js');
  const { SPAWN } = await import('./world/layout.js');
  const economy = createEconomy({ persist: false });
  const meter = [];
  let busted = null;
  let warped = null;
  const police = createPolice({
    world: {
      grid: { walkableAt: () => true },
      materials: { shared: () => new THREE.MeshStandardMaterial() },
    },
    economy,
    player: { warp(x, z) { warped = { x, z }; } },
    vehicles: { isDriving: () => false, exit() {} },
    onChange(state) { meter.push(state.stars); },
    onBusted(fine) { busted = fine; },
  });

  police.addHeat(1, 'joyride');
  assert.equal(police.state.stars, 1);
  assert.equal(meter.at(-1), 1);
  const paid = police.payFine();
  assert.equal(paid.ok, true);
  assert.equal(paid.cost, 60);
  assert.equal(economy.cash, 190);
  assert.equal(police.state.stars, 0, 'paying a citation clears heat');
  assert.equal(meter.at(-1), 0, 'the wanted meter hears the cleared citation');

  police.addHeat(1, 'cornered');
  const playerPos = { x: SPAWN.x, z: SPAWN.z };
  police.update(0.05, playerPos, false, 0, 1);
  const cruiser = police.getCruisers()[0];
  assert.ok(cruiser, 'a cruiser is on the street while wanted');
  cruiser.x = playerPos.x + 1;
  cruiser.z = playerPos.z;
  police.state.bustProgress = 0.99;
  police.update(0.16, playerPos, false, 0, 1);

  assert.equal(busted, 60);
  assert.deepEqual(warped, { x: SPAWN.x, z: SPAWN.z });
  assert.equal(police.state.stars, 0, 'a bust clears heat');
  assert.equal(police.state.bustProgress, 0);
  assert.equal(meter.at(-1), 0, 'the wanted meter drops the star after the citation');
  assert.equal(economy.cash, 130);

  police.update(0.2, playerPos, false, 0, 1);
  assert.equal(economy.cash, 130, 'a cleared bust is not charged again');
  assert.equal(police.state.stars, 0);
});

test('heat state machine raises stars, cools down when unseen, and triggers bust when cornered', () => {
  const heat = createHeatState();
  addHeat(heat, 1, 'Test');
  assert.equal(heat.stars, 1);
  let out = null;
  for (let i = 0; i < 150 && !out; i++) {
    out = stepHeat(heat, 0.1, { policeSeeing: false, cornered: false });
  }
  assert.equal(out, 'evaded');
  assert.equal(heat.stars, 0);

  addHeat(heat, 2, 'Cornered test');
  let busted = null;
  for (let i = 0; i < 40 && !busted; i++) {
    busted = stepHeat(heat, 0.1, { policeSeeing: true, cornered: true });
  }
  assert.equal(busted, 'busted');
});

test('economy handles cash, vehicle purchases, outfits, and stock trading', () => {
  const eco = createEconomy({ persist: false });
  assert.equal(eco.cash, 250);
  eco.addCash(500);
  assert.equal(eco.cash, 750);
  const v = eco.buyVehicle('hatch', 450, 0x112233);
  assert.equal(v.ok, true);
  assert.equal(eco.ownsVehicle('hatch'), true);
  assert.equal(eco.activeVehicle, 'hatch');
  assert.equal(eco.cash, 300);

  const fit = eco.buyOutfit(OUTFITS[0]);
  assert.equal(fit.ok, true);
  assert.equal(eco.ownsOutfit(OUTFITS[0].id), true);

  const buy = eco.buyStock('LUMN', 50, 2);
  assert.equal(buy.ok, true);
  assert.equal(eco.portfolio.LUMN.shares, 2);
  const sell = eco.sellStock('LUMN', 60, 2);
  assert.equal(sell.ok, true);
  assert.equal(sell.profit, 20);
  assert.equal(eco.portfolio.LUMN, undefined);
});

// ---- 24-skill XP curve, total level, migration & gating tests ----

test('24 skills structure has 15 free skills, 9 members skills, and max total level 2376', () => {
  assert.equal(SKILLS.length, 24);
  assert.equal(FREE_SKILLS.length, 15);
  assert.equal(MEMBER_SKILLS.length, 9);
  assert.equal(MAX_LEVEL, 99);
  assert.equal(MAX_XP, 200_000_000);
  assert.equal(MAX_TOTAL_LEVEL, 2376);
});

test('XP curve matches its landmarks and continues XP past 99 up to 200M', () => {
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 83);
  assert.equal(xpForLevel(10), 1154);
  assert.equal(HITPOINTS_START_XP, 1154);
  assert.equal(xpForLevel(50), 101333);
  assert.equal(xpForLevel(92), 6517253);
  assert.equal(xpForLevel(99), 13034431);

  for (let lv = 1; lv <= 99; lv++) {
    assert.equal(levelForXp(xpForLevel(lv)), lv, `levelForXp should invert xpForLevel(${lv})`);
    if (lv > 1) {
      assert.equal(levelForXp(xpForLevel(lv) - 1), lv - 1, `1 XP below Lv ${lv} must be Lv ${lv - 1}`);
    }
  }
  assert.equal(levelForXp(50_000_000), 99);
  assert.equal(levelForXp(MAX_XP), 99);

  const skills = createSkills({ persist: false });
  skills.setXp('mining', 150_000_000);
  assert.equal(skills.level('mining'), 99);
  assert.equal(skills.xpOf('mining'), 150_000_000);
  assert.equal(skills.addXp('mining', 100_000_000), null, 'XP past 99 does not level above 99');
  assert.equal(skills.xpOf('mining'), 200_000_000, 'XP caps cleanly at 200,000,000');
});

test('total level starts at 33 (never 0) and reaches 2376 when all 24 skills hit 99', () => {
  const skills = createSkills({ persist: false });
  assert.equal(skills.level('hitpoints'), 10);
  assert.equal(skills.total(), 33, '23 skills at Lv 1 + Hitpoints at Lv 10 = 33');

  for (const s of SKILLS) skills.setLevel(s.id, 99);
  assert.equal(skills.total(), 2376);
  assert.equal(computeTotalLevel(Object.fromEntries(SKILLS.map((s) => [s.id, xpForLevel(99)]))), 2376);
});

test('legacy save migration maps old skills into the 24-skill set without losing XP or double-counting', () => {
  const oldSave = {
    woodcutting: 500,
    mining: 1200,
    fishing: 300,
    cooking: 400,
    crafting: 100,
    coding: 250,
    fitness: 600,
    driving: 900,
    trading: 350,
  };
  const migrated = migrateSavedSkills(oldSave);
  assert.equal(migrated.woodcutting, 500);
  assert.equal(migrated.mining, 1200);
  assert.equal(migrated.fishing, 300);
  assert.equal(migrated.cooking, 400);
  assert.equal(migrated.hacking, 250);
  assert.equal(migrated.strength, 600);
  assert.equal(migrated.focus, 900);
  assert.equal(migrated.crafting, 450, 'old trading XP merges cleanly into crafting');
  assert.equal(migrated.hitpoints, HITPOINTS_START_XP);

  // Guarded with _v24 flag so reloading never double-counts legacy keys
  const reloaded = migrateSavedSkills({ ...oldSave, ...migrated, _v24: true });
  assert.equal(reloaded.crafting, 450);
  assert.equal(reloaded.strength, 600);
});

test('members skills stay locked when not a member and unlock when membership activates', () => {
  let member = false;
  const skills = createSkills({ persist: false, isMember: () => member });
  assert.equal(skills.isLocked('mining'), false);
  assert.equal(skills.isLocked('parkour'), true);
  assert.equal(skills.isLocked('boating'), true);
  assert.equal(skills.isLocked('thieving'), true);

  assert.equal(skills.addXp('parkour', 500), null);
  assert.equal(skills.xpOf('parkour'), 0, 'locked members skill cannot gain XP');

  member = true;
  assert.equal(skills.isLocked('parkour'), false);
  const newLv = skills.addXp('parkour', 500);
  assert.ok(newLv >= 5, 'unlocked members skill gains XP and levels normally');
  assert.equal(skills.xpOf('parkour'), 500);
});

// ---- Solana Read-Only Members Gate tests ----

test('membership config ships with empty TOKEN_MINT, positive MIN_HOLD, and valid RPC_URL', () => {
  assert.equal(TOKEN_MINT, '');
  assert.ok(MIN_HOLD > 0);
  assert.ok(RPC_URL.startsWith('https://'));
});

test('parseTokenAccountsBalance sums multiple SPL token accounts cleanly', () => {
  const rpcPayload = {
    jsonrpc: '2.0',
    id: 1,
    result: {
      value: [
        { account: { data: { parsed: { info: { tokenAmount: { uiAmount: 450.5 } } } } } },
        { account: { data: { parsed: { info: { tokenAmount: { uiAmountString: '600' } } } } } },
      ],
    },
  };
  assert.equal(parseTokenAccountsBalance(rpcPayload), 1050.5);
  assert.equal(parseTokenAccountsBalance({ result: { value: [] } }), 0);
});

test('evaluateMembership keeps members locked with coming_soon when TOKEN_MINT is empty', () => {
  const res = evaluateMembership({ tokenMint: '', minHold: 1000, wallet: 'FakeWallet111', balance: 999999 });
  assert.equal(res.isMember, false);
  assert.equal(res.status, 'coming_soon');
  assert.match(res.message, /coming soon/i);
});

test('createMembershipGate performs read-only getTokenAccountsByOwner check, caches per session, and rechecks on wallet change', async () => {
  let rpcCalls = 0;
  let lastRpcMethod = '';
  let mockBalance = 1500;
  const mockFetch = async (_url, opts) => {
    rpcCalls += 1;
    const body = JSON.parse(opts.body);
    lastRpcMethod = body.method;
    return {
      ok: true,
      async json() {
        return {
          jsonrpc: '2.0',
          id: 1,
          result: {
            value: [
              { account: { data: { parsed: { info: { tokenAmount: { uiAmount: mockBalance } } } } } },
            ],
          },
        };
      },
    };
  };

  // 1. Empty TOKEN_MINT never hits RPC and stays locked
  const emptyGate = createMembershipGate({ tokenMint: '', minHold: 1000, fetchFn: mockFetch, storage: null, walletsProvider: () => [] });
  await emptyGate.verifyWallet('WalletAAA');
  assert.equal(emptyGate.isMember, false);
  assert.equal(emptyGate.status, 'coming_soon');
  assert.equal(rpcCalls, 0);

  // 2. Active TOKEN_MINT queries getTokenAccountsByOwner read-only and unlocks when balance >= MIN_HOLD
  let acctChangeCb = null;
  const fakeAdapter = {
    id: 'std:phantom',
    name: 'Phantom',
    async connect() { return 'WalletAAA'; },
    async disconnect() {},
    subscribe(cb) { acctChangeCb = cb; return () => { acctChangeCb = null; }; },
  };
  const memStore = new Map();
  const fakeStorage = {
    getItem: (k) => memStore.get(k) ?? null,
    setItem: (k, v) => memStore.set(k, v),
    removeItem: (k) => memStore.delete(k),
  };

  const gate = createMembershipGate({
    tokenMint: 'Mint111111111111111111111111111111111111111',
    minHold: 1000,
    fetchFn: mockFetch,
    storage: fakeStorage,
    walletsProvider: () => [fakeAdapter],
  });

  const conn = await gate.connect();
  assert.equal(conn.ok, true);
  assert.equal(lastRpcMethod, 'getTokenAccountsByOwner');
  assert.equal(gate.isMember, true);
  assert.equal(gate.status, 'member');
  assert.equal(rpcCalls, 1);

  // 3. Cached per session: verifying same wallet again does NOT re-hit RPC
  await gate.verifyWallet('WalletAAA');
  assert.equal(rpcCalls, 1, 'session cache avoids duplicate RPC calls');

  // 4. Wallet change busts cache and rechecks; insufficient balance locks membership
  mockBalance = 250;
  acctChangeCb('WalletBBB');
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(rpcCalls, 2, 'wallet change triggers fresh RPC check');
  assert.equal(gate.isMember, false);
  assert.equal(gate.status, 'insufficient');

  // 5. RPC error fails closed (stays locked)
  const failingGate = createMembershipGate({
    tokenMint: 'Mint111111111111111111111111111111111111111',
    minHold: 1000,
    fetchFn: async () => ({ ok: false, status: 503 }),
    storage: null,
    walletsProvider: () => [],
  });
  await failingGate.verifyWallet('WalletCCC');
  assert.equal(failingGate.isMember, false);
  assert.equal(failingGate.status, 'error');

  // Direct fetchSplBalance check with empty mint returns 0 without calling fetch
  assert.equal(await fetchSplBalance({ wallet: 'WalletAAA', tokenMint: '', fetchFn: mockFetch }), 0);
});

// ---- Universal Enterable Cars (parked, traffic, police, dealership) tests ----

test('all 11 city vehicle models have valid driving specs and move under stepVehicle', () => {
  const kinds = ['hatch', 'sedan', 'taxi', 'suv', 'pickup', 'van', 'truck', 'bus', 'coupe', 'roadster', 'police'];
  for (const kind of kinds) {
    const spec = getVehicleSpec(kind);
    assert.equal(spec.kind, kind, `spec kind should match ${kind}`);
    assert.ok(spec.maxSpeed > 8 && spec.accel > 5 && spec.brake > 10 && spec.turnRate > 1 && spec.grip > 5);

    const state = { x: 0, z: 0, heading: 0, speed: 0, steer: 0, vx: 0, vz: 0, drifting: false };
    for (let i = 0; i < 15; i++) {
      stepVehicle(state, { throttle: 1, steer: 0, handbrake: false }, spec, 0.05, () => true, 1);
    }
    assert.ok(state.z > 1, `${kind} should drive forward smoothly`);
  }
});

test('computeEntryEffects handles owned, parked, dealership, occupied traffic, and police cars', () => {
  // Owned car: no heat, no pull-out
  const owned = computeEntryEffects({ source: 'owned', owned: true, occupied: false, name: 'Veloce EV' }, true);
  assert.equal(owned.heatDelta, 0);
  assert.equal(owned.pullOutDriver, false);

  // Unowned parked car: +1 heat, no pull-out
  const parked = computeEntryEffects({ source: 'parked', owned: false, occupied: false, name: 'Metro Sedan' }, false);
  assert.equal(parked.heatDelta, 1);
  assert.equal(parked.pullOutDriver, false);

  // Dealership display car: +1 heat if not owned, 0 if model already owned
  const dealerUnowned = computeEntryEffects({ source: 'dealership', owned: false, occupied: false, name: 'Apex GT Coupe' }, false);
  assert.equal(dealerUnowned.heatDelta, 1);
  assert.equal(dealerUnowned.pullOutDriver, false);
  const dealerOwned = computeEntryEffects({ source: 'dealership', owned: false, occupied: false, name: 'Apex GT Coupe' }, true);
  assert.equal(dealerOwned.heatDelta, 0);

  // Occupied traffic car: +1 heat + pulls out civilian driver
  const traffic = computeEntryEffects({ source: 'traffic', owned: false, occupied: true, name: 'Metro Transit Bus' }, true);
  assert.equal(traffic.heatDelta, 1);
  assert.equal(traffic.pullOutDriver, true);
  assert.equal(traffic.driverIsPolice, false);

  // Parked police cruiser: +2 heat, no officer inside
  const policeParked = computeEntryEffects({ source: 'police', owned: false, occupied: false, name: 'Metro Patrol Cruiser' }, false);
  assert.equal(policeParked.heatDelta, 2);
  assert.equal(policeParked.pullOutDriver, false);
  assert.equal(policeParked.driverIsPolice, true);

  // Active occupied police cruiser: +2 heat + pulls out Metro Patrol officer
  const policeActive = computeEntryEffects({ source: 'police', owned: false, occupied: true, name: 'Metro Patrol Cruiser' }, false);
  assert.equal(policeActive.heatDelta, 2);
  assert.equal(policeActive.pullOutDriver, true);
  assert.equal(policeActive.driverIsPolice, true);
});

test('findNearestEnterable picks closest available car across all types and skips hidden cruisers', () => {
  const list = [
    { id: 'hidden-police', x: 0.5, z: 0, available: false, aiDriven: true },
    { id: 'far-parked', x: 12, z: 0, available: true, aiDriven: false },
    { id: 'moving-traffic', x: 5.2, z: 0, available: true, aiDriven: true },
    { id: 'near-parked', x: 3.1, z: 0, available: true, aiDriven: false },
  ];
  assert.equal(findNearestEnterable(list, { x: 0, z: 0 }, 4.8)?.id, 'near-parked');
  assert.equal(findNearestEnterable(list.filter((c) => c.id !== 'near-parked'), { x: 0, z: 0 }, 4.8)?.id, 'moving-traffic');
  assert.equal(findNearestEnterable([list[0], list[1]], { x: 0, z: 0 }, 4.8), null);
});

test('vehicle step stays stable across frame sizes, slides on walls, and does not tunnel', () => {
  const spec = { maxSpeed: 14, accel: 12, brake: 18, turnRate: 2.5, grip: 8 };
  const fresh = () => ({ x: 0, z: 0, heading: 0, speed: 0, steer: 0, vx: 0, vz: 0, drifting: false });
  function roll(dt, steps) {
    const state = fresh();
    for (let i = 0; i < steps; i++) {
      stepVehicle(state, { throttle: 1, steer: 0, handbrake: false }, spec, dt, () => true, 1);
    }
    return state;
  }
  const fine = roll(1 / 60, 120);
  const coarse = roll(1 / 30, 60);
  assert.ok(Math.abs(fine.speed - coarse.speed) < 0.4, 'one second of throttle agrees at 60fps and 30fps');
  assert.ok(Math.abs(fine.z - coarse.z) < 1, 'distance agrees across those frame sizes');

  const parked = fresh();
  for (let i = 0; i < 40; i++) {
    stepVehicle(parked, { throttle: 0, steer: 1, handbrake: true }, spec, 1 / 60, () => true, 1);
  }
  assert.ok(Math.abs(parked.heading) < 0.15, 'a stopped car does not spin in place');

  const turning = { x: 0, z: 0, heading: 0, speed: 8, steer: 0, vx: 0, vz: 8, drifting: false };
  for (let i = 0; i < 40; i++) {
    stepVehicle(turning, { throttle: 1, steer: 1, handbrake: false }, spec, 1 / 60, () => true, 1);
  }
  assert.ok(turning.x > 0.4, 'steer left swings the nose toward the driver left');

  const angled = {
    x: 0, z: 0, heading: 0.55, speed: 9, steer: 0,
    vx: Math.sin(0.55) * 9, vz: Math.cos(0.55) * 9, drifting: false,
  };
  const wall = (_x, z) => z < 2;
  for (let i = 0; i < 90; i++) {
    stepVehicle(angled, { throttle: 1, steer: 0, handbrake: false }, spec, 1 / 60, wall, 1);
  }
  assert.ok(angled.z < 2.2, 'car stays on the near side of the wall');
  assert.ok(angled.x > 1, 'car slides along the wall instead of stopping dead');

  const fast = { x: 0, z: 0, heading: 0, speed: 24, steer: 0, vx: 0, vz: 24, drifting: false };
  const thin = (_x, z) => z < 1 || z > 1.45;
  stepVehicle(fast, { throttle: 1, steer: 0, handbrake: false }, spec, 0.1, thin, 1);
  assert.ok(fast.z < 1.2, 'a long frame does not tunnel a thin wall');
});

test('traffic and police stay out of the player car and do not stack on each other', () => {
  const player = { x: 0, z: 0, heading: 0, spec: { kind: 'hatch' } };
  const traffic = {
    x: 0, z: -0.8, heading: 0, speed: 4.2, cruise: 4.2,
    axis: 'z', dir: 1, pos: -0.8, lane: 0, half: 1.3, kind: 'sedan',
  };
  const cop = { x: 0.15, z: 0.1, heading: 0, speed: 6, active: true, hijacked: false, kind: 'police' };
  resolveCityTraffic({ blockers: [player], traffic: [traffic], police: [cop] });
  assert.ok(Math.hypot(traffic.x - player.x, traffic.z - player.z) > 2.2, 'traffic is pushed clear of the player');
  assert.equal(traffic.speed, 0, 'traffic stops instead of driving through');
  const copAhead = cop.z - player.z;
  const copSide = player.x - cop.x;
  const clearLong = Math.abs(copAhead) >= 1.32 + 1.05 + 0.2;
  const clearSide = Math.abs(copSide) >= 0.66 + 0.62 + 0.2;
  assert.ok(clearLong || clearSide, 'police cruiser is pushed clear of the player');

  const lead = {
    x: 0, z: 6, heading: 0, speed: 3, cruise: 3.4,
    axis: 'z', dir: 1, pos: 6, lane: 0, half: 1.3, kind: 'sedan',
  };
  const rear = {
    x: 0, z: 4.1, heading: 0, speed: 4.5, cruise: 4.5,
    axis: 'z', dir: 1, pos: 4.1, lane: 0, half: 1.3, kind: 'hatch',
  };
  resolveCityTraffic({ blockers: [], traffic: [lead, rear], police: [] });
  assert.ok(lead.z - rear.z > 2.4, 'the follower drops back instead of stacking');
  assert.ok(rear.speed <= lead.speed + 0.01, 'the follower does not keep a faster closing speed');
});

test('computeExitSpot picks driver door first and falls back to open side when blocked', () => {
  const car = { x: 10, z: 10, heading: 0 };
  const openAll = computeExitSpot(car, () => true, 1.5);
  assert.ok(openAll);
  assert.ok(Math.abs(openAll.x - 11.5) < 0.01 && Math.abs(openAll.z - 10) < 0.01);

  // Block driver side (x > 10.5), should choose passenger side (x = 8.5)
  const leftBlocked = computeExitSpot(car, (x) => x < 10.5, 1.5);
  assert.ok(leftBlocked);
  assert.ok(Math.abs(leftBlocked.x - 8.5) < 0.01);

  assert.equal(computeExitSpot(car, () => false, 1.5), null);
});

// ---------------------------------------------------------------- walking

const near = (a, b, message) => assert.ok(Math.abs(a - b) < 1e-9, `${message}: ${a} vs ${b}`);
const HELD = { up: false, down: false, left: false, right: false };

test('WASD and the arrow keys steer the same way, by physical key', () => {
  const pairs = [['KeyW', 'ArrowUp', 'up'], ['KeyS', 'ArrowDown', 'down'], ['KeyA', 'ArrowLeft', 'left'], ['KeyD', 'ArrowRight', 'right']];
  for (const [letter, arrow, way] of pairs) {
    assert.equal(walkKey({ code: letter }), way);
    assert.equal(walkKey({ code: arrow }), way);
  }
  assert.equal(walkKey({ code: 'KeyW', key: 'z' }), 'up', 'AZERTY keeps the diamond');
  assert.equal(walkKey({ key: 'W' }), 'up', 'caps lock, and browsers without codes');
  assert.equal(walkKey({ code: 'KeyE', key: 'e' }), null);
  assert.deepEqual(keysToStick({ ...HELD, up: true, down: true }), { x: 0, y: 0 }, 'opposites cancel');
  const { x, y } = keysToStick({ ...HELD, up: true, right: true });
  near(Math.hypot(x, y), 1, 'a diagonal is no faster');
});

test('walking follows the camera whichever way it is turned', () => {
  for (const yaw of [0, Math.PI / 4, 1.9, Math.PI, -2.4]) {
    const camera = { x: Math.sin(yaw), z: Math.cos(yaw) }; // from the walker toward the camera
    const go = (keys) => stickToWorld(keysToStick({ ...HELD, ...keys }), yaw);
    const up = go({ up: true });
    const down = go({ down: true });
    const right = go({ right: true });
    const left = go({ left: true });
    near(up.x * camera.x + up.z * camera.z, -1, `up walks away from the camera at ${yaw}`);
    near(down.x * camera.x + down.z * camera.z, 1, `down walks toward it at ${yaw}`);
    near(right.x * camera.x + right.z * camera.z, 0, `right goes across the view at ${yaw}`);
    near(right.x * -up.z + right.z * up.x, 1, `right is the right-hand side at ${yaw}`);
    near(left.x, -right.x, 'left mirrors right');
    near(left.z, -right.z, 'left mirrors right');
  }
  const home = stickToWorld({ x: 0, y: 1 }, Math.PI / 4);
  assert.ok(home.x < -0.7 && home.z < -0.7, 'at the default camera, up is north-west');
});

test('the thumb stick has a dead zone and never exceeds full speed', () => {
  assert.deepEqual(thumbToStick(3, 3), { x: 0, y: 0 });
  assert.deepEqual(thumbToStick(0, 0), { x: 0, y: 0 });
  const push = thumbToStick(0, -400);
  near(push.y, 1, 'pushing up the screen is forward');
  near(push.x, 0, 'and straight');
});

test('a walker slides along walls, never through them, and can back out', () => {
  const wall = (x) => x < 5; // open to the west of x = 5
  const along = slideMove(4, 0, 2, 2, wall);
  assert.ok(along.x <= 5 - BODY_RADIUS + 0.13 && along.x < 5, 'stops at the wall');
  assert.ok(along.z > 1.9, 'keeps the other half of the step');
  const head = slideMove(4, 0, 3, 0, wall);
  assert.ok(head.x < 5 && head.z === 0, 'straight on just stops');
  const thin = (x) => x < 5 || x > 5.4;
  assert.ok(slideMove(4, 0, 6, 0, thin).x < 5, 'a long step cannot jump a thin wall');
  const corner = slideMove(4, 4, 3, 3, (x, z) => x < 5 && z < 5);
  assert.ok(corner.x < 5 && corner.z < 5, 'held in a corner');
  const out = slideMove(4.95, 0, -1, 0, wall);
  assert.ok(out.x < 4.1, 'pressed against the wall, it can still walk away');
  // One frame at a time: a click can end a path anywhere on the last free tile.
  for (const from of [4.75, 4.8, 4.9, 4.95, 4.99]) {
    const step = (dx, dz) => {
      let at = { x: from, z: 0 };
      for (let k = 0; k < 40; k++) at = slideMove(at.x, at.z, dx, dz, wall);
      return at;
    };
    assert.ok(step(-0.07, 0).x < 2.5, `walks straight off the wall from ${from}`);
    assert.ok(step(0, 0.07).z > 2.5, `walks along the wall from ${from}`);
    assert.ok(step(0.07, 0).x <= Math.max(from, 5 - BODY_RADIUS + 0.13), `is not pushed further in from ${from}`);
  }
  assert.deepEqual(slideMove(1, 2, 0, 0, wall), { x: 1, z: 2, moved: 0 });
  assert.deepEqual(slideMove(1, 2, NaN, 0, wall), { x: 1, z: 2, moved: 0 });
});

test('typing in a field or pressing a browser shortcut never walks', () => {
  for (const tagName of ['INPUT', 'TEXTAREA', 'SELECT']) assert.equal(isTypingTarget({ tagName }), true, tagName);
  assert.equal(isTypingTarget({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isTypingTarget({ tagName: 'CANVAS' }), false);
  assert.equal(isTypingTarget({ tagName: 'BUTTON' }), false);
  assert.equal(isTypingTarget(null), false);
  assert.equal(hasModifier({ ctrlKey: true }), true);
  assert.equal(hasModifier({ metaKey: true }), true);
  assert.equal(hasModifier({ altKey: true }), true);
  assert.equal(hasModifier({ shiftKey: true }), false);
});

// ---------------------------------------------------------------- getting out of a moving car

const rolling = (speed, heading = 0, drift = 0) => ({
  x: 0, z: 0, heading, speed, steer: 0, drifting: false,
  vx: Math.sin(heading) * speed + Math.cos(heading) * drift, vz: Math.cos(heading) * speed - Math.sin(heading) * drift,
});

test('getting out brakes every car to a stop, quickly and without reversing', () => {
  const specs = Object.entries(ALL_VEHICLE_SPECS);
  assert.ok(specs.length >= 11);
  for (const [id, spec] of specs) {
    for (const sign of [1, -0.42]) {
      const car = rolling(spec.maxSpeed * sign, 0.6);
      const start = Math.sign(sign);
      let time = 0;
      let pace = groundSpeed(car);
      while (!brakeToStop(car, spec, 1 / 60, () => true)) {
        time += 1 / 60;
        assert.ok(car.speed * start >= 0, `${id} does not swing past zero`);
        assert.ok(groundSpeed(car) <= pace + 1e-6, `${id} only ever slows down`);
        pace = groundSpeed(car);
        assert.ok(time < MAX_STOP_TIME, `${id} stops before the driver gives up`);
      }
      assert.ok(groundSpeed(car) <= STEP_OUT_SPEED, id);
    }
  }
});

test('an exit stop also kills a slide, and stays stopped', () => {
  const spec = getVehicleSpec('coupe');
  const car = rolling(9, 0.3, 5);
  let frames = 0;
  while (!brakeToStop(car, spec, 1 / 60, () => true) && frames < 200) frames++;
  assert.ok(frames / 60 < MAX_STOP_TIME, 'sideways speed bleeds off too');
  for (let k = 0; k < 60; k++) brakeToStop(car, spec, 1 / 60, () => true);
  const { x, z } = car;
  for (let k = 0; k < 60; k++) brakeToStop(car, spec, 1 / 60, () => true);
  assert.ok(Math.hypot(car.x - x, car.z - z) < 0.01, 'an empty car does not creep');
});

test('a car nobody is driving can only roll gently', () => {
  const car = { ...rolling(12, 1.1, 3), steer: 0.8, drifting: true };
  const before = Math.atan2(car.vx, car.vz);
  clampRollAway(car);
  assert.ok(groundSpeed(car) <= MAX_ROLL_AWAY + 1e-9);
  assert.ok(Math.abs(Math.atan2(car.vx, car.vz) - before) < 1e-9, 'it keeps its direction');
  assert.equal(car.steer, 0);
  assert.equal(car.drifting, false);
  const slow = rolling(MAX_ROLL_AWAY * 0.5);
  assert.deepEqual(clampRollAway({ ...slow }), slow, 'already slow enough: left alone');
});
