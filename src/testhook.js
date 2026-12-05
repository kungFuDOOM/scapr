// QA hook: lets automated tests find tappable resources on screen.
import * as THREE from 'three';

const AIM_HEIGHT = { tree: 2.1, rock: 0.45 };

export function installTestHook({ world, player, camera, canvas, screens }) {
  const point = new THREE.Vector3();

  /** CSS-pixel position of the nearest tappable 'tree' or 'rock', or null. */
  function screenOf(kind) {
    const rect = canvas.getBoundingClientRect();
    const distance = (n) => Math.hypot(n.x - player.position.x, n.z - player.position.z);
    const nodes = world.resources.list
      .filter((n) => n.type === kind && !n.depleted)
      .sort((a, b) => distance(a) - distance(b));
    for (const node of nodes) {
      point.set(node.x, AIM_HEIGHT[kind], node.z).project(camera);
      if (Math.abs(point.x) >= 1 || Math.abs(point.y) >= 1 || Math.abs(point.z) >= 1) continue;
      const x = rect.left + ((point.x + 1) / 2) * rect.width;
      const y = rect.top + ((1 - point.y) / 2) * rect.height;
      // Skip anything covered by the HUD or by something else in the world.
      if (document.elementFromPoint(x, y) !== canvas) continue;
      if (world.pick(new THREE.Vector2(point.x, point.y), camera)?.resource === node) return { x, y };
    }
    return null;
  }

  window.__scapr = {
    screenOf,
    screens, // show('home' | 'creator' | 'game') and `state`
    get player() {
      return { x: player.position.x, y: player.position.y, z: player.position.z };
    },
  };
}
