// Build every prop x variant, run every verb at several times, and fail loudly on anything broken.
// Usage: node tools/validate.mjs
import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import * as THREE from 'three';
import { list, getDef, create } from '../src/index.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let failures = 0, checks = 0;
const fail = (m) => { failures++; console.error('FAIL', m); };
const ok = (c, m) => { checks++; if (!c) fail(m); };

// 1. every folder under src/props is registered
const folders = readdirSync(join(root, 'src/props'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
for (const f of folders) ok(list().includes(f), `src/props/${f} is not in src/registry.js`);
for (const id of list()) ok(folders.includes(id), `registry lists "${id}" but src/props/${id}/ does not exist`);

const finite = (prop) => {
  let bad = 0;
  prop.group.updateMatrixWorld(true);
  prop.group.traverse((o) => { for (const v of o.matrixWorld.elements) if (!Number.isFinite(v)) bad++; });
  return bad === 0;
};

for (const id of list()) {
  const def = getDef(id), usedSlots = new Set(def.poseSlots || []);
  ok(def.variants && Object.keys(def.variants).length >= 4, `${id}: should ship at least 4 variants`);
  ok(def.description?.length > 20, `${id}: description too short`);
  ok(Array.isArray(def.tags) && def.tags.length >= 4, `${id}: needs at least 4 tags`);
  for (const [k, v] of Object.entries(def.params)) {
    ok(['number', 'boolean', 'enum'].includes(v.type) && v.desc, `${id}.params.${k}: needs type and desc`);
  }
  for (const vid of Object.keys(def.variants)) {
    const tag = `${id}/${vid}`;
    let prop;
    try { prop = create(id, { variant: vid }); } catch (e) { fail(`${tag}: build threw ${e.message}`); continue; }
    const b = prop.restBounds(), size = b.getSize(new THREE.Vector3());
    ok(size.x > 0.05 && size.y > 0.05 && size.z > 0.02 && size.length() < 12, `${tag}: odd size ${size.toArray().map((x) => x.toFixed(2))}`);
    ok(Math.abs(b.min.y) < 0.06, `${tag}: should rest on y=0, min y=${b.min.y.toFixed(3)}`);
    ok(Object.keys(prop.anchors).length >= 2, `${tag}: needs at least 2 anchors`);
    for (const m of prop._slotMats) usedSlots.add(m.slot);
    for (const extra of def.coverage || []) { const c = create(id, { variant: vid, params: extra }); for (const m of c._slotMats) usedSlots.add(m.slot); ok(c.restBounds().getSize(new THREE.Vector3()).length() < 20, `${tag}: coverage build too big`); c.dispose(); }
    // every verb: runs at several times without NaN, and is a pure function of t
    for (const verb of Object.keys(prop.verbs)) {
      const p = create(id, { variant: vid });
      p.queue(verb, { at: 0.3, dur: 0.8 });
      const snap = (t) => { p.update(t); return JSON.stringify(p.group.children[0].matrixWorld.elements.map((x) => +x.toFixed(5))) + JSON.stringify(p.rig.matrix.elements.map((x) => +x.toFixed(5))); };
      for (const t of [0, 0.2, 0.5, 0.9, 1.3, 2.5]) { try { p.update(t); } catch (e) { fail(`${tag}.${verb}@${t}: ${e.message}`); } ok(finite(p), `${tag}.${verb}@${t}: non-finite transform`); }
      const a = snap(0.7); snap(2.0); const c = snap(0.7);
      ok(a === c, `${tag}.${verb}: update(t) is not deterministic`);
      p.dispose();
    }
    // determinism: same seed, same geometry
    const p2 = create(id, { variant: vid });
    ok(p2.restBounds().equals(b), `${tag}: rebuild differs`);
    p2.dispose();
    // bad input is rejected loudly
    let threw = false; try { create(id, { variant: vid, colors: { nope: '#ffffff' } }); } catch { threw = true; }
    ok(threw, `${tag}: unknown colour slot was accepted`);
    threw = false; try { create(id, { variant: vid, params: { nope: 1 } }); } catch { threw = true; }
    ok(threw, `${tag}: unknown param was accepted`);
    prop.dispose();
  }
  for (const slot of Object.keys(def.colorSlots)) if (!usedSlots.has(slot)) fail(`${id}: colour slot "${slot}" is never used by any variant`);
}
console.log(`${checks} checks, ${failures} failure(s)`);
process.exit(failures ? 1 : 0);
