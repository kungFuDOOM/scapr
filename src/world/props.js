// Street furniture, the plaza, the park and its fountain. All static geometry
// goes into one batch.
import * as THREE from 'three';
import { createBatch, rngFor } from './batch.js';
import { toCell, cellCenter } from './grid.js';
import { FOUNTAIN, PARK, ROAD_Y, TREES, ROCKS, onRoad } from './layout.js';
import { addParkedCars } from './cars.js';
import { DECOR_KINDS, decorTree } from './flora.js';
import { LIGHTS, BENCHES, PLANTERS, BINS, PATH_LAMPS, SIGNPOSTS, cafeTable } from './furniture.js';

const DARK = 0x2c2d40;
const STEEL = 0x747b8e;
const STONE = 0xd2c4b6;
const WOOD = 0xb67a58;
const TEAL = 0x2f7f83;
const CORAL = 0xdd7260;
const AMBER = 0xeaa740;
const WARM = 0xffc17a;
const LEAVES = [0x5f8f68, 0x78a06a, 0x4d8070];
const HALF_PI = Math.PI / 2;

export function createProps(grid, materials) {
  const b = createBatch();
  const rng = rngFor('lawns');

  const block = (x, z) => {
    const c = toCell(x, z);
    const target = cellCenter(c.i, c.j);
    grid.blockWhere((px, pz) => px === target.x && pz === target.z);
  };
  const shadow = (x, z, w, d, y = 0.014) => b.decal(w, d, x, y, z, 0x120d22, 'ao:round');
  const pool = (x, z, size, hex) => b.decal(size, size, x, 0.026, z, hex, 'pool');
  const bush = (x, y, z, r, hex = LEAVES[Math.floor(rng() * 3)]) =>
    b.ico(r, 0, x, y, z, hex, { bucket: 'leaf', ao: 0.55, jitter: 0.18, ry: rng() * 6 });

  /** Pole at (x, z) with its head reaching toward `ry`. */
  function streetlight(x, z, ry, style) {
    block(x, z);
    let reach = 0;
    b.at(x, 0, z, ry, () => { reach = LIGHTS[style](b); });
    const tint = style === 'curve' ? 0x4f5f74 : 0x7d4a26;
    pool(x + Math.sin(ry) * reach, z + Math.cos(ry) * reach, 5.2, tint);
    shadow(x, z, 0.9, 0.9);
  }

  function trafficLight(x, z, ry, green) {
    block(x, z);
    b.at(x, 0, z, ry, () => {
      b.cyl(0.07, 0.1, 2.8, 6, 0, 1.4, 0, DARK, { bucket: 'metal' });
      b.round(0.28, 0.78, 0.24, 0.06, 0, 3.05, 0, DARK);
      [0xff4d4d, 0xffbe3d, 0x4dffc0].forEach((hex, k) => {
        const on = green ? k === 2 : k === 0;
        b.box(0.13, 0.13, 0.05, 0, 3.3 - k * 0.24, 0.13, hex, { bucket: 'glow', boost: on ? 3 : 0.16 });
      });
      b.box(0.2, 0.26, 0.12, 0, 1.15, 0.1, AMBER);
    });
    shadow(x, z, 0.7, 0.7);
  }

  function bench(x, z, ry, style) {
    block(x, z);
    const hex = rngFor('bench', x, z).pick([TEAL, CORAL, AMBER, 0x55607c]);
    b.at(x, 0, z, ry, () => BENCHES[style](b, hex));
    shadow(x, z, 1.4, 1);
  }

  function planter(x, z, style, hex = STONE) {
    block(x, z);
    b.at(x, 0, z, 0, () => PLANTERS[style](b, rngFor('planter', x, z), hex));
    shadow(x, z, 1.5, 1.5);
  }

  function sign(x, z, style, ry = 0, hex = AMBER) {
    b.at(x, 0, z, ry, () => SIGNPOSTS[style](b, hex));
    shadow(x, z, 0.6, 0.6);
  }

  function bollard(x, z) {
    b.cyl(0.075, 0.09, 0.55, 8, x, 0.27, z, DARK, { bucket: 'metal' });
    b.cyl(0.082, 0.082, 0.07, 8, x, 0.47, z, WARM, { bucket: 'glow', boost: 1.8 });
  }

  function bin(x, z, style) {
    block(x, z);
    b.at(x, 0, z, 0, () => BINS[style](b));
    shadow(x, z, 0.8, 0.8);
  }

  function hydrant(x, z, hex = CORAL) {
    block(x, z);
    b.cyl(0.17, 0.19, 0.08, 8, x, 0.04, z, hex);
    b.cyl(0.12, 0.13, 0.42, 8, x, 0.28, z, hex, { ao: 0.7 });
    b.ico(0.13, 0, x, 0.5, z, hex);
    b.cyl(0.055, 0.055, 0.36, 6, x, 0.33, z, 0xf0cdb2, { rz: HALF_PI });
    shadow(x, z, 0.6, 0.6);
  }

  // ---- street lighting and signals; each stretch of street has its own post
  streetlight(-15.5, -6.5, 0, 'twin');
  for (const x of [4.5, 11.5, 18.5]) streetlight(x, -6.5, 0, 'heritage');
  streetlight(-14.5, 0.5, Math.PI, 'twin');
  for (const x of [9.5, 18.5]) streetlight(x, 0.5, Math.PI, 'curve');
  streetlight(-9.5, -15.5, HALF_PI, 'arm');
  for (const z of [7.5, 15.5]) streetlight(-9.5, z, HALF_PI, 'arm');
  streetlight(-2.5, -15.5, -HALF_PI, 'heritage');
  for (const z of [7.5, 17.5]) streetlight(-2.5, z, -HALF_PI, 'curve');
  trafficLight(-9.5, -6.5, -HALF_PI, true);
  trafficLight(-2.5, -6.5, Math.PI, false);
  trafficLight(-9.5, 0.5, 0, false);
  trafficLight(-2.5, 0.5, HALF_PI, true);
  for (const x of [-1.2, 0, 1.2]) bollard(x, 0.3);
  for (const x of [-11.9, -10.8]) bollard(x, 0.3);
  for (const x of [-1.2, 0]) bollard(x, -6.3);
  for (const z of [1.8, 3]) bollard(-2.75, z);

  // ---- bus shelter on the south pavement
  for (const x of [4.5, 5.5, 6.5]) block(x, 1.5);
  for (const x of [4.15, 6.85]) {
    for (const z of [1.15, 1.85]) b.box(0.08, 2.3, 0.08, x, 1.15, z, DARK, { bucket: 'metal' });
  }
  b.round(3.1, 0.14, 1.15, 0.06, 5.5, 2.36, 1.45, TEAL, { bucket: 'metal' });
  b.box(2.7, 0.05, 0.08, 5.5, 2.26, 0.98, WARM, { bucket: 'glow', boost: 2.2 });
  b.box(1.85, 1.55, 0.05, 5.1, 1.2, 1.86, 0xa9dbe0, { bucket: 'clear' });
  b.box(0.8, 1.35, 0.1, 6.42, 1.2, 1.83, DARK);
  b.panel(0.7, 1.15, 6.42, 1.22, 1.77, 'sign:bus', { ry: Math.PI });
  b.panel(0.7, 1.15, 6.42, 1.22, 1.89, 'sign:bus');
  b.box(1.9, 0.09, 0.38, 5.2, 0.5, 1.62, WOOD);
  for (const x of [4.45, 5.95]) b.box(0.07, 0.48, 0.3, x, 0.24, 1.62, DARK);
  b.cyl(0.04, 0.04, 2.4, 6, 3.75, 1.2, 0.6, STEEL, { bucket: 'metal' });
  b.cyl(0.25, 0.25, 0.07, 12, 3.75, 2.5, 0.6, AMBER, { rx: HALF_PI, bucket: 'glow', boost: 1.3 });
  pool(5.5, 1.1, 3.8, 0x6a4326);
  shadow(5.5, 1.5, 4.2, 2);
  // SCAPER sign on the shelter roof: low enough to sit in the default view.
  // One panel per face, so the lettering is never mirrored.
  b.box(2.76, 1.42, 0.12, 5.5, 3.14, 1.45, DARK);
  b.panel(2.6, 1.3, 5.5, 3.14, 1.52, 'sign:billboard');
  b.panel(2.6, 1.3, 5.5, 3.14, 1.38, 'sign:billboard', { ry: Math.PI });

  // ---- food cart in the plaza
  const cx = 8;
  const cz = 7.5;
  for (const x of [7.5, 8.5]) block(x, cz);
  b.round(1.65, 0.78, 0.85, 0.09, cx, 0.76, cz, TEAL, { ao: 0.75 });
  b.box(1.78, 0.09, 0.98, cx, 1.2, cz, 0xf0e2cf);
  b.box(1.3, 0.34, 0.03, cx, 0.78, cz + 0.44, 0xffe3ae, { bucket: 'glow', boost: 1.15, ao: 0.7 });
  for (const [dx, w] of [[-0.42, 0.34], [0.02, 0.42], [0.45, 0.28]]) b.box(w, 0.045, 0.035, cx + dx, 0.82, cz + 0.462, DARK);
  for (const dx of [-0.62, 0.62]) {
    b.cyl(0.3, 0.3, 0.12, 12, cx + dx, 0.3, cz + 0.45, DARK, { rx: HALF_PI });
    b.cyl(0.11, 0.11, 0.14, 8, cx + dx, 0.3, cz + 0.45, AMBER, { rx: HALF_PI });
  }
  for (const [dx, hex] of [[-0.55, CORAL], [-0.3, AMBER], [0.5, 0xf2e6d8]]) b.cyl(0.08, 0.07, 0.22, 8, cx + dx, 1.35, cz + 0.15, hex);
  b.cyl(0.035, 0.035, 1.5, 6, cx, 1.95, cz, STEEL, { bucket: 'metal' });
  for (let k = 0; k < 10; k++) {
    const wedge = new THREE.ConeGeometry(1.25, 0.5, 2, 1, true, (k / 10) * Math.PI * 2, Math.PI / 5);
    b.add(wedge, cx, 2.75, cz, k % 2 ? 0xf6ead9 : CORAL);
    const under = new THREE.CircleGeometry(1.24, 2, (k / 10) * Math.PI * 2, Math.PI / 5);
    under.rotateX(Math.PI / 2);
    under.rotateY(-HALF_PI);
    b.add(under, cx, 2.5, cz, 0x9a5a58);
  }
  b.ico(0.1, 0, cx, 3.05, cz, AMBER);
  pool(cx, cz + 0.6, 3.6, 0x6e4528);
  shadow(cx, cz, 2.8, 1.9);

  // ---- plaza furniture and festoon lights
  planter(-0.5, 2.5, 'tree', 0xd2c4b6);
  planter(9.5, 2.5, 'pot');
  planter(-0.5, 6.5, 'square');
  bench(2.5, 9.5, Math.PI, 'stone');
  bench(6.5, 9.5, Math.PI, 'stone');
  bench(9.5, 8.5, -HALF_PI, 'loop');
  bin(3.5, 1.5, 'twin');
  sign(-0.65, 4.4, 'wayfinder');
  sign(7.1, 6.55, 'aframe', 0.5, CORAL);

  const posts = [[-0.6, 2.4], [-0.6, 9.7], [9.7, 9.7], [9.7, 2.4]];
  for (const [x, z] of posts) {
    block(x, z);
    b.cyl(0.045, 0.06, 3.2, 6, x, 1.6, z, DARK, { bucket: 'metal' });
    b.ico(0.08, 0, x, 3.22, z, AMBER);
  }
  for (let k = 0; k < 3; k++) {
    const [ax, az] = posts[k];
    const [bx, bz] = posts[k + 1];
    const n = 15;
    let last = null;
    for (let s = 0; s <= n; s++) {
      const t = s / n;
      const p = [ax + (bx - ax) * t, 3.14 - Math.sin(t * Math.PI) * 0.5, az + (bz - az) * t];
      if (last) {
        const dx = p[0] - last[0];
        const dy = p[1] - last[1];
        const dz = p[2] - last[2];
        const run = Math.hypot(dx, dz);
        b.box(0.015, 0.015, Math.hypot(run, dy), (p[0] + last[0]) / 2, (p[1] + last[1]) / 2, (p[2] + last[2]) / 2, DARK,
          { bucket: 'glow', ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, run) });
      }
      if (s > 0 && s < n) b.ico(0.065, 0, p[0], p[1] - 0.09, p[2], WARM, { bucket: 'glow', boost: 3 });
      last = p;
    }
  }

  // ---- pavement life by the shops
  for (const [x, z, shape, hex] of [[-0.5, -7.5, 'dome', CORAL], [3.5, -7.5, 'square', TEAL]]) {
    block(x, z);
    b.at(x, 0, z, 0, () => cafeTable(b, shape, hex));
    shadow(x, z, 1.8, 1.3);
  }
  planter(4.5, -7.5, 'trough', 0x55607c);
  planter(11.5, -7.5, 'topiary', 0x55607c);
  planter(-11.5, -7.5, 'trough', 0xe9a23b);
  planter(17.5, -7.5, 'topiary', 0xcdbfa8);
  sign(0.75, -7.6, 'aframe', 0.25, CORAL);
  sign(7, -7.55, 'aframe', -0.3, 0x4ff0e0);
  sign(-13.2, -7.5, 'aframe', 0.2);
  sign(-10.4, -6.45, 'street');
  sign(-2.6, 1.4, 'street');
  sign(13.4, 0.35, 'parking', HALF_PI);
  sign(-9.3, 11.2, 'parking');
  bin(10.5, -6.5, 'slats');
  bin(-9.5, -9.5, 'drum');
  bin(-10.5, 6.5, 'twin');
  hydrant(-2.5, -9.5);
  hydrant(14.5, 0.5, AMBER);
  hydrant(-9.5, 4.5, 0xc9554a);
  hydrant(-12.5, -6.5, AMBER);
  bench(-9.5, -11.5, HALF_PI, 'slat');
  bench(-2.5, 12.5, HALF_PI, 'loop');
  bench(15.5, 1.5, Math.PI, 'slat');
  bench(-13.5, 1.5, Math.PI, 'loop');

  // ---- alleys: bins and crates
  for (const [x, z, hex] of [[1.5, -14.5, TEAL], [8.5, -14.5, 0x55607c], [-15.5, -14.5, CORAL], [16.5, -14.5, TEAL]]) {
    block(x - 0.4, z);
    block(x + 0.4, z);
    const lid = rngFor('dumpster', x, z).range(0.04, 0.14);
    b.round(1.5, 0.8, 0.72, 0.07, x, 0.55, z, hex, { ao: 0.65 });
    b.box(1.58, 0.1, 0.8, x, 1, z, DARK, { rx: lid });
    shadow(x, z, 2.3, 1.4);
  }
  [[4.5, -13.5, 'crates'], [-11.5, -13.5, 'barrels'], [11.5, -14.5, 'crates']].forEach(([x, z, kind]) => {
    block(x, z);
    if (kind === 'barrels') {
      for (const [dx, dz, hex] of [[-0.2, 0.05, 0x4f8288], [0.22, -0.08, 0xb5604e]]) {
        b.cyl(0.22, 0.22, 0.72, 10, x + dx, 0.36, z + dz, hex, { ao: 0.7 });
        b.cyl(0.235, 0.235, 0.05, 10, x + dx, 0.52, z + dz, DARK, { bucket: 'metal' });
      }
    } else {
      const turn = rngFor('crates', x, z).range(0.2, 0.8);
      b.box(0.66, 0.66, 0.66, x, 0.33, z, WOOD, { jitter: 0.15, ao: 0.7 });
      b.box(0.46, 0.46, 0.46, x + 0.08, 0.89, z, 0xc89468, { ry: turn, jitter: 0.15 });
    }
    shadow(x, z, 1.2, 1.2);
  });

  // ---- fountain
  const { x: fx, z: fz, r } = FOUNTAIN;
  grid.blockWhere((x, z) => Math.hypot(x - fx, z - fz) < r + 0.1);
  const ring = (radius, tube, y, hex) => {
    const g = new THREE.TorusGeometry(radius, tube, 4, 16);
    g.rotateX(HALF_PI);
    b.add(g, fx, y, fz, hex, { jitter: 0.07 });
  };
  b.cyl(r, r + 0.08, 0.2, 16, fx, 0.1, fz, 0x356f7c);
  ring(r - 0.05, 0.24, 0.3, STONE);
  ring(r - 0.05, 0.09, 0.5, 0xf0e4d6);
  b.cyl(0.28, 0.42, 1.1, 8, fx, 0.7, fz, STONE, { ao: 0.7 });
  b.cyl(0.82, 0.4, 0.28, 12, fx, 1.34, fz, STONE, { ao: 0.75 });
  b.cyl(0.72, 0.72, 0.04, 12, fx, 1.49, fz, 0x7fd8dc, { bucket: 'glow', boost: 0.9 });
  b.cyl(0.08, 0.14, 0.45, 8, fx, 1.7, fz, STONE);
  b.ico(0.13, 0, fx, 1.98, fz, AMBER, { bucket: 'metal' });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    b.ico(0.08, 0, fx + Math.cos(a) * 1.4, 0.33, fz + Math.sin(a) * 1.4, 0x9ff4ee, { bucket: 'glow', boost: 2.2 });
  }
  shadow(fx, fz, r * 3, r * 3);

  // ---- park planting (walk-through)
  const taken = [...TREES, ...ROCKS];
  const free = (x, z, pad) =>
    !onRoad(x, z) && Math.hypot(x - fx, z - fz) > r + 1.1 && taken.every(([tx, tz]) => Math.hypot(tx - x, tz - z) > pad);
  const lawns = [[PARK.x0 + 0.4, PARK.z0 + 0.4, 20, 20, 340], [-20, 19.6, -11.4, 24, 40], [-11.9, 9.4, -11.4, 20, 20], [20, 10.4, 25, 25, 70], [-1, 20, 20, 25, 100]];
  for (const [x0, z0, x1, z1, count] of lawns) {
    for (let k = 0; k < count; k++) {
      const x = x0 + rng() * (x1 - x0);
      const z = z0 + rng() * (z1 - z0);
      if (!free(x, z, 0.7)) continue;
      if (k % 9 === 0) {
        const hex = [CORAL, 0xf7d98e, 0xf3ece4, 0xc58fc4][k % 4];
        for (let n = 0; n < 4; n++) {
          const px = x + rng() * 0.5 - 0.25;
          const pz = z + rng() * 0.5 - 0.25;
          b.cyl(0.012, 0.012, 0.16, 3, px, 0.08, pz, 0x4f7a52);
          b.ico(0.055, 0, px, 0.18, pz, hex, { bucket: 'glow', boost: 0.55 });
        }
      } else if (k % 31 === 1) {
        bush(x, 0.14, z, 0.28);
        bush(x + 0.27, 0.09, z + 0.12, 0.18);
      } else {
        b.cone(0.07, 0.2 + rng() * 0.12, 3, x, 0.09, z, [0x7fa46a, 0x5c8660, 0x93ad6c][k % 3], { bucket: 'leaf', ry: rng() * 3 });
      }
    }
  }
  bench(4.5, 15.5, HALF_PI, 'log');
  bench(9.5, 15.5, -HALF_PI, 'log');
  bench(7.5, 17.5, Math.PI, 'slat');
  sign(4.9, 10.45, 'wayfinder', 1.1);
  [[3.5, 11.5, 1], [10.5, 13.5, 1], [5.5, 18.5, 2], [15.5, 15.5, 2], [-11.5, 10.5, 0]].forEach(([x, z, style]) => {
    // low path lamps
    block(x, z);
    b.at(x, 0, z, 0, () => PATH_LAMPS[style](b));
    pool(x, z, 3.2, 0x74472a);
  });
  // scenery trees just past the walkable edge, where nobody will try to chop them
  [[21.2, 11], [21.6, 14.5], [21.1, 18], [22, 21.6], [17, 21.4], [13.5, 22], [3, 21.3], [-0.5, 22.2],
    [-12.5, 21.4], [-17, 21.8], [-21.4, 16], [-21.2, 11.5], [21.3, -17], [22.4, 2.5]].forEach(([x, z], k) => {
    const tree = rngFor('edge', x, z);
    decorTree(b, DECOR_KINDS[k % DECOR_KINDS.length], x, 0, z, tree.range(0.75, 1.05), tree);
  });

  // ---- rock garden dressing
  for (let k = 0; k < 40; k++) {
    const x = -19 + rng() * 7.2;
    const z = 10.7 + rng() * 8.5;
    if (free(x, z, 0.75)) b.rock(0.06 + rng() * 0.1, x, 0.04, z, [0x8f8290, 0xaa9c9a, 0x716879][k % 3]);
  }
  for (const [x, z] of [[-11.5, 11.5], [-11.5, 15.5], [-16.5, 9.5], [-14.5, 9.5]]) {
    // works barrier
    block(x, z);
    b.cone(0.17, 0.52, 8, x, 0.3, z, 0xf08a45);
    b.cyl(0.095, 0.12, 0.1, 8, x, 0.32, z, 0xfaf2e8);
    b.box(0.4, 0.06, 0.4, x, 0.03, z, DARK);
  }

  addParkedCars(b, grid);

  // Drains of light along the road edge near the junction.
  for (const [x, z] of [[-9.1, -6.1], [-2.9, 0.1], [-2.9, -6.1], [-9.1, 0.1]]) b.decal(0.28, 0.28, x, ROAD_Y + 0.13, z, 0xffc17a, 'glow', { boost: 1.2 });

  return b.build(materials.shared);
}

