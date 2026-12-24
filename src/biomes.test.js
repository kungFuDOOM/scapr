import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrid, toCell, cellCenter } from './world/grid.js';
import { onRoad } from './world/layout.js';
import {
  WORLD, DISTRICTS, districtAt, isWater, BRIDGES, FISHING_LOCATIONS, FISHING_SPOTS, TREE_SPOTS, ROCK_SPOTS,
  TRAILS,
} from './world/districts.js';
import { NPCS } from './npc/data.js';
import { LANDMARKS } from './world/landmarks.js';
import { LANDMARK_EXAMINE } from './examine.js';
import {
  BENT_PINES, CAIRNS, FENCES, HAZARD_KERBS, RAILS, ROLLING_STOCK, SHEDS, SIGNPOSTS, STACKS, STONES, TORS, VIEW_SPOTS,
  WILD_LANDMARKS, YARD_CONTAINERS, YARD_CRANE, blockWild, clearOfView, hiddenBy, hidesSpot, shedBounds, trailDistance,
  walkLine, wallRuns, wildFootprints, wildMasses, wildPosts,
} from './world/wildPlans.js';

const CITY = {
  downtown: { x0: -22, z0: -22, x1: 22, z1: 22 },
  harbor: { x0: -22, z0: 22, x1: 92, z1: 52 },
  park: { x0: 22, z0: -52, x1: 60, z1: 22 },
  suburbs: { x0: 60, z0: -52, x1: 92, z1: 22 },
  quarry: { x0: -60, z0: -22, x1: -22, z1: 52 },
  market: { x0: -30, z0: -52, x1: 22, z1: -22 },
  westside: { x0: -60, z0: -52, x1: -30, z1: -22 },
  industrial: { x0: -92, z0: -52, x1: -60, z1: 52 },
};

test('the city districts keep their bounds inside a larger dry world', () => {
  for (const [id, bounds] of Object.entries(CITY)) {
    const found = DISTRICTS.find((d) => d.id === id);
    assert.deepEqual(found.bounds, bounds, id);
    const mid = { x: (bounds.x0 + bounds.x1) / 2, z: (bounds.z0 + bounds.z1) / 2 };
    assert.equal(districtAt(mid.x, mid.z).id, id);
  }
  let oldDry = 0;
  for (let z = -52; z < 52; z++) {
    for (let x = -92; x < 92; x++) if (!isWater(x + 0.5, z + 0.5)) oldDry++;
  }
  let dry = 0;
  for (let z = WORLD.z0; z < WORLD.z1; z++) {
    for (let x = WORLD.x0; x < WORLD.x1; x++) if (!isWater(x + 0.5, z + 0.5)) dry++;
  }
  const ratio = dry / oldDry;
  assert.ok(ratio >= 2.2 && ratio <= 3.2, `dry land grew ${ratio.toFixed(2)}x`);
});

test('grid cells follow the world origin, including west of the old city', () => {
  const spot = { x: -160.2, z: 70.4 };
  const cell = toCell(spot.x, spot.z);
  const back = cellCenter(cell.i, cell.j);
  assert.ok(Math.abs(back.x - spot.x) < 0.5);
  assert.ok(Math.abs(back.z - spot.z) < 0.5);
  assert.equal(cellCenter(toCell(2.5, 4.5).i, toCell(2.5, 4.5).j).x, 2.5);
});

test('bridges are dry paths across water and gather spots stay on land', () => {
  const grid = createGrid();
  grid.blockWhere(isWater);
  const crossings = [
    ['stone-arch', -6, -90, -6, -40],
    ['steel-truss', -140, -3, -80, -3],
    ['wood-foot', -44, 56, -44, 86],
    ['rope-plank', 38, -90, 38, -40],
  ];
  for (const [id, ax, az, bx, bz] of crossings) {
    const bridge = BRIDGES.find((b) => b.id === id);
    const mid = { x: (bridge.x0 + bridge.x1) / 2, z: (bridge.z0 + bridge.z1) / 2 };
    assert.equal(isWater(mid.x, mid.z), false, id);
    assert.equal(grid.walkableAt(mid.x, mid.z), true, id);
    const path = grid.findPath({ x: ax, z: az }, { x: bx, z: bz });
    assert.equal(path.reached, true, id);
  }
  assert.equal(grid.walkableAt(-20, -65), false, 'ravine blocks walking');
  assert.equal(isWater(-105, -20), true, 'canal is water off the road');
  assert.equal(isWater(-105, -3), false, 'the yard road stays dry through the canal');

  for (const spot of [...TREE_SPOTS, ...ROCK_SPOTS]) {
    assert.equal(isWater(spot.x, spot.z), false, spot.id);
    assert.equal(onRoad(spot.x, spot.z), false, spot.id);
    assert.equal(grid.walkableAt(spot.x, spot.z), true, spot.id);
  }
  for (const spot of FISHING_LOCATIONS) {
    assert.equal(isWater(spot.x, spot.z), true, `${spot.x},${spot.z}`);
    assert.equal(isWater(spot.stand.x, spot.stand.z), false);
    assert.equal(grid.walkableAt(spot.stand.x, spot.stand.z), true);
  }
  assert.equal(FISHING_SPOTS.length, 12);
  for (const id of ['greyreach', 'ashwood', 'saltreach', 'cinderyard', 'reedwash']) {
    const bounds = DISTRICTS.find((d) => d.id === id).bounds;
    assert.equal(districtAt((bounds.x0 + bounds.x1) / 2, (bounds.z0 + bounds.z1) / 2).id, id);
  }
});

