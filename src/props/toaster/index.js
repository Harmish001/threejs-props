// TOASTER: countertop toaster with lever, glowing heating slots, and pop-up toast slices.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { roundedBox } from '../../core/geometry.js';
import { ease, lerp } from '../../core/util.js';

export default defineProp({
  id: 'toaster',
  name: 'Toaster',
  category: 'appliances',
  tags: ['toaster', 'kitchen', 'toast', 'bread', 'breakfast', 'appliance', 'counter'],
  description: 'Countertop toaster with lever and pop-up toast slices.',
  defaultVariant: 'chrome',
  colorSlots: { body: '#c8d0dc', trim: '#383d4a', lever: '#222530', bread: '#e2b270', crust: '#9c612d', glow: '#ff6b2b' },
  params: {
    width: { type: 'number', default: 0.38, min: 0.24, max: 0.6, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.26, min: 0.18, max: 0.4, desc: 'metres front to back' },
    height: { type: 'number', default: 0.26, min: 0.18, max: 0.4, desc: 'body height in metres' },
  },
  variants: {
    chrome: { description: 'Shiny chrome two-slice toaster with black trim.', params: { width: 0.38, depth: 0.26, height: 0.26 } },
    retro: { description: 'Rounded pastel-red retro toaster.', params: { width: 0.4, depth: 0.28, height: 0.27 }, colors: { body: '#d9534f', trim: '#e8ecf2', lever: '#e8ecf2' } },
    cream: { description: 'Warm cream kitchen toaster.', params: { width: 0.38, depth: 0.26, height: 0.26 }, colors: { body: '#f0e2c6', trim: '#6e5239', lever: '#d9b04a' } },
    dark: { description: 'Matte charcoal modern toaster.', params: { width: 0.42, depth: 0.27, height: 0.26 }, colors: { body: '#3b4252', trim: '#1d1b2e', lever: '#c0c6d4' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'push_down', at: 0.8, dur: 0.35 },
    { verb: 'pop_up', at: 2.0, dur: 0.45 },
  ],
  demoTimes: [0.5, 1.3, 2.15, 2.8],

  verbs: {
    push_down: { desc: 'Push the toaster lever down and heat the slots.', dur: 0.35, params: {}, apply: (s, p) => { s.down = lerp(s.down, 1, ease.inOut(p)); s.heat = lerp(s.heat, 1, ease.out(p)); } },
    pop_up: { desc: 'Toast pops up energetically!', dur: 0.45, params: {}, apply: (s, p) => { s.down = lerp(s.down, 0, ease.outBack(p)); s.heat = lerp(s.heat, 0, ease.out(p)); s.pop = Math.sin(p * Math.PI) * 0.14; } },
  },
  initState: () => ({ down: 0, heat: 0, pop: 0 }),

  build(ctx) {
    const { width: W, depth: D, height: H } = ctx.params;
    const baseH = 0.03;

    ctx.mesh('base', roundedBox(W + 0.03, baseH, D + 0.03, 0.02), 'trim', { pos: [0, baseH / 2, 0], outline: 0.01 });
    ctx.mesh('body', roundedBox(W, H - baseH, D, 0.05), 'body', { pos: [0, baseH + (H - baseH) / 2, 0], outline: 0.014 });

    // two dark slots on top + glowing element
    for (const sz of [-D * 0.18, D * 0.18]) {
      ctx.mesh(null, new THREE.BoxGeometry(W * 0.72, 0.012, 0.04), 'trim', { pos: [0, H + 0.002, sz], outline: 0, cast: false });
    }
    ctx.mesh('glow', new THREE.BoxGeometry(W * 0.68, 0.014, D * 0.42), 'glow', {
      unlit: true, pos: [0, H + 0.004, 0], outline: 0, cast: false, fx: true,
      matOpts: { transparent: true, opacity: 0, blending: THREE.AdditiveBlending },
    });

    // toast slices group
    const toast = ctx.group('toast', { pos: [0, H - 0.04, 0] });
    for (const sz of [-D * 0.18, D * 0.18]) {
      const slice = ctx.group(null, { parent: toast, pos: [0, 0, sz] });
      ctx.mesh(null, roundedBox(W * 0.56, 0.15, 0.026, 0.02), 'bread', { parent: slice, pos: [0, 0.075, 0], outline: 0.008 });
      ctx.mesh(null, new THREE.BoxGeometry(W * 0.58, 0.025, 0.03), 'crust', { parent: slice, pos: [0, 0.15, 0], outline: 0.006 });
    }

    // side lever
    const lever = ctx.group('lever', { pos: [W / 2 + 0.015, H * 0.68, 0] });
    ctx.mesh(null, new THREE.BoxGeometry(0.05, 0.025, 0.05), 'lever', { parent: lever, pos: [0.02, 0, 0], outline: 0.008 });

    ctx.anchor('top', [0, H + 0.16, 0]);
    ctx.anchor('front', [0, H * 0.5, D / 2 + 0.08]);
  },

  pose(prop, s) {
    const { height: H } = prop.params;
    prop.parts.lever.position.y = H * (0.68 - s.down * 0.36);
    prop.parts.toast.position.y = H - 0.06 - s.down * 0.08 + s.pop;
    prop.parts.glow.material.opacity = s.heat * 0.75;
    prop.parts.glow.visible = s.heat > 0.02;
  },
});
