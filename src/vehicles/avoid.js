// Keep city traffic and patrol cruisers from driving through the player's car
// or each other. Rail cars brake and give way; a light shove clears any overlap.
// No rendering imports, so the rules stay unit-testable.

const BODY = {
  hatch: [1.05, 0.62],
  sedan: [1.3, 0.64],
  taxi: [1.3, 0.64],
  suv: [1.28, 0.7],
  coupe: [1.32, 0.64],
  roadster: [1.27, 0.64],
  pickup: [1.45, 0.68],
  van: [1.32, 0.68],
  police: [1.32, 0.66],
  truck: [1.9, 0.74],
  bus: [2.4, 0.74],
};

const GAP = 0.22;
const FOLLOW = 1.45;

export function actorBody(actor) {
  if (!actor) return BODY.sedan;
  if (Number.isFinite(actor.half)) return [actor.half, actor.hw || 0.7];
  const kind = actor.kind || actor.spec?.kind || 'sedan';
  return BODY[kind] || BODY.sedan;
}

function basis(heading = 0) {
  const fx = Math.sin(heading);
  const fz = Math.cos(heading);
  return { fx, fz, rx: -fz, rz: fx };
}

function relative(from, to) {
  const b = basis(from.heading || 0);
  const dx = to.x - from.x;
  const dz = to.z - from.z;
  return {
    ...b,
    ahead: dx * b.fx + dz * b.fz,
    side: dx * b.rx + dz * b.rz,
  };
}

function commit(actor) {
  if (actor.axis === 'x') {
    actor.pos = actor.x;
    actor.lane = actor.z;
  } else if (actor.axis === 'z') {
    actor.pos = actor.z;
    actor.lane = actor.x;
  }
  const mesh = actor.model || actor.mesh;
  if (mesh?.position) {
    mesh.position.x = actor.x;
    mesh.position.z = actor.z;
  }
  if (mesh?.rotation && Number.isFinite(actor.heading)) mesh.rotation.y = actor.heading;
}

/**
 * Slow `mover` when `blocker` is ahead in its lane, and shove `mover` out if
 * the two bodies overlap. Rail cars stay on their axis unless the hit is beside them.
 */
export function avoidAgainst(mover, blocker, { share = 1 } = {}) {
  if (!mover || !blocker || mover === blocker) return false;
  const [mhl, mhw] = actorBody(mover);
  const [bhl, bhw] = actorBody(blocker);
  const rel = relative(mover, blocker);
  const reachL = mhl + bhl + GAP;
  const reachW = mhw + bhw + GAP;
  const follow = reachL + FOLLOW;
  const inLane = Math.abs(rel.side) < reachW;

  if (inLane && rel.ahead > -mhl * 0.35 && rel.ahead < follow) {
    const gap = rel.ahead - reachL;
    const scale = gap <= 0 ? 0 : Math.min(1, gap / FOLLOW);
    const cruise = mover.cruise ?? mover.speed ?? 0;
    mover.speed = Math.min(mover.speed ?? 0, Math.max(0, cruise * scale));
  }

  const overlapL = reachL - Math.abs(rel.ahead);
  const overlapW = reachW - Math.abs(rel.side);
  if (overlapL <= 0 || overlapW <= 0) return inLane && rel.ahead > 0 && rel.ahead < follow;

  const push = share;
  if (Math.abs(rel.ahead) >= Math.abs(rel.side)) {
    const sign = rel.ahead >= 0 ? -1 : 1;
    mover.x += rel.fx * sign * overlapL * push;
    mover.z += rel.fz * sign * overlapL * push;
    mover.speed = 0;
  } else {
    const sign = rel.side >= 0 ? -1 : 1;
    mover.x += rel.rx * sign * overlapW * push;
    mover.z += rel.rz * sign * overlapW * push;
    mover.speed = Math.min(mover.speed ?? 0, (mover.cruise ?? 2) * 0.3);
  }
  commit(mover);
  return true;
}

function sameStream(a, b) {
  if (!a?.axis || a.axis !== b.axis || a.dir !== b.dir) return false;
  return Math.abs((a.lane ?? 0) - (b.lane ?? 0)) < 1.5;
}

function isBehind(rear, front) {
  if (rear.axis === 'x') return (front.pos - rear.pos) * rear.dir > 0;
  if (rear.axis === 'z') return (front.pos - rear.pos) * rear.dir > 0;
  const rel = relative(rear, front);
  return rel.ahead > 0;
}

/**
 * @param blockers cars the AI must not enter (the driven car, a coasting car)
 * @param traffic rail traffic objects (skipped when hijacked)
 * @param police free-roaming cruisers (skipped when inactive or hijacked)
 */
export function resolveCityTraffic({ blockers = [], traffic = [], police = [] } = {}) {
  const cars = [];
  for (let i = 0; i < traffic.length; i++) {
    const car = traffic[i];
    if (car && !car.hijacked && car.turn == null) cars.push(car);
  }
  const cops = [];
  for (let i = 0; i < police.length; i++) {
    const cop = police[i];
    if (cop && cop.active && !cop.hijacked) cops.push(cop);
  }

  for (let b = 0; b < blockers.length; b++) {
    const block = blockers[b];
    if (!block) continue;
    for (let i = 0; i < cars.length; i++) {
      if (cars[i] === block.trafficRef) continue;
      avoidAgainst(cars[i], block);
      commit(cars[i]);
    }
    for (let i = 0; i < cops.length; i++) {
      if (cops[i] === block.policeRef) continue;
      avoidAgainst(cops[i], block);
      commit(cops[i]);
    }
  }

  for (let i = 0; i < cars.length; i++) {
    for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i];
      const b = cars[j];
      if (sameStream(a, b)) {
        const rear = isBehind(a, b) ? a : b;
        const front = rear === a ? b : a;
        avoidAgainst(rear, front);
        commit(rear);
      } else {
        avoidAgainst(a, b, { share: 0.5 });
        avoidAgainst(b, a, { share: 0.5 });
        commit(a);
        commit(b);
      }
    }
  }

  for (let i = 0; i < cops.length; i++) {
    for (let k = 0; k < cars.length; k++) {
      avoidAgainst(cops[i], cars[k]);
      commit(cops[i]);
    }
    for (let j = i + 1; j < cops.length; j++) {
      avoidAgainst(cops[i], cops[j], { share: 0.5 });
      avoidAgainst(cops[j], cops[i], { share: 0.5 });
      commit(cops[i]);
      commit(cops[j]);
    }
  }
}
