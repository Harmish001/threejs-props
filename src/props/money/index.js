// MONEY: coin stacks, banknote bundles, a money sack, gold bars. Items pile up one by one with `grow`.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { lathe, smoothProfile } from '../../core/geometry.js';
import { ease, lerp, clamp } from '../../core/util.js';

const MAX = { coins: 30, notes: 20, bars: 10, bag: 20 };

export default defineProp({
  id: 'money',
  name: 'Money',
  category: 'valuables',
  tags: ['money', 'coins', 'cash', 'banknotes', 'gold', 'bars', 'bag', 'savings', 'rich', 'lottery', 'treasure'],
  description: 'Wealth you can grow on screen: coin stacks, banknote bundles, a money sack that fills up and a pyramid of gold bars. `grow` drops items in one by one.',
  defaultVariant: 'coins',
  colorSlots: { gold: '#f2c94c', gold_dark: '#d9a82b', note: '#7ac28a', note_dark: '#4f9a5c', band: '#f6ecd2', bag: '#c9a36b', tie: '#6e4a2e' },
  params: {
    count: { type: 'number', default: 14, min: 0, max: 30, desc: 'how many items are showing (coins 30 max, notes 20, bars 10, bag fullness 0-20)' },
  },
  variants: {
    coins: { description: 'Three stacks of gold coins.', params: { count: 14 } },
    notes: { description: 'Two piles of banded banknote bundles.', params: { count: 10 } },
    bag: { description: 'A money sack that swells as `count` rises.', params: { count: 14 } },
    bars: { description: 'Pyramid of gold bars (up to 10).', params: { count: 10 }, colors: { gold: '#f5d04e', gold_dark: '#c9971f' } },
  },
  demo: [
    { verb: 'grow', at: 0, dur: 0.01, to: 0 },
    { verb: 'grow', at: 0.3, dur: 1.6, to: 30 },
    { verb: 'bounce', at: 2.4, dur: 0.6 },
    { verb: 'grow', at: 3.2, dur: 0.8, to: 8 },
  ],
  demoTimes: [0.1, 0.9, 2.2, 3.9],

  verbs: {
    grow: {
      desc: 'Items pop in (or out) one by one until `to` are showing. Use a smaller `to` to spend money.',
      dur: 1.2, params: { to: { default: 20, desc: 'item count to end on' } },
      apply: (s, p, a) => { s.shown = lerp(s.shown, a.to, ease.out(p)); },
    },
  },
  initState: (prop) => ({ shown: prop.params.count }),

  build(ctx) {
    const V = ctx.variant, N = MAX[V], rng = ctx.rng;
    const items = (i, pos) => { const g = ctx.group(`item_${i}`, { pos }); g.userData.base = pos; return g; };
    if (V === 'coins') {
      const cols = [[-0.24, 0.0], [0.0, -0.05], [0.24, 0.03]];
      for (let i = 0; i < N; i++) {
        const [cx, cz] = cols[i % 3], row = Math.floor(i / 3);
        const g = items(i, [cx + (rng() - 0.5) * 0.03, 0.015 + row * 0.032, cz + (rng() - 0.5) * 0.03]);
        g.rotation.y = rng() * 3;
        ctx.mesh(null, new THREE.CylinderGeometry(0.13, 0.13, 0.03, 22), 'gold', { parent: g, outline: 0.006, cast: false });
        ctx.mesh(null, new THREE.CylinderGeometry(0.095, 0.095, 0.034, 20), 'gold_dark', { parent: g, outline: 0, cast: false });
      }
    } else if (V === 'notes') {
      for (let i = 0; i < N; i++) {
        const g = items(i, [(i % 2 ? 0.3 : -0.3) + (rng() - 0.5) * 0.04, 0.018 + Math.floor(i / 2) * 0.036, (rng() - 0.5) * 0.04]);
        g.rotation.y = (rng() - 0.5) * 0.12;
        ctx.mesh(null, new THREE.BoxGeometry(0.54, 0.034, 0.25), 'note', { parent: g, outline: 0.007, cast: false });
        ctx.mesh(null, new THREE.BoxGeometry(0.4, 0.036, 0.1), 'note_dark', { parent: g, outline: 0, cast: false });
        ctx.mesh(null, new THREE.BoxGeometry(0.07, 0.038, 0.256), 'band', { parent: g, outline: 0, cast: false });
      }
    } else if (V === 'bars') {
      const rows = [4, 3, 2, 1];
      let i = 0;
      rows.forEach((n, r) => {
        for (let j = 0; j < n; j++) {
          const g = items(i++, [(j - (n - 1) / 2) * 0.38, 0.05 + r * 0.105, 0]);
          const geo = new THREE.CylinderGeometry(0.12, 0.15, 0.1, 4); geo.rotateY(Math.PI / 4); geo.scale(1.55, 1, 0.85);
          ctx.mesh(null, geo, 'gold', { parent: g, outline: 0.008, cast: false });
          ctx.mesh(null, new THREE.BoxGeometry(0.2, 0.004, 0.07), 'gold_dark', { parent: g, pos: [0, 0.051, 0], outline: 0, cast: false });
        }
      });
    } else {
      const bag = ctx.group('bag');
      const raw = [[0, 0], [0.30, 0], [0.38, 0.05], [0.43, 0.2], [0.41, 0.4], [0.32, 0.56], [0.17, 0.64], [0.10, 0.68], [0.11, 0.73], [0.19, 0.82], [0.23, 0.9]];
      const prof = smoothProfile(raw, 50); prof.push([0.0, 0.86]);
      ctx.mesh('sack', lathe(prof, 36), 'bag', { parent: bag, outline: 0.016 });
      ctx.mesh(null, new THREE.TorusGeometry(0.115, 0.03, 8, 24), 'tie', { parent: bag, pos: [0, 0.68, 0], rot: [Math.PI / 2, 0, 0], outline: 0.008 });
      ctx.mesh(null, new THREE.CircleGeometry(0.15, 28), 'gold', { parent: bag, pos: [0, 0.3, 0.436], outline: 0, cast: false });
      ctx.mesh(null, new THREE.CircleGeometry(0.1, 24), 'gold_dark', { parent: bag, pos: [0, 0.3, 0.44], outline: 0, cast: false });
    }
    ctx.anchor('top', [0, V === 'bag' ? 0.9 : 0.55, 0]);
    ctx.anchor('front', [0, 0.2, 0.5]);
    ctx.anchor('base', [0, 0, 0]);
  },

  pose(prop, s) {
    const V = prop.variant, N = MAX[V];
    if (V === 'bag') {
      const k = clamp(s.shown / MAX.bag), g = prop.parts.bag;
      g.scale.set(lerp(0.8, 1, k), lerp(0.55, 1, k), lerp(0.8, 1, k));
      return;
    }
    for (let i = 0; i < N; i++) {
      const g = prop.parts[`item_${i}`], k = clamp(s.shown - i), b = g.userData.base;
      g.visible = k > 0.001;
      g.scale.setScalar(Math.max(0.001, ease.outBack(k)));
      g.position.set(b[0], b[1] + (1 - k) * 0.5, b[2]);
    }
  },
});
