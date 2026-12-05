// Fades a whole building evenly when it stands between the camera and player.
//
// A ghosted building is drawn in two steps: a depth-only copy first, then its
// own materials blended against that depth. Only the front-most surface of the
// building gets blended, so there is no patchy overlap and no sorting noise.
import * as THREE from 'three';

const FADED = 0.2;
// Points around the player (height, sideways offset) that should stay visible.
const SIGHTS = [[0.25, 0], [1.1, 0], [1.9, 0], [1, -0.9], [1, 0.9]];

export function createOccluders() {
  const items = [];
  const depthOnly = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true });

  function register(model) {
    model.updateMatrixWorld(true);
    const meshes = [...model.children];
    const bounds = new THREE.Box3().setFromObject(model);
    const ghosts = meshes
      .filter((m) => !m.material.transparent) // balcony glass should not hide what is behind it
      .map((m) => {
        const ghost = new THREE.Mesh(m.geometry, depthOnly);
        ghost.visible = false;
        model.add(ghost);
        return ghost;
      });
    for (const m of meshes) {
      const { transparent, depthWrite, opacity } = m.material;
      m.userData.base = { transparent, depthWrite, opacity };
    }
    items.push({ meshes, ghosts, bounds, center: bounds.getCenter(new THREE.Vector3()), opacity: 1, hiding: false });
  }

  function apply(item) {
    const fading = item.opacity < 1;
    for (const mesh of item.meshes) {
      const { material } = mesh;
      const { base } = mesh.userData;
      material.opacity = base.opacity * item.opacity;
      material.depthWrite = fading ? false : base.depthWrite;
      const transparent = fading || base.transparent;
      if (material.transparent !== transparent) {
        material.transparent = transparent;
        material.needsUpdate = true;
      }
    }
    for (const ghost of item.ghosts) ghost.visible = fading;
  }

  const ray = new THREE.Ray();
  const sight = new THREE.Vector3();
  const entry = new THREE.Vector3();
  const order = [];
  const farFirst = (a, b) => b.range - a.range;

  // Runs every frame, so: indexed loops, and no closures or temporaries.
  function update(dt, camera, target) {
    camera.updateMatrixWorld();
    for (let n = 0; n < items.length; n++) items[n].hiding = items[n].bounds.containsPoint(camera.position);
    for (let s = 0; s < SIGHTS.length; s++) {
      const height = SIGHTS[s][0];
      const side = SIGHTS[s][1];
      sight.setFromMatrixColumn(camera.matrixWorld, 0).multiplyScalar(side).add(target);
      sight.y += height;
      const length = camera.position.distanceTo(sight);
      ray.origin.copy(camera.position);
      ray.direction.subVectors(sight, camera.position).normalize();
      for (let n = 0; n < items.length; n++) {
        const item = items[n];
        if (ray.intersectBox(item.bounds, entry) && entry.distanceTo(camera.position) < length) item.hiding = true;
      }
    }
    const k = 1 - Math.exp(-dt * 9);
    order.length = 0;
    for (let n = 0; n < items.length; n++) {
      const item = items[n];
      const goal = item.hiding ? FADED : 1;
      if (item.opacity !== goal) {
        item.opacity += (goal - item.opacity) * k;
        if (Math.abs(goal - item.opacity) < 0.01) item.opacity = goal;
        apply(item);
        if (item.opacity === 1) setOrder(item.meshes, 0);
      }
      if (item.opacity < 1) {
        item.range = item.center.distanceToSquared(camera.position);
        order.push(item);
      }
    }
    // Ghosts draw far to near, each as a depth pass followed by its colour pass.
    if (order.length > 1) order.sort(farFirst);
    for (let n = 0; n < order.length; n++) {
      setOrder(order[n].ghosts, 10 + n * 2);
      setOrder(order[n].meshes, 11 + n * 2);
    }
  }

  function setOrder(meshes, renderOrder) {
    for (let k = 0; k < meshes.length; k++) meshes[k].renderOrder = renderOrder;
  }

  /** Meshes that block taps. Faded buildings let taps through. */
  const solid = () => items.filter((item) => !item.hiding).flatMap((item) => item.meshes);

  /** Is the building standing on (x, z) currently faded out of the way? */
  const fadedAt = (x, z) => items.some(({ hiding, bounds }) => hiding
    && x > bounds.min.x && x < bounds.max.x && z > bounds.min.z && z < bounds.max.z);

  return { register, update, solid, fadedAt };
}
