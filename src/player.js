// Low-poly adult in modern clothes: model, path following, animation.
// Mid-2000s browser-MMO styling: tapered faceted volumes and stiff joints.
import * as THREE from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { createBatch } from './world/batch.js';
import { heightAt, SPAWN } from './world/layout.js';

const SPEED = 4.2;
const SCALE = 1.89; // visual only: movement and pathfinding ignore it

// Muted, slightly desaturated palette.
const SKIN = 0xc5967a;
const SKIN_SHADE = 0xb4846b;
const LIP = 0x8a5a50;
const EYE = 0x2a211f;
const HAIR = 0x4a372a;
const HAIR_LIGHT = 0x5d4633;
const HOODIE = 0x2c8f86;
const HOODIE_LIGHT = 0x38a095; // chest and shoulders, shading down via vertex colours
const HOODIE_DARK = 0x226d68;
const CORD = 0xbdb8aa;
const JEANS = 0x6e89aa;
const JEANS_DARK = 0x576e8e;
const CUFF = 0x94a7c0;
const SHOE = 0xc4c1b8;
const SHOE_GREY = 0x8b8a86;
const SOLE = 0xe2ded3;
const PACK = 0xad8b5e;
const PACK_DARK = 0x7e6342;

// Proportions in model units: about 1.86 tall, a little over seven heads.
const HIP = 0.93;
const THIGH = 0.43;
const SHIN = 0.415; // the ankle then sits 0.085 above the ground
const LEG_X = 0.094;
const WAIST = 0.06; // torso pivot above the hips
const SHOULDER_X = 0.232;
const SHOULDER_Y = 0.462;
const UPPER_ARM = 0.267;
const GRIP_Y = -0.308; // centre of the palm, measured from the elbow
const SOLE_Y = -0.085; // underside of the shoe, measured from the ankle
const HEEL_Z = -0.066;
const TOE_Z = 0.17;

const SWING = 0.8; // seconds per chop; gather.js counts strikes at the same pace
const LEG_SWING = 0.55; // radians either side of upright
const ARM_SWING = 0.55;
// Radians of walk cycle per world unit, so a planted foot keeps pace with the ground.
const STRIDE_PER_UNIT = Math.PI / (2 * HIP * SCALE * Math.sin(LEG_SWING));

/** The batcher merges these with built-in primitives, which all carry UVs. */
function withUv(geometry) {
  const uv = new Float32Array(geometry.attributes.position.count * 2);
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geometry;
}

/**
 * Skin a stack of horizontal rings, listed bottom to top, into a capped
 * faceted volume. Each ring is an array of [x, y, z], running from +z to +x.
 */
function skin(rings) {
  const out = [];
  const tri = (a, b, c) => out.push(...a, ...b, ...c);
  const centre = (ring) => [0, 1, 2].map((k) => ring.reduce((sum, p) => sum + p[k], 0) / ring.length);
  const n = rings[0].length;
  for (let i = 0; i < rings.length - 1; i++) {
    const low = rings[i];
    const high = rings[i + 1];
    for (let j = 0; j < n; j++) {
      const k = (j + 1) % n;
      // Alternate the diagonals so neighbouring facets catch the light apart.
      if ((i + j) % 2) {
        tri(low[j], low[k], high[k]);
        tri(low[j], high[k], high[j]);
      } else {
        tri(low[j], low[k], high[j]);
        tri(low[k], high[k], high[j]);
      }
    }
  }
  const first = rings[0];
  const last = rings[rings.length - 1];
  const bottom = centre(first);
  const top = centre(last);
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    tri(bottom, first[k], first[j]);
    tri(top, last[j], last[k]);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(out, 3));
  geometry.computeVertexNormals();
  return withUv(geometry);
}

/** Tapered elliptical prism. Rings are [y, radius x, radius z, shift z]. */
function loft(rings, sides, phase = 0) {
  return skin(rings.map(([y, rx, rz, z = 0]) => Array.from({ length: sides }, (_, j) => {
    const a = phase + (j / sides) * Math.PI * 2;
    return [Math.sin(a) * rx, y, z + Math.cos(a) * rz];
  })));
}

