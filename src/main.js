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
import { installTestHook } from './testhook.js';

const container = document.getElementById('game');

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  } catch (error) {
    const message = document.createElement('p');
    message.className = 'fatal';
    message.textContent = 'Scapr needs WebGL. Try another browser or enable hardware acceleration.';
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

const world = createWorld({
  renderer,
  shadowSize: touchDevice ? 1024 : 2048,
  textureSize: touchDevice ? 1536 : 2048,
  postProcessed: wantBloom,
});
const player = createPlayer(world.grid, world.materials);
const marker = createMarker();
world.scene.add(player.object, marker.object);

const view = createFollowCamera(player.position);
let postfx = wantBloom ? createPostFX(renderer, world.scene, view.camera) : null;
const skills = createSkills();
const inventory = createInventory();
const ui = createUI(document.getElementById('hud'), { skills, inventory, onResetCamera: view.reset });

const projected = new THREE.Vector3();
function floatAt(spot, text, kind, icon) {
  projected.set(spot.x, 2.6, spot.z).project(view.camera);
  const x = ((projected.x + 1) / 2) * container.clientWidth;
  const y = ((1 - projected.y) / 2) * container.clientHeight;
  ui.floatText(text, x, y, kind, icon);
}

const gathering = createGathering({ player, grid: world.grid, skills, inventory, ui, floatAt });

createInput(renderer.domElement, {
  onRotate: view.rotate,
  onTwist: view.twist,
  onZoom: view.zoom,
  onTap(ndc) {
    const hit = world.pick(ndc, view.camera);
    if (!hit) return;
    if (hit.resource) {
      if (gathering.interact(hit.resource)) marker.show(hit.resource.x, hit.resource.z, 'act');
      return;
    }
    gathering.stop();
    const { path, reached } = world.grid.findPath(player.position, hit.point);
    player.follow(path);
    const end = reached ? hit.point : path.at(-1);
    if (end) marker.show(end.x, end.z);
  },
});

function resize() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio, maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  postfx?.setSize(width, height, pixelRatio);
  view.resize(width, height);
}
new ResizeObserver(resize).observe(container);
window.addEventListener('resize', resize);
resize();
installTestHook({ world, player, camera: view.camera, canvas: renderer.domElement });

ui.log('Welcome to Scapr! Tap the street to walk.', 'good');
ui.log('Tap a tree to chop it, or a rock to mine it.');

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
  postfx.dispose();
  postfx = null;
  world.scene.fog.color.copy(fogColor(false));
}

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, elapsed);
  last = now;
  watchFrameRate(elapsed);
  player.update(dt);
  world.update(dt, player.position);
  gathering.update(dt);
  marker.update(dt);
  view.update(dt);
  world.fadeOccluders(dt, view.camera, player.position);
  if (postfx) postfx.render();
  else renderer.render(world.scene, view.camera);
});
