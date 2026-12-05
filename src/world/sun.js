// The hard late-afternoon sun. Its shadow box is small, so it travels with the player in
// whole shadow-map texels (which keeps shadow edges from crawling).
import * as THREE from 'three';
import { SUN_DIR } from './sky.js';

const REACH = 31; // half the side of the shadowed square
const BACK = 55;

export function createSun(shadowSize) {
  const light = new THREE.DirectionalLight(0xffe2bc, 4.1);
  light.castShadow = true;
  light.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(light.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 5, far: 110 });
  light.shadow.bias = -0.0004;
  light.shadow.normalBias = 0.035;
  light.shadow.radius = 1.2;

  const right = new THREE.Vector3(0, 1, 0).cross(SUN_DIR).normalize();
  const up = new THREE.Vector3().crossVectors(SUN_DIR, right).normalize();

  function follow(position) {
    // Read each time: the graphics setting can resize the map.
    const texel = (REACH * 2) / light.shadow.mapSize.x;
    const a = position.x * right.x + position.z * right.z;
    const b = position.x * up.x + position.z * up.z;
    light.target.position.set(position.x, 0, position.z)
      .addScaledVector(right, Math.round(a / texel) * texel - a)
      .addScaledVector(up, Math.round(b / texel) * texel - b);
    light.position.copy(light.target.position).addScaledVector(SUN_DIR, BACK);
    light.target.updateMatrixWorld();
  }
  follow({ x: 0, z: 0 });

  return { light, follow };
}
