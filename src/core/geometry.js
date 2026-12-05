// Geometry helpers: lathe with guaranteed outward winding, rounded boxes, arch outlines.
import * as THREE from 'three';

function facesOutward(g) {
  const p = g.attributes.position, n = g.attributes.normal;
  let best = 0, bestR = -1;
  for (let i = 0; i < p.count; i++) {
    const r = Math.hypot(p.getX(i), p.getZ(i));
    if (r > bestR) { bestR = r; best = i; }
  }
  return p.getX(best) * n.getX(best) + p.getZ(best) * n.getZ(best) > 0;
}

/** Revolve a [r, y] profile (bottom centre first, outer wall going up). Fixes winding automatically. */
export function lathe(points, segments = 36) {
  let pts = points.map((p) => (Array.isArray(p) ? new THREE.Vector2(p[0], p[1]) : p.clone()));
  let g = new THREE.LatheGeometry(pts, segments);
  if (!facesOutward(g)) { g.dispose(); g = new THREE.LatheGeometry(pts.reverse(), segments); }
  return g;
}

export function roundedRectShape(w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + h - r); s.absarc(x + w - r, y + h - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + h); s.absarc(x + r, y + h - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}

/** Box with rounded vertical edges (extruded along z), centred on the origin. */
export function roundedBox(w, h, d, r = 0.03, seg = 5) {
  const g = new THREE.ExtrudeGeometry(roundedRectShape(w, h, r), { depth: d, bevelEnabled: false, curveSegments: seg });
  g.translate(0, 0, -d / 2);
  return g;
}

/**
 * Points of a doorway outline, left-bottom -> up -> (arch) -> down -> right-bottom.
 * `e` grows (+) or shrinks (-) the outline on the sides and top. Bottom stays at y = 0.
 */
export function openingPoints(w, h, arched, e = 0, arcSeg = 18) {
  const hw = w / 2 + e;
  if (!arched) return [[-hw, 0], [-hw, h + e], [hw, h + e], [hw, 0]];
  const cy = h - w / 2;
  const pts = [[-hw, 0], [-hw, cy]];
  for (let i = 1; i < arcSeg; i++) { const a = Math.PI - (i / arcSeg) * Math.PI; pts.push([Math.cos(a) * hw, cy + Math.sin(a) * hw]); }
  pts.push([hw, cy], [hw, 0]);
  return pts;
}
export function extrudePoints(points, depth) {
  const s = new THREE.Shape(points.map((p) => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}

/** Smooth [r, y] profile through control points (centripetal Catmull-Rom: no loops, y forced to rise). */
export function smoothProfile(raw, samples = 48) {
  const curve = new THREE.CatmullRomCurve3(raw.map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  const out = [];
  let top = -Infinity;
  for (const v of curve.getPoints(samples)) { top = Math.max(top, v.y); out.push([Math.max(v.x, 0.001), top]); }
  out[0] = [0, raw[0][1]];
  return out.filter((p, i) => i === 0 || p[1] > out[i - 1][1] + 1e-4 || i === out.length - 1);
}

export const rectPoints = (w, h, cx = 0, cy = 0) => [[cx - w / 2, cy - h / 2], [cx + w / 2, cy - h / 2], [cx + w / 2, cy + h / 2], [cx - w / 2, cy + h / 2]];
export const circlePoints = (r, n = 40, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * Math.PI * 2) * r, cy + Math.sin((i / n) * Math.PI * 2) * r]);

/** Extrude an outline with one hole (frames, walls with openings), centred in z. */
export function extrudeRing(outerPts, holePts, depth) {
  const shape = new THREE.Shape(outerPts.map((p) => new THREE.Vector2(p[0], p[1])));
  shape.holes.push(new THREE.Path(holePts.map((p) => new THREE.Vector2(p[0], p[1]))));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  g.translate(0, 0, -depth / 2);
  return g;
}
