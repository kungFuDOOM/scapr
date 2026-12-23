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
import { createSkills, SKILL_BY_ID, resolveSkillId } from './skills.js';
import { createMembershipGate } from './membership/gate.js';
import { createMembersPanel } from './membersPanel.js';
import { createInventory } from './inventory.js';
import { createBank } from './bank.js';
import { createBankPanel } from './bankPanel.js';
import { createExchangePanel, EXCHANGE_NOTICE } from './exchangePanel.js';
import { createCityPanel } from './cityPanel.js';
import { createEconomy } from './economy.js';
import { createAudio } from './audio.js';
import { createVehicles } from './vehicles/system.js';
import { createPedestrians } from './world/pedestrians.js';
import { createPolice } from './police/system.js';
import { createJobs } from './jobs/system.js';
import { createNPCs } from './npc/system.js';
import { createDialog } from './dialog/box.js';
import { DIALOGS } from './dialog/trees.js';
import { createQuests } from './quests/system.js';
import { createGathering } from './gather/system.js';
import { createLifecycle } from './gather/lifecycle.js';
import { log } from './messages.js';
import { createMarker } from './marker.js';
import { createEffects } from './effects.js';
import { createQuestMarks } from './questMarks.js';
import { stickToWorld } from './movement.js';
import { createUI } from './ui.js';
import { createMinimap } from './minimap.js';
import { createScreens } from './screens.js';
import { DEFAULT_APPEARANCE, loadCharacter, saveCharacter, loadSettings, saveSettings } from './character.js';
import { SAVE_KEYS, erase } from './storage.js';
import { createSettingsPanel } from './settingsPanel.js';
import { createFpsCounter } from './fps.js';
import { SPAWN } from './world/layout.js';
import { createZones } from './zones.js';
import { installTestHook } from './testhook.js';

const OFF_ROAD = new Set(['greyreach', 'cinderyard', 'saltreach', 'quarry']); // where feet and tyres raise dust

const container = document.getElementById('game');
const hud = document.getElementById('hud');

// Probe software WebGL (e.g. SwiftShader/headless) BEFORE creating the main context
// so we disable MSAA & heavy shadows and keep frame budgets smooth everywhere.
function detectSoftwareGl() {
  // ?hq=1 forces the full look, for screenshots on machines without a GPU.
  if (new URLSearchParams(location.search).get('hq') === '1') return false;
  if (navigator.webdriver) return true;
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return false;
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    return /SwiftShader|llvmpipe|Software|Basic Render|Warp|Mesa/i.test(name);
  } catch {
    return false;
  }
}

const isSoftwareGl = detectSoftwareGl();

function createRenderer() {
  try {
    return new THREE.WebGLRenderer({ antialias: !isSoftwareGl, powerPreference: 'high-performance' });
  } catch (error) {
    const message = document.createElement('p');
    message.className = 'fatal';
    message.textContent = 'Scaper needs WebGL. Try another browser or enable hardware acceleration.';
    container.append(message);
    throw error;
  }
}

const params = new URLSearchParams(location.search);
const touchDevice = window.matchMedia('(pointer: coarse)').matches;

const renderer = createRenderer();
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = EXPOSURE;
renderer.shadowMap.enabled = !isSoftwareGl;
renderer.shadowMap.type = touchDevice || isSoftwareGl ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
container.append(renderer.domElement);
const bloomParam = params.get('bloom');
const wantBloom = bloomParam === '1' && !isSoftwareGl;
const maxPixelRatio = isSoftwareGl ? 0.65 : touchDevice ? 1.75 : 2;
const shadowSize = isSoftwareGl ? 512 : touchDevice ? 1024 : 2048;

const settings = loadSettings();
let appearance = loadCharacter() ?? { ...DEFAULT_APPEARANCE };
const audio = createAudio({ enabled: settings.sound });
const economy = createEconomy();

const world = createWorld({
  renderer,
  shadowSize,
  textureSize: isSoftwareGl ? 1024 : touchDevice ? 1536 : 2048,
  postProcessed: wantBloom,
});
const player = createPlayer(world.grid, world.materials, SPAWN, appearance);
const marker = createMarker();
const pedestrians = createPedestrians();
const effects = createEffects();
world.scene.add(player.object, marker.object, pedestrians.group, effects.object);

