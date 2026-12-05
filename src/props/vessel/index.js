// VESSEL: anything you pour from or keep something in. One lathe-based builder, five variants.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { lathe } from '../../core/geometry.js';
import { ease, DEG, lerp, clamp } from '../../core/util.js';

// Outer profile as [radius, y]; y runs 0..1 (base to lip), radius 0.5 = half of `width`.
const PROFILES = {
  jar:    [[0, 0], [0.28, 0], [0.33, 0.02], [0.42, 0.12], [0.48, 0.30], [0.49, 0.48], [0.44, 0.68], [0.32, 0.84], [0.26, 0.92], [0.26, 1.0]],
  vase:   [[0, 0], [0.22, 0], [0.26, 0.02], [0.34, 0.18], [0.38, 0.34], [0.30, 0.55], [0.18, 0.72], [0.15, 0.82], [0.19, 0.93], [0.30, 1.0]],
  bottle: [[0, 0], [0.40, 0], [0.45, 0.03], [0.47, 0.10], [0.47, 0.50], [0.42, 0.60], [0.22, 0.72], [0.15, 0.78], [0.15, 1.0]],
  mug:    [[0, 0], [0.40, 0], [0.45, 0.03], [0.49, 0.10], [0.50, 0.97], [0.50, 1.0]],
  urn:    [[0, 0], [0.20, 0], [0.26, 0.03], [0.26, 0.10], [0.38, 0.20], [0.48, 0.42], [0.46, 0.60], [0.34, 0.76], [0.24, 0.86], [0.22, 0.92], [0.30, 0.97], [0.30, 1.0]],
};
const WALL = 0.035, FLOOR = 0.07, MAIN_SEGS = 10, BRANCH_SEGS = 4;

function outerCurve(raw) {
  // centripetal Catmull-Rom does not loop or overshoot like the uniform kind; y is then forced to rise monotonically
  const curve = new THREE.CatmullRomCurve3(raw.slice(1).map((p) => new THREE.Vector3(p[0], p[1], 0)), false, 'centripetal');
  const pts = [[0, 0]];
  let top = 0;
  for (const v of curve.getPoints(60)) {
    top = clamp(Math.max(top, v.y), 0, 1);
    pts.push([Math.max(v.x, 0.001), top]);
  }
  pts[pts.length - 1] = [raw[raw.length - 1][0], 1]; // keep the lip exact
  // drop points that did not move up (they would fold the lathe surface)
  return pts.filter((p, i) => i === 0 || i === pts.length - 1 || p[1] > pts[i - 1][1] + 1e-4);
}
function radiusAt(outer, y) {
  y = clamp(y, 0, 1);
  for (let i = 1; i < outer.length; i++) {
    if (y <= outer[i][1] + 1e-9) {
      const [r0, y0] = outer[i - 1], [r1, y1] = outer[i];
      return y1 === y0 ? r1 : lerp(r0, r1, (y - y0) / (y1 - y0));
    }
  }
  return outer[outer.length - 1][0];
}

