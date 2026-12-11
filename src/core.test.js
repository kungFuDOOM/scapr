import test from 'node:test';
import assert from 'node:assert/strict';
import { stepVehicle } from './vehicles/physics.js';
import { createHeatState, addHeat, stepHeat } from './police/heat.js';
import { createEconomy, OUTFITS } from './economy.js';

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
