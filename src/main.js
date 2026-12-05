import * as THREE from 'three';
import './style.css';
import { createWorld } from './world/index.js';
import { EXPOSURE, fogColor } from './world/sky.js';
import { createPostFX } from './postfx.js';
import { createPlayer } from './player.js';
import { createFollowCamera } from './camera.js';
import { createInput } from './input.js';
import { createContextMenu } from './contextMenu.js';
import { createInteractions } from './interactions.js';
import { createSkills } from './skills.js';
import { createInventory } from './inventory.js';
import { createBank } from './bank.js';
import { createBankPanel } from './bankPanel.js';
import { createExchangePanel, EXCHANGE_NOTICE } from './exchangePanel.js';
import { createNPCs } from './npc/system.js';
import { createDialog } from './dialog/box.js';
import { DIALOGS } from './dialog/trees.js';
import { createQuests } from './quests/system.js';
import { createGathering } from './gather/system.js';
import { createLifecycle } from './gather/lifecycle.js';
import { log } from './messages.js';
import { createMarker } from './marker.js';
import { createUI } from './ui.js';
import { createMinimap } from './minimap.js';
import { createScreens } from './screens.js';
import { DEFAULT_APPEARANCE, loadCharacter, loadSettings, saveSettings } from './character.js';
import { SAVE_KEYS, erase } from './storage.js';
import { createSettingsPanel } from './settingsPanel.js';
import { createFpsCounter } from './fps.js';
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
const bank = createBank(inventory);
const quests = createQuests({ inventory, skills });
const ui = createUI(hud, { skills, inventory, quests, onHome: () => screens.show('home') });
ui.setPlayerName(appearance.name);
quests.onAnnounce((title, name, reward) => {
  ui.showBanner(title, name);
  if (reward) ui.toast(reward, 'good');
});

