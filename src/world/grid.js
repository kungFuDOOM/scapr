// Walkability grid + A* pathfinding. Pure logic, no rendering.
export const SIZE = 40; // tiles per side, 1 world unit each
export const HALF = SIZE / 2;

const AGENT_RADIUS = 0.28;
const STEPS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

export const toCell = (x, z) => ({
  i: Math.min(SIZE - 1, Math.max(0, Math.floor(x + HALF))),
  j: Math.min(SIZE - 1, Math.max(0, Math.floor(z + HALF))),
});
export const cellCenter = (i, j) => ({ x: i - HALF + 0.5, z: j - HALF + 0.5 });

function octile(ai, aj, bi, bj) {
  const dx = Math.abs(ai - bi);
  const dz = Math.abs(aj - bj);
  return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
}

export function createGrid() {
  const blocked = new Uint8Array(SIZE * SIZE);
  const inside = (i, j) => i >= 0 && j >= 0 && i < SIZE && j < SIZE;
  const walkable = (i, j) => inside(i, j) && !blocked[j * SIZE + i];
  const walkableAt = (x, z) => walkable(Math.floor(x + HALF), Math.floor(z + HALF));

  const soft = new Uint8Array(SIZE * SIZE); // walkable, but worth going around

  function mark(layer, test) {
    for (let j = 0; j < SIZE; j++) {
      for (let i = 0; i < SIZE; i++) {
        const c = cellCenter(i, j);
        if (test(c.x, c.z)) layer[j * SIZE + i] = 1;
      }
    }
  }

  /** Block every tile whose centre satisfies the predicate. */
  const blockWhere = (test) => mark(blocked, test);
  /** Make paths prefer to avoid these tiles. */
  const penalizeWhere = (test) => mark(soft, test);
  const softAt = (x, z) => {
    const c = toCell(x, z);
    return soft[c.j * SIZE + c.i] === 1;
  };

  /** Can a body of AGENT_RADIUS walk straight from a to b? */
  function lineClear(a, b) {
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len === 0) return true;
    const px = (-dz / len) * AGENT_RADIUS;
    const pz = (dx / len) * AGENT_RADIUS;
    const n = Math.ceil(len / 0.15);
    const avoidSoft = !softAt(a.x, a.z) && !softAt(b.x, b.z);
    for (let s = 0; s <= n; s++) {
      const x = a.x + (dx * s) / n;
      const z = a.z + (dz * s) / n;
      if (avoidSoft && softAt(x, z)) return false;
      if (!walkableAt(x, z) || !walkableAt(x + px, z + pz) || !walkableAt(x - px, z - pz)) return false;
    }
    return true;
  }

  // String-pulling: skip waypoints that can be reached in a straight line.
  function smooth(start, points) {
    const out = [];
    let anchor = start;
    for (let k = 0; k < points.length; ) {
      let far = k;
      for (let m = points.length - 1; m > k; m--) {
        if (lineClear(anchor, points[m])) { far = m; break; }
      }
      anchor = points[far];
      out.push(anchor);
      k = far + 1;
    }
    return out;
  }

  /**
   * A* from `from` toward `target` (world coords).
   * `isGoal(i, j)` defines arrival; if no goal is reachable, the path leads to
   * the reachable tile closest to the target and `reached` is false.
   */
  function search(from, target, isGoal, exactEnd) {
    const s = toCell(from.x, from.z);
    const t = toCell(target.x, target.z);
    const startK = s.j * SIZE + s.i;
    const g = new Float32Array(SIZE * SIZE).fill(Infinity);
    const parent = new Int32Array(SIZE * SIZE).fill(-1);
    const closed = new Uint8Array(SIZE * SIZE);
    const h = (i, j) => Math.max(0, octile(i, j, t.i, t.j) - Math.SQRT2);
    const distTo = (i, j) => {
      const c = cellCenter(i, j);
      return Math.hypot(c.x - target.x, c.z - target.z);
    };

    g[startK] = 0;
    // The grid is tiny, so a linear scan over the open list is fast enough.
    const open = [{ k: startK, f: h(s.i, s.j) }];
    let best = startK;
    let bestDist = distTo(s.i, s.j);
    let found = -1;

    while (open.length) {
      let m = 0;
      for (let n = 1; n < open.length; n++) if (open[n].f < open[m].f) m = n;
      const { k } = open[m];
      open[m] = open[open.length - 1];
      open.pop();
      if (closed[k]) continue;
      closed[k] = 1;
      const i = k % SIZE;
      const j = (k / SIZE) | 0;
      if (isGoal(i, j)) { found = k; break; }
      const d = distTo(i, j);
      if (d < bestDist) { bestDist = d; best = k; }

      for (const [di, dj, cost] of STEPS) {
        const ni = i + di;
        const nj = j + dj;
        if (!walkable(ni, nj)) continue;
        if (di && dj && (!walkable(i + di, j) || !walkable(i, j + dj))) continue; // no corner cutting
        const nk = nj * SIZE + ni;
        const ng = g[k] + cost + (soft[nk] ? 4 : 0);
        if (ng < g[nk]) {
          g[nk] = ng;
          parent[nk] = k;
          open.push({ k: nk, f: ng + h(ni, nj) });
        }
      }
    }

    const end = found >= 0 ? found : best;
    const points = [];
    for (let k = end; k !== -1 && k !== startK; k = parent[k]) {
      points.push(cellCenter(k % SIZE, (k / SIZE) | 0));
    }
    points.reverse();
    if (found >= 0 && exactEnd) {
      if (points.length) points[points.length - 1] = exactEnd;
      else points.push(exactEnd);
    }
    return { path: smooth(from, points), reached: found >= 0 };
  }

  /** Walk to a point on the ground (or as close as possible). */
  function findPath(from, to) {
    const t = toCell(to.x, to.z);
    const exact = walkable(t.i, t.j) ? { x: to.x, z: to.z } : null;
    return search(from, to, (i, j) => i === t.i && j === t.j, exact);
  }

  /** Walk to any tile touching the tile that holds `obj`. */
  function findPathAdjacent(from, obj) {
    const t = toCell(obj.x, obj.z);
    return search(from, obj, (i, j) => Math.max(Math.abs(i - t.i), Math.abs(j - t.j)) === 1);
  }

  return { walkable, walkableAt, blockWhere, penalizeWhere, findPath, findPathAdjacent };
}
