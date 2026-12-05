// Verbs every prop understands. A verb never touches meshes directly: it edits an abstract
// `state` object, and the prop's own `pose(prop, state)` turns state into transforms.
// That keeps animation a pure function of time t (frame N always renders the same).
//
// apply(state, p, params, prop, local)
//   p     = linear progress 0..1 (stays 1 after the clip ends, so state verbs persist)
//   local = seconds since the clip started (unbounded, for tails like shake decay)
import { ease, DEG } from './util.js';

const TAU = Math.PI * 2;
const tiny = (v) => Math.max(0.0001, v);

export const COMMON_VERBS = {
  pop_in: {
    desc: 'Scale up from nothing with an overshoot. The prop is hidden until the clip starts.',
    dur: 0.4, params: {},
    before: (s) => { s.rig.s = 0.0001; },
    apply: (s, p) => { s.rig.s *= tiny(ease.outBack(p)); },
  },
  pop_out: {
    desc: 'Shrink to nothing and stay hidden.',
    dur: 0.3, params: {},
    apply: (s, p) => { s.rig.s *= tiny(1 - ease.in(p)); },
  },
  drop_in: {
    desc: 'Fall from above and bounce to rest. Hidden until the clip starts.',
    dur: 0.8, params: { height: { default: 2.5, desc: 'start height in metres' } },
    before: (s) => { s.rig.s = 0.0001; },
    apply: (s, p, a) => { s.rig.y += a.height * (1 - ease.outBounce(p)); },
  },
  shake: {
    desc: 'Quick decaying rattle (impact, fear, rumble). Returns to rest.',
    dur: 0.6, params: { amp: { default: 0.07, desc: 'radians' }, freq: { default: 14, desc: 'hertz' } },
    apply: (s, p, a, _prop, local) => {
      const env = 1 - p;
      s.rig.rz += Math.sin(local * a.freq * TAU) * a.amp * env;
      s.rig.rx += Math.cos(local * a.freq * TAU * 0.83) * a.amp * 0.5 * env;
    },
  },
  wobble: {
    desc: 'Slow sway that settles. Returns to rest.',
    dur: 1.0, params: { amp: { default: 0.16, desc: 'radians' }, freq: { default: 3, desc: 'hertz' } },
    apply: (s, p, a, _prop, local) => { s.rig.rz += Math.sin(local * a.freq * TAU) * a.amp * (1 - p); },
  },
  bounce: {
    desc: 'Hop up and down. Returns to rest.',
    dur: 0.7, params: { height: { default: 0.3, desc: 'metres' }, count: { default: 2, desc: 'integer hops' } },
    apply: (s, p, a) => { s.rig.y += Math.abs(Math.sin(p * Math.PI * Math.round(a.count))) * a.height * (1 - p * 0.5); },
  },
  squash: {
    desc: 'Cartoon squash-and-stretch pulse. Returns to rest.',
    dur: 0.4, params: { amount: { default: 0.22, desc: '0..0.5' } },
    apply: (s, p, a) => { const k = Math.sin(p * Math.PI) * a.amount; s.rig.sy *= 1 - k; s.rig.sx *= 1 + k * 0.5; s.rig.sz *= 1 + k * 0.5; },
  },
  spin: {
    desc: 'Turn around the vertical axis by whole turns (looks identical at rest).',
    dur: 0.8, params: { turns: { default: 1, desc: 'integer turns' } },
    apply: (s, p, a) => { s.rig.ry += ease.inOut(p) * Math.round(a.turns) * TAU; },
  },
  turn: {
    desc: 'Rotate around the vertical axis and stay there.',
    dur: 0.6, params: { deg: { default: 90, desc: 'degrees' } },
    apply: (s, p, a) => { s.rig.ry += ease.inOut(p) * a.deg * DEG; },
  },
  slide: {
    desc: 'Move by an offset and stay there.',
    dur: 0.8, params: { x: { default: 0, desc: 'metres' }, y: { default: 0, desc: 'metres' }, z: { default: 0, desc: 'metres' } },
    apply: (s, p, a) => { const e = ease.inOut(p); s.rig.x += a.x * e; s.rig.y += a.y * e; s.rig.z += a.z * e; },
  },
  glow: {
    desc: 'Warm emissive glow. pulses=0 ramps up and stays; pulses>0 flashes that many times and returns to rest.',
    dur: 0.6, params: { intensity: { default: 0.7, desc: '0..1' }, color: { default: '#ffd27a', desc: 'hex' }, pulses: { default: 0, desc: 'integer' } },
    apply: (s, p, a) => {
      const k = a.pulses > 0 ? Math.abs(Math.sin(p * Math.PI * Math.round(a.pulses))) : ease.out(p);
      const v = a.intensity * k;
      if (v >= s.glow) { s.glow = v; s.glowColor = a.color; }
    },
  },
  glow_off: {
    desc: 'Fade any glow back to nothing.',
    dur: 0.4, params: {},
    apply: (s, p) => { s.glow *= 1 - ease.out(p); },
  },
};
