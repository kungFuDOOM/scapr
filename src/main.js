import * as THREE from 'three';
import './style.css';
import { createWorld } from './world/index.js';
import { EXPOSURE, fogColor } from './world/sky.js';
import { createPostFX } from './postfx.js';
import { createPlayer } from './player.js';
import { createFollowCamera } from './camera.js';
import { createInput } from './input.js';
import { createSkills } from './skills.js';
import { createInventory } from './inventory.js';
import { createGathering } from './gather.js';
import { createMarker } from './marker.js';
import { createUI } from './ui.js';
import { createScreens } from './screens.js';
import { DEFAULT_APPEARANCE, loadCharacter, loadSettings } from './character.js';
import { SPAWN } from './world/layout.js';
import { createZones } from './zones.js';
import { installTestHook } from './testhook.js';

const container = document.getElementById('game');
const hud = document.getElementById('hud');

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    const message = document.createElement('p');
    message.className = 'fatal';
    message.textContent = 'Scaper needs WebGL. Try another browser or enable hardware acceleration.';
    container.append(message);
    throw error;
  }
}

const renderer = createRenderer();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = EXPOSURE;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
container.append(renderer.domElement);

const touchDevice = window.matchMedia('(pointer: coarse)').matches;
const weakDevice = (navigator.hardwareConcurrency ?? 8) < 4;
const bloomParam = new URLSearchParams(location.search).get('bloom'); // ?bloom=0 or 1 to force
const wantBloom = bloomParam ? bloomParam === '1' : !touchDevice && !weakDevice;
const maxPixelRatio = touchDevice ? 1.75 : 2;
const shadowSize = touchDevice ? 1024 : 2048;

const settings = loadSettings();
let appearance = loadCharacter() ?? { ...DEFAULT_APPEARANCE };

const world = createWorld({
  renderer,
  shadowSize,
  textureSize: touchDevice ? 1536 : 2048,
  postProcessed: wantBloom,
});
const player = createPlayer(world.grid, world.materials, SPAWN, appearance);
const marker = createMarker();
world.scene.add(player.object, marker.object);

const view = createFollowCamera(player.position);
let postfx = null; // created by applyQuality
let bloomTooSlow = false;
const skills = createSkills();
const inventory = createInventory();
const ui = createUI(hud, { skills, inventory, onResetCamera: view.reset, onHome: () => screens.show('home') });
ui.setPlayerName(appearance.name);

const projected = new THREE.Vector3();
/** CSS-pixel position of a world point, as seen by the camera. */
function toScreen(x, y, z) {
  projected.set(x, y, z).project(view.camera);
  return {
    x: ((projected.x + 1) / 2) * container.clientWidth,
    y: ((1 - projected.y) / 2) * container.clientHeight,
    visible: Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1 && Math.abs(projected.z) < 1, // false behind the camera
  };
}

function floatAt(spot, text, kind, icon) {
  const { x, y } = toScreen(spot.x, 2.6, spot.z);
  ui.floatText(text, x, y, kind, icon);
}

function placeNameplate() {
  view.camera.updateMatrixWorld();
  const { x, y, z } = player.position;
  const spot = toScreen(x, y + player.height + 0.22, z);
  ui.placeNameplate(spot.visible ? spot : null);
}

const gathering = createGathering({ player, grid: world.grid, skills, inventory, ui, floatAt });

const zones = createZones((district) => ui.showBanner(district.name, district.subtitle));

function walkTo(target) {
  gathering.stop();
  const { path, reached } = world.grid.findPath(player.position, target);
  player.follow(path);
  const end = reached ? target : path.at(-1);
  if (end) marker.show(end.x, end.z);
  return reached;
}

/** Outer-district gathering spots can be walked to, but not worked yet. */
function visit(spot) {
  gathering.stop();
  const { path, reached } = spot.stand
    ? world.grid.findPath(player.position, spot.stand)
    : world.grid.findPathAdjacent(player.position, spot);
  if (!reached) ui.log("You can't reach that.", 'warn');
  player.follow(path, reached ? () => {
    player.face(spot.x, spot.z);
    ui.log(`${spot.name}. You can't gather this yet.`);
  } : null);
  if (reached) marker.show(spot.x, spot.z, 'act');
}

