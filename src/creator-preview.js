// The creator's live 3D preview: a small renderer of its own showing the
// character idling and slowly turning on a disc, lit like the street at dusk.
import * as THREE from 'three';
import { createCharacterModel } from './character-model.js';
import { createEnvironment, EXPOSURE, SUN_DIR } from './world/sky.js';

const TURN = THREE.MathUtils.degToRad(25); // per second
const FOV = 30;
const FRAME = { width: 1.5, height: 2.15, centre: 0.82 }; // world units kept in view

function createStage() {
  const stage = new THREE.Group();
  const disc = new THREE.Mesh(
    new THREE.CylinderGeometry(0.72, 0.8, 0.1, 48),
    new THREE.MeshStandardMaterial({ color: 0x353a66, roughness: 0.8 }),
  );
  disc.position.y = -0.05;
  disc.receiveShadow = true;
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.73, 0.012, 8, 64),
    new THREE.MeshBasicMaterial({ color: 0xff8f73, toneMapped: false }),
  );
  rim.rotation.x = Math.PI / 2;
  stage.add(disc, rim);
  return stage;
}

/**
 * Mount a preview inside `container`. Returns `{ show(appearance), dispose() }`.
 * Throws if a WebGL context cannot be had.
 */
export function createCreatorPreview(container, { onError }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = EXPOSURE;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.append(renderer.domElement);

  // The same sky reflections, fill and sun as the world, so colours match in game.
  const scene = new THREE.Scene();
  const environment = createEnvironment(renderer);
  scene.environment = environment;
  scene.environmentIntensity = 0.6;
  scene.add(new THREE.HemisphereLight(0x9fbcf0, 0x7d5663, 1.5));
  const sun = new THREE.DirectionalLight(0xffb884, 3.2);
  sun.position.copy(SUN_DIR).multiplyScalar(6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -1.6, right: 1.6, top: 2.2, bottom: -1, near: 1, far: 12 });
  sun.shadow.normalBias = 0.02;
  const rimLight = new THREE.DirectionalLight(0x8f7bff, 1.8);
  rimLight.position.set(3, 2.5, -3);
  const stage = createStage();
  const turntable = new THREE.Group();
  turntable.rotation.y = 0.35;
  scene.add(sun, rimLight, stage, turntable);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 50);

  function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const half = Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    const distance = Math.max(FRAME.height / 2 / half, FRAME.width / 2 / (half * camera.aspect));
    camera.position.set(0, FRAME.centre + distance * 0.14, distance);
    camera.lookAt(0, FRAME.centre, 0);
    camera.updateProjectionMatrix();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  resize();

  let character = null;
  let latest = 0;
  let disposed = false;

  /** Show an appearance: colours change at once, a new gender once it has loaded. */
  async function show(appearance) {
    const wanted = { ...appearance };
    const ticket = ++latest;
    if (character?.gender === wanted.gender) {
      character.tint(wanted);
      return;
    }
    try {
      const fresh = await createCharacterModel(wanted);
      if (disposed || ticket !== latest) {
        fresh.dispose();
        return;
      }
      character?.dispose();
      character = fresh;
      turntable.add(fresh.object);
      onError('');
    } catch (error) {
      console.error('Could not show the character preview:', error);
      if (!disposed) onError('Could not load this character. Check your connection and pick it again.');
    }
  }

  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
    last = now;
    turntable.rotation.y += TURN * dt;
    character?.update(dt);
    renderer.render(scene, camera);
  });

  function dispose() {
    disposed = true;
    renderer.setAnimationLoop(null);
    observer.disconnect();
    character?.dispose();
    stage.traverse((mesh) => {
      mesh.geometry?.dispose();
      mesh.material?.dispose();
    });
    sun.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.forceContextLoss(); // browsers allow only a handful of live contexts
    renderer.domElement.remove();
  }

  return { show, dispose };
}
