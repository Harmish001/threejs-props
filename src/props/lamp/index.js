// LAMP: desk lamp, floor lamp, street lamp, oil lantern, candle. Light is faked with an unlit beam / halo (no real lights).
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { lathe } from '../../core/geometry.js';
import { ease, lerp, clamp, DEG } from '../../core/util.js';

export default defineProp({
  id: 'lamp',
  name: 'Lamp',
  category: 'lighting',
  tags: ['lamp', 'light', 'lantern', 'candle', 'street', 'desk', 'night', 'dark', 'flame', 'bulb'],
  description: 'Light sources that switch on, off and flicker: desk lamp (aimable), floor lamp, street lamp, oil lantern and candle with a living flame.',
  defaultVariant: 'desk',
  colorSlots: { base: '#2a2c44', pole: '#9aa0b0', shade: '#e56f5e', glass: '#d6f0ff', bulbOn: '#fff1b0', bulbOff: '#cfd3dc', beam: '#fff1b0', wax: '#f6ecd2', flame: '#ffb347' },
  poseSlots: ['bulbOn', 'bulbOff'],
  params: {
    height: { type: 'number', default: 0.6, min: 0.15, max: 4, desc: 'main height in metres (pole / candle / body)' },
    on: { type: 'boolean', default: true, desc: 'start switched on' },
    beam: { type: 'boolean', default: true, desc: 'show the soft light beam / halo' },
  },
  variants: {
    desk: { description: 'Articulated desk lamp with a coloured shade; `aim` swings the head.', params: { height: 0.6 } },
    floor: { description: 'Tall floor lamp with a drum shade.', params: { height: 1.6 }, colors: { base: '#3a3d5c', pole: '#c9a45a', shade: '#f0d9a0' } },
    street: { description: 'Cast-iron street lamp with a swan-neck arm.', params: { height: 3.2 }, colors: { base: '#2a2c44', pole: '#3a3d5c', shade: '#2a2c44' } },
    lantern: { description: 'Old oil lantern with glass chimney, cap and ring handle.', params: { height: 0.34 }, colors: { base: '#5a5f73', pole: '#8a6a3a', bulbOn: '#ffd27a' } },
    candle: { description: 'Candle on a brass dish with a flickering flame.', params: { height: 0.3 }, colors: { base: '#c9a45a' } },
  },
  demo: [
    { verb: 'switch_off', at: 0, dur: 0.01 },
    { verb: 'switch_on', at: 0.4, dur: 0.2 },
    { verb: 'flicker', at: 1.6, dur: 0.8 },
    { verb: 'aim', at: 2.8, dur: 0.6, deg: 35 },
  ],
  demoTimes: [0.2, 0.9, 1.9, 3.6],

  verbs: {
    switch_on: { desc: 'Light turns on.', dur: 0.2, params: {}, apply: (s, p) => { s.on = lerp(s.on, 1, ease.out(p)); } },
    switch_off: { desc: 'Light turns off.', dur: 0.2, params: {}, apply: (s, p) => { s.on *= 1 - ease.out(p); } },
    flicker: { desc: 'Light stutters like a failing bulb. Returns to rest.', dur: 0.8, params: {}, apply: (s, p) => { s.on *= 1 - 0.85 * Math.abs(Math.sin(p * Math.PI * 9)) * (1 - p); } },
    aim: { desc: 'Swing the lamp head (desk lamp only; others ignore it).', dur: 0.6, params: { deg: { default: 30, desc: 'degrees' } }, apply: (s, p, a) => { s.aim = lerp(s.aim, a.deg * DEG, ease.inOut(p)); } },
  },
  initState: (prop) => ({ on: prop.params.on ? 1 : 0, aim: 0 }),

  build(ctx) {
    const { height: H, beam } = ctx.params, V = ctx.variant;
    const bulbMat = ctx.own(new THREE.MeshBasicMaterial({ color: ctx.colors.bulbOff }));
    const cyl = (n, rt, rb, h, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.CylinderGeometry(rt, rb, h, o.seg || 16), slot, { pos: [x, y, z], outline: 0.01, ...o });
    const bulb = (parent, r, pos) => ctx.mesh('bulb', new THREE.SphereGeometry(r, 14, 10), null, { parent, pos, material: bulbMat, outline: 0.006, cast: false });
    const beamMesh = (parent, geo, pos, maxOp = 0.2) => { const m = ctx.mesh('beam', geo, 'beam', { parent, pos, unlit: true, outline: 0, cast: false, fx: true, matOpts: { transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide } }); m.userData.maxOp = maxOp; return m; };
    let top = H;

    if (V === 'desk') {
      cyl(null, 0.17, 0.18, 0.04, 'base', 0, 0.02, 0, { seg: 28 });
      const L1 = H * 0.55, L2 = H * 0.5;
      const a1 = ctx.group('arm1', { pos: [0, 0.04, 0], rot: [0, 0, 0.5] });
      cyl(null, 0.018, 0.018, L1, 'pole', 0, L1 / 2, 0, { parent: a1, seg: 10, outline: 0.006 });
      const a2 = ctx.group('arm2', { parent: a1, pos: [0, L1, 0], rot: [0, 0, -1.25] });
      ctx.mesh(null, new THREE.SphereGeometry(0.03, 10, 8), 'pole', { parent: a1, pos: [0, L1, 0], outline: 0.006, cast: false });
      cyl(null, 0.016, 0.016, L2, 'pole', 0, L2 / 2, 0, { parent: a2, seg: 10, outline: 0.006 });
      const head = ctx.group('head', { parent: a2, pos: [0, L2, 0], rot: [0, 0, 1.05] });
      head.userData.base = 1.05;
      ctx.mesh('shade', lathe([[0, 0], [0.06, 0], [0.2, -0.24], [0, -0.24]], 28), 'shade', { parent: head, outline: 0.012 });
      bulb(head, 0.06, [0, -0.26, 0]);
      if (beam) beamMesh(head, new THREE.CylinderGeometry(0.14, 0.62, 0.9, 24, 1, true), [0, -0.72, 0]);
    } else if (V === 'floor') {
      cyl(null, 0.22, 0.24, 0.035, 'base', 0, 0.0175, 0, { seg: 28 });
      cyl(null, 0.022, 0.022, H, 'pole', 0, H / 2, 0, { seg: 10 });
      const head = ctx.group('head', { pos: [0, H - 0.1, 0] });
      ctx.mesh('shade', lathe([[0, 0], [0.16, 0], [0.27, 0.32], [0, 0.32]], 32), 'shade', { parent: head, outline: 0.014 });
      bulb(head, 0.07, [0, -0.02, 0]);
      if (beam) beamMesh(head, new THREE.CylinderGeometry(0.15, 0.95, H - 0.1, 28, 1, true), [0, -(H - 0.1) / 2, 0]);
      top = H + 0.22;
    } else if (V === 'street') {
      cyl(null, 0.2, 0.28, 0.3, 'base', 0, 0.15, 0, { seg: 12 });
      cyl(null, 0.05, 0.07, H, 'pole', 0, H / 2, 0, { seg: 12 });
      ctx.mesh(null, new THREE.CylinderGeometry(0.03, 0.03, 0.6, 8), 'pole', { pos: [0.28, H, 0], rot: [0, 0, Math.PI / 2], outline: 0.008, cast: false });
      const head = ctx.group('head', { pos: [0.58, H - 0.02, 0] });
      ctx.mesh(null, new THREE.BoxGeometry(0.4, 0.08, 0.26), 'shade', { parent: head, pos: [0, 0.02, 0], outline: 0.01 });
      const roof = new THREE.CylinderGeometry(0.05, 0.27, 0.13, 4); roof.rotateY(Math.PI / 4);
      ctx.mesh(null, roof, 'shade', { parent: head, pos: [0, 0.12, 0], outline: 0.01 });
      bulb(head, 0.08, [0, -0.06, 0]);
      if (beam) beamMesh(head, new THREE.CylinderGeometry(0.2, 1.35, H - 0.1, 28, 1, true), [0, -(H - 0.1) / 2 - 0.05, 0]);
      top = H + 0.2;
    } else if (V === 'lantern') {
      const g = ctx.group('head');
      ctx.mesh(null, new THREE.BoxGeometry(0.28, 0.04, 0.28), 'base', { parent: g, pos: [0, 0.02, 0], outline: 0.01 });
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) ctx.mesh(null, new THREE.BoxGeometry(0.022, H, 0.022), 'pole', { parent: g, pos: [sx * 0.115, 0.04 + H / 2, sz * 0.115], outline: 0.005, cast: false });
      ctx.mesh('chimney', new THREE.CylinderGeometry(0.1, 0.1, H * 0.85, 20, 1, true), 'glass', { parent: g, pos: [0, 0.04 + H * 0.45, 0], matOpts: { transparent: true, opacity: 0.35, depthWrite: false, side: THREE.DoubleSide }, outline: 0, cast: false });
      bulb(g, 0.055, [0, 0.04 + H * 0.38, 0]);
      const cap = new THREE.CylinderGeometry(0.03, 0.19, 0.11, 4); cap.rotateY(Math.PI / 4);
      ctx.mesh(null, cap, 'base', { parent: g, pos: [0, H + 0.1, 0], outline: 0.01 });
      ctx.mesh(null, new THREE.TorusGeometry(0.075, 0.01, 8, 18), 'pole', { parent: g, pos: [0, H + 0.19, 0], outline: 0.005, cast: false });
      if (beam) beamMesh(g, new THREE.SphereGeometry(0.5, 20, 14), [0, 0.04 + H * 0.4, 0], 0.13);
      top = H + 0.26;
    } else {
      cyl(null, 0.17, 0.17, 0.02, 'base', 0, 0.01, 0, { seg: 24 });
      ctx.mesh(null, lathe([[0, 0.0], [0.1, 0.0], [0.16, 0.03], [0.17, 0.06], [0.15, 0.06], [0.1, 0.03], [0, 0.03]], 24), 'base', { pos: [0, 0.02, 0], outline: 0.008 });
      ctx.mesh(null, new THREE.TorusGeometry(0.07, 0.012, 8, 16, Math.PI * 1.4), 'base', { pos: [0.18, 0.06, 0], rot: [0, 0, -0.7], outline: 0.005, cast: false });
      cyl(null, 0.035, 0.035, H, 'wax', 0, 0.03 + H / 2, 0, { seg: 16 });
      for (const [x, z, y] of [[0.033, 0.01, 0.8], [-0.02, 0.03, 0.55]]) ctx.mesh(null, new THREE.SphereGeometry(0.014, 8, 6), 'wax', { pos: [x, 0.03 + H * y, z], outline: 0.004, cast: false });
      ctx.mesh('flame', new THREE.ConeGeometry(0.032, 0.1, 12), 'flame', { pos: [0, 0.03 + H + 0.06, 0], unlit: true, outline: 0.004, cast: false });
      if (beam) beamMesh(ctx.rig, new THREE.SphereGeometry(0.45, 20, 14), [0, 0.03 + H + 0.06, 0], 0.13);
      top = H + 0.12;
    }
    ctx.anchor('light', [V === 'street' ? 0.58 : 0, V === 'candle' ? top : top * 0.8, 0]);
    ctx.anchor('top', [0, top, 0]);
    ctx.anchor('base', [0, 0, 0]);
    ctx.rig.userData.bulbMat = bulbMat;
  },

  pose(prop, s) {
    const P = prop.parts, c = prop.colors, on = clamp(s.on);
    if (P.bulb) P.bulb.material.color.set(c.bulbOff).lerp(new THREE.Color(c.bulbOn), on);
    if (P.beam) { P.beam.material.opacity = P.beam.userData.maxOp * on; P.beam.visible = on > 0.02; }
    if (P.flame) {
      P.flame.visible = on > 0.05;
      const t = prop._t, k = on * (1 + 0.08 * Math.sin(t * 17));
      P.flame.scale.set(k, on * (1 + 0.14 * Math.sin(t * 23 + 1)), k);
    }
    if (P.head && P.head.userData.base !== undefined) P.head.rotation.z = P.head.userData.base + s.aim;
  },
});
