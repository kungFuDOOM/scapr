// Hazy overcast-evening sky dome, the matching fog colour and a reflection environment.
import * as THREE from 'three';

export const EXPOSURE = 1.04;
export const SUN_DIR = new THREE.Vector3(-0.62, 0.6, 0.68).normalize();

const HORIZON = new THREE.Color(0x979286);

function skyMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      horizon: { value: HORIZON },
      haze: { value: new THREE.Color(0xa8a596) },
      mid: { value: new THREE.Color(0x7f8887) },
      upper: { value: new THREE.Color(0x586873) },
      zenith: { value: new THREE.Color(0x33414f) },
      sunDir: { value: new THREE.Vector3(-0.8, 0.16, -0.35).normalize() },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 horizon, haze, mid, upper, zenith, sunDir;
      varying vec3 vDir;
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 color = mix(horizon, haze, smoothstep(0.0, 0.07, h));
        color = mix(color, mid, smoothstep(0.06, 0.2, h));
        color = mix(color, upper, smoothstep(0.17, 0.42, h));
        color = mix(color, zenith, smoothstep(0.38, 0.9, h));
        float streak = sin(d.x * 7.0 + sin(d.z * 5.0) * 2.0) * sin(h * 70.0 + d.z * 4.0);
        color = mix(color, mid * 0.82, smoothstep(0.35, 0.9, streak) * smoothstep(0.04, 0.14, h) * (1.0 - smoothstep(0.24, 0.42, h)) * 0.7);
        float sun = max(dot(d, sunDir), 0.0);
        color += vec3(0.75, 0.62, 0.4) * (pow(sun, 18.0) * 0.28 + smoothstep(0.9985, 0.9992, sun) * 1.4);
        gl_FragColor = vec4(color, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
}

export function createSky() {
  const dome = new THREE.Mesh(new THREE.SphereGeometry(150, 32, 16), skyMaterial());
  dome.frustumCulled = false;
  dome.renderOrder = -1;
  dome.onBeforeRender = (_r, _s, camera) => {
    dome.position.copy(camera.position);
    dome.updateMatrixWorld();
  };
  return dome;
}

/** Prefiltered sky, so glass and car paint pick up the light. */
export function createEnvironment(renderer) {
  const scene = new THREE.Scene();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 32, 16), skyMaterial()));
  const glow = new THREE.Mesh(new THREE.SphereGeometry(5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 4.2, 3) }));
  glow.position.copy(SUN_DIR).multiplyScalar(40);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(49, 24), new THREE.MeshBasicMaterial({ color: 0x4a443a }));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -4;
  scene.add(glow, floor);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(scene, 0.02);
  pmrem.dispose();
  return target.texture;
}

// Same curve as three's ACES filmic tone mapping.
function aces(color) {
  const k = EXPOSURE / 0.6;
  const r = color.r * k;
  const g = color.g * k;
  const b = color.b * k;
  const fit = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.432951) + 0.238081);
  const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b);
  const y = fit(0.076 * r + 0.90834 * g + 0.01566 * b);
  const z = fit(0.0284 * r + 0.13383 * g + 0.83777 * b);
  const sat = (v) => Math.min(1, Math.max(0, v));
  return new THREE.Color(
    sat(1.60475 * x - 0.53108 * y - 0.07367 * z),
    sat(-0.10208 * x + 1.10813 * y - 0.00605 * z),
    sat(-0.00327 * x - 0.07276 * y + 1.07602 * z),
  );
}

/**
 * Fog colour that matches the sky's horizon. With post-processing, fog is mixed
 * before tone mapping; when drawing straight to screen it is mixed after.
 */
export function fogColor(postProcessed) {
  const base = HORIZON.clone().lerp(new THREE.Color(0x716d66), 0.3);
  return postProcessed ? base : aces(base);
}
