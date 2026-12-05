// Streets, raised pavements and curbs. One painted texture covers the lot.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createBatch } from './batch.js';
import { groundTexture, GROUND_EXTENT as E } from './textures.js';
import { EW_ROAD, NS_ROAD, ROAD_Y } from './layout.js';

function slab(x0, z0, x1, z1, y) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
  g.rotateX(-Math.PI / 2);
  g.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
  const pos = g.attributes.position;
  const uv = g.attributes.uv;
  for (let v = 0; v < pos.count; v++) uv.setXY(v, (pos.getX(v) + E) / (E * 2), 1 - (pos.getZ(v) + E) / (E * 2));
  return g;
}

export function createGround(materials, { textureSize, anisotropy }) {
  const group = new THREE.Group();
  const { z0, z1 } = EW_ROAD;
  const { x0, x1 } = NS_ROAD;

  const painted = new THREE.Mesh(
    mergeGeometries([
      slab(-E, z0, E, z1, ROAD_Y), slab(x0, -E, x1, z0, ROAD_Y), slab(x0, z1, x1, E, ROAD_Y),
      slab(-E, -E, x0, z0, 0), slab(x1, -E, E, z0, 0), slab(-E, z1, x0, E, 0), slab(x1, z1, E, E, 0),
    ]),
    new THREE.MeshStandardMaterial({ map: groundTexture(textureSize, anisotropy), roughness: 0.9, metalness: 0 }),
  );
  painted.receiveShadow = true;
  group.add(painted);

  const b = createBatch();
  const CURB = 0xd6c9bd;
  const curbX = (a, c, z) => b.box(c - a, 0.13, 0.18, (a + c) / 2, -0.05, z, CURB, { jitter: 0.05 });
  const curbZ = (a, c, x) => b.box(0.18, 0.13, c - a, x, -0.05, (a + c) / 2, CURB, { jitter: 0.05 });
  for (const [a, c] of [[-E, x0], [x1, E]]) {
    curbX(a, c, z0 - 0.08);
    curbX(a, c, z1 + 0.08);
  }
  for (const [a, c] of [[-E, z0 - 0.17], [z1 + 0.17, E]]) {
    curbZ(a, c, x0 - 0.08);
    curbZ(a, c, x1 + 0.08);
  }

  // Beyond the painted square: dim city floor, with the roads running on.
  const FAR = 90;
  const base = new THREE.PlaneGeometry(240, 240);
  base.rotateX(-Math.PI / 2);
  b.add(base, 0, -0.16, 0, 0x7f737d);
  const len = FAR - E;
  const mid = (FAR + E) / 2;
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  for (const s of [-1, 1]) {
    b.decal(len, z1 - z0, s * mid, ROAD_Y - 0.002, mz, 0x4a4857, 'solid');
    b.decal(x1 - x0, len, mx, ROAD_Y - 0.002, s * mid, 0x4a4857, 'solid');
    for (let v = E + 0.9; v < 60; v += 1.9) {
      b.decal(1.05, 0.14, s * v, ROAD_Y + 0.004, mz, 0xf0bd66, 'solid');
      b.decal(0.14, 1.05, mx, ROAD_Y + 0.004, s * v, 0xf0bd66, 'solid');
    }
  }
  group.add(b.build(materials.shared, { cast: false }));
  return group;
}