/** Angular solid spanning a handful of corner points. */
const hull = (points) => withUv(new ConvexGeometry(points.map((p) => new THREE.Vector3(...p))));

/** Mirror points with x > 0 to the other side, keeping those on the centre line. */
const both = (points) => points.flatMap(([x, y, z]) => (x ? [[x, y, z], [-x, y, z]] : [[x, y, z]]));

// Skull as eight-sided rings: [y, front z, brow/cheek [x, z], side [x, z],
// rear [x, z], back z]. Narrow chin, hard jaw corner, proud cheekbones.
const SKULL = [
  [0.004, 0.086, [0.027, 0.08], [0.043, 0.036], [0.03, 0.0], -0.006],
  [0.042, 0.092, [0.047, 0.082], [0.072, 0.012], [0.05, -0.05], -0.058],
  [0.092, 0.094, [0.056, 0.083], [0.078, 0.012], [0.062, -0.072], -0.09],
  [0.13, 0.093, [0.074, 0.074], [0.087, 0.0], [0.069, -0.082], -0.102],
  [0.17, 0.103, [0.066, 0.087], [0.084, 0.0], [0.07, -0.083], -0.104],
  [0.215, 0.09, [0.057, 0.072], [0.078, -0.004], [0.062, -0.074], -0.092],
  [0.248, 0.048, [0.036, 0.036], [0.047, -0.012], [0.035, -0.052], -0.062],
];

const skullRings = SKULL.map(([y, front, [fx, fz], [sx, sz], [bx, bz], back]) => [
  [0, y, front], [fx, y, fz], [sx, y, sz], [bx, y, bz],
  [0, y, back], [-bx, y, bz], [-sx, y, sz], [-fx, y, fz],
]);

/** Depth of the face surface at (x, y), used to lay features flat on it. */
function faceZ(x, y) {
  let i = 0;
  while (i < SKULL.length - 2 && y > SKULL[i + 1][0]) i++;
  const at = ([, front, [fx, fz], [sx, sz]]) => {
    const ax = Math.abs(x);
    return ax <= fx ? front + (fz - front) * (ax / fx) : fz + (sz - fz) * ((ax - fx) / (sx - fx));
  };
  const t = (y - SKULL[i][0]) / (SKULL[i + 1][0] - SKULL[i][0]);
  return THREE.MathUtils.lerp(at(SKULL[i]), at(SKULL[i + 1]), t);
}

/** Thin painted-on shape following the face. `outline` is a list of [x, y]. */
const faceMark = (outline) => hull(outline.flatMap(([x, y]) => [
  [x, y, faceZ(x, y) - 0.004],
  [x, y, faceZ(x, y) + 0.0035],
]));

