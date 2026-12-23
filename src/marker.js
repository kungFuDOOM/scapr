// Click marker shown where the player is heading.
import * as THREE from 'three';
import { heightAt } from './world/layout.js';

export function createMarker() {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.4, 32), material);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.11, 20), material);
  ring.rotation.x = dot.rotation.x = -Math.PI / 2;
  ring.position.y = dot.position.y = 0.05;
  const arrow = new THREE.Mesh(new THREE.OctahedronGeometry(0.2), material);
  arrow.scale.y = 1.5;
  group.add(ring, dot, arrow);
  group.visible = false;

  // A soft ring under whatever the mouse is over that can be acted on.
  const halo = new THREE.Mesh(
    new THREE.RingGeometry(0.78, 0.92, 28),
    new THREE.MeshBasicMaterial({ color: 0xe8c878, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false }),
  );
  halo.rotation.x = -Math.PI / 2;
  halo.visible = false;
  let haloAge = 0;

  /** Ring `entity` ({ position, size }), or nothing. */
  function hover(entity) {
    halo.visible = Boolean(entity);
    if (!entity) return;
    const { x, z } = entity.position;
    halo.position.set(x, heightAt(x, z) + 0.06, z);
    halo.userData.size = Math.min(2.4, Math.max(0.9, (entity.size?.[0] ?? 1.6) * 0.62));
  }

  let age = 0;

  /** kind: 'move' (on the ground) or 'act' (over an object). */
  function show(x, z, kind = 'move') {
    const act = kind === 'act';
    material.color.set(act ? 0xff8a6b : 0x7ffbe8);
    group.position.set(x, heightAt(x, z), z);
    ring.visible = dot.visible = !act;
    arrow.userData.base = act ? 4.2 : 0.75;
    group.visible = true;
    age = 0;
  }

  function update(dt) {
    if (halo.visible) {
      haloAge += dt;
      halo.scale.setScalar(halo.userData.size * (1 + Math.sin(haloAge * 5) * 0.04));
    }
    if (!group.visible) return;
    age += dt;
    ring.scale.setScalar(1 + 0.9 * Math.max(0, 1 - age * 4) + 0.08 * Math.sin(age * 9));
    arrow.position.y = arrow.userData.base + Math.abs(Math.sin(age * 6)) * 0.25;
    arrow.rotation.y = age * 3;
    material.opacity = Math.min(1, (1.4 - age) * 2.5);
    if (age > 1.4) group.visible = false;
  }

  const hide = () => { group.visible = false; };

  const root = new THREE.Group();
  root.add(group, halo);
  return { object: root, show, hide, hover, update };
}