/** The walk grid as the game builds it: water, the wild plans, then the nodes. */
function wildGrid() {
  const grid = createGrid();
  grid.blockWhere(isWater);
  blockWild(grid);
  return grid;
}
const WILD_NODES = [...TREE_SPOTS, ...ROCK_SPOTS].filter((s) => s.district === 'greyreach' || s.district === 'cinderyard');

test('hidesSpot only flags things between the camera and the walker', () => {
  const spot = { x: 0, z: 0 };
  assert.equal(hidesSpot(2, 2, 4, spot), true, 'tall, close and south-east: in the way');
  assert.equal(hidesSpot(-2, -2, 9, spot), false, 'behind the walker never hides them');
  assert.equal(hidesSpot(2, 2, 1, spot), false, 'too low to reach the sightline');
  assert.equal(hidesSpot(9, 9, 4, spot), false, 'too far down the slope of the view');
  assert.equal(hidesSpot(5, 0, 4, spot), false, 'off to one side');
  assert.equal(hidesSpot(5, 0, 4, spot, 4), true, 'unless it is that wide');
});

test('wild plans stand on dry land, off the roads and in their own biome', () => {
  const corners = wildFootprints().flatMap((r) => [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]]);
  const points = [...corners, ...wildPosts().map((p) => [p.x, p.z])];
  assert.ok(points.length > 300);
  for (const [x, z] of points) {
    assert.ok([x, z].every(Number.isFinite));
    assert.equal(isWater(x, z), false, `water at ${x},${z}`);
    assert.equal(onRoad(x, z), false, `road at ${x},${z}`);
    assert.ok(['greyreach', 'cinderyard'].includes(districtAt(x, z)?.id), `outside the wilds at ${x},${z}`);
  }
  for (const [x, z] of [...TORS, ...CAIRNS, ...BENT_PINES, ...SIGNPOSTS]) assert.equal(districtAt(x, z).id, 'greyreach');
  for (const s of SHEDS) assert.equal(districtAt(s.x, s.z).id, 'cinderyard');
});

test('sheds, wagons and containers do not stand inside each other', () => {
  const overlap = (a, b) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0.05 && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > 0.05;
  const owned = new Set(STACKS.filter((s) => s[5]).map(([x, z]) => `${x},${z}`)); // built against their shed
  const solid = wildFootprints().filter((r) => !owned.has(`${+((r.x0 + r.x1) / 2).toFixed(2)},${+((r.z0 + r.z1) / 2).toFixed(2)}`));
  for (let i = 0; i < solid.length; i++) {
    for (let j = i + 1; j < solid.length; j++) {
      assert.equal(overlap(solid[i], solid[j]), false, `${JSON.stringify(solid[i])} / ${JSON.stringify(solid[j])}`);
    }
  }
  for (const [kind, x, z] of ROLLING_STOCK) {
    assert.ok(RAILS.some((r) => r.x === x && z - 2.5 >= r.z0 - 0.5 && z + 2.5 <= r.z1 + 0.5), `${kind} at ${x},${z} is on a rail`);
  }
  assert.ok(RAILS.some((r) => r.x > YARD_CRANE.x0 + 1 && r.x < YARD_CRANE.x1 - 1), 'the crane straddles a spur');
  assert.equal(new Set(SHEDS.map((s) => s.id)).size, SHEDS.length);
  assert.ok(YARD_CONTAINERS.length >= 10 && HAZARD_KERBS.length >= 5 && FENCES.length >= 4);
});