// Restore equipped streetwear accessory if owned
if (economy.equippedAccessory) {
  player.setAccessory(economy.equippedAccessory, economy.accessoryColor);
}

const view = createFollowCamera(player.position, {
  blockedAt: (x, z) => !world.grid.walkableAt(x, z),
});
let postfx = null;
let bloomTooSlow = false;
const membership = createMembershipGate();
const skills = createSkills({ isMember: () => membership.isMember });
const inventory = createInventory();
const bank = createBank(inventory);
const quests = createQuests({
  inventory, skills, onXp: (skill, xp) => grantSkillXp(skill, xp), onCash: economy.addCash,
});
// Quests used to pay in coins that nothing took; turn any left over into cash.
const oldCoins = inventory.countOf('coins');
if (oldCoins) economy.addCash(inventory.take('coins', oldCoins));

let ui;
let vehicles;
let police;
let jobs;
let cityPanel;
let exchangePanel;
let membersPanel;
let screens = null;

const projected = new THREE.Vector3();
const screenSize = { width: 1, height: 1 };
const onScreen = { x: 0, y: 0, visible: false };
function toScreen(x, y, z) {
  projected.set(x, y, z).project(view.camera);
  onScreen.x = ((projected.x + 1) / 2) * screenSize.width;
  onScreen.y = ((1 - projected.y) / 2) * screenSize.height;
  onScreen.visible = Math.abs(projected.x) < 1.1 && Math.abs(projected.y) < 1.1 && Math.abs(projected.z) < 1;
  return onScreen;
}

function floatAt(spot, text, kind, skillIcon) {
  const { x, y } = toScreen(spot.x, 2.6, spot.z);
  ui.floatText(text, x, y, kind, skillIcon);
}

/**
 * The one way XP is earned: floating text at `spot` (the player by default), and
 * on a new level the fanfare, the banner and the burst.
 */
function grantSkillXp(rawSkillId, amount, spot = player.position) {
  const skillId = resolveSkillId(rawSkillId);
  if (!skillId || !(amount > 0)) return;
  if (skills.isLocked(skillId)) return;
  const newLevel = skills.addXp(skillId, amount);
  const meta = SKILL_BY_ID[skillId];
  floatAt(spot, `+${amount} ${meta?.name ?? skillId}`, '', skillId);
  if (newLevel) {
    audio.play('level');
    const { x, y, z } = player.position;
    effects.burst('level', x, y + 1.5, z);
    floatAt(player.position, `${meta?.name ?? skillId} Lv.${newLevel}!`, 'level', skillId);
    ui.showBanner('Level Up!', `${meta?.name ?? skillId} reached level ${newLevel}`);
    log(`Level up! Your ${meta?.name ?? skillId} is now level ${newLevel}.`, 'good');
  }
}

const STRIKE_FX = { tree: ['wood', 'chop'], rock: ['stone', 'mine'], fishing: ['splash', 'splash'] };
/** Chips, sparks or ripples at a node as each swing lands; `gained` on a success. */
function strikeFx(node, gained) {
  const [burst, sound] = STRIKE_FX[node.def.group];
  if (gained) {
    audio.play('gain');
    return;
  }
  const { x, z } = node;
  const fishing = node.def.group === 'fishing';
  const reach = fishing ? 0 : 0.45;
  const away = Math.hypot(player.position.x - x, player.position.z - z) || 1;
  effects.burst(
    burst,
    x + ((player.position.x - x) / away) * reach,
    fishing ? 0.02 : player.position.y + 0.95,
    z + ((player.position.z - z) / away) * reach,
    { strength: fishing ? 0.5 : 1 },
  );
  audio.play(sound);
}

