// Click marker shown where the player is heading.
import * as THREE from 'three';

export function createMarker() {
  const group = new THREE.Group();
  const material = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.42, 12), material);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.09;
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 4), material);
  arrow.rotation.x = Math.PI;
  group.add(ring, arrow);
  group.visible = false;

  let age = 0;

  /** kind: 'move' (yellow, on the ground) or 'act' (red, over an object). */
  function show(x, z, kind = 'move') {
    material.color.set(kind === 'act' ? 0xff5a47 : 0xffe14d);
    group.position.set(x, 0, z);
    ring.visible = kind === 'move';
    arrow.userData.base = kind === 'act' ? 3.8 : 0.7;
    group.visible = true;
    age = 0;
  }

  function update(dt) {
    if (!group.visible) return;
    age += dt;
    ring.scale.setScalar(1 + 0.7 * Math.max(0, 1 - age * 4));
    arrow.position.y = arrow.userData.base + Math.abs(Math.sin(age * 6)) * 0.25;
    arrow.rotation.y = age * 3;
    material.opacity = Math.min(1, (1.4 - age) * 2.5);
    if (age > 1.4) group.visible = false;
  }

  return { object: group, show, update };
}
