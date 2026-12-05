// CHEST: a box with a hinged lid and something inside. Treasure chest, suitcase, lock box, crate.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, DEG, lerp, clamp, smoothstep } from '../../core/util.js';

const OPEN_MAX = 105 * DEG;

export default defineProp({
  id: 'chest',
  name: 'Chest',
  category: 'containers',
  tags: ['chest', 'treasure', 'suitcase', 'luggage', 'box', 'crate', 'lockbox', 'safe', 'coins', 'gems', 'secret'],
  description: 'Hinged-lid containers with optional contents (coins, gems, papers) and a light that shines out when opened.',
  defaultVariant: 'treasure',
  colorSlots: { body: '#9a6a3f', lid: '#9a6a3f', band: '#e0b13d', lock: '#e0b13d', inside: '#3a2433', gold: '#f2c94c', gem: '#e5586e', gem2: '#4aa3e0', paper: '#f6ecd2', light: '#fff1b0' },
  params: {
    width: { type: 'number', default: 1.2, min: 0.3, max: 3, desc: 'metres, left to right' },
    depth: { type: 'number', default: 0.7, min: 0.2, max: 2, desc: 'metres, front to back' },
    height: { type: 'number', default: 0.5, min: 0.1, max: 1.5, desc: 'height of the base box (lid extra)' },
    lidHeight: { type: 'number', default: 0.18, min: 0.04, max: 0.6, desc: 'thickness of a flat lid (domed lids use depth / 2)' },
    contents: { type: 'enum', default: 'coins', options: ['coins', 'gems', 'papers', 'none'], desc: 'what sits inside' },
    open: { type: 'number', default: 0, min: 0, max: 1, desc: 'start partly open, 0 = closed, 1 = fully open' },
  },
  variants: {
    treasure: { description: 'Domed wooden treasure chest with gold bands and a gold lock.', params: { width: 1.2, depth: 0.7, height: 0.5, contents: 'coins' } },
    suitcase: { description: 'Hard suitcase with two latches and a carry handle.', params: { width: 1.05, depth: 0.65, height: 0.22, lidHeight: 0.2, contents: 'papers' }, colors: { body: '#3b6fb6', lid: '#3b6fb6', band: '#2a2f48', lock: '#d8d8e0' } },
    lockbox: { description: 'Small steel lock box with a padlock.', params: { width: 0.62, depth: 0.4, height: 0.24, lidHeight: 0.1, contents: 'papers' }, colors: { body: '#6f7a93', lid: '#7d88a2', band: '#4a4e5c', lock: '#e0b13d' } },
    crate: { description: 'Rough wooden crate with slats and a loose lid.', params: { width: 0.95, depth: 0.7, height: 0.55, lidHeight: 0.07, contents: 'gems' }, colors: { body: '#c18a55', lid: '#b87c48', band: '#8a5a35' } },
  },
  demo: [
    { verb: 'rattle', at: 0.2, dur: 0.7 },
    { verb: 'open', at: 1.2, dur: 0.6 },
    { verb: 'shine', at: 1.4, dur: 0.9 },
    { verb: 'close', at: 3.2, dur: 0.4 },
  ],
  demoTimes: [0.0, 0.5, 1.9, 2.8],

  verbs: {
    open: { desc: 'Swing the lid open and hold.', dur: 0.6, params: { angle: { default: 105, desc: 'degrees' } }, apply: (s, p, a) => { s.angle = lerp(s.angle, a.angle * DEG, ease.outBack(p)); } },
    close: { desc: 'Close the lid.', dur: 0.4, params: {}, apply: (s, p) => { s.angle *= 1 - ease.in(p); } },
    rattle: {
      desc: 'Lid chatters against the box, as if something inside wants out. Returns to rest.',
      dur: 0.7, params: { times: { default: 4, desc: 'integer rattles' }, amp: { default: 5, desc: 'degrees' } },
      apply: (s, p, a) => { s.rattle += Math.abs(Math.sin(p * Math.PI * Math.round(a.times))) * a.amp * DEG * (1 - p * 0.5); },
    },
    shine: {
      desc: 'Light pours out of the open chest. level 0 turns it off.',
      dur: 0.8, params: { level: { default: 1, desc: '0..1' } },
      apply: (s, p, a) => { s.light = lerp(s.light, clamp(a.level), ease.out(p)); },
    },
  },

  initState: (prop) => ({ angle: prop.params.open * OPEN_MAX, rattle: 0, light: 0 }),

  build(ctx) {
    const { width: W, depth: D, height: Hb, lidHeight: Hl, contents } = ctx.params, V = ctx.variant, dome = V === 'treasure';
    const K = Math.min(W, D) / 0.7; // scale small details with the box
    const wall = 0.06 * K;

    ctx.mesh('base', new THREE.BoxGeometry(W, Hb, D), 'body', { pos: [0, Hb / 2, 0], outline: 0.016 });
    ctx.mesh('lining', new THREE.BoxGeometry(W - 2 * wall, 0.008, D - 2 * wall), 'inside', { pos: [0, Hb + 0.003, 0], outline: 0, cast: false });

    // lid on a hinge at the back top edge
    const lid = ctx.group('lid', { pos: [0, Hb, -D / 2] });
    let lidTop = Hl;
    if (dome) {
      const r = D / 2; lidTop = r;
      const half = (len, rad) => { const g = new THREE.CylinderGeometry(rad, rad, len, 28, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); return g; };
      ctx.mesh('lid_shell', half(W, r), 'lid', { parent: lid, pos: [0, 0, r], outline: 0.016 });
      ctx.mesh(null, new THREE.PlaneGeometry(W, D), 'inside', { parent: lid, pos: [0, 0.002, r], rot: [Math.PI / 2, 0, 0], outline: 0, cast: false });
      for (const sx of [-1, 1]) {
        ctx.mesh(null, half(0.1 * K, r + 0.014), 'band', { parent: lid, pos: [sx * W * 0.3, 0, r], outline: 0.008 });
        ctx.mesh(null, new THREE.BoxGeometry(0.1 * K, Hb + 0.012, D + 0.024), 'band', { pos: [sx * W * 0.3, Hb / 2, 0], outline: 0.008 });
      }
      ctx.mesh(null, new THREE.BoxGeometry(W + 0.024, 0.06, D + 0.024), 'band', { pos: [0, 0.03, 0], outline: 0.008 });
    } else {
      ctx.mesh('lid_shell', new THREE.BoxGeometry(W, Hl, D), 'lid', { parent: lid, pos: [0, Hl / 2, D / 2], outline: 0.016 });
      ctx.mesh(null, new THREE.PlaneGeometry(W - 0.02, D - 0.02), 'inside', { parent: lid, pos: [0, 0.002, D / 2], rot: [Math.PI / 2, 0, 0], outline: 0, cast: false });
    }

    // per-variant hardware
    const front = D / 2;
    if (V === 'treasure') {
      ctx.mesh('lock', new THREE.BoxGeometry(0.17 * K, 0.2 * K, 0.07), 'lock', { pos: [0, Hb - 0.08 * K, front + 0.035], outline: 0.01 });
      ctx.mesh(null, new THREE.BoxGeometry(0.035 * K, 0.07 * K, 0.02), 'inside', { pos: [0, Hb - 0.08 * K, front + 0.075], outline: 0, cast: false });
      ctx.mesh(null, new THREE.BoxGeometry(0.13 * K, 0.12 * K, 0.035), 'lock', { parent: lid, pos: [0, -0.01, D + 0.012], outline: 0.008 });
    } else if (V === 'suitcase') {
      for (const sx of [-1, 1]) ctx.mesh(null, new THREE.BoxGeometry(0.13, 0.085, 0.04), 'lock', { pos: [sx * W * 0.3, Hb - 0.03, front + 0.02], outline: 0.008 });
      ctx.mesh('handle', new THREE.TorusGeometry(0.15, 0.022, 8, 18, Math.PI), 'band', { parent: lid, pos: [0, Hl, D / 2], outline: 0.01 });
    } else if (V === 'lockbox') {
      ctx.mesh('lock', new THREE.BoxGeometry(0.14, 0.12, 0.05), 'lock', { pos: [0, Hb - 0.035, front + 0.04], outline: 0.008 });
      ctx.mesh(null, new THREE.TorusGeometry(0.045, 0.012, 8, 14, Math.PI), 'lock', { pos: [0, Hb + 0.025, front + 0.04], outline: 0.006 });
      for (const sx of [-1, 1]) ctx.mesh(null, new THREE.BoxGeometry(0.03, Hb + 0.012, D + 0.02), 'band', { pos: [sx * W * 0.38, Hb / 2, 0], outline: 0.006 });
    } else if (V === 'crate') {
      for (const y of [0.13, 0.28, 0.43]) ctx.mesh(null, new THREE.BoxGeometry(W + 0.012, 0.035, 0.02), 'band', { pos: [0, y, front + 0.008], outline: 0.006 });
      const len = Math.hypot(W, Hb * 0.8);
      ctx.mesh(null, new THREE.BoxGeometry(len * 0.92, 0.04, 0.02), 'band', { pos: [0, Hb / 2, front + 0.02], rot: [0, 0, Math.atan2(Hb * 0.8, W)], outline: 0.006 });
      for (const sx of [-1, 1]) ctx.mesh(null, new THREE.BoxGeometry(0.07, 0.025, D * 0.92), 'band', { parent: lid, pos: [sx * W * 0.32, Hl + 0.012, D / 2], outline: 0.006 });
    }

    // contents sit on the lining
    if (contents !== 'none') {
      const grp = ctx.group('contents', { pos: [0, Hb + 0.008, 0] });
      const rx = (W - 2 * wall) * 0.42, rz = (D - 2 * wall) * 0.4;
      if (contents === 'coins') {
        for (let i = 0; i < 18; i++) {
          const a = ctx.rng() * Math.PI * 2, d = Math.sqrt(ctx.rng());
          const x = Math.cos(a) * d * rx, z = Math.sin(a) * d * rz, y = 0.015 + (1 - d) * 0.1 * K + ctx.rng() * 0.025;
          ctx.mesh(null, new THREE.CylinderGeometry(0.07 * K, 0.07 * K, 0.016, 14), 'gold', { parent: grp, pos: [x, y, z], rot: [(ctx.rng() - 0.5) * 0.7, ctx.rng() * 3, (ctx.rng() - 0.5) * 0.7], outline: 0.005, cast: false });
        }
        ctx.mesh(null, new THREE.OctahedronGeometry(0.075 * K), 'gem', { parent: grp, pos: [0.05 * K, 0.15 * K, 0.02], rot: [0.3, 0.6, 0.2], outline: 0.006, cast: false });
      } else if (contents === 'gems') {
        for (let i = 0; i < 9; i++) {
          const a = ctx.rng() * Math.PI * 2, d = Math.sqrt(ctx.rng());
          ctx.mesh(null, new THREE.OctahedronGeometry((0.05 + ctx.rng() * 0.04) * K), i % 2 ? 'gem' : 'gem2', { parent: grp, pos: [Math.cos(a) * d * rx, 0.05 + (1 - d) * 0.07 * K, Math.sin(a) * d * rz], rot: [ctx.rng() * 3, ctx.rng() * 3, ctx.rng() * 3], outline: 0.005, cast: false });
        }
      } else {
        for (let i = 0; i < 4; i++) ctx.mesh(null, new THREE.BoxGeometry(rx * 1.2, 0.008, rz * 1.5), 'paper', { parent: grp, pos: [(ctx.rng() - 0.5) * 0.1, 0.01 + i * 0.012, (ctx.rng() - 0.5) * 0.06], rot: [0, (ctx.rng() - 0.5) * 0.35, 0], outline: 0.004, cast: false });
      }
    }

    // light cone (unlit, additive, fades in when the lid is open)
    const cone = new THREE.CylinderGeometry(W * 0.4, W * 0.1, 0.8, 24, 1, true);
    ctx.mesh('light', cone, 'light', { unlit: true, pos: [0, Hb + 0.4, 0], outline: 0, cast: false, fx: true, matOpts: { transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide } });

    ctx.anchor('inside', [0, Hb + 0.06, 0]);
    ctx.anchor('front', [0, Hb * 0.6, D / 2 + 0.1]);
    ctx.anchor('top', [0, Hb + lidTop, 0]);
    lid.userData = { Hb };
  },

  pose(prop, s) {
    prop.parts.lid.rotation.x = -(s.angle + s.rattle);
    if (prop.parts.contents) prop.parts.contents.visible = s.angle + s.rattle > 4 * DEG; // closed lid: nothing may poke through
    const lightMat = prop.parts.light.material;
    const k = s.light * smoothstep(0.1, 0.6, s.angle / (60 * DEG));
    lightMat.opacity = 0.32 * k; prop.parts.light.visible = k > 0.01;
  },
});
