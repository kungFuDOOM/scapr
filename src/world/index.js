// Assembles the city: lights, sky, streets, all eight districts and traffic.
import * as THREE from 'three';
import { createGrid } from './grid.js';
import { createTextures } from './textures.js';
import { createMaterials } from './materials.js';
import { createOccluders } from './occlusion.js';
import { createBuildings } from './buildings.js';
import { createSkyline } from './skyline.js';
import { createGround } from './ground.js';
import { createProps, createWater } from './props.js';
import { createTraffic } from './cars.js';
import { createSky, createEnvironment, fogColor, EXPOSURE } from './sky.js';
import { createSun } from './sun.js';
import { createCuller, createChunks } from './chunks.js';
import { createKit } from './kit.js';
import { buildHarbor, createSea, createFishingMarkers } from './harbor.js';
import { buildPark } from './park.js';
import { buildQuarry } from './quarry.js';
import { buildMarketSquare } from './marketSquare.js';
import { buildSuburbs } from './suburbs.js';
import { buildIndustrial } from './industrial.js';
import { createSpots } from './spots.js';
import { FISHING_LOCATIONS, WATER, WORLD, districtAt, BIOME_GRADE } from './districts.js';
import { FOUNTAIN } from './layout.js';
import { buildBiomes } from './biomes.js';
import { buildBridges } from './bridges.js';
import { createInlandWater } from './waters.js';
import { drawDistance, onDrawDistance } from '../settings.js';
import { createEntities, registerLandmarks, registerNodes } from '../entities.js';

const WALL_SLACK = 1;
const FOUNTAIN_REACH = 40;

export function createWorld({ renderer, shadowSize = 2048, textureSize = 2048, postProcessed = false }) {
  const scene = new THREE.Scene();
  const baseFog = fogColor(postProcessed);
  scene.fog = new THREE.FogExp2(baseFog.clone(), drawDistance().fog);
  const grades = Object.fromEntries(Object.entries(BIOME_GRADE).map(([id, g]) => [id, {
    fog: new THREE.Color(g.fog),
    tint: new THREE.Color(...g.tint),
    exposure: g.exposure,
  }]));
  onDrawDistance(() => { scene.fog.density = drawDistance().fog; });
  scene.environment = createEnvironment(renderer);
  scene.environmentIntensity = 0.32;
  const sky = createSky();
  scene.add(sky);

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
  const spots = createSpots(grid, materials, culler);
  downtown.add(createBuildings(grid, materials, occluders), createProps(grid, materials), water.group);
  culler.add(downtown, 1.2);

  // ---- outer districts, all drawn into shared chunks
  const chunks = createChunks(26);
  const kit = createKit(grid, chunks);
  const context = { grid, chunks, kit, materials, occluders, culler };
  buildHarbor(context);
  buildPark(context);
  buildQuarry(context);
  buildSuburbs(context);
  buildIndustrial(context);
  const wild = buildBiomes(context);
  buildBridges(context);
  const landmarks = buildMarketSquare(context);
  culler.add(landmarks, 1.35);
  const scenery = chunks.build(materials.shared, culler);
  const sea = createSea();
  const inland = createInlandWater();
  const fishing = createFishingMarkers(spots.fishing, FISHING_LOCATIONS);
  culler.add(fishing.group);
  const skyline = createSkyline(materials, culler);
  const traffic = createTraffic(materials);
  scene.add(
    ground, downtown, landmarks, scenery, wild.sheds, wild.detail, wild.impostors, wild.cover,
    spots.group, sea.mesh, inland.group, fishing.group, skyline, traffic.group,
  );

  const entities = createEntities();
  registerNodes(entities, spots.list);
  registerLandmarks(entities);

  const raycaster = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const point = new THREE.Vector3();

  function pick(ndc, camera) {
    raycaster.setFromCamera(ndc, camera);
    entities.sync();
    const wall = raycaster.intersectObjects(occluders.solid(), false)[0];
    const groundRay = raycaster.intersectObject(ground, true)[0];
    let groundHit = null;
    if (groundRay && (!wall || groundRay.distance < wall.distance)) point.copy(groundRay.point);
    else if (wall) point.copy(wall.point);
    if (groundRay || wall || raycaster.ray.intersectPlane(plane, point)) {
      groundHit = {
        x: THREE.MathUtils.clamp(point.x, WORLD.x0 + 0.5, WORLD.x1 - 0.5),
        z: THREE.MathUtils.clamp(point.z, WORLD.z0 + 0.5, WORLD.z1 - 0.5),
      };
    }
    const found = [];
    const faded = [];
    for (const { object, distance } of raycaster.intersectObjects(entities.hits, false)) {
      const { entity, box } = object.userData;
      if (found.includes(entity) || faded.includes(entity)) continue;
      const ghost = Boolean(entity.building) && occluders.fadedAt(entity.position.x, entity.position.z);
      if (wall && distance > wall.distance
        && !(entity.building && !ghost && box.distanceToPoint(wall.point) < WALL_SLACK)) continue;
      (ghost ? faded : found).push(entity);
    }
    const primary = found.find((e) => e.defaultAction) ?? null;
    if (primary) found.unshift(...found.splice(found.indexOf(primary), 1));
    found.push(...faded);
    return groundHit || found.length ? { entities: found, primary, point: groundHit } : null;
  }

  let time = 0;
  function update(dt, playerPosition, focus = playerPosition) {
    time += dt;
    culler.update(focus);
    sun.follow(focus);
    const dx = FOUNTAIN.x - focus.x;
    const dz = FOUNTAIN.z - focus.z;
    water.group.visible = dx * dx + dz * dz < FOUNTAIN_REACH * FOUNTAIN_REACH;
    if (water.group.visible && downtown.visible) water.update(time);
    if (WATER.z0 - focus.z < drawDistance().cull) sea.update(time);
    inland.update(time);
    fishing.update(time, focus);
    materials.update(time);
    const grade = grades[districtAt(focus.x, focus.z)?.id];
    if (grade) {
      scene.fog.color.copy(baseFog).lerp(grade.fog, 0.5);
      materials.grade.copy(grade.tint);
      renderer.toneMappingExposure = EXPOSURE * grade.exposure;
    } else {
      scene.fog.color.copy(baseFog);
      materials.grade.setRGB(1, 1, 1);
      renderer.toneMappingExposure = EXPOSURE;
    }
    const nearby = Math.hypot(playerPosition.x - focus.x, playerPosition.z - focus.z) < drawDistance().cull / 2;
    traffic.update(dt, nearby ? playerPosition : focus);
    spots.update(dt);
  }

  function setShadowSize(size) {
    const { shadow } = sun.light;
    if (shadow.mapSize.x === size) return;
    shadow.mapSize.set(size, size);
    shadow.map?.dispose();
    shadow.map = null;
  }

  return {
    scene, grid, materials, spots, entities, culler, traffic, pick, update, setShadowSize, fadeOccluders: occluders.update,
    get shadowSize() { return sun.light.shadow.mapSize.x; },
    get shadowCenter() { return { x: sun.light.target.position.x, z: sun.light.target.position.z }; },
    get fountainActive() { return water.group.visible; },
  };
}
