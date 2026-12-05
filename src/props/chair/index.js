// CHAIR: dining chair, stool, armchair, swivel office chair, park bench. All face +z.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, DEG } from '../../core/util.js';

export default defineProp({
  id: 'chair',
  name: 'Chair',
  category: 'furniture',
  tags: ['chair', 'stool', 'armchair', 'office', 'bench', 'seat', 'sit', 'throne', 'furniture'],
  description: 'Seating: dining chair, stool, armchair, swivel office chair and bench. Can be pulled out, tipped over and (office chair) swivelled.',
  defaultVariant: 'chair',
  colorSlots: { frame: '#6b4a2e', seat: '#a8703f', back: '#a8703f', cushion: '#c8553d', metal: '#9aa0b0' },
  params: {
    width: { type: 'number', default: 0.46, min: 0.25, max: 2.5, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.46, min: 0.25, max: 1.2, desc: 'metres front to back' },
    seat: { type: 'number', default: 0.46, min: 0.2, max: 0.9, desc: 'seat height in metres' },
  },
  variants: {
    chair: { description: 'Wooden dining chair with a slatted back.', params: { width: 0.46, depth: 0.46, seat: 0.46 } },
    stool: { description: 'Round bar stool with a foot ring.', params: { width: 0.38, depth: 0.38, seat: 0.68 }, colors: { frame: '#3a3d5c', seat: '#c8553d', metal: '#9aa0b0' } },
    armchair: { description: 'Big upholstered armchair.', params: { width: 0.82, depth: 0.8, seat: 0.42 }, colors: { frame: '#5a3d28', seat: '#8a3b4a', back: '#8a3b4a', cushion: '#b04a5e' } },
    office: { description: 'Swivel office chair on a five-star base with wheels.', params: { width: 0.56, depth: 0.56, seat: 0.5 }, colors: { frame: '#2a2c44', seat: '#3a3d5c', back: '#3a3d5c', cushion: '#4a5a8c' } },
    bench: { description: 'Park bench with slatted seat and back.', params: { width: 1.5, depth: 0.5, seat: 0.45 }, colors: { frame: '#3a3d5c', seat: '#b9824f', back: '#b9824f', metal: '#6d7384' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'pull_out', at: 0.9, dur: 0.5 },
    { verb: 'swivel', at: 1.8, dur: 0.7, deg: 120 },
    { verb: 'tip_over', at: 3.0, dur: 0.6 },
  ],
  demoTimes: [0.5, 1.4, 2.5, 3.8],

  verbs: {
    pull_out: {
      desc: 'Slide the chair backwards (away from its front). A negative dist pushes it in.',
      dur: 0.5, params: { dist: { default: 0.45, desc: 'metres' } },
      apply: (s, p, a) => { s.rig.z -= a.dist * ease.inOut(p); },
    },
    tip_over: {
      desc: 'Fall over backwards onto its back and stay there.',
      dur: 0.6, params: { deg: { default: 90, desc: 'degrees' } },
      apply: (s, p, a, prop) => {
        const D = prop.params.depth, ang = a.deg * DEG * ease.in(p);
        s.rig.rx -= ang; s.rig.y += (D / 2) * Math.sin(ang); s.rig.z += -D / 2 + (D / 2) * Math.cos(ang);
      },
    },
    swivel: {
      desc: 'Seat turns around (office chair only; others ignore it).',
      dur: 0.7, params: { deg: { default: 90, desc: 'degrees' } },
      apply: (s, p, a) => { s.swivel += a.deg * DEG * ease.inOut(p); },
    },
  },
  initState: () => ({ swivel: 0 }),

  build(ctx) {
    const { width: W, depth: D, seat: S } = ctx.params, V = ctx.variant;
    const box = (n, w, h, d, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.BoxGeometry(w, h, d), slot, { pos: [x, y, z], outline: 0.012, ...o });
    const cyl = (n, rt, rb, h, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), slot, { pos: [x, y, z], outline: 0.01, ...o });

    if (V === 'chair') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(null, 0.05, S, 0.05, 'frame', sx * (W / 2 - 0.045), S / 2, sz * (D / 2 - 0.045));
      box('seat', W, 0.05, D, 'seat', 0, S + 0.025, 0);
      for (const sx of [-1, 1]) box(null, 0.045, 0.52, 0.045, 'frame', sx * (W / 2 - 0.045), S + 0.28, -D / 2 + 0.045);
      for (const y of [0.18, 0.31, 0.44]) box(null, W - 0.1, 0.07, 0.025, 'back', 0, S + y, -D / 2 + 0.04, { outline: 0.008 });
    } else if (V === 'stool') {
      cyl('seat', W / 2, W / 2, 0.06, 'seat', 0, S + 0.03, 0, { seg: 28, outline: 0.012 });
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(null, 0.022, 0.026, S, 'frame', sx * W * 0.3, S / 2, sz * W * 0.3, { seg: 10 });
      ctx.mesh(null, new THREE.TorusGeometry(W * 0.3 * 1.414, 0.014, 8, 28), 'metal', { pos: [0, S * 0.38, 0], rot: [Math.PI / 2, 0, 0], outline: 0.006 });
    } else if (V === 'armchair') {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(null, 0.04, 0.03, 0.12, 'frame', sx * (W / 2 - 0.07), 0.06, sz * (D / 2 - 0.07), { seg: 10 });
      box('base', W, S - 0.17, D, 'seat', 0, 0.12 + (S - 0.17) / 2, 0);
      box('cushion', W - 0.34, 0.13, D - 0.16, 'cushion', 0, S + 0.005, 0.04, { outline: 0.01 });
      box('backrest', W, 0.62, 0.2, 'back', 0, S + 0.24, -D / 2 + 0.1);
      box(null, W - 0.36, 0.22, 0.1, 'cushion', 0, S + 0.28, -D / 2 + 0.25, { outline: 0.01 });
      for (const sx of [-1, 1]) box(null, 0.17, 0.3, D, 'seat', sx * (W / 2 - 0.085), S + 0.11, 0);
    } else if (V === 'office') {
      for (let i = 0; i < 5; i++) {
        const g = ctx.group(`arm_${i}`, { rot: [0, (i / 5) * Math.PI * 2, 0] });
        ctx.mesh(null, new THREE.BoxGeometry(0.3, 0.035, 0.05), 'metal', { parent: g, pos: [0.15, 0.075, 0], outline: 0.008 });
        ctx.mesh(null, new THREE.SphereGeometry(0.035, 10, 8), 'frame', { parent: g, pos: [0.3, 0.035, 0], outline: 0.006 });
      }
      cyl(null, 0.03, 0.03, S - 0.1, 'metal', 0, 0.09 + (S - 0.1) / 2, 0, { seg: 10 });
      const sw = ctx.group('swivel');
      ctx.mesh('seat', new THREE.BoxGeometry(W, 0.09, D), 'cushion', { parent: sw, pos: [0, S, 0], outline: 0.012 });
      ctx.mesh('backrest', new THREE.BoxGeometry(W - 0.06, 0.42, 0.08), 'back', { parent: sw, pos: [0, S + 0.34, -D / 2 + 0.06], outline: 0.012 });
      ctx.mesh(null, new THREE.BoxGeometry(0.06, 0.2, 0.06), 'metal', { parent: sw, pos: [0, S + 0.08, -D / 2 + 0.08], outline: 0.008 });
    } else {
      for (const sx of [-1, 1]) {
        for (const sz of [-1, 1]) box(null, 0.06, S, 0.06, 'frame', sx * (W / 2 - 0.08), S / 2, sz * (D / 2 - 0.07));
        box(null, 0.05, 0.05, D, 'frame', sx * (W / 2 - 0.08), S + 0.05, 0);
        box(null, 0.05, 0.42, 0.05, 'frame', sx * (W / 2 - 0.08), S + 0.26, -D / 2 + 0.04);
      }
      for (const z of [-0.3, 0, 0.3]) box(null, W, 0.04, 0.14, 'seat', 0, S + 0.02, z * D, { outline: 0.01 });
      for (const y of [0.16, 0.3]) box(null, W, 0.1, 0.035, 'back', 0, S + y, -D / 2 + 0.03, { outline: 0.01 });
    }
    ctx.anchor('seat_top', [0, S + 0.1, 0]);
    ctx.anchor('back_top', [0, V === 'stool' ? S : S + 0.55, -D / 2 + 0.05]);
    ctx.anchor('front', [0, S * 0.5, D / 2 + 0.1]);
  },

  pose(prop, s) {
    if (prop.parts.swivel) prop.parts.swivel.rotation.y = s.swivel;
  },
});
