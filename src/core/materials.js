// Toon materials + inverted-hull outlines. Everything is untextured on purpose
// (software WebGL renders it fast, and it matches the flat-cartoon look).
import * as THREE from 'three';

export const INK = '#1d1b2e';
export const DEFAULT_OUTLINE = 0.016; // world units at scale 1

let _gradient = null;
function gradientMap() {
  if (!_gradient) {
    _gradient = new THREE.DataTexture(new Uint8Array([95, 175, 255]), 3, 1, THREE.RedFormat);
    _gradient.minFilter = _gradient.magFilter = THREE.NearestFilter;
    _gradient.needsUpdate = true;
  }
  return _gradient;
}

export function toonMaterial(color, o = {}) {
  return new THREE.MeshToonMaterial({ color, gradientMap: gradientMap(), ...o });
}
export function unlitMaterial(color, o = {}) {
  return new THREE.MeshBasicMaterial({ color, ...o });
}

export function outlineMaterial(thickness, color = INK) {
  const m = new THREE.MeshBasicMaterial({ color, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uThick = { value: thickness };
    sh.vertexShader = sh.vertexShader
      .replace('void main() {', 'uniform float uThick;\nvoid main() {')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += normalize(normal) * uThick;');
  };
  m.customProgramCacheKey = () => 'outline';
  m.userData.outline = true;
  return m;
}

// Outline hulls need smooth normals, otherwise hard-edged boxes split apart at the corners.
const _smoothCache = new WeakMap();
export function smoothedGeometry(src) {
  if (_smoothCache.has(src)) return _smoothCache.get(src);
  const g = src.index ? src.toNonIndexed() : src.clone();
  const pos = g.attributes.position;
  const key = (i) => `${Math.round(pos.getX(i) * 2000)},${Math.round(pos.getY(i) * 2000)},${Math.round(pos.getZ(i) * 2000)}`;
  const acc = new Map();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    n.crossVectors(b.sub(a), c.sub(a)); // area-weighted face normal
    for (let k = 0; k < 3; k++) {
      const kk = key(i + k);
      const v = acc.get(kk) || new THREE.Vector3();
      v.add(n); acc.set(kk, v);
    }
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = acc.get(key(i)).clone().normalize();
    out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(out, 3));
  g.deleteAttribute('uv');
  _smoothCache.set(src, g);
  return g;
}

export function addOutline(mesh, thickness = DEFAULT_OUTLINE, color = INK, hullSource = null) {
  const hull = new THREE.Mesh(smoothedGeometry(hullSource || mesh.geometry), outlineMaterial(thickness, color));
  hull.userData.outline = true;
  hull.name = `${mesh.name}:outline`;
  mesh.add(hull);
  return hull;
}