const projected = new THREE.Vector3();
const screenSize = { width: 1, height: 1 }; // CSS px, kept by resize()
const onScreen = { x: 0, y: 0, visible: false }; // reused: toScreen runs every frame
/** CSS-pixel position of a world point, as seen by the camera. Returns a shared object. */
function toScreen(x, y, z) {
  projected.set(x, y, z).project(view.camera);
  onScreen.x = ((projected.x + 1) / 2) * screenSize.width;
  onScreen.y = ((1 - projected.y) / 2) * screenSize.height;
  onScreen.visible = Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1 && Math.abs(projected.z) < 1; // false behind the camera
  return onScreen;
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

const lifecycle = createLifecycle(world.spots);
const gathering = createGathering({ player, grid: world.grid, skills, inventory, lifecycle, ui, floatAt });

const zones = createZones((district) => ui.showBanner(district.name, district.subtitle));

function walkTo(target) {
  gathering.stop();
  const { path, reached } = world.grid.findPath(player.position, target);
  player.follow(path);
  const end = reached ? target : path.at(-1);
  if (end) marker.show(end.x, end.z);
  return reached;
}

/** Go and work a gathering node. */
function gather(node) {
  if (gathering.interact(node)) marker.show(node.x, node.z, 'act');
}

const menu = createContextMenu(hud);

// ---- townsfolk, conversations and the bigger windows

const npcs = createNPCs({ world, player, marker });
const dialog = createDialog(hud, {
  player,
  npcs,
  context: {
    quests,
    inventory,
    get player() { return appearance.name; },
    openBank: () => openBank(),
  },
  onOpen: clearScreen,
});
const bankPanel = createBankPanel(hud, { bank, inventory, onOpen: clearScreen });
const exchangePanel = createExchangePanel(hud, { market: ui.market, onOpen: clearScreen });

/** Put away whatever would sit under, or fight with, a conversation or window. */
function clearScreen() {
  menu.close();
  gathering.stop();
  ui.closePanels();
}

function closeOverlays() {
  dialog.close();
  bankPanel.close();
  exchangePanel.close();
}

function openBank() {
  closeOverlays();
  player.follow([]); // walking off is what shuts it again
  bankPanel.open();
}

function openExchange() {
  closeOverlays();
  log(EXCHANGE_NOTICE);
  exchangePanel.open();
}

/** Walk up to an NPC, who waits, then call `arrived`. */
function visit(npc, arrived) {
  closeOverlays();
  gathering.stop();
  return npcs.visit(npc, arrived);
}

const talk = (npc) => visit(npc, () => dialog.open(npc, DIALOGS[npc.id]));
npcs.register({ talk, bank: (npc) => visit(npc, openBank) });

const interactions = createInteractions({
  world, camera: view.camera, canvas: renderer.domElement, player, ui, menu, marker, walkTo, gather, gathering,
  openBank, openExchange,
});

createInput(renderer.domElement, {
  enabled: () => screens.state === 'game',
  onRotate: view.rotate,
  onTwist: view.twist,
  onZoom: view.zoom,
  onPress: menu.close,
  // A tap outside a conversation only ends it; dragging the camera leaves it be.
  onTap(x, y) {
    if (!dialog.close()) interactions.tap(x, y);
  },
  onContext(x, y, touch) {
    dialog.close();
    interactions.context(x, y, touch);
  },
});

const minimap = createMinimap(ui.corner, {
  world,
  player,
  view,
  onPress() {
    dialog.close();
    return menu.close();
  },
  onWalk: (x, z) => walkTo(world.grid.nearestWalkable(x, z)),
  onNorth: () => {
    menu.close();
    view.reset(0);
  },
});

function teleport(x, z) {
  menu.close();
  closeOverlays();
  gathering.stop();
  const spot = world.grid.nearestWalkable(x, z);
  player.warp(spot.x, spot.z);
  marker.hide();
  view.snap();
  world.culler.refresh();
  world.update(0, player.position);
  zones.reset();
  zones.update(player.position);
  minimap.refresh();
  return spot;
}

const lowQuality = () => settings.quality === 'low';

function resize() {
  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const pixelRatio = Math.min(window.devicePixelRatio, lowQuality() ? 1 : maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  screenSize.width = width;
  screenSize.height = height;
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
  settingsPanel.render();
}

// ---- the Settings panel and the FPS counter

const fps = createFpsCounter(ui.topbar);
fps.show(settings.showFps);

function setShowFps(value) {
  settings.showFps = Boolean(value);
  saveSettings(settings);
  fps.show(settings.showFps);
  settingsPanel.render();
}

function qualityNote() {
  const ratio = Number(renderer.getPixelRatio().toFixed(2));
  const bloom = postfx ? 'on' : touchDevice ? 'off on touch screens' : 'off';
  return `${lowQuality() ? 'Low' : 'High'}: pixel ratio ${ratio}, bloom ${bloom}, shadow map ${world.shadowSize}. `
    + 'Change it from Home, under Settings.';
}

/** Erase the save and start over. Display settings are kept. */
function resetSave() {
  erase(SAVE_KEYS);
  location.reload();
}

const settingsPanel = createSettingsPanel(ui.settingsPanel, {
  getShowFps: () => settings.showFps,
  setShowFps,
  qualityNote,
  onReset: resetSave,
});
ui.onPanelClose('settings', settingsPanel.disarm);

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
    menu.close();
    closeOverlays();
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
  log('Welcome to Scaper! Tap the street to walk.', 'good');
  log('Tap a tree, a rock or a fishing spot to gather.');
  log(touchDevice ? 'Press and hold anything for more options.' : 'Right-click anything for more options.');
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
installTestHook({
  world, player, camera: view.camera, canvas: renderer.domElement, renderer, screens, ui, zones, teleport, walkTo,
  gather, gathering, lifecycle, skills, inventory, bank, menu, interactions, view, minimap,
  npcs, dialog, talk, quests, bankPanel, openBank, exchangePanel, openExchange,
  fps, setShowFps, settings, resetSave, hasBloom: () => Boolean(postfx),
});

let last = performance.now();
renderer.setAnimationLoop((now) => {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, elapsed);
  last = now;
  const { state } = screens;
  if (state === 'creator') return; // it covers the scene and draws its own preview
  const playing = state === 'game';
  watchFrameRate(elapsed);
  fps.tick(elapsed);
  player.update(dt);
  world.update(dt, player.position, playing ? player.position : view.plaza);
  lifecycle.update(dt);
  npcs.update(dt, playing ? player.position : view.plaza, view.camera);
  if (playing) {
    dialog.update();
    if (player.moving) bankPanel.close(); // walked away from the counter
    gathering.update(dt);
    marker.update(dt);
    zones.update(player.position);
    view.update(dt);
    minimap.update(dt);
  } else {
    view.orbit(dt);
  }
  world.fadeOccluders(dt, view.camera, playing ? player.position : view.plaza);
  if (postfx) postfx.render();
  else renderer.render(world.scene, view.camera);
  if (playing) placeNameplate();
});
