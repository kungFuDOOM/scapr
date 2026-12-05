import * as THREE from 'three';
import { createGrid, HALF } from './grid.js';
import { createBuildings } from './buildings.js';
import { createGround, createScenery, createWater } from './scenery.js';
import { createResources } from './resources.js';
import { mergeStatic } from './static.js';

const SKY = 0x9fd8f6;

export function createWorld({ shadowSize = 2048 } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(SKY);
  scene.fog = new THREE.Fog(SKY, 34, 75);

  scene.add(new THREE.HemisphereLight(0xdff2ff, 0x6f8a52, 1.7));
  const sun = new THREE.DirectionalLight(0xfff0d6, 1.9);
  sun.position.set(14, 26, 10);
  sun.castShadow = true;
  sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -29, right: 29, top: 29, bottom: -29, near: 1, far: 70 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);

  const grid = createGrid();
  const ground = createGround();
  const buildings = createBuildings(grid);
  const scenery = mergeStatic(createScenery(grid));
  const water = createWater();
  const resources = createResources(grid);
  scene.add(ground, buildings.group, scenery, water.group, resources.group);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();
  const limit = HALF - 0.5;

  /** What is under a pointer (normalised device coords)? */
  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    const first = raycaster.intersectObjects([...resources.hits, ...buildings.solid()], false)[0];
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
  function update(dt) {
    time += dt;
    water.update(time);
    resources.update(dt);
  }

  return { scene, grid, resources, pick, update, fadeOccluders: buildings.fade };
}
