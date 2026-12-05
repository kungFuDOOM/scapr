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
import { createSky, createEnvironment, fogColor } from './sky.js';
import { createSun } from './sun.js';
import { createCuller, createChunks } from './chunks.js';
import { createKit } from './kit.js';
import { buildHarbor, createSea, createFishingMarkers } from './harbor.js';
import { buildPark } from './park.js';
import { buildQuarry } from './quarry.js';
import { buildMarketSquare } from './marketSquare.js';
import { createSpots } from './spots.js';
import { FISHING_LOCATIONS, OUTSKIRTS, WATER } from './districts.js';
import { FOUNTAIN } from './layout.js';
import { drawDistance, onDrawDistance } from '../settings.js';
import { createEntities, registerLandmarks, registerNodes } from '../entities.js';

// A building's volume still counts when the wall hit is this close to it:
// awnings and canopies stick out past the footprint.
const WALL_SLACK = 1;
const FOUNTAIN_REACH = 40; // tiles from the focus within which the fountain plays

export function createWorld({ renderer, shadowSize = 2048, textureSize = 2048, postProcessed = false }) {
  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(fogColor(postProcessed), drawDistance().fog);
  onDrawDistance(() => { scene.fog.density = drawDistance().fog; });
  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = 0.32;
  const sky = createSky();
  scene.add(sky);

  // Weak overcast fill, so the hard sun from the south-west shapes every face.
  scene.add(new THREE.HemisphereLight(0xaab6c0, 0x4e4436, 0.82));
  const sun = createSun(shadowSize);
  scene.add(sun.light, sun.light.target);

  const grid = createGrid();
  const materials = createMaterials(createTextures());
  const occluders = createOccluders();
  const culler = createCuller();
  const ground = createGround(materials, { textureSize, anisotropy: Math.min(4, renderer.capabilities.getMaxAnisotropy()) });

  // ---- Downtown, the hub
  const downtown = new THREE.Group();
  const water = createWater();
  const spots = createSpots(grid, materials, culler); // first, so scenery sees their tiles taken
  downtown.add(createBuildings(grid, materials, occluders), createProps(grid, materials), water.group);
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
  const sea = createSea();
  const fishing = createFishingMarkers(spots.fishing, FISHING_LOCATIONS);
  culler.add(fishing.group);
  const skyline = createSkyline(materials, culler);
  const traffic = createTraffic(materials);
  scene.add(ground, downtown, landmarks, scenery, spots.group, sea.mesh, fishing.group, skyline, traffic.group);

  const entities = createEntities();
  registerNodes(entities, spots.list);
  registerLandmarks(entities);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();

  /**
   * What is under a pointer (normalised device coords)? Returns null, or
   * { entities, primary, point }: every entity stacked there, nearest first;
   * the one a tap acts on (or null); and the ground point (null for sky).
   * `primary`, when set, leads the list. Entities that are part of a faded
   * building come last, so taps pass through them.
   */
  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    entities.sync();
    const wall = raycaster.intersectObjects(occluders.solid(), false)[0];
    // A building wall counts as the ground at its foot.
    let ground = null;
    if (wall) point.copy(wall.point);
    if (wall || raycaster.ray.intersectPlane(plane, point)) {
      ground = {
        x: THREE.MathUtils.clamp(point.x, -HALF_X + 0.5, HALF_X - 0.5),
        z: THREE.MathUtils.clamp(point.z, -HALF_Z + 0.5, HALF_Z - 0.5),
      };
    }
    const found = [];
    const faded = [];
    for (const { object, distance } of raycaster.intersectObjects(entities.hits, false)) {
      const { entity, box } = object.userData;
      if (found.includes(entity) || faded.includes(entity)) continue;
      const ghost = Boolean(entity.building) && occluders.fadedAt(entity.position.x, entity.position.z);
      // Walls hide what is behind them, but not their own building.
      if (wall && distance > wall.distance
        && !(entity.building && !ghost && box.distanceToPoint(wall.point) < WALL_SLACK)) continue;
      (ghost ? faded : found).push(entity);
    }
    const primary = found.find((e) => e.defaultAction) ?? null;
    if (primary) found.unshift(...found.splice(found.indexOf(primary), 1));
    found.push(...faded);
    return ground || found.length ? { entities: found, primary, point: ground } : null;
  }

  let time = 0;
  /** `focus` is what the camera is looking at, when that is not the player. */
  function update(dt, playerPosition, focus = playerPosition) {
    time += dt;
    culler.update(focus);
    sun.follow(focus);
    // Water is only animated where it can be made out through the haze.
    const dx = FOUNTAIN.x - focus.x;
    const dz = FOUNTAIN.z - focus.z;
    water.group.visible = dx * dx + dz * dz < FOUNTAIN_REACH * FOUNTAIN_REACH;
    if (water.group.visible && downtown.visible) water.update(time);
    if (WATER.z0 - focus.z < drawDistance().cull) sea.update(time);
    fishing.update(time, focus);
    materials.update(time);
    // Cars give way to a player near the view; they are only drawn near what they are given.
    const nearby = Math.hypot(playerPosition.x - focus.x, playerPosition.z - focus.z) < drawDistance().cull / 2;
    traffic.update(dt, nearby ? playerPosition : focus);
    spots.update(dt);
  }

  /** Resize the sun's shadow map; it is rebuilt on the next frame. */
  function setShadowSize(size) {
    const { shadow } = sun.light;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  return {
    scene, grid, materials, spots, entities, culler, pick, update, setShadowSize, fadeOccluders: occluders.update,
    get shadowSize() { return sun.light.shadow.mapSize.x; },
    /** Where the shadow box is centred, and whether the fountain is playing. For tests. */
    get shadowCenter() { return { x: sun.light.target.position.x, z: sun.light.target.position.z }; },
    get fountainActive() { return water.group.visible; },
  };
}
