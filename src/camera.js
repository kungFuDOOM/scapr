// Isometric orbit camera on foot. While driving it eases into a chase rig
// behind the car. The home screen keeps its slow plaza fly-round.
import * as THREE from 'three';
import { PLAZA } from './world/layout.js';

const clamp = THREE.MathUtils.clamp;
const DEFAULTS = { yaw: Math.PI / 4, pitch: 0.7, distance: 31, lift: 1.4, fov: 36 };
const MIN_DIST = 11;
const MAX_DIST = 48;
const ORBIT_SPEED = 0.055;
const ARRIVAL = 1.8;

function nearAngle(current, target) {
  return current + Math.atan2(Math.sin(target - current), Math.cos(target - current));
}

// Chase rigs keep the car in the lower middle with road ahead. Portrait sits
// further back and higher so nearby traffic does not fill the lens; a short
// landscape phone stays clear of the bottom controls.
function driveRig(aspect, height) {
  // Height stays above curb props (parked cars, bins) so the driven car is not
  // buried. Portrait is closer than the wide desktop chase, but still high enough
  // to clear the touch controls.
  if (aspect < 1) return { back: 10.2, height: 4.85, lead: 2.9, lift: 0.4, fov: 38 };
  if (height <= 520) return { back: 8.6, height: 3.85, lead: 2.5, lift: 0.22, fov: 32 };
  return { back: 9.0, height: 5.15, lead: 3.2, lift: 0.55, fov: 34 };
}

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
  let aimHeading = 0;
  let lookX = 0;
  let lookZ = 0;
  let leadLen = 0;
  let rigDistance = DEFAULTS.distance;
  let viewH = 1;

  function resize(width, height) {
    viewH = height;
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
  const reset = (yaw = DEFAULTS.yaw) => {
    if (drivingMode) return;
    Object.assign(goal, DEFAULTS, {
      yaw: yaw + Math.round((now.yaw - yaw) / (Math.PI * 2)) * Math.PI * 2,
    });
  };

  function setDriveMode(active) {
    const next = Boolean(active);
    if (drivingMode === next) return;
    drivingMode = next;
    modeEase = 0.75;
    if (!drivingMode) {
      goal.distance = Math.min(goal.distance, DEFAULTS.distance);
      goal.pitch = DEFAULTS.pitch;
      goal.lift = DEFAULTS.lift;
      goal.fov = DEFAULTS.fov;
      lookX = 0;
      lookZ = 0;
      leadLen = 0;
    }
  }

  function setDriveVelocity(vx, vz, heading = 0) {
    aimX = Number.isFinite(vx) ? vx : 0;
    aimZ = Number.isFinite(vz) ? vz : 0;
    if (Number.isFinite(heading)) aimHeading = heading;
  }

  // Look-ahead is a distance along the nose only. Mixing in sideways speed
  // yaws the boom, and on a phone that puts the car off the side of the screen.
  function chaseAim() {
    const fx = Math.sin(aimHeading);
    const fz = Math.cos(aimHeading);
    const speed = Math.hypot(aimX, aimZ);
    const rig = driveRig(camera.aspect, viewH);
    const pace = clamp(speed / 3.5, 0, 1);
    const speedLead = clamp((speed - 1.4) * 0.15, 0, 1.1);
    const lead = rig.lead * (0.55 + 0.45 * pace) + speedLead;
    const lock = camera.aspect < 1.15 || viewH <= 520;
    return { fx, fz, speed, lead, rig, lock };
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

  // Nudge the eye forward only when it sits inside a building. The boom itself
  // stays put so a bus ahead cannot yank the chase cam into traffic.
  function clearEye(distance) {
    if (!blockedAt) return distance;
    const flat = Math.cos(now.pitch);
    const x = focus.x + Math.sin(now.yaw) * flat * distance;
    const z = focus.z + Math.cos(now.yaw) * flat * distance;
    if (!solidMass(x, z)) return distance;
    return Math.max(8.5, distance * 0.84);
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

    if (drivingMode) {
      const aim = chaseAim();
      const behind = Math.atan2(-aim.fx, -aim.fz);
      // Narrow screens cannot afford a lagged boom: a few degrees puts the car
      // outside the frame. Wider screens still ease, then stay on the nose.
      const yawRate = aim.lock ? 28 : (modeEase > 0 ? 4.5 : 12);
      goal.yaw = nearAngle(now.yaw, behind);
      now.yaw += (goal.yaw - now.yaw) * (1 - Math.exp(-dt * yawRate));
      const yawErr = Math.atan2(Math.sin(behind - now.yaw), Math.cos(behind - now.yaw));
      if (aim.lock || Math.abs(yawErr) > 0.1) now.yaw = behind;

      const horiz = aim.rig.back + aim.lead;
      goal.distance = Math.hypot(horiz, aim.rig.height);
      goal.pitch = Math.atan2(aim.rig.height, horiz);
      goal.lift = aim.rig.lift;
      goal.fov = aim.rig.fov;
      const rigK = 1 - Math.exp(-dt * (modeEase > 0 ? 3.6 : 7));
      now.distance += (goal.distance - now.distance) * rigK;
      now.pitch += (goal.pitch - now.pitch) * rigK;
      now.lift += (goal.lift - now.lift) * rigK;
      now.fov += (goal.fov - now.fov) * rigK;

      leadLen += (aim.lead - leadLen) * (1 - Math.exp(-dt * 8));
      desired.set(target.x + aim.fx * leadLen, target.y, target.z + aim.fz * leadLen);
      if (aim.lock) {
        focus.copy(desired);
      } else {
        const followK = 1 - Math.exp(-dt * (modeEase > 0 ? 4 : 8));
        focus.lerp(desired, followK);
        const along = (focus.x - target.x) * aim.fx + (focus.z - target.z) * aim.fz;
        focus.x = target.x + aim.fx * along;
        focus.z = target.z + aim.fz * along;
      }

      let distance = clearEye(now.distance);
      const rigRate = modeEase > 0 ? 3.4 : 8;
      rigDistance += (distance - rigDistance) * (1 - Math.exp(-dt * rigRate));
      place(rigDistance);
      return;
    }

    const orbitRate = arriving ? 3.2 : 8;
    const orbitK = 1 - Math.exp(-dt * orbitRate);
    for (const key in DEFAULTS) now[key] += (goal[key] - now[key]) * orbitK;

    const leadK = 1 - Math.exp(-dt * 3.1);
    lookX += (0 - lookX) * leadK;
    lookZ += (0 - lookZ) * leadK;

    desired.set(target.x + lookX, target.y, target.z + lookZ);
    const followRate = arriving ? 3.2 : 8;
    focus.lerp(desired, 1 - Math.exp(-dt * followRate));

    rigDistance += (now.distance * portraitScale - rigDistance) * (1 - Math.exp(-dt * 10));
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
