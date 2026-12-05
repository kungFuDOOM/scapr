import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Collapse a group of non-moving meshes into one mesh per material (fewer draw calls). */
export function mergeStatic(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse((o) => {
    if (!o.isMesh) return;
    const geometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geometry.applyMatrix4(o.matrixWorld);
    if (!buckets.has(o.material)) buckets.set(o.material, { parts: [], cast: false });
    const bucket = buckets.get(o.material);
    bucket.parts.push(geometry);
    bucket.cast ||= o.castShadow;
    o.geometry.dispose();
  });

  const merged = new THREE.Group();
  for (const [material, { parts, cast }] of buckets) {
    const m = new THREE.Mesh(mergeGeometries(parts), material);
    m.castShadow = cast;
    m.receiveShadow = true;
    merged.add(m);
    parts.forEach((p) => p.dispose());
  }
  return merged;
}
