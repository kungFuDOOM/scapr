// QA hooks: lets automated tests move around, find tappable things on screen and
// read game state.
import * as THREE from 'three';
import { DISTRICTS, FISHING_SPOTS, BANK, EXCHANGE } from './world/districts.js';
import { SPOT_AIM } from './world/spots.js';
import { getDrawDistance, setDrawDistance } from './settings.js';

const AIM_HEIGHT = { tree: 2.1, rock: 0.45 };

export function installTestHook({ world, player, camera, canvas, renderer, screens, ui, zones, teleport, walkTo }) {
  const point = new THREE.Vector3();
  const distance = (n) => Math.hypot(n.x - player.position.x, n.z - player.position.z);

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

  function firstOnScreen(nodes, height, picks) {
    for (const node of [...nodes].sort((a, b) => distance(a) - distance(b))) {
      const at = project(node.x, height, node.z);
      // Skip anything covered by something else in the world.
      if (at && picks(world.pick(at.ndc, camera), node)) return { x: at.x, y: at.y, id: node.id };
    }
    return null;
  }

  /**
   * CSS-pixel position of the nearest tappable thing, or null. 'tree' and 'rock'
   * are the workable Downtown nodes. Also accepts a spot type ('oak', 'pine',
   * 'golden', 'stone', 'copper', 'iron', 'silver', 'fishing'), 'spot:tree' for the
   * Mill Park basic tree, or a spot id such as 'fish-3'.
   */
  function screenOf(kind) {
    if (AIM_HEIGHT[kind] !== undefined) {
      const nodes = world.resources.list.filter((n) => n.type === kind && !n.depleted);
      return firstOnScreen(nodes, AIM_HEIGHT[kind], (hit, node) => hit?.resource === node);
    }
    const type = kind.replace(/^spot:/, '');
    const nodes = world.spots.list.filter((s) => (s.type === type || s.id === kind) && !s.depleted);
    if (!nodes.length) return null;
    return firstOnScreen(nodes, SPOT_AIM[nodes[0].type], (hit, node) => hit?.spot === node);
  }

  const plain = ({ id, type, district, x, z, stand, depleted }) => ({ id, type, district, x, z, stand, depleted });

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
      return { x: player.position.x, y: player.position.y, z: player.position.z, moving: player.moving };
    },
    /** Id of the district the player was last announced in. */
    get district() { return zones.current?.id ?? null; },
    districts: DISTRICTS,
    landmarks: { bank: BANK, exchange: EXCHANGE },
    get spots() { return world.spots.list.map(plain); },
    fishingSpots: FISHING_SPOTS,
    setDepleted(id, value = true) {
      const spot = world.spots.list.find((s) => s.id === id);
      spot?.setDepleted?.(value);
      return Boolean(spot?.setDepleted);
    },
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
