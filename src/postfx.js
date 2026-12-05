// Mild bloom for windows, signs and lamps. Only used on capable devices.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

export function createPostFX(renderer, scene, camera) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.42, 0.45, 1.05);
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
