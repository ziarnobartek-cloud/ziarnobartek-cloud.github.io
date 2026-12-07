// Ładowanie modeli: GLB/GLTF (zalecane), FBX, OBJ(+MTL).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';

const ext = (url) => url.split('?')[0].split('.').pop().toLowerCase();

/**
 * @param {string} url  ścieżka do .glb / .gltf / .fbx / .obj
 * @param {object} [opts]
 * @param {string} [opts.mtl]  ścieżka do .mtl (tylko dla OBJ)
 * @returns {Promise<{object: THREE.Object3D, animations: THREE.AnimationClip[]}>}
 */
export async function loadModel(url, opts = {}) {
  switch (ext(url)) {
    case 'glb':
    case 'gltf': {
      const gltf = await new GLTFLoader().loadAsync(url);
      return { object: gltf.scene, animations: gltf.animations };
    }
    case 'fbx': {
      const obj = await new FBXLoader().loadAsync(url);
      return { object: obj, animations: obj.animations ?? [] };
    }
    case 'obj': {
      const loader = new OBJLoader();
      if (opts.mtl) {
        const materials = await new MTLLoader().loadAsync(opts.mtl);
        materials.preload();
        loader.setMaterials(materials);
      }
      // OBJ nie przechowuje animacji ani szkieletu
      return { object: await loader.loadAsync(url), animations: [] };
    }
    default:
      throw new Error(`Nieobsługiwany format: ${url}`);
  }
}

/**
 * Animacje w osobnych plikach (np. idle.fbx, wave.fbx eksportowane z Mayi / Mixamo).
 * Każdy plik -> pierwszy klip, nazwany kluczem z mapy.
 * @param {Record<string,string>} map  { idle: 'assets/models/idle.fbx', wave: '...' }
 */
export async function loadAnimationFiles(map = {}) {
  const clips = [];
  for (const [name, url] of Object.entries(map)) {
    const { animations } = await loadModel(url);
    if (!animations.length) { console.warn(`[loaders] brak animacji w ${url}`); continue; }
    const clip = animations[0];
    clip.name = name;
    clips.push(clip);
  }
  return clips;
}

/**
 * Skaluje obiekt do zadanej wysokości i stawia go stopami na y=0, wyśrodkowany w XZ.
 * Rozwiązuje problem cm (FBX z Mayi) vs m.
 */
export function normalizeObject(object, targetHeight) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  if (size.y > 0) object.scale.multiplyScalar(targetHeight / size.y);

  object.updateMatrixWorld(true);
  box.setFromObject(object);
  const center = box.getCenter(new THREE.Vector3());
  object.position.x -= center.x;
  object.position.z -= center.z;
  object.position.y -= box.min.y;
  return object;
}

/** Cienie + opcjonalna podmiana materiałów na toon (płaski look jak na szkicu). */
export function prepareMeshes(object, { toon = false, gradientMap = null } = {}) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    child.castShadow = true;
    child.receiveShadow = true;
    child.frustumCulled = false; // SkinnedMesh potrafi znikać przy animacji
    if (toon) {
      const swap = (m) => new THREE.MeshToonMaterial({
        color: m.color ?? 0xffffff,
        map: m.map ?? null,
        gradientMap,
        transparent: m.transparent,
        side: m.side,
      });
      child.material = Array.isArray(child.material) ? child.material.map(swap) : swap(child.material);
    }
  });
}