createInput(renderer.domElement, {
  enabled: () => screens.state === 'game',
  onRotate: view.rotate,
  onTwist: view.twist,
  onZoom: view.zoom,
  onTap(ndc) {
    const hit = world.pick(ndc, view.camera);
    if (!hit) return;
    if (hit.resource) {
      if (gathering.interact(hit.resource)) marker.show(hit.resource.x, hit.resource.z, 'act');
    } else if (hit.spot) visit(hit.spot);
    else walkTo(hit.point);
  },
});

function teleport(x, z) {
  gathering.stop();
  const spot = world.grid.nearestWalkable(x, z);
  player.warp(spot.x, spot.z);
  marker.hide();
  view.snap();
  world.culler.refresh();
  world.update(0, player.position);
  zones.reset();
  zones.update(player.position);
  return spot;
}

const lowQuality = () => settings.quality === 'low';

function resize() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio, lowQuality() ? 1 : maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  postfx?.setSize(width, height, pixelRatio);
  view.resize(width, height);
}

/**
 * Apply the graphics setting, at once. Low caps the pixel ratio at 1, turns off
 * bloom post-processing and halves the sun's shadow map. High is the full look
 * this device gets by default.
 */
function applyQuality() {
  const bloom = wantBloom && !bloomTooSlow && !lowQuality();
  if (bloom && !postfx) {
    postfx = createPostFX(renderer, world.scene, view.camera);
  } else if (!bloom && postfx) {
    postfx.dispose();
    postfx = null;
  }
  world.scene.fog.color.copy(fogColor(Boolean(postfx)));
  world.setShadowSize(lowQuality() ? shadowSize / 2 : shadowSize);
  resize();
}
new ResizeObserver(resize).observe(container);
window.addEventListener('resize', resize);
applyQuality();

// If bloom proves too slow on this machine, drop it for good.
const budget = { frames: 0, time: 0, strikes: 0 };
function watchFrameRate(seconds) {
  if (!postfx || bloomParam || document.hidden || seconds > 0.5) return;
  budget.frames += 1;
  budget.time += seconds;
  if (budget.time < 3) return;
  budget.strikes = budget.time / budget.frames > 1 / 38 ? budget.strikes + 1 : 0;
  budget.frames = budget.time = 0;
  if (budget.strikes < 2) return;
  bloomTooSlow = true;
  applyQuality();
}

let welcomed = false;
function onScreenChange(state, previous) {
  if (previous === 'game') {
    // Stop where we stand; skills, bag and position are all kept.
    gathering.stop();
    player.follow([]);
    marker.hide();
    ui.closePanels();
    ui.hideBanner();
    ui.placeNameplate(null);
  }
  if (state !== 'game') return;
  view.arrive();
  if (welcomed) return;
  welcomed = true;
  ui.log('Welcome to Scaper! Tap the street to walk.', 'good');
  ui.log('Tap a tree to chop it, or a rock to mine it.');
}

const screens = createScreens({
  parent: document.body,
  hud,
  settings,
  getAppearance: () => appearance,
  onSave(next) {
    appearance = next;
    player.setAppearance(next);
    ui.setPlayerName(next.name);
  },
  onSettings: applyQuality,
  onChange: onScreenChange,
});
installTestHook({ world, player, camera: view.camera, canvas: renderer.domElement, renderer, screens, ui, zones, teleport, walkTo });

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, elapsed);
  last = now;
  const { state } = screens;
  if (state === 'creator') return; // it covers the scene and draws its own preview
  const playing = state === 'game';
  watchFrameRate(elapsed);
  player.update(dt);
  world.update(dt, player.position, playing ? player.position : view.plaza);
  if (playing) {
    gathering.update(dt);
    marker.update(dt);
    zones.update(player.position);
    view.update(dt);
  } else {
    view.orbit(dt);
  }
  world.fadeOccluders(dt, view.camera, playing ? player.position : view.plaza);
  if (postfx) postfx.render();
  else renderer.render(world.scene, view.camera);
  if (playing) placeNameplate();
});
