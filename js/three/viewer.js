// Mały podgląd 3D (turntable + obracanie myszką) dla kart projektów.
// HTML: <div class="card-frame" data-viewer data-placeholder="robot" data-model="assets/models/robot.glb"></div>
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { createActor } from './actor.js';

export async function mountViewer(el) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  el.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0c0, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(3, 5, 4);
  scene.add(sun);

  const height = Number(el.dataset.height ?? 2);
  const actor = await createActor({
    url: el.dataset.model || null,
    placeholder: el.dataset.placeholder ?? 'character',
    height,
    position: [0, 0, 0],
    shadow: [height * 0.8, height * 0.4],
  });
  scene.add(actor.container);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, height * 0.5, 0);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.enableDamping = true;
  controls.autoRotate = true;
  controls.autoRotateSpeed = 1.5;
  controls.minPolarAngle = Math.PI * 0.25;
  controls.maxPolarAngle = Math.PI * 0.55;

  function resize() {
    const w = el.clientWidth;
    const h = el.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = (height * 0.75) / tan;
    camera.position.set(0, height * 0.7, dist);
    camera.updateProjectionMatrix();
    controls.update();
  }
  new ResizeObserver(resize).observe(el);
  resize();

  // renderuj tylko gdy karta jest widoczna
  let visible = false;
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(el);

  const timer = new THREE.Timer();
  timer.connect(document); // pauza przy ukrytej karcie
  renderer.setAnimationLoop((time) => {
    timer.update(time);
    const dt = Math.min(timer.getDelta(), 0.05);
    if (!visible) return;
    actor.update(dt, timer.getElapsed());
    controls.update();
    renderer.render(scene, camera);
  });

  // klik w kartę nie powinien odpalać linku przy przeciąganiu modelu
  const canvas = renderer.domElement;
  let downX = 0, downY = 0, moved = false, resumeTimer = 0;
  canvas.addEventListener('pointerdown', (e) => {
    downX = e.clientX; downY = e.clientY; moved = false;
    controls.autoRotate = false;
    clearTimeout(resumeTimer);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (e.buttons && Math.hypot(e.clientX - downX, e.clientY - downY) > 5) moved = true;
  });
  canvas.addEventListener('pointerup', () => {
    resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 1500);
  });
  el.closest('a')?.addEventListener('click', (e) => {
    if (moved) { e.preventDefault(); moved = false; }
  });
}

document.querySelectorAll('[data-viewer]').forEach(mountViewer);
