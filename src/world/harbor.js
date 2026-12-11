// Harbor Row: quay, piers, dock yard, fishing shack, the sea and fishing spots.
import * as THREE from 'three';
import { rngFor } from './batch.js';
import { CONTAINER_STACKS, PIERS, STRUCTURES, WATER, isWater } from './districts.js';

const DARK = 0x292a27;
const TIMBER = 0x584432;
const BOARD = [0x7a6850, 0x6e5d48, 0x857258, 0x645442];
const STEEL = 0x6c716e;
const AMBER = 0xa8802c;
const CORAL = 0x8c4a38;
const BONE = 0xaeaa9a;
const RUST = 0x82492e;
const HALF_PI = Math.PI / 2;
const BOXES = [0x8a4a38, 0x3d5e5c, 0x96763a, 0x45546a, 0x68705c, 0x7a4c34];

export function buildHarbor({ grid, chunks, kit }) {
  grid.blockWhere(isWater);

  function pier({ x0, z0, x1, z1 }) {
    const rng = rngFor('pier', x0, z0);
    for (let z = z0; z < z1 - 0.01; z += 0.5) {
      chunks.at(x0, z).box(x1 - x0, 0.12, 0.45, (x0 + x1) / 2, -0.055, z + 0.25, rng.pick(BOARD), { jitter: 0.16, tex: 'planks' });
    }
    const b = chunks.at((x0 + x1) / 2, (z0 + z1) / 2);
    for (const x of [x0 + 0.07, x1 - 0.07]) b.box(0.16, 0.2, z1 - z0, x, -0.13, (z0 + z1) / 2, TIMBER);
    for (const z of [z0 + 0.07, z1 - 0.07]) b.box(x1 - x0, 0.2, 0.16, (x0 + x1) / 2, -0.14, z, TIMBER);
    const spans = Math.ceil((x1 - x0) / 3);
    for (let k = 0; k <= spans; k++) {
      const x = x0 + 0.2 + (k * (x1 - x0 - 0.4)) / spans;
      for (let z = z0 + 0.4; z <= z1; z += 2.6) b.cyl(0.13, 0.15, 1.3, 6, x, -0.65, z, 0x453628, { ao: 0.5, tex: 'planks' });
    }
  }
  PIERS.forEach(pier);

  // stone quay wall along both sea edges
  for (let x = WATER.x0; x < 94; x += 8) {
    chunks.at(x, 33).box(8, 0.62, 0.3, x + 4, -0.42, WATER.z0 - 0.12, 0x77756a, { ao: 0.5, jitter: 0.12, tex: 'stone' });
  }
  for (let z = WATER.z0; z < 58; z += 8) {
    chunks.at(-23, z).box(0.3, 0.62, 8, WATER.x0 + 0.1, -0.42, z + 4, 0x77756a, { ao: 0.5, jitter: 0.12, tex: 'stone' });
  }

  // mooring bollards on the quay lip, clear of the pier mouths
  for (let x = -21; x < 59; x += 2.5) {
    if ((x > 5.4 && x < 10.6) || (x > 27.4 && x < 31.6)) continue;
    grid.blockTile(x, 33.5);
    kit.bollard(x, 33.5);
  }
  for (const [x, z] of [[-1.6, 47.6], [18.6, 47.6], [-1.6, 45.4], [18.6, 45.4], [44.6, 42.6], [44.6, 40.4]]) kit.bollard(x, z);

  // deck lamps
  for (const [x, z, ry] of [[6.5, 44.5, HALF_PI], [9.5, 44.5, -HALF_PI], [30.5, 34.5, -HALF_PI], [36.5, 40.5, 0]]) kit.lamp(x, z, ry);
  for (const x of [-18.5, -10.5, -0.5, 18.5, 24.5, 36.5]) kit.lamp(x, 32.5, 0, 'curve');
  for (const x of [-14.5, 2.5, 21.5, 34.5]) kit.bench(x, 31.5, 0, 'slat');
  kit.bin(4.5, 31.5, 'drum');
  kit.crossing('z', 24.2, -9, -3);

  // ---- the fishing shack
  const blockFootprint = ({ x0, z0, x1, z1 }) => grid.blockRect(x0, z0, x1, z1);
  blockFootprint(STRUCTURES.shack);
  kit.shadow(14.5, 28, 6.8, 5.8);
  kit.place(14.5, 28, 0, (b) => {
    b.box(4.6, 2.3, 3.4, 0, 1.15, -0.1, 0x56706e, { ao: 0.6, jitter: 0.12, tex: 'planks' });
    for (let x = -2.1; x <= 2.1; x += 0.52) b.box(0.05, 2.3, 0.04, x, 1.15, 1.63, 0x40524e);
    b.prism([[-2.05, 0], [2.05, 0], [0, 1.45]], 5.1, 0, 2.3, -0.1, RUST, { ry: 0, ao: 0.75, tex: 'corrugated' });
    b.box(0.95, 1.6, 0.12, -1.1, 0.8, 1.64, 0x4c3a2c, { tex: 'planks' });
    b.box(1.45, 0.85, 0.08, 0.95, 1.25, 1.64, DARK);
    b.box(1.28, 0.7, 0.05, 0.95, 1.25, 1.69, 0xb09260, { bucket: 'glow', boost: 0.75, ao: 0.5 });
    b.box(0.06, 0.7, 0.04, 0.95, 1.25, 1.73, DARK);
    b.box(1.7, 0.1, 0.4, 0.95, 0.78, 1.8, TIMBER, { tex: 'planks' });
    b.box(3.3, 0.86, 0.12, 0, 2.55, 2.0, DARK);
    b.panel(3.15, 0.79, 0, 2.55, 2.07, 'sign:bait');
    b.cyl(0.18, 0.18, 1.1, 8, 1.6, 3.5, -0.6, 0x5a5666);
    // rods against the wall and a hanging float
    for (const [x, lean] of [[-2.05, 0.16], [-1.85, 0.08]]) b.cyl(0.018, 0.03, 2.5, 4, x, 1.2, 1.78, AMBER, { rz: lean });
    b.ico(0.22, 0, 2.05, 1.5, 1.8, CORAL);
    b.cyl(0.225, 0.225, 0.09, 10, 2.05, 1.5, 1.8, BONE);
  });
  kit.pool(14.5, 30.8, 4.4, 0x6e4528);
  kit.barrels(17.5, 28.5);
  kit.crate(11.5, 28.5);
  kit.crate(17.5, 30.5);

  // ---- net racks and a vaulted warehouse to the west
  blockFootprint(STRUCTURES.warehouse);
  kit.shadow(-16.5, 27.5, 9.4, 6.8);
  kit.place(-16.5, 27.5, 0, (b) => {
    b.box(6.6, 2.2, 4.4, 0, 1.1, 0, 0x7a4a3a, { ao: 0.55, tex: 'brick' });
    const vault = new THREE.CylinderGeometry(0.5, 0.5, 4.6, 10, 1, false, HALF_PI, Math.PI);
    vault.rotateX(HALF_PI);
    b.add(vault, 0, 2.2, 0, 0x777d78, { scale: [6.8, 2.4, 1], jitter: 0.16, tex: 'corrugated' });
    for (const x of [-1.7, 1.2]) {
      b.box(1.9, 1.7, 0.1, x, 0.85, 2.22, 0x42504e, { tex: 'corrugated' });
      for (let y = 0.2; y < 1.7; y += 0.28) b.box(1.9, 0.04, 0.04, x, y, 2.28, 0x606c68);
      b.box(2.1, 0.14, 0.14, x, 1.76, 2.25, RUST, { bucket: 'metal' });
    }
    b.box(0.5, 0.16, 0.14, -0.25, 2.0, 2.26, 0xcfae72, { bucket: 'glow', boost: 1.4 });
  });
  for (const x of [-9.5, 20.5]) {
    solidRack(x, 28.5);
  }
  function solidRack(x, z) {
    grid.blockRect(x - 1.5, z - 0.5, x + 0.5, z + 0.5);
    kit.shadow(x - 0.5, z, 2.8, 1.1);
    kit.place(x - 0.5, z, 0, (b) => {
      for (const dx of [-0.85, 0.85]) b.box(0.1, 1.5, 0.1, dx, 0.75, 0, TIMBER);
      b.box(1.9, 0.08, 0.08, 0, 1.46, 0, TIMBER);
      for (let k = -7; k <= 7; k++) b.box(0.025, 1.0, 0.025, k * 0.11, 0.92, (k % 2) * 0.03, 0x6f8f8a, { rz: 0.12 * (k % 3) });
      for (const dx of [-0.5, 0.1, 0.62]) b.ico(0.12, 0, dx, 1.33, 0.08, dx > 0 ? AMBER : CORAL);
    });
  }

  // ---- container stacks on the dock yard
  const container = (b, x, y, z, hex) => {
    b.box(4.7, 1.45, 1.8, x, y + 0.73, z, hex, { ao: 0.65, jitter: 0.12, tex: 'corrugated' });
    for (let k = -2.1; k <= 2.1; k += 0.42) {
      for (const dz of [-0.92, 0.92]) b.box(0.1, 1.25, 0.05, x + k, y + 0.73, z + dz, hex);
    }
    for (const dy of [0.04, 1.43]) b.box(4.74, 0.09, 1.9, x, y + dy, z, RUST, { jitter: 0.3 });
    for (const dz of [-0.45, 0.45]) b.box(0.05, 1.25, 0.07, x + 2.38, y + 0.73, z + dz, BONE);
  };
  CONTAINER_STACKS.forEach(([x, z, high], k) => {
    grid.blockRect(x - 2.5, z - 1, x + 2.5, z + 1);
    kit.shadow(x, z, 6.4, 3.2);
    const b = chunks.at(x, z);
    for (let n = 0; n < high; n++) container(b, x + (n % 2) * 0.25, n * 1.47, z, BOXES[(k * 2 + n * 3) % BOXES.length]);
  });
  for (const [x, z] of [[40.5, 30.5], [41.5, 30.5], [48.5, 28.5], [23.5, 27.5], [24.5, 27.5], [25.5, 31.5], [0.5, 29.5], [58.5, 31.5]]) kit.crate(x, z);
  kit.barrels(33.5, 28.5);
  kit.barrels(49.5, 31.5);

  // ---- gantry crane straddling the yard, boom out over the water
  function gantry(x) {
    for (const [dx, z] of [[-2, 30.5], [2, 30.5], [-2, 32.5], [2, 32.5]]) {
      grid.blockTile(x + dx, z);
      chunks.at(x, 31).box(0.34, 7, 0.34, x + dx, 3.5, z, AMBER, { ao: 0.6 });
      chunks.at(x, 31).box(0.6, 0.3, 0.7, x + dx, 0.15, z, DARK);
    }
    const b = chunks.at(x, 31);
    for (const z of [30.5, 32.5]) {
      b.box(4.5, 0.36, 0.3, x, 6.9, z, AMBER);
      b.box(4.4, 0.12, 0.12, x, 4, z, AMBER, { rz: 0.6 });
    }
    b.box(0.5, 0.45, 17, x, 7.35, 37, CORAL, { bucket: 'metal' });
    b.box(0.12, 2.4, 0.12, x, 8.6, 31.5, DARK, { bucket: 'metal' });
    for (const [z, len, rx] of [[35.5, 8.5, 1.3], [28.8, 5.8, -1.15]]) b.box(0.05, len, 0.05, x, 8.65, z, DARK, { bucket: 'metal', rx });
    b.box(1.1, 0.9, 1.3, x, 6.45, 31.5, BONE);
    b.box(0.9, 0.4, 0.05, x, 6.5, 32.18, 0x9fe4ff, { bucket: 'glow', boost: 1.1 });
    b.box(0.04, 3.6, 0.04, x, 5.35, 42.5, DARK);
    container(b, x, 2.1, 42.5, BOXES[1]);
    b.ico(0.16, 0, x, 7.75, 45.4, 0xff3b45, { bucket: 'blink', boost: 4 });
    kit.shadow(x, 31.5, 6, 4);
  }
  gantry(52);

  // small jib crane on the quay
  grid.blockTile(24.5, 32.5);
  kit.shadow(24.5, 32.5, 1.6, 1.6);
  kit.place(24.5, 32.5, 0, (b) => {
    b.cyl(0.5, 0.6, 0.4, 8, 0, 0.2, 0, DARK);
    b.cyl(0.18, 0.22, 3.2, 8, 0, 1.9, 0, CORAL, { bucket: 'metal' });
    b.box(0.22, 0.22, 3.6, 0, 3.6, 1.2, AMBER);
    b.box(0.1, 0.1, 2.2, 0, 2.85, 0.7, DARK, { bucket: 'metal', rx: -0.65 });
    b.box(0.03, 1.7, 0.03, 0, 2.75, 2.85, DARK);
    b.box(0.5, 0.45, 0.5, 0, 1.75, 2.85, 0xb08260);
  });

  // ---- moored boats and channel buoys
  function boat(x, z, ry, hull) {
    kit.place(x, z, ry, (b) => {
      b.prism([[-1.9, 0.55], [1.5, 0.55], [2.5, 0.75], [1.6, -0.1], [-1.6, -0.1]], 1.5, 0, WATER.y, 0, hull, { ao: 0.7 });
      b.box(1.62, 0.1, 3.4, 0, WATER.y + 0.55, -0.2, 0x77684f, { tex: 'planks' });
      b.box(1, 0.75, 1.1, 0, WATER.y + 0.96, -0.7, BONE, { jitter: 0.14, tex: 'plaster' });
      b.box(0.86, 0.3, 0.05, 0, WATER.y + 1.08, -0.13, 0x587270, { bucket: 'glow', boost: 0.7 });
      b.cyl(0.04, 0.05, 1.7, 5, 0, WATER.y + 1.45, 0.65, STEEL, { bucket: 'metal' });
      b.box(0.42, 0.24, 0.03, 0.22, WATER.y + 2.15, 0.65, hull);
    });
  }
  boat(-9, 40, 0.3, 0x824636);
  boat(-15, 47, 1.9, 0x3a5654);
  boat(23, 44, -0.2, 0x8c7036);
  boat(37, 47.5, 1.4, 0x435064);
  boat(58, 37, 3, 0x5c5a4a);
  for (const [x, z] of [[-5, 52], [9, 54], [26, 51], [48, 50], [-18, 38]]) {
    const b = chunks.at(x, z);
    b.cyl(0.28, 0.36, 0.4, 8, x, WATER.y + 0.18, z, CORAL);
    b.cone(0.2, 0.45, 8, x, WATER.y + 0.6, z, BONE);
    b.ico(0.09, 0, x, WATER.y + 0.9, z, 0xffbe3d, { bucket: 'blink', boost: 3 });
  }
  // a low breakwater closes the view to the south-east
  const rng = rngFor('breakwater');
  for (let x = 40; x < 76; x += 1.5) {
    const z = 62 - (x - 40) * 0.18;
    chunks.at(x, z).rock(rng.range(0.9, 1.4), x, WATER.y, z, rng.pick([0x65645a, 0x77746a, 0x55554c]), { ry: rng() * 6, scale: [1, 0.7, 1] });
  }
}

