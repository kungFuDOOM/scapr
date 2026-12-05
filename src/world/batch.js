// Geometry batcher: bake coloured primitives into one mesh per material bucket.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Small deterministic RNG so the city looks the same on every load. */
export function seeded(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One seed for the whole city. Change it to reshuffle the seeded cosmetics. */
export const WORLD_SEED = 1234;

/**
 * RNG tied to the world seed and a stable id, e.g. rngFor('bench', x, z). Each
 * prop gets its own stream, so adding one never reshuffles the others.
 */
export function rngFor(...keys) {
  let h = 0x811c9dc5 ^ WORLD_SEED;
  for (const ch of keys.join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  const rng = seeded(h);
  rng.pick = (list) => list[Math.floor(rng() * list.length)];
  rng.range = (lo, hi) => lo + rng() * (hi - lo);
  return rng;
}

const NO_SHADOW =/^(glow|blink|sign|shop|pool|ao|clear)/;
const color = new THREE.Color();
const euler = new THREE.Euler();
const quat = new THREE.Quaternion();
const position = new THREE.Vector3();
const scaling = new THREE.Vector3();

export function createBatch() {
  const buckets = new Map();
  const parent = new THREE.Matrix4();
  const local = new THREE.Matrix4();

  /**
   * opts: bucket, rx/ry/rz, scale [x,y,z], ao (brightness at the bottom of the
   * shape, 1 = flat), jitter (per-face brightness noise), boost (HDR multiplier).
   */
  function add(source, x, y, z, hex, opts = {}) {
    const { bucket = 'solid', rx = 0, ry = 0, rz = 0, scale, ao = 1, jitter = 0, boost = 1 } = opts;
    const geometry = source.index ? source.toNonIndexed() : source;
    if (geometry !== source) source.dispose();
    geometry.clearGroups();
    const pos = geometry.attributes.position;
    geometry.computeBoundingBox();
    const { min, max } = geometry.boundingBox;
    const height = max.y - min.y || 1;
    const colors = new Float32Array(pos.count * 3);
    color.set(hex).multiplyScalar(boost);
    let noise = 1;
    for (let v = 0; v < pos.count; v++) {
      if (jitter && v % 3 === 0) {
        const n = Math.sin((pos.getX(v) + x) * 91.7 + (pos.getY(v) + y) * 47.3 + (pos.getZ(v) + z) * 13.1 + v) * 43758.5;
        noise = 1 + (n - Math.floor(n) - 0.5) * jitter;
      }
      const k = (ao + (1 - ao) * ((pos.getY(v) - min.y) / height)) * noise;
      colors[v * 3] = color.r * k;
      colors[v * 3 + 1] = color.g * k;
      colors[v * 3 + 2] = color.b * k;
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    quat.setFromEuler(euler.set(rx, ry, rz, 'YXZ'));
    scaling.set(1, 1, 1);
    if (scale) scaling.set(...scale);
    local.compose(position.set(x, y, z), quat, scaling);
    geometry.applyMatrix4(local.premultiply(parent));
    if (!buckets.has(bucket)) buckets.set(bucket, []);
    buckets.get(bucket).push(geometry);
  }

  const box = (w, h, d, x, y, z, hex, opts) => add(new THREE.BoxGeometry(w, h, d), x, y, z, hex, opts);
  const round = (w, h, d, r, x, y, z, hex, opts) => add(new RoundedBoxGeometry(w, h, d, 1, r), x, y, z, hex, opts);
  const cyl = (rt, rb, h, sides, x, y, z, hex, opts) => add(new THREE.CylinderGeometry(rt, rb, h, sides), x, y, z, hex, opts);
  const cone = (r, h, sides, x, y, z, hex, opts) => add(new THREE.ConeGeometry(r, h, sides), x, y, z, hex, opts);
  const ico = (r, detail, x, y, z, hex, opts) => add(new THREE.IcosahedronGeometry(r, detail), x, y, z, hex, opts);
  const rock = (r, x, y, z, hex, opts) => add(new THREE.DodecahedronGeometry(r, 0), x, y, z, hex, opts);

  /** Vertical textured panel facing +z (rotate with ry). */
  function panel(w, h, x, y, z, bucket, opts = {}) {
    add(new THREE.PlaneGeometry(w, h), x, y, z, 0xffffff, { ...opts, bucket });
  }

  /** Flat decal lying on the ground. */
  function decal(w, d, x, y, z, hex, bucket, opts = {}) {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    add(g, x, y, z, hex, { ...opts, bucket });
  }

  /** Side profile [[z, y], ...] extruded along x, centred on (x, y, z). */
  function prism(points, width, x, y, z, hex, opts) {
    const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, v)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false });
    g.rotateY(-Math.PI / 2);
    g.translate(width / 2, 0, 0);
    add(g, x, y, z, hex, opts);
  }

  /** Floor plan [[x, z], ...] extruded upward from y by h. */
  function slab(points, h, y, hex, opts) {
    const shape = new THREE.Shape(points.map(([u, v]) => new THREE.Vector2(u, -v)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false });
    g.rotateX(-Math.PI / 2);
    add(g, 0, y, 0, hex, opts);
  }

  /** One window-grid wall. The texture holds 8 x 16 cells. */
  function wall(width, h, x, y, z, ry, bucket, hex, opts, k) {
    const rows = Math.max(1, Math.round(h / 0.9));
    const cols = Math.max(1, Math.round(width / 0.8)); // whole windows only
    const seed = Math.abs(Math.round(opts.seed ?? 0));
    const du = (seed * 3 + k * 5) % 8;
    const dv = (seed * 7 + k * 3) % 16;
    const g = new THREE.PlaneGeometry(width, h);
    const uv = g.attributes.uv;
    for (let v = 0; v < uv.count; v++) uv.setXY(v, (uv.getX(v) * cols + du) / 8, (uv.getY(v) * rows + dv) / 16);
    add(g, x, y + h / 2, z, hex, { bucket, ry, ao: opts.ao ?? 0.62 });
  }

  /** Four window walls around a box standing on y. */
  function facade(w, h, d, x, y, z, bucket, hex, opts = {}) {
    const walls = [[w, 0, 0, d / 2], [d, Math.PI / 2, w / 2, 0], [w, Math.PI, 0, -d / 2], [d, -Math.PI / 2, -w / 2, 0]];
    walls.forEach(([width, ry, ox, oz], k) => wall(width, h, x + ox, y, z + oz, ry, bucket, hex, opts, k));
  }

  /** Window walls around any convex floor plan [[x, z], ...]. */
  function facadePoly(points, h, y, bucket, hex, opts = {}) {
    const cx = points.reduce((s, p) => s + p[0], 0) / points.length;
    const cz = points.reduce((s, p) => s + p[1], 0) / points.length;
    points.forEach(([ax, az], k) => {
      const [bx, bz] = points[(k + 1) % points.length];
      const mx = (ax + bx) / 2;
      const mz = (az + bz) / 2;
      let nx = bz - az;
      let nz = ax - bx;
      if (nx * (mx - cx) + nz * (mz - cz) < 0) {
        nx = -nx;
        nz = -nz;
      }
      wall(Math.hypot(bx - ax, bz - az), h, mx, y, mz, Math.atan2(nx, nz), bucket, hex, opts, k);
    });
  }

  /** Run `fn` with everything rotated by `ry` and moved to (x, y, z). */
  function at(x, y, z, ry, fn) {
    const saved = parent.clone();
    parent.multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z));
    fn();
    parent.copy(saved);
  }

  function build(material, { cast = true, receive = true } = {}) {
    const group = new THREE.Group();
    for (const [bucket, parts] of buckets) {
      const m = new THREE.Mesh(mergeGeometries(parts), material(bucket));
      const flat = NO_SHADOW.test(bucket);
      m.castShadow = cast && !flat;
      m.receiveShadow = receive && !flat;
      m.name = bucket;
      group.add(m);
      parts.forEach((p) => p.dispose());
    }
    buckets.clear();
    return group;
  }

  return { add, box, round, cyl, cone, ico, rock, panel, decal, prism, slab, facade, facadePoly, at, build };
}
