// DOOR: a doorway with a hinged leaf (or two). Five variants; optional wall slab around it.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { openingPoints, extrudePoints } from '../../core/geometry.js';
import { ease, DEG, lerp } from '../../core/util.js';

const FRAME = 0.12, FRAME_D = 0.26, LEAF_D = 0.07, WALL_D = 0.2;

export default defineProp({
  id: 'door',
  name: 'Door',
  category: 'architecture',
  tags: ['door', 'entrance', 'gate', 'prison', 'cell', 'shop', 'house', 'knock', 'slam'],
  description: 'A door in its frame: wood, double doors, arched, iron-bar cell door and glass shop door. Opens, closes, knocks and slams. Optional wall slab so it can stand alone.',
  defaultVariant: 'wood',
  colorSlots: { door: '#9a6a3f', frame: '#5a3d28', trim: '#6e4a2e', metal: '#d9b04a', glass: '#bfe6f5', wall: '#e9d3ad', dark: '#1d1b2e' },
  params: {
    width: { type: 'number', default: 1.0, min: 0.6, max: 3, desc: 'opening width in metres' },
    height: { type: 'number', default: 2.1, min: 1.2, max: 4, desc: 'opening height in metres' },
    ajar: { type: 'number', default: 0, min: 0, max: 1, desc: 'start partly open, 0 = closed, 1 = fully open' },
    wall: { type: 'boolean', default: false, desc: 'add a wall slab around the doorway' },
    wallWidth: { type: 'number', default: 3.4, min: 1.5, max: 12, desc: 'wall slab width in metres' },
  },
  variants: {
    wood: { description: 'Plain wooden door with two panels and a brass knob.', params: { width: 1.0, height: 2.1 } },
    double: { description: 'Wide double doors with gold trim.', params: { width: 1.8, height: 2.3, wallWidth: 4 }, colors: { door: '#a8443a', frame: '#4a2f2a', trim: '#f0c98a' } },
    arched: { description: 'Arched plank door with iron straps and a ring handle, in a stone frame.', params: { width: 1.2, height: 2.5 }, colors: { door: '#4f79a8', frame: '#e8d8b8', trim: '#2f3b52', metal: '#4a4e5c', wall: '#c9b99a' } },
    cell: { description: 'Iron-bar cell door with a lock box, in a stone frame.', params: { width: 1.1, height: 2.2 }, colors: { door: '#6d7384', frame: '#8c8478', trim: '#565b6b', metal: '#4a4e5c', wall: '#a39b8e' } },
    glass: { description: 'Glass shop door with a push bar and kick plate.', params: { width: 1.3, height: 2.2 }, colors: { door: '#3d4a63', frame: '#2f3a52', trim: '#59678a', metal: '#c0c6d4', wall: '#e8c9a0' } },
  },
  coverage: [{ wall: true }], // extra param sets tools/validate.mjs builds so every colour slot is exercised
  demo: [
    { verb: 'knock', at: 0.2, dur: 0.9 },
    { verb: 'open', at: 1.4, dur: 0.7 },
    { verb: 'slam', at: 2.8, dur: 0.22 },
  ],
  demoTimes: [0.0, 0.5, 2.1, 3.1],

  verbs: {
    open: {
      desc: 'Swing the door open and hold.',
      dur: 0.6, params: { angle: { default: 100, desc: 'degrees' }, dir: { default: 1, desc: '1 = toward the camera, -1 = away' } },
      apply: (s, p, a) => { s.angle = lerp(s.angle, a.dir * a.angle * DEG, ease.inOut(p)); },
    },
    close: { desc: 'Swing the door shut gently.', dur: 0.5, params: {}, apply: (s, p) => { s.angle *= 1 - ease.inOut(p); } },
    slam: {
      desc: 'Shut hard: fast close, then the whole door rattles.',
      dur: 0.22, params: {},
      apply: (s, p, _a, _prop, local) => {
        s.angle *= 1 - ease.in(p);
        if (local > 0.22 && Math.abs(s.angle) < 1e-3) { const t = local - 0.22; s.rig.rz += Math.sin(t * 42) * 0.02 * Math.exp(-t * 9); s.rig.rx += Math.sin(t * 35 + 1) * 0.008 * Math.exp(-t * 9); }
      },
    },
    knock: {
      desc: 'Door flexes with each knock. Returns to rest.',
      dur: 1.0, params: { times: { default: 3, desc: 'integer knocks' } },
      apply: (s, p, a) => { s.knock += Math.abs(Math.sin(p * Math.PI * 2 * Math.round(a.times))) * 0.03 * (1 - p * 0.4); },
    },
  },

  initState: (prop) => ({ angle: prop.params.ajar * 100 * DEG, knock: 0 }),

  build(ctx) {
    const { width: W, height: H, wall, wallWidth } = ctx.params, V = ctx.variant, arched = V === 'arched';
    const slabs = (o) => ({ outline: 0.012, ...o });

    // frame (a U-shaped ring so it never touches the floor line)
    const outer = openingPoints(W, H, arched, FRAME), inner = openingPoints(W, H, arched, 0).reverse();
    ctx.mesh('frame', extrudePoints([...outer, ...inner], FRAME_D), 'frame', { outline: 0.014 });
    if (wall) {
      const HW = H + 0.55;
      const pts = [[-wallWidth / 2, 0], ...openingPoints(W, H, arched, 0), [wallWidth / 2, 0], [wallWidth / 2, HW], [-wallWidth / 2, HW]];
      ctx.mesh('wall', extrudePoints(pts, WALL_D), 'wall', { outline: 0.014 });
    }

    // one leaf, hinge at the pivot origin, extending along +x (sign -1 mirrors it for the right-hand leaf)
    const makeLeaf = (name, lw, sign, px) => {
      const pivot = ctx.group(name, { pos: [px, 0, 0] });
      const X = (x) => sign * x;
      const add = (n, g, slot, x, y, z, o = {}) => ctx.mesh(n, g, slot, slabs({ parent: pivot, pos: [X(x), y, z], ...o }));
      const hh = H - 0.02;
      if (V === 'wood' || V === 'double') {
        add(null, new THREE.BoxGeometry(lw, hh, LEAF_D), 'door', lw / 2, hh / 2 + 0.01, 0);
        for (const z of [LEAF_D / 2 + 0.008, -LEAF_D / 2 - 0.008]) {
          add(null, new THREE.BoxGeometry(lw * 0.68, hh * 0.3, 0.016), 'trim', lw / 2, hh * 0.72, z, { outline: 0.006 });
          add(null, new THREE.BoxGeometry(lw * 0.68, hh * 0.34, 0.016), 'trim', lw / 2, hh * 0.3, z, { outline: 0.006 });
        }
      } else if (V === 'arched') {
        ctx.mesh(null, extrudePoints(openingPoints(lw, H - 0.02, true, 0).map(([x, y]) => [x + lw / 2, y]), LEAF_D), 'door', slabs({ parent: pivot, pos: [0, 0.01, 0] }));
        for (const y of [0.45, 1.25, 2.0]) add(null, new THREE.BoxGeometry(lw * 0.98, 0.1, 0.02), 'trim', lw / 2, y, LEAF_D / 2 + 0.012, { outline: 0.006 });
        ctx.mesh('ring', new THREE.TorusGeometry(0.085, 0.017, 8, 20), 'metal', { parent: pivot, pos: [X(lw - 0.2), 1.1, LEAF_D / 2 + 0.05], outline: 0.007 });
        add(null, new THREE.CylinderGeometry(0.03, 0.03, 0.04, 10), 'metal', lw - 0.2, 1.19, LEAF_D / 2 + 0.03, { rot: [Math.PI / 2, 0, 0], outline: 0.005 });
      } else if (V === 'cell') {
        const bw = 0.07;
        add(null, new THREE.BoxGeometry(lw, bw, LEAF_D), 'trim', lw / 2, bw / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(lw, bw, LEAF_D), 'trim', lw / 2, hh - bw / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(bw, hh, LEAF_D), 'trim', bw / 2, hh / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(bw, hh, LEAF_D), 'trim', lw - bw / 2, hh / 2 + 0.01, 0);
        const n = Math.max(3, Math.floor(lw / 0.14));
        for (let i = 1; i < n; i++) add(null, new THREE.CylinderGeometry(0.017, 0.017, hh - 0.1, 8), 'door', (lw / n) * i, hh / 2 + 0.01, 0, { outline: 0.007 });
        for (const y of [0.55, 1.35]) add(null, new THREE.BoxGeometry(lw, 0.05, 0.03), 'door', lw / 2, y, 0, { outline: 0.007 });
        add('lock', new THREE.BoxGeometry(0.17, 0.22, 0.08), 'metal', lw - 0.17, 1.05, LEAF_D / 2 + 0.04, { outline: 0.008 });
        add(null, new THREE.BoxGeometry(0.03, 0.06, 0.02), 'dark', lw - 0.17, 1.05, LEAF_D / 2 + 0.09, { outline: 0 });
      } else if (V === 'glass') {
        const bw = 0.08;
        add(null, new THREE.BoxGeometry(lw, bw, LEAF_D), 'door', lw / 2, bw / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(lw, bw, LEAF_D), 'door', lw / 2, hh - bw / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(bw, hh, LEAF_D), 'door', bw / 2, hh / 2 + 0.01, 0);
        add(null, new THREE.BoxGeometry(bw, hh, LEAF_D), 'door', lw - bw / 2, hh / 2 + 0.01, 0);
        add('glass', new THREE.BoxGeometry(lw - 2 * bw, hh - 0.5 - bw, 0.012), 'glass', lw / 2, 0.45 + (hh - 0.5 - bw) / 2 + bw * 0.0, 0, { outline: 0, matOpts: { transparent: true, opacity: 0.45 } });
        add(null, new THREE.BoxGeometry(lw - 2 * bw, 0.42, LEAF_D * 0.9), 'trim', lw / 2, 0.01 + bw + 0.2, 0, { outline: 0.008 });
        for (const z of [LEAF_D / 2 + 0.05, -LEAF_D / 2 - 0.05]) {
          add(null, new THREE.CylinderGeometry(0.018, 0.018, 0.5, 10), 'metal', lw - 0.2, 1.05, z, { outline: 0.006 });
          for (const dy of [-0.2, 0.2]) add(null, new THREE.CylinderGeometry(0.012, 0.012, 0.05, 8), 'metal', lw - 0.2, 1.05 + dy, z * 0.7, { rot: [Math.PI / 2, 0, 0], outline: 0 });
        }
      }
      if (V === 'wood' || V === 'double') {
        for (const z of [LEAF_D / 2, -LEAF_D / 2]) {
          const f = Math.sign(z);
          add(null, new THREE.SphereGeometry(0.048, 14, 10), 'metal', lw - 0.12, 1.0, z + f * 0.05, { outline: 0.007 });
          add(null, new THREE.CylinderGeometry(0.014, 0.014, 0.05, 8), 'metal', lw - 0.12, 1.0, z + f * 0.02, { rot: [Math.PI / 2, 0, 0], outline: 0 });
        }
      }
      return pivot;
    };

    if (V === 'double') { makeLeaf('leaf_l', W / 2 - 0.01, 1, -W / 2 + 0.005); makeLeaf('leaf_r', W / 2 - 0.01, -1, W / 2 - 0.005); }
    else makeLeaf('leaf', W - 0.02, 1, -W / 2 + 0.01);

    ctx.anchor('center', [0, H / 2, 0.3]);
    ctx.anchor('floor_front', [0, 0, 0.9]);
    ctx.anchor('floor_back', [0, 0, -0.9]);
    ctx.anchor('handle', [W / 2 - 0.14, 1.0, 0.2]);
  },

  pose(prop, s) {
    const a = s.angle + s.knock * Math.sign(s.angle || 1);
    const P = prop.parts;
    if (P.leaf) P.leaf.rotation.y = -a;
    if (P.leaf_l) { P.leaf_l.rotation.y = -a; P.leaf_r.rotation.y = a; }
  },
});
