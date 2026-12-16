import test from 'node:test';
import assert from 'node:assert/strict';
import { createGrid, toCell, cellCenter } from './world/grid.js';
import { onRoad } from './world/layout.js';
import {
  WORLD, DISTRICTS, districtAt, isWater, BRIDGES, FISHING_LOCATIONS, FISHING_SPOTS, TREE_SPOTS, ROCK_SPOTS,
} from './world/districts.js';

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
