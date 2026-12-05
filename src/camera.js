// Isometric-style orbit camera that follows a target.
import * as THREE from 'three';

const clamp = THREE.MathUtils.clamp;
const DEFAULTS = { yaw: Math.PI / 4, pitch: 0.8, distance: 28.5 };
const MIN_DIST = 12;
const MAX_DIST = 44;

export function createFollowCamera(target) {
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 150);
  const goal = { ...DEFAULTS };
  const now = { ...DEFAULTS };
  const focus = new THREE.Vector3().copy(target);
  let portraitScale = 1;

  function resize(width, height) {
    camera.aspect = width / height;
    // Pull back on tall screens so the town isn't cropped too tightly.
    portraitScale = clamp(1 / Math.sqrt(camera.aspect), 1, 1.45);
    camera.updateProjectionMatrix();
  }

  const rotate = (dx, dy) => {
    goal.yaw -= dx * 0.0075;
    goal.pitch = clamp(goal.pitch + dy * 0.004, 0.5, 1.2);
  };
  const twist = (radians) => { goal.yaw += radians; };
  const zoom = (factor) => { goal.distance = clamp(goal.distance * factor, MIN_DIST, MAX_DIST); };
  const reset = () => Object.assign(goal, DEFAULTS, {
    // Return the short way round.
    yaw: DEFAULTS.yaw + Math.round((goal.yaw - DEFAULTS.yaw) / (Math.PI * 2)) * Math.PI * 2,
  });

  /** Returns the camera's current distance from its focus point. */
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
    camera.lookAt(focus.x, focus.y + 0.7, focus.z);
    return dist;
  }

  return { camera, resize, rotate, twist, zoom, reset, update };
}
