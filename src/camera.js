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

export function createFollowCamera(target, { blockedAt = null } = {}) {
  const camera = new THREE.PerspectiveCamera(DEFAULTS.fov, 1, 0.5, 340);
  const goal = { ...DEFAULTS };
  const now = { ...DEFAULTS };
  const focus = new THREE.Vector3().copy(target);
  const desired = new THREE.Vector3();
  const plaza = new THREE.Vector3(PLAZA.cx, 0, PLAZA.cz);
  let portraitScale = 1;
  let orbitTime = 0;
  let arriving = 0;
  let modeEase = 0;
  let drivingMode = false;
  let aimX = 0;
  let aimZ = 0;
  let lookX = 0;
  let lookZ = 0;
  let rigDistance = DEFAULTS.distance;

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
    distance: drivingMode ? 34 : DEFAULTS.distance,
    pitch: drivingMode ? 0.56 : DEFAULTS.pitch,
    lift: drivingMode ? 1.7 : DEFAULTS.lift,
  });

  function setDriveMode(active) {
    const next = Boolean(active);
    if (drivingMode === next) return;
    drivingMode = next;
    modeEase = 0.7;
    goal.distance = drivingMode ? Math.max(goal.distance, 34) : Math.min(goal.distance, DEFAULTS.distance);
    goal.pitch = drivingMode ? 0.56 : DEFAULTS.pitch;
    goal.lift = drivingMode ? 1.7 : DEFAULTS.lift;
  }

  function setDriveVelocity(vx, vz) {
    aimX = Number.isFinite(vx) ? vx : 0;
    aimZ = Number.isFinite(vz) ? vz : 0;
  }

  function solidMass(x, z) {
    if (!blockedAt(x, z)) return false;
    let neighbors = 0;
    if (blockedAt(x + 1.2, z)) neighbors += 1;
    if (blockedAt(x - 1.2, z)) neighbors += 1;
    if (blockedAt(x, z + 1.2)) neighbors += 1;
    if (blockedAt(x, z - 1.2)) neighbors += 1;
    return neighbors >= 1;
  }

  // Shorten the boom when its lower stretch runs through a building. High eyes
  // over a distant roof are left alone so the chase cam does not pump.
  function pullCamera(distance) {
    const sx = Math.sin(now.yaw) * Math.cos(now.pitch);
    const sz = Math.cos(now.yaw) * Math.cos(now.pitch);
    const rise = Math.sin(now.pitch);
    const minD = 9;
    let limit = distance;
    const marks = [0.28, 0.42, 0.58, 0.78, 1];
    for (let i = 0; i < marks.length; i++) {
      const d = distance * marks[i];
      if (rise * d > 8.2) continue;
      const x = focus.x + sx * d;
      const z = focus.z + sz * d;
      if (solidMass(x, z)) limit = Math.min(limit, Math.max(minD, d - 1.5));
    }
    return limit;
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
    modeEase = Math.max(0, modeEase - dt);
    const orbitRate = arriving ? 3.2 : modeEase > 0 ? 3.5 : 8;
    const orbitK = 1 - Math.exp(-dt * orbitRate);
    for (const key in DEFAULTS) now[key] += (goal[key] - now[key]) * orbitK;

    const speed = Math.hypot(aimX, aimZ);
    const lead = drivingMode ? Math.min(5.5, Math.max(0, speed - 1.1) * 0.36) : 0;
    const scale = speed > 0.2 ? lead / speed : 0;
    const leadK = 1 - Math.exp(-dt * 3.1);
    lookX += (aimX * scale - lookX) * leadK;
    lookZ += (aimZ * scale - lookZ) * leadK;

    desired.set(target.x + lookX, target.y, target.z + lookZ);
    const followRate = arriving ? 3.2 : modeEase > 0 ? 4.4 : drivingMode ? 8.5 : 8;
    focus.lerp(desired, 1 - Math.exp(-dt * followRate));

    let distance = now.distance * portraitScale;
    if (drivingMode && blockedAt) distance = pullCamera(distance);
    const rigRate = modeEase > 0 ? 4 : 10;
    rigDistance += (distance - rigDistance) * (1 - Math.exp(-dt * rigRate));
    place(rigDistance);
  }

  function orbit(dt) {
    orbitTime += dt;
    focus.copy(plaza);
    now.yaw = DEFAULTS.yaw + orbitTime * ORBIT_SPEED;
    now.pitch = 0.39 + Math.sin(orbitTime * 0.13) * 0.02;
    now.distance = 36.5 + Math.sin(orbitTime * 0.21) * 2;
    now.lift = 6.5;
    now.fov = camera.aspect < 1 ? 48 : 36;
    rigDistance = now.distance;
    place(now.distance);
  }

  function arrive() {
    reset();
    arriving = ARRIVAL;
  }

  function snap() {
    arriving = 0;
    modeEase = 0;
    Object.assign(now, goal);
    focus.copy(target);
    lookX = 0;
    lookZ = 0;
    rigDistance = now.distance * portraitScale;
    update(0);
    camera.updateMatrixWorld();
  }

  return {
    camera, plaza, resize, rotate, twist, zoom, reset, setDriveMode, setDriveVelocity, snap, update, orbit, arrive,
    get yaw() { return now.yaw; },
  };
}
