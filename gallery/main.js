// Gallery: every prop x variant as a live card. One WebGL canvas, scissor-rendered into each card's view.
import * as THREE from 'three';
import { list, getDef, create } from '../src/index.js';
import { COMMON_VERBS } from '../src/core/verbs.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); Object.assign(e, props); kids.forEach((k) => e.append(k)); return e; };
const BG = new THREE.Color('#efe7f7');

const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), alpha: true, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
const resize = () => renderer.setSize(innerWidth, innerHeight, false);
addEventListener('resize', resize); resize();

// ---- review marks (kept in localStorage when available) ----
let marks = {};
try { marks = JSON.parse(localStorage.getItem('toonprops-review') || '{}'); } catch { /* file:// without storage */ }
const saveMarks = () => { try { localStorage.setItem('toonprops-review', JSON.stringify(marks)); } catch { /* ignore */ } updateStat(); };

const cells = [];
let paused = false, gt = 0, lastNow = 0;

function makeScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff6e8', '#9a8fc4', 1.5));
  const key = new THREE.DirectionalLight('#ffe9c8', 2.4); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#b9c4ff', 0.8); rim.position.set(-4, 2, -3); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshBasicMaterial({ color: '#ddd2ee' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.002; scene.add(ground);
  return scene;
}

function hex(c) { return `#${c.getHexString()}`; }
function randomColors(colors) {
  const out = {};
  const base = Math.random();
  Object.keys(colors).forEach((k, i) => {
    const c = new THREE.Color().setHSL((base + i * 0.13 + Math.random() * 0.08) % 1, 0.45 + Math.random() * 0.3, 0.45 + Math.random() * 0.2);
    out[k] = hex(c);
  });
  return out;
}

function makeCard(id, def, vid, v) {
  const colors = { ...def.colorSlots, ...(v.colors || {}) };
  const card = el('div', { className: 'card' });
  card.dataset.search = `${id} ${vid} ${(def.tags || []).join(' ')} ${v.description}`.toLowerCase();
  const view = el('div', { className: 'view' });
  const cell = { id, def, vid, card, view, colors: { ...colors }, prop: null, mode: 'demo', t0: 0, az: 0.5, el: 0.42, zoom: 1, key: `${id}/${vid}` };
  const info = el('span', { className: 'info' });
  cell.info = info;

  const verbRow = el('div', { className: 'row' });
  const own = Object.keys(def.verbs || {});
  own.forEach((name) => verbRow.append(el('button', { textContent: name, title: def.verbs[name].desc, onclick: () => fire(cell, name) })));
  const sel = el('select', { title: 'common verbs (every prop has them)' }, el('option', { value: '', textContent: '+ common…' }));
  Object.keys(COMMON_VERBS).forEach((n) => sel.append(el('option', { value: n, textContent: n })));
  sel.onchange = () => { if (sel.value) fire(cell, sel.value); sel.value = ''; };
  verbRow.append(sel, el('button', { textContent: '▶ demo', onclick: () => { cell.mode = 'demo'; cell.t0 = gt; if (cell.prop) { cell.prop.clear(); queueDemo(cell); } } }), el('button', { textContent: 'reset', onclick: () => reset(cell) }));

  const swRow = el('div', { className: 'row' });
  const sw = el('div', { className: 'sw' });
  cell.inputs = {};
  Object.entries(colors).forEach(([slot, c]) => {
    const inp = el('input', { type: 'color', value: c, title: slot });
    inp.oninput = () => { cell.colors[slot] = inp.value; if (cell.prop) cell.prop.setColors({ [slot]: inp.value }); };
    cell.inputs[slot] = inp; sw.append(inp);
  });
  swRow.append(sw, el('button', { textContent: 'recolor', onclick: () => recolor(cell) }), el('button', { textContent: 'default colors', onclick: () => recolor(cell, colors) }));

  const rev = el('div', { className: 'row rev' });
  const yes = el('button', { className: 'yes', textContent: '✓ looks right' }), no = el('button', { className: 'no', textContent: '✗ wrong' });
  const note = el('input', { type: 'text', placeholder: 'what is wrong?' });
  const apply = () => {
    const m = marks[cell.key] || {};
    yes.classList.toggle('sel', m.ok === true); no.classList.toggle('sel', m.ok === false);
    card.classList.toggle('ok', m.ok === true); card.classList.toggle('bad', m.ok === false);
    note.value = m.note || '';
  };
  yes.onclick = () => { marks[cell.key] = { ok: marks[cell.key]?.ok === true ? null : true, note: '' }; saveMarks(); apply(); };
  no.onclick = () => { marks[cell.key] = { ok: marks[cell.key]?.ok === false ? null : false, note: marks[cell.key]?.note || '' }; saveMarks(); apply(); if (marks[cell.key].ok === false) note.focus(); };
  note.oninput = () => { marks[cell.key] = { ok: false, note: note.value }; saveMarks(); };
  rev.append(yes, no, note);
  apply();

  card.append(el('div', { className: 'head' }, el('b', { textContent: vid }), el('small', { textContent: v.description })), view, verbRow, swRow, el('div', { className: 'row' }, info), rev);

  // orbit by dragging
  let drag = null;
  view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY }; view.setPointerCapture(e.pointerId); });
  view.addEventListener('pointermove', (e) => { if (!drag) return; cell.az -= (e.clientX - drag.x) * 0.01; cell.el = Math.max(-0.2, Math.min(1.3, cell.el + (e.clientY - drag.y) * 0.01)); drag = { x: e.clientX, y: e.clientY }; });
  view.addEventListener('pointerup', () => { drag = null; });
  view.addEventListener('dblclick', () => { cell.az = 0.5; cell.el = 0.42; cell.zoom = 1; });
  view.addEventListener('wheel', (e) => { e.preventDefault(); cell.zoom = Math.max(0.4, Math.min(2.5, cell.zoom * (e.deltaY > 0 ? 1.08 : 0.93))); }, { passive: false });
  cells.push(cell);
  return card;
}

