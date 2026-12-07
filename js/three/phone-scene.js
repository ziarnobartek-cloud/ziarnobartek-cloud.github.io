// Kontakt: czerwony telefon 3D spada na miejsce i dzwoni; hover / tap podnosi słuchawkę.
import * as THREE from 'three';
import { createActor } from './actor.js';
import { setupRenderer, addLights } from './lighting.js';

/* =========================================================
   KONFIGURACJA - podmiana placeholdera na model:
   url: 'assets/models/telefon.glb', clips: { idle: 'ring', hover: 'pickup' }
   ========================================================= */
const PHONE = {
  url: null,
  animationFiles: null,
  placeholder: 'phone',
  height: 0.9,
  position: [0, 0, 0],
  rotationY: 0.5,
  clips: { idle: 'ring', hover: 'pickup' },
  shadow: [1.7, 1.2],
};

const VIEW = { width: 1.9, height: 1.7, target: new THREE.Vector3(0, 0.45, 0) };
const DROP = { height: 3, delay: 0.3, duration: 1.0 };

/* ========================================================= */

function bounce(p) {
  const n = 7.5625, d = 2.75;
  if (p < 1 / d) return n * p * p;
  if (p < 2 / d) return n * (p -= 1.5 / d) * p + 0.75;
  if (p < 2.5 / d) return n * (p -= 2.25 / d) * p + 0.9375;
  return n * (p -= 2.625 / d) * p + 0.984375;
}

export async function initPhoneScene(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  setupRenderer(renderer);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  addLights(scene, { size: 2 });

  const actor = await createActor(PHONE);
  scene.add(actor.container);
  const baseY = actor.container.position.y;

  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(VIEW.height / 2 / tan, VIEW.width / 2 / (tan * camera.aspect));
    camera.position.set(VIEW.target.x, VIEW.target.y + dist * 0.4, VIEW.target.z + dist);
    camera.lookAt(VIEW.target);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(stage);
  resize();

  // --- hover / tap ---
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hovered = false;
  const setHovered = (on) => {
    if (on === hovered) return;
    hovered = on;
    actor.setHover(on);
    stage.classList.toggle('is-hovering', on);
  };
  const pick = (e) => {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.set(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(actor.hitbox, false).length > 0;
  };
  const canvas = renderer.domElement;
  canvas.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') setHovered(pick(e)); });
  canvas.addEventListener('pointerleave', () => setHovered(false));
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse') return;
    const hit = pick(e);
    setHovered(hit);
    if (hit) setTimeout(() => setHovered(false), 2500);
  });

  // --- spadanie ---
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let dropT = reduce ? Infinity : -DROP.delay;

  let visible = true;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(stage);

  const timer = new THREE.Timer();
  timer.connect(document);
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    if (!visible) return;
    const dt = Math.min(timer.getDelta(), 0.05);

    dropT += dt;
    const p = THREE.MathUtils.clamp(dropT / DROP.duration, 0, 1);
    const fall = 1 - bounce(p);
    actor.container.position.y = baseY + fall * DROP.height;
    actor.container.rotation.z = fall * 0.5;

    actor.update(dt, timer.getElapsed());
    renderer.render(scene, camera);
  });
}

const stage = document.querySelector('[data-phone-stage]');
if (stage) initPhoneScene(stage);
