// Arcade vehicle step. Fixed substeps, so a long frame matches several short ones.
// Grip pulls velocity toward the nose; the handbrake loosens that pull into a slide.

const SUBSTEP = 1 / 60;
const MAX_FRAME = 0.1;
const SLICE = 0.22;

export function drivingMultiplier(drivingLevel = 1) {
  const lv = Math.max(1, Math.min(99, Math.floor(drivingLevel)));
  return 1 + Math.min(0.28, (lv - 1) * 0.008);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function killInto(state, sx, sz) {
  if (Math.abs(sx) > 1e-5) state.vx = 0;
  if (Math.abs(sz) > 1e-5) state.vz = 0;
}

function syncSpeed(state) {
  const along = state.vx * Math.sin(state.heading) + state.vz * Math.cos(state.heading);
  state.speed = Math.abs(along) < 1e-3 ? 0 : along;
}

/**
 * Move `state` by its velocity. Slide along a blocked axis instead of bouncing,
 * and sample the segment so a fast car cannot skip a thin wall.
 * `canOccupy(x, z, heading)` may ignore arguments.
 */
function collide(state, h, canOccupy) {
  const dx = state.vx * h;
  const dz = state.vz * h;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-5) return false;
  const slices = Math.min(5, Math.max(1, Math.ceil(dist / SLICE)));
  let hard = false;
  for (let i = 0; i < slices; i++) {
    const sx = dx / slices;
    const sz = dz / slices;
    const nx = state.x + sx;
    const nz = state.z + sz;
    if (canOccupy(nx, nz, state.heading)) {
      state.x = nx;
      state.z = nz;
      continue;
    }
    const prev = Math.hypot(state.vx, state.vz);
    const xOk = Math.abs(sx) > 1e-5 && canOccupy(state.x + sx, state.z, state.heading);
    const zOk = Math.abs(sz) > 1e-5 && canOccupy(state.x, state.z + sz, state.heading);
    if (xOk && !zOk) {
      state.x += sx;
      state.vz = 0;
    } else if (zOk && !xOk) {
      state.z += sz;
      state.vx = 0;
    } else if (xOk && zOk) {
      if (Math.abs(state.vx) >= Math.abs(state.vz)) {
        state.x += sx;
        state.vz = 0;
      } else {
        state.z += sz;
        state.vx = 0;
      }
    } else {
      killInto(state, sx, sz);
      if (!canOccupy(state.x, state.z, state.heading)) {
        const len = Math.hypot(sx, sz) || 1;
        const bx = state.x - (sx / len) * 0.16;
        const bz = state.z - (sz / len) * 0.16;
        if (canOccupy(bx, bz, state.heading)) {
          state.x = bx;
          state.z = bz;
        }
      }
    }
    syncSpeed(state);
    if (prev - Math.hypot(state.vx, state.vz) > 2.2) hard = true;
    break;
  }
  return hard;
}

