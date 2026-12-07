// Scena na stronie głównej: postać dyplomowa + kot.
import * as THREE from 'three';
import { createActor } from './actor.js';
import { setupRenderer, addLights } from './lighting.js';
import { startPurr, stopPurr } from '../sfx.js';

/* =========================================================
   KONFIGURACJA - tu podmieniasz placeholdery na modele
   ========================================================= */
const ACTORS = {
  character: {
    // Jurek: model + idle z Mixamo, machanie z osobnego pliku (ten sam szkielet)
    url: 'assets/models/jurek_idle.fbx',
    animationFiles: { wave: 'assets/models/jurek_waving.fbx' },
    textures: { 'initialShadingGroup-Kolor.png': 'assets/models/jurek_kolor.jpg' },
    placeholder: 'character',
    height: 2.8,
    position: [0.9, 0, 0],
    rotationY: -0.2,
    clips: { idle: 'mixamo', hover: 'wave' }, // klip idle z Mixamo nazywa się "mixamo.com"; wave w pętli podczas hovera
    toon: false,
    shadow: [1.6, 0.7],
  },
  cat: {
    hidden: true,                 // na razie ukryty; false = kot wraca na scenę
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

// Kamera. Postacie się nie obracają, tylko kamera.
//   orbit: obrót wokół środka sceny (+ = w prawo), lift: wysokość nad środkiem sceny
//   shift: przesunięcie kamery w "krokach" (1 krok = STEP jednostek sceny; postać ma 2.8 = ok. 1.8 m)
//   lookAt: 'eyes' = kamera celuje prosto w oczy Jurka; null = w środek sceny (target)
const STEP = 1.0;
const VIEW = {
  width: 4.6,
  height: 3.4,
  target: new THREE.Vector3(-0.1, 1.45, 0),
  orbit: 0.35 + THREE.MathUtils.degToRad(2),
  lift: 0.4,
  shift: { right: 0.5, up: 1 },
  lookAt: 'eyes',
};

// Oczy: między kością głowy a czubkiem głowy (Mixamo); bez szkieletu = 90% wysokości postaci.
function findEyes(actor, fallbackHeight) {
  actor.container.updateMatrixWorld(true);
  let head = null, top = null;
  actor.container.traverse((o) => {
    if (!o.isBone) return;
    const n = o.name.toLowerCase();
    if (n.endsWith('headtop_end')) top = o;
    else if (n.endsWith('head')) head = o;
  });
  if (head && top) {
    const a = head.getWorldPosition(new THREE.Vector3());
    const b = top.getWorldPosition(new THREE.Vector3());
    return a.lerp(b, 0.4);
  }
  return actor.container.localToWorld(new THREE.Vector3(0, fallbackHeight * 0.9, 0));
}

/* ========================================================= */

export async function initLandingScene(stage) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  setupRenderer(renderer);
  addLights(scene, { size: 3 });

  const actors = await Promise.all(
    Object.entries(ACTORS).filter(([, cfg]) => !cfg.hidden).map(async ([name, cfg]) => {
      const actor = await createActor(cfg);
      actor.name = name;
      actor.onHover = cfg.onHover;
      actor.hitbox.userData.actor = actor;
      scene.add(actor.container);
      return actor;
    }),
  );

  const character = actors.find((a) => a.name === 'character');
  const aim = VIEW.lookAt === 'eyes' && character
    ? findEyes(character, ACTORS.character.height)
    : VIEW.target;

  // stopy i czubek głowy Jurka (z hitboxa, poza animacją) -> do wyśrodkowania go w pionie
  let feet = null, head = null;
  if (character) {
    const box = new THREE.Box3().setFromObject(character.hitbox);
    const mid = box.getCenter(new THREE.Vector3());
    feet = new THREE.Vector3(mid.x, box.min.y, mid.z);
    head = new THREE.Vector3(mid.x, box.max.y, mid.z);
  }

  // --- dopasowanie kamery do rozmiaru kontenera ---
  function resize() {
    const w = stage.clientWidth;
    const h = stage.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const dist = Math.max(VIEW.height / 2 / tan, VIEW.width / 2 / (tan * camera.aspect));
    const right = new THREE.Vector3(Math.cos(VIEW.orbit), 0, -Math.sin(VIEW.orbit)); // prawo ekranu
    camera.position.set(
      VIEW.target.x + Math.sin(VIEW.orbit) * dist,
      VIEW.target.y + VIEW.lift,
      VIEW.target.z + Math.cos(VIEW.orbit) * dist,
    );
    camera.position.addScaledVector(right, VIEW.shift.right * STEP);
    camera.position.y += VIEW.shift.up * STEP;
    camera.lookAt(aim);

    // Oś kamery zostaje na oczach, ale kadr przesuwamy (lens shift):
    //   poziomo: środek sceny (VIEW.target) w środku obrazu,
    //   pionowo: Jurek wyśrodkowany, tyle samo miejsca nad głową co pod stopami.
    // Jeśli Jurek zajmuje więcej niż FILL wysokości, kamera lekko się oddala (zoom < 1).
    const FILL = 0.8;
    camera.zoom = 1;
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const c = VIEW.target.clone().project(camera);
    let cy = c.y;
    let zoom = 1;
    if (feet && head) {
      const yf = feet.clone().project(camera).y;
      const yh = head.clone().project(camera).y;
      cy = (yf + yh) / 2;
      zoom = Math.min(1, (2 * FILL) / Math.abs(yh - yf));
    }
    camera.zoom = zoom;
    camera.setViewOffset(w, h, (c.x * zoom * w) / 2, (-cy * zoom * h) / 2, w, h);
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