/** Animated fountain water: rippling basin plus arcs of droplets. */
export function createWater() {
  const group = new THREE.Group();
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]);
  const surface = new THREE.Mesh(
    new THREE.CircleGeometry(FOUNTAIN.r - 0.18, 32),
    new THREE.ShaderMaterial({
      uniforms,
      fog: true,
      vertexShader: `
        varying vec2 vUv;
        #include <fog_pars_vertex>
        void main() {
          vUv = uv * 2.0 - 1.0;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `
        uniform float time;
        varying vec2 vUv;
        #include <fog_pars_fragment>
        void main() {
          float r = length(vUv);
          float wave = sin(r * 26.0 - time * 3.2) * 0.5 + 0.5;
          float swirl = sin(vUv.x * 9.0 + time) * sin(vUv.y * 11.0 - time * 1.3);
          vec3 color = mix(vec3(0.03, 0.17, 0.23), vec3(0.09, 0.42, 0.46), r * 0.7 + swirl * 0.22);
          color += vec3(0.95, 0.55, 0.38) * smoothstep(0.86, 1.0, wave) * 0.28 * (1.0 - r * 0.4);
          color += vec3(0.5, 1.0, 0.95) * smoothstep(0.62, 0.95, swirl) * 0.3;
          gl_FragColor = vec4(color, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          #include <fog_fragment>
        }`,
    }),
  );
  surface.rotation.x = -HALF_PI;
  surface.position.set(FOUNTAIN.x, 0.36, FOUNTAIN.z);
  group.add(surface);

  const COUNT = 96;
  const drops = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.05, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbdf3f2).multiplyScalar(1.25) }),
    COUNT,
  );
  drops.frustumCulled = false;
  group.add(drops);
  const dummy = new THREE.Object3D();

  function update(time) {
    surface.material.uniforms.time.value = time;
    for (let k = 0; k < COUNT; k++) {
      const jet = k % 12;
      const t = (time * 0.85 + (k / COUNT) * 8 + jet * 0.07) % 1;
      const a = (jet / 12) * Math.PI * 2;
      const reach = 0.12 + t * 1.25;
      dummy.position.set(FOUNTAIN.x + Math.cos(a) * reach, 1.95 + t * 1.6 - t * t * 3.2, FOUNTAIN.z + Math.sin(a) * reach);
      dummy.scale.setScalar(1.1 - t * 0.55);
      dummy.updateMatrix();
      drops.setMatrixAt(k, dummy.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  }
  update(0);

  return { group, update };
}
