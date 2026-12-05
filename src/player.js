// Chunky low-poly character in modern clothes: model, path following, animation.
// Classic early browser-MMO styling: faceted flat-shaded blocks and stiff joints.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';

const SPEED = 4.2;
const SKIN = 0xf0bd98;
const SKIN_DARK = 0xd99a7c;
const HAIR = 0x4a2c2c;
const HAIR_LIGHT = 0x66402f;
const HOODIE = 0x16d3bd; // bright teal body with deep trim, to stand off the pavement
const HOODIE_DARK = 0x0b5360;
const SCALE = 1.36; // visual only: movement and pathfinding ignore it
const JEANS = 0x3d5a8c;
const CUFF = 0x6c87b5;
const SHOE = 0xe8685a;
const SHOE_DARK = 0xa8423f;
const SOLE = 0xfbf6ee;
const PACK = 0xf0a63c;
const PACK_DARK = 0xb87430;
const EYE = 0x17121c;
const MOUTH = 0x5c332c;
const HIP = 0.66;
const THIGH = 0.27;
const SHIN = 0.26; // the ankle then sits 0.13 above the ground
const LEG_X = 0.15;
const ARM_X = 0.465;
const UPPER_ARM = 0.25;
const SWING = 0.8; // seconds per chop; gather.js counts strikes at the same pace
const LEG_SWING = 0.95; // radians either side of upright
const ARM_SWING = 1.3;
const STRIDE_RATE = 9.1; // matched to SPEED and LEG_SWING to limit foot sliding
const SOLE_Y = -0.13; // underside of the shoe, measured from the ankle
const HEEL_Z = -0.155;
const TOE_Z = 0.265;

/**
 * Faceted block with cut corners. Each layer is [y, width, depth, z shift]; the
 * hull through them gives tapered, angular volumes with hard edges.
 */
