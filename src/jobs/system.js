// Jobs, side hustles, caper contracts, combat drills, Focus buffs (Prayer),
// Hacking spells (Magic), artisan recipes (Cooking, Crafting, Smithing,
// Firemaking, Chemistry), gated Members activities, and 3D golden beacon.
import * as THREE from 'three';
import {
  DELIVERY_ROUTES, TAXI_FARES, ODD_JOBS, VENDING_SPOTS, CAPERS,
  COMBAT_DRILLS, FOCUS_BUFFS, HACK_SPELLS,
  COOK_RECIPES, CRAFT_RECIPES, SMITH_RECIPES, CHEMISTRY_RECIPES, FIREMAKING_RECIPES,
  MEMBERS_ACTIVITIES,
} from './data.js';
import { ITEMS } from '../items.js';
import { ITEM_PRICES } from '../economy.js';
import { SKILL_BY_ID } from '../skills.js';
import { heightAt } from '../world/layout.js';

const MEMBER_WORK = 3.6; // seconds of work at a Members activity
const PICKS_SPEED = 0.75; // a Bypass Kit in the bag shortens caper and terminal work
const PLATE_BONUS = 1.2; // an Alloy Plate in the bag improves Defence drills
const HOT_FOOD = ['tuna_bowl', 'street_taco', 'grilled_fish', 'espresso_cup'];
const FOOD_MARKUP = 1.35; // over the Mart's price, at a vending stand
const skillName = (id) => SKILL_BY_ID[id]?.name ?? id;

