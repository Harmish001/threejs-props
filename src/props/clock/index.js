// CLOCK: wall clock, alarm clock, grandfather clock, digital clock. Hands follow `hours`; `run` makes time fly.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, lerp, clamp } from '../../core/util.js';

const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
const SEGPOS = { a: [0, 0.06, 1], b: [0.03, 0.03, 0], c: [0.03, -0.03, 0], d: [0, -0.06, 1], e: [-0.03, -0.03, 0], f: [-0.03, 0.03, 0], g: [0, 0, 1] };

export default defineProp({
  id: 'clock',
  name: 'Clock',
  category: 'time',
  tags: ['clock', 'time', 'alarm', 'wall', 'grandfather', 'digital', 'hours', 'deadline', 'pendulum', 'morning'],
  description: 'Clocks that show and move time: wall clock, ringing alarm clock, swinging grandfather clock and a digital clock. `set_time` jumps, `run` time-lapses, `ring` rattles the alarm.',
  defaultVariant: 'wall',
  colorSlots: { body: '#8a5a35', face: '#f6ecd2', rim: '#e0b13d', hands: '#2a2c44', accent: '#d94f4f', bell: '#cfd3dc', inside: '#2a1d2e', digit: '#ff5a4f' },
  params: {
    hours: { type: 'number', default: 10.1, min: 0, max: 12, desc: 'time shown, as hours on a 12-hour dial (10.5 = 10:30)' },
    seconds: { type: 'boolean', default: true, desc: 'show a second hand on analogue dials' },
  },
  variants: {
    wall: { description: 'Round wall clock with a gold rim (origin at its bottom; hang it yourself).', params: {}, colors: { body: '#6b4a2e' } },
    alarm: { description: 'Twin-bell alarm clock that rattles and rings.', params: { hours: 6.5 }, colors: { body: '#d94f4f', accent: '#2a2c44', rim: '#cfd3dc', bell: '#e0b13d' } },
    grandfather: { description: 'Tall pendulum clock, always swinging.', params: { hours: 3.0, seconds: false }, colors: { body: '#6b4a2e', rim: '#e0b13d' } },
    digital: { description: 'Bedside digital clock with red seven-segment digits.', params: { hours: 7.25 }, colors: { body: '#2a2c44', hands: '#3a3d5c' } },
  },
  demo: [
    { verb: 'set_time', at: 0, dur: 0.01, hours: 9 },
    { verb: 'run', at: 0.6, dur: 1.4, hours: 3 },
    { verb: 'ring', at: 2.6, dur: 1.0 },
    { verb: 'set_time', at: 3.8, dur: 0.4, hours: 12 },
  ],
  demoTimes: [0.2, 1.3, 3.0, 4.2],

  verbs: {
    set_time: { desc: 'Move the hands to a time (blends smoothly).', dur: 0.6, params: { hours: { default: 3, desc: '0..12' } }, apply: (s, p, a) => { s.hours = lerp(s.hours, a.hours, ease.inOut(p)); } },
    run: { desc: 'Time-lapse: the hands spin forward by this many hours.', dur: 1.5, params: { hours: { default: 1, desc: 'hours to advance' } }, apply: (s, p, a) => { s.hours += a.hours * ease.inOut(p); } },
    ring: { desc: 'Alarm rattles and rings (bells on the alarm clock; a shake on the others). Returns to rest.', dur: 1.2, params: {}, apply: (s, p, _a, _prop, local) => { s.ring = 1 - ease.in(p); s.rig.rz += Math.sin(local * 70) * 0.03 * (1 - p); } },
  },
  initState: (prop) => ({ hours: prop.params.hours, ring: 0 }),

  build(ctx) {
    const V = ctx.variant, show = ctx.params.seconds;
    const box = (n, w, h, d, slot, x, y, z, o = {}) => ctx.mesh(n, new THREE.BoxGeometry(w, h, d), slot, { pos: [x, y, z], outline: 0.012, ...o });
    const dial = (pos, R, parent) => {
      const g = ctx.group('dial', { parent, pos });
      ctx.mesh(null, new THREE.CylinderGeometry(R, R, 0.03, 48), 'face', { parent: g, rot: [Math.PI / 2, 0, 0], outline: 0.01 });
      ctx.mesh(null, new THREE.TorusGeometry(R + 0.005, R * 0.09, 10, 48), 'rim', { parent: g, pos: [0, 0, 0.005], outline: 0.01 });
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2, big = i % 3 === 0, r = R * 0.8;
        ctx.mesh(null, new THREE.BoxGeometry(big ? 0.03 : 0.018, big ? R * 0.2 : R * 0.12, 0.01), 'hands', { parent: g, pos: [Math.sin(a) * r, Math.cos(a) * r, 0.02], rot: [0, 0, -a], outline: 0, cast: false });
      }
      const hand = (name, w, len, slot, z) => { const h = ctx.group(name, { parent: g, pos: [0, 0, z] }); ctx.mesh(null, new THREE.BoxGeometry(w, len, 0.012), slot, { parent: h, pos: [0, len * 0.4, 0], outline: 0.006, cast: false }); return h; };
      hand('hand_h', R * 0.12, R * 0.5, 'hands', 0.03);
      hand('hand_m', R * 0.085, R * 0.78, 'hands', 0.04);
      const hs = hand('hand_s', R * 0.035, R * 0.88, 'accent', 0.05); hs.visible = show;
      ctx.mesh(null, new THREE.SphereGeometry(R * 0.07, 12, 8), 'accent', { parent: g, pos: [0, 0, 0.055], outline: 0.005, cast: false });
      return g;
    };

    if (V === 'wall') {
      const R = 0.35;
      ctx.mesh('case', new THREE.CylinderGeometry(R + 0.06, R + 0.06, 0.08, 48), 'body', { pos: [0, R + 0.06, -0.02], rot: [Math.PI / 2, 0, 0], outline: 0.014 });
      dial([0, R + 0.06, 0.03], R, ctx.rig);
      ctx.anchor('face', [0, R + 0.06, 0.2]); ctx.anchor('top', [0, 2 * R + 0.12, 0]);
    } else if (V === 'alarm') {
      ctx.mesh('case', new THREE.CylinderGeometry(0.3, 0.3, 0.18, 40), 'body', { pos: [0, 0.36, 0], rot: [Math.PI / 2, 0, 0], outline: 0.014 });
      dial([0, 0.36, 0.095], 0.23, ctx.rig);
      for (const s of [-1, 1]) {
        const b = ctx.group(s < 0 ? 'bell_l' : 'bell_r', { pos: [s * 0.2, 0.63, 0], rot: [0, 0, -s * 0.5] });
        b.userData.base = -s * 0.5;
        ctx.mesh(null, new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), 'bell', { parent: b, outline: 0.01 });
        ctx.mesh(null, new THREE.CylinderGeometry(0.012, 0.012, 0.08, 8), 'hands', { pos: [s * 0.17, 0.05, 0], outline: 0.004, cast: false });
      }
      box(null, 0.03, 0.05, 0.03, 'hands', 0, 0.68, 0, { outline: 0.005, cast: false });
      for (const s of [-1, 1]) ctx.mesh(null, new THREE.CylinderGeometry(0.02, 0.02, 0.09, 8), 'hands', { pos: [s * 0.2, 0.04, 0], rot: [0, 0, s * 0.35], outline: 0.005, cast: false });
      ctx.anchor('face', [0, 0.36, 0.2]); ctx.anchor('top', [0, 0.72, 0]);
    } else if (V === 'grandfather') {
      box('base_case', 0.58, 0.22, 0.36, 'body', 0, 0.11, 0);
      box('waist', 0.44, 1.1, 0.3, 'body', 0, 0.77, 0);
      box('hood', 0.54, 0.56, 0.34, 'body', 0, 1.6, 0);
      box(null, 0.62, 0.05, 0.38, 'rim', 0, 1.9, 0, { outline: 0.008 });
      const roof = new THREE.Shape([new THREE.Vector2(-0.31, 0), new THREE.Vector2(0.31, 0), new THREE.Vector2(0, 0.2)]);
      const rg = new THREE.ExtrudeGeometry(roof, { depth: 0.36, bevelEnabled: false }); rg.translate(0, 0, -0.18);
      ctx.mesh(null, rg, 'body', { pos: [0, 1.925, 0], outline: 0.01 });
      box(null, 0.3, 0.86, 0.012, 'inside', 0, 0.77, 0.153, { outline: 0.006, cast: false });
      const pend = ctx.group('pendulum', { pos: [0, 1.15, 0.165] });
      box(null, 0.014, 0.6, 0.01, 'rim', 0, -0.3, 0, { parent: pend, outline: 0.004, cast: false });
      ctx.mesh(null, new THREE.CylinderGeometry(0.085, 0.085, 0.018, 24), 'rim', { parent: pend, pos: [0, -0.62, 0], rot: [Math.PI / 2, 0, 0], outline: 0.006, cast: false });
      dial([0, 1.62, 0.175], 0.2, ctx.rig);
      ctx.anchor('face', [0, 1.62, 0.3]); ctx.anchor('top', [0, 2.15, 0]);
    } else {
      box('case', 0.64, 0.3, 0.2, 'body', 0, 0.17, 0);
      box(null, 0.54, 0.2, 0.012, 'inside', 0, 0.18, 0.103, { outline: 0.006, cast: false });
      for (const s of [-1, 1]) box(null, 0.07, 0.04, 0.12, 'hands', s * 0.24, 0.02, 0, { outline: 0.006, cast: false });
      const dg = ctx.group('digits', { pos: [0, 0.18, 0.112] });
      [-0.19, -0.095, 0.095, 0.19].forEach((x, i) => {
        for (const [k, [sx, sy, hz]] of Object.entries(SEGPOS)) {
          const m = ctx.mesh(`seg_${i}_${k}`, new THREE.BoxGeometry(hz ? 0.05 : 0.012, hz ? 0.012 : 0.05, 0.004), 'digit', { parent: dg, pos: [x + sx, sy, 0], unlit: true, outline: 0, cast: false });
          m.userData = { digit: i, seg: k };
        }
      });
      for (const y of [-0.025, 0.025]) ctx.mesh(null, new THREE.BoxGeometry(0.014, 0.014, 0.004), 'digit', { parent: dg, pos: [0, y, 0], unlit: true, outline: 0, cast: false });
      ctx.anchor('face', [0, 0.18, 0.22]); ctx.anchor('top', [0, 0.32, 0]);
    }
  },

  pose(prop, s) {
    const P = prop.parts, h = ((s.hours % 12) + 12) % 12;
    if (P.hand_h) {
      P.hand_h.rotation.z = -(h / 12) * Math.PI * 2;
      P.hand_m.rotation.z = -(h % 1) * Math.PI * 2;
      P.hand_s.rotation.z = -(((s.hours * 3600) % 60) / 60) * Math.PI * 2;
    }
    if (P.pendulum) P.pendulum.rotation.z = Math.sin(prop._t * Math.PI) * 0.3;
    if (P.bell_l) { const w = Math.sin(prop._t * 70) * 0.2 * s.ring; P.bell_l.rotation.z = P.bell_l.userData.base + w; P.bell_r.rotation.z = P.bell_r.userData.base - w; }
    if (P.digits) {
      const hh = Math.floor(h) || 12, mm = Math.floor((h % 1) * 60);
      const ds = [hh >= 10 ? 1 : null, hh % 10, Math.floor(mm / 10), mm % 10];
      P.digits.children.forEach((m) => { if (m.userData.digit !== undefined) { const d = ds[m.userData.digit]; m.visible = d !== null && SEG[d].includes(m.userData.seg); } });
    }
  },
});