function queueDemo(cell) {
  for (const c of cell.def.demo || []) { const { verb, ...rest } = c; try { cell.prop.queue(verb, rest); } catch { /* verb not on this variant */ } }
  cell.period = (cell.def.demo || []).reduce((m, c) => Math.max(m, c.at + (c.dur ?? cell.prop.verbs[c.verb]?.dur ?? 0.5)), 0) + 1.4;
}
function ensure(cell) {
  if (cell.prop) return;
  cell.prop = create(cell.id, { variant: cell.vid, colors: diff(cell) });
  cell.scene = makeScene(); cell.scene.add(cell.prop.group);
  cell.cam = new THREE.PerspectiveCamera(30, 1, 0.05, 200);
  const b = cell.prop.restBounds(), size = b.getSize(new THREE.Vector3());
  cell.center = b.getCenter(new THREE.Vector3()); cell.radius = size.length() / 2;
  cell.info.textContent = `${size.x.toFixed(2)} × ${size.y.toFixed(2)} × ${size.z.toFixed(2)} m  ·  verbs: ${Object.keys(cell.prop.verbs).length}  ·  anchors: ${Object.keys(cell.prop.anchors).join(', ')}`;
  queueDemo(cell); cell.t0 = gt;
}
function diff(cell) { const base = { ...cell.def.colorSlots, ...(cell.def.variants[cell.vid].colors || {}) }; const o = {}; for (const k in cell.colors) if (cell.colors[k].toLowerCase() !== base[k].toLowerCase()) o[k] = cell.colors[k]; return o; }
function fire(cell, verb) {
  ensure(cell);
  if (cell.mode !== 'manual') { cell.mode = 'manual'; cell.prop.clear(); cell.t0 = gt; }
  cell.prop.queue(verb, { at: gt - cell.t0 });
}
function reset(cell) { ensure(cell); cell.mode = 'manual'; cell.prop.clear(); cell.t0 = gt; cell.prop.update(0); }
function recolor(cell, to) {
  const next = to || randomColors(cell.colors);
  cell.colors = { ...next };
  Object.entries(next).forEach(([k, v]) => { cell.inputs[k].value = v; });
  if (cell.prop) cell.prop.setColors(next);
}

