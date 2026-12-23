// QA hooks: lets automated tests move around, find tappable things on screen,
// read game state and exercise all open-world city systems.
import * as THREE from 'three';
import { DISTRICTS, FISHING_LOCATIONS, BANK, EXCHANGE } from './world/districts.js';
import { GROUND, LANDMARK_EXAMINE, NODE_EXAMINE, NPC_EXAMINE } from './examine.js';
import { NODE_TYPES, successChance } from './gather/nodes.js';
import { SKILLS, MAX_TOTAL_LEVEL } from './skills.js';
import { SLOTS } from './inventory.js';
import { ITEMS } from './items.js';
import { history, log } from './messages.js';
import { DIALOGS } from './dialog/trees.js';
import { defaultDrawDistance, getDrawDistance, setDrawDistance } from './settings.js';

const PERF_SPOTS = [
  ['plaza', 4, 5], ['junction', -6, -3], ['harbor', 12, 31], ['pier', 8, 46], ['park', 36, 6],
  ['suburbs', 74, -22], ['westside', -46, -36], ['industrial', -68, 8], ['quarry', -40, 15], ['market', -6, -33],
  ['greyreach', -36, -84], ['cinderyard', -146, 20],
];

export function installTestHook({
  world, player, camera, canvas, renderer, screens, ui, zones, teleport, walkTo,
  gather, gathering, lifecycle, skills, inventory, bank, menu, interactions, view, minimap,
  npcs, dialog, talk, quests, bankPanel, openBank, exchangePanel, openExchange,
  economy, vehicles, police, jobs, pedestrians, cityPanel, openCity,
  membership, membersPanel, openMembers, input, effects,
  fps, setShowFps, settings, resetSave, hasBloom,
}) {
  const point = new THREE.Vector3();
  const nextFrames = (n) => new Promise((resolve) => {
    const step = () => (n-- > 0 ? requestAnimationFrame(step) : resolve());
    step();
  });
  const distance = (n) => Math.hypot(n.x - player.position.x, n.z - player.position.z);
  const byId = (id) => world.spots.list.find((s) => s.id === id);

  function project(x, y, z) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    point.set(x, y, z).project(camera);
    if (Math.abs(point.x) >= 1 || Math.abs(point.y) >= 1 || Math.abs(point.z) >= 1) return null;
    const sx = rect.left + ((point.x + 1) / 2) * rect.width;
    const sy = rect.top + ((1 - point.y) / 2) * rect.height;
    if (document.elementFromPoint(sx, sy) !== canvas) return null;
    return { x: sx, y: sy, ndc: new THREE.Vector2(point.x, point.y) };
  }

  function firstOnScreen(nodes) {
    for (const node of [...nodes].sort((a, b) => distance(a) - distance(b))) {
      const entity = world.entities.get(node.id);
      const { x, y, z } = entity.position;
      const at = project(x, y, z);
      const hit = at && world.pick(at.ndc, camera);
      const front = node.depleted ? hit?.entities[0] : hit?.primary;
      if (front === entity) return { x: at.x, y: at.y, id: node.id };
    }
    return null;
  }

  function screenOfEntity(entity) {
    const samples = [entity.position];
    const steps = [0.5, 0.2, 0.8, 0.05, 0.95];
    entity.hits.forEach(({ userData: { box } }) => {
      if (!box) return;
      const mix = (axis, t) => box.min[axis] + (box.max[axis] - box.min[axis]) * t;
      for (const ty of [1, 0.5, 0.2]) {
        for (const tx of steps) for (const tz of steps) samples.push({ x: mix('x', tx), y: mix('y', ty), z: mix('z', tz) });
      }
    });
    for (const { x, y, z } of samples) {
      const at = project(x, y, z);
      if (at && world.pick(at.ndc, camera)?.entities.includes(entity)) return { x: at.x, y: at.y, id: entity.id };
    }
    return null;
  }

  const describe = (e) => e && {
    id: e.id, kind: e.kind, name: e.name, examine: e.examine, defaultAction: e.defaultAction,
    actions: e.actions.map(({ id, verb }) => ({ id, verb, label: `${verb} ${e.name}` })),
    position: { ...e.position }, approach: e.approach && { ...e.approach },
  };

  function pickAt(x, y) {
    const rect = canvas.getBoundingClientRect();
    camera.updateMatrixWorld();
    const ndc = new THREE.Vector2(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
    const hit = world.pick(ndc, camera);
    return hit && { entities: hit.entities.map((e) => e.id), primary: hit.primary?.id ?? null, point: hit.point };
  }

  function screenOf(kind) {
    const exact = byId(kind);
    if (exact) return firstOnScreen([exact]);
    const entity = world.entities.get(kind);
    if (entity) return screenOfEntity(entity);
    const outer = kind.startsWith('spot:');
    const key = kind.replace(/^spot:/, '');
    return firstOnScreen(world.spots.list.filter((s) => !s.depleted
      && (s.type === key || (!NODE_TYPES[key] && s.def.group === key))
      && !(outer && s.district === 'downtown')));
  }

  const plain = ({ id, type, def, district, x, z, stand, depleted, timer }) => ({
    id, type, group: def.group, skill: def.skill, level: def.level, xp: def.xp, item: def.item,
    district, x, z, stand, depleted, respawnIn: depleted ? timer : 0,
  });

  window.__scapr = {
    screenOf,
    screens,
    screenAt(x, z, y = 0) {
      const at = project(x, y, z);
      return at && { x: at.x, y: at.y };
    },
    teleport,

    // ---- city open-world systems
    economy,
    vehicles,
    police,
    jobs,
    pedestrians,
    openCity,
    closeCity: cityPanel.close,
    get cityOpen() { return cityPanel.isOpen; },
    membership,
    openMembers,
    closeMembers: membersPanel?.close,
    get membersOpen() { return Boolean(membersPanel?.isOpen); },
    get totalLevel() { return skills.total(); },
    get maxTotalLevel() { return MAX_TOTAL_LEVEL; },
    get totalXp() { return skills.totalXp(); },
    get cash() { return economy.cash; },
    get heat() { return { ...police.state }; },
    get driving() { return vehicles.isDriving(); },
    get activeCar() {
      const c = vehicles.getActive();
      return c && { id: c.id, name: c.name, kind: c.spec.kind, source: c.source, x: c.x, z: c.z, speed: c.speed };
    },
    get carsList() {
      return vehicles.getAllVehicles().map((c) => ({
        id: c.id, name: c.name, kind: c.spec.kind, source: c.source,
        occupied: c.occupied, aiDriven: c.aiDriven, available: c.available, x: c.x, z: c.z,
      }));
    },
    get fleeingNpcs() { return pedestrians.getFleeing(); },
    enterNearestCar: () => vehicles.enterNearest(),
    exitCar: () => vehicles.exit(),
    requestExitCar: () => vehicles.requestExit(),
    get stopping() { return vehicles.isStopping(); },
    /** Is the floating thumb stick up, and which way is the player being steered? */
    get stick() { return { visible: input.stickVisible, value: input.stick && { ...input.stick } }; },
    get particles() { return effects.live; },

    // ---- minimap and compass
    minimapPoint: (x, z) => minimap.pointOf(x, z),
    minimapWorld: (x, y) => minimap.worldAt(x, y),
    get minimap() { return minimap.state; },
    minimapImage: minimap.mapImage,
    get cameraYaw() { return view.yaw; },
    rotateCamera(radians, { snap = true } = {}) {
      view.twist(radians);
      if (snap) view.snap();
      minimap.refresh();
    },
    faceNorth({ snap = true } = {}) {
      view.reset(0);
      if (snap) view.snap();
      minimap.refresh();
    },

    walkTo: (x, z) => walkTo({ x, z }),
    walkable: (x, z) => world.grid.walkableAt(x, z),
    reachable: (x, z) => world.grid.findPath(player.position, { x, z }).reached,
    get player() {
      const { x, y, z } = player.position;
      return { x, y, z, moving: player.moving, action: player.action };
    },
    get district() { return zones.current?.id ?? null; },
    districts: DISTRICTS,
    landmarks: { bank: BANK, exchange: EXCHANGE },

    get entities() { return world.entities.list.map(describe); },
    entity: (id) => describe(world.entities.get(id)),
    pickAt,
    openContextMenuAt(target, { touch = false } = {}) {
      const opened = typeof target === 'string'
        ? interactions.contextFor(target, touch)
        : interactions.context(target.x, target.y, target.touch ?? touch);
      return opened ? menu.state : null;
    },
    get contextMenu() { return menu.state; },
    chooseOption(key) {
      return menu.choose(typeof key === 'number' ? key : menu.state.options.findIndex((o) => o.label === key));
    },
    closeContextMenu: menu.close,
    examine(id) {
      const entity = world.entities.get(id);
      if (entity) interactions.examine(entity);
      return Boolean(entity);
    },
    examineText: { nodes: NODE_EXAMINE, landmarks: LANDMARK_EXAMINE, ground: GROUND, npcs: NPC_EXAMINE },

    get nodes() { return world.spots.list.map(plain); },
    get spots() { return world.spots.list.map(plain); },
    get fishingSpots() { return world.spots.fishing.map(plain); },
    fishingLocations: FISHING_LOCATIONS,
    nodeTypes: NODE_TYPES,
    successChance: (type, level) => successChance(NODE_TYPES[type], level),
    interact(id) {
      const node = byId(id);
      if (node) gather(node);
      return Boolean(node);
    },
    get gathering() { return gathering.active?.id ?? null; },
    stopGathering: gathering.stop,
    depleteNode(id) {
      const node = byId(id);
      return Boolean(node) && lifecycle.deplete(node);
    },
    respawnNode(id) {
      const node = byId(id);
      return Boolean(node) && lifecycle.respawn(node);
    },
    setDepleted(id, value = true) {
      const node = byId(id);
      if (!node) return false;
      if (value) lifecycle.deplete(node);
      else lifecycle.respawn(node);
      return true;
    },
    get fastRespawn() { return lifecycle.fast; },
    set fastRespawn(value) { lifecycle.fast = value; },

    items: ITEMS,
    get bag() {
      return { size: SLOTS, count: inventory.count(), slots: inventory.slots.map((s) => s && { ...s }) };
    },
    give: (itemId, n = 1) => inventory.add(itemId, n),
    clearBag: inventory.clear,
    get bank() { return { ...bank.items }; },
    bankAdjust: bank.adjust,
    bankDeposit: (itemId, n = 1) => bank.deposit(itemId, n),
    bankWithdraw: (itemId, n = 1) => bank.withdraw(itemId, n),
    bankDepositAll: bank.depositAll,
    clearBank() {
      for (const id of Object.keys(bank.items)) bank.adjust(id, -bank.countOf(id));
    },
    openBank() {
      openBank();
      return bankPanel.state;
    },
    closeBank: bankPanel.close,
    get bankPanel() { return bankPanel.state; },
    setBankQuantity: bankPanel.setQuantity,
    openExchange,
    closeExchange: exchangePanel.close,
    get exchangeOpen() { return exchangePanel.isOpen; },

    get npcs() {
      return npcs.list.map((n) => ({
        id: n.id, name: n.name, district: n.def.district, x: n.position.x, z: n.position.z,
        home: { ...n.home }, radius: n.def.radius, moving: n.moving, talking: n.talking, held: n.held,
        loaded: Boolean(n.character), visible: n.root.visible, inView: n.inView,
      }));
    },
    freezeNPCs: npcs.freeze,
    talkTo(id, { instant = false } = {}) {
      const npc = npcs.get(id);
      if (!npc || screens.state !== 'game') return false;
      if (!instant) return talk(npc);
      const { x, z } = npc.position;
      const beside = [[0, 1.3], [1.3, 0], [-1.3, 0], [1, 1], [-1, 1], [0, -1.3]]
        .map(([dx, dz]) => ({ x: x + dx, z: z + dz }))
        .find((p) => world.grid.walkableAt(p.x, p.z)) ?? { x, z };
      teleport(beside.x, beside.z);
      player.face(x, z);
      dialog.open(npc, DIALOGS[npc.id]);
      return true;
    },
    get dialog() { return dialog.state; },
    dialogContinue: dialog.advance,
    dialogChoose(key) {
      return dialog.choose(typeof key === 'number' ? key : dialog.state.choices.indexOf(key));
    },
    closeDialog: dialog.close,

    get quests() {
      return Object.fromEntries(quests.list.filter((q) => !q.locked).map((q) => [q.id, {
        name: q.name, status: quests.status(q.id), progress: quests.progress(q.id), need: q.need.qty, ready: quests.ready(q.id),
      }]));
    },
    startQuest: quests.start,
    completeQuest: quests.complete,
    resetQuests: quests.reset,
    showQuest(id) {
      ui.openPanel('quests');
      ui.questList.expand(id);
    },
    get skills() { return Object.fromEntries(SKILLS.map((s) => [s.id, skills.get(s.id)])); },
    setLevel: skills.setLevel,
    get log() { return history.map((m) => m.text); },
    get messages() { return history.map((m) => ({ ...m })); },
    addMessage: log,

    get drawDistance() { return getDrawDistance(); },
    setDrawDistance,
    openPanel: ui.openPanel,
    closePanels: ui.closePanels,
    showBanner: ui.showBanner,
    get stats() {
      return {
        calls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        chunksVisible: world.culler.visible,
        chunks: world.culler.total,
      };
    },
    frameCost() {
      const { info } = renderer;
      info.autoReset = false;
      info.reset();
      renderer.render(world.scene, camera);
      const cost = { calls: info.render.calls, triangles: info.render.triangles };
      info.autoReset = true;
      return cost;
    },
    async perfReport() {
      if (screens.state !== 'game') return null;
      const home = { x: player.position.x, z: player.position.z };
      const worst = { calls: 0, triangles: 0, totalCalls: 0, totalTriangles: 0 };
      const spots = [];
      for (const [name, x, z] of PERF_SPOTS) {
        teleport(x, z);
        const here = { name, calls: 0, triangles: 0, totalCalls: 0, totalTriangles: 0 };
        for (let turn = 0; turn < 4; turn++) {
          view.twist(Math.PI / 2);
          view.snap();
          await nextFrames(3);
          const { calls, triangles } = window.__scapr.stats;
          const total = window.__scapr.frameCost();
          const seen = { calls, triangles, totalCalls: total.calls, totalTriangles: total.triangles };
          for (const key in seen) {
            here[key] = Math.max(here[key], seen[key]);
            worst[key] = Math.max(worst[key], seen[key]);
          }
        }
        spots.push(here);
      }
      teleport(home.x, home.z);
      return { drawDistance: getDrawDistance(), worst, spots };
    },

    openSettings: () => ui.openPanel('settings'),
    defaultDrawDistance,
    get fps() { return fps.value; },
    get fpsShown() { return fps.visible; },
    setShowFps,
    get settings() { return { ...settings, drawDistance: getDrawDistance() }; },
    get graphics() {
      return {
        pixelRatio: renderer.getPixelRatio(), bloom: hasBloom(), shadowMapSize: world.shadowSize,
        shadowCenter: world.shadowCenter, fountainActive: world.fountainActive,
      };
    },
    resetSave,
  };
}
