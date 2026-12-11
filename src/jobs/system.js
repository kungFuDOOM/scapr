// Jobs, side hustles, caper contracts, cooking, crafting, gym/hack activities,
// consumable items, and the 3D golden objective waypoint beacon.
import * as THREE from 'three';
import {
  DELIVERY_ROUTES, TAXI_FARES, ODD_JOBS, VENDING_SPOTS, CAPERS, COOK_RECIPES, CRAFT_RECIPES,
} from './data.js';
import { ITEMS } from '../items.js';

export function createJobs({
  economy, skills, inventory, police, pedestrians, player, vehicles, audio,
  onXp, onNotify, onJobChange,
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
  let boostTimer = 0;

  function setActive(job) {
    active = job;
    if (job?.target) {
      group.visible = true;
      group.position.set(job.target.x, 0, job.target.z);
    } else {
      group.visible = false;
    }
    if (!job || job.kind !== 'vending') pedestrians.setAttractTarget(null);
    onJobChange?.(active);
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
      hint: `Head to ${j.spot.label} — ${j.verb}`,
      stage: 'work',
      target: { x: j.spot.x, z: j.spot.z },
      reward: j.cash,
      xpMap: { [j.skill]: j.xp },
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
      xpMap: { trading: 44, cooking: 22 },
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
    if (isCaper) economy.recordHeist();
    else economy.recordJob();
    const xpEntries = Object.entries(active.xpMap ?? {});
    for (const [skillId, amount] of xpEntries) onXp?.(skillId, amount);
    const xpSummary = xpEntries.map(([s, a]) => `+${a} ${s}`).join(', ');
    audio?.play(isCaper ? 'level' : 'cash');
    onNotify?.(`Completed ${active.title}! Earned $${totalCash} (${xpSummary} XP).`, 'good');
    setActive(null);
  }

  function runRecipe(recipe, skillId) {
    if (!recipe) return { ok: false, reason: 'Unknown recipe.' };
    if (skills.level(skillId) < recipe.level) {
      onNotify?.(`Needs ${skillId} level ${recipe.level}.`, 'warn');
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
    const added = inventory.add(recipe.output, 1);
    if (!added) {
      for (const inp of recipe.inputs) inventory.add(inp.id, inp.count);
      onNotify?.('Your bag is full!', 'warn');
      return { ok: false, reason: 'Bag is full' };
    }
    onXp?.(skillId, recipe.xp);
    audio?.play('success');
    const outName = ITEMS[recipe.output]?.name ?? recipe.name;
    onNotify?.(`${skillId === 'cooking' ? 'Cooked' : 'Crafted'} ${outName}! (+${recipe.xp} ${skillId} XP)`, 'good');
    return { ok: true };
  }

  const cook = (id) => runRecipe(COOK_RECIPES.find((r) => r.id === id), 'cooking');
  const craft = (id) => runRecipe(CRAFT_RECIPES.find((r) => r.id === id), 'crafting');

  function trainFitness() {
    if (activityCooldown > 0) return;
    activityCooldown = 2.0;
    onXp?.('fitness', 32);
    boostTimer = Math.max(boostTimer, 20);
    player.setSpeedScale(1.25);
    audio?.play('success');
    onNotify?.('Solid workout! +32 Fitness XP & sprint boost active.', 'good');
  }

  function practiceHack() {
    if (activityCooldown > 0) return;
    activityCooldown = 2.2;
    onXp?.('hacking', 36);
    if (police.state.stars > 0 && skills.level('hacking') >= 2) {
      police.clearHeat('hacked');
      audio?.play('level');
      onNotify?.('Spoofed Metro Patrol cameras! Heat cleared & +36 Hacking XP.', 'good');
      return;
    }
    economy.addCash(22);
    audio?.play('cash');
    onNotify?.('Patched a city data bounty: +$22 & +36 Hacking XP.', 'good');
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
      const xp = item.fitnessXp ?? 18;
      onXp?.('fitness', xp);
      boostTimer = Math.max(boostTimer, 25);
      player.setSpeedScale(1.28);
      audio?.play('success');
      onNotify?.(`Enjoyed ${item.name}! +${xp} Fitness XP & speed boost.`, 'good');
      return true;
    }
    onNotify?.(`${item.name} is used in recipes or sold at the Mart.`, 'info');
    return false;
  }

  function update(dt, playerPos, isDriving) {
    if (activityCooldown > 0) activityCooldown = Math.max(0, activityCooldown - dt);
    if (boostTimer > 0) {
      boostTimer = Math.max(0, boostTimer - dt);
      if (boostTimer === 0) player.setSpeedScale(1);
    }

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
          completeJob(crowd * 12);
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
        group.position.set(active.target.x, 0, active.target.z);
        audio?.play('success');
        onNotify?.(`Parcel picked up! Deliver to ${active.dropoffLabel}.`, 'good');
        onJobChange?.(active);
      } else if (active.stage === 'dropoff' && dist < arriveRadius) {
        completeJob(active.timer > active.maxTimer * 0.4 ? 20 : 0);
      }
    } else if (active.kind === 'odd' && dist < arriveRadius) {
      completeJob();
    } else if (active.kind === 'taxi') {
      if (active.stage === 'pickup' && dist < arriveRadius) {
        if (!isDriving) {
          onNotify?.('Hop in a car to pick up your taxi rider!', 'warn');
          return;
        }
        active.stage = 'dropoff';
        active.target = { ...active.dropoff };
        active.hint = `Drop off rider at ${active.dropoffLabel}`;
        group.position.set(active.target.x, 0, active.target.z);
        audio?.play('success');
        onNotify?.(`Rider aboard! Drive to ${active.dropoffLabel}.`, 'good');
        onJobChange?.(active);
      } else if (active.stage === 'dropoff' && dist < arriveRadius) {
        completeJob(active.timer > 25 ? 25 : 0);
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
      if (active.stage === 'infiltrate' && dist < arriveRadius) {
        active.stage = 'escape';
        active.target = { ...active.escape };
        active.hint = `Package secured! Deliver to ${active.escapeLabel}.`;
        group.position.set(active.target.x, 0, active.target.z);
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
    startDelivery,
    startTaxi,
    startOddJob,
    startVending,
    startCaper,
    cancelJob,
    cook,
    craft,
    trainFitness,
    practiceHack,
    useItem,
    update,
  };
}
