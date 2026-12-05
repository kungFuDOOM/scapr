// Faint bloom for lamps and signs. Off unless the page is opened with ?bloom=1.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createPostFX(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.18, 0.3, 1.25);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  return {
    setSize(width, height, pixelRatio) {
      composer.setPixelRatio(Math.min(pixelRatio, 1.5));
      composer.setSize(width, height);
    },
    render: () => composer.render(),
    dispose() {
      composer.passes.forEach((pass) => pass.dispose?.());
      composer.dispose();
    },
  };
}