// ---- build the page ----
const root = $('#root'), nav = $('#nav');
for (const id of list()) {
  const def = getDef(id);
  const sec = el('section', { className: 'prop', id: `p-${id}` });
  sec.dataset.prop = id;
  sec.append(el('h2', { textContent: `${def.name}  ·  ${Object.keys(def.variants).length} variants` }), el('p', { className: 'desc', textContent: def.description }), el('div', { className: 'tags', textContent: def.tags.join(' · ') }));
  const grid = el('div', { className: 'grid' });
  for (const [vid, v] of Object.entries(def.variants)) grid.append(makeCard(id, def, vid, v));
  sec.append(grid); root.append(sec);
  nav.append(el('a', { href: `#p-${id}`, textContent: id }));
}
function updateStat() {
  const total = cells.length, vals = Object.values(marks);
  $('#stat').textContent = `${total} variants · ${vals.filter((m) => m.ok === true).length} ✓ · ${vals.filter((m) => m.ok === false).length} ✗`;
}
updateStat();

$('#q').addEventListener('input', (e) => {
  const q = e.target.value.trim().toLowerCase();
  document.querySelectorAll('.card').forEach((c) => { c.style.display = !q || c.dataset.search.includes(q) ? '' : 'none'; });
  document.querySelectorAll('section.prop').forEach((s) => { s.style.display = [...s.querySelectorAll('.card')].some((c) => c.style.display !== 'none') ? '' : 'none'; });
});
$('#pause').onclick = (e) => { paused = !paused; e.target.classList.toggle('on', paused); e.target.textContent = paused ? 'resume' : 'pause'; };
$('#rand').onclick = () => cells.forEach((c) => recolor(c));
$('#resetall').onclick = () => cells.forEach((c) => { recolor(c, { ...c.def.colorSlots, ...(c.def.variants[c.vid].colors || {}) }); c.mode = 'demo'; c.t0 = gt; if (c.prop) { c.prop.clear(); queueDemo(c); } c.az = 0.5; c.el = 0.42; c.zoom = 1; });
$('#copy').onclick = () => {
  const lines = [];
  for (const c of cells) { const m = marks[c.key]; if (m && m.ok === false) lines.push(`✗ ${c.key}${m.note ? ' - ' + m.note : ''}`); }
  const okc = cells.filter((c) => marks[c.key]?.ok === true).map((c) => c.key);
  const text = (lines.length ? `NEEDS FIXING (${lines.length}):\n${lines.join('\n')}\n\n` : 'Nothing marked wrong.\n\n') + `APPROVED (${okc.length}): ${okc.join(', ') || '-'}\n`;
  $('#out').value = text; $('#dlg').showModal();
  try { navigator.clipboard.writeText(text).catch(() => {}); } catch { /* manual copy from the box */ }
};
$('#close').onclick = () => $('#dlg').close();

// ---- render loop ----
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, (now - lastNow) / 1000 || 0); lastNow = now;
  if (!paused) gt += dt;
  renderer.setScissorTest(false); renderer.setClearColor(0x000000, 0); renderer.clear();
  renderer.setScissorTest(true);
  const H = innerHeight, W = innerWidth;
  for (const c of cells) {
    const r = c.view.getBoundingClientRect();
    if (r.width === 0 || r.bottom < -40 || r.top > H + 40 || r.right < 0 || r.left > W) continue;
    ensure(c);
    const t = c.mode === 'demo' ? (gt - c.t0) % c.period : gt - c.t0;
    c.prop.update(t);
    const x = r.left, y = H - r.bottom;
    renderer.setViewport(x, y, r.width, r.height); renderer.setScissor(x, y, r.width, r.height);
    renderer.setClearColor(BG, 1); renderer.clear();
    const cam = c.cam; cam.aspect = r.width / r.height; cam.updateProjectionMatrix();
    const d = (c.radius / Math.sin((cam.fov * Math.PI) / 360)) * 1.08 * c.zoom;
    cam.position.set(c.center.x + Math.sin(c.az) * Math.cos(c.el) * d, c.center.y + Math.sin(c.el) * d, c.center.z + Math.cos(c.az) * Math.cos(c.el) * d);
    cam.lookAt(c.center);
    renderer.render(c.scene, cam);
  }
}
requestAnimationFrame(frame);
window.__galleryReady = true;
