// Depletion and respawn. Trees and rocks come back where they stood; a fishing
// spot comes back somewhere else along the water.
const FAST = 1.5; // seconds, when `fast` is on (for tests)

export function createLifecycle(spots) {
  const waiting = []; // depleted nodes
  let fast = false;

  function deplete(node) {
    if (node.depleted) return false;
    const [lo, hi] = node.def.respawn;
    node.timer = fast ? FAST : lo + Math.random() * (hi - lo);
    node.setDepleted(true);
    waiting.push(node);
    return true;
  }

  function respawn(node) {
    const k = waiting.indexOf(node);
    if (k < 0) return false;
    waiting.splice(k, 1);
    node.timer = 0;
    if (node.def.group === 'fishing') spots.relocate(node);
    node.setDepleted(false);
    return true;
  }

  function update(dt) {
    for (let k = waiting.length - 1; k >= 0; k--) {
      const node = waiting[k];
      node.timer -= dt;
      if (node.timer <= 0) respawn(node);
    }
  }

  return {
    deplete,
    respawn,
    update,
    get fast() { return fast; },
    set fast(value) {
      fast = Boolean(value);
      if (fast) for (const node of waiting) node.timer = Math.min(node.timer, FAST);
    },
  };
}