export function createJobs({
  economy, skills, inventory, police, pedestrians, player, vehicles, audio, membership,
  onXp, onNotify, onJobChange, onFocusChange, onRequireMember, onWork = () => {}, storeItem = (id, n) => inventory.add(id, n),
}) {
  // ---- 3D golden pulsing waypoint beacon
  const group = new THREE.Group();
  group.visible = false;
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffcf56, transparent: true, opacity: 0.34, depthWrite: false });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffe28a, transparent: true, opacity: 0.78, side: THREE.DoubleSide, depthWrite: false });
  const gemMat = new THREE.MeshBasicMaterial({ color: 0xffcf56 });

  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.42, 11, 10, 1, true), beamMat);
  beam.position.y = 5.5;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 24), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), gemMat);
  gem.position.y = 3.2;
  group.add(beam, ring, gem);

  let active = null;
  let beaconClock = 0;
  let activityCooldown = 0;
  let working = 0; // seconds of on-site work done, 0 while travelling
  let warned = false; // the "wrong way to do this" hint was given for this stop
  const hackCooldowns = new Map(); // spell id -> seconds left
  let boostTimer = 0;

  // ---- Focus state (Prayer reskin: temporary buffs drained over time)
  const maxFocusFor = () => Math.max(10, skills.level('focus') * 10);
  let focusPoints = maxFocusFor();
  const activeBuffs = new Set();

  function getFocusState() {
    return {
      points: Math.round(focusPoints),
      max: maxFocusFor(),
      buffs: [...activeBuffs],
    };
  }

  function emitFocus() {
    onFocusChange?.(getFocusState());
  }

  function rechargeFocus(amount = 999, label = 'Focus recharged!') {
    const max = maxFocusFor();
    const before = focusPoints;
    focusPoints = Math.min(max, focusPoints + amount);
    if (focusPoints > before) {
      onXp?.('focus', 14);
      audio?.play('success');
      onNotify?.(`${label} (${Math.round(focusPoints)}/${max} Focus)`, 'good');
      emitFocus();
      return true;
    }
    onNotify?.(`Focus is already full (${max}/${max}).`, 'info');
    return false;
  }

  function toggleFocusBuff(buffId) {
    const buff = FOCUS_BUFFS.find((b) => b.id === buffId);
    if (!buff) return false;
    if (activeBuffs.has(buffId)) {
      activeBuffs.delete(buffId);
      audio?.play('click');
      onNotify?.(`${buff.name} deactivated.`, 'info');
      emitFocus();
      return true;
    }
    if (skills.level('focus') < buff.level) {
      onNotify?.(`${buff.name} requires Focus level ${buff.level}.`, 'warn');
      return false;
    }
    if (focusPoints < 2) {
      onNotify?.('Out of Focus! Drink Volt Fizz, Double Espresso, or rest at the Coffee House.', 'warn');
      return false;
    }
    activeBuffs.add(buffId);
    audio?.play('success');
    onNotify?.(`${buff.name} active! Drains Focus over time.`, 'good');
    emitFocus();
    return true;
  }

  // ---- Hacking spells (Magic reskin: consume Chemistry Hack Charges)
  function castHack(spellId) {
    const spell = HACK_SPELLS.find((s) => s.id === spellId);
    if (!spell) return { ok: false, reason: 'Unknown hack.' };
    if (skills.level('hacking') < spell.level) {
      onNotify?.(`${spell.name} requires Hacking level ${spell.level}.`, 'warn');
      return { ok: false, reason: `Needs Hacking Lv.${spell.level}` };
    }
    if (inventory.countOf('hack_charge') < spell.charges) {
      onNotify?.(`Need ${spell.charges}× Hack Charge (synthesize in Chemistry or buy at Mart).`, 'warn');
      return { ok: false, reason: 'Not enough Hack Charges' };
    }
    const wait = hackCooldowns.get(spell.id) ?? 0;
    if (wait > 0) {
      onNotify?.(`${spell.name} is cooling off: ${Math.ceil(wait)}s.`, 'warn');
      return { ok: false, reason: 'Cooling off' };
    }
    inventory.take('hack_charge', spell.charges);
    if (spell.cooldown) hackCooldowns.set(spell.id, spell.cooldown);
    onXp?.('hacking', spell.xp);
    audio?.play('hack');

    if (spell.id === 'door_bypass') {
      economy.addCash(35);
      onNotify?.(`Door Bypass executed! +$35 & +${spell.xp} Hacking XP.`, 'good');
    } else if (spell.id === 'camera_loop') {
      if (police.state.stars > 0) {
        if (skills.level('hacking') >= 15) police.clearHeat('camera_loop');
        else police.reduceHeat(1, 'camera_loop');
        onNotify?.(`Camera Loop active — Metro Patrol heat reduced! (+${spell.xp} Hacking XP)`, 'good');
      } else {
        onNotify?.(`Camera Loop tested cleanly (+${spell.xp} Hacking XP).`, 'good');
      }
    } else if (spell.id === 'emp_surge') {
      police.empStun(6);
      onNotify?.(`EMP Pulse fired — pursuing cruisers stalled for 6s! (+${spell.xp} Hacking XP)`, 'good');
    }
    return { ok: true };
  }

  // ---- Combat Drills (light stylized training)
  function runCombatDrill(drillId) {
    const drill = COMBAT_DRILLS.find((d) => d.id === drillId) ?? COMBAT_DRILLS[0];
    if (activityCooldown > 0) {
      onNotify?.('Catch your breath for a second first.', 'warn');
      return false;
    }
    activityCooldown = 1.6;
    const plated = drill.skill === 'defence' && inventory.countOf('steel_plate') > 0;
    const xp = Math.round(drill.xp * (plated ? PLATE_BONUS : 1));
    onXp?.(drill.skill, xp);
    onXp?.('hitpoints', drill.hpXp);
    boostTimer = Math.max(boostTimer, 18);
    audio?.play('success');
    onNotify?.(`${drill.name}: +${xp} ${skillName(drill.skill)} XP & +${drill.hpXp} Hitpoints XP!${plated ? ' (Alloy Plate bonus)' : ''}`, 'good');
    return true;
  }

  // ---- Members Gate Helper
  function requireMember(label = 'Members content') {
    if (membership?.isMember) return true;
    audio?.play('warn');
    onNotify?.(`${label} requires Scaper Membership. See the Members screen.`, 'warn');
    onRequireMember?.(label);
    return false;
  }

  function startMemberActivity(activityId) {
    const act = MEMBERS_ACTIVITIES.find((a) => a.id === activityId);
    if (!act) return false;
    if (!requireMember(act.name)) return false;
    setActive({
      kind: 'member',
      id: act.id,
      skill: act.skill,
      title: `Members: ${act.name}`,
      hint: `Head to ${act.spot.label} — ${act.summary}`,
      stage: 'work',
      target: { x: act.spot.x, z: act.spot.z },
      reward: act.cash,
      rewardItem: act.rewardItem || null,
      xpMap: { [act.skill]: act.xp },
      heat: act.heat || 0,
      verb: `${act.name}...`,
      duration: MEMBER_WORK,
      timer: 0,
      maxTimer: 0,
    });
    audio?.play('click');
    onNotify?.(`Started ${act.name}. Follow the gold beacon!`, 'good');
    return true;
  }

  function setActive(job) {
    active = job;
    warned = false;
    stopWork();
    if (job?.target) {
      group.visible = true;
      placeBeacon();
    } else {
      group.visible = false;
    }
    if (!job || job.kind !== 'vending') pedestrians.setAttractTarget(null);
    onJobChange?.(active);
  }

  const placeBeacon = () => group.position.set(active.target.x, heightAt(active.target.x, active.target.z), active.target.z);

  function stopWork() {
    if (!working) return;
    working = 0;
    onWork(null);
  }

  /** On-site work: stand by the beacon until the bar fills. True once it has. */
  function workAt(dt, near, isDriving) {
    if (!near) {
      if (working) onNotify?.('You walked off the job. Head back to the beacon to start over.', 'warn');
      stopWork();
      warned = false;
      return false;
    }
    if (isDriving) {
      if (!warned) onNotify?.('Park up and step out to get to work.', 'warn');
      warned = true;
      stopWork();
      return false;
    }
    const picks = (active.kind === 'caper' || active.skill === 'hacking') && inventory.countOf('lockpick_set') > 0;
    const needed = (active.duration || 3) * (picks ? PICKS_SPEED : 1);
    working += dt;
    onWork(active.verb ?? 'Working...', Math.min(1, working / needed), active.skill ?? 'hacking');
    if (working < needed) return false;
    stopWork();
    return true;
  }

  /** Hot food in the bag goes first at a vending stand, up to one per customer. */
  function sellHotFood(customers) {
    let left = customers;
    let earned = 0;
    let sold = 0;
    for (const id of HOT_FOOD) {
      if (left <= 0) break;
      const count = inventory.take(id, left);
      left -= count;
      sold += count;
      earned += Math.round(count * ITEM_PRICES[id].sell * FOOD_MARKUP);
    }
    if (sold) onNotify?.(`Customers bought ${sold} hot ${sold === 1 ? 'dish' : 'dishes'} from your bag for $${earned}.`, 'good');
    return earned;
  }

  function cancelJob() {
    if (!active) return;
    const title = active.title;
    setActive(null);
    onNotify?.(`Cancelled ${title}.`, 'info');
  }

  function startDelivery(routeId) {
    const r = DELIVERY_ROUTES.find((d) => d.id === routeId) ?? DELIVERY_ROUTES[0];
    setActive({
      kind: 'delivery',
      id: r.id,
      title: `Courier: ${r.title}`,
      hint: `Pick up parcel at ${r.pickup.label}`,
      stage: 'pickup',
      target: { x: r.pickup.x, z: r.pickup.z },
      dropoff: { x: r.dropoff.x, z: r.dropoff.z },
      dropoffLabel: r.dropoff.label,
      reward: r.cash,
      xpMap: r.xp,
      timer: 95,
      maxTimer: 95,
    });
    audio?.play('click');
    onNotify?.(`Courier job accepted! Pick up at ${r.pickup.label}.`, 'good');
  }

  function startTaxi(fareId) {
    const f = TAXI_FARES.find((d) => d.id === fareId) ?? TAXI_FARES[0];
    setActive({
      kind: 'taxi',
      id: f.id,
      title: `Taxi: ${f.title}`,
      hint: `Pick up rider at ${f.pickup.label} (drive a car!)`,
      stage: 'pickup',
      target: { x: f.pickup.x, z: f.pickup.z },
      dropoff: { x: f.dropoff.x, z: f.dropoff.z },
      dropoffLabel: f.dropoff.label,
      reward: f.cash,
      xpMap: f.xp,
      timer: 105,
      maxTimer: 105,
    });
    audio?.play('click');
    onNotify?.(`Metro Taxi dispatch: pick up passenger at ${f.pickup.label}.`, 'good');
  }

  function startOddJob(jobId) {
    const j = ODD_JOBS.find((d) => d.id === jobId) ?? ODD_JOBS[0];
    setActive({
      kind: 'odd',
      id: j.id,
      title: j.title,
      hint: `Head to ${j.spot.label} on foot or by car`,
      stage: 'work',
      target: { x: j.spot.x, z: j.spot.z },
      reward: j.cash,
      xpMap: { [j.skill]: j.xp },
      skill: j.skill,
      verb: j.verb,
      duration: j.duration,
      timer: 0,
      maxTimer: 0,
    });
    audio?.play('click');
    onNotify?.(`Started odd job: ${j.title}. Follow the gold beacon!`, 'good');
  }

  function startVending(spotIdx = 0) {
    const v = typeof spotIdx === 'number'
      ? (VENDING_SPOTS[spotIdx] ?? VENDING_SPOTS[0])
      : (VENDING_SPOTS.find((s) => s.label === spotIdx) ?? VENDING_SPOTS[0]);
    setActive({
      kind: 'vending',
      id: `vending-${v.label}`,
      title: `Vending: ${v.label}`,
      hint: `Head to ${v.label} to open your pop-up cart`,
      stage: 'goto',
      target: { x: v.x, z: v.z },
      reward: 58,
      xpMap: { cooking: 34, crafting: 28 },
      timer: 12,
      maxTimer: 12,
    });
    audio?.play('click');
    onNotify?.(`Head to ${v.label} to run a street vending shift!`, 'good');
  }

  function startCaper(caperId) {
    const c = CAPERS.find((d) => d.id === caperId) ?? CAPERS[0];
    const reqLevel = c.hackLevel ?? 1;
    if (skills.level('hacking') < reqLevel) {
      onNotify?.(`Requires Hacking level ${reqLevel} for ${c.name}.`, 'warn');
      return false;
    }
    setActive({
      kind: 'caper',
      id: c.id,
      title: `Contract: ${c.name}`,
      hint: `Reach ${c.target.label} to grab the payload`,
      stage: 'infiltrate',
      target: { x: c.target.x, z: c.target.z },
      escape: { x: c.stash.x, z: c.stash.z },
      escapeLabel: c.stash.label,
      reward: c.cash,
      xpMap: c.xp,
      heat: c.stars ?? 1,
      verb: 'Copying the payload...',
      duration: c.hackTime,
      timer: 0,
      maxTimer: 0,
    });
    audio?.play('click');
    onNotify?.(`Contract live: ${c.name}. Reach ${c.target.label}!`, 'good');
    return true;
  }

  function completeJob(bonus = 0) {
    if (!active) return;
    const car = vehicles?.getActive?.();
    let mult = 1;
    if (active.kind === 'delivery' && car?.spec?.deliveryBonus) mult = 1.35;
    if (active.kind === 'taxi' && car?.spec?.taxiBonus) mult = 1.3;
    const totalCash = Math.round(active.reward * mult) + bonus;
    const isCaper = active.kind === 'caper';
    economy.addCash(totalCash);
    if (active.rewardItem && !inventory.add(active.rewardItem, 1)) {
      storeItem(active.rewardItem, 1);
      onNotify?.(`Your bag is full, so the ${ITEMS[active.rewardItem].name} went to your bank.`, 'info');
    }
    if (active.kind === 'member' && active.heat > 0) {
      police.addHeat(active.heat, active.title);
      audio?.play('siren');
    }
    if (isCaper) economy.recordHeist();
    else economy.recordJob();
    const xpEntries = Object.entries(active.xpMap ?? {});
    for (const [skillId, amount] of xpEntries) onXp?.(skillId, amount);
    const xpSummary = xpEntries.map(([s, a]) => `+${a} ${skillName(s)}`).join(', ');
    audio?.play(isCaper ? 'level' : 'cash');
    onNotify?.(`Completed ${active.title}! Earned $${totalCash} (${xpSummary} XP).`, 'good');
    setActive(null);
  }

  function runRecipe(recipe, skillId) {
    if (!recipe) return { ok: false, reason: 'Unknown recipe.' };
    if (skills.level(skillId) < recipe.level) {
      onNotify?.(`Needs ${skillName(skillId)} level ${recipe.level}.`, 'warn');
      return { ok: false, reason: `Needs ${skillId} Lv.${recipe.level}` };
    }
    for (const inp of recipe.inputs) {
      if (inventory.countOf(inp.id) < inp.count) {
        const name = ITEMS[inp.id]?.name ?? inp.id;
        onNotify?.(`Need ${inp.count}× ${name} in your bag.`, 'warn');
        return { ok: false, reason: `Missing ${name}` };
      }
    }
    for (const inp of recipe.inputs) inventory.take(inp.id, inp.count);
    const qty = recipe.outputQty ?? 1;
    const added = inventory.add(recipe.output, qty);
    if (!added) {
      for (const inp of recipe.inputs) inventory.add(inp.id, inp.count);
      onNotify?.('Your bag is full!', 'warn');
      return { ok: false, reason: 'Bag is full' };
    }
    onXp?.(skillId, recipe.xp);
    audio?.play('success');
    const outName = ITEMS[recipe.output]?.name ?? recipe.name;
    onNotify?.(`${outName}${qty > 1 ? ` ×${qty}` : ''} ready! (+${recipe.xp} ${skillName(skillId)} XP)`, 'good');
    return { ok: true };
  }

  function lightFire(recipeId) {
    const r = FIREMAKING_RECIPES.find((f) => f.id === recipeId);
    if (!r) return { ok: false, reason: 'Unknown timber.' };
    if (skills.level('firemaking') < r.level) {
      onNotify?.(`Needs Firemaking level ${r.level}.`, 'warn');
      return { ok: false, reason: `Needs Firemaking Lv.${r.level}` };
    }
    if (inventory.countOf(r.input) < 1) {
      const name = ITEMS[r.input]?.name ?? r.input;
      onNotify?.(`Need 1× ${name} in your bag.`, 'warn');
      return { ok: false, reason: `Missing ${name}` };
    }
    inventory.take(r.input, 1);
    economy.addCash(r.cash);
    onXp?.('firemaking', r.xp);
    audio?.play('success');
    onNotify?.(`${r.name}! +${r.xp} Firemaking XP & +$${r.cash} warmth tip.`, 'good');
    return { ok: true };
  }

  const cook = (id) => runRecipe(COOK_RECIPES.find((r) => r.id === id), 'cooking');
  const craft = (id) => runRecipe(CRAFT_RECIPES.find((r) => r.id === id), 'crafting');
  const smith = (id) => runRecipe(SMITH_RECIPES.find((r) => r.id === id), 'smithing');
  const synthesize = (id) => runRecipe(CHEMISTRY_RECIPES.find((r) => r.id === id), 'chemistry');

  function trainFitness() {
    return runCombatDrill('street_press');
  }

  function practiceHack() {
    if (activityCooldown > 0) {
      onNotify?.('The terminal is still rebooting. Give it a second.', 'warn');
      return;
    }
    activityCooldown = 2.0;
    onXp?.('hacking', 42);
    if (police.state.stars > 0 && skills.level('hacking') >= 5) {
      police.reduceHeat(1, 'hacked');
      audio?.play('level');
      onNotify?.('Spoofed Metro Patrol cameras! Heat reduced & +42 Hacking XP.', 'good');
      return;
    }
    economy.addCash(24);
    audio?.play('cash');
    onNotify?.('Patched a city data bounty: +$24 & +42 Hacking XP.', 'good');
  }

  function useItem(itemId) {
    const item = ITEMS[itemId];
    if (!item || inventory.countOf(itemId) < 1) return false;
    if (itemId === 'signal_jammer') {
      if (police.state.stars <= 0) {
        onNotify?.('No active Wanted Heat to scramble right now.', 'info');
        return false;
      }
      inventory.take(itemId, 1);
      police.clearHeat('jammer');
      audio?.play('level');
      onNotify?.('Signal Scrambler fired — Metro Patrol lost your trail!', 'good');
      return true;
    }
    if (item.edible) {
      inventory.take(itemId, 1);
      const hpXp = item.hitpointsXp ?? 20;
      onXp?.('hitpoints', hpXp);
      if (item.focusRestore) {
        focusPoints = Math.min(maxFocusFor(), focusPoints + item.focusRestore);
        emitFocus();
      }
      boostTimer = Math.max(boostTimer, 25);
      audio?.play('success');
      onNotify?.(`Used ${item.name}! +${hpXp} Hitpoints XP, +${item.focusRestore ?? 0} Focus & speed boost.`, 'good');
      return true;
    }
    onNotify?.(`${item.name} is used in recipes, hacking, or sold at the Mart.`, 'info');
    return false;
  }

  function update(dt, playerPos, isDriving) {
    let settled = false; // something the City panel greys out is ready again
    if (activityCooldown > 0) {
      activityCooldown = Math.max(0, activityCooldown - dt);
      settled = activityCooldown === 0;
    }
    for (const [id, left] of hackCooldowns) {
      if (left > dt) hackCooldowns.set(id, left - dt);
      else {
        hackCooldowns.delete(id);
        settled = true;
      }
    }
    if (settled) emitFocus();
    if (boostTimer > 0) boostTimer = Math.max(0, boostTimer - dt);

    // Drain Focus points while buffs are active
    if (activeBuffs.size > 0) {
      let drain = 0;
      for (const id of activeBuffs) {
        const b = FOCUS_BUFFS.find((x) => x.id === id);
        if (b) drain += b.drainPerSec;
      }
      const prevRound = Math.round(focusPoints);
      focusPoints = Math.max(0, focusPoints - drain * dt);
      if (focusPoints <= 0) {
        activeBuffs.clear();
        audio?.play('warn');
        onNotify?.('Focus depleted — temporary buffs turned off. Recharge at Coffee House!', 'warn');
        emitFocus();
      } else if (Math.round(focusPoints) !== prevRound) {
        emitFocus();
      }
    }

    // Apply combined movement speed scale from Focus Sprint Stride + food boost
    const strideMult = activeBuffs.has('sprint_stride') ? 1.22 : 1;
    const foodMult = boostTimer > 0 ? 1.22 : 1;
    player.setSpeedScale(Math.max(strideMult, foodMult));

    if (group.visible) {
      beaconClock += dt;
      gem.position.y = 3.1 + Math.sin(beaconClock * 3.2) * 0.35;
      gem.rotation.y += dt * 2.1;
      ring.scale.setScalar(1 + Math.sin(beaconClock * 4) * 0.14);
    }

    if (!active) return;

    if (active.timer > 0 && active.stage !== 'goto') {
      active.timer -= dt;
      if (active.timer <= 0) {
        if (active.kind === 'vending' && active.stage === 'selling') {
          const crowd = pedestrians.countNear(playerPos, 10);
          completeJob(crowd * 12 + sellHotFood(crowd + 3));
          return;
        }
        const failed = active.title;
        setActive(null);
        audio?.play('warn');
        onNotify?.(`Time ran out on ${failed}.`, 'warn');
        return;
      }
    }

    const dist = Math.hypot(playerPos.x - active.target.x, playerPos.z - active.target.z);
    const arriveRadius = isDriving ? 4.8 : 3.4;

    if (active.kind === 'delivery') {
      if (active.stage === 'pickup' && dist < arriveRadius) {
        active.stage = 'dropoff';
        active.target = { ...active.dropoff };
        active.hint = `Deliver parcel to ${active.dropoffLabel}`;
        placeBeacon();
        audio?.play('success');
        onNotify?.(`Parcel picked up! Deliver to ${active.dropoffLabel}.`, 'good');
        onJobChange?.(active);
      } else if (active.stage === 'dropoff' && dist < arriveRadius) {
        completeJob(active.timer > active.maxTimer * 0.4 ? 20 : 0);
      }
    } else if (active.kind === 'odd' || active.kind === 'member') {
      if (workAt(dt, dist < arriveRadius, isDriving)) completeJob();
    } else if (active.kind === 'taxi') {
      if (active.stage === 'pickup' && dist < arriveRadius) {
        if (!isDriving) {
          if (!warned) onNotify?.('Hop in a car to pick up your taxi rider!', 'warn');
          warned = true;
          return;
        }
        active.stage = 'dropoff';
        active.target = { ...active.dropoff };
        active.hint = `Drop off rider at ${active.dropoffLabel}`;
        placeBeacon();
        audio?.play('success');
        onNotify?.(`Rider aboard! Drive to ${active.dropoffLabel}.`, 'good');
        onJobChange?.(active);
      } else if (active.stage === 'dropoff' && dist < arriveRadius) {
        if (isDriving) completeJob(active.timer > 25 ? 25 : 0);
        else if (!warned) {
          warned = true;
          onNotify?.('Your rider is still waiting in the car.', 'warn');
        }
      } else if (dist > arriveRadius + 2) {
        warned = false;
      }
    } else if (active.kind === 'vending') {
      if (active.stage === 'goto' && dist < arriveRadius) {
        active.stage = 'selling';
        active.hint = 'Serving street customers — stay by your stand!';
        pedestrians.setAttractTarget(active.target);
        audio?.play('success');
        onNotify?.('Pop-up stand open! Nearby pedestrians are lining up.', 'good');
        onJobChange?.(active);
      } else if (active.stage === 'selling' && dist > 9) {
        onNotify?.('Left your vending spot early.', 'warn');
        setActive(null);
      }
    } else if (active.kind === 'caper') {
      if (active.stage === 'infiltrate') {
        if (!workAt(dt, dist < arriveRadius, isDriving)) return;
        active.stage = 'escape';
        active.target = { ...active.escape };
        active.hint = `Package secured! Deliver to ${active.escapeLabel}.`;
        placeBeacon();
        police.addHeat(active.heat, active.title);
        audio?.play('siren');
        onNotify?.(`Got the payload — Metro Patrol alerted! Reach ${active.escapeLabel}!`, 'warn');
        onJobChange?.(active);
      } else if (active.stage === 'escape' && dist < arriveRadius) {
        completeJob();
      }
    }
  }

  return {
    group,
    getActive: () => active,
    getObjectivePos: () => (active?.target ? { ...active.target } : null),
    getFocusState,
    hasBuff: (id) => activeBuffs.has(id),
    get resting() { return activityCooldown > 0; },
    hackCooldown: (id) => Math.ceil(hackCooldowns.get(id) ?? 0),
    get working() { return working > 0; },
    rechargeFocus,
    toggleFocusBuff,
    castHack,
    runCombatDrill,
    startMemberActivity,
    requireMember,
    startDelivery,
    startTaxi,
    startOddJob,
    startVending,
    startCaper,
    cancelJob,
    cook,
    craft,
    smith,
    synthesize,
    lightFire,
    trainFitness,
    practiceHack,
    useItem,
    update,
  };
}