function chunkGeometry(layers, cut) {
  const points = [];
  for (const [y, w, d, z = 0] of layers) {
    const c = Math.min(cut, w * 0.45, d * 0.45);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        points.push(
          new THREE.Vector3(sx * (w / 2 - c), y, z + sz * (d / 2)),
          new THREE.Vector3(sx * (w / 2), y, z + sz * (d / 2 - c)),
        );
      }
    }
  }
  const geometry = new ConvexGeometry(points);
  // The batcher merges these with built-in primitives, which all carry UVs.
  const uv = new Float32Array(geometry.attributes.position.count * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

function buildModel(materials) {
  const b = createBatch();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const chunk = (layers, cut, x, y, z, hex, opts) => b.add(chunkGeometry(layers, cut), x, y, z, hex, opts);

  function part(parent, x, y, z, draw) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    draw();
    pivot.add(b.build(materials.shared));
    parent.add(pivot);
    return pivot;
  }

  const torso = part(body, 0, HIP, 0, () => {
    // hips and belt line
    chunk([[-0.09, 0.53, 0.31], [0.12, 0.56, 0.35]], 0.045, 0, 0, 0, JEANS, { ao: 0.85 });
    // wide, boxy hoodie, broadest at the shoulders
    chunk([[0.08, 0.59, 0.39], [0.42, 0.7, 0.43], [0.59, 0.67, 0.36]], 0.05, 0, 0, 0, HOODIE, { ao: 0.82 });
    chunk([[0.06, 0.61, 0.41], [0.15, 0.625, 0.42]], 0.05, 0, 0, 0, HOODIE_DARK);
    chunk([[0.16, 0.42, 0.05], [0.31, 0.3, 0.05]], 0.012, 0, 0, 0.2, HOODIE_DARK); // pouch pocket
    for (const x of [-0.07, 0.07]) {
      b.box(0.028, 0.17, 0.028, x, 0.46, 0.226, SOLE);
      b.box(0.045, 0.05, 0.038, x, 0.36, 0.228, SOLE);
    }
    // hood, folded down: angular panels wrapping the back and sides of the neck
    chunk([[0.43, 0.28, 0.07, 0.02], [0.57, 0.52, 0.17], [0.72, 0.44, 0.09, -0.03]], 0.04, 0, 0, -0.255, HOODIE, { ao: 0.8 });
    b.box(0.34, 0.035, 0.08, 0, 0.725, -0.28, HOODIE_DARK, { rx: -0.2 });
    for (const s of [-1, 1]) {
      b.box(0.08, 0.14, 0.31, s * 0.25, 0.62, -0.08, HOODIE, { rx: -0.25, rz: -s * 0.5, ao: 0.85 });
      b.box(0.2, 0.065, 0.08, s * 0.105, 0.595, 0.16, HOODIE_DARK, { ry: s * 0.45, rz: s * 0.35 });
    }
    // boxy backpack with a flap, front pocket and straps over the shoulders
    chunk([[0.06, 0.48, 0.22], [0.43, 0.5, 0.23], [0.51, 0.42, 0.18]], 0.035, 0, 0, -0.33, PACK, { ao: 0.76 });
    b.box(0.46, 0.1, 0.05, 0, 0.4, -0.45, PACK_DARK);
    b.box(0.07, 0.07, 0.02, 0, 0.355, -0.48, SOLE);
    b.box(0.33, 0.16, 0.08, 0, 0.18, -0.455, PACK_DARK);
    b.box(0.22, 0.025, 0.015, 0, 0.235, -0.5, SOLE);
    for (const x of [-0.22, 0.22]) {
      b.box(0.08, 0.42, 0.035, x, 0.38, 0.213, PACK_DARK, { rx: 0.03 });
      b.box(0.095, 0.05, 0.045, x, 0.29, 0.22, PACK);
      b.box(0.08, 0.035, 0.42, x, 0.6, -0.01, PACK_DARK);
    }
  });

  const head = part(torso, 0, 0.6, 0.015, () => {
    b.box(0.23, 0.14, 0.21, 0, 0.025, 0, SKIN, { ao: 0.7 }); // thick square neck
    // big blocky head: squared jaw, wide brow, flat face
    chunk([[0.045, 0.39, 0.39, 0.038], [0.15, 0.54, 0.47], [0.47, 0.56, 0.48], [0.57, 0.48, 0.4]], 0.05, 0, 0, 0, SKIN, { ao: 0.86 });
    // face: small dark eyes under a flat brow, wedge nose, short frowning slit
    for (const s of [-1, 1]) {
      b.box(0.054, 0.044, 0.024, s * 0.115, 0.3, 0.236, EYE);
      b.box(0.014, 0.014, 0.006, s * 0.115 + 0.012, 0.309, 0.249, 0xb9a79c);
      b.box(0.12, 0.032, 0.034, s * 0.115, 0.364, 0.238, HAIR, { rz: s * 0.07 });
      chunk([[-0.065, 0.06, 0.08], [0.06, 0.075, 0.11]], 0.012, s * 0.292, 0.27, -0.01, SKIN_DARK); // ears
    }
    chunk([[-0.07, 0.105, 0.1, 0.014], [0.075, 0.05, 0.04, -0.012]], 0.006, 0, 0.235, 0.253, SKIN, { ao: 0.7 }); // nose
    b.box(0.09, 0.02, 0.024, 0, 0.125, 0.229, MOUTH);
    for (const s of [-1, 1]) b.box(0.032, 0.02, 0.024, s * 0.055, 0.117, 0.228, MOUTH, { rz: -s * 0.45 });

    // hair: a squared-off cap, slabs behind and at the sides, then hard wedges
    const wedge = (layers, x, y, z, hex, opts) => chunk(layers, 0.008, x, y, z, hex, opts);
    chunk([[0.47, 0.6, 0.52, -0.03], [0.59, 0.61, 0.52, -0.035], [0.64, 0.46, 0.4, -0.045]], 0.05, 0, 0, 0, HAIR, { ao: 0.85 });
    wedge([[0.13, 0.46, 0.09, 0.025], [0.3, 0.6, 0.16], [0.5, 0.59, 0.17]], 0, 0, -0.205, HAIR, { ao: 0.72 });
    for (const [x, low] of [[-0.17, 0.09], [0, 0.07], [0.16, 0.1]]) {
      wedge([[low, 0.09, 0.07], [0.25, 0.17, 0.11]], x, 0, -0.24, HAIR_LIGHT, { ao: 0.75 }); // ragged nape
    }
    for (const s of [-1, 1]) {
      wedge([[0.3, 0.05, 0.08, 0.07], [0.37, 0.07, 0.13, 0.04], [0.52, 0.08, 0.3]], s * 0.285, 0, -0.045, HAIR);
    }
    // blocky fringe: separate slabs of uneven length, swept to one side
    for (const [x, low, w, lean, hex] of [
      [-0.225, 0.39, 0.14, -0.06, HAIR],
      [-0.095, 0.43, 0.15, -0.17, HAIR_LIGHT],
      [0.045, 0.41, 0.14, -0.2, HAIR],
      [0.2, 0.435, 0.18, 0.18, HAIR_LIGHT],
    ]) {
      wedge([[low - 0.52, w * 0.42, 0.045], [0.02, w, 0.08], [0.085, w * 0.9, 0.075, -0.015]], x, 0.52, 0.245, hex, { rz: lean });
    }
    // chunky spikes breaking up the crown
    const spike = (w, h, d, x, y, z, rx, rz, hex) =>
      wedge([[0, w, d], [h, w * 0.22, d * 0.3]], x, y, z, hex, { rx, rz, ry: x * 1.5 });
    spike(0.24, 0.17, 0.2, -0.15, 0.59, 0.08, 0.45, 0.55, HAIR);
    spike(0.23, 0.2, 0.22, 0.07, 0.61, 0.09, 0.55, -0.35, HAIR_LIGHT);
    spike(0.2, 0.15, 0.2, 0.22, 0.57, -0.04, 0, -0.85, HAIR);
    spike(0.25, 0.17, 0.22, -0.09, 0.61, -0.13, -0.45, 0.3, HAIR_LIGHT);
    spike(0.23, 0.16, 0.2, 0.12, 0.58, -0.19, -0.85, -0.3, HAIR);
  });

  const legs = [-LEG_X, LEG_X].map((x) => {
    const hip = part(body, x, HIP, 0, () => {
      chunk([[-THIGH - 0.02, 0.25, 0.27], [0.02, 0.265, 0.29]], 0.03, 0, 0, 0, JEANS, { ao: 0.86 });
    });
    const knee = part(hip, 0, -THIGH, 0, () => {
      chunk([[-SHIN + 0.04, 0.25, 0.27], [0.035, 0.235, 0.255]], 0.03, 0, 0, 0, JEANS, { ao: 0.8 });
      b.box(0.27, 0.07, 0.29, 0, -SHIN + 0.085, 0, CUFF); // turn-up
    });
    // boot-like high-top sneaker on a thick white sole
    const ankle = part(knee, 0, -SHIN, 0, () => {
      b.box(0.255, 0.075, 0.27, 0, 0.035, -0.005, SHOE_DARK); // padded collar
      chunk([[-0.085, 0.272, 0.39, 0.055], [-0.015, 0.265, 0.36, 0.045], [0.045, 0.235, 0.24, -0.005]], 0.04, 0, 0, 0, SHOE);
      chunk([[-0.13, 0.285, 0.41, 0.055], [-0.065, 0.29, 0.42, 0.055]], 0.045, 0, 0, 0, SOLE);
      b.box(0.13, 0.024, 0.1, 0, 0.005, 0.15, SOLE, { rx: 0.5 }); // laces
    });
    return { hip, knee, ankle };
  });

  // Index 0 is the right arm (the model faces +z), which holds the tools.
  const arms = [-1, 1].map((s) => {
    const shoulder = part(torso, s * ARM_X, 0.49, 0, () => {
      // hoodie sleeve pushed up to the elbow, ending in a thick roll
      chunk([[-UPPER_ARM, 0.215, 0.235], [0.03, 0.235, 0.265], [0.1, 0.18, 0.21]], 0.035, 0, 0, 0, HOODIE, { ao: 0.86 });
      b.box(0.25, 0.075, 0.27, 0, -UPPER_ARM + 0.025, 0, HOODIE_DARK);
    });
    const elbow = part(shoulder, 0, -UPPER_ARM, 0, () => {
      // bare boxy forearm, then a big mitten hand with a square thumb
      chunk([[-0.23, 0.175, 0.19], [-0.08, 0.205, 0.225], [0.025, 0.18, 0.195]], 0.028, 0, 0, 0, SKIN, { ao: 0.84 });
      b.box(0.195, 0.05, 0.21, 0, -0.215, 0, HOODIE_DARK); // wristband
      chunk([[-0.415, 0.17, 0.19], [-0.37, 0.21, 0.23], [-0.235, 0.19, 0.21]], 0.028, 0, 0, 0.008, SKIN, { ao: 0.86 });
      b.box(0.075, 0.1, 0.085, -s * 0.105, -0.3, 0.08, SKIN, { rz: -s * 0.3 });
    });
    return { shoulder, elbow };
  });

  // Gathering tools, gripped in the right mitten: the haft runs forward through
  // the fist and the working end hangs toward -y.
  const tool = (draw) => {
    const group = part(arms[0].elbow, 0, -0.33, 0.02, () => {
      b.cyl(0.03, 0.034, 0.54, 6, 0, 0, 0.17, 0xb98259, { rx: Math.PI / 2 });
      b.cyl(0.042, 0.042, 0.05, 6, 0, 0, -0.11, 0x6d4630, { rx: Math.PI / 2 }); // butt knob
      draw();
    });
    group.visible = false;
    return group;
  };
  const tools = {
    axe: tool(() => {
      // small hatchet: square poll, flared blade, pale honed edge
      b.box(0.075, 0.095, 0.11, 0, 0.005, 0.39, 0x5b6076, { bucket: 'metal' });
      chunk([[-0.15, 0.036, 0.18], [-0.035, 0.058, 0.1]], 0.008, 0, 0, 0.39, 0x8d95a8, { bucket: 'metal' });
      chunk([[-0.185, 0.02, 0.17], [-0.145, 0.038, 0.185]], 0.004, 0, 0, 0.39, 0xe4e8ee, { bucket: 'metal' });
    }),
    pickaxe: tool(() => {
      b.box(0.08, 0.09, 0.09, 0, 0, 0.41, 0x5b6076, { bucket: 'metal' });
      for (const s of [-1, 1]) {
        b.box(0.052, 0.15, 0.058, 0, s * 0.1, 0.4, 0x9aa2b3, { bucket: 'metal', rx: -s * 0.18 });
        b.cone(0.034, 0.11, 4, 0, s * 0.22, 0.37, 0xe4e8ee, { bucket: 'metal', rx: s > 0 ? -0.35 : Math.PI + 0.35 });
      }
    }),
  };

  // Soft contact shadow, so the feet always read as grounded.
  b.decal(1.15, 1.15, 0, 0.022, 0, 0x090714, 'ao:round');
  b.decal(0.7, 0.7, 0, 0.024, 0, 0x090714, 'ao:round');
  root.add(b.build(materials.shared));

  return { root, body, torso, head, legs, arms, tools };
}

