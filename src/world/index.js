// Assembles the city: lights, sky, streets, the five districts and traffic.
import * as THREE from 'three';
import { createGrid, HALF_X, HALF_Z } from './grid.js';
import { createTextures } from './textures.js';
import { createMaterials } from './materials.js';
import { createOccluders } from './occlusion.js';
import { createBuildings } from './buildings.js';
import { createSkyline } from './skyline.js';
import { createGround } from './ground.js';
import { createProps, createWater } from './props.js';
import { createTraffic } from './cars.js';
import { createResources } from './resources.js';
import { createSky, createEnvironment, fogColor } from './sky.js';
import { createSun } from './sun.js';
import { createCuller, createChunks } from './chunks.js';
import { createKit } from './kit.js';
import { buildHarbor, createSea, createFishingMarkers } from './harbor.js';
import { buildPark } from './park.js';
import { buildQuarry } from './quarry.js';
import { buildMarketSquare } from './marketSquare.js';
import { createSpots } from './spots.js';
import { OUTSKIRTS } from './districts.js';
import { drawDistance, onDrawDistance } from '../settings.js';

export function createWorld({ renderer, shadowSize = 2048, textureSize = 2048, postProcessed = false }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(fogColor(postProcessed), drawDistance().fog);
  onDrawDistance(() => { scene.fog.density = drawDistance().fog; });
  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = 0.6;
  const sky = createSky();
  scene.add(sky);

  // Cool fill from above, warm low sun from the south-west.
  scene.add(new THREE.HemisphereLight(0x9fbcf0, 0x7d5663, 1.35));
  const sun = createSun(shadowSize);
  scene.add(sun.light, sun.light.target);

  const grid = createGrid();
  const materials = createMaterials(createTextures());
  const occluders = createOccluders();
  const culler = createCuller();
  const ground = createGround(materials, { textureSize, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });

  // ---- Downtown, the hub
  const downtown = new THREE.Group();
  const water = createWater();
  const resources = createResources(grid, materials);
  downtown.add(createBuildings(grid, materials, occluders), createProps(grid, materials), water.group, resources.group);
  culler.add(downtown, 1.2);

  // ---- the outer districts, all drawn into shared chunks
  const chunks = createChunks(26);
  const kit = createKit(grid, chunks);
  const context = { grid, chunks, kit, materials, occluders };
  grid.blockRect(OUTSKIRTS.x0, OUTSKIRTS.z0, OUTSKIRTS.x1, OUTSKIRTS.z1);
  buildHarbor(context);
  buildPark(context);
  buildQuarry(context);
  const landmarks = buildMarketSquare(context);
  culler.add(landmarks, 1.35);
  const scenery = chunks.build(materials.shared, culler);
  const spots = createSpots(grid, materials, culler);
  const sea = createSea();
  const fishing = createFishingMarkers();
  culler.add(fishing.group);
  const skyline = createSkyline(materials, culler);
  const traffic = createTraffic(materials);
  scene.add(ground, downtown, landmarks, scenery, spots.group, sea.mesh, fishing.group, skyline, traffic.group);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();
  const targets = [...resources.hits, ...spots.hits];

  /** What is under a pointer (normalised device coords)? */
  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    const first = raycaster.intersectObjects([...targets, ...occluders.solid()], false)[0];
    if (first?.object.userData.resource) return { resource: first.object.userData.resource };
    if (first?.object.userData.spot) return { spot: first.object.userData.spot };
    // A building wall counts as the ground at its foot.
    if (first) point.copy(first.point);
    else if (!raycaster.ray.intersectPlane(plane, point)) return null;
    return {
      point: {
        x: THREE.MathUtils.clamp(point.x, -HALF_X + 0.5, HALF_X - 0.5),
        z: THREE.MathUtils.clamp(point.z, -HALF_Z + 0.5, HALF_Z - 0.5),
      },
    };
  }

  let time = 0;
  /** `focus` is what the camera is looking at, when that is not the player. */
  function update(dt, playerPosition, focus = playerPosition) {
    time += dt;
    culler.update(focus);
    sun.follow(focus);
    if (downtown.visible) water.update(time);
    sea.update(time);
    fishing.update(time);
    materials.update(time);
    // Cars give way to a player near the view; they are only drawn near what they are given.
    const nearby = Math.hypot(playerPosition.x - focus.x, playerPosition.z - focus.z) < drawDistance().cull / 2;
    traffic.update(dt, nearby ? playerPosition : focus);
    resources.update(dt);
  }

  /** Resize the sun's shadow map; it is rebuilt on the next frame. */
  function setShadowSize(size) {
    const { shadow } = sun.light;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  return { scene, grid, materials, resources, spots, culler, pick, update, setShadowSize, fadeOccluders: occluders.update };
}
