// Preview harness. Modes (query string):
//   ?mode=film&prop=vessel   one row per variant, one column per demo time (used for screenshots)
//   ?mode=view&prop=vessel   interactive: orbit, pick variant, scrub time, fire verbs
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { list, getDef, create } from '../src/index.js';

const q = new URLSearchParams(location.search);
const mode = q.get('mode') || 'view';
const propId = q.get('prop') || list()[0];

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setClearColor('#efe7f7');
renderer.shadowMap.enabled = false;
document.body.appendChild(renderer.domElement);

function makeScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff6e8', '#9a8fc4', 1.5));
  const key = new THREE.DirectionalLight('#ffe9c8', 2.4); key.position.set(3, 5, 4); scene.add(key);
  const rim = new THREE.DirectionalLight('#b9c4ff', 0.8); rim.position.set(-4, 2, -3); scene.add(rim);
  const ground = new THREE.Mesh(new THREE.CircleGeometry(6, 48), new THREE.MeshBasicMaterial({ color: '#ddd2ee' }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.002; scene.add(ground);
  return scene;
}
function frameCamera(cam, bounds, aspect, az = 0.5, el = 0.42) {
  const c = bounds.getCenter(new THREE.Vector3()), r = bounds.getSize(new THREE.Vector3()).length() / 2;
  cam.aspect = aspect; cam.fov = 30;
  const d = (r / Math.sin((cam.fov * Math.PI) / 360)) * 1.08;
  cam.position.set(c.x + Math.sin(az) * Math.cos(el) * d, c.y + Math.sin(el) * d, c.z + Math.cos(az) * Math.cos(el) * d);
  cam.lookAt(c); cam.updateProjectionMatrix();
}
function label(text, x, y) {
  const d = document.createElement('div'); d.className = 'lab'; d.textContent = text; d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d);
}
function queueDemo(prop) {
  for (const c of getDef(prop.id).demo || []) { const { verb, ...rest } = c; try { prop.queue(verb, rest); } catch (e) { /* verb absent on this variant */ } }
}

if (mode === 'film') {
  const def = getDef(propId), times = def.demoTimes || [0.5, 1.5, 2.5, 3.5];
  const variants = Object.keys(def.variants), W = Number(q.get('cw') || 340), H = Number(q.get('ch') || 300);
  const cols = times.length + 1;
  renderer.setSize(W * cols, H * variants.length);
  renderer.setScissorTest(true);
  variants.forEach((v, row) => {
    const prop = create(propId, { variant: v });
    const rest = prop.restBounds();
    queueDemo(prop);
    const scene = makeScene(); scene.add(prop.group);
    const cam = new THREE.PerspectiveCamera();
    frameCamera(cam, rest, W / H);
    const ts = [null, ...times];
    ts.forEach((t, col) => {
      if (t === null) { prop.clear(); prop.update(0); } else { if (!prop.clips.length) queueDemo(prop); prop.update(t); }
      const x = col * W, y = (variants.length - 1 - row) * H;
      renderer.setViewport(x, y, W, H); renderer.setScissor(x, y, W, H);
      renderer.clear(); renderer.render(scene, cam);
      label(t === null ? `${v} (rest)` : `${v} t=${t}s`, x + 6, row * H + 6);
      if (t === null) { queueDemo(prop); }
    });
  });
  window.__ready = true;
} else {
  const ui = document.getElementById('ui'); ui.hidden = false;
  renderer.setSize(innerWidth, innerHeight);
  const scene = makeScene(), cam = new THREE.PerspectiveCamera();
  const controls = new OrbitControls(cam, renderer.domElement);
  let prop = null, t = 0, playing = false;
  const selProp = Object.assign(document.createElement('select'), { innerHTML: list().map((p) => `<option ${p === propId ? 'selected' : ''}>${p}</option>`).join('') });
  const selVar = document.createElement('select'), slider = Object.assign(document.createElement('input'), { type: 'range', min: 0, max: 6, step: 0.01, value: 0 });
  const play = Object.assign(document.createElement('button'), { textContent: 'play demo' });
  const verbs = document.createElement('span');
  ui.append(selProp, selVar, play, slider, verbs);
  function load(variant) {
    if (prop) { scene.remove(prop.group); prop.dispose(); }
    const def = getDef(selProp.value);
    if (!variant) { selVar.innerHTML = Object.keys(def.variants).map((v) => `<option>${v}</option>`).join(''); variant = selVar.value; }
    prop = create(selProp.value, { variant }); scene.add(prop.group);
    frameCamera(cam, prop.restBounds(), innerWidth / innerHeight); controls.target.copy(prop.restBounds().getCenter(new THREE.Vector3())); controls.update();
    verbs.innerHTML = '';
    for (const v of Object.keys(prop.verbs)) { const b = Object.assign(document.createElement('button'), { textContent: v }); b.onclick = () => { prop.queue(v, { at: t }); playing = true; }; verbs.append(b); }
    prop.clear(); t = 0;
  }
  selProp.onchange = () => load(); selVar.onchange = () => load(selVar.value);
  play.onclick = () => { prop.clear(); queueDemo(prop); t = 0; playing = true; };
  slider.oninput = () => { t = Number(slider.value); playing = false; };
  load(q.get('variant'));
  let last = performance.now();
  renderer.setAnimationLoop((now) => {
    if (playing) { t += (now - last) / 1000; slider.value = Math.min(6, t); }
    last = now; prop.update(t); controls.update(); renderer.render(scene, cam);
  });
}
