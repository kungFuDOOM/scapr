// Lightweight stylized city pedestrians patrolling all districts with pooled
// materials (smooth on phones & software WebGL), playful car dodges, and
// Street Vending customer attraction.
import * as THREE from 'three';
import { heightAt } from './layout.js';
import { drawDistance } from '../settings.js';

const ROUTES = [
  { name: 'Downtown Plaza', points: [[0.5, 4.5], [8.5, 4.5], [8.5, 9.5], [0.5, 9.5]] },
  { name: 'Downtown Shops', points: [[-12, -7.2], [16, -7.2]] },
  { name: 'Downtown Park', points: [[3, 13], [16, 13], [16, 18], [3, 18]] },
  { name: 'Market Square', points: [[-22, -31], [14, -31], [14, -25], [-22, -25]] },
  { name: 'Harbor Quay', points: [[-12, 31], [34, 31]] },
  { name: 'Mill Park Trail', points: [[26, 14], [42, 11], [42, -8], [28, -8]] },
  { name: 'Maplecrest East', points: [[68.5, -42], [68.5, 10]] },
  { name: 'Maplecrest Lane', points: [[69, -20], [86, -20]] },
  { name: 'Westside Strip', points: [[-56, -39], [-32, -39]] },
  { name: 'Ironworks Yard', points: [[-70, -24], [-70, 22]] },
  { name: 'Quarry Edge', points: [[-27, 4], [-31, 22]] },
];

const SHIRT_HEX = [0xd9745f, 0x4f8a88, 0xe2a846, 0x6f7eb8, 0x8a6499, 0x5c8c5e, 0xd8d2c6, 0xb8586b];
const PANTS_HEX = [0x2e364d, 0x3f434a, 0x5c5346, 0x2a3d3c];
const SKIN_HEX = [0xf2ccb0, 0xd49a74, 0xb27652, 0x7c4e33];

