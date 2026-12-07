// "Aktor" = model z animacjami (idle + animacja po hoverze) albo placeholder.
// Ten sam interfejs w obu przypadkach: { container, hitbox, update(dt,t), setHover(bool) }.
import * as THREE from 'three';
import { loadModel, loadAnimationFiles, normalizeObject, prepareMeshes } from './loaders.js';
import { PLACEHOLDERS } from './placeholders.js';
import { getGradientMap, shadowBlob } from './toon.js';

/**
 * @typedef {object} ActorConfig
 * @property {string|null} url          model (.glb/.fbx/.obj); null = placeholder
 * @property {string} [mtl]             .mtl dla OBJ
 * @property {Record<string,string>} [animationFiles]  osobne pliki z animacjami { idle: '...', wave: '...' }
 * @property {string} placeholder       klucz z PLACEHOLDERS
 * @property {number} height            docelowa wysokość w jednostkach sceny
 * @property {[number,number,number]} position
 * @property {number} [rotationY]
 * @property {{idle?: string, hover?: string|null}} [clips]  fragment nazwy klipu
 * @property {boolean} [toon]           podmień materiały na toon
 * @property {[number,number]} [shadow] szerokość, głębokość cienia
 */

export async function createActor(cfg) {
  const container = new THREE.Group();
  container.position.set(...cfg.position);
  container.rotation.y = cfg.rotationY ?? 0;

  let impl = null;
  if (cfg.url) {
    try {
      impl = await modelImpl(cfg);
    } catch (err) {
      console.warn(`[actor] nie udało się wczytać ${cfg.url}, używam placeholdera.`, err);
    }
  }
  if (!impl) impl = placeholderImpl(cfg);

  // hitbox liczony zanim obiekt trafi do kontenera (współrzędne lokalne)
  const hitbox = makeHitbox(impl.object);
  container.add(impl.object, hitbox);
  if (cfg.shadow) container.add(shadowBlob(...cfg.shadow));

  return { container, hitbox, update: impl.update, setHover: impl.setHover };
}

function placeholderImpl(cfg) {
  const factory = PLACEHOLDERS[cfg.placeholder];
  if (!factory) throw new Error(`Brak placeholdera: ${cfg.placeholder}`);
  const p = factory();
  normalizeObject(p.object, cfg.height);
  return p;
}

async function modelImpl(cfg) {
  const [{ object, animations }, extra] = await Promise.all([
    loadModel(cfg.url, { mtl: cfg.mtl, textures: cfg.textures }),
    cfg.animationFiles ? loadAnimationFiles(cfg.animationFiles) : [],
  ]);
  const clips = [...animations, ...extra];

  prepareMeshes(object, { toon: cfg.toon, gradientMap: getGradientMap() });
  normalizeObject(object, cfg.height);

  if (!clips.length) {
    console.info(`[actor] ${cfg.url}: brak animacji, model statyczny.`);
    return { object, update() {}, setHover() {} };
  }

  const mixer = new THREE.AnimationMixer(object);
  const find = (name, fallbackIndex) => {
    if (name) {
      const hit = clips.find((c) => c.name.toLowerCase().includes(name.toLowerCase()));
      if (hit) return hit;
    }
    return clips[fallbackIndex] ?? null;
  };

  console.info(`[actor] ${cfg.url}: klipy ->`, clips.map((c) => c.name));

  const idleClip = find(cfg.clips?.idle ?? 'idle', 0);
  const hoverName = cfg.clips?.hover;
  const hoverClip = hoverName === null ? null : find(hoverName ?? 'wave', 1);

  const idle = mixer.clipAction(idleClip);
  idle.play();

  const hover = hoverClip && hoverClip !== idleClip ? mixer.clipAction(hoverClip) : null;
  // Klip hover gra w pętli przez cały czas hovera i kończy się od razu po zjechaniu myszką.
  if (hover) hover.setLoop(THREE.LoopRepeat, Infinity);
  let active = false;

  return {
    object,
    update(dt) { mixer.update(dt); },
    setHover(on) {
      if (!hover || on === active) return;
      active = on;
      if (on) {
        hover.reset().play();
        idle.crossFadeTo(hover, 0.25, false);
      } else {
        idle.enabled = true;
        idle.play();
        hover.crossFadeTo(idle, 0.15, false);
      }
    },
  };
}

// Niewidoczny prostopadłościan do wykrywania hovera (pewniejszy niż raycast po SkinnedMesh).
function makeHitbox(object) {
  object.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(object);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(size.x, size.y, size.z),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  hit.position.copy(center);
  return hit;
}
