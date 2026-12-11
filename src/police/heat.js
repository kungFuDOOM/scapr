// Pure Wanted / Heat state machine (zero DOM or Three.js dependencies, unit-tested).

export const MAX_STARS = 3;
export const COOLDOWN_BY_STAR = [0, 10, 14, 18];
export const BUST_TIME = 2.6;
export const FINE_BY_STAR = [0, 60, 120, 200];

export function createHeatState() {
  return {
    stars: 0,
    evadeTimer: 0,
    evadeDuration: 0,
    seen: false,
    bustProgress: 0,
    lastOffense: '',
  };
}

export function addHeat(state, delta = 1, reason = '') {
  const next = Math.min(MAX_STARS, Math.max(0, state.stars + delta));
  const raised = next > state.stars;
  state.stars = next;
  if (next > 0) {
    state.evadeDuration = COOLDOWN_BY_STAR[next];
    state.evadeTimer = state.evadeDuration;
    state.seen = true;
    state.bustProgress = 0;
    if (reason) state.lastOffense = reason;
  }
  return raised;
}

export function clearHeat(state) {
  state.stars = 0;
  state.evadeTimer = 0;
  state.evadeDuration = 0;
  state.seen = false;
  state.bustProgress = 0;
  state.lastOffense = '';
}

export function stepHeat(state, dt, { policeSeeing, cornered }) {
  if (state.stars <= 0) return null;
  const step = Math.min(0.1, Math.max(0, dt));
  state.seen = Boolean(policeSeeing);

  if (cornered) {
    state.bustProgress = Math.min(1, state.bustProgress + step / BUST_TIME);
    state.evadeTimer = state.evadeDuration;
    if (state.bustProgress >= 1) return 'busted';
    return null;
  }

  state.bustProgress = Math.max(0, state.bustProgress - step * 1.4);

  if (policeSeeing) {
    state.evadeTimer = state.evadeDuration;
    return null;
  }

  state.evadeTimer = Math.max(0, state.evadeTimer - step);
  if (state.evadeTimer <= 0) {
    clearHeat(state);
    return 'evaded';
  }
  return null;
}

export function fineForStars(stars) {
  return FINE_BY_STAR[Math.max(0, Math.min(MAX_STARS, Math.floor(stars)))] ?? 0;
}