test('trails through the wilds stay clear to walk', () => {
  const grid = wildGrid();
  for (const id of ['greyreach', 'cinderyard']) {
    for (const { points } of TRAILS[id]) {
      for (const { x, z } of walkLine(points, 0.4)) assert.equal(grid.walkableAt(x, z), true, `${id} trail at ${x.toFixed(1)},${z.toFixed(1)}`);
    }
  }
  for (const { x, z } of wallRuns().flat()) assert.ok(trailDistance('greyreach', x, z) > 1.5, 'walls open for the trail');
  for (const s of STONES) assert.ok(trailDistance('greyreach', s.x, s.z) > 1, 'the trail passes between the stones');
  for (const s of WILD_NODES) assert.ok(trailDistance(s.district, s.x, s.z) > 1.4, `${s.id} is beside the trail, not on it`);
});

test('nothing in the wilds hides an arrival, a quest giver or a job spot', () => {
  const masses = wildMasses();
  for (const spot of VIEW_SPOTS) assert.deepEqual(hiddenBy(spot, masses), [], spot.id);
  for (const id of ['npc:surveyor', 'npc:yardmaster']) {
    const { home } = NPCS.find((n) => n.id === id);
    assert.deepEqual(hiddenBy(home, masses), [], id);
    assert.ok(VIEW_SPOTS.some((s) => s.x === home.x && s.z === home.z), `${id} is one of the protected spots`);
  }
  // the boulder that used to sit in front of the Greyreach arrival
  assert.deepEqual(hiddenBy({ x: -36, z: -84 }, [{ id: 'boulder', x0: -36, x1: -32, z0: -86, z1: -82, h: 3 }]), ['boulder']);
  assert.equal(clearOfView(-34, -82, 3, 2), false);
  assert.equal(clearOfView(-40, -90, 3, 2), true);

  // Along the paths only what fades (sheds) or can be seen through (the crane) may cross the view.
  const passable = new Set([...SHEDS.map((s) => s.id), 'crane-leg', 'crane-bridge']);
  for (const id of ['greyreach', 'cinderyard']) {
    for (const { points } of TRAILS[id]) {
      for (const p of walkLine(points, 1)) {
        assert.deepEqual(hiddenBy(p, masses).filter((m) => !passable.has(m)), [], `${id} at ${p.x.toFixed(1)},${p.z.toFixed(1)}`);
      }
    }
  }
});

test('the arrivals have something to look at near, middle and far', () => {
  const depth = (m, spot) => -((m.x0 + m.x1) / 2 - spot.x + (m.z0 + m.z1) / 2 - spot.z) * Math.SQRT1_2;
  const aside = (m, spot) => Math.abs((m.x0 + m.x1) / 2 - spot.x - (m.z0 + m.z1) / 2 + spot.z) * Math.SQRT1_2;
  for (const spot of [VIEW_SPOTS[0], VIEW_SPOTS[3]]) {
    const seen = wildMasses().filter((m) => aside(m, spot) < 16).map((m) => depth(m, spot));
    assert.ok(seen.some((d) => d > -13 && d < -2), `${spot.id} foreground`);
    assert.ok(seen.some((d) => d >= -2 && d < 10), `${spot.id} midground`);
    assert.ok(seen.some((d) => d >= 10 && d < 30), `${spot.id} background`);
  }
});

test('every node, quest giver and job spot in the wilds can be walked to', () => {
  const grid = wildGrid();
  for (const s of WILD_NODES) {
    assert.equal(grid.walkableAt(s.x, s.z), true, `${s.id} is not inside a wall`);
    grid.blockTile(s.x, s.z);
  }
  const start = { x: -6, z: -40 };
  for (const s of WILD_NODES) assert.equal(grid.findPathAdjacent(start, s).reached, true, s.id);
  for (const s of VIEW_SPOTS) {
    assert.equal(grid.walkableAt(s.x, s.z), true, s.id);
    assert.equal(grid.findPath(start, s).reached, true, s.id);
  }
});

test('wild landmarks can be examined and their boxes are the right way round', () => {
  for (const mark of WILD_LANDMARKS) {
    assert.ok(LANDMARKS.includes(mark), mark.id);
    assert.ok(LANDMARK_EXAMINE[mark.id]?.length > 10, `${mark.id} has an examine line`);
    assert.ok(mark.boxes.length > 0);
    for (const [x0, y0, z0, x1, y1, z1] of mark.boxes) assert.ok(x1 > x0 && y1 > y0 && z1 > z0, mark.id);
  }
  assert.equal(new Set(LANDMARKS.map((l) => l.id)).size, LANDMARKS.length, 'ids are unique');
  for (const s of SHEDS) {
    const b = shedBounds(s);
    assert.ok(Math.abs((b.x1 - b.x0) * (b.z1 - b.z0) - s.w * s.d) < 1e-6);
  }
});
