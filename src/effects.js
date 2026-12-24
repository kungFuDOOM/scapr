// Small physical feedback: wood chips, stone sparks, dust and the level-up
// burst. One pool of tiny solids in a single instanced draw call.
import * as THREE from 'three';
import { heightAt } from './world/layout.js';

const POOL = 160;
const GRAVITY = 9.5;

/** Particle recipes. `rise` is upward speed, `drag` slows drifting ones. */
export const BURSTS = {
  wood: { count: 7, colors: [0xb98a56, 0x8f6c48, 0x6b5136], size: 0.075, speed: 1.7, rise: 2.6, life: 0.6 },
  stone: { count: 7, colors: [0x9a948a, 0x77716a, 0xffd9a0], size: 0.06, speed: 2.1, rise: 2.4, life: 0.5 },
  splash: { count: 8, colors: [0xcfe4e2, 0x9ec4c4], size: 0.055, speed: 0.9, rise: 2.7, life: 0.6 },
  dust: { count: 3, colors: [0x8f8371, 0xa39682], size: 0.12, speed: 0.5, rise: 0.7, life: 0.55, drag: 3, gravity: 0.12 },
  smoke: { count: 2, colors: [0x8d8a86, 0xa6a29c], size: 0.17, speed: 0.6, rise: 0.8, life: 0.7, drag: 2.4, gravity: -0.05 },
  sparks: { count: 6, colors: [0xffd27a, 0xffa54a], size: 0.05, speed: 2.6, rise: 2, life: 0.4 },
  level: { count: 44, colors: [0xffd86b, 0xffb347, 0xfff3c4, 0x8fd8b0], size: 0.09, speed: 2.4, rise: 6.6, life: 1.5 },
};

export function createEffects() {
  const mesh = new THREE.InstancedMesh(
    new THREE.OctahedronGeometry(1, 0),
    new THREE.MeshLambertMaterial({ emissive: 0x2a2620 }),
    POOL,
  );
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.count = 0;
  const parts = [];
  const matrix = new THREE.Matrix4();
  const spin = new THREE.Quaternion();
  const axis = new THREE.Vector3(0.6, 0.7, 0.4).normalize();
  const place = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const color = new THREE.Color();

  function burst(kind, x, y, z, { spread = 0.15, strength = 1 } = {}) {
    const recipe = BURSTS[kind];
    if (!recipe) return;
    const count = Math.max(1, Math.round(recipe.count * strength));
    for (let k = 0; k < count; k++) {
      if (parts.length >= POOL) parts.shift();
      const angle = Math.random() * Math.PI * 2;
      const speed = recipe.speed * (0.4 + Math.random() * 0.8);
      parts.push({
        x: x + (Math.random() - 0.5) * spread * 2, y, z: z + (Math.random() - 0.5) * spread * 2,
        vx: Math.cos(angle) * speed, vy: recipe.rise * (0.6 + Math.random() * 0.6), vz: Math.sin(angle) * speed,
        age: 0, life: recipe.life * (0.75 + Math.random() * 0.5), size: recipe.size * (0.7 + Math.random() * 0.7),
        turn: Math.random() * 6, drag: recipe.drag ?? 0.4, gravity: (recipe.gravity ?? 1) * GRAVITY,
        color: recipe.colors[Math.floor(Math.random() * recipe.colors.length)], floor: heightAt(x, z) + 0.03,
      });
    }
  }

  function update(dt) {
    if (!parts.length && !mesh.count) return;
    for (let k = parts.length - 1; k >= 0; k--) if ((parts[k].age += dt) >= parts[k].life) parts.splice(k, 1);
    for (let k = 0; k < parts.length; k++) {
      const p = parts[k];
      const hold = Math.exp(-p.drag * dt);
      p.vx *= hold;
      p.vz *= hold;
      p.vy = p.vy * (p.gravity < 2 ? hold : 1) - p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      if (p.y < p.floor && p.vy < 0) {
        p.y = p.floor;
        p.vy *= -0.3;
        p.vx *= 0.6;
        p.vz *= 0.6;
      }
      const left = 1 - p.age / p.life;
      spin.setFromAxisAngle(axis, p.turn + p.age * 7);
      matrix.compose(place.set(p.x, p.y, p.z), spin, scale.setScalar(p.size * Math.min(1, left * 2.2)));
      mesh.setMatrixAt(k, matrix);
      mesh.setColorAt(k, color.set(p.color));
    }
    mesh.count = parts.length;
    mesh.visible = parts.length > 0;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }

  return { object: mesh, burst, update, get live() { return parts.length; } };
}