// Passive Strength & Hitpoints XP while jogging across the city
let walkDistAccum = 0;
let dustAccum = 0;
player.onWalkDistance((dist) => {
  dustAccum += dist;
  if (dustAccum > 1.5) {
    dustAccum = 0;
    const { x, y, z } = player.position;
    if (OFF_ROAD.has(zones.current?.id)) effects.burst('dust', x, y + 0.06, z, { strength: 0.6 });
  }
  walkDistAccum += dist;
  if (walkDistAccum >= 18) {
    walkDistAccum = 0;
    grantSkillXp('strength', 10);
    grantSkillXp('hitpoints', 4);
  }
});

ui = createUI(hud, {
  skills,
  inventory,
  quests,
  economy,
  membership,
  onHome: () => screens.show('home'),
  onOpenCity: (tab) => openCity(tab),
  onOpenExchange: () => openExchange(),
  onOpenMembers: (reason) => openMembers(reason),
  onUseItem: (id) => jobs.useItem(id),
  onCancelJob: () => jobs.cancelJob(),
  onDriveToggle: () => vehicles.enterNearest(),
  onDriveControl: (key, down) => vehicles.setControl(key, down),
  onHorn: () => vehicles.honk(),
});
ui.setPlayerName(appearance.name);
membership.onChange(() => {
  ui.refreshSkills();
  cityPanel?.refresh?.();
});
quests.onAnnounce((title, name, reward) => {
  ui.showBanner(title, name);
  if (reward) ui.toast(reward, 'good');
});

function placeNameplate() {
  if (vehicles.isDriving()) {
    ui.placeNameplate(null);
    return;
  }
  view.camera.updateMatrixWorld();
  const { x, y, z } = player.position;
  const spot = toScreen(x, y + player.height + 0.22, z);
  ui.placeNameplate(spot.visible ? spot : null);
}

const lifecycle = createLifecycle(world.spots);
const gathering = createGathering({
  player, grid: world.grid, skills, inventory, lifecycle, ui, onXp: grantSkillXp, onStrike: strikeFx,
});
const zones = createZones((district) => ui.showBanner(district.name, district.subtitle));

vehicles = createVehicles({
  world,
  player,
  economy,
  skills,
  pedestrians,
  getFocusBonus: () => jobs?.hasBuff?.('steady_wheel'),
  isBlocked: () => modalOpen(),
  onEnter(car) {
    hud.classList.add('driving');
    gathering.stop();
    view.setDriveMode(true);
    audio.play('engine');
    const touchPlay = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    log(touchPlay
      ? `Entered ${car.name}. Pedals to drive, Drift to slide. Get out brakes to a stop first.`
      : `Entered ${car.name}. WASD or the pedals to drive, Space to drift, E or F to get out.`, 'good');
  },
  onStopping() {
    audio.play('brake');
  },
  onExit(car) {
    hud.classList.remove('driving');
    view.setDriveMode(false);
    audio.motor(null);
    audio.play('door');
    log(`Stepped out of ${car.name}.`);
  },
  onSteal({ car, heatDelta, message }) {
    hud.classList.add('driving');
    police.addHeat(heatDelta, `Took ${car.name}`);
    audio.play('siren');
    if (message) {
      log(message, 'warn');
      ui.toast(message, 'warn');
    }
  },
  onDriveProgress(_dist, drifted) {
    grantSkillXp('focus', drifted ? 18 : 10);
  },
  onHorn({ isPolice } = {}) {
    audio.play(isPolice ? 'siren' : 'horn');
  },
  onBump() {
    audio.play('bump');
  },
});
world.scene.add(vehicles.group);
player.setObstacles(vehicles.blocksWalker);

police = createPolice({
  world,
  economy,
  player,
  vehicles,
  onChange(state) {
    ui.setHeat(state);
  },
  onEvaded(prevStars) {
    audio.play('success');
    grantSkillXp('defence', 25 * prevStars);
    grantSkillXp('focus', 15 * prevStars);
    ui.showBanner('Heat Lost!', 'Metro Patrol called off the search');
    log('You shook Metro Patrol! Bonus Defence & Focus XP awarded.', 'good');
  },
  onBusted(fine) {
    audio.play('busted');
    ui.showBanner('Cited!', `Metro Patrol issued a $${fine} fine`);
    log(`Metro Patrol caught up — settled a $${fine} city citation and dropped you at Downtown Plaza.`, 'warn');
    view.snap();
  },
});
world.scene.add(police.group);
vehicles.attachPolice(police);

