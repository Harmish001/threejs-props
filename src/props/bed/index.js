// BED: lies along the x axis (head at -x, foot at +x) so a side-on camera sees the whole sleeper.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, lerp, clamp } from '../../core/util.js';

export default defineProp({
  id: 'bed',
  name: 'Bed',
  category: 'furniture',
  tags: ['bed', 'sleep', 'bedroom', 'hospital', 'crib', 'bunk', 'prison', 'blanket', 'pillow', 'night'],
  description: 'Beds seen from the side: single, double, hospital bed, baby crib and bunk bed. The blanket can be pulled up over the sleeper or thrown back.',
  defaultVariant: 'single',
  colorSlots: { frame: '#8a5a35', mattress: '#f0ead8', blanket: '#4f79a8', pillow: '#ffffff', metal: '#cfd3dc' },
  params: {
    length: { type: 'number', default: 2.0, min: 0.8, max: 3, desc: 'metres head to foot (x axis)' },
    width: { type: 'number', default: 1.0, min: 0.5, max: 2.2, desc: 'metres side to side (z axis)' },
    covered: { type: 'number', default: 0.7, min: 0, max: 1, desc: 'how far the blanket covers the bed: 0 = folded at the foot, 1 = pulled up to the pillow' },
  },
  variants: {
    single: { description: 'Wooden single bed with head and foot boards.', params: { length: 2.0, width: 1.0 } },
    double: { description: 'Wide double bed with two pillows and a red quilt.', params: { length: 2.0, width: 1.7 }, colors: { blanket: '#c8553d', frame: '#5a3d28' } },
    hospital: { description: 'Metal hospital bed with side rails and wheels.', params: { length: 2.0, width: 0.95 }, colors: { frame: '#cfd3dc', blanket: '#9fc9e6', mattress: '#ffffff', metal: '#8a93a8' } },
    crib: { description: 'Baby crib with vertical bars.', params: { length: 1.25, width: 0.7 }, colors: { frame: '#e8d8b8', blanket: '#f2b6c8' } },
    bunk: { description: 'Two-storey bunk bed with a ladder.', params: { length: 2.0, width: 0.95 }, colors: { frame: '#6b4a2e', blanket: '#3f8f6a' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'cover', at: 1.0, dur: 0.8, amount: 1 },
    { verb: 'uncover', at: 2.4, dur: 0.6 },
    { verb: 'bounce', at: 3.3, dur: 0.6 },
  ],
  demoTimes: [0.5, 1.5, 2.9, 3.6],

  verbs: {
    cover: { desc: 'Pull the blanket up over the bed (every storey).', dur: 0.8, params: { amount: { default: 1, desc: '0..1' } }, apply: (s, p, a) => { s.cover = lerp(s.cover, clamp(a.amount), ease.inOut(p)); } },
    uncover: { desc: 'Throw the blanket back to the foot of the bed.', dur: 0.6, params: {}, apply: (s, p) => { s.cover = lerp(s.cover, 0, ease.out(p)); } },
  },
  initState: (prop) => ({ cover: prop.params.covered }),

  build(ctx) {
    const { length: L, width: W } = ctx.params, V = ctx.variant;
    const box = (n, w, h, d, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.BoxGeometry(w, h, d), slot, { pos: [x, y, z], outline: 0.012, ...o });
    const cyl = (r, h, slot, x, y, z, o = {}) => ctx.mesh(null, new THREE.CylinderGeometry(r, r, h, o.seg || 8), slot, { pos: [x, y, z], outline: 0.005, cast: false, ...o });
    let blankets = 0, pillowAnchor = [0, 0.6, 0];
    // one sleeping surface: slats frame, mattress, pillows, blanket
    const bedAt = (fy, mh, o = {}) => {
      box(null, L, 0.08, W, 'frame', 0, fy - 0.04, 0);
      box(null, L - 0.14, mh, W - 0.08, 'mattress', 0.01, fy + mh / 2, 0, { outline: 0.01 });
      const np = W > 1.3 ? 2 : 1;
      for (let i = 0; i < np; i++) {
        const z = np === 1 ? 0 : (i ? 1 : -1) * W * 0.24;
        ctx.mesh(null, new THREE.SphereGeometry(1, 14, 10), 'pillow', { pos: [-L / 2 + 0.4, fy + mh + 0.05, z], scale: [0.3, 0.09, o.pillowZ || 0.22], outline: 0.012 });
      }
      const b = ctx.mesh(`blanket_${blankets}`, new THREE.BoxGeometry(1, 0.07, 1), 'blanket', { pos: [0, 0, 0], outline: 0.01 });
      b.userData = { footX: L / 2 - 0.1, top: fy + mh + 0.035, w: W - 0.06, mh };
      blankets++;
      if (!blankets || blankets === 1) pillowAnchor = [-L / 2 + 0.4, fy + mh + 0.15, 0];
    };

    if (V === 'single' || V === 'double') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(null, 0.07, 0.25, 0.07, 'frame', sx * (L / 2 - 0.05), 0.125, sz * (W / 2 - 0.05));
      bedAt(0.25, 0.2);
      box('headboard', 0.08, 0.95, W, 'frame', -L / 2 + 0.04, 0.55, 0);
      box('footboard', 0.06, 0.45, W, 'frame', L / 2 - 0.03, 0.3, 0);
    } else if (V === 'hospital') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ctx.mesh(null, new THREE.SphereGeometry(0.06, 10, 8), 'metal', { pos: [sx * (L / 2 - 0.15), 0.06, sz * (W / 2 - 0.1)], outline: 0.006, cast: false });
      box(null, L - 0.3, 0.06, W - 0.2, 'frame', 0, 0.22, 0);
      bedAt(0.45, 0.14);
      box('headboard', 0.05, 0.6, W, 'frame', -L / 2 + 0.025, 0.7, 0);
      box('footboard', 0.05, 0.4, W, 'frame', L / 2 - 0.025, 0.6, 0);
      for (const sz of [-1, 1]) {
        box(null, L * 0.62, 0.03, 0.03, 'metal', 0.05, 0.98, sz * (W / 2 - 0.02), { outline: 0.006 });
        for (let i = 0; i < 6; i++) box(null, 0.025, 0.4, 0.025, 'metal', -L * 0.26 + i * (L * 0.62 / 5) + 0.05, 0.78, sz * (W / 2 - 0.02), { outline: 0.005, cast: false });
      }
    } else if (V === 'crib') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(null, 0.06, 0.75, 0.06, 'frame', sx * (L / 2 - 0.03), 0.375, sz * (W / 2 - 0.03));
      bedAt(0.32, 0.1, { pillowZ: 0.16 });
      box('headboard', 0.05, 0.55, W - 0.08, 'frame', -L / 2 + 0.025, 0.55, 0);
      box('footboard', 0.05, 0.45, W - 0.08, 'frame', L / 2 - 0.025, 0.55, 0);
      const n = Math.floor((L - 0.2) / 0.1);
      for (const sz of [-1, 1]) {
        box(null, L, 0.04, 0.04, 'frame', 0, 0.77, sz * (W / 2 - 0.03), { outline: 0.006 });
        for (let i = 0; i <= n; i++) cyl(0.013, 0.42, 'frame', -L / 2 + 0.1 + (i * (L - 0.2)) / n, 0.58, sz * (W / 2 - 0.03));
      }
    } else {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(null, 0.07, 1.95, 0.07, 'frame', sx * (L / 2 - 0.035), 0.975, sz * (W / 2 - 0.035));
      bedAt(0.35, 0.16);
      bedAt(1.25, 0.16);
      box('headboard', 0.05, 0.4, W, 'frame', -L / 2 + 0.03, 0.55, 0);
      box(null, L * 0.7, 0.03, 0.03, 'frame', 0.1, 1.7, -(W / 2 - 0.035), { outline: 0.006 });
      box(null, L * 0.7, 0.03, 0.03, 'frame', 0.1, 1.7, W / 2 - 0.035, { outline: 0.006 });
      for (const x of [L / 2 - 0.55, L / 2 - 0.25]) box(null, 0.04, 1.3, 0.03, 'frame', x, 0.7, W / 2 + 0.05, { outline: 0.006 });
      for (let i = 0; i < 5; i++) box(null, 0.34, 0.035, 0.035, 'frame', L / 2 - 0.4, 0.3 + i * 0.25, W / 2 + 0.05, { outline: 0.006, cast: false });
    }
    ctx.anchor('pillow', pillowAnchor);
    ctx.anchor('mattress_center', [0, pillowAnchor[1] - 0.1, 0]);
    ctx.anchor('foot', [L / 2 + 0.2, 0, 0]);
  },

  pose(prop, s) {
    const L = prop.params.length;
    for (const [name, b] of Object.entries(prop.parts)) {
      if (!name.startsWith('blanket_')) continue;
      const u = b.userData, len = lerp(0.28, L * 0.8, clamp(s.cover));
      b.scale.set(len, 1, u.w);
      b.position.set(u.footX - len / 2, u.top + (1 - clamp(s.cover)) * 0.05, 0);
    }
  },
});
