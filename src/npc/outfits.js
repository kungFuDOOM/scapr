// Accessories that tell the townsfolk apart: aprons, vests, hats and ties built
// from primitives, sized from the character's own skin and pinned to its bones.
import * as THREE from 'three';
import { findNode } from '../character-model.js';
import { createBatch } from '../world/batch.js';

/** Bounds, in character space, of the vertices that mostly follow these bones. */
function regionOf(object, names) {
  const box = new THREE.Box3();
  const vertex = new THREE.Vector3();
  object.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) return;
    const wanted = new Set(mesh.skeleton.bones
      .map((bone, k) => (names.includes(bone.name) ? k : -1))
      .filter((k) => k >= 0));
    const { position, skinIndex, skinWeight } = mesh.geometry.attributes;
    for (let v = 0; v < position.count; v++) {
      let best = 0;
      for (let k = 1; k < 4; k++) if (skinWeight.getComponent(v, k) > skinWeight.getComponent(v, best)) best = k;
      if (!wanted.has(skinIndex.getComponent(v, best))) continue;
      box.expandByPoint(mesh.getVertexPosition(v, vertex).applyMatrix4(mesh.matrixWorld));
    }
  });
  return box;
}

/** `region`, or a box in proportion to the height if the rig gave nothing. */
function measured(box, height, [w, y0, y1, d]) {
  if (!box.isEmpty()) return box;
  return box.set(
    new THREE.Vector3((-w / 2) * height, y0 * height, (-d / 2) * height),
    new THREE.Vector3((w / 2) * height, y1 * height, (d / 2) * height),
  );
}

function shape(box) {
  const size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  return { w: size.x, h: size.y, d: size.z, x: mid.x, y: mid.y, z: mid.z, top: box.max.y, low: box.min.y, front: box.max.z, back: box.min.z };
}

