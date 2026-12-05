// FOLDER: tabbed file folder / dossier that opens, flips, and holds a document sheet.
import * as THREE from 'three';
import { defineProp } from '../../core/prop.js';
import { ease, DEG, lerp } from '../../core/util.js';

export default defineProp({
  id: 'folder',
  name: 'Folder',
  category: 'office',
  tags: ['folder', 'file', 'document', 'office', 'brain', 'dossier', 'record', 'paper'],
  description: 'Tabbed manila or coloured file folder that opens to reveal an inner paper sheet.',
  defaultVariant: 'manila',
  colorSlots: { cover: '#e6c67c', tab: '#d4b060', paper: '#faf6eb', label: '#2b2d42' },
  params: {
    width: { type: 'number', default: 0.42, min: 0.2, max: 0.9, desc: 'metres left to right' },
    depth: { type: 'number', default: 0.54, min: 0.25, max: 1.1, desc: 'metres front to back' },
    thickness: { type: 'number', default: 0.065, min: 0.03, max: 0.16, desc: 'spine thickness in metres' },
    open: { type: 'number', default: 0, min: 0, max: 1, desc: 'start partly open (0..1)' },
  },
  variants: {
    manila: { description: 'Classic golden-manila office file folder.', params: { width: 0.42, depth: 0.54, thickness: 0.065 } },
    kitchen: { description: 'Mint-green labelled folder.', params: { width: 0.42, depth: 0.54, thickness: 0.065 }, colors: { cover: '#72b896', tab: '#5aa07e', label: '#1d1b2e' } },
    living: { description: 'Sky-blue labelled folder.', params: { width: 0.42, depth: 0.54, thickness: 0.065 }, colors: { cover: '#69a2d9', tab: '#5289bf', label: '#1d1b2e' } },
    urgent: { description: 'Crimson top-secret dossier.', params: { width: 0.44, depth: 0.56, thickness: 0.07 }, colors: { cover: '#c94c4c', tab: '#a83636', label: '#f6ecd2' } },
  },
  demo: [
    { verb: 'pop_in', at: 0, dur: 0.4 },
    { verb: 'open', at: 0.8, dur: 0.5 },
    { verb: 'close', at: 2.0, dur: 0.4 },
  ],
  demoTimes: [0.5, 1.4, 2.5],

  verbs: {
    open: { desc: 'Open the top cover of the folder.', dur: 0.5, params: { angle: { default: 130, desc: 'degrees' } }, apply: (s, p, a) => { s.angle = lerp(s.angle, a.angle * DEG, ease.outBack(p)); } },
    close: { desc: 'Close the folder.', dur: 0.4, params: {}, apply: (s, p) => { s.angle *= 1 - ease.inOut(p); } },
  },
  initState: (prop) => ({ angle: prop.params.open * 130 * DEG }),

  build(ctx) {
    const { width: W, depth: D, thickness: T } = ctx.params;
    const covT = 0.012;

    // bottom cover + side tab
    ctx.mesh('backCover', new THREE.BoxGeometry(W, covT, D), 'cover', { pos: [0, covT / 2, 0], outline: 0.008 });
    ctx.mesh(null, new THREE.BoxGeometry(0.06, covT, D * 0.34), 'tab', { pos: [W / 2 + 0.025, covT / 2, -D * 0.22], outline: 0.006 });

    // inner paper sheet
    ctx.mesh('paper', new THREE.BoxGeometry(W * 0.88, T * 0.45, D * 0.9), 'paper', { pos: [0, covT + T * 0.22, 0], outline: 0.005 });

    // top cover pivoted along left spine (-W/2)
    const hinge = ctx.group('topHinge', { pos: [-W / 2, covT + T * 0.48, 0] });
    ctx.mesh('frontCover', new THREE.BoxGeometry(W, covT, D), 'cover', { parent: hinge, pos: [W / 2, covT / 2, 0], outline: 0.008 });
    // label strip on front cover
    ctx.mesh(null, new THREE.BoxGeometry(W * 0.58, 0.004, D * 0.16), 'label', { parent: hinge, pos: [W / 2, covT + 0.003, -D * 0.15], outline: 0, cast: false });

    ctx.anchor('top', [0, covT * 2 + T, 0]);
    ctx.anchor('front', [0, covT, D / 2 + 0.08]);
  },

  pose(prop, s) {
    prop.parts.topHinge.rotation.z = s.angle;
  },
});
