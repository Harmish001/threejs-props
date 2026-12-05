// WINDOW: sash, casement, porthole, sliding and shuttered windows. Glass can light up at night or crack.
// Origin = bottom centre of the frame; mount it at sill height yourself.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { extrudeRing, rectPoints, circlePoints } from '../../core/geometry.js';
import { toonMaterial } from '../../core/materials.js';
import { ease, lerp, clamp, DEG } from '../../core/util.js';

const T = 0.07, FD = 0.14;

export default defineProp({
  id: 'window',
  name: 'Window',
  category: 'architecture',
  tags: ['window', 'glass', 'sash', 'porthole', 'shutters', 'night', 'light', 'broken', 'house', 'ship'],
  description: 'Windows that open, light up warm at night and crack: sash (slides up), casement (swings), porthole, sliding and shuttered. Origin is the bottom of the frame; set its height yourself.',
  defaultVariant: 'sash',
  colorSlots: { frame: '#e8e0d0', sash: '#f6f1e6', glass: '#bfe6f5', lit: '#ffd98a', crack: '#2a1d2e', wall: '#e9d3ad', wood: '#8a5a35', slat: '#6e4a2e', metal: '#9aa0b0' },
  poseSlots: ['glass', 'lit'],
  coverage: [{ wall: true }],
  params: {
    width: { type: 'number', default: 1.0, min: 0.4, max: 3, desc: 'opening width in metres (diameter for the porthole)' },
    height: { type: 'number', default: 1.4, min: 0.4, max: 3, desc: 'opening height in metres (ignored by the porthole)' },
    lit: { type: 'number', default: 0, min: 0, max: 1, desc: 'start lit from inside, 0 = daylight, 1 = warm night glow' },
    wall: { type: 'boolean', default: false, desc: 'add a wall slab around the window' },
    wallWidth: { type: 'number', default: 3.0, min: 1.5, max: 10, desc: 'wall slab width in metres' },
  },
  variants: {
    sash: { description: 'Two-pane sash window; the lower sash slides up.', params: { width: 1.0, height: 1.4 } },
    casement: { description: 'Two glass leaves that swing outward.', params: { width: 1.2, height: 1.2 }, colors: { frame: '#6b8fb0', sash: '#8fb0cc' } },
    round: { description: 'Brass porthole with bolts; the glass swings open on a hinge.', params: { width: 0.7 }, colors: { frame: '#8a6a3a', metal: '#c9a45a' } },
    sliding: { description: 'Wide sliding window; the right pane slides over the left.', params: { width: 1.8, height: 1.1 }, colors: { frame: '#3d4a63', sash: '#59678a' } },
    shutters: { description: 'Fixed glass behind two blue wooden shutters that open.', params: { width: 1.0, height: 1.3 }, colors: { wood: '#4f79a8', slat: '#3b5f88' } },
  },
  demo: [
    { verb: 'lights_on', at: 0.2, dur: 0.5 },
    { verb: 'open', at: 1.2, dur: 0.7 },
    { verb: 'close', at: 2.6, dur: 0.4 },
    { verb: 'crack', at: 3.2, dur: 0.6 },
  ],
  demoTimes: [0.1, 0.8, 2.0, 3.9],

  verbs: {
    open: { desc: 'Open the window (slides, swings or opens the shutters, depending on variant).', dur: 0.7, params: { amount: { default: 1, desc: '0..1' } }, apply: (s, p, a) => { s.open = lerp(s.open, clamp(a.amount), ease.inOut(p)); } },
    close: { desc: 'Close it.', dur: 0.5, params: {}, apply: (s, p) => { s.open *= 1 - ease.inOut(p); } },
    crack: { desc: 'A star-shaped crack spreads across the glass and stays.', dur: 0.6, params: {}, apply: (s, p) => { s.crack = Math.max(s.crack, ease.out(p)); } },
    lights_on: { desc: 'Glass glows warm yellow, as if the room behind is lit.', dur: 0.5, params: {}, apply: (s, p) => { s.lit = lerp(s.lit, 1, ease.out(p)); } },
    lights_off: { desc: 'Back to daylight glass.', dur: 0.5, params: {}, apply: (s, p) => { s.lit *= 1 - ease.out(p); } },
  },
  initState: (prop) => ({ open: 0, lit: prop.params.lit, crack: 0 }),

  build(ctx) {
    const { width: W, height: Hh, wall, wallWidth } = ctx.params, V = ctx.variant, round = V === 'round', H = round ? W : Hh;
    const root = ctx.group('root', { pos: [0, T, 0] });
    const glass = toonMaterial(ctx.colors.glass, { transparent: true, opacity: 0.45, depthWrite: false, side: THREE.DoubleSide });
    ctx.own(glass); root.userData.glass = glass;
    const pane = (parent, x, y, w, h, z = 0) => ctx.mesh(null, new THREE.BoxGeometry(w, h, 0.012), null, { parent, pos: [x, y, z], material: glass, outline: 0, cast: false });
    const ring = (parent, name, w, h, t, depth, slot, x, y, z) => ctx.mesh(name, extrudeRing(rectPoints(w, h), rectPoints(w - 2 * t, h - 2 * t), depth), slot, { parent, pos: [x, y, z], outline: 0.01 });
    const cross = (parent, x, y, w, h, z = 0) => {
      ctx.mesh(null, new THREE.BoxGeometry(0.025, h, 0.02), 'sash', { parent, pos: [x, y, z], outline: 0.005, cast: false });
      ctx.mesh(null, new THREE.BoxGeometry(w, 0.025, 0.02), 'sash', { parent, pos: [x, y, z], outline: 0.005, cast: false });
    };
    const sash = (parent, cx, cy, w, h, z) => { ring(parent, null, w, h, 0.045, 0.045, 'sash', cx, cy, z); pane(parent, cx, cy, w - 0.08, h - 0.08, z); cross(parent, cx, cy, w - 0.08, h - 0.08, z); };

    // frame
    if (round) ctx.mesh('frame', extrudeRing(circlePoints(W / 2 + T, 48), circlePoints(W / 2, 48), FD), 'metal', { parent: root, pos: [0, H / 2, 0], outline: 0.012 });
    else ctx.mesh('frame', extrudeRing(rectPoints(W + 2 * T, H + 2 * T), rectPoints(W, H), FD), 'frame', { parent: root, pos: [0, H / 2, 0], outline: 0.012 });

    if (V === 'sash') {
      sash(root, 0, H * 0.75, W - 0.01, H / 2 + 0.01, -0.03);
      const low = ctx.group('sash_low', { parent: root, pos: [0, 0, 0.03] });
      sash(low, 0, H * 0.25 + 0.005, W - 0.01, H / 2 + 0.01, 0);
      ctx.mesh(null, new THREE.BoxGeometry(0.2, 0.03, 0.04), 'metal', { parent: low, pos: [0, H * 0.5 - 0.01, 0.03], outline: 0.005, cast: false });
    } else if (V === 'casement') {
      for (const s of [-1, 1]) {
        const leaf = ctx.group(s < 0 ? 'leaf_l' : 'leaf_r', { parent: root, pos: [s * (W / 2 - 0.005), 0, 0.02] });
        sash(leaf, -s * (W / 4 - 0.005), H / 2, W / 2 - 0.01, H - 0.01, 0);
        ctx.mesh(null, new THREE.SphereGeometry(0.025, 8, 6), 'metal', { parent: leaf, pos: [-s * (W / 2 - 0.06), H / 2, 0.04], outline: 0.004, cast: false });
      }
    } else if (V === 'round') {
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, r = W / 2 + T / 2; ctx.mesh(null, new THREE.SphereGeometry(0.02, 8, 6), 'frame', { parent: root, pos: [Math.cos(a) * r, H / 2 + Math.sin(a) * r, FD / 2], outline: 0.004, cast: false }); }
      const sh = ctx.group('sash', { parent: root, pos: [-W / 2, H / 2, 0.02] });
      ctx.mesh(null, new THREE.CylinderGeometry(W / 2 - 0.01, W / 2 - 0.01, 0.014, 40), null, { parent: sh, pos: [W / 2, 0, 0], rot: [Math.PI / 2, 0, 0], material: glass, outline: 0, cast: false });
      ctx.mesh(null, new THREE.TorusGeometry(W / 2 - 0.02, 0.025, 8, 40), 'metal', { parent: sh, pos: [W / 2, 0, 0], outline: 0.008 });
      cross(sh, W / 2, 0, W - 0.06, W - 0.06);
      ctx.mesh(null, new THREE.BoxGeometry(0.06, 0.03, 0.04), 'metal', { parent: sh, pos: [W - 0.04, 0, 0.03], outline: 0.004, cast: false });
    } else if (V === 'sliding') {
      sash(root, -W / 4, H / 2, W / 2 + 0.01, H - 0.01, -0.025);
      const sl = ctx.group('slider', { parent: root, pos: [0, 0, 0.025] });
      sash(sl, W / 4, H / 2, W / 2 + 0.01, H - 0.01, 0);
    } else {
      pane(root, 0, H / 2, W - 0.02, H - 0.02, -0.02); cross(root, 0, H / 2, W - 0.02, H - 0.02, -0.02);
      for (const s of [-1, 1]) {
        const lf = ctx.group(s < 0 ? 'shutter_l' : 'shutter_r', { parent: root, pos: [s * (W / 2 + 0.03), 0, 0.07] });
        ctx.mesh(null, new THREE.BoxGeometry(W / 2 + 0.02, H, 0.04), 'wood', { parent: lf, pos: [-s * (W / 4 + 0.01), H / 2, 0], outline: 0.01 });
        for (let i = 0; i < 7; i++) ctx.mesh(null, new THREE.BoxGeometry(W / 2 - 0.1, 0.05, 0.03), 'slat', { parent: lf, pos: [-s * (W / 4 + 0.01), H * (0.1 + i * 0.13), 0.025], outline: 0.004, cast: false });
        for (const y of [0.2, H - 0.2]) ctx.mesh(null, new THREE.BoxGeometry(0.1, 0.05, 0.05), 'metal', { parent: lf, pos: [-s * 0.04, y, 0.02], outline: 0.004, cast: false });
      }
    }

    // crack: a star of zig-zag rays over the glass, revealed ray-segment by ray-segment
    const crack = ctx.group('crack', { parent: root, pos: [0, 0, 0.11] });
    const cx = 0, cy = H * 0.58, L = Math.min(W, H) * 0.17;
    for (let r = 0; r < 5; r++) {
      let a = (r / 5) * Math.PI * 2 + ctx.rng() * 0.5, x = cx, y = cy;
      for (let j = 0; j < 3; j++) {
        a += (ctx.rng() - 0.5) * 0.9;
        const len = L * (0.8 + ctx.rng() * 0.5), nx = x + Math.cos(a) * len, ny = y + Math.sin(a) * len;
        const m = ctx.mesh(null, new THREE.BoxGeometry(len, 0.012, 0.006), 'crack', { parent: crack, pos: [(x + nx) / 2, (y + ny) / 2, 0], rot: [0, 0, Math.atan2(ny - y, nx - x)], outline: 0, cast: false });
        m.userData.j = j; x = nx; y = ny;
      }
    }

    if (wall) {
      const hole = round ? circlePoints(W / 2, 48, 0, H / 2) : rectPoints(W, H, 0, H / 2);
      ctx.mesh('wall', extrudeRing(rectPoints(wallWidth, H + 1.4, 0, H / 2), hole, 0.2), 'wall', { parent: root, outline: 0.012 });
    }
    ctx.anchor('center', [0, T + H / 2, 0.3]);
    ctx.anchor('sill', [0, T, 0.15]);
    ctx.anchor('front', [0, T + H / 2, 1.0]);
    root.userData.W = W; root.userData.H = H; root.userData.glass = glass;
  },

  pose(prop, s) {
    const P = prop.parts, u = P.root.userData, W = u.W, o = s.open, c = prop.colors;
    u.glass.color.set(c.glass).lerp(new THREE.Color(c.lit), clamp(s.lit)); u.glass.opacity = 0.45 + 0.4 * clamp(s.lit);
    if (P.sash_low) P.sash_low.position.y = o * u.H * 0.42;
    if (P.leaf_l) { P.leaf_l.rotation.y = -o * 100 * DEG; P.leaf_r.rotation.y = o * 100 * DEG; }
    if (P.sash) P.sash.rotation.y = -o * 95 * DEG;
    if (P.slider) P.slider.position.x = -o * W * 0.46;
    if (P.shutter_l) { P.shutter_l.rotation.y = -o * 110 * DEG; P.shutter_r.rotation.y = o * 110 * DEG; }
    P.crack.children.forEach((m) => { const k = clamp(s.crack * 3 - m.userData.j); m.visible = k > 0.02; m.scale.x = Math.max(0.001, k); });
  },
});