export function createPlayer(grid, materials, start = SPAWN) {
  const { root, body, torso, head, legs, arms, tools } = buildModel(materials);
  root.position.set(start.x, heightAt(start.x, start.z), start.z);
  root.scale.setScalar(SCALE);

  let path = [];
  let onArrive = null;
  let action = null; // 'axe' | 'pickaxe' while gathering
  let heading = Math.PI / 5;
  let stride = 0;
  let gait = 0; // 0 standing, 1 walking
  let clock = 0;
  root.rotation.y = heading;

  function setAction(tool) {
    action = tool;
    clock = 0;
    for (const [name, model] of Object.entries(tools)) model.visible = name === tool;
  }

  function follow(points, arrived = null) {
    setAction(null);
    path = points.slice();
    onArrive = arrived;
  }

  const face = (x, z) => { heading = Math.atan2(x - root.position.x, z - root.position.z); };

  function update(dt) {
    let step = SPEED * dt;
    const moving = path.length > 0;
    while (path.length && step > 0) {
      const next = path[0];
      const dx = next.x - root.position.x;
      const dz = next.z - root.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 1e-4) face(next.x, next.z);
      if (dist <= step) {
        root.position.x = next.x;
        root.position.z = next.z;
        step -= dist;
        path.shift();
      } else {
        root.position.x += (dx / dist) * step;
        root.position.z += (dz / dist) * step;
        step = 0;
      }
    }
    if (!path.length && onArrive) {
      const done = onArrive;
      onArrive = null;
      done();
    }
    // Step up and down the curbs.
    root.position.y += (heightAt(root.position.x, root.position.z) - root.position.y) * Math.min(1, dt * 16);

    // Shortest-way turn toward the heading.
    const turn = Math.atan2(Math.sin(heading - root.rotation.y), Math.cos(heading - root.rotation.y));
    root.rotation.y += turn * Math.min(1, dt * 14);

    clock += dt;
    if (moving) stride += dt * STRIDE_RATE;
    gait += ((moving ? 1 : 0) - gait) * Math.min(1, dt * 12);
    pose();
  }

  /** Height of the lowest shoe above the ground for the current leg joints. */
  function footClearance() {
    return Math.min(...legs.map(({ hip, knee, ankle }) => {
      const thigh = hip.rotation.x;
      const shin = thigh + knee.rotation.x;
      const foot = shin + ankle.rotation.x;
      const sole = SOLE_Y * Math.cos(foot) - Math.max(HEEL_Z * Math.sin(foot), TOE_Z * Math.sin(foot));
      return HIP - THIGH * Math.cos(thigh) - SHIN * Math.cos(shin) + sole;
    }));
  }

  /** Set the joints afresh each frame, so no pose leaks into the next. */
  function pose() {
    const idle = 1 - gait;
    const wave = Math.sin(stride);
    // Dwell at full stride and snap through the middle: stiff, and clear at a distance.
    const swing = Math.sign(wave) * Math.abs(wave) ** 0.5;
    const breath = Math.sin(clock * 2.3);
    const shift = Math.sin(clock * 0.9) * 0.025 * idle; // weight from foot to foot

    // Walk: stiff pendulum legs. The knee only folds as a leg passes under the body.
    legs.forEach(({ hip, knee, ankle }, k) => {
      const side = k ? -1 : 1;
      const passing = Math.max(0, -Math.cos(stride) * side);
      hip.rotation.set(swing * side * LEG_SWING * gait,0, -shift / HIP); // lean so the feet stay put
      knee.rotation.x = (0.08 * wave * wave + passing * passing * 1.15) * gait;
      ankle.rotation.set(-(hip.rotation.x + knee.rotation.x) * 0.65, 0, -hip.rotation.z);
    });
    // Arms swing wide and nearly straight, opposite to the legs.
    arms.forEach(({ shoulder, elbow }, k) => {
      const side = k ? 1 : -1; // also points outward from the body
      shoulder.rotation.set(swing * side * ARM_SWING * gait + breath * 0.035 * idle, 0, side * (0.1 + breath * 0.02 * idle));
      // The elbow crooks a little more on the forward swing.
      elbow.rotation.x = -0.16 - (0.08 + Math.max(0, -swing * side) * 0.35) * gait;
    });

    // Ride on the lower shoe: lowest at full stride, highest as the legs pass.
    body.position.set(shift, -footClearance() + (breath - 1) * 0.009 * idle, 0);
    body.rotation.z = wave * 0.035 * gait;
    torso.rotation.set(0.06 * gait, wave * 0.14 * gait, -shift * 0.5);
    torso.scale.y = 1 + breath * 0.014 * idle;
    head.rotation.set(
      -0.04 * gait + breath * 0.015 * idle,
      -torso.rotation.y * 0.8 + Math.sin(clock * 0.55) ** 3 * 0.35 * idle,
      -body.rotation.z,
    );
    if (action) chop();
  }

  /** Overhand swing: heave the right arm up, pause, then bring it down hard. */
  function chop() {
    const { lerp, smoothstep } = THREE.MathUtils;
    const t = (clock % SWING) / SWING;
    // 1 = raised overhead, 0 = at the point of impact.
    const lift = t < 0.7 ? smoothstep(t, 0.1, 0.62) : 1 - Math.min(1, (t - 0.7) / 0.22) ** 2;
    const low = action === 'pickaxe' ? 1 : 0; // rocks sit lower than tree trunks
    const [right, left] = arms;

    // The arm stays forward of the shoulder throughout, so the tool is not swung
    // back behind the body: raised high, then driven down in front.
    right.shoulder.rotation.set(lerp(-0.9 + low * 0.3, -2.2, lift), 0, -0.1 - lift * 0.2);
    right.elbow.rotation.x = lerp(-0.2, -0.6, lift);
    tools[action].rotation.x = lerp(1.15 + low * 0.2, 0.85, lift); // wrist snap
    left.shoulder.rotation.set(lerp(-0.75, -0.95, lift), 0, 0.2);
    left.elbow.rotation.x = lerp(-0.45, -0.75, lift);

    torso.rotation.set(lerp(0.18 + low * 0.18, -0.06, lift), lerp(0.14, -0.18, lift), 0);
    head.rotation.set(-torso.rotation.x * 0.45 + low * 0.12, -torso.rotation.y * 0.8, 0);

    // Braced stance, left foot forward: knees only ease on the strike, with a
    // somewhat lower set for mining.
    const give = (1 - lift) * (0.05 + low * 0.03) + low * 0.1;
    const stance = [[0.22, 0.08], [-0.36, 0.26]];
    legs.forEach(({ hip, knee, ankle }, k) => {
      const [reach, bend] = stance[k];
      hip.rotation.set(reach - give, 0, 0);
      knee.rotation.x = bend + give * 2;
      ankle.rotation.set(-(hip.rotation.x + knee.rotation.x), 0, 0);
    });
    body.position.set(0, -footClearance(), 0);
    body.rotation.z = 0;
  }

  return {
    object: root,
    position: root.position,
    follow,
    face,
    setAction,
    update,
    get moving() { return path.length > 0; },
  };
}
