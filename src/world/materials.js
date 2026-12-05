import * as THREE from 'three';

const cache = new Map();

/** Shared flat-shaded material per colour. */
export function mat(color) {
  if (!cache.has(color)) cache.set(color, new THREE.MeshLambertMaterial({ color, flatShading: true }));
  return cache.get(color);
}

export function mesh(geometry, color, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(geometry, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  parent?.add(m);
  return m;
}

export const box = (w, h, d, color, x, y, z, parent) =>
  mesh(new THREE.BoxGeometry(w, h, d), color, x, y, z, parent);

export const cylinder = (rTop, rBottom, h, sides, color, x, y, z, parent) =>
  mesh(new THREE.CylinderGeometry(rTop, rBottom, h, sides), color, x, y, z, parent);

export const cone = (r, h, sides, color, x, y, z, parent) =>
  mesh(new THREE.ConeGeometry(r, h, sides), color, x, y, z, parent);

export const blob = (r, color, x, y, z, parent) =>
  mesh(new THREE.IcosahedronGeometry(r, 0), color, x, y, z, parent);

/** Small deterministic RNG so the town looks the same on every load. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