/** Each outfit draws into three batches: one per bone it is pinned to. */
const OUTFITS = {
  barista({ chest, hips }, { head, torso }) {
    const APRON = 0x2f6f5e;
    const STRAP = 0x1f4c40;
    const w = torso.w * 0.62;
    chest.box(w, torso.h * 0.8, 0.025, torso.x, torso.low + torso.h * 0.4, torso.front + 0.012, APRON);
    for (const s of [-1, 1]) chest.box(0.025, torso.h * 0.32, 0.02, torso.x + s * w * 0.34, torso.low + torso.h * 0.9, torso.front + 0.008, STRAP);
    chest.box(w * 0.3, 0.05, 0.012, torso.x + w * 0.18, torso.low + torso.h * 0.55, torso.front + 0.03, 0xf6ecd8);
    hips.box(w * 1.12, 0.36, 0.025, torso.x, torso.low - 0.17, torso.front + 0.02, APRON, { ao: 0.8 });
    hips.box(w * 1.16, 0.045, 0.03, torso.x, torso.low + 0.01, torso.front + 0.022, STRAP);
    hips.box(w * 0.5, 0.1, 0.012, torso.x, torso.low - 0.17, torso.front + 0.037, STRAP);
    // a coral headband
    return { head: (b) => b.box(head.w * 1.04, 0.045, head.d * 1.04, head.x, head.top - head.h * 0.2, head.z, 0xe07a5f) };
  },

  dockhand({ chest }, { head, torso }) {
    const VIS = 0xff8a1f;
    const TAPE = 0xf2f6d0;
    const w = torso.w * 0.74;
    const h = torso.h * 0.9;
    const y = torso.low + h / 2;
    for (const [z, out] of [[torso.front + 0.014, 1], [torso.back - 0.014, -1]]) {
      if (out > 0) {
        for (const s of [-1, 1]) chest.box(w * 0.42, h, 0.03, torso.x + s * w * 0.29, y, z, VIS, { bucket: 'glow', boost: 0.8, ao: 0.7 });
      } else chest.box(w, h, 0.03, torso.x, y, z, VIS, { bucket: 'glow', boost: 0.8, ao: 0.7 });
      for (const s of [-1, 1]) chest.box(w * 0.42, 0.04, 0.012, torso.x + s * w * 0.29, torso.low + h * 0.28, z + out * 0.02, TAPE, { bucket: 'glow', boost: 1.3 });
    }
    for (const s of [-1, 1]) chest.box(0.035, h * 0.6, torso.d, torso.x + s * w * 0.5, torso.low + h * 0.3, torso.z, VIS, { bucket: 'glow', boost: 0.65 });
    const HAT = 0xffd23a;
    const r = Math.max(head.w, head.d) * 0.56;
    const brim = head.top - head.h * 0.24;
    return {
      head(b) {
        b.add(new THREE.SphereGeometry(r, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), head.x, brim, head.z, HAT, { scale: [1, 0.95, 1], ao: 0.85 });
        b.cyl(r * 1.18, r * 1.18, 0.028, 14, head.x, brim, head.z + 0.015, HAT);
        b.box(0.045, 0.04, r * 1.7, head.x, brim + r * 0.9, head.z, 0xffe27e);
      },
    };
  },

  ranger({ chest, hips }, { head, torso }) {
    const JACKET = 0x2f5236;
    for (const s of [-1, 1]) {
      chest.box(torso.w * 0.26, torso.h * 0.92, 0.028, torso.x + s * torso.w * 0.21, torso.low + torso.h * 0.46, torso.front + 0.01, JACKET);
      chest.box(torso.w * 0.17, 0.06, 0.014, torso.x + s * torso.w * 0.21, torso.low + torso.h * 0.45, torso.front + 0.03, 0x24402a);
    }
    chest.cyl(0.032, 0.032, 0.016, 6, torso.x + torso.w * 0.2, torso.low + torso.h * 0.68, torso.front + 0.034, 0xffd36a, { rx: Math.PI / 2, bucket: 'metal' });
    hips.box(torso.w * 0.72, 0.055, torso.d * 1.08, torso.x, torso.low, torso.z, 0x5a3d2a);
    const FELT = 0x9a7448;
    const r = Math.max(head.w, head.d) * 0.52;
    const brim = head.top - head.h * 0.2;
    return {
      head(b) {
        b.cyl(r * 1.75, r * 1.75, 0.028, 16, head.x, brim, head.z, FELT);
        b.cyl(r * 0.78, r * 1.02, 0.17, 12, head.x, brim + 0.095, head.z, FELT, { ao: 0.8 });
        b.cyl(r * 1.04, r * 1.05, 0.04, 12, head.x, brim + 0.038, head.z, 0x3f5c38);
      },
    };
  },

  banker({ chest, hips }, { head, torso }) {
    const SHIRT = 0xf4f1ea;
    const z = torso.front + 0.008;
    // white shirt front, narrowing to the waist, with lapels and a red tie
    chest.box(torso.w * 0.24, torso.h * 0.42, 0.02, torso.x, torso.low + torso.h * 0.72, z, SHIRT);
    chest.box(torso.w * 0.14, torso.h * 0.22, 0.02, torso.x, torso.low + torso.h * 0.42, z, SHIRT);
    chest.box(0.05, torso.h * 0.54, 0.016, torso.x, torso.low + torso.h * 0.6, z + 0.016, 0xc03a48);
    chest.box(0.07, 0.05, 0.022, torso.x, torso.low + torso.h * 0.89, z + 0.018, 0x9c2c3c);
    for (const s of [-1, 1]) {
      chest.box(0.055, torso.h * 0.56, 0.022, torso.x + s * torso.w * 0.15, torso.low + torso.h * 0.66, z + 0.01, 0x1c2038, { rz: -s * 0.2 });
    }
    chest.box(0.06, 0.022, 0.012, torso.x + torso.w * 0.25, torso.low + torso.h * 0.68, z + 0.022, SHIRT);
    hips.box(0.2, 0.15, 0.07, torso.x + torso.w * 0.58, torso.low - 0.26, torso.z, 0x6a4430); // briefcase
    const eye = head.low + head.h * 0.52;
    return {
      head(b) {
        for (const s of [-1, 1]) {
          const x = head.x + s * head.w * 0.19;
          for (const dy of [-0.025, 0.025]) b.box(0.075, 0.01, 0.012, x, eye + dy, head.front + 0.008, 0xd9b45a, { bucket: 'metal' });
          for (const dx of [-0.037, 0.037]) b.box(0.01, 0.055, 0.012, x + dx, eye, head.front + 0.008, 0xd9b45a, { bucket: 'metal' });
        }
        b.box(head.w * 0.16, 0.009, 0.01, head.x, eye + 0.008, head.front + 0.008, 0xd9b45a, { bucket: 'metal' });
      },
    };
  },
};

/**
 * Dress a freshly built character (from createCharacterModel, in its idle pose,
 * not yet placed in the world) in the named outfit.
 */
export function dress(character, outfit, materials) {
  const { object, model, height } = character;
  object.updateMatrixWorld(true);
  const head = shape(measured(regionOf(object, ['Head', 'Head_end']), height, [0.2, 0.78, 1, 0.2]));
  const torso = shape(measured(regionOf(object, ['Torso', 'Abdomen']), height, [0.28, 0.5, 0.76, 0.15]));
  const plain = () => createBatch({ graded: false });
  const batches = { chest: plain(), hips: plain(), head: plain() };
  OUTFITS[outfit](batches, { head, torso }).head?.(batches.head);
  for (const [name, bone] of [['chest', 'Torso'], ['hips', 'Hips'], ['head', 'Head']]) {
    const part = batches[name].build(materials.shared, { receive: false });
    object.add(part);
    part.updateMatrixWorld(true);
    findNode(model, bone).attach(part); // keeps its place, then rides the bone
  }
}
