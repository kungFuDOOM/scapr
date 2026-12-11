// Pure arcade vehicle physics and collision helper (zero Three.js dependency, unit-tested).

export function drivingMultiplier(drivingLevel = 1) {
  const lv = Math.max(1, Math.min(99, Math.floor(drivingLevel)));
  return 1 + Math.min(0.28, (lv - 1) * 0.008);
}

export function stepVehicle(state, input, spec, dt, canOccupy, drivingLevel = 1) {
  const clampedDt = Math.min(0.05, Math.max(0, dt));
  if (clampedDt === 0) return { bumped: false, distance: 0, driftScore: 0 };

  const boost = drivingMultiplier(drivingLevel);
  const maxFwd = spec.maxSpeed * boost;
  const maxRev = -spec.maxSpeed * 0.42;

  const throttle = Math.max(-1, Math.min(1, input.throttle || 0));
  const handbrake = Boolean(input.handbrake);

  if (handbrake) {
    const drag = spec.brake * 1.1 * clampedDt;
    if (Math.abs(state.speed) <= drag) state.speed = 0;
    else state.speed -= Math.sign(state.speed) * drag;
  } else if (throttle > 0) {
    const rate = state.speed < 0 ? spec.brake : spec.accel * boost;
    state.speed = Math.min(maxFwd, state.speed + throttle * rate * clampedDt);
  } else if (throttle < 0) {
    const rate = state.speed > 0 ? spec.brake : spec.accel * 0.7;
    state.speed = Math.max(maxRev, state.speed + throttle * rate * clampedDt);
  } else {
    const coast = 5.5 * clampedDt;
    if (Math.abs(state.speed) <= coast) state.speed = 0;
    else state.speed -= Math.sign(state.speed) * coast;
  }

  const targetSteer = Math.max(-1, Math.min(1, input.steer || 0));
  state.steer += (targetSteer - state.steer) * Math.min(1, clampedDt * 12);

  const speedRatio = Math.min(1, Math.abs(state.speed) / 3.2);
  const reverseSign = state.speed >= -0.05 ? 1 : -1;
  const driftTurn = handbrake ? 1.35 : 1.0;
  const highSpeedDamp = 1 - Math.min(0.32, (Math.abs(state.speed) / maxFwd) * 0.32);
  state.heading -= state.steer * spec.turnRate * driftTurn * highSpeedDamp * speedRatio * reverseSign * clampedDt;

  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  const targetVx = fx * state.speed;
  const targetVz = fz * state.speed;

  const grip = handbrake ? spec.grip * 0.28 : spec.grip;
  const blend = 1 - Math.exp(-grip * clampedDt);
  if (!Number.isFinite(state.vx)) state.vx = 0;
  if (!Number.isFinite(state.vz)) state.vz = 0;
  state.vx += (targetVx - state.vx) * blend;
  state.vz += (targetVz - state.vz) * blend;

  const lateralSpeed = Math.abs(state.vx * fz - state.vz * fx);
  state.drifting = Math.abs(state.speed) > 5.5 && lateralSpeed > 1.6;
  const driftScore = state.drifting ? lateralSpeed * clampedDt : 0;

  const prevX = state.x;
  const prevZ = state.z;
  const nextX = state.x + state.vx * clampedDt;
  const nextZ = state.z + state.vz * clampedDt;
  let bumped = false;

  if (canOccupy(nextX, nextZ)) {
    state.x = nextX;
    state.z = nextZ;
  } else if (canOccupy(nextX, state.z)) {
    state.x = nextX;
    state.vz *= -0.2;
    state.speed *= 0.65;
    bumped = true;
  } else if (canOccupy(state.x, nextZ)) {
    state.z = nextZ;
    state.vx *= -0.2;
    state.speed *= 0.65;
    bumped = true;
  } else {
    state.vx *= -0.25;
    state.vz *= -0.25;
    state.speed *= -0.25;
    bumped = true;
  }

  const distance = Math.hypot(state.x - prevX, state.z - prevZ);
  return { bumped, distance, driftScore };
}
