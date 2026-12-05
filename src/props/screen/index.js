// SCREEN: phone, laptop, monitor, TV. Every variant shares one face + a set of built-in pictures.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { roundedBox } from '../../core/geometry.js';
import { ease, DEG, lerp, clamp } from '../../core/util.js';
import { buildContent, CONTENT_IDS } from './content.js';

const LAPTOP_OPEN = 105 * DEG;

export default defineProp({
  id: 'screen',
  name: 'Screen',
  category: 'tech',
  tags: ['phone', 'laptop', 'computer', 'monitor', 'tv', 'television', 'screen', 'message', 'chart', 'notification', 'internet'],
  description: 'Phones, laptops, monitors and TVs whose screens can power on, flicker and switch between built-in pictures (text, chat, charts up/down, alert, check, cross, play, loading).',
  defaultVariant: 'phone',
  colorSlots: { body: '#3a3d5c', trim: '#2a2c44', keys: '#d9deea', screenOn: '#e8f1ff', screenOff: '#16182a', text: '#3a3d5c', ui: '#b8c9e8', good: '#3fbf7f', bad: '#e0564f', warn: '#f2b632', light: '#ffffff' },
  poseSlots: ['screenOn', 'screenOff'], // read by pose() to tint the face, not via a mesh material
  params: {
    width: { type: 'number', default: 0.42, min: 0.15, max: 4, desc: 'overall width in metres (phones are built big so they read on a tall frame)' },
    content: { type: 'enum', default: 'lines', options: CONTENT_IDS, desc: 'picture shown when powered' },
    powered: { type: 'boolean', default: true, desc: 'start switched on' },
    lying: { type: 'boolean', default: false, desc: 'phone only: lie flat on a table, face up' },
    open: { type: 'number', default: 1, min: 0, max: 1, desc: 'laptop only: 0 = closed, 1 = open' },
  },
  variants: {
    phone: { description: 'Smartphone, portrait.', params: { width: 0.42 } },
    laptop: { description: 'Laptop with a keyboard deck; the lid opens and closes.', params: { width: 1.1, content: 'bars_up' }, colors: { body: '#9aa3b8', trim: '#4a5068', screenOff: '#1d2033' } },
    monitor: { description: 'Desktop monitor on a stand, dark-mode colours.', params: { width: 0.95, content: 'chat' }, colors: { body: '#2a2c44', trim: '#3a3d5c', screenOn: '#1b2540', text: '#e8f1ff', ui: '#4a5a8c' } },
    tv: { description: 'Wide TV on two feet.', params: { width: 1.7, content: 'play' }, colors: { body: '#20223a', trim: '#2a2c44', screenOn: '#243a6b', text: '#ffffff', ui: '#4d6fb5' } },
  },
  demo: [
    { verb: 'power_off', at: 0, dur: 0.01 },
    { verb: 'power_on', at: 0.3, dur: 0.4 },
    { verb: 'show', at: 1.2, dur: 0.3, content: 'bars_down' },
    { verb: 'flicker', at: 2.1, dur: 0.6 },
    { verb: 'show', at: 3.0, dur: 0.3, content: 'alert' },
  ],
  demoTimes: [0.15, 1.0, 1.8, 3.6],

  verbs: {
    power_on: { desc: 'Screen lights up.', dur: 0.35, params: {}, apply: (s, p) => { s.power = lerp(s.power, 1, ease.out(p)); } },
    power_off: { desc: 'Screen goes dark.', dur: 0.25, params: {}, apply: (s, p) => { s.power *= 1 - ease.out(p); } },
    show: {
      desc: 'Switch the picture on screen.',
      dur: 0.25, params: { content: { default: 'lines', options: CONTENT_IDS, desc: 'one of ' + CONTENT_IDS.join(', ') } },
      apply: (s, p, a) => { s.content = a.content; s.pop = ease.outBack(p); },
    },
    flicker: { desc: 'Brief glitchy flicker. Returns to rest.', dur: 0.6, params: {}, apply: (s, p) => { s.power *= 1 - 0.85 * Math.abs(Math.sin(p * Math.PI * 7)) * (1 - p); } },
    type: { desc: 'Text rows of the "lines" picture type in one by one. Hidden until it starts.', dur: 1.6, params: {}, before: (s) => { s.typed = 0; }, apply: (s, p) => { s.typed = p; } },
    buzz: {
      desc: 'Vibrate like an incoming call, with a brief screen flash. Returns to rest.',
      dur: 0.8, params: {},
      apply: (s, p, _a, _prop, local) => { const e = 1 - p; s.rig.x += Math.sin(local * 95) * 0.012 * e; s.rig.rz += Math.sin(local * 80 + 1) * 0.02 * e; s.power *= 1 - 0.25 * Math.abs(Math.sin(p * Math.PI * 4)) * e; },
    },
    open: { desc: 'Laptop only: raise the lid.', dur: 0.6, params: { angle: { default: 105, desc: 'degrees' } }, apply: (s, p, a) => { s.lid = lerp(s.lid, a.angle * DEG, ease.inOut(p)); } },
    close: { desc: 'Laptop only: lower the lid.', dur: 0.5, params: {}, apply: (s, p) => { s.lid *= 1 - ease.inOut(p); } },
  },

  initState: (prop) => ({ power: prop.params.powered ? 1 : 0, content: prop.params.content, pop: 1, typed: 1, lid: prop.params.open * LAPTOP_OPEN }),

  build(ctx) {
    const V = ctx.variant, W = ctx.params.width;
    const own = ctx.own;
    const bezelAt = (parent, bw, bh, depth, bezel, radius, pos) => {
      const root = ctx.group('face_root', { parent, pos });
      ctx.mesh('bezel', roundedBox(bw, bh, depth, radius), 'body', { parent: root, outline: 0.014 });
      const fw = bw - 2 * bezel, fh = bh - 2 * bezel;
      const faceMat = own(new THREE.MeshBasicMaterial({ color: ctx.colors.screenOff }));
      ctx.mesh('face', new THREE.PlaneGeometry(fw, fh), null, { parent: root, pos: [0, 0, depth / 2 + 0.0012], material: faceMat, outline: 0, cast: false });
      const content = ctx.group('content', { parent: root, pos: [0, 0, depth / 2 + 0.0016] });
      buildContent(ctx, content, fw, fh);
      ctx.anchor('screen', [0, 0, depth / 2 + 0.01], root);
      return { root, fw, fh };
    };
    let base;
    if (V === 'phone') {
      const bw = W, bh = W * 2.05, depth = W * 0.12, b = W * 0.07;
      const holder = ctx.group('holder', ctx.params.lying ? { rot: [-Math.PI / 2, 0, 0], pos: [0, depth / 2, bh / 2] } : {});
      bezelAt(holder, bw, bh, depth, b, W * 0.13, [0, bh / 2, 0]);
      ctx.mesh('camera', new THREE.CircleGeometry(b * 0.3, 16), 'screenOff', { parent: holder, unlit: true, pos: [0, bh - b * 0.55, depth / 2 + 0.003], outline: 0, cast: false });
      ctx.mesh(null, new THREE.BoxGeometry(0.012, bh * 0.1, depth * 0.5), 'trim', { parent: holder, pos: [bw / 2 + 0.004, bh * 0.66, 0], outline: 0.004, cast: false });
      ctx.anchor('top', [0, bh, 0], holder); ctx.anchor('base', [0, 0, 0]);
    } else if (V === 'laptop') {
      const D = W * 0.68, bh = 0.03, lh = W * 0.66, depth = 0.028;
      ctx.mesh('deck', new THREE.BoxGeometry(W, bh, D), 'body', { pos: [0, bh / 2, 0], outline: 0.014 });
      ctx.mesh(null, new THREE.BoxGeometry(W * 0.88, 0.006, D * 0.5), 'trim', { pos: [0, bh + 0.002, -D * 0.12], outline: 0, cast: false });
      for (let i = 0; i < 5; i++) ctx.mesh(null, new THREE.BoxGeometry(W * 0.82, 0.008, D * 0.065), 'keys', { pos: [0, bh + 0.007, -D * 0.31 + i * D * 0.098], outline: 0, cast: false });
      ctx.mesh(null, new THREE.BoxGeometry(W * 0.3, 0.005, D * 0.16), 'keys', { pos: [0, bh + 0.0035, D * 0.33], outline: 0.004, cast: false });
      const lid = ctx.group('lid', { pos: [0, bh, -D / 2 + 0.012] });
      bezelAt(lid, W, lh, depth, 0.04, 0.03, [0, lh / 2, 0]);
      ctx.anchor('base', [0, 0, 0]); ctx.anchor('top', [0, bh + lh, -D / 2]);
    } else if (V === 'monitor') {
      const H = W * 0.6, neck = H * 0.4;
      ctx.mesh('stand_base', new THREE.CylinderGeometry(W * 0.2, W * 0.23, 0.025, 28), 'trim', { pos: [0, 0.0125, 0.02], outline: 0.012 });
      ctx.mesh('stand_neck', new THREE.BoxGeometry(W * 0.08, neck + 0.1, 0.05), 'trim', { pos: [0, 0.025 + (neck + 0.1) / 2, -0.03], outline: 0.01 });
      bezelAt(ctx.rig, W, H, 0.05, 0.03, 0.02, [0, 0.025 + neck + H / 2 - 0.02, 0.02]);
      ctx.anchor('base', [0, 0, 0]); ctx.anchor('top', [0, 0.025 + neck + H, 0]);
    } else {
      const H = W * 0.57, foot = 0.1;
      for (const sx of [-1, 1]) ctx.mesh(`foot_${sx > 0 ? 'r' : 'l'}`, new THREE.BoxGeometry(W * 0.1, foot, 0.22), 'trim', { pos: [sx * W * 0.36, foot / 2, 0], outline: 0.012 });
      bezelAt(ctx.rig, W, H, 0.06, 0.025, 0.02, [0, foot + H / 2 - 0.02, 0]);
      ctx.anchor('base', [0, 0, 0]); ctx.anchor('top', [0, foot + H, 0]);
    }
  },

  pose(prop, s) {
    const P = prop.parts, c = prop.colors;
    // face colour: off -> on
    P.face.material.color.set(c.screenOff).lerp(new THREE.Color(c.screenOn), clamp(s.power));
    // pictures
    const content = P.content;
    content.visible = s.power > 0.55;
    content.scale.setScalar((0.88 + 0.12 * clamp((s.power - 0.5) * 2)) * (0.9 + 0.1 * clamp(s.pop, 0, 1.2)));
    for (const child of content.children) child.visible = child.name === `content_${s.content}`;
    // typing rows
    const lines = P.content_lines;
    if (lines) {
      const rows = lines.children.filter((m) => m.userData.row !== undefined);
      rows.forEach((m) => { const k = clamp(s.typed * (rows.length + 1.5) - m.userData.row); m.scale.x = Math.max(0.0001, k); m.visible = k > 0.001; });
    }
    // loading spinner
    if (P.content_loading) P.content_loading.rotation.z = -prop._t * 5.2;
    // laptop lid: 0 = closed (flat), 105deg = open
    if (P.lid) P.lid.rotation.x = Math.PI / 2 - s.lid * (Math.PI / 2 / (90 * DEG));
  },
});
