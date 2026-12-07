// Narzędzia do płaskiego, "rysunkowego" looku.
import * as THREE from 'three';

let gradientMap = null;

/** 3-stopniowe cieniowanie dla MeshToonMaterial. */
export function getGradientMap() {
  if (gradientMap) return gradientMap;
  const data = new Uint8Array([90, 90, 90, 255, 180, 180, 180, 255, 255, 255, 255, 255]);
  gradientMap = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  gradientMap.minFilter = gradientMap.magFilter = THREE.NearestFilter;
  gradientMap.needsUpdate = true;
  return gradientMap;
}

/** Zwykły materiał PBR: płynny, realistyczny światłocień. Domyślny dla placeholderów. */
export function litMat(color, { map = null, roughness = 0.7, metalness = 0 } = {}) {
  return new THREE.MeshStandardMaterial({ color, map, roughness, metalness });
}

export function toonMat(color, map = null) {
  return new THREE.MeshToonMaterial({ color, map, gradientMap: getGradientMap() });
}

const outlineMat = new THREE.MeshBasicMaterial({ color: 0x1b1b1b, side: THREE.BackSide });

/**
 * Obrys metodą "inverted hull": powiększona kopia geometrii renderowana od tyłu.
 * Działa dla zwykłych meshy wyśrodkowanych w (0,0,0). Dla SkinnedMesh trzeba
 * shadera z przesunięciem wzdłuż normalnej (patrz CLAUDE.md).
 */
export function addOutline(mesh, thickness = 0.04) {
  const hull = new THREE.Mesh(mesh.geometry, outlineMat);
  hull.scale.setScalar(1 + thickness);
  hull.raycast = () => {}; // nie przeszkadza w hoverze
  mesh.add(hull);
  return mesh;
}

/** Miękki cień pod postacią (gradient na płaszczyźnie, bez shadow map). */
export function shadowBlob(width = 1, depth = 0.5, opacity = 0.35) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(0,0,0,${opacity})`);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, depth),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }),
  );
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = 0.002;
  plane.raycast = () => {};
  return plane;
}
