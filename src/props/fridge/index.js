// FRIDGE: kitchen refrigerator with hinged door(s), shelves inside, and interior light.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { roundedBox } from '../../core/geometry.js';
import { ease, DEG, lerp, smoothstep } from '../../core/util.js';

export default defineProp({
  id: 'fridge',
  name: 'Fridge',
  category: 'appliances',
  tags: ['fridge', 'refrigerator', 'kitchen', 'freezer', 'food', 'appliance', 'cold', 'door'],
  description: 'Kitchen refrigerator with hinged door, handle, interior shelves and cold light when opened.',
  defaultVariant: 'modern',
  colorSlots: { body: '#e8eef5', door: '#f4f8fc', inside: '#b8d7eb', trim: '#b8c2d0', handle: '#8d99ae', shelf: '#d6e9f5', light: '#d8f3ff' },
  params: {
    width: { type: 'number', default: 0.9, min: 0.5, max: 1.5, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.8, min: 0.45, max: 1.2, desc: 'metres front to back' },
    height: { type: 'number', default: 1.95, min: 0.85, max: 2.4, desc: 'total height in metres' },
    open: { type: 'number', default: 0, min: 0, max: 1, desc: 'start partly open (0..1)' },
  },
  variants: {
    modern: { description: 'Tall modern two-door fridge with top freezer and brushed metal handles.', params: { width: 0.9, depth: 0.8, height: 1.95 } },
    retro: { description: 'Rounded pastel-mint 1950s fridge with chrome handles.', params: { width: 0.88, depth: 0.78, height: 1.85 }, colors: { body: '#8cd3c5', door: '#9be0d2', trim: '#e6edf2', handle: '#d8dee9' } },
    mini: { description: 'Compact under-counter mini fridge.', params: { width: 0.6, depth: 0.58, height: 0.92 }, colors: { body: '#5a677d', door: '#6b788e', handle: '#c0c6d4' } },
    cream: { description: 'Warm cream farmhouse refrigerator.', params: { width: 0.92, depth: 0.82, height: 1.95 }, colors: { body: '#f2e5cc', door: '#faf0db', trim: '#c9b38c', handle: '#b08952' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'open', at: 0.8, dur: 0.6 },
    { verb: 'rattle', at: 1.8, dur: 0.6 },
    { verb: 'close', at: 2.8, dur: 0.5 },
  ],
  demoTimes: [0.5, 1.5, 2.1, 3.4],

  verbs: {
    open: { desc: 'Swing the fridge door open and turn on the interior light.', dur: 0.6, params: { angle: { default: 100, desc: 'degrees' } }, apply: (s, p, a) => { s.angle = lerp(s.angle, a.angle * DEG, ease.outBack(p)); } },
    close: { desc: 'Swing the fridge door shut.', dur: 0.45, params: {}, apply: (s, p) => { s.angle *= 1 - ease.in(p); } },
    rattle: {
      desc: 'Fridge hums and shakes.',
      dur: 0.6, params: { amp: { default: 0.025, desc: 'metres' } },
      apply: (s, p, a) => { s.rig.rx += Math.sin(p * Math.PI * 10) * a.amp * (1 - p); s.rig.rz += Math.cos(p * Math.PI * 12) * a.amp * 0.7 * (1 - p); },
    },
  },
  initState: (prop) => ({ angle: prop.params.open * 100 * DEG }),

  build(ctx) {
    const { width: W, depth: D, height: H } = ctx.params, V = ctx.variant;
    const footH = 0.06, cabH = H - footH, doorT = 0.08, cabD = D - doorT;
    const r = V === 'retro' ? 0.09 : 0.03;

    // feet
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      ctx.mesh(null, new THREE.CylinderGeometry(0.035, 0.03, footH, 10), 'trim', {
        pos: [sx * (W / 2 - 0.08), footH / 2, sz * (D / 2 - 0.08)], outline: 0.008,
      });
    }

    // main cabinet (slightly recessed at front for interior)
    ctx.mesh('cabinet', roundedBox(W, cabH, cabD, r), 'body', { pos: [0, footH + cabH / 2, -doorT / 2], outline: 0.016 });

    // interior cavity backing & shelves (visible when open)
    const inner = ctx.group('interior', { pos: [0, footH, cabD / 2 - doorT / 2 + 0.004] });
    ctx.mesh(null, new THREE.PlaneGeometry(W - 0.1, cabH - 0.12), 'inside', { parent: inner, pos: [0, cabH / 2, 0], outline: 0, cast: false });
    const shelfCount = V === 'mini' ? 2 : 3;
    for (let i = 1; i <= shelfCount; i++) {
      const sy = (cabH * 0.72) * (i / (shelfCount + 1)) + 0.06;
      ctx.mesh(null, new THREE.BoxGeometry(W - 0.14, 0.025, 0.18), 'shelf', { parent: inner, pos: [0, sy, 0.02], outline: 0.006, cast: false });
    }

    // hinged door pivoted on the left edge (-W/2)
    const hinge = ctx.group('doorHinge', { pos: [-W / 2, footH, cabD / 2 - doorT / 2] });
    if (V === 'mini') {
      ctx.mesh('doorMesh', roundedBox(W, cabH - 0.02, doorT, r), 'door', { parent: hinge, pos: [W / 2, cabH / 2, doorT / 2], outline: 0.015 });
      ctx.mesh(null, new THREE.BoxGeometry(0.035, 0.24, 0.04), 'handle', { parent: hinge, pos: [W - 0.09, cabH * 0.72, doorT + 0.02], outline: 0.008 });
    } else {
      const lowerH = cabH * 0.66, upperH = cabH - lowerH - 0.03;
      ctx.mesh('doorLower', roundedBox(W, lowerH, doorT, r), 'door', { parent: hinge, pos: [W / 2, lowerH / 2 + 0.01, doorT / 2], outline: 0.015 });
      ctx.mesh('doorUpper', roundedBox(W, upperH, doorT, r), 'door', { parent: hinge, pos: [W / 2, lowerH + 0.03 + upperH / 2, doorT / 2], outline: 0.015 });
      ctx.mesh(null, new THREE.BoxGeometry(0.035, 0.38, 0.045), 'handle', { parent: hinge, pos: [W - 0.1, lowerH * 0.65, doorT + 0.025], outline: 0.008 });
      ctx.mesh(null, new THREE.BoxGeometry(0.035, 0.24, 0.045), 'handle', { parent: hinge, pos: [W - 0.1, lowerH + 0.03 + upperH * 0.45, doorT + 0.025], outline: 0.008 });
    }

    // cold light cone pouring out when opened
    ctx.mesh('lightCone', new THREE.ConeGeometry(W * 0.55, 0.9, 20, 1, true), 'light', {
      unlit: true, pos: [0, footH + cabH * 0.55, cabD / 2 + 0.25], rot: [Math.PI / 2, 0, 0],
      outline: 0, cast: false, fx: true,
      matOpts: { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide },
    });

    ctx.anchor('handle', [W / 2 - 0.1, H * 0.52, D / 2 + 0.05]);
    ctx.anchor('front', [0, H * 0.55, D / 2 + 0.15]);
    ctx.anchor('top', [0, H, 0]);
  },

  pose(prop, s) {
    prop.parts.doorHinge.rotation.y = -s.angle;
    const k = smoothstep(0.05, 0.6, s.angle / (60 * DEG));
    prop.parts.lightCone.material.opacity = 0.28 * k;
    prop.parts.lightCone.visible = k > 0.01;
  },
});
