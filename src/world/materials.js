// One material per batch bucket. `make` returns a fresh instance (buildings
// need their own so each can fade); `shared` caches one for everything else.
import * as THREE from 'three';

export function createMaterials(textures) {
  const standard = (extra) => new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  const unlit = (extra) => new THREE.MeshBasicMaterial({ vertexColors: true, ...extra });
  const blinkers = [];

  function make(bucket) {
    const [kind, key] = bucket.split(':');
    if (textures.facades[kind]) {
      const { map, glow } = textures.facades[kind];
      const glassy = kind === 'facade0' || kind === 'facade1' || kind === 'facade6';
      return standard({
        map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 1.3,
        roughness: glassy ? 0.24 : 0.7, metalness: glassy ? 0.42 : 0.08,
      });
    }
    switch (kind) {
      case 'solid': return standard({ flatShading: true, roughness: 0.86, metalness: 0 });
      case 'metal': return standard({ flatShading: true, roughness: 0.34, metalness: 0.55 });
      case 'leaf': return standard({ flatShading: true, roughness: 0.95 });
      case 'glow': return unlit();
      case 'blink': {
        const m = unlit();
        blinkers.push(m);
        return m;
      }
      case 'shop': return unlit({ map: textures.shops[key] });
      case 'sign': {
        const boost = key === 'billboard' || key === 'board' ? 1.15 : 1.55;
        return unlit({ map: textures.signs[key], color: new THREE.Color(boost, boost, boost) });
      }
      case 'pool': return unlit({
        map: textures.radial, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        polygonOffset: true, polygonOffsetFactor: -2,
      });
      case 'ao': return unlit({
        map: key === 'round' ? textures.radial : textures.soft, transparent: true, depthWrite: false, opacity: 0.5,
        polygonOffset: true, polygonOffsetFactor: -1,
      });
      case 'clear': return standard({
        transparent: true, opacity: 0.34, depthWrite: false, roughness: 0.1, metalness: 0.4, side: THREE.DoubleSide,
      });
      default: throw new Error(`Unknown material bucket: ${bucket}`);
    }
  }

  const cache = new Map();
  const shared = (bucket) => {
    if (!cache.has(bucket)) cache.set(bucket, make(bucket));
    return cache.get(bucket);
  };

  /** Slow flash for the rooftop beacons, and the scrolling ticker tape. */
  function update(time) {
    textures.signs.tape.offset.x = (time * 0.045) % 1;
    const level = time % 1.6 < 0.55 ? 1 : 0.1;
    for (const m of blinkers) m.color.setScalar(level);
  }

  return { make, shared, update, textures };
}
