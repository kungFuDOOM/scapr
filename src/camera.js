// Isometric-style orbit camera that follows a target, with driving pull-back
// mode plus the slow fly-round of the plaza behind the home screen.
import * as THREE from 'three';
import { PLAZA } from './world/layout.js';

const clamp = THREE.MathUtils.clamp;
const DEFAULTS = { yaw: Math.PI / 4, pitch: 0.7, distance: 31, lift: 1.4, fov: 36 };
const MIN_DIST = 11;
const MAX_DIST = 48;
const ORBIT_SPEED = 0.055;
const ARRIVAL = 1.8;

export function createFollowCamera(target) {
  const camera = new THREE.PerspectiveCamera(DEFAULTS.fov, 1, 0.5, 340);
  const goal = { ...DEFAULTS };
  const now = { ...DEFAULTS };
  const focus = new THREE.Vector3().copy(target);
  const plaza = new THREE.Vector3(PLAZA.cx, 0, PLAZA.cz);
  let portraitScale = 1;
  let orbitTime = 0;
  let arriving = 0;
  let drivingMode = false;

  function resize(width, height) {
    camera.aspect = width / height;
    portraitScale = clamp(1 / Math.sqrt(camera.aspect), 1, 1.35);
    camera.updateProjectionMatrix();
  }

  const rotate = (dx, dy) => {
    goal.yaw -= dx * 0.0075;
    goal.pitch = clamp(goal.pitch + dy * 0.004, 0.24, 1.2);
  };
  const twist = (radians) => { goal.yaw += radians; };
  const zoom = (factor) => { goal.distance = clamp(goal.distance * factor, MIN_DIST, MAX_DIST); };
  const reset = (yaw = DEFAULTS.yaw) => Object.assign(goal, DEFAULTS, {
    yaw: yaw + Math.round((now.yaw - yaw) / (Math.PI * 2)) * Math.PI * 2,
    distance: drivingMode ? 35 : DEFAULTS.distance,
    pitch: drivingMode ? 0.58 : DEFAULTS.pitch,
  });

  function setDriveMode(active) {
    if (drivingMode === Boolean(active)) return;
    drivingMode = Boolean(active);
    goal.distance = drivingMode ? Math.max(goal.distance, 35) : Math.min(goal.distance, DEFAULTS.distance);
    goal.pitch = drivingMode ? 0.58 : DEFAULTS.pitch;
  }

  function place(distance) {
    const flatDist = Math.cos(now.pitch) * distance;
    camera.position.set(
      focus.x + Math.sin(now.yaw) * flatDist,
      focus.y + Math.sin(now.pitch) * distance,
      focus.z + Math.cos(now.yaw) * flatDist,
    );
    camera.lookAt(focus.x, focus.y + now.lift, focus.z);
    if (camera.fov !== now.fov) {
      camera.fov = now.fov;
      camera.updateProjectionMatrix();
    }
  }

  function update(dt) {
    arriving = Math.max(0, arriving - dt);
    const k = 1 - Math.exp(-dt * (arriving ? 3.2 : 12));
    for (const key in DEFAULTS) now[key] += (goal[key] - now[key]) * k;
    focus.lerp(target, 1 - Math.exp(-dt * (arriving ? 3.2 : drivingMode ? 12 : 8)));
    place(now.distance * portraitScale);
  }

  function orbit(dt) {
    orbitTime += dt;
    focus.copy(plaza);
    now.yaw = DEFAULTS.yaw + orbitTime * ORBIT_SPEED;
    now.pitch = 0.39 + Math.sin(orbitTime * 0.13) * 0.02;
    now.distance = 36.5 + Math.sin(orbitTime * 0.21) * 2;
    now.lift = 6.5;
    now.fov = camera.aspect < 1 ? 48 : 36;
    place(now.distance);
  }

  function arrive() {
    reset();
    arriving = ARRIVAL;
  }

  function snap() {
    arriving = 0;
    Object.assign(now, goal);
    focus.copy(target);
    update(0);
    camera.updateMatrixWorld();
  }

  return {
    camera, plaza, resize, rotate, twist, zoom, reset, setDriveMode, snap, update, orbit, arrive,
    get yaw() { return now.yaw; },
  };
}
