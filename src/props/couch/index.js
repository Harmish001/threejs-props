// COUCH: living room sofa, loveseat, sectional, futon.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { roundedBox } from '../../core/geometry.js';
import { ease } from '../../core/util.js';

export default defineProp({
  id: 'couch',
  name: 'Couch',
  category: 'furniture',
  tags: ['couch', 'sofa', 'loveseat', 'living', 'room', 'seat', 'cushion', 'futon', 'sectional'],
  description: 'Upholstered living-room couches: three-seat sofa, loveseat, L-sectional and futon.',
  defaultVariant: 'sofa',
  colorSlots: { fabric: '#4f79a8', cushion: '#5f8bb8', legs: '#6e4a2e', trim: '#38577a' },
  params: {
    width: { type: 'number', default: 2.1, min: 1.2, max: 3.4, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.9, min: 0.65, max: 1.4, desc: 'metres front to back' },
    height: { type: 'number', default: 0.85, min: 0.6, max: 1.2, desc: 'backrest height in metres' },
    cushions: { type: 'number', default: 3, min: 1, max: 4, desc: 'number of seat cushions' },
  },
  variants: {
    sofa: { description: 'Classic three-seat living-room sofa with plump armrests and wooden legs.', params: { width: 2.1, depth: 0.9, height: 0.85, cushions: 3 } },
    loveseat: { description: 'Compact two-seat loveseat in warm rust fabric.', params: { width: 1.5, depth: 0.85, height: 0.84, cushions: 2 }, colors: { fabric: '#b65a42', cushion: '#c96d54', trim: '#8a3f2d' } },
    sectional: { description: 'Wide modern sectional with low profile and sage fabric.', params: { width: 2.6, depth: 1.0, height: 0.78, cushions: 4 }, colors: { fabric: '#5e856d', cushion: '#719980', legs: '#2a2f48', trim: '#43614e' } },
    futon: { description: 'Minimalist wooden-frame futon without armrests.', params: { width: 1.9, depth: 0.95, height: 0.76, cushions: 2 }, colors: { fabric: '#d9b87a', cushion: '#e5c88f', legs: '#8a5a35', trim: '#b89458' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'plump', at: 0.8, dur: 0.5 },
    { verb: 'bounce', at: 1.8, dur: 0.5 },
  ],
  demoTimes: [0.5, 1.05, 2.0, 2.6],

  verbs: {
    plump: {
      desc: 'Seat cushions squish down and spring back, as if someone just sat or stood up.',
      dur: 0.5, params: { amp: { default: 0.18, desc: 'squish fraction' } },
      apply: (s, p, a) => { s.squish = Math.sin(p * Math.PI) * a.amp * (1 - p * 0.3); },
    },
  },
  initState: () => ({ squish: 0 }),

  build(ctx) {
    const { width: W, depth: D, height: H, cushions } = ctx.params, V = ctx.variant;
    const legH = 0.12, baseH = 0.2, seatH = 0.14, seatY = legH + baseH;
    const armW = V === 'futon' ? 0 : 0.18, innerW = W - armW * 2;
    const backT = 0.2, seatD = D - backT;

    // 4 tapered wooden legs
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      ctx.mesh(null, new THREE.CylinderGeometry(0.04, 0.025, legH, 10), 'legs', {
        pos: [sx * (W / 2 - 0.1), legH / 2, sz * (D / 2 - 0.1)], outline: 0.01,
      });
    }

    // base deck
    ctx.mesh('base', roundedBox(W, baseH, D, 0.04), 'fabric', { pos: [0, legH + baseH / 2, 0], outline: 0.016 });
    // decorative front trim strip
    ctx.mesh(null, new THREE.BoxGeometry(W - 0.06, 0.04, 0.02), 'trim', { pos: [0, legH + 0.06, D / 2 + 0.005], outline: 0, cast: false });

    // backrest
    const backH = H - seatY;
    ctx.mesh('backrest', roundedBox(W, backH, backT, 0.05), 'fabric', {
      pos: [0, seatY + backH / 2 - 0.02, -D / 2 + backT / 2], outline: 0.016,
    });

    // armrests
    if (armW > 0) {
      const armH = Math.min(backH * 0.72, 0.36);
      for (const sx of [-1, 1]) {
        ctx.mesh(null, roundedBox(armW, armH, D * 0.94, 0.05), 'fabric', {
          pos: [sx * (W / 2 - armW / 2), seatY + armH / 2, 0.02], outline: 0.015,
        });
      }
    }

    // seat cushions group (animates on plump)
    const cg = ctx.group('cushions', { pos: [0, seatY, backT / 2] });
    const n = Math.max(1, Math.round(cushions));
    const cw = (innerW - (n - 1) * 0.02) / n;
    for (let i = 0; i < n; i++) {
      const cx = -innerW / 2 + cw / 2 + i * (cw + 0.02);
      ctx.mesh(null, roundedBox(cw, seatH, seatD * 0.94, 0.04), 'cushion', {
        parent: cg, pos: [cx, seatH / 2, 0.02], outline: 0.012,
      });
    }

    // throw pillows at ends
    if (V !== 'futon') {
      for (const sx of [-1, 1]) {
        ctx.mesh(null, roundedBox(0.24, 0.26, 0.1, 0.03), 'trim', {
          parent: cg, pos: [sx * (innerW / 2 - 0.16), seatH + 0.11, -seatD * 0.24],
          rot: [0.22, sx * -0.3, sx * -0.18], outline: 0.01,
        });
      }
    }

    ctx.anchor('seat', [0, seatY + seatH, 0.08]);
    ctx.anchor('top', [0, H, 0]);
    ctx.anchor('front', [0, seatY, D / 2 + 0.1]);
  },

  pose(prop, s) {
    const k = Math.max(0.5, 1 - s.squish);
    prop.parts.cushions.scale.set(1 + s.squish * 0.08, k, 1 + s.squish * 0.08);
  },
});