function integrate(state, input, spec, h, canOccupy, boost) {
  if (!Number.isFinite(state.heading)) state.heading = 0;
  if (!Number.isFinite(state.speed)) state.speed = 0;
  if (!Number.isFinite(state.vx)) state.vx = 0;
  if (!Number.isFinite(state.vz)) state.vz = 0;
  if (!Number.isFinite(state.steer)) state.steer = 0;

  const maxFwd = spec.maxSpeed * boost;
  const maxRev = -spec.maxSpeed * 0.42;
  const throttle = clamp(input.throttle || 0, -1, 1);
  const handbrake = Boolean(input.handbrake);
  const absSpeed = Math.abs(state.speed);

  if (handbrake) {
    const drag = (spec.brake * 0.85 + absSpeed * 0.35) * h;
    state.speed = absSpeed <= drag ? 0 : state.speed - Math.sign(state.speed) * drag;
  } else if (throttle > 0) {
    const braking = state.speed < -0.15;
    const curve = braking ? 1 : Math.max(0.28, 1 - (clamp(state.speed / maxFwd, 0, 1) ** 2) * 0.72);
    const rate = braking ? spec.brake : spec.accel * boost * curve;
    state.speed = Math.min(maxFwd, state.speed + throttle * rate * h);
  } else if (throttle < 0) {
    const braking = state.speed > 0.15;
    const curve = braking ? 1 : Math.max(0.4, 1 - (clamp(absSpeed / (maxFwd * 0.42), 0, 1) ** 2) * 0.45);
    const rate = braking ? spec.brake * (0.9 + 0.2 * clamp(state.speed / maxFwd, 0, 1)) : spec.accel * 0.62 * curve;
    state.speed = Math.max(maxRev, state.speed + throttle * rate * h);
  } else {
    const drag = (1.8 + absSpeed * 0.42) * h;
    state.speed = absSpeed <= drag ? 0 : state.speed - Math.sign(state.speed) * drag;
  }

  const targetSteer = clamp(input.steer || 0, -1, 1);
  state.steer += (targetSteer - state.steer) * (1 - Math.exp(-h * (handbrake ? 8 : 12)));

  const rate = smoothstep(0.25, 2.6, absSpeed);
  const topDamp = 1 - 0.42 * smoothstep(0.5, 1, absSpeed / Math.max(1, maxFwd));
  const reverse = state.speed < -0.2 ? -1 : 1;
  const yawCap = (handbrake ? 2.05 : 1.62) * h;
  const yaw = state.steer * spec.turnRate * rate * topDamp * (handbrake ? 1.12 : 1) * reverse * h;
  // Positive steer is the driver's left: heading grows toward +x when facing +z.
  state.heading += clamp(yaw, -yawCap, yawCap);

  const fx = Math.sin(state.heading);
  const fz = Math.cos(state.heading);
  const forward = state.vx * fx + state.vz * fz;
  const lateral = state.vx * fz - state.vz * fx;
  const slip = clamp(Math.abs(lateral) / 5.5, 0, 1);
  const grip = spec.grip * (handbrake ? 0.3 : 1 - slip * 0.4);
  const latKeep = Math.exp(-grip * h);
  const fwdBlend = 1 - Math.exp(-16 * h);
  const newFwd = forward + (state.speed - forward) * fwdBlend;
  const newLat = lateral * latKeep;
  state.vx = newFwd * fx + newLat * fz;
  state.vz = newFwd * fz - newLat * fx;

  if (!handbrake && absSpeed > 1.4 && Math.abs(newLat) < 3.2) {
    const velHeading = Math.atan2(state.vx, state.vz);
    const diff = Math.atan2(Math.sin(velHeading - state.heading), Math.cos(velHeading - state.heading));
    state.heading += diff * (1 - Math.exp(-spec.grip * 0.12 * h)) * 0.28;
  }

  state.drifting = absSpeed > 4.2 && Math.abs(newLat) > 1.7;
  const driftScore = state.drifting ? Math.abs(newLat) * h : 0;
  const bumped = collide(state, h, canOccupy);

  if (Math.abs(state.speed) < 0.05 && Math.abs(throttle) < 0.01) {
    state.speed = 0;
    if (Math.hypot(state.vx, state.vz) < 0.08) {
      state.vx = 0;
      state.vz = 0;
    }
  }
  return { bumped, driftScore };
}

export function stepVehicle(state, input, spec, dt, canOccupy, drivingLevel = 1) {
  let time = Math.min(MAX_FRAME, Math.max(0, dt));
  if (time === 0) return { bumped: false, distance: 0, driftScore: 0 };

  const boost = drivingMultiplier(drivingLevel);
  const originX = state.x;
  const originZ = state.z;
  let bumped = false;
  let driftScore = 0;
  while (time > 1e-6) {
    const h = Math.min(SUBSTEP, time);
    const step = integrate(state, input, spec, h, canOccupy, boost);
    bumped = bumped || step.bumped;
    driftScore += step.driftScore;
    time -= h;
  }
  return {
    bumped,
    distance: Math.hypot(state.x - originX, state.z - originZ),
    driftScore,
  };
}

const BODY = {
  hatch: [0.78, 0.4],
  sedan: [0.95, 0.42],
  taxi: [0.95, 0.42],
  suv: [0.95, 0.48],
  pickup: [1.05, 0.46],
  van: [0.95, 0.46],
  truck: [1.35, 0.5],
  bus: [1.6, 0.5],
  coupe: [0.95, 0.42],
  roadster: [0.9, 0.42],
  police: [0.95, 0.42],
};

/** Half-length and half-width of the driveable body, in world units. */
export function collisionHalfExtents(kind) {
  return BODY[kind] ?? BODY.sedan;
}
