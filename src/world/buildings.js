// Playable-area buildings. Shapes live in shops.js and towers.js.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { SHOPS, TOWERS } from './layout.js';
import { shop } from './shops.js';
import { tower } from './towers.js';

/** Each building is its own model so it can fade by itself. */
export function createBuildings(grid, materials, occluders) {
  const group = new THREE.Group();
  const batch = createBatch();
  const ground = createBatch();

  const place = (spec, draw) => {
    const cx = spec.x0 + spec.w / 2;
    const cz = spec.z0 + spec.d / 2;
    batch.at(cx, 0, cz, 0, () => draw(batch, spec, rngFor('building', spec.x0, spec.z0)));
    const model = batch.build(materials.make);
    occluders.register(model);
    group.add(model);
    grid.blockWhere((x, z) => x > spec.x0 && x < spec.x0 + spec.w && z > spec.z0 && z < spec.z0 + spec.d);
    ground.decal(spec.w + 1.6, spec.d + 1.6, cx, 0.012, cz, 0x100e08, 'ao');
  };
  SHOPS.forEach((s) => place(s, shop));
  TOWERS.forEach((t) => place(t, tower));
  group.add(ground.build(materials.shared));
  return group;
}
