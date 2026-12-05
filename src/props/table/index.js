// TABLE: dining table, desk with drawers, shop counter, round table, workbench.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, lerp } from '../../core/util.js';

export default defineProp({
  id: 'table',
  name: 'Table',
  category: 'furniture',
  tags: ['table', 'desk', 'counter', 'workbench', 'dining', 'office', 'shop', 'drawer', 'kitchen', 'meeting'],
  description: 'Tables you put other things on: dining table, desk with two working drawers, shop counter, round table and workbench with a vise.',
  defaultVariant: 'dining',
  colorSlots: { top: '#b9824f', legs: '#8a5a35', panel: '#9a6a3f', drawer: '#c18a55', metal: '#d9b04a' },
  params: {
    width: { type: 'number', default: 1.6, min: 0.4, max: 4, desc: 'metres left to right (diameter for the round table)' },
    depth: { type: 'number', default: 0.9, min: 0.3, max: 2.5, desc: 'metres front to back (ignored by the round table)' },
    height: { type: 'number', default: 0.75, min: 0.3, max: 1.3, desc: 'height of the table top in metres' },
  },
  variants: {
    dining: { description: 'Four-legged wooden dining table with an apron.', params: { width: 1.6, depth: 0.9, height: 0.75 } },
    desk: { description: 'Office desk: side panel, drawer pedestal with two drawers that slide out.', params: { width: 1.4, depth: 0.7, height: 0.75 }, colors: { top: '#c9a36b', panel: '#6b4a2e', drawer: '#8a5a35', legs: '#6b4a2e' } },
    counter: { description: 'Shop counter with an overhanging top and a panelled front.', params: { width: 2.2, depth: 0.7, height: 1.0 }, colors: { top: '#e8d8b8', panel: '#6d7384', legs: '#4a4e5c', drawer: '#565b6b' } },
    round: { description: 'Round pedestal table.', params: { width: 1.1, depth: 1.1, height: 0.72 }, colors: { top: '#e8d8b8', legs: '#3a3d5c', panel: '#3a3d5c' } },
    workbench: { description: 'Heavy workbench with a lower shelf and a vise.', params: { width: 1.8, depth: 0.7, height: 0.9 }, colors: { top: '#a98558', legs: '#5a3d28', panel: '#6e4a2e', metal: '#8a93a8' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'open_drawer', at: 1.0, dur: 0.5, which: 0 },
    { verb: 'open_drawer', at: 1.8, dur: 0.5, which: 1 },
    { verb: 'close_drawer', at: 3.0, dur: 0.4, which: 0 },
  ],
  demoTimes: [0.5, 1.4, 2.4, 3.6],

  verbs: {
    open_drawer: {
      desc: 'Slide a drawer out (desk only; other tables ignore it).',
      dur: 0.5, params: { which: { default: 0, options: [0, 1], desc: '0 = top drawer, 1 = lower drawer' }, dist: { default: 0.32, desc: 'metres' } },
      apply: (s, p, a) => { s.d[a.which] = lerp(s.d[a.which], a.dist, ease.out(p)); },
    },
    close_drawer: {
      desc: 'Push a drawer back in.',
      dur: 0.4, params: { which: { default: 0, options: [0, 1], desc: '0 or 1' } },
      apply: (s, p, a) => { s.d[a.which] *= 1 - ease.inOut(p); },
    },
  },
  initState: () => ({ d: [0, 0] }),

  build(ctx) {
    const { width: W, depth: D, height: H } = ctx.params, V = ctx.variant;
    const T = V === 'workbench' ? 0.09 : V === 'counter' ? 0.07 : 0.05;
    const box = (n, w, h, d, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.BoxGeometry(w, h, d), slot, { pos: [x, y, z], outline: 0.014, ...o });
    const leg = (x, z, w = 0.07) => box(null, w, H - T, w, 'legs', x, (H - T) / 2, z, { outline: 0.012 });

    if (V === 'round') {
      ctx.mesh('top', new THREE.CylinderGeometry(W / 2, W / 2, T, 40), 'top', { pos: [0, H - T / 2, 0], outline: 0.014 });
      ctx.mesh(null, new THREE.CylinderGeometry(0.07, 0.09, H - T, 16), 'legs', { pos: [0, (H - T) / 2, 0], outline: 0.012 });
      ctx.mesh(null, new THREE.CylinderGeometry(W * 0.3, W * 0.33, 0.05, 28), 'panel', { pos: [0, 0.025, 0], outline: 0.012 });
    } else {
      box('top', V === 'counter' ? W + 0.06 : W, T, V === 'counter' ? D + 0.12 : D, 'top', 0, H - T / 2, V === 'counter' ? 0.06 : 0);
    }
    if (V === 'dining') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * (W / 2 - 0.08), sz * (D / 2 - 0.08));
      for (const sz of [-1, 1]) box(null, W - 0.2, 0.08, 0.025, 'panel', 0, H - T - 0.04, sz * (D / 2 - 0.1), { outline: 0.008 });
      for (const sx of [-1, 1]) box(null, 0.025, 0.08, D - 0.2, 'panel', sx * (W / 2 - 0.1), H - T - 0.04, 0, { outline: 0.008 });
    } else if (V === 'desk') {
      const pw = 0.42, cd = D - 0.06, cx = W / 2 - pw / 2 - 0.03;
      box('pedestal', pw, H - T, cd, 'panel', cx, (H - T) / 2, 0);
      box(null, 0.04, H - T, D - 0.1, 'panel', -(W / 2 - 0.05), (H - T) / 2, 0);
      box(null, W - pw - 0.12, 0.25, 0.025, 'panel', -pw / 2 - 0.02, H - T - 0.125, -(D / 2 - 0.07), { outline: 0.008 });
      const z0 = cd / 2;
      [0, 1].forEach((i) => {
        const h = i === 0 ? 0.2 : 0.3, y = H - T - 0.12 - i * 0.27;
        const g = ctx.group(`drawer_${i}`, { pos: [cx, y, z0] });
        ctx.mesh(null, new THREE.BoxGeometry(pw - 0.04, h, 0.025), 'drawer', { parent: g, pos: [0, 0, 0.012], outline: 0.01 });
        ctx.mesh(null, new THREE.BoxGeometry(pw - 0.08, h - 0.05, cd * 0.7), 'drawer', { parent: g, pos: [0, 0, -cd * 0.35], outline: 0.008 });
        ctx.mesh(null, new THREE.SphereGeometry(0.025, 10, 8), 'metal', { parent: g, pos: [0, 0, 0.04], outline: 0.005 });
        g.userData.z0 = z0;
      });
    } else if (V === 'counter') {
      box('front', W, H - T, D - 0.1, 'panel', 0, (H - T) / 2 + 0.05, -0.05);
      box(null, W - 0.04, 0.1, D - 0.06, 'legs', 0, 0.05, -0.03, { outline: 0.01 });
      const n = Math.max(2, Math.round(W / 0.7));
      for (let i = 0; i < n; i++) box(null, W / n - 0.1, H * 0.55, 0.02, 'drawer', -W / 2 + (W / n) * (i + 0.5), H * 0.5, D / 2 - 0.09, { outline: 0.008 });
    } else if (V === 'workbench') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(sx * (W / 2 - 0.08), sz * (D / 2 - 0.08), 0.09);
      box('shelf', W - 0.2, 0.04, D - 0.14, 'panel', 0, 0.26, 0);
      box(null, W - 0.2, 0.1, 0.03, 'panel', 0, H - T - 0.07, D / 2 - 0.1, { outline: 0.008 });
      box('vise', 0.16, 0.13, 0.2, 'metal', -W / 2 + 0.2, H + 0.065, D / 2 - 0.1);
      ctx.mesh(null, new THREE.CylinderGeometry(0.014, 0.014, 0.2, 8), 'metal', { pos: [-W / 2 + 0.2, H + 0.06, D / 2 + 0.07], rot: [Math.PI / 2, 0, 0], outline: 0.005 });
    }
    ctx.anchor('top_center', [0, H, 0]);
    ctx.anchor('front', [0, H * 0.6, D / 2 + 0.1]);
    ctx.anchor('seat_spot', [0, 0, (V === 'round' ? W / 2 : D / 2) + 0.45]);
  },

  pose(prop, s) {
    for (let i = 0; i < 2; i++) { const g = prop.parts[`drawer_${i}`]; if (g) g.position.z = g.userData.z0 + s.d[i]; }
  },
});