jobs = createJobs({
  economy,
  skills,
  inventory,
  police,
  pedestrians,
  player,
  vehicles,
  audio,
  membership,
  onXp: grantSkillXp,
  onNotify(msg, tone) {
    log(msg, tone);
    if (tone === 'good' || tone === 'warn') ui.toast(msg, tone);
  },
  onJobChange(job) {
    ui.setJob(job);
    minimap.refresh();
  },
  onFocusChange() {
    cityPanel?.refresh?.();
  },
  onRequireMember(reason) {
    openMembers(reason);
  },
  onWork: (text, progress, skill) => ui.setStatus(text, progress, skill),
  storeItem: (id, qty) => bank.adjust(id, qty),
});
world.scene.add(jobs.group);

function walkTo(target) {
  if (vehicles.isDriving()) return false;
  gathering.stop();
  const { path, reached } = world.grid.findPath(player.position, target);
  player.follow(path);
  const end = reached ? target : path.at(-1);
  if (end) marker.show(end.x, end.z);
  return reached;
}

function gather(node) {
  if (vehicles.isDriving()) vehicles.exit();
  if (gathering.interact(node)) marker.show(node.x, node.z, 'act');
}

const menu = createContextMenu(hud);

// ---- townsfolk, conversations and modals
const npcs = createNPCs({ world, player, marker });
const dialog = createDialog(hud, {
  player,
  npcs,
  context: {
    quests,
    inventory,
    get player() { return appearance.name; },
    openBank: () => openBank(),
    openCity: (tab) => openCity(tab),
    openExchange: () => openExchange(),
  },
  onOpen: clearScreen,
});
const questMarks = createQuestMarks({ quests, npcs });
world.scene.add(questMarks.object);
const bankPanel = createBankPanel(hud, { bank, inventory, onOpen: clearScreen });
exchangePanel = createExchangePanel(hud, {
  market: ui.market,
  economy,
  audio,
  onXp: grantSkillXp,
  onNotify(msg, tone) {
    log(msg, tone);
    ui.toast(msg, tone);
  },
  onOpen: clearScreen,
});
cityPanel = createCityPanel(hud, {
  economy,
  inventory,
  skills,
  vehicles,
  jobs,
  police,
  membership,
  audio,
  onApplyOutfit(outfit) {
    appearance = { ...appearance, shirt: outfit.shirt, pants: outfit.pants };
    saveCharacter(appearance);
    player.setAppearance(appearance);
    player.setAccessory(outfit.hat, outfit.hatColor);
  },
  onOpenMembers: (reason) => openMembers(reason),
  onXp: grantSkillXp,
  onNotify(msg, tone) {
    log(msg, tone);
    ui.toast(msg, tone);
  },
  onOpen() {
    ui.setCityOpen(true);
    clearScreen();
  },
  onClose() {
    ui.setCityOpen(false);
  },
});

membersPanel = createMembersPanel(hud, {
  membership,
  audio,
  onNotify(msg, tone) {
    log(msg, tone);
    ui.toast(msg, tone);
  },
  onOpen: clearScreen,
});

membership.recheckOnLoad();

function clearScreen() {
  menu.close();
  gathering.stop();
  ui.closePanels();
}

function closeOverlays() {
  dialog.close();
  bankPanel.close();
  exchangePanel.close();
  cityPanel.close();
  membersPanel.close();
}

/** Is a window over the game? Then the walk and drive keys belong to it. */
function modalOpen() {
  return bankPanel.isOpen || exchangePanel.isOpen || cityPanel.isOpen || membersPanel.isOpen;
}

function openBank() {
  closeOverlays();
  player.stop();
  bankPanel.open();
}

function openExchange() {
  closeOverlays();
  log(EXCHANGE_NOTICE);
  exchangePanel.open();
}

function openCity(tab = 'jobs') {
  closeOverlays();
  cityPanel.open(tab);
}

function openMembers(reason = '') {
  closeOverlays();
  membersPanel.open(reason);
}

