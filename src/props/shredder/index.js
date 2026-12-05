// SHREDDER: office paper shredder with feed slot, indicator LED, and shredded confetti strips.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { roundedBox } from '../../core/geometry.js';
import { ease, lerp } from '../../core/util.js';

export default defineProp({
  id: 'shredder',
  name: 'Shredder',
  category: 'office',
  tags: ['shredder', 'paper', 'office', 'destroy', 'brain', 'file', 'document', 'delete'],
  description: 'Office paper shredder with top feed slot, glowing status light, and animated paper strips.',
  defaultVariant: 'office',
  colorSlots: { body: '#3b4252', head: '#252934', trim: '#565f75', bin: '#4c566a', led: '#4ce08a', paper: '#f5ecd2' },
  params: {
    width: { type: 'number', default: 0.55, min: 0.3, max: 1.0, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.42, min: 0.25, max: 0.8, desc: 'metres front to back' },
    height: { type: 'number', default: 0.88, min: 0.45, max: 1.4, desc: 'total height in metres' },
  },
  variants: {
    office: { description: 'Standard dark-slate office shredder with green power LED.', params: { width: 0.55, depth: 0.42, height: 0.88 } },
    heavy: { description: 'Wide heavy-duty archive shredder in industrial grey.', params: { width: 0.72, depth: 0.5, height: 1.02 }, colors: { body: '#6d7384', head: '#3d424f', trim: '#9aa2b2', led: '#ff9f43' } },
    desk: { description: 'Compact cream desk-side shredder.', params: { width: 0.4, depth: 0.3, height: 0.56 }, colors: { body: '#e6dcc8', head: '#5c5346', trim: '#c9bca3', bin: '#d4c8b0' } },
    danger: { description: 'Red-accented emergency memory shredder.', params: { width: 0.6, depth: 0.44, height: 0.92 }, colors: { body: '#4a3538', head: '#2b1e22', trim: '#d94848', led: '#ff4d4d' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'shred', at: 0.8, dur: 1.2 },
    { verb: 'shake', at: 2.2, dur: 0.5 },
  ],
  demoTimes: [0.5, 1.3, 1.8, 2.6],

  verbs: {
    shred: {
      desc: 'Feed paper into the slot while the shredder vibrates and strips flutter out.',
      dur: 1.1, params: {},
      apply: (s, p) => {
        s.feed = p;
        s.active = Math.sin(p * Math.PI);
        s.rig.rx += Math.sin(p * Math.PI * 22) * 0.03 * s.active;
        s.rig.rz += Math.cos(p * Math.PI * 18) * 0.025 * s.active;
      },
    },
  },
  initState: () => ({ feed: 0, active: 0 }),

  build(ctx) {
    const { width: W, depth: D, height: H } = ctx.params;
    const headH = H * 0.24, binH = H - headH;

    // lower bin + viewing window
    ctx.mesh('bin', roundedBox(W, binH, D, 0.03), 'body', { pos: [0, binH / 2, 0], outline: 0.015 });
    ctx.mesh(null, new THREE.BoxGeometry(W * 0.56, binH * 0.48, 0.02), 'bin', { pos: [0, binH * 0.55, D / 2 + 0.005], outline: 0.008 });

    // top shredder head
    ctx.mesh('head', roundedBox(W + 0.03, headH, D + 0.03, 0.035), 'head', { pos: [0, binH + headH / 2, 0], outline: 0.015 });
    ctx.mesh(null, new THREE.BoxGeometry(W * 0.72, 0.025, 0.05), 'trim', { pos: [0, H + 0.005, 0], outline: 0.006 });

    // status LED
    ctx.mesh('led', new THREE.SphereGeometry(0.025, 12, 10), 'led', {
      unlit: true, pos: [W * 0.34, binH + headH * 0.65, D / 2 + 0.022], outline: 0, cast: false,
    });

    // paper sheet being fed down into the slot
    const sheet = ctx.group('sheet', { pos: [0, H, 0] });
    ctx.mesh(null, new THREE.BoxGeometry(W * 0.52, 0.26, 0.012), 'paper', { parent: sheet, pos: [0, 0.13, 0], outline: 0.006 });

    // shredded strips visible in the front window
    const strips = ctx.group('strips', { pos: [0, binH * 0.45, D / 2 + 0.02] });
    for (let i = -3; i <= 3; i++) {
      ctx.mesh(null, new THREE.BoxGeometry(0.022, 0.16, 0.01), 'paper', {
        parent: strips, pos: [i * (W * 0.07), 0, 0], rot: [0, 0, (ctx.rng() - 0.5) * 0.3], outline: 0.003, cast: false,
      });
    }

    ctx.anchor('slot', [0, H + 0.02, 0]);
    ctx.anchor('top', [0, H + 0.18, 0]);
    ctx.anchor('front', [0, H * 0.55, D / 2 + 0.12]);
  },

  pose(prop, s) {
    const sh = prop.parts.sheet;
    if (s.feed > 0.01 && s.feed < 0.99) {
      sh.visible = true;
      sh.position.y = prop.params.height + 0.04 - s.feed * 0.26;
    } else {
      sh.visible = false;
    }
    prop.parts.strips.visible = s.active > 0.05;
    prop.parts.strips.position.y = prop.params.height * 0.36 - s.feed * 0.12;
  },
});
