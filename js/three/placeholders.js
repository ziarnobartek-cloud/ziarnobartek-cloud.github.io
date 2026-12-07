// Tymczasowe modele z prymitywów, z animacją proceduralną.
// Każda funkcja zwraca { object, update(dt, time), setHover(bool) }.
// Znikają automatycznie, gdy w konfiguracji sceny podasz ścieżkę do modelu.
import * as THREE from 'three';
import { toonMat, addOutline } from './toon.js';

const COLORS = {
  ink: 0x1b1b1b,
  skin: 0xe0b97f,
  navy: 0x1c2a4a,
  green: 0x8ab55a,
  greenLight: 0xb5d77a,
  cat: 0x8a5a3b,
  metal: 0xc9ccd1,
};

const smooth = (a, b, x) => {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

function mesh(geo, mat, outline = 0.05) {
  const m = new THREE.Mesh(geo, mat);
  if (outline) addOutline(m, outline);
  return m;
}

function stripeTexture() {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 64;
  const g = c.getContext('2d');
  const bands = ['#8ab55a', '#1b1b1b', '#b5d77a', '#1b1b1b'];
  bands.forEach((col, i) => { g.fillStyle = col; g.fillRect(0, i * 16, 4, 16); });
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 2);
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/* ---------------------------------------------------------
   POSTAĆ (idle + machanie ręką po hoverze)
   --------------------------------------------------------- */
export function createCharacterPlaceholder() {
  const root = new THREE.Group();
  const skin = toonMat(COLORS.skin);
  const navy = toonMat(COLORS.navy);
  const sweaterTex = stripeTexture();
  const sweater = toonMat(0xffffff, sweaterTex);
  const armTex = sweaterTex.clone();
  armTex.repeat.set(1, 1.5);
  const sweaterArm = toonMat(0xffffff, armTex);

  for (const x of [-0.13, 0.13]) {
    const leg = mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.95, 16), navy, 0.06);
    leg.position.set(x, 0.52, 0);
    root.add(leg);
    const shoe = mesh(new THREE.SphereGeometry(0.13, 16, 8), navy, 0.06);
    shoe.scale.set(1, 0.45, 1.7);
    shoe.position.set(x * 1.3, 0.06, 0.07);
    root.add(shoe);
  }

  const torso = mesh(new THREE.CylinderGeometry(0.26, 0.3, 0.85, 24), sweater, 0.03);
  torso.position.y = 1.4;
  root.add(torso);

  const makeArm = (side) => {
    const pivot = new THREE.Group();
    pivot.position.set(side * 0.34, 1.76, 0);
    const arm = mesh(new THREE.CylinderGeometry(0.075, 0.07, 0.72, 12), sweaterArm, 0.08);
    arm.position.y = -0.36;
    pivot.add(arm);
    const hand = mesh(new THREE.SphereGeometry(0.08, 12, 8), skin, 0.08);
    hand.position.y = -0.76;
    pivot.add(hand);
    pivot.rotation.z = side * 0.12;
    root.add(pivot);
    return pivot;
  };
  const armR = makeArm(-1); // prawa ręka postaci = lewa strona ekranu
  const armL = makeArm(1);

  const head = new THREE.Group();
  head.position.y = 1.82;
  root.add(head);
  const neck = mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.22, 12), skin, 0.06);
  neck.position.y = 0.06;
  head.add(neck);
  const skull = mesh(new THREE.CapsuleGeometry(0.2, 0.55, 8, 16), skin, 0.04);
  skull.position.y = 0.58;
  skull.rotation.z = 0.08;
  head.add(skull);
  const nose = mesh(new THREE.ConeGeometry(0.05, 0.16, 12), skin, 0.08);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(-0.02, 0.48, 0.22);
  head.add(nose);
  const brow = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.02), new THREE.MeshBasicMaterial({ color: COLORS.ink }));
  brow.position.set(0.03, 0.62, 0.19);
  brow.rotation.z = -0.15;
  head.add(brow);

  const WAVE_DURATION = 2.2;
  let waveT = -1; // -1 = brak machania

  return {
    object: root,
    setHover(on) {
      if (on && waveT < 0) waveT = 0;
    },
    update(dt, t) {
      torso.scale.set(1, 1 + Math.sin(t * 2) * 0.015, 1);
      head.rotation.z = Math.sin(t * 0.8) * 0.04;
      armL.rotation.z = 0.12 + Math.sin(t * 2) * 0.02;

      let env = 0;
      if (waveT >= 0) {
        waveT += dt;
        const p = waveT / WAVE_DURATION;
        env = smooth(0, 0.15, p) * (1 - smooth(0.8, 1, p));
        if (p >= 1) waveT = -1;
      }
      const idleZ = -0.12 + Math.sin(t * 2) * 0.02;
      const waveZ = -2.6 + Math.sin(t * 12) * 0.35;
      armR.rotation.z = THREE.MathUtils.lerp(idleZ, waveZ, env);
      head.rotation.y = env * 0.25;
    },
  };
}

/* ---------------------------------------------------------
   KOT (machanie ogonem, mruczenie po hoverze)
   --------------------------------------------------------- */
