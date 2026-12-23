// The mark that bobs over somebody with an errand: gold while they have one to
// offer, green once you carry what they asked for.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { QUESTS } from './quests/data.js';

const RANGE = 46;
const OFFER = 0xe8b84a;
const READY = 0x7cc46a;

function markGeometry() {
  const stem = new THREE.CylinderGeometry(0.115, 0.05, 0.42, 5).toNonIndexed();
  stem.translate(0, 0.38, 0);
  const dot = new THREE.OctahedronGeometry(0.085, 0);
  dot.translate(0, 0.02, 0);
  for (const g of [stem, dot]) g.deleteAttribute('uv');
  const merged = mergeGeometries([stem, dot]);
  merged.computeVertexNormals();
  return merged;
}

export function createQuestMarks({ quests, npcs }) {
  const geometry = markGeometry();
  const offer = new THREE.MeshLambertMaterial({ color: OFFER, emissive: OFFER, emissiveIntensity: 0.35, flatShading: true });
  const ready = new THREE.MeshLambertMaterial({ color: READY, emissive: READY, emissiveIntensity: 0.4, flatShading: true });
  const group = new THREE.Group();
  const marks = QUESTS.filter((q) => !q.locked).map((quest) => {
    const mesh = new THREE.Mesh(geometry, offer);
    mesh.visible = false;
    group.add(mesh);
    return { quest, mesh, npc: npcs.get(quest.giver) };
  });
  let clock = 0;

  /** 'offer', 'ready' or null: what the giver's mark should say. */
  function stateOf(quest) {
    if (quests.ready(quest.id)) return 'ready';
    return quests.status(quest.id) === 'new' ? 'offer' : null;
  }

  function update(dt, focus) {
    clock += dt;
    for (const { quest, mesh, npc } of marks) {
      const state = npc && !npc.talking ? stateOf(quest) : null;
      const near = state && Math.hypot(npc.position.x - focus.x, npc.position.z - focus.z) < RANGE;
      mesh.visible = Boolean(near);
      if (!near) continue;
      mesh.material = state === 'ready' ? ready : offer;
      mesh.position.set(npc.position.x, npc.position.y + 2.15 + Math.sin(clock * 2.6) * 0.07, npc.position.z);
      mesh.rotation.y = clock * 1.4;
    }
  }

  return { object: group, update };
}