/**
 * The animated sea surface: one flat quad shaded from drifting value noise, so
 * nothing repeats. Swells set the colour, long ripples catch the sky and the low
 * sun, and foam keeps to the two quay walls.
 */
export function createSea() {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { time: { value: 0 } }]);
  const geometry = new THREE.PlaneGeometry(172, 126);
  geometry.rotateX(-HALF_PI);
  geometry.translate(WATER.x0 + 86, WATER.y, WATER.z0 + 63);
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `
      varying vec2 vPos;
      #include <fog_pars_vertex>
      void main() {
        vPos = position.xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      varying vec2 vPos;
      #include <fog_pars_fragment>

      float hash(vec2 c) {
        vec3 q = fract(c.xyx * 0.1031);
        q += dot(q, q.yzx + 33.33);
        return fract((q.x + q.y) * q.z);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      // turned off the axes, so the noise lattice never lines up with the quay
      vec2 turn(vec2 p, float a) {
        return mat2(cos(a), sin(a), -sin(a), cos(a)) * p;
      }

      void main() {
        vec2 p = vPos;
        float swell = noise(turn(p, 0.35) * vec2(0.09, 0.17) + vec2(time * 0.05, -time * 0.11));
        float roll = noise(turn(p, -0.5) * vec2(0.17, 0.36) + vec2(-time * 0.09, -time * 0.16));
        // ripples are long and thin, bent by the swell
        vec2 bent = p + vec2(roll, swell) * 1.6;
        float ripple = noise(turn(bent, 0.18) * vec2(0.55, 1.7) + vec2(time * 0.22, -time * 0.5))
          - noise(turn(bent, -0.27) * vec2(0.75, 2.3) + vec2(-time * 0.3, -time * 0.38));
        // fine detail settles out before it can shimmer in the distance
        ripple *= 1.0 - smoothstep(0.12, 0.5, max(fwidth(p.x), fwidth(p.y)));

        float body = smoothstep(0.15, 0.85, swell * 0.6 + roll * 0.4);
        vec3 color = mix(vec3(0.018, 0.048, 0.046), vec3(0.052, 0.112, 0.1), body);
        color = mix(color, vec3(0.115, 0.175, 0.165), smoothstep(0.04, 0.5, ripple) * 0.65);
        color *= 1.0 - smoothstep(0.04, 0.5, -ripple) * 0.28;
        // dull glints: short streaks of overcast sky, gathered in drifting patches
        float patches = smoothstep(0.45, 0.8, noise(p * 0.075 + vec2(11.0 - time * 0.04, time * 0.025)));
        color += vec3(0.5, 0.47, 0.37) * smoothstep(0.16, 0.55, ripple) * patches * 0.26;
        color += vec3(0.05, 0.045, 0.025) * patches * body * 0.3;
        // soft foam lapping the north and west quay walls
        float shore = min(p.y - ${WATER.z0.toFixed(1)}, p.x - (${(WATER.x0 + 0.25).toFixed(2)}));
        float lap = noise(p * 1.3 + vec2(time * 0.35, -time * 0.27));
        float reach = 0.35 + lap * 0.55 + sin(time * 1.1 + roll * 6.0) * 0.08;
        float foam = 1.0 - smoothstep(0.05, reach, shore);
        color = mix(color, vec3(0.34, 0.38, 0.33), foam * (0.3 + lap * 0.25)); // scummy foam

        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  }));
  return { mesh, update: (time) => { uniforms.time.value = time; } };
}

const RINGS = 3;
const BUBBLES = 4;
const RIPPLE_REACH = 36; // tiles from the focus within which the markers move

/**
 * Rings and bubbles over every fishing spot, in two instanced meshes, coloured
 * by tier. `spots` are live nodes (they run out and move); `locations` is every
 * place one may be, for the culling bounds.
 */
export function createFishingMarkers(spots, locations) {
  const group = new THREE.Group();
  const ringGeometry = new THREE.RingGeometry(0.82, 1, 20);
  ringGeometry.rotateX(-HALF_PI);
  const rings = new THREE.InstancedMesh(
    ringGeometry,
    new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }),
    spots.length * RINGS,
  );
  const bubbles = new THREE.InstancedMesh(
    new THREE.IcosahedronGeometry(0.07, 0),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.3, 1.3, 1.3) }),
    spots.length * BUBBLES,
  );
  group.add(rings, bubbles);

  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();
  const tints = spots.map((s) => new THREE.Color(s.def.tint));
  tints.forEach((color, s) => {
    for (let k = 0; k < BUBBLES; k++) bubbles.setColorAt(s * BUBBLES + k, color);
  });

  // Where each spot was last drawn, so a far one is redrawn only if it changes.
  const drawn = spots.map(() => ({ x: NaN, z: NaN, shown: -1 }));

  /** Without a `focus`, everything is drawn. */
  function update(time, focus) {
    if (!group.visible) return;
    let touched = false;
    for (let s = 0; s < spots.length; s++) {
      const { x, z, depleted } = spots[s];
      const shown = depleted ? 0 : 1;
      const last = drawn[s];
      if (focus && last.x === x && last.z === z && last.shown === shown) {
        const dx = x - focus.x;
        const dz = z - focus.z;
        if (!shown || dx * dx + dz * dz > RIPPLE_REACH * RIPPLE_REACH) continue; // left still
      }
      last.x = x;
      last.z = z;
      last.shown = shown;
      touched = true;
      for (let k = 0; k < RINGS; k++) {
        const t = (time * 0.55 + k / RINGS + s * 0.17) % 1;
        const n = s * RINGS + k;
        dummy.position.set(x, WATER.y + 0.03 + k * 0.004, z);
        dummy.scale.setScalar((0.12 + t * 0.62) * shown);
        dummy.updateMatrix();
        rings.setMatrixAt(n, dummy.matrix);
        rings.setColorAt(n, tint.copy(tints[s]).multiplyScalar((1 - t) * 1.1));
      }
      for (let k = 0; k < BUBBLES; k++) {
        const t = (time * 0.9 + k * 0.27 + s * 0.31) % 1;
        const a = k * 2.4 + s;
        dummy.position.set(x + Math.cos(a) * 0.22, WATER.y + Math.sin(t * Math.PI) * 0.34, z + Math.sin(a) * 0.22);
        dummy.scale.setScalar((0.5 + Math.sin(t * Math.PI) * 0.7) * shown);
        dummy.updateMatrix();
        bubbles.setMatrixAt(s * BUBBLES + k, dummy.matrix);
      }
    }
    if (!touched) return;
    rings.instanceMatrix.needsUpdate = bubbles.instanceMatrix.needsUpdate = true;
    rings.instanceColor.needsUpdate = true;
  }
  update(0);

  // Spots move, so the bounds cover every place they can be.
  const bounds = new THREE.Box3();
  const corner = new THREE.Vector3();
  for (const { x, z } of locations) {
    bounds.expandByPoint(corner.set(x - 0.8, WATER.y, z - 0.8));
    bounds.expandByPoint(corner.set(x + 0.8, WATER.y + 0.5, z + 0.8));
  }
  for (const mesh of [rings, bubbles]) {
    mesh.boundingBox = bounds.clone();
    mesh.boundingSphere = bounds.getBoundingSphere(new THREE.Sphere());
  }

  return { group, update };
}
