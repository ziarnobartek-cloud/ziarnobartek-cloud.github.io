// Wspólne światło dla wszystkich scen: miękki, realistyczny światłocień (bez toon shadingu).
import * as THREE from 'three';

export function setupRenderer(renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
}

/**
 * Światło trzypunktowe (key / fill / rim) + niebo + podłoga przyjmująca cień.
 * @param {THREE.Scene} scene
 * @param {object} [opts]
 * @param {number} [opts.size]  połowa szerokości obszaru, w którym liczy się cień
 */
export function addLights(scene, { size = 3 } = {}) {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfc6b6, 0.9));

  const key = new THREE.DirectionalLight(0xfff3e4, 2.6);
  key.position.set(3, 5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 4;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.03;
  Object.assign(key.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 20 });
  scene.add(key);

  const fill = new THREE.DirectionalLight(0xdde6ff, 0.7);
  fill.position.set(-4, 2, 2);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 1.1);
  rim.position.set(0, 3, -5);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(size * 4, size * 4),
    new THREE.ShadowMaterial({ opacity: 0.16 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  floor.raycast = () => {};
  scene.add(floor);

  return { key, fill, rim, floor };
}