function visit(npc, arrived) {
  if (vehicles.isDriving()) vehicles.exit();
  closeOverlays();
  gathering.stop();
  return npcs.visit(npc, arrived);
}

const talk = (npc) => visit(npc, () => dialog.open(npc, DIALOGS[npc.id]));
npcs.register({ talk, bank: (npc) => visit(npc, openBank) });

const interactions = createInteractions({
  world, camera: view.camera, canvas: renderer.domElement, player, ui, menu, marker, walkTo, gather, gathering,
  openBank, openExchange, openCity, vehicles, jobs, police, isDriving: vehicles.isDriving,
});

const input = createInput(renderer.domElement, {
  enabled: () => screens?.state === 'game',
  canWalk: () => !vehicles.isDriving() && !modalOpen(),
  root: hud,
  onRotate: view.rotate,
  onTwist: view.twist,
  onZoom: view.zoom,
  onPress: menu.close,
  onTap(x, y) {
    if (!dialog.close()) interactions.tap(x, y);
  },
  onContext(x, y, touch) {
    dialog.close();
    interactions.context(x, y, touch);
  },
  onHover(at) {
    pointer = at;
    if (!at) showHover(null);
  },
});

// What the mouse is over: a line of text by the pointer and a ring on the ground.
let pointer = null;
let hoverWait = 0;
function showHover(hit) {
  ui.setHover(hit, pointer);
  marker.hover(hit?.entity ?? null);
  renderer.domElement.style.cursor = hit ? 'pointer' : '';
}
function updateHover(dt) {
  if (!pointer) return;
  hoverWait -= dt;
  if (hoverWait > 0) return;
  hoverWait = 0.1;
  showHover(menu.state.open || modalOpen() ? null : interactions.hover(pointer.x, pointer.y));
}

const minimap = createMinimap(ui.corner, {
  world,
  player,
  view,
  getMarkers: () => ({
    cars: vehicles.getVehicles(),
    cruisers: police.getCruisers(),
    objective: jobs.getObjectivePos(),
  }),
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
  if (vehicles.isDriving()) vehicles.exit();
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
  const pixelRatio = Math.min(window.devicePixelRatio || 1, lowQuality() ? 1 : maxPixelRatio);
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(width, height, false);
  screenSize.width = width;
  screenSize.height = height;
  postfx?.setSize(width, height, pixelRatio);
  view.resize(width, height);
}

function applyQuality() {
  audio.setEnabled(settings.sound);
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
    menu.close();
    closeOverlays();
    gathering.stop();
    player.stop();
    input.reset();
    audio.motor(null);
    marker.hide();
    showHover(null);
    ui.closePanels();
    ui.hideBanner();
    ui.placeNameplate(null);
  }
  if (state !== 'game') return;
  view.arrive();
  if (welcomed) return;
  welcomed = true;
  log('Welcome to Scaper! Explore all 8 city districts, level 24 skills & build your empire.', 'good');
  log(touchDevice
    ? 'Drag on the left to walk, on the right to look around, or tap where you want to go.'
    : 'Walk with WASD or the arrow keys, or click where you want to go. Q and R turn the camera.');
  log(touchDevice
    ? 'Get in a car when the button appears. Press and hold anything for more options.'
    : 'Press E near any car to drive. Right-click anything for more options.');
}

