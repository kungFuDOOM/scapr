// Calm, faceted water. A ribbon follows each wandering course; colour stays even
// and the only motion is a small swell, so it never breaks into dark blotches.
import * as THREE from 'three';
import { bridgeAt, coastShoreX, courseRibbons, surfaceHeight } from './terrain.js';

const DEEP = new THREE.Color(0x2c655e);
const FOAM = new THREE.Color(0x93aaa2);
const SAND = new THREE.Color(0x8a7b68);
const MUD = new THREE.Color(0x5c4c3c);
const BANK = new THREE.Color(0x4a5640);

function ribbonGeometry(samples, y) {
  const positions = [];
  const colors = [];
  const bases = [];
  const deep = DEEP;
  const foam = FOAM;
  const color = new THREE.Color();
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const push = (s, side, edge) => {
      positions.push(s.x + nx * s.half * side, y, s.z + nz * s.half * side);
      bases.push(s.x, s.z);
      color.copy(edge ? foam : deep);
      colors.push(color.r, color.g, color.b);
    };
    // two quads: left bank to centre, centre to right bank
    const quad = (s0, s1, side0, side1, edge0, edge1) => {
      const start = positions.length / 3;
      push(s0, side0, edge0);
      push(s1, side0, edge0);
      push(s0, side1, edge1);
      push(s1, side1, edge1);
      return [start, start + 2, start + 1, start + 1, start + 2, start + 3];
    };
    // The normal above uses a's direction for both samples; good enough at this step.
    void quad;
  }
  // Rebuild cleanly with per-sample normals.
  positions.length = 0;
  colors.length = 0;
  bases.length = 0;
  const index = [];
  const row = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    const prev = samples[Math.max(0, i - 1)];
    const next = samples[Math.min(samples.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const reach = s.half + 0.55;
    const verts = [-1, -0.78, -0.4, 0, 0.4, 0.78, 1].map((side) => ({
      x: s.x + nx * reach * side,
      z: s.z + nz * reach * side,
      edge: Math.abs(side) > 0.72,
    }));
    row.push(verts);
  }
  const add = (v) => {
    const n = positions.length / 3;
    positions.push(v.x, y, v.z);
    bases.push(v.x, v.z);
    color.copy(v.edge ? foam : deep);
    colors.push(color.r, color.g, color.b);
    return n;
  };
  for (let i = 1; i < row.length; i++) {
    const a = row[i - 1].map(add);
    const b = row[i].map(add);
    for (let k = 0; k < a.length - 1; k++) {
      index.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.userData.base = bases;
  geometry.userData.y = y;
  return geometry;
}

function coastGeometry() {
  const positions = [];
  const colors = [];
  const index = [];
  const color = new THREE.Color();
  const y = -0.42;
  const z0 = -46;
  const z1 = 34;
  const step = 3;
  const rows = [];
  for (let z = z0; z <= z1; z += step) {
    const shore = coastShoreX(z);
    rows.push([
      { x: shore, z, edge: true },
      { x: (shore + 160) / 2, z, edge: false },
      { x: 160, z, edge: false },
    ]);
  }
  const add = (v) => {
    const n = positions.length / 3;
    positions.push(v.x, y, v.z);
    color.copy(v.edge ? FOAM : DEEP);
    colors.push(color.r, color.g, color.b);
    return n;
  };
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1].map(add);
    const b = rows[i].map(add);
    for (let k = 0; k < a.length - 1; k++) index.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  geometry.userData.base = null;
  geometry.userData.y = y;
  return geometry;
}

/** Curved mud and wet sand along each course, sitting on the sloped bank. */
function bankStrip(samples, waterY) {
  const positions = [];
  const colors = [];
  const index = [];
  const color = new THREE.Color();
  const offsets = [-0.55, 0.3, 1.45, 3.0];
  const tones = [SAND, MUD, MUD, BANK];
  const rows = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (bridgeAt(s.x, s.z)) {
      rows.push(null);
      continue;
    }
    const prevS = samples[Math.max(0, i - 1)];
    const nextS = samples[Math.min(samples.length - 1, i + 1)];
    const dx = nextS.x - prevS.x;
    const dz = nextS.z - prevS.z;
    const len = Math.hypot(dx, dz) || 1;
    const nx = -dz / len;
    const nz = dx / len;
    const side = (sign) => offsets.map((off, k) => {
      const x = s.x + nx * sign * (s.half + off);
      const z = s.z + nz * sign * (s.half + off);
      const land = surfaceHeight(x, z);
      const t = k / (offsets.length - 1);
      return { x, y: waterY + 0.035 + Math.max(0, land - waterY) * t * t, z, tone: tones[k] };
    });
    rows.push([side(1), side(-1)]);
  }
  const add = (v) => {
    const n = positions.length / 3;
    positions.push(v.x, v.y, v.z);
    color.copy(v.tone);
    colors.push(color.r, color.g, color.b);
    return n;
  };
  for (let i = 1; i < rows.length; i++) {
    if (!rows[i] || !rows[i - 1]) continue;
    for (const side of [0, 1]) {
      const a = rows[i - 1][side].map(add);
      const b = rows[i][side].map(add);
      for (let k = 0; k < a.length - 1; k++) {
        index.push(a[k], b[k], a[k + 1], a[k + 1], b[k], b[k + 1]);
      }
    }
  }
  if (!index.length) return null;
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

export function createInlandWater() {
  const group = new THREE.Group();
  const meshes = [];
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    flatShading: true,
    roughness: 0.55,
    metalness: 0.02,
    side: THREE.DoubleSide,
    emissive: 0x0e3330,
    emissiveIntensity: 0.45,
  });
  for (const course of courseRibbons()) {
    const geometry = ribbonGeometry(course.samples, course.y);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    group.add(mesh);
    meshes.push(mesh);
  }
  const shore = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.96,
    metalness: 0,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  for (const course of courseRibbons()) {
    const geometry = bankStrip(course.samples, course.y);
    if (!geometry) continue;
    const mesh = new THREE.Mesh(geometry, shore);
    mesh.receiveShadow = true;
    group.add(mesh);
  }
  const coast = new THREE.Mesh(coastGeometry(), material);
  coast.receiveShadow = true;
  group.add(coast);
  meshes.push(coast);

  function update(time) {
    for (const mesh of meshes) {
      const { base, y } = mesh.geometry.userData;
      if (!base) continue;
      const pos = mesh.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const swell = Math.sin(base[i * 2] * 0.35 + base[i * 2 + 1] * 0.22 + time * 0.7) * 0.028;
        pos.setY(i, y + swell);
      }
      pos.needsUpdate = true;
    }
  }
  return { group, update };
}
