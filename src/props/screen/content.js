// Flat, unlit pictures shown on a screen face. Built from plain shapes (no textures) so they stay
// crisp, recolour with the screen's colour slots, and can be switched or animated by verbs.
import * as THREE from 'three';
import { roundedRectShape } from '../../core/geometry.js';

export const CONTENT_IDS = ['blank', 'lines', 'chat', 'bars_up', 'bars_down', 'alert', 'check', 'cross', 'play', 'loading'];

export function buildContent(ctx, parent, fw, fh) {
  let z = 0;
  const layer = () => (z += 0.0016);
  const flat = (g, slot, x, y, group, rot = 0, left = false) => {
    const m = ctx.mesh(null, g, slot, { parent: group, unlit: true, pos: [x, y, layer()], rot: [0, 0, rot], outline: 0, cast: false });
    return m;
  };
  const rect = (w, h, slot, x, y, g, o = {}) => {
    const geo = o.r ? new THREE.ShapeGeometry(roundedRectShape(w, h, o.r), 6) : new THREE.PlaneGeometry(w, h);
    if (o.left) geo.translate(w / 2, 0, 0); // pivot on the left edge so scale.x grows rightwards
    return flat(geo, slot, x, y, g, o.rot || 0);
  };
  const disc = (r, slot, x, y, g) => flat(new THREE.CircleGeometry(r, 24), slot, x, y, g);
  const tri = (pts, slot, x, y, g, rot = 0) => flat(new THREE.ShapeGeometry(new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)))), slot, x, y, g, rot);
  const group = (id) => { z = 0; return ctx.group(`content_${id}`, { parent }); };

  const m = fw * 0.08, u = Math.min(fw * 1.15, fh); // glyph unit: phones are narrow
  group('blank');

  // lines: a title row and body rows that "type in" left to right
  { const g = group('lines'); const widths = [0.5, 1, 0.94, 1, 0.62, 1, 0.9, 0.4];
    const rowH = fh * 0.028, gap = fh * 0.062;
    widths.forEach((k, i) => {
      const w = (fw - 2 * m) * k * (i === 0 ? 0.8 : 1), y = fh / 2 - m - i * gap - (i ? fh * 0.04 : 0);
      const row = rect(w, i === 0 ? rowH * 1.7 : rowH, i === 0 ? 'text' : 'ui', -fw / 2 + m, y, g, { left: true, r: rowH * 0.4 });
      row.name = `row_${i}`; row.userData.row = i;
    }); }

  // chat: alternating bubbles
  { const g = group('chat'); const bh = fh * 0.085;
    [['ui', -1, 0.62], ['good', 1, 0.5], ['ui', -1, 0.48], ['good', 1, 0.66], ['ui', -1, 0.36]].forEach(([slot, side, k], i) => {
      const w = (fw - 2 * m) * k, y = fh / 2 - m - bh / 2 - i * bh * 1.35 - fh * 0.03;
      rect(w, bh, slot, side * ((fw - 2 * m) / 2 - w / 2), y, g, { r: bh * 0.4 });
    }); }

  // bars up / down with an arrow
  for (const [id, up] of [['bars_up', true], ['bars_down', false]]) {
    const g = group(id), slot = up ? 'good' : 'bad', base = -fh * 0.3, bw = (fw - 2 * m) / 7;
    rect(fw - 2 * m, fh * 0.012, 'text', 0, base, g);
    const hs = up ? [0.1, 0.18, 0.27, 0.38, 0.5] : [0.5, 0.4, 0.3, 0.19, 0.1];
    hs.forEach((h, i) => rect(bw, fh * h, slot, -fw / 2 + m + bw * (0.5 + i * 1.35), base + (fh * h) / 2, g, { r: bw * 0.12 }));
    const s = fh * 0.09, ay = fh * 0.36;
    tri(up ? [[-s, -s * 0.7], [s, -s * 0.7], [0, s * 0.8]] : [[-s, s * 0.7], [s, s * 0.7], [0, -s * 0.8]], slot, fw / 2 - m - s, ay, g);
  }

  // alert triangle
  { const g = group('alert'), s = u * 0.22;
    tri([[-s * 1.15, -s * 0.9], [s * 1.15, -s * 0.9], [0, s * 1.15]], 'warn', 0, fh * 0.02, g);
    rect(u * 0.04, u * 0.15, 'text', 0, u * 0.03, g, { r: u * 0.015 });
    disc(u * 0.024, 'text', 0, -u * 0.1, g); }

  // check / cross
  for (const id of ['check', 'cross']) {
    const g = group(id), good = id === 'check', r = u * 0.2;
    disc(r, good ? 'good' : 'bad', 0, 0, g);
    if (good) { rect(r * 0.55, r * 0.17, 'light', -r * 0.22, -r * 0.12, g, { rot: -Math.PI / 4, r: r * 0.07 }); rect(r * 1.0, r * 0.17, 'light', r * 0.16, r * 0.06, g, { rot: Math.PI / 4, r: r * 0.07 }); }
    else { rect(r * 1.1, r * 0.18, 'light', 0, 0, g, { rot: Math.PI / 4, r: r * 0.07 }); rect(r * 1.1, r * 0.18, 'light', 0, 0, g, { rot: -Math.PI / 4, r: r * 0.07 }); }
  }

  // play
  { const g = group('play'), r = u * 0.2; disc(r, 'ui', 0, 0, g);
    tri([[-r * 0.32, -r * 0.45], [-r * 0.32, r * 0.45], [r * 0.5, 0]], 'text', 0, 0, g); }

  // loading: ring of dots that the pose() spins
  { const g = group('loading'), n = 8, r = fh * 0.11;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, d = disc(fh * 0.02 + (i / n) * fh * 0.016, 'ui', Math.cos(a) * r, Math.sin(a) * r, g); d.userData.dot = i; } }

  return CONTENT_IDS;
}