function buildModel(materials) {
  const b = createBatch();
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);

  const put = (geometry, hex, opts, x = 0, y = 0, z = 0) => b.add(geometry, x, y, z, hex, { jitter: 0.07, ...opts });
  const tube = (rings, sides, hex, opts, phase) => put(loft(rings, sides, phase), hex, opts);
  const wedge = (points, hex, opts) => put(hull(points), hex, opts);
  /** Flat band following a line of [y, z] points at a fixed x. */
  const strap = (x, width, line, hex) => {
    for (let i = 0; i < line.length - 1; i++) {
      const [[y0, z0], [y1, z1]] = [line[i], line[i + 1]];
      const length = Math.hypot(y1 - y0, z1 - z0);
      const ny = ((z1 - z0) / length) * 0.006; // half thickness, square to the run
      const nz = (-(y1 - y0) / length) * 0.006;
      wedge([line[i], line[i + 1]].flatMap(([y, z]) => [-width / 2, width / 2].flatMap((dx) => [
        [x + dx, y + ny, z + nz],
        [x + dx, y - ny, z - nz],
      ])), hex);
    }
  };

  function part(parent, x, y, z, draw) {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);
    draw();
    pivot.add(b.build(materials.shared));
    parent.add(pivot);
    return pivot;
  }

  // Seat of the jeans, which stays level while the chest twists above it.
  part(body, 0, HIP, 0, () => {
    tube([[-0.075, 0.095, 0.068], [-0.02, 0.176, 0.11, -0.004], [0.045, 0.17, 0.109, -0.004], [0.11, 0.145, 0.095]], 8, JEANS, { ao: 0.86 }, Math.PI / 8);
  });

  const torso = part(body, 0, HIP + WAIST, 0, () => {
    // hoodie: hem band, nipped waist, broad chest and sloping shoulders
    tube([[-0.012, 0.18, 0.123], [0.045, 0.172, 0.117]], 8, HOODIE_DARK, {}, Math.PI / 8);
    tube([
      [0.035, 0.172, 0.116],
      [0.125, 0.157, 0.106],
      [0.27, 0.196, 0.124, 0.006],
      [0.39, 0.232, 0.131, 0.006],
      [0.465, 0.236, 0.113],
      [0.522, 0.166, 0.089, -0.006],
      [0.562, 0.075, 0.068, -0.01],
    ], 8, HOODIE_LIGHT, { ao: 0.72 }, Math.PI / 8);
    // pouch pocket
    wedge(both([[0.092, 0.055, 0.08], [0.064, 0.165, 0.08], [0.064, 0.165, 0.11], [0.092, 0.055, 0.105], [0.05, 0.055, 0.114]]), HOODIE_DARK);
    // neck
    tube([[0.52, 0.056, 0.058, -0.006], [0.575, 0.047, 0.05, -0.002], [0.65, 0.047, 0.05]], 7, SKIN_SHADE, { ao: 0.86 });

    // hood bunched behind the neck, with a collar fold running down to the throat
    wedge(both([[0.075, 0.575, -0.062], [0.135, 0.53, -0.085], [0.09, 0.425, -0.12], [0, 0.592, -0.095], [0, 0.545, -0.172], [0, 0.4, -0.13], [0, 0.55, -0.05]]), HOODIE, { ao: 0.8 });
    wedge(both([[0.055, 0.572, -0.108], [0, 0.585, -0.1], [0, 0.505, -0.175], [0.07, 0.52, -0.14]]), HOODIE_DARK);
    for (const s of [-1, 1]) {
      const m = (points) => points.map(([x, y, z]) => [s * x, y, z]);
      wedge(m([[0.047, 0.592, -0.055], [0.092, 0.568, -0.072], [0.1, 0.535, -0.025], [0.057, 0.578, 0.005], [0.075, 0.54, -0.07]]), HOODIE);
      wedge(m([[0.057, 0.578, 0.005], [0.1, 0.535, -0.025], [0.082, 0.52, 0.055], [0.008, 0.49, 0.103], [0.018, 0.518, 0.083], [0.05, 0.548, 0.045], [0.04, 0.525, 0.035]]), HOODIE);
      // drawstrings
      b.cyl(0.0045, 0.0045, 0.12, 4, s * 0.029, 0.432, 0.117, CORD, { rx: -0.2 });
      b.cyl(0.008, 0.007, 0.025, 4, s * 0.029, 0.362, 0.131, CORD);
    }

    // small daypack with a lid, front pocket and shoulder straps
    tube([[0.165, 0.09, 0.04, -0.15], [0.2, 0.122, 0.062, -0.17], [0.35, 0.118, 0.06, -0.172], [0.425, 0.082, 0.036, -0.15]], 8, PACK, { ao: 0.78 }, Math.PI / 8);
    wedge(both([[0.095, 0.375, -0.2], [0.09, 0.345, -0.238], [0.062, 0.432, -0.172], [0.062, 0.415, -0.12], [0.095, 0.36, -0.13]]), PACK_DARK);
    wedge(both([[0.078, 0.2, -0.22], [0.07, 0.29, -0.22], [0.062, 0.21, -0.252], [0.055, 0.275, -0.25]]), PACK_DARK);
    for (const s of [-1, 1]) {
      strap(s * 0.118, 0.032, [[0.235, 0.088], [0.31, 0.104], [0.395, 0.121], [0.468, 0.097], [0.522, 0.054], [0.539, 0.01], [0.532, -0.055], [0.425, -0.13]], PACK_DARK);
    }
  });

  const head = part(torso, 0, 0.585, 0.008, () => {
    put(skin(skullRings), SKIN, { ao: 0.88, jitter: 0.04 });
    for (const s of [-1, 1]) {
      // narrow eyes under a relaxed, gently arched brow
      put(faceMark([[s * 0.019, 0.147], [s * 0.028, 0.153], [s * 0.041, 0.152], [s * 0.048, 0.147], [s * 0.034, 0.143]]), EYE, { jitter: 0 });
      put(faceMark([[s * 0.016, 0.167], [s * 0.034, 0.1705], [s * 0.052, 0.167], [s * 0.051, 0.162], [s * 0.034, 0.1645], [s * 0.016, 0.162]]), HAIR, { jitter: 0 });
      // ears
      wedge([[0.079, 0.112, 0.004], [0.083, 0.16, 0.01], [0.099, 0.157, -0.012], [0.095, 0.108, -0.006], [0.08, 0.155, -0.026], [0.076, 0.11, -0.018]]
        .map(([x, y, z]) => [s * x, y, z]), SKIN_SHADE);
    }
    // slim nose ridge and a plain straight mouth
    wedge([[0, 0.163, 0.098], [0, 0.103, 0.115], [0, 0.092, 0.092], [0.012, 0.097, 0.09], [-0.012, 0.097, 0.09], [0.004, 0.16, 0.096], [-0.004, 0.16, 0.096]], SKIN, { jitter: 0 });
    put(faceMark([[-0.027, 0.062], [0, 0.065], [0.027, 0.062], [0, 0.059]]), LIP, { jitter: 0 });

    // short swept hair: a few broad wedges lying close to the skull
    wedge(both([[0, 0.214, 0.094], [0.061, 0.213, 0.077], [0.088, 0.2, 0.006], [0.079, 0.2, -0.081], [0, 0.2, -0.112], [0.05, 0.261, 0.032], [0.052, 0.258, -0.058], [0, 0.272, -0.012]]), HAIR, { ao: 0.9 });
    wedge(both([[0.087, 0.205, 0.004], [0.081, 0.215, -0.084], [0, 0.225, -0.114], [0.075, 0.105, -0.086], [0, 0.1, -0.113], [0.046, 0.052, -0.063], [0, 0.044, -0.073], [0.09, 0.13, -0.027]]), HAIR, { ao: 0.75 });
    for (const s of [-1, 1]) {
      wedge([[0.062, 0.222, 0.075], [0.092, 0.2, 0.028], [0.092, 0.207, -0.04], [0.088, 0.13, 0.026], [0.091, 0.17, -0.012], [0.07, 0.215, 0.02]]
        .map(([x, y, z]) => [s * x, y, z]), HAIR);
    }
    // fringe and crown swept across toward his left
    wedge([[-0.066, 0.214, 0.078], [-0.035, 0.269, 0.052], [0.012, 0.222, 0.108], [0.082, 0.205, 0.068], [-0.04, 0.262, -0.02], [0.03, 0.252, 0.045]], HAIR_LIGHT);
    wedge([[0.002, 0.263, 0.068], [-0.025, 0.282, 0.012], [0.062, 0.264, 0.032], [0.094, 0.202, 0.036], [0.025, 0.268, -0.05], [0.082, 0.215, -0.025]], HAIR);
    wedge([[-0.066, 0.25, 0.018], [-0.012, 0.278, -0.03], [-0.087, 0.205, -0.045], [0.048, 0.262, -0.075], [-0.025, 0.232, -0.116], [-0.004, 0.25, 0.005]], HAIR_LIGHT);
  });

  const legs = [-LEG_X, LEG_X].map((x) => {
    const hip = part(body, x, HIP, 0, () => {
      tube([[-THIGH - 0.015, 0.055, 0.06], [-0.3, 0.067, 0.074], [-0.12, 0.086, 0.096], [0.0, 0.083, 0.095], [0.045, 0.058, 0.068]], 7, JEANS, { ao: 0.88 });
    });
    const knee = part(hip, 0, -THIGH, 0, () => {
      tube([[-0.35, 0.047, 0.05], [-0.25, 0.051, 0.055, -0.004], [-0.12, 0.062, 0.071, -0.009], [-0.02, 0.055, 0.061], [0.025, 0.053, 0.058]], 7, JEANS, { ao: 0.84 });
      tube([[-0.388, 0.059, 0.064], [-0.338, 0.056, 0.061]], 7, CUFF);
      tube([[-0.386, 0.06, 0.065], [-0.376, 0.06, 0.065]], 7, JEANS_DARK);
    });
    // low sneaker: flat sole, heel counter and a vamp sloping down to the toe
    const ankle = part(knee, 0, -SHIN, 0, () => {
      wedge(both([[0.042, SOLE_Y, HEEL_Z], [0.057, SOLE_Y, 0.095], [0.032, SOLE_Y, TOE_Z], [0.046, -0.058, HEEL_Z - 0.002], [0.061, -0.058, 0.095], [0.035, -0.056, TOE_Z + 0.002]]), SOLE);
      wedge(both([[0.044, -0.06, HEEL_Z + 0.004], [0.057, -0.06, 0.09], [0.032, -0.06, 0.163], [0.025, -0.038, 0.158], [0.042, -0.012, 0.075], [0.043, 0.024, -0.052], [0.039, 0.022, 0.032]]), SHOE, { ao: 0.88 });
      wedge(both([[0.047, -0.06, HEEL_Z + 0.001], [0.052, -0.06, -0.015], [0.046, 0.004, -0.063], [0.047, -0.018, -0.022]]), SHOE_GREY);
      wedge(both([[0.019, 0.026, 0.032], [0.016, -0.006, 0.098], [0.02, 0.004, 0.03], [0.016, -0.025, 0.095]]), SHOE_GREY);
    });
    return { hip, knee, ankle };
  });

  // Index 0 is the right arm (the model faces +z), which holds the tools.
  const arms = [-1, 1].map((s) => {
    const shoulder = part(torso, s * SHOULDER_X, SHOULDER_Y, 0, () => {
      // sleeve rounding over a deltoid that leans in to meet the shoulder line
      const sleeve = [ // [y, radius x, radius z, outward shift]
        [-UPPER_ARM - 0.012, 0.046, 0.049, 0],
        [-0.16, 0.054, 0.058, 0],
        [-0.075, 0.062, 0.069, 0.002],
        [-0.015, 0.065, 0.072, -0.004],
        [0.032, 0.058, 0.065, -0.016],
        [0.062, 0.041, 0.05, -0.031],
        [0.078, 0.019, 0.029, -0.046],
      ];
      put(skin(sleeve.map(([y, rx, rz, out]) => Array.from({ length: 8 }, (_, j) => {
        const a = (j / 8) * Math.PI * 2;
        return [s * out + Math.sin(a) * rx, y, Math.cos(a) * rz];
      }))), HOODIE_LIGHT, { ao: 0.74 });
    });
    const elbow = part(shoulder, 0, -UPPER_ARM, 0, () => {
      tube([[-0.204, 0.037, 0.04], [-0.078, 0.051, 0.055], [0.022, 0.047, 0.05]], 7, HOODIE, { ao: 0.9 });
      tube([[-0.226, 0.039, 0.042], [-0.188, 0.043, 0.046]], 7, HOODIE_DARK);
      tube([[-0.253, 0.022, 0.029], [-0.212, 0.027, 0.032]], 6, SKIN);
      // hand: a flat tapering paddle, palm inward, with a thumb along the front
      tube([[-0.395, 0.012, 0.023, 0.006], [-0.356, 0.019, 0.037, 0.006], [-0.292, 0.025, 0.044, 0.004], [-0.246, 0.021, 0.029]], 6, SKIN, { ao: 0.9 }, Math.PI / 6);
      wedge([[0.006, -0.26, 0.02], [-0.026, -0.265, 0.025], [-0.012, -0.258, 0.042], [-0.022, -0.334, 0.058], [-0.038, -0.328, 0.045], [-0.02, -0.314, 0.03]]
        .map(([x, y, z]) => [s * x, y, z]), SKIN_SHADE);
    });
    return { shoulder, elbow };
  });

  // Gathering tools, gripped in the right hand: the haft runs forward through
  // the fist and the working end hangs toward -y.
  const WOOD = 0x8f6c48;
  const WRAP = 0x4f3d2e;
  const IRON = { bucket: 'metal' };
  const tool = (draw) => {
    const group = part(arms[0].elbow, 0, GRIP_Y, 0.012, () => {
      b.cyl(0.019, 0.022, 0.52, 6, 0, 0, 0.17, WOOD, { rx: Math.PI / 2 });
      b.cyl(0.027, 0.027, 0.1, 6, 0, 0, 0, WRAP, { rx: Math.PI / 2 });
      b.cyl(0.029, 0.024, 0.035, 6, 0, 0, -0.095, WRAP, { rx: Math.PI / 2 });
      draw();
    });
    group.visible = false;
    return group;
  };
  const tools = {
    axe: tool(() => {
      // hatchet: short poll behind the eye, bearded blade, pale honed edge
      wedge(both([[0.024, 0.055, 0.352], [0.024, 0.055, 0.418], [0.028, -0.035, 0.346], [0.028, -0.035, 0.422]]), 0x575b63, IRON);
      wedge(both([[0.019, -0.025, 0.35], [0.019, -0.025, 0.418], [0.009, -0.15, 0.3], [0.008, -0.138, 0.452], [0.009, -0.162, 0.39]]), 0x7d828b, IRON);
      wedge([[0.01, -0.148, 0.299], [-0.01, -0.148, 0.299], [0, -0.19, 0.29], [0, -0.205, 0.39], [0.01, -0.16, 0.39], [-0.01, -0.16, 0.39], [0, -0.17, 0.462], [0.009, -0.136, 0.453], [-0.009, -0.136, 0.453]], 0xcfd3d6, IRON);
    }),
    pickaxe: tool(() => {
      wedge(both([[0.028, 0.045, 0.358], [0.028, 0.045, 0.432], [0.028, -0.045, 0.358], [0.028, -0.045, 0.432]]), 0x575b63, IRON);
      for (const s of [-1, 1]) {
        const m = (points) => points.map(([x, y, z]) => [x, s * y, z]);
        wedge(m(both([[0.021, 0.035, 0.365], [0.021, 0.035, 0.425], [0.012, 0.15, 0.352], [0.012, 0.15, 0.398]])), 0x7d828b, IRON);
        wedge(m(both([[0.012, 0.145, 0.352], [0.012, 0.145, 0.398], [0, 0.255, 0.318]])), 0xcfd3d6, IRON);
      }
    }),
  };

  // Soft contact shadow, so the feet always read as grounded.
  b.decal(0.9, 0.9, 0, 0.012, 0, 0x090714, 'ao:round');
  b.decal(0.52, 0.52, 0, 0.0135, 0, 0x090714, 'ao:round');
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
    if (moving) stride += (SPEED * dt - step) * STRIDE_PER_UNIT; // by ground covered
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
    // Near-triangular, so a planted foot travels back at a steady rate.
    const swing = Math.asin(wave * 0.96) / Math.asin(0.96);
    const legAngle = Math.asin(swing * Math.sin(LEG_SWING));
    const breath = Math.sin(clock * 2.1);
    const shift = Math.sin(clock * 0.8) * 0.018 * idle; // weight from foot to foot

    // Walk: swing from the hip, with a small knee bend as each leg comes through.
    legs.forEach(({ hip, knee, ankle }, k) => {
      const side = k ? -1 : 1;
      const passing = Math.max(0, -Math.cos(stride) * side);
      hip.rotation.set(legAngle * side * gait, 0, -shift / HIP); // lean so the feet stay put
      knee.rotation.x = (0.05 + passing * passing * 0.8) * gait;
      ankle.rotation.set(-(hip.rotation.x + knee.rotation.x) * 0.85, 0, -hip.rotation.z);
    });
    // Arms swing nearly straight from the shoulder, opposite to the legs.
    arms.forEach(({ shoulder, elbow }, k) => {
      const side = k ? 1 : -1; // also points outward from the body
      shoulder.rotation.set(swing * side * ARM_SWING * gait + breath * 0.02 * idle, 0, side * (0.1 + breath * 0.012 * idle));
      elbow.rotation.x = -0.12 - (0.08 + Math.max(0, -swing * side) * 0.2) * gait;
    });

    // Ride on the lower shoe, softened to keep the bob slight.
    body.position.set(shift, -footClearance() * (1 - 0.25 * gait) + (breath - 1) * 0.003 * idle, 0);
    body.rotation.set(0, -swing * 0.06 * gait, wave * 0.015 * gait);
    torso.rotation.set(0.06 * gait, swing * 0.15 * gait, -shift * 0.9);
    torso.scale.set(1 + breath * 0.008 * idle, 1 + breath * 0.006 * idle, 1 + breath * 0.018 * idle);
    head.rotation.set(
      -0.03 * gait + breath * 0.01 * idle,
      -(torso.rotation.y + body.rotation.y) * 0.9 + Math.sin(clock * 0.5) ** 3 * 0.3 * idle,
      -body.rotation.z - torso.rotation.z * 0.6,
    );
    if (action) chop();
  }

  /** Overhand swing: raise the right arm, pause, then bring it down hard. */
  function chop() {
    const { lerp, smoothstep } = THREE.MathUtils;
    const t = (clock % SWING) / SWING;
    // 1 = raised overhead, 0 = at the point of impact.
    const lift = t < 0.7 ? smoothstep(t, 0.1, 0.62) : 1 - Math.min(1, (t - 0.7) / 0.22) ** 2;
    const low = action === 'pickaxe' ? 1 : 0; // rocks sit lower than tree trunks
    const [right, left] = arms;

    // The elbow stays forward of the shoulder throughout, so the tool head is
    // never swung back behind the body.
    right.shoulder.rotation.set(lerp(-0.85 + low * 0.35, -2.2, lift), 0, lerp(0.14, -0.2, lift));
    right.elbow.rotation.x = lerp(-0.25, -0.75, lift);
    tools[action].rotation.x = lerp(1.1 + low * 0.25, 0.9, lift); // wrist snap
    left.shoulder.rotation.set(lerp(-0.6 + low * 0.15, -0.9, lift), 0, lerp(-0.12, 0.06, lift));
    left.elbow.rotation.x = lerp(-0.5, -0.9, lift);

    torso.rotation.set(lerp(0.2 + low * 0.2, -0.05, lift), lerp(0.16, -0.2, lift), 0);
    torso.scale.set(1, 1, 1);
    head.rotation.set(-torso.rotation.x * 0.45 + low * 0.14, -torso.rotation.y * 0.8, 0);

    // Braced stance, left foot forward: the knees only ease on the strike.
    const give = (1 - lift) * (0.05 + low * 0.03) + low * 0.08;
    const stance = [[0.2, 0.08], [-0.3, 0.24]];
    legs.forEach(({ hip, knee, ankle }, k) => {
      const [reach, bend] = stance[k];
      hip.rotation.set(reach - give, 0, (k ? 1 : -1) * 0.04);
      knee.rotation.x = bend + give * 2;
      ankle.rotation.set(-(hip.rotation.x + knee.rotation.x), 0, -hip.rotation.z);
    });
    body.position.set(0, -footClearance(), 0);
    body.rotation.set(0, 0, 0);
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
