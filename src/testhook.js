// QA hooks: lets automated tests move around, find tappable things on screen,
// read game state and set it up.
import * as THREE from 'three';
import { DISTRICTS, FISHING_LOCATIONS, BANK, EXCHANGE } from './world/districts.js';
import { SPOT_AIM } from './world/spots.js';
import { NODE_TYPES, successChance } from './gather/nodes.js';
import { SKILLS } from './skills.js';
import { SLOTS } from './inventory.js';
import { ITEMS } from './items.js';
import { history, log } from './messages.js';
import { getDrawDistance, setDrawDistance } from './settings.js';

export function installTestHook({
  world, player, camera, canvas, renderer, screens, ui, zones, teleport, walkTo,
  gather, gathering, lifecycle, skills, inventory, bank,
}) {
  const point = new THREE.Vector3();
  const distance = (n) => Math.hypot(n.x - player.position.x, n.z - player.position.z);
  const byId = (id) => world.spots.list.find((s) => s.id === id);

  /** CSS-pixel position of a world point if it is on screen and not under the HUD. */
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
      const low = node.depleted && node.def.group !== 'fishing'; // stump or rubble
      const at = project(node.x, low ? 0.3 : SPOT_AIM[node.type], node.z);
      // Skip anything covered by something else in the world.
      if (at && world.pick(at.ndc, camera)?.spot === node) return { x: at.x, y: at.y, id: node.id };
    }
    return null;
  }

  /**
   * CSS-pixel position of the nearest tappable node, or null. Accepts a node id
   * (depleted or not), a node type ('tree', 'oak', 'pine', 'golden', 'stone',
   * 'copper', 'iron', 'silver', 'minnows', 'mackerel', 'tuna'), a group ('rock',
   * 'fishing') or 'spot:<type>' for one outside Downtown. 'tree' is a basic tree.
   */
  function screenOf(kind) {
    const exact = byId(kind);
    if (exact) return firstOnScreen([exact]);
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
    screens, // show('home' | 'creator' | 'game') and `state`
    /** CSS-pixel position of a ground point, or null if off screen. */
    screenAt(x, z, y = 0) {
      const at = project(x, y, z);
      return at && { x: at.x, y: at.y };
    },
    teleport,
    walkTo: (x, z) => walkTo({ x, z }),
    walkable: (x, z) => world.grid.walkableAt(x, z),
    /** Can the player's tile reach (x, z) on foot? */
    reachable: (x, z) => world.grid.findPath(player.position, { x, z }).reached,
    get player() {
      const { x, y, z } = player.position;
      return { x, y, z, moving: player.moving, action: player.action };
    },
    /** Id of the district the player was last announced in. */
    get district() { return zones.current?.id ?? null; },
    districts: DISTRICTS,
    landmarks: { bank: BANK, exchange: EXCHANGE },

    // ---- gathering nodes
    get nodes() { return world.spots.list.map(plain); },
    get spots() { return world.spots.list.map(plain); },
    get fishingSpots() { return world.spots.fishing.map(plain); },
    fishingLocations: FISHING_LOCATIONS,
    nodeTypes: NODE_TYPES,
    successChance: (type, level) => successChance(NODE_TYPES[type], level),
    /** As if the node had been tapped: walk there and gather. */
    interact(id) {
      const node = byId(id);
      if (node) gather(node);
      return Boolean(node);
    },
    /** Id of the node being worked, or null. */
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
    /** Set true to make everything respawn within a couple of seconds. */
    get fastRespawn() { return lifecycle.fast; },
    set fastRespawn(value) { lifecycle.fast = value; },

    // ---- bag, bank, skills, messages
    items: ITEMS,
    get bag() {
      return { size: SLOTS, count: inventory.count(), slots: inventory.slots.map((s) => s && { ...s }) };
    },
    /** Returns how many fitted. */
    give: (itemId, n = 1) => inventory.add(itemId, n),
    clearBag: inventory.clear,
    get bank() { return { ...bank.items }; },
    bankAdjust: bank.adjust,
    get skills() { return Object.fromEntries(SKILLS.map((s) => [s.id, skills.get(s.id)])); },
    setLevel: skills.setLevel,
    /** Message texts, oldest first. */
    get log() { return history.map((m) => m.text); },
    get messages() { return history.map((m) => ({ ...m })); },
    addMessage: log,

    // ---- interface and rendering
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
  };
}
