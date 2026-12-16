// Ravine, canal, river and the Saltreach shoreline. One scrolling shader, a
// colour per body, so the surfaces stay cheap and do not tile.
import * as THREE from 'three';
import { CANAL, COAST, RAVINE, RIVER } from './districts.js';

const BODIES = [
  { rect: RAVINE, deep: '#071614', shallow: '#1c3330' },
  { rect: CANAL, deep: '#101614', shallow: '#2a3330' },
  { rect: RIVER, deep: '#0c1816', shallow: '#243832' },
  { rect: COAST, deep: '#0b1c1a', shallow: '#2a403c' },
];

function waterMaterial(time, deep, shallow, bounds) {
  const uniforms = THREE.UniformsUtils.merge([
    THREE.UniformsLib.fog,
    {
      time,
      deep: { value: new THREE.Color(deep) },
      shallow: { value: new THREE.Color(shallow) },
      bounds: { value: new THREE.Vector4(bounds.x0, bounds.z0, bounds.x1, bounds.z1) },
    },
  ]);
  return new THREE.ShaderMaterial({
    uniforms,
    fog: true,
    vertexShader: `
      varying vec2 vPos;
      #include <fog_pars_vertex>
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPos = wp.xz;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      uniform float time;
      uniform vec3 deep, shallow;
      uniform vec4 bounds;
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
      void main() {
        vec2 p = vPos;
        float swell = noise(p * vec2(0.07, 0.11) + vec2(time * 0.04, -time * 0.06));
        float ripple = noise(p * vec2(0.45, 0.7) + vec2(time * 0.2, -time * 0.16));
        ripple *= 1.0 - smoothstep(0.15, 0.55, max(fwidth(p.x), fwidth(p.y)));
        vec3 color = mix(deep, shallow, smoothstep(0.25, 0.8, swell));
        color += vec3(0.35, 0.38, 0.3) * smoothstep(0.55, 0.85, ripple) * 0.18;
        float edge = min(min(p.x - bounds.x, bounds.z - p.x), min(p.y - bounds.y, bounds.w - p.y));
        float foam = 1.0 - smoothstep(0.15, 1.6, edge);
        color = mix(color, shallow * 1.35 + vec3(0.08), foam * 0.55);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
}

export function createInlandWater() {
  const time = { value: 0 };
  const group = new THREE.Group();
  for (const body of BODIES) {
    const { x0, z0, x1, z1, y } = body.rect;
    const geometry = new THREE.PlaneGeometry(x1 - x0, z1 - z0);
    geometry.rotateX(-Math.PI / 2);
    geometry.translate((x0 + x1) / 2, y, (z0 + z1) / 2);
    const mesh = new THREE.Mesh(geometry, waterMaterial(time, body.deep, body.shallow, body.rect));
    mesh.receiveShadow = false;
    group.add(mesh);
  }
  return { group, update: (now) => { time.value = now; } };
}
