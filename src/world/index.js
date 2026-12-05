// Assembles the city block: lights, sky, streets, buildings, props and traffic.
import * as THREE from 'three';
import { createGrid, HALF } from './grid.js';
import { createTextures } from './textures.js';
import { createMaterials } from './materials.js';
import { createOccluders } from './occlusion.js';
import { createBuildings } from './buildings.js';
import { createSkyline } from './skyline.js';
import { createGround } from './ground.js';
import { createProps, createWater } from './props.js';
import { createTraffic } from './cars.js';
import { createResources } from './resources.js';
import { createSky, createEnvironment, fogColor, SUN_DIR } from './sky.js';

export function createWorld({ renderer, shadowSize = 2048, textureSize = 2048, postProcessed = false }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(fogColor(postProcessed), 0.0105);
  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = 0.6;
  const sky = createSky();
  scene.add(sky);

  // Cool fill from above, warm low sun from the south-west.
  scene.add(new THREE.HemisphereLight(0x9fbcf0, 0x7d5663, 1.35));
  const sun = new THREE.DirectionalLight(0xffb884, 3.5);
  sun.position.copy(SUN_DIR).multiplyScalar(55);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -31, right: 31, top: 31, bottom: -31, near: 5, far: 110 });
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 3;
  scene.add(sun);

  const grid = createGrid();
  const materials = createMaterials(createTextures());
  const occluders = createOccluders();
  const ground = createGround(materials, { textureSize, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  const buildings = createBuildings(grid, materials, occluders);
  const skyline = createSkyline(materials);
  const props = createProps(grid, materials);
  const water = createWater();
  const traffic = createTraffic(materials);
  const resources = createResources(grid, materials);
  scene.add(ground, buildings, skyline, props, water.group, traffic.group, resources.group);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();
  const limit = HALF - 0.5;

  /** What is under a pointer (normalised device coords)? */
  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    const first = raycaster.intersectObjects([...resources.hits, ...occluders.solid()], false)[0];
    if (first?.object.userData.resource) return { resource: first.object.userData.resource };
    // A building wall counts as the ground at its foot.
    if (first) point.copy(first.point);
    else if (!raycaster.ray.intersectPlane(plane, point)) return null;
    return {
      point: {
        x: THREE.MathUtils.clamp(point.x, -limit, limit),
        z: THREE.MathUtils.clamp(point.z, -limit, limit),
      },
    };
  }

  let time = 0;
  function update(dt, playerPosition) {
    time += dt;
    water.update(time);
    materials.update(time);
    traffic.update(dt, playerPosition);
    resources.update(dt);
  }

  /** Resize the sun's shadow map; it is rebuilt on the next frame. */
  function setShadowSize(size) {
    if (sun.shadow.mapSize.x === size) return;
    sun.shadow.mapSize.set(size, size);
    sun.shadow.map?.dispose();
    sun.shadow.map = null;
  }

  return { scene, grid, materials, resources, pick, update, setShadowSize, fadeOccluders: occluders.update };
}