export function createPedestrians() {
  const group = new THREE.Group();

  // Shared geometries & pooled materials keep draw-call state tiny on phones.
  const legGeo = new THREE.BoxGeometry(0.14, 0.56, 0.14);
  const torsoGeo = new THREE.BoxGeometry(0.38, 0.54, 0.22);
  const headGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);

  const shirtMats = SHIRT_HEX.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
  const pantsMats = PANTS_HEX.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.92 }));
  const skinMats = SKIN_HEX.map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  const policeNavyMat = new THREE.MeshStandardMaterial({ color: 0x1d2942, roughness: 0.82 });
  const policeBadgeMat = new THREE.MeshStandardMaterial({ color: 0xf2bd33, roughness: 0.55 });
  const capGeo = new THREE.BoxGeometry(0.28, 0.08, 0.3);
  const badgeGeo = new THREE.BoxGeometry(0.08, 0.08, 0.04);

  const peds = [];
  const fleeing = [];
  let attractTarget = null;
  let fleeSeq = 0;

  ROUTES.forEach((route, rIdx) => {
    for (let copy = 0; copy < 2; copy++) {
      const idx = rIdx * 2 + copy;
      const root = new THREE.Group();
      const pantsMat = pantsMats[idx % pantsMats.length];
      const shirtMat = shirtMats[idx % shirtMats.length];
      const skinMat = skinMats[idx % skinMats.length];

      const legL = new THREE.Mesh(legGeo, pantsMat);
      legL.position.set(-0.09, 0.28, 0);
      const legR = new THREE.Mesh(legGeo, pantsMat);
      legR.position.set(0.09, 0.28, 0);
      const torso = new THREE.Mesh(torsoGeo, shirtMat);
      torso.position.set(0, 0.84, 0);
      const head = new THREE.Mesh(headGeo, skinMat);
      head.position.set(0, 1.28, 0);

      root.add(legL, legR, torso, head);
      group.add(root);

      const startIdx = copy % route.points.length;
      const [sx, sz] = route.points[startIdx];
      const nextIdx = (startIdx + 1) % route.points.length;
      root.position.set(sx, heightAt(sx, sz), sz);

      peds.push({
        root,
        legL,
        legR,
        points: route.points,
        targetIdx: nextIdx,
        x: sx,
        z: sz,
        speed: 1.35 + (idx % 4) * 0.22,
        phase: idx * 1.1,
        hopTimer: 0,
        dodgeX: 0,
        dodgeZ: 0,
      });
    }
  });

  // Pooled fleeing NPC drivers (recycled cleanly so draw calls stay minimal on phones)
  const MAX_FLEEING = 8;
  function createFleeingSlot(idx) {
    const root = new THREE.Group();
    root.visible = false;
    const legL = new THREE.Mesh(legGeo, pantsMats[idx % pantsMats.length]);
    legL.position.set(-0.09, 0.28, 0);
    const legR = new THREE.Mesh(legGeo, pantsMats[idx % pantsMats.length]);
    legR.position.set(0.09, 0.28, 0);
    const torso = new THREE.Mesh(torsoGeo, shirtMats[idx % shirtMats.length]);
    torso.position.set(0, 0.84, 0);
    const head = new THREE.Mesh(headGeo, skinMats[idx % skinMats.length]);
    head.position.set(0, 1.28, 0);
    const cap = new THREE.Mesh(capGeo, policeNavyMat);
    cap.position.set(0, 1.44, 0.02);
    cap.visible = false;
    const badge = new THREE.Mesh(badgeGeo, policeBadgeMat);
    badge.position.set(0.09, 0.94, 0.12);
    badge.visible = false;
    root.add(legL, legR, torso, head, cap, badge);
    group.add(root);
    return {
      id: `flee:${idx}`,
      root,
      legL,
      legR,
      torso,
      head,
      cap,
      badge,
      active: false,
      police: false,
      x: 0,
      z: 0,
      dirX: 1,
      dirZ: 0,
      speed: 3.4,
      phase: 0,
      hopTimer: 0,
      ttl: 0,
    };
  }
  for (let i = 0; i < MAX_FLEEING; i++) fleeing.push(createFleeingSlot(i));

  /** Spawn a pulled-out driver beside a car who hops out and jogs/runs away. */
  function spawnFleeingNpc({ x, z, dirX = 1, dirZ = 0, police = false }) {
    const slot = fleeing.find((f) => !f.active) ?? fleeing[fleeSeq % fleeing.length];
    fleeSeq += 1;
    const len = Math.hypot(dirX, dirZ) || 1;
    slot.active = true;
    slot.police = Boolean(police);
    slot.x = x;
    slot.z = z;
    slot.dirX = dirX / len;
    slot.dirZ = dirZ / len;
    slot.speed = police ? 3.2 : 3.7;
    slot.phase = 0;
    slot.hopTimer = 0.36;
    slot.ttl = 14;

    // Style civilian vs Metro Patrol officer using pooled materials
    slot.torso.material = police ? policeNavyMat : shirtMats[fleeSeq % shirtMats.length];
    slot.legL.material = police ? policeNavyMat : pantsMats[fleeSeq % pantsMats.length];
    slot.legR.material = slot.legL.material;
    slot.head.material = skinMats[fleeSeq % skinMats.length];
    slot.cap.visible = Boolean(police);
    slot.badge.visible = Boolean(police);

    slot.root.visible = true;
    slot.root.rotation.y = Math.atan2(slot.dirX, slot.dirZ);
    slot.root.position.set(x, heightAt(x, z) + 0.15, z);
    return slot;
  }

  function setAttractTarget(pos) {
    attractTarget = pos ? { x: pos.x, z: pos.z } : null;
  }

  function countNear(pos, radius = 9) {
    let n = 0;
    for (const p of peds) {
      if (Math.hypot(p.x - pos.x, p.z - pos.z) <= radius) n++;
    }
    return n;
  }

  function update(dt, focus, { carPos = null, carSpeed = 0, honkPulse = 0, canWalk = null } = {}) {
    const pedCull = Math.min(drawDistance().cull, 38);
    const cullSq = pedCull * pedCull;

    for (let i = 0; i < peds.length; i++) {
      const p = peds[i];
      const fdx = p.x - focus.x;
      const fdz = p.z - focus.z;
      const visible = fdx * fdx + fdz * fdz < cullSq;
      p.root.visible = visible;
      if (!visible) continue;

      // Playful hop & step-aside if a moving car or horn gets close
      if (carPos) {
        const cdx = p.x - carPos.x;
        const cdz = p.z - carPos.z;
        const cdist = Math.hypot(cdx, cdz);
        if ((cdist < 3.6 && Math.abs(carSpeed) > 1.2) || (honkPulse > 0.1 && cdist < 8.5)) {
          const inv = 1 / Math.max(0.25, cdist);
          p.dodgeX = cdx * inv * 2.8;
          p.dodgeZ = cdz * inv * 2.8;
          p.hopTimer = 0.45;
        }
      }

      let tx;
      let tz;
      let attracted = false;
      if (attractTarget && Math.hypot(p.x - attractTarget.x, p.z - attractTarget.z) < 16) {
        tx = attractTarget.x + Math.cos(i * 1.7) * 2.2;
        tz = attractTarget.z + Math.sin(i * 1.7) * 2.2;
        attracted = true;
      } else {
        [tx, tz] = p.points[p.targetIdx];
      }

      const dx = tx - p.x;
      const dz = tz - p.z;
      const dist = Math.hypot(dx, dz);

      if (p.hopTimer > 0) {
        p.hopTimer = Math.max(0, p.hopTimer - dt);
        p.x += p.dodgeX * dt;
        p.z += p.dodgeZ * dt;
        p.dodgeX *= Math.exp(-dt * 4);
        p.dodgeZ *= Math.exp(-dt * 4);
      } else if (dist > 0.45) {
        const step = Math.min(dist, p.speed * dt);
        p.x += (dx / dist) * step;
        p.z += (dz / dist) * step;
        p.root.rotation.y = Math.atan2(dx, dz);
        p.phase += dt * p.speed * 5.2;
        const swing = Math.sin(p.phase) * 0.42;
        p.legL.rotation.x = swing;
        p.legR.rotation.x = -swing;
      } else if (!attracted) {
        p.targetIdx = (p.targetIdx + 1) % p.points.length;
      } else {
        p.legL.rotation.x *= 0.85;
        p.legR.rotation.x *= 0.85;
      }

      const hopY = p.hopTimer > 0 ? Math.sin((p.hopTimer / 0.45) * Math.PI) * 0.35 : 0;
      p.root.position.set(p.x, heightAt(p.x, p.z) + hopY, p.z);
    }

    // Update pulled-out drivers jogging/running safely away
    for (let i = 0; i < fleeing.length; i++) {
      const f = fleeing[i];
      if (!f.active) continue;
      f.ttl -= dt;
      if (f.ttl <= 0) {
        f.active = false;
        f.root.visible = false;
        continue;
      }
      if (f.hopTimer > 0) f.hopTimer = Math.max(0, f.hopTimer - dt);

      // Jog fast at first, then ease down to a brisk walk after ~5 seconds
      const targetSpd = f.ttl > 9 ? (f.police ? 3.2 : 3.8) : 2.0;
      f.speed += (targetSpd - f.speed) * Math.min(1, dt * 3);

      let nx = f.x + f.dirX * f.speed * dt;
      let nz = f.z + f.dirZ * f.speed * dt;
      if (canWalk && !canWalk(nx, nz)) {
        // Turn gently along the street/sidewalk when hitting a building edge
        const turn = (i % 2 === 0 ? 1 : -1) * 1.1;
        const c = Math.cos(turn);
        const s = Math.sin(turn);
        const rdx = f.dirX * c - f.dirZ * s;
        const rdz = f.dirX * s + f.dirZ * c;
        f.dirX = rdx;
        f.dirZ = rdz;
        nx = f.x + f.dirX * f.speed * dt;
        nz = f.z + f.dirZ * f.speed * dt;
      }
      if (!canWalk || canWalk(nx, nz)) {
        f.x = nx;
        f.z = nz;
      }

      const fdx = f.x - focus.x;
      const fdz = f.z - focus.z;
      f.root.visible = fdx * fdx + fdz * fdz < cullSq * 1.4;
      f.root.rotation.y = Math.atan2(f.dirX, f.dirZ);
      f.phase += dt * f.speed * 6.0;
      const swing = Math.sin(f.phase) * 0.56;
      f.legL.rotation.x = swing;
      f.legR.rotation.x = -swing;
      const hopY = f.hopTimer > 0 ? Math.sin((f.hopTimer / 0.36) * Math.PI) * 0.38 : 0;
      f.root.position.set(f.x, heightAt(f.x, f.z) + hopY, f.z);
    }
  }

  return {
    group,
    update,
    setAttractTarget,
    countNear,
    spawnFleeingNpc,
    getFleeing: () => fleeing.filter((f) => f.active).map((f) => ({
      id: f.id, x: f.x, z: f.z, police: f.police, speed: f.speed, ttl: f.ttl,
    })),
    list: peds,
  };
}