screens = createScreens({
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

if (params.get('autostart') === '1') {
  screens.show('game');
}

installTestHook({
  world, player, camera: view.camera, canvas: renderer.domElement, renderer, screens, ui, zones, teleport, walkTo,
  gather, gathering, lifecycle, skills, inventory, bank, menu, interactions, view, minimap,
  npcs, dialog, talk, quests, bankPanel, openBank, exchangePanel, openExchange,
  economy, vehicles, police, jobs, pedestrians, cityPanel, openCity,
  membership, membersPanel, openMembers, input, effects, audio,
  fps, setShowFps, settings, resetSave, hasBloom: () => Boolean(postfx),
});

/** WASD, the arrows or the thumb stick, turned to face away from the camera. */
function walkByHand() {
  const { stick } = input;
  if (!stick) {
    if (player.steering) player.steerBy(0, 0);
    return;
  }
  if (!player.steering) {
    menu.close();
    gathering.stop();
    marker.hide();
  }
  const { x, z } = stickToWorld(stick, view.yaw);
  player.steerBy(x, z);
}

let tyreAccum = 0;
/** Engine note, dust off the road and smoke from sliding tyres. */
function driveFx(dt, car) {
  if (!car) return;
  const speed = Math.hypot(car.vx, car.vz);
  audio.motor(Math.min(1, speed / car.spec.maxSpeed));
  tyreAccum += dt * (car.drifting ? 14 : OFF_ROAD.has(zones.current?.id) && speed > 3 ? 7 : 0);
  if (tyreAccum < 1) return;
  tyreAccum = 0;
  const back = 0.95;
  const x = car.x - Math.sin(car.heading) * back;
  const z = car.z - Math.cos(car.heading) * back;
  effects.burst(car.drifting ? 'smoke' : 'dust', x, car.mesh.position.y + 0.12, z, { spread: 0.4 });
  if (car.drifting && Math.random() < 0.35) audio.play('skid');
}

let last = performance.now();
function frame(now) {
  const elapsed = Math.max(0, (now - last) / 1000);
  const dt = Math.min(0.1, elapsed);
  last = now;
  const { state } = screens;
  if (state === 'creator') return;
  const playing = state === 'game';
  watchFrameRate(elapsed);
  fps.tick(elapsed);

  let driveInfo = { driving: false, speedKmh: 0, honkPulse: 0, car: null };
  if (playing) {
    input.update(dt);
    driveInfo = vehicles.update(dt);
    if (driveInfo.driving) driveFx(dt, driveInfo.car);
    else {
      walkByHand();
      player.update(dt);
    }
    const evadeMult = jobs.hasBuff('ghost_signal') ? 1.35 : 1;
    police.update(dt, player.position, driveInfo.driving, driveInfo.car?.speed ?? 0, evadeMult);
    jobs.update(dt, player.position, driveInfo.driving);
    const activeJob = jobs.getActive();
    if (activeJob?.timer > 0) ui.setJob(activeJob);
    const near = !driveInfo.driving ? vehicles.getNearest(player.position, 4.8) : null;
    ui.setDriveState({
      driving: driveInfo.driving,
      stopping: Boolean(driveInfo.stopping),
      nearCar: Boolean(near),
      nearCarName: near?.name ?? '',
      speedKmh: driveInfo.speedKmh,
    });
    view.setDriveVelocity(
      driveInfo.driving ? (driveInfo.car?.vx ?? 0) : 0,
      driveInfo.driving ? (driveInfo.car?.vz ?? 0) : 0,
      driveInfo.driving ? (driveInfo.car?.heading ?? 0) : 0,
    );
  } else {
    player.update(dt);
    view.setDriveVelocity(0, 0);
  }

  const focus = playing ? player.position : view.plaza;
  world.update(dt, player.position, focus);
  if (playing) vehicles.resolveContacts();
  pedestrians.update(dt, focus, {
    carPos: driveInfo.driving ? driveInfo.car : null,
    carSpeed: driveInfo.car?.speed ?? 0,
    honkPulse: driveInfo.honkPulse,
    canWalk: (x, z) => world.grid.walkableAt(x, z),
  });
  effects.update(dt);
  questMarks.update(dt, focus);
  lifecycle.update(dt);
  npcs.update(dt, focus, view.camera);

  if (playing) {
    dialog.update();
    if (player.moving) bankPanel.close();
    gathering.update(dt);
    updateHover(dt);
    marker.update(dt);
    zones.update(player.position);
    view.update(dt);
    vehicles.revealDriver(view.camera);
    minimap.update(dt);
  } else {
    view.orbit(dt);
  }
  world.fadeOccluders(dt, view.camera, focus);
  if (postfx) postfx.render();
  else renderer.render(world.scene, view.camera);
  if (playing) placeNameplate();
}

if (isSoftwareGl) {
  const tick = (now) => {
    frame(now);
    setTimeout(() => requestAnimationFrame(tick), 160);
  };
  requestAnimationFrame(tick);
} else {
  renderer.setAnimationLoop(frame);
}
