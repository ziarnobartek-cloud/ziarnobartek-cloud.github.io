// Scena na stronie głównej: postać dyplomowa + kot.
import * as THREE from 'three';
import { createActor } from './actor.js';
import { startPurr, stopPurr } from '../sfx.js';

/* =========================================================
   KONFIGURACJA - tu podmieniasz placeholdery na modele
   ========================================================= */
const ACTORS = {
  character: {
    url: null,                    // np. 'assets/models/postac.glb' lub '.fbx'
    animationFiles: null,         // np. { idle: 'assets/models/postac_idle.fbx', wave: 'assets/models/postac_wave.fbx' }
    placeholder: 'character',
    height: 2.8,
    position: [0.9, 0, 0],
    rotationY: -0.2,
    clips: { idle: 'idle', hover: 'wave' },
    toon: false,
    shadow: [1.6, 0.7],
  },
  cat: {
    url: null,                    // np. 'assets/models/kot.glb'
    animationFiles: null,
    placeholder: 'cat',
    height: 0.95,
    position: [-1.1, 0, 0.5],
    rotationY: Math.PI + 0.7,     // tyłem do kamery, patrzy na postać
    clips: { idle: 'idle', hover: null },
    toon: false,
    shadow: [1.1, 0.6],
    onHover: (on) => (on ? startPurr() : stopPurr()),
  },
};

const VIEW = { width: 4.6, height: 3.4, target: new THREE.Vector3(-0.1, 1.45, 0) };

/* ========================================================= */

export async function initLandingScene(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const actors = await Promise.all(
    Object.entries(ACTORS).map(async ([name, cfg]) => {
      const actor = await createActor(cfg);
      actor.name = name;
      actor.onHover = cfg.onHover;
      actor.hitbox.userData.actor = actor;
      scene.add(actor.container);
      return actor;
    }),
  );

  // --- dopasowanie kamery do rozmiaru kontenera ---
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(VIEW.height / 2 / tan, VIEW.width / 2 / (tan * camera.aspect));
    camera.position.set(VIEW.target.x, VIEW.target.y + 0.4, VIEW.target.z + dist);
    camera.lookAt(VIEW.target);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // --- hover ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitboxes = actors.map((a) => a.hitbox);
  let hovered = null;

  function setHovered(actor) {
    if (actor === hovered) return;
    if (hovered) { hovered.setHover(false); hovered.onHover?.(false); }
    hovered = actor;
    if (hovered) { hovered.setHover(true); hovered.onHover?.(true); }
    stage.classList.toggle('is-hovering', !!hovered);
  }

  function pick(e) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1,
    );
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(hitboxes, false)[0];
    return hit ? hit.object.userData.actor : null;
  }

  renderer.domElement.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') setHovered(pick(e));
  });
  renderer.domElement.addEventListener('pointerleave', () => setHovered(null));
  // dotyk: tap = hover na 2.5 s
  renderer.domElement.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const a = pick(e);
    setHovered(a);
    if (a) setTimeout(() => { if (hovered === a) setHovered(null); }, 2500);
  });

  // --- pętla ---
  const timer = new THREE.Timer();
  timer.connect(document); // pauza przy ukrytej karcie
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    const t = timer.getElapsed();
    actors.forEach((a) => a.update(dt, t));
    renderer.render(scene, camera);
  });

  return { scene, camera, renderer, actors };
}

const stage = document.querySelector('[data-landing-stage]');
if (stage) initLandingScene(stage);
