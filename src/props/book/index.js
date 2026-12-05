// BOOK: lies flat or stands upright; the front cover and half the pages swing open around the spine.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, DEG, lerp, clamp } from '../../core/util.js';

const OPEN_MAX = 170 * DEG;

export default defineProp({
  id: 'book',
  name: 'Book',
  category: 'paper',
  tags: ['book', 'diary', 'notebook', 'ledger', 'journal', 'reading', 'school', 'account', 'secret'],
  description: 'Books that open and flip pages: hardcover, spiral notebook, thick ledger and a diary with a clasp.',
  defaultVariant: 'hardcover',
  colorSlots: { cover: '#3f6fd1', pages: '#f6ecd2', ink: '#8a8399', accent: '#e9c46a', ribbon: '#d94f4f', metal: '#cfd3dc' },
  params: {
    width: { type: 'number', default: 0.7, min: 0.2, max: 2, desc: 'cover width in metres (spine to fore-edge)' },
    length: { type: 'number', default: 1.0, min: 0.25, max: 2.5, desc: 'cover length in metres (top to bottom)' },
    thickness: { type: 'number', default: 0.16, min: 0.04, max: 0.5, desc: 'closed thickness in metres' },
    pose: { type: 'enum', default: 'flat', options: ['flat', 'upright'], desc: 'lying on a table, or standing facing the camera' },
    lines: { type: 'boolean', default: true, desc: 'draw faint text lines on the pages' },
    open: { type: 'number', default: 0, min: 0, max: 1, desc: 'start open, 0 = closed, 1 = fully open' },
  },
  variants: {
    hardcover: { description: 'Blue hardcover with a gold title plate and a red ribbon.', params: { width: 0.7, length: 1.0, thickness: 0.16 } },
    notebook: { description: 'Thin spiral-bound notebook.', params: { width: 0.6, length: 0.85, thickness: 0.08 }, colors: { cover: '#e56f5e', pages: '#fffaf0', ink: '#7aa0d6', metal: '#9aa0b0' } },
    ledger: { description: 'Thick leather ledger with gold corner guards.', params: { width: 0.95, length: 1.2, thickness: 0.3 }, colors: { cover: '#6b3f2a', accent: '#d9b04a', pages: '#efe3c4' } },
    diary: { description: 'Small diary with a metal clasp.', params: { width: 0.5, length: 0.7, thickness: 0.14 }, colors: { cover: '#b04a7c', accent: '#f2d6e6', metal: '#e0b13d' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'open', at: 0.9, dur: 0.8 },
    { verb: 'flip', at: 2.2, dur: 0.9, count: 3 },
  ],
  demoTimes: [0.5, 1.3, 2.0, 3.4],

  verbs: {
    open: { desc: 'Open the cover and hold.', dur: 0.8, params: { angle: { default: 170, desc: 'degrees, 180 = flat' } }, apply: (s, p, a) => { s.open = lerp(s.open, a.angle * DEG, ease.inOut(p)); } },
    close: { desc: 'Close the cover.', dur: 0.6, params: {}, apply: (s, p) => { s.open *= 1 - ease.inOut(p); } },
    flip: {
      desc: 'Flip pages from right to left (the book must be open). Longer dur + bigger count = thumbing through.',
      dur: 0.6, params: { count: { default: 1, desc: 'integer pages' } },
      apply: (s, p, a) => { const n = Math.max(1, Math.round(a.count)); s.flip = p >= 1 ? Math.PI : ((p * n) % 1) * Math.PI; },
    },
  },

  initState: (prop) => ({ open: prop.params.open * OPEN_MAX, flip: 0 }),

  build(ctx) {
    const { width: W, length: L, thickness: T, lines, pose } = ctx.params, V = ctx.variant;
    const cT = V === 'ledger' ? 0.032 : 0.022, spine = 0.035;
    const pt = Math.max(0.02, T - 2 * cT), half = pt / 2;
    const sx = -W / 2, px0 = sx + spine;
    const pageW = W - spine - 0.025, pageL = L - 0.05;
    const holder = ctx.group('holder', pose === 'upright' ? { rot: [Math.PI / 2, 0, 0], pos: [0, L / 2, 0] } : {});
    const add = (n, g, slot, pos, o = {}) => ctx.mesh(n, g, slot, { parent: holder, pos, outline: 0.012, ...o });

    add('cover_back', new THREE.BoxGeometry(W, cT, L), 'cover', [0, cT / 2, 0]);
    add('spine_low', new THREE.BoxGeometry(spine, cT + half, L), 'cover', [sx + spine / 2, (cT + half) / 2, 0]);
    add('pages_bottom', new THREE.BoxGeometry(pageW, half, pageL), 'pages', [px0 + pageW / 2, cT + half / 2, 0], { outline: 0.006 });

    // faint text lines: x0 = left edge of the page in the parent's space, y = the page surface
    const textLines = (parent, y, x0) => {
      if (!lines) return;
      const n = Math.max(5, Math.round(pageL / 0.1)), top = pageL / 2 - 0.09, step = (pageL - 0.18) / (n - 1);
      for (let i = 0; i < n; i++) {
        const w = (pageW - 0.12) * (0.65 + ctx.rng() * 0.35) * (i === n - 1 ? 0.55 : 1);
        ctx.mesh(null, new THREE.BoxGeometry(w, 0.004, 0.012), 'ink', { parent, pos: [x0 + 0.06 + w / 2, y, top - i * step], outline: 0, cast: false });
      }
    };
    textLines(holder, cT + half, px0);

    // hinge group: front cover + upper half of the pages
    const hinge = ctx.group('hinge', { parent: holder, pos: [px0, cT + half, 0] });
    ctx.mesh('pages_top', new THREE.BoxGeometry(pageW, half, pageL), 'pages', { parent: hinge, pos: [pageW / 2, half / 2, 0], outline: 0.006 });
    ctx.mesh('cover_front', new THREE.BoxGeometry(W - spine, cT, L), 'cover', { parent: hinge, pos: [(W - spine) / 2, half + cT / 2, 0], outline: 0.012 });
    textLines(hinge, 0, 0);
    ctx.mesh('spine_up', new THREE.BoxGeometry(spine, half + cT, L), 'cover', { parent: hinge, pos: [-spine / 2, (half + cT) / 2, 0], outline: 0.012 });
    if (V !== 'notebook') {
      ctx.mesh('title', new THREE.BoxGeometry((W - spine) * 0.55, 0.006, L * (V === 'ledger' ? 0.2 : 0.24)), 'accent', { parent: hinge, pos: [(W - spine) / 2 + 0.01, half + cT + 0.003, L * 0.18], outline: 0.004, cast: false });
    }
    if (V === 'ledger') {
      for (const sz of [-1, 1]) {
        ctx.mesh(null, new THREE.BoxGeometry(0.13, cT + 0.012, 0.13), 'accent', { parent: hinge, pos: [W - spine - 0.065, half + cT / 2, sz * (L / 2 - 0.065)], outline: 0.006 });
        ctx.mesh(null, new THREE.BoxGeometry(0.13, cT + 0.012, 0.13), 'accent', { parent: holder, pos: [W / 2 - 0.065, cT / 2, sz * (L / 2 - 0.065)], outline: 0.006 });
      }
    }
    if (V === 'diary') ctx.mesh('clasp', new THREE.BoxGeometry(0.05, 0.014, 0.1), 'metal', { parent: hinge, pos: [W - spine - 0.03, half + cT + 0.007, 0], outline: 0.005, cast: false });
    if (V === 'hardcover') ctx.mesh('ribbon', new THREE.BoxGeometry(0.03, 0.004, 0.2), 'ribbon', { parent: holder, pos: [px0 + pageW * 0.55, cT + half, -L / 2 - 0.08], outline: 0.004, cast: false });
    if (V === 'notebook') {
      const n = Math.floor(L / 0.075);
      for (let i = 0; i < n; i++) ctx.mesh(null, new THREE.TorusGeometry(T / 2 + 0.01, 0.009, 6, 14), 'metal', { parent: holder, pos: [sx + 0.012, T / 2, -L / 2 + 0.04 + (i * (L - 0.08)) / (n - 1)], outline: 0.004, cast: false });
    }

    // the flipping page
    const flip = ctx.group('flip', { parent: holder, pos: [px0, cT + half, 0] });
    const pg = ctx.mesh('flip_page', new THREE.BoxGeometry(pageW * 0.985, 0.004, pageL * 0.97), 'pages', { parent: flip, pos: [pageW / 2, 0.004, 0], outline: 0, cast: false });
    textLines(pg, 0, -pageW * 0.985 / 2);

    ctx.anchor('cover_center', [px0 + (W - spine) / 2, T, 0], holder);
    ctx.anchor('spine', [sx, T / 2, 0], holder);
    ctx.anchor('right_page', [px0 + pageW / 2, cT + half, 0], holder);
    ctx.anchor('left_page', [px0 - pageW / 2, cT + half, 0], holder);
    hinge.userData = { pageW };
  },

  pose(prop, s) {
    const P = prop.parts;
    P.hinge.rotation.z = s.open;
    const fa = s.open > 150 * DEG ? s.flip : 0;
    P.flip.rotation.z = fa;
    P.flip_page.position.y = fa < Math.PI / 2 ? 0.004 : -0.004;
    P.flip_page.visible = s.open > 150 * DEG;
  },
});
