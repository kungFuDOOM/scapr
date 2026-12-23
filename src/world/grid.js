// Walkability grid + A* pathfinding. Pure logic, no rendering.
import { WORLD } from './districts.js';

// 1 world unit per tile. The world is not centred on the origin: cell (0, 0) is WORLD's corner.
export const SIZE_X = WORLD.x1 - WORLD.x0;
export const SIZE_Z = WORLD.z1 - WORLD.z0;
export const HALF_X = SIZE_X / 2;
export const HALF_Z = SIZE_Z / 2;
const CELLS = SIZE_X * SIZE_Z;

const AGENT_RADIUS = 0.28;
const SMOOTH_WINDOW = 36; // how many waypoints ahead string-pulling looks
const STEPS = [
  [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
  [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2],
];

export const toCell = (x, z) => ({
  i: Math.min(SIZE_X - 1, Math.max(0, Math.floor(x - WORLD.x0))),
  j: Math.min(SIZE_Z - 1, Math.max(0, Math.floor(z - WORLD.z0))),
});
export const cellCenter = (i, j) => ({ x: WORLD.x0 + i + 0.5, z: WORLD.z0 + j + 0.5 });

function octile(ai, aj, bi, bj) {
  const dx = Math.abs(ai - bi);
  const dz = Math.abs(aj - bj);
  return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
}

export function createGrid() {
  const blocked = new Uint8Array(CELLS);
  const inside = (i, j) => i >= 0 && j >= 0 && i < SIZE_X && j < SIZE_Z;
  const walkable = (i, j) => inside(i, j) && !blocked[j * SIZE_X + i];
  const walkableAt = (x, z) => walkable(Math.floor(x - WORLD.x0), Math.floor(z - WORLD.z0));

  const soft = new Uint8Array(CELLS); // walkable, but worth going around

  function mark(layer, test) {
    for (let j = 0; j < SIZE_Z; j++) {
      for (let i = 0; i < SIZE_X; i++) {
        if (test(WORLD.x0 + i + 0.5, WORLD.z0 + j + 0.5)) layer[j * SIZE_X + i] = 1;
      }
    }
  }

  /** Block every tile whose centre satisfies the predicate. */
  const blockWhere = (test) => mark(blocked, test);
  /** Block the single tile holding (x, z). */
  function blockTile(x, z) {
    const c = toCell(x, z);
    blocked[c.j * SIZE_X + c.i] = 1;
  }
  /** Block every tile whose centre lies inside the rectangle. */
  const blockRect = (x0, z0, x1, z1) => blockWhere((x, z) => x > x0 && x < x1 && z > z0 && z < z1);
  /** Make paths prefer to avoid these tiles. */
  const penalizeWhere = (test) => mark(soft, test);
  const softAt = (x, z) => {
    const c = toCell(x, z);
    return soft[c.j * SIZE_X + c.i] === 1;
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
      for (let m = Math.min(points.length - 1, k + SMOOTH_WINDOW); m > k; m--) {
        if (lineClear(anchor, points[m])) { far = m; break; }
      }
      anchor = points[far];
      out.push(anchor);
      k = far + 1;
    }
    return out;
  }

  // Search scratch space, reused between searches. `seen` and `closed` hold the
  // number of the search that last touched a tile.
  const g = new Float32Array(CELLS);
  const parent = new Int32Array(CELLS);
  const seen = new Uint32Array(CELLS);
  const closed = new Uint32Array(CELLS);
  const heapK = []; // binary min-heap of tiles, ordered by estimated cost
  const heapF = [];
  let run = 0;

  function push(k, f) {
    let n = heapK.length;
    while (n > 0) {
      const up = (n - 1) >> 1;
      if (heapF[up] <= f) break;
      heapK[n] = heapK[up];
      heapF[n] = heapF[up];
      n = up;
    }
    heapK[n] = k;
    heapF[n] = f;
  }

  function pop() {
    const top = heapK[0];
    const k = heapK.pop();
    const f = heapF.pop();
    const size = heapK.length;
    if (!size) return top;
    let n = 0;
    for (;;) {
      let down = n * 2 + 1;
      if (down >= size) break;
      if (down + 1 < size && heapF[down + 1] < heapF[down]) down++;
      if (heapF[down] >= f) break;
      heapK[n] = heapK[down];
      heapF[n] = heapF[down];
      n = down;
    }
    heapK[n] = k;
    heapF[n] = f;
    return top;
  }

  /**
   * A* from `from` toward `target` (world coords).
   * `isGoal(i, j)` defines arrival; if no goal is reachable, the path leads to
   * the reachable tile closest to the target and `reached` is false.
   */
  function search(from, target, isGoal, exactEnd) {
    const s = toCell(from.x, from.z);
    const t = toCell(target.x, target.z);
    const startK = s.j * SIZE_X + s.i;
    const h = (i, j) => Math.max(0, octile(i, j, t.i, t.j) - Math.SQRT2);
    const distTo = (i, j) => Math.hypot(WORLD.x0 + i + 0.5 - target.x, WORLD.z0 + j + 0.5 - target.z);

    run++;
    heapK.length = heapF.length = 0;
    g[startK] = 0;
    parent[startK] = -1;
    seen[startK] = run;
    push(startK, h(s.i, s.j));
    let best = startK;
    let bestDist = distTo(s.i, s.j);
    let found = -1;

    while (heapK.length) {
      const k = pop();
      if (closed[k] === run) continue;
      closed[k] = run;
      const i = k % SIZE_X;
      const j = (k / SIZE_X) | 0;
      if (isGoal(i, j)) { found = k; break; }
      const d = distTo(i, j);
      if (d < bestDist) { bestDist = d; best = k; }

      for (const [di, dj, cost] of STEPS) {
        const ni = i + di;
        const nj = j + dj;
        if (!walkable(ni, nj)) continue;
        if (di && dj && (!walkable(i + di, j) || !walkable(i, j + dj))) continue; // no corner cutting
        const nk = nj * SIZE_X + ni;
        const ng = g[k] + cost + (soft[nk] ? 4 : 0);
        if (seen[nk] !== run || ng < g[nk]) {
          seen[nk] = run;
          g[nk] = ng;
          parent[nk] = k;
          push(nk, ng + h(ni, nj));
        }
      }
    }

    const end = found >= 0 ? found : best;
    const points = [];
    for (let k = end; k !== -1 && k !== startK; k = parent[k]) {
      points.push(cellCenter(k % SIZE_X, (k / SIZE_X) | 0));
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

  /** (x, z) itself if walkable, otherwise the centre of the closest free tile. */
  function nearestWalkable(x, z) {
    if (x > WORLD.x0 && x < WORLD.x1 && z > WORLD.z0 && z < WORLD.z1 && walkableAt(x, z)) return { x, z };
    let best = null;
    let bestDist = Infinity;
    for (let j = 0; j < SIZE_Z; j++) {
      for (let i = 0; i < SIZE_X; i++) {
        if (blocked[j * SIZE_X + i]) continue;
        const c = cellCenter(i, j);
        const d = (c.x - x) ** 2 + (c.z - z) ** 2;
        if (d < bestDist) { bestDist = d; best = c; }
      }
    }
    return best;
  }

  return {
    walkable, walkableAt, lineClear, nearestWalkable, blockWhere, blockTile, blockRect, penalizeWhere, findPath, findPathAdjacent,
  };
}
