// Distance culling, and static geometry split into square chunks so that both
// the frustum and the draw-distance setting can drop whole groups.
import * as THREE from 'three';
import { createBatch } from './batch.js';
import { drawDistance, onDrawDistance } from '../settings.js';

export function createCuller() {
  const items = [];
  let lastX = Infinity;
  let lastZ = Infinity;

  /**
   * Toggle `object.visible` by the player's distance to its footprint.
   * `minScale` hides it when the player is closer than `cull * minScale` (distant impostors).
   */
  function add(object, scale = 1, minScale = 0) {
    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    items.push({ object, scale, minScale, x0: box.min.x, z0: box.min.z, x1: box.max.x, z1: box.max.z });
    lastX = Infinity;
  }

  function update(position) {
    if (Math.abs(position.x - lastX) < 1 && Math.abs(position.z - lastZ) < 1) return;
    lastX = position.x;
    lastZ = position.z;
    const { cull } = drawDistance();
    for (let k = 0; k < items.length; k++) {
      const it = items[k];
      const dx = Math.max(it.x0 - position.x, 0, position.x - it.x1);
      const dz = Math.max(it.z0 - position.z, 0, position.z - it.z1);
      const far = cull * it.scale;
      const near = cull * it.minScale;
      const d2 = dx * dx + dz * dz;
      it.object.visible = d2 <= far * far && d2 >= near * near;
    }
  }

  const refresh = () => { lastX = Infinity; };
  onDrawDistance(refresh);

  return {
    add,
    update,
    refresh,
    get visible() { return items.filter((it) => it.object.visible).length; },
    get total() { return items.length; },
  };
}

/** A batch per `size`-unit cell. Draw each object into `at(x, z)`. */
export function createChunks(size = 26) {
  const batches = new Map();

  function at(x, z) {
    const key = `${Math.floor(x / size)},${Math.floor(z / size)}`;
    if (!batches.has(key)) batches.set(key, createBatch());
    return batches.get(key);
  }

  function build(material, culler, { scale = 1, minScale = 0, ...options } = {}) {
    const root = new THREE.Group();
    for (const batch of batches.values()) {
      const group = batch.build(material, options);
      root.add(group);
      culler.add(group, scale, minScale);
    }
    batches.clear();
    return root;
  }

  return { at, build };
}
