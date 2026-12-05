import * as THREE from 'three';
import './style.css';
import { createWorld } from './world/index.js';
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
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
container.append(renderer.domElement);

const touchDevice = window.matchMedia('(pointer: coarse)').matches;
const world = createWorld({ shadowSize: touchDevice ? 1024 : 2048 });
const player = createPlayer(world.grid);
const marker = createMarker();
world.scene.add(player.object, marker.object);

const view = createFollowCamera(player.position);
const skills = createSkills();
const inventory = createInventory();
const ui = createUI(document.getElementById('hud'), { skills, inventory, onResetCamera: view.reset });

const projected = new THREE.Vector3();
function floatAt(spot, text, kind) {
  projected.set(spot.x, 2.4, spot.z).project(view.camera);
  const x = ((projected.x + 1) / 2) * container.clientWidth;
  const y = ((1 - projected.y) / 2) * container.clientHeight;
  ui.floatText(text, x, y, kind);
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
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
  view.resize(width, height);
}
new ResizeObserver(resize).observe(container);
window.addEventListener('resize', resize);
resize();
installTestHook({ world, player, camera: view.camera, canvas: renderer.domElement });

ui.log('Welcome to Scapr! Tap the ground to walk.', 'good');
ui.log('Tap a tree to chop it, or a rock to mine it.');

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  world.update(dt);
  player.update(dt);
  gathering.update(dt);
  marker.update(dt);
  const distance = view.update(dt);
  world.fadeOccluders(dt, view.camera, player.position);
  world.scene.fog.near = distance + 14;
  world.scene.fog.far = distance + 56;
  renderer.render(world.scene, view.camera);
});