export default defineProp({
  id: 'vessel',
  name: 'Vessel',
  category: 'containers',
  tags: ['jar', 'vase', 'bottle', 'mug', 'urn', 'pot', 'container', 'liquid', 'ancient', 'kitchen'],
  description: 'Jars, vases, bottles, mugs and urns from one lathe builder. Optional lid or cork, handles, bands, label, liquid level and a crack that can spread.',
  defaultVariant: 'jar',
  colorSlots: { body: '#c8553d', handle: '#c8553d', trim: '#f0c98a', lid: '#8a3b2b', label: '#f3e6c8', liquid: '#5ec2e0', crack: '#2a1d2e' },
  params: {
    height: { type: 'number', default: 1.0, min: 0.2, max: 3, desc: 'shell height in metres (lid not included)' },
    width: { type: 'number', default: 0.9, min: 0.15, max: 2.5, desc: 'widest diameter in metres' },
    bands: { type: 'number', default: 1, min: 0, max: 3, desc: 'decorative rings (integer 0-3)' },
    handles: { type: 'number', default: 0, min: 0, max: 2, desc: 'side handles (integer 0-2)' },
    lid: { type: 'enum', default: 'dome', options: ['dome', 'cork', 'none'], desc: 'what closes the mouth' },
    label: { type: 'boolean', default: false, desc: 'wrap-around label on the front' },
    fill: { type: 'number', default: 0, min: 0, max: 1, desc: 'liquid level, 0 = empty (visible from above when open)' },
    cracked: { type: 'boolean', default: false, desc: 'start with the crack fully shown' },
  },
  variants: {
    jar: { description: 'Round clay jar with a domed lid. The classic hero object.', params: { height: 1.0, width: 0.9, bands: 1, handles: 0, lid: 'dome' } },
    vase: { description: 'Tall flared vase, open mouth.', params: { height: 1.3, width: 0.7, bands: 1, handles: 0, lid: 'none' }, colors: { body: '#3f8fb0', handle: '#3f8fb0', trim: '#f5d58a' } },
    bottle: { description: 'Amber bottle with a cork and a front label.', params: { height: 1.1, width: 0.42, bands: 0, handles: 0, lid: 'cork', label: true }, colors: { body: '#b9692f', handle: '#b9692f', lid: '#d9b27c', liquid: '#e0a23c' } },
    mug: { description: 'Handled mug, filled with something hot.', params: { height: 0.5, width: 0.5, bands: 0, handles: 1, lid: 'none', fill: 0.75 }, colors: { body: '#e56f5e', handle: '#e56f5e', liquid: '#6b3a22' } },
    urn: { description: 'Two-handled ancient urn with two bands.', params: { height: 1.3, width: 0.8, bands: 2, handles: 2, lid: 'none' }, colors: { body: '#c58a4a', handle: '#c58a4a', trim: '#3a2f4f' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'shake', at: 1.2, dur: 0.6 },
    { verb: 'crack', at: 2.0, dur: 0.8 },
    { verb: 'open', at: 3.0, dur: 0.5 },
  ],
  demoTimes: [0.5, 1.4, 2.9, 3.8],

  verbs: {
    open: {
      desc: 'Lift the lid or cork off and slide it to the side (no-op when lid is "none").',
      dur: 0.5, params: { dir: { default: 1, desc: '1 = right, -1 = left' }, dist: { default: 0.9, desc: 'sideways distance as a fraction of width' } },
      apply: (s, p, a) => { s.lid = ease.out(p); s.lidDir = a.dir; s.lidDist = a.dist; },
    },
    close: { desc: 'Put the lid back on.', dur: 0.4, params: {}, apply: (s, p) => { s.lid *= 1 - ease.inOut(p); } },
    crack: {
      desc: 'A crack grows from the lip down the front and stays.',
      dur: 0.8, params: { amount: { default: 1, desc: '0..1 how far it spreads' } },
      apply: (s, p, a) => { s.crack = Math.max(s.crack, a.amount * ease.out(p)); },
    },
    fill: {
      desc: 'Liquid level rises or falls to a level and stays.',
      dur: 1.2, params: { level: { default: 0.8, desc: '0..1' } },
      apply: (s, p, a) => { s.fill = lerp(s.fill, clamp(a.level), ease.inOut(p)); },
    },
    tilt: {
      desc: 'Lean the whole vessel to pour, and stay leaning.',
      dur: 0.6, params: { deg: { default: 55, desc: 'degrees, + leans right' } },
      apply: (s, p, a) => { s.tilt = lerp(s.tilt, a.deg * DEG, ease.inOut(p)); },
    },
  },

  initState: (prop) => ({ lid: 0, lidDir: 1, lidDist: 0.9, fill: prop.params.fill, crack: prop.params.cracked ? 1 : 0, tilt: 0 }),

  build(ctx) {
    const P = ctx.params, V = ctx.variant, H = P.height, W = P.width;
    const root = ctx.group('tilt');
    const outerN = outerCurve(PROFILES[V]);
    const rW = (yN) => radiusAt(outerN, yN) * W; // world radius of the outer wall at normalised height

    // shell: outer wall up, across the rim, inner wall down, floor
    const prof = outerN.map(([r, y]) => [r * W, y * H]);
    const lipN = outerN[outerN.length - 1];
    const inner = outerN.filter(([, y]) => y >= FLOOR).reverse().map(([r, y]) => [Math.max(r - WALL, 0.02) * W, y * H]);
    prof.push(...inner, [0, FLOOR * H]);
    // the outline hull follows the outer wall only (no cavity), so thin walls never spike
    const hull = lathe(outerN.map(([r, y]) => [r * W, y * H]), 40); // open top: the mouth stays see-through
    ctx.mesh('body', lathe(prof, 40), 'body', { parent: root, outline: 0.018, outlineGeometry: hull });

    // bands
    const bandYs = { 1: [0.5], 2: [0.36, 0.64], 3: [0.3, 0.5, 0.7] }[Math.round(P.bands)] || [];
    for (const [i, y] of bandYs.entries()) {
      const tube = Math.max(0.012, 0.02 * Math.min(H, 1.2));
      ctx.mesh(`band_${i}`, new THREE.TorusGeometry(rW(y) + tube * 0.3, tube, 8, 40), 'trim', { parent: root, pos: [0, y * H, 0], rot: [Math.PI / 2, 0, 0], outline: 0.008 });
    }
    // label
    if (P.label) {
      const y0 = 0.16, y1 = 0.46;
      const g = new THREE.CylinderGeometry(rW(y1) + 0.01, rW(y0) + 0.01, (y1 - y0) * H, 28, 1, true, -Math.PI * 0.5, Math.PI);
      ctx.mesh('label', g, 'label', { parent: root, pos: [0, ((y0 + y1) / 2) * H, 0], outline: 0 });
    }
    // handles
    const hN = Math.round(P.handles);
    if (hN > 0) {
      const yN = V === 'mug' ? 0.52 : 0.64;
      const hr = (V === 'mug' ? 0.24 : 0.2) * H, tube = Math.max(0.02, 0.05 * Math.min(H, W * 1.4));
      const R = rW(yN);
      const geo = () => new THREE.TorusGeometry(hr, tube, 10, 22, Math.PI);
      ctx.mesh('handle_r', geo(), 'handle', { parent: root, pos: [R - tube * 0.6, yN * H, 0], rot: [0, 0, -Math.PI / 2], outline: 0.012 });
      if (hN > 1) ctx.mesh('handle_l', geo(), 'handle', { parent: root, pos: [-(R - tube * 0.6), yN * H, 0], rot: [0, 0, Math.PI / 2], outline: 0.012 });
    }
    // lid (pivot sits on the lip so open/close is a simple move)
    const lipR = lipN[0] * W;
    if (P.lid !== 'none') {
      const lid = ctx.group('lid', { parent: root, pos: [0, H, 0] });
      if (P.lid === 'dome') {
        const R = lipR + 0.03 * W, lidH = lipR * 0.9;
        const lp = [[0, 0], [1, 0], [1.05, 0.12], [1, 0.3], [0.75, 0.62], [0.38, 0.9], [0, 1]].map(([r, y]) => [r * R, y * lidH]);
        ctx.mesh('lid_body', lathe(lp, 32), 'lid', { parent: lid, outline: 0.014 });
        const kr = R * 0.26;
        ctx.mesh('lid_knob', new THREE.SphereGeometry(kr, 16, 12), 'trim', { parent: lid, pos: [0, lidH + kr * 0.35, 0], outline: 0.01 });
      } else {
        const ch = lipR * 1.6;
        ctx.mesh('lid_body', new THREE.CylinderGeometry(lipR * 0.92, lipR * 0.7, ch, 20), 'lid', { parent: lid, pos: [0, ch / 2 - ch * 0.35, 0], outline: 0.01 });
      }
    }
    // liquid disc (unit cylinder, scaled to the inner radius in pose())
    ctx.mesh('liquid', new THREE.CylinderGeometry(1, 1, 0.02, 32), 'liquid', { parent: root, outline: 0, cast: false });

    // crack: zig-zag of thin boxes on the front, revealed segment by segment in pose()
    const crack = ctx.group('crack', { parent: root });
    const pts = [];
    for (let i = 0; i <= MAIN_SEGS; i++) {
      const y = H * (0.985 - i * 0.065);
      const x = i === 0 ? 0 : (i % 2 ? 1 : -1) * (0.012 + ctx.rng() * 0.03) * Math.max(0.5, W);
      pts.push([x, y]);
    }
    const addSeg = (a, b) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      const r = rW(my / H), z = Math.sqrt(Math.max(r * r - mx * mx, 0)) + 0.004;
      ctx.mesh(null, new THREE.BoxGeometry(len, 0.012 * Math.max(0.6, H), 0.006), 'crack', { parent: crack, pos: [mx, my, z], rot: [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])], outline: 0, cast: false });
    };
    for (let i = 0; i < MAIN_SEGS; i++) addSeg(pts[i], pts[i + 1]);
    let bp = pts[4];
    for (let i = 0; i < BRANCH_SEGS; i++) { const np = [bp[0] + 0.03 * Math.max(0.6, W) * (1 + ctx.rng() * 0.6), bp[1] - H * 0.035 * (0.6 + ctx.rng() * 0.8)]; addSeg(bp, np); bp = np; }

    ctx.anchor('top', [0, H, 0]);
    ctx.anchor('front', [0, H * 0.5, rW(0.5)]);
    ctx.anchor('base', [0, 0, 0]);
    if (hN > 0) ctx.anchor('handle', [rW(0.55) + 0.2 * H, H * 0.55, 0]);
    root.userData = { rW, H, W, floor: FLOOR * H };
  },

  pose(prop, s) {
    const root = prop.parts.tilt, u = root.userData, H = u.H, W = u.W;
    root.rotation.z = -s.tilt;
    const lid = prop.parts.lid;
    if (lid) {
      const l = s.lid;
      lid.position.set(s.lidDir * s.lidDist * W * l, H + Math.sin(l * Math.PI) * 0.12 * H + l * 0.05 * H, 0);
      lid.rotation.z = -s.lidDir * l * 22 * DEG;
    }
    // crack reveal: main line over the first 75% of progress, branch over the last 50%
    prop.parts.crack.children.forEach((m, i) => {
      const k = i < MAIN_SEGS ? clamp((s.crack / 0.75) * MAIN_SEGS - i) : clamp(((s.crack - 0.5) / 0.5) * BRANCH_SEGS - (i - MAIN_SEGS));
      m.visible = k > 0.02; m.scale.x = Math.max(0.001, k);
    });
    // liquid
    const liq = prop.parts.liquid;
    liq.visible = s.fill > 0.01;
    if (liq.visible) {
      const y = lerp(u.floor + 0.012, H * 0.93, clamp(s.fill));
      const r = Math.max(0.01, (u.rW(y / H) - 0.035 * W) * 0.97);
      liq.position.y = y; liq.scale.set(r, 1, r);
    }
  },
});
