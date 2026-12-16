// One material per batch bucket. `make` returns a fresh instance (buildings
// need their own so each can fade); `shared` caches one for everything else.
import * as THREE from 'three';
import { createTileArray } from './tiles.js';

export function createMaterials(textures) {
  const standard = (extra) => new THREE.MeshStandardMaterial({ vertexColors: true, ...extra });
  const unlit = (extra) => new THREE.MeshBasicMaterial({ vertexColors: true, ...extra });
  const blinkers = [];
  const tileMap = { value: createTileArray() };
  const time = { value: 0 };
  const gradeColor = new THREE.Color(1, 1, 1);
  const grade = { value: gradeColor };

  /**
   * Shared biome shading: height fog, a grade tint, optional foliage sway,
   * and a second tile sample so repeating texels don't line up.
   * `ground` anti-tiles a unique canvas map instead of the tile array.
   */
  function tune(material, { wind = false, tiles = false, ground = false, shift = null } = {}) {
    const shiftU = { value: shift ? shift.clone() : new THREE.Vector2(0.02, 0.02) };
    material.customProgramCacheKey = () => `biome-${wind ? 1 : 0}-${tiles ? 1 : 0}-${ground ? 1 : 0}`;
    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = time;
      shader.uniforms.uGrade = grade;
      shader.uniforms.uShift = shiftU;
      if (tiles) shader.uniforms.tileMap = tileMap;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', `#include <common>
uniform float uTime;
varying float vWorldY;
${tiles ? 'attribute vec3 tileUv;\nvarying vec3 vTileUv;' : ''}
`)
        .replace('#include <begin_vertex>', `#include <begin_vertex>
${tiles ? 'vTileUv = tileUv;' : ''}
#ifdef USE_INSTANCING
  vec4 biomeWp = modelMatrix * instanceMatrix * vec4(position, 1.0);
#else
  vec4 biomeWp = modelMatrix * vec4(position, 1.0);
#endif
vWorldY = biomeWp.y;
${wind ? `float biomeSway = sin(biomeWp.x * 0.55 + biomeWp.z * 0.41 + uTime * 1.25) * 0.05;
transformed.x += biomeSway * max(position.y, 0.0);
transformed.z += biomeSway * 0.35 * max(position.y, 0.0);` : ''}
`);
      let fragment = shader.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 uGrade;
uniform vec2 uShift;
varying float vWorldY;
${tiles ? 'uniform highp sampler2DArray tileMap;\nvarying vec3 vTileUv;' : ''}
`);
      if (tiles) {
        fragment = fragment.replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 sampleA = texture(tileMap, vTileUv).rgb;
  vec3 sampleB = texture(tileMap, vTileUv + vec3(2.7, 1.35, 0.0)).rgb;
  float n = fract(sin(dot(floor(vTileUv.xy * 0.5), vec2(127.1, 311.7))) * 43758.5453);
  diffuseColor.rgb *= mix(sampleA, sampleB, smoothstep(0.38, 0.62, n) * 0.55) * 1.9922;
}
`);
      }
      if (ground) {
        fragment = fragment.replace('#include <map_fragment>', `#ifdef USE_MAP
  vec4 sampledDiffuseColor = texture2D(map, vMapUv);
  vec4 sampledShift = texture2D(map, vMapUv + uShift);
  float n = fract(sin(dot(floor(vMapUv / max(uShift, vec2(0.0008))), vec2(127.1, 311.7))) * 43758.5453);
  sampledDiffuseColor = mix(sampledDiffuseColor, sampledShift, smoothstep(0.3, 0.7, n) * 0.5);
  diffuseColor *= sampledDiffuseColor;
#endif
`);
      }
      fragment = fragment
        .replace('#include <color_fragment>', `#include <color_fragment>
diffuseColor.rgb *= mix(vec3(1.0), uGrade, 0.65);
`)
        .replace('#include <fog_fragment>', `#include <fog_fragment>
#ifdef USE_FOG
  float hFog = smoothstep(7.0, -1.5, vWorldY);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, hFog * 0.34 * (1.0 - fogFactor));
#endif
`);
      shader.fragmentShader = fragment;
    };
    return material;
  }

  /** Multiply the tile named by each vertex's `tileUv` into its colour. */
  const tiled = (material) => tune(material, { tiles: true });

  function make(bucket) {
    const [kind, key] = bucket.split(':');
    if (textures.facades[kind]) {
      const { map, glow } = textures.facades[kind];
      const glassy = kind === 'facade0' || kind === 'facade1' || kind === 'facade6';
      return standard({
        map, emissiveMap: glow, emissive: 0xffffff, emissiveIntensity: 0.55,
        roughness: glassy ? 0.42 : 0.88, metalness: glassy ? 0.28 : 0.02,
      });
    }
    switch (kind) {
      case 'solid': return tiled(standard({ flatShading: true, roughness: 0.92, metalness: 0 }));
      case 'metal': return tiled(standard({ flatShading: true, roughness: 0.6, metalness: 0.35 }));
      case 'leaf': return tune(standard({ flatShading: true, roughness: 0.95 }), { wind: true });
      case 'glow': return unlit({ color: new THREE.Color(0.76, 0.76, 0.76) });
      case 'blink': {
        const m = unlit();
        blinkers.push(m);
        return m;
      }
      case 'shop': return unlit({ map: textures.shops[key] });
      case 'sign': {
        const boost = key === 'board' || key === 'tape' ? 0.95 : 0.8;
        return unlit({ map: textures.signs[key], color: new THREE.Color(boost, boost, boost) });
      }
      case 'pool': return unlit({
        map: textures.radial, color: new THREE.Color(0.38, 0.38, 0.38), transparent: true, depthWrite: false,
        blending: THREE.AdditiveBlending,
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

  /** Slow flash for the rooftop beacons, the scrolling ticker tape, and foliage sway. */
  function update(now) {
    time.value = now;
    textures.signs.tape.offset.x = (now * 0.045) % 1;
    const level = now % 1.6 < 0.55 ? 1 : 0.1;
    for (const m of blinkers) m.color.setScalar(level);
  }

  return { make, shared, update, textures, grade: gradeColor, tune };
}