export function createCatPlaceholder() {
  const root = new THREE.Group();
  const fur = toonMat(COLORS.cat);

  const body = mesh(new THREE.SphereGeometry(1, 24, 16), fur, 0.05);
  body.scale.set(0.3, 0.36, 0.28);
  body.position.y = 0.36;
  root.add(body);

  const head = new THREE.Group();
  head.position.set(0, 0.76, 0.03);
  root.add(head);
  head.add(mesh(new THREE.SphereGeometry(0.2, 20, 14), fur, 0.05));
  for (const x of [-0.11, 0.11]) {
    const ear = mesh(new THREE.ConeGeometry(0.07, 0.15, 4), fur, 0.1);
    ear.position.set(x, 0.18, 0);
    ear.rotation.z = -x * 1.5;
    head.add(ear);
  }

  // ogon: łańcuch segmentów
  const segs = [];
  let parent = new THREE.Group();
  parent.position.set(0, 0.06, -0.24);
  root.add(parent);
  for (let i = 0; i < 9; i++) {
    const seg = new THREE.Group();
    seg.position.z = i === 0 ? 0 : -0.065;
    seg.add(mesh(new THREE.SphereGeometry(0.045 - i * 0.002, 10, 8), fur, 0.12));
    parent.add(seg);
    segs.push(seg);
    parent = seg;
  }

  let purring = false;

  return {
    object: root,
    setHover(on) { purring = on; },
    update(dt, t) {
      const speed = purring ? 6 : 3;
      segs.forEach((s, i) => {
        s.rotation.y = Math.sin(t * speed - i * 0.55) * 0.28 + 0.08;
        s.rotation.x = i > 5 ? -0.25 : 0;
      });
      head.rotation.z = Math.sin(t * 0.7) * 0.06;
      const buzz = purring ? Math.sin(t * 90) * 0.006 : 0;
      body.scale.set(0.3 + buzz, 0.36 + Math.sin(t * 2.2) * 0.006, 0.28 + buzz);
    },
  };
}

/* ---------------------------------------------------------
   ROBOT (karta projektu)
   --------------------------------------------------------- */
export function createRobotPlaceholder() {
  const root = new THREE.Group();
  const metal = toonMat(COLORS.metal);
  const dark = toonMat(COLORS.ink);

  const body = mesh(new THREE.BoxGeometry(0.7, 0.8, 0.5), metal, 0.03);
  body.position.y = 0.4;
  root.add(body);

  const head = new THREE.Group();
  head.position.y = 1.15;
  root.add(head);
  head.add(mesh(new THREE.BoxGeometry(0.6, 0.45, 0.45), metal, 0.03));
  for (const x of [-0.13, 0.13]) {
    const eye = mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.04, 16), toonMat(0xffffff), 0.1);
    eye.rotation.x = Math.PI / 2;
    eye.position.set(x, 0.06, 0.23);
    head.add(eye);
  }
  const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.05, 0.02), dark);
  mouth.position.set(0, -0.1, 0.23);
  head.add(mouth);
  const antenna = new THREE.Group();
  antenna.position.y = 0.22;
  head.add(antenna);
  const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.22), dark);
  stick.position.y = 0.11;
  antenna.add(stick);
  const bulb = mesh(new THREE.SphereGeometry(0.04), toonMat(COLORS.green), 0.1);
  bulb.position.y = 0.25;
  antenna.add(bulb);

  const arm = new THREE.Group();
  arm.position.set(-0.4, 0.65, 0);
  root.add(arm);
  const upper = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.45), metal, 0.08);
  upper.position.y = -0.22;
  arm.add(upper);

  return {
    object: root,
    setHover() {},
    update(dt, t) {
      antenna.rotation.z = Math.sin(t * 3) * 0.2;
      head.rotation.z = Math.sin(t * 1.2) * 0.05;
      arm.rotation.z = -0.3 + Math.sin(t * 2) * 0.1;
    },
  };
}

/* ---------------------------------------------------------
   ENVIRONMENT (mała dioramka)
   --------------------------------------------------------- */
export function createEnvironmentPlaceholder() {
  const root = new THREE.Group();
  const ground = mesh(new THREE.CylinderGeometry(1.2, 1.25, 0.15, 32), toonMat(COLORS.greenLight), 0.02);
  ground.position.y = 0.075;
  root.add(ground);

  const house = mesh(new THREE.BoxGeometry(0.6, 0.5, 0.5), toonMat(0xe8dcc0), 0.03);
  house.position.set(-0.3, 0.4, -0.1);
  root.add(house);
  const roof = mesh(new THREE.ConeGeometry(0.5, 0.35, 4), toonMat(0xa0473a), 0.04);
  roof.rotation.y = Math.PI / 4;
  roof.position.set(-0.3, 0.82, -0.1);
  root.add(roof);

  const trees = [];
  [[0.55, 0.3], [0.35, -0.55], [0.7, -0.2]].forEach(([x, z], i) => {
    const tree = new THREE.Group();
    tree.position.set(x, 0.15, z);
    const trunk = mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.25), toonMat(0x6b4a2f), 0.1);
    trunk.position.y = 0.12;
    tree.add(trunk);
    const crown = mesh(new THREE.ConeGeometry(0.2, 0.5 + i * 0.1, 10), toonMat(COLORS.green), 0.05);
    crown.position.y = 0.45 + i * 0.05;
    tree.add(crown);
    root.add(tree);
    trees.push(tree);
  });

  return {
    object: root,
    setHover() {},
    update(dt, t) {
      trees.forEach((tr, i) => { tr.rotation.z = Math.sin(t * 1.5 + i) * 0.03; });
    },
  };
}

export const PLACEHOLDERS = {
  character: createCharacterPlaceholder,
  cat: createCatPlaceholder,
  robot: createRobotPlaceholder,
  environment: createEnvironmentPlaceholder,
};
