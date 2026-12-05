// Isometric-style orbit camera that follows a target.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
const DEFAULTS = { yaw: Math.PI / 4, pitch: 0.7, distance: 31 };
const MIN_DIST = 11;
const MAX_DIST = 46;

export function createFollowCamera(target) {
  const camera = new THREE.PerspectiveCamera(36, 1, 0.5, 340);
  const goal = { ...DEFAULTS };
  const now = { ...DEFAULTS };
  const focus = new THREE.Vector3().copy(target);
  let portraitScale = 1;

  function resize(width, height) {
    camera.aspect = width / height;
    // Pull back on tall screens so the street isn't cropped too tightly.
    portraitScale = clamp(1 / Math.sqrt(camera.aspect), 1, 1.35);
    camera.updateProjectionMatrix();
  }

  const rotate = (dx, dy) => {
    goal.yaw -= dx * 0.0075;
    // Low angles bring the skyline and sunset into view.
    goal.pitch = clamp(goal.pitch + dy * 0.004, 0.24, 1.2);
  };
  const twist = (radians) => { goal.yaw += radians; };
  const zoom = (factor) => { goal.distance = clamp(goal.distance * factor, MIN_DIST, MAX_DIST); };
  const reset = () => Object.assign(goal, DEFAULTS, {
    // Return the short way round.
    yaw: DEFAULTS.yaw + Math.round((goal.yaw - DEFAULTS.yaw) / (Math.PI * 2)) * Math.PI * 2,
  });

  function update(dt) {
    const k = 1 - Math.exp(-dt * 12);
    for (const key of ['yaw', 'pitch', 'distance']) now[key] += (goal[key] - now[key]) * k;
    focus.lerp(target, 1 - Math.exp(-dt * 8));
    const dist = now.distance * portraitScale;
    const flatDist = Math.cos(now.pitch) * dist;
    camera.position.set(
      focus.x + Math.sin(now.yaw) * flatDist,
      focus.y + Math.sin(now.pitch) * dist,
      focus.z + Math.cos(now.yaw) * flatDist,
    );
    // Aim a little above the player so more of the street ahead is in frame.
    camera.lookAt(focus.x, focus.y + 1.4, focus.z);
  }

  return { camera, resize, rotate, twist, zoom, reset, update };
}
