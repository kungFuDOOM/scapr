// Streets, raised pavements and curbs. Each district has its own painted ground.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { createBatch } from './batch.js';
import { groundTexture, GROUND_EXTENT as E } from './textures.js';
import { districtTexture } from './groundPaint.js';
import {
  EW_ROAD, NS_ROAD, WEST_ROAD, EAST_ROAD, SUBURB_LANE, WESTSIDE_LANE, EAST_DOCK_ROAD, ROAD_Y, onRoad,
} from './layout.js';
import {
  DISTRICTS, WATER, WORLD, isWater, onFootBridge, RAVINE, CANAL, RIVER, COAST, BRIDGES,
} from './districts.js';

const FAR = 220; // how far the streets and floor run past the world

const cuts = (a, b, inner) => [a, ...inner.filter((v) => v > a && v < b), b];

/**
 * Flat ground over `rect`, split so road tiles sit lower and nothing covers the
 * sea. `uvRect` is the area the texture maps onto.
 */
function surface(rect, uvRect) {
  const xs = cuts(rect.x0, rect.x1, [
    WEST_ROAD.x0, WEST_ROAD.x1, WESTSIDE_LANE.x1, WATER.x0, NS_ROAD.x0, NS_ROAD.x1,
    EAST_ROAD.x0, EAST_ROAD.x1, SUBURB_LANE.x1,
    RAVINE.x0, CANAL.x0, CANAL.x1, RIVER.x1, COAST.x0,
    ...BRIDGES.flatMap((b) => [b.x0, b.x1]),
  ]);
  const zs = cuts(rect.z0, rect.z1, [
    WEST_ROAD.start, WESTSIDE_LANE.z0, WESTSIDE_LANE.z1, SUBURB_LANE.z0, SUBURB_LANE.z1,
    EW_ROAD.z0, EW_ROAD.z1, EAST_DOCK_ROAD.z0, EAST_DOCK_ROAD.z1, NS_ROAD.end, WATER.z0, WEST_ROAD.end,
    RAVINE.z0, RAVINE.z1, CANAL.z0, RIVER.z0, RIVER.z1, COAST.z0, COAST.z1,
    ...BRIDGES.flatMap((b) => [b.z0, b.z1]),
  ]);
  const parts = [];
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
      const mx = (x0 + x1) / 2;
      const mz = (z0 + z1) / 2;
      if (isWater(mx, mz) || onFootBridge(mx, mz)) continue;
      const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
      g.rotateX(-Math.PI / 2);
      g.translate(mx, onRoad(mx, mz) ? ROAD_Y : 0, mz);
      const pos = g.attributes.position;
      const uv = g.attributes.uv;
      for (let v = 0; v < pos.count; v++) {
        uv.setXY(v, (pos.getX(v) - uvRect.x0) / (uvRect.x1 - uvRect.x0), 1 - (pos.getZ(v) - uvRect.z0) / (uvRect.z1 - uvRect.z0));
      }
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((p) => p.dispose());
  return merged;
}

export function createGround(materials, { textureSize, anisotropy }) {
  const group = new THREE.Group();
  const painted = (geometry, map, span) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ map, roughness: 0.96, metalness: 0 }));
    materials.tune(mesh.material, {
      ground: true,
      shift: new THREE.Vector2(2 / Math.max(span.x, 1), 2 / Math.max(span.z, 1)),
    });
    mesh.receiveShadow = true;
    group.add(mesh);
  };
  // Low on purpose, so texels show at walking distance: 16 px/unit (12 on touch).
  const pixelsPerUnit = Math.round(textureSize / 128);
  for (const d of DISTRICTS) {
    const span = { x: d.bounds.x1 - d.bounds.x0, z: d.bounds.z1 - d.bounds.z0 };
    if (d.id === 'downtown') {
      painted(surface(d.bounds, { x0: -E, z0: -E, x1: E, z1: E }), groundTexture(pixelsPerUnit, anisotropy), { x: E * 2, z: E * 2 });
    } else {
      painted(surface(d.bounds, d.bounds), districtTexture(d.id, pixelsPerUnit, anisotropy), span);
    }
  }

  const b = createBatch();
  const CURB = 0x9b978b;
  const { z0, z1 } = EW_ROAD;
  const { x0, x1, end } = NS_ROAD;
  const curbX = (a, c, z) => b.box(c - a, 0.13, 0.18, (a + c) / 2, -0.05, z, CURB, { jitter: 0.12, tex: 'concrete' });
  const curbZ = (a, c, x) => b.box(0.18, 0.13, c - a, x, -0.05, (a + c) / 2, CURB, { jitter: 0.12, tex: 'concrete' });
  for (const [a, c] of [[-92, WEST_ROAD.x0], [WEST_ROAD.x1, x0], [x1, EAST_ROAD.x0], [EAST_ROAD.x1, 92]]) {
    curbX(a, c, z0 - 0.08);
    curbX(a, c, z1 + 0.08);
  }
  for (const [a, c] of [[-60, z0 - 0.17], [z1 + 0.17, end - 3.6]]) {
    curbZ(a, c, x0 - 0.08);
    curbZ(a, c, x1 + 0.08);
  }

  // Dim apron outside the playable world only, so rivers are not paved over.
  const floor = (a, c, d, e) => {
    if (d - a < 1 || e - c < 1) return;
    const g = new THREE.PlaneGeometry(d - a, e - c);
    g.rotateX(-Math.PI / 2);
    b.add(g, (a + d) / 2, -0.16, (c + e) / 2, 0x64615a, { tex: 'concrete' });
  };
  floor(-FAR, WORLD.z0, WORLD.x0, WORLD.z1);
  floor(WORLD.x1, WORLD.z0, FAR, WATER.z0);
  floor(-FAR, -FAR, FAR, WORLD.z0);
  floor(-FAR, WORLD.z1, WATER.x0, FAR);
  const mz = (z0 + z1) / 2;
  const mx = (x0 + x1) / 2;
  const run = (from, to, alongX) => {
    const len = to - from;
    const mid = (from + to) / 2;
    if (alongX) b.decal(len, z1 - z0, mid, ROAD_Y - 0.002, mz, 0x4b4a43, 'solid', { tex: 'asphalt' });
    else b.decal(x1 - x0, len, mx, ROAD_Y - 0.002, mid, 0x4b4a43, 'solid', { tex: 'asphalt' });
    for (let v = from + 0.5; v < to - 1; v += 1.9) {
      if (alongX) b.decal(1.05, 0.14, v, ROAD_Y + 0.004, mz, 0xab8e44, 'solid');
      else b.decal(0.14, 1.05, mx, ROAD_Y + 0.004, v, 0xab8e44, 'solid');
    }
  };
  run(WORLD.x0 - 18, WORLD.x0, true);
  run(WORLD.z0 - 18, WORLD.z0, false);
  group.add(b.build(materials.shared, { cast: false }));
  return group;
}
