// Prop runtime: resolves variant/params/colors, builds the meshes through a small ctx API,
// and plays queued verbs deterministically (update(t) is a pure function of t).
import * as THREE from 'three';
import { toonMaterial, unlitMaterial, addOutline, DEFAULT_OUTLINE } from './materials.js';
import { COMMON_VERBS } from './verbs.js';
import { mulberry32, clamp } from './util.js';

const HEX = /^#[0-9a-fA-F]{6}$/;

export function defineProp(def) {
  for (const k of ['id', 'name', 'category', 'description', 'colorSlots', 'params', 'variants', 'build', 'pose']) {
    if (!(k in def)) throw new Error(`defineProp: "${def.id ?? '?'}" is missing "${k}"`);
  }
  if (!Object.keys(def.variants).length) throw new Error(`${def.id}: needs at least one variant`);
  return def;
}

function resolveParams(def, variant, given = {}) {
  const out = {};
  for (const [k, spec] of Object.entries(def.params)) out[k] = variant.params?.[k] ?? spec.default;
  for (const [k, v] of Object.entries(given)) {
    const spec = def.params[k];
    if (!spec) throw new Error(`${def.id}: unknown param "${k}". Known: ${Object.keys(def.params).join(', ')}`);
    out[k] = v;
  }
  for (const [k, spec] of Object.entries(def.params)) {
    let v = out[k];
    if (spec.type === 'number') {
      if (typeof v !== 'number' || Number.isNaN(v)) throw new Error(`${def.id}: param "${k}" must be a number`);
      out[k] = clamp(v, spec.min ?? -Infinity, spec.max ?? Infinity);
    } else if (spec.type === 'boolean') {
      if (typeof v !== 'boolean') throw new Error(`${def.id}: param "${k}" must be true or false`);
    } else if (spec.type === 'enum') {
      if (!spec.options.includes(v)) throw new Error(`${def.id}: param "${k}" must be one of ${spec.options.join(', ')}`);
    }
  }
  return out;
}

function resolveColors(def, variant, given = {}) {
  const out = { ...def.colorSlots, ...(variant.colors || {}) };
  for (const [k, v] of Object.entries(given)) {
    if (!(k in def.colorSlots)) throw new Error(`${def.id}: unknown color slot "${k}". Known: ${Object.keys(def.colorSlots).join(', ')}`);
    out[k] = v;
  }
  for (const [k, v] of Object.entries(out)) if (!HEX.test(v)) throw new Error(`${def.id}: color "${k}" must be #rrggbb, got "${v}"`);
  return out;
}

export class Prop {
  constructor(def, opts = {}) {
    const variantId = opts.variant ?? def.defaultVariant ?? Object.keys(def.variants)[0];
    const variant = def.variants[variantId];
    if (!variant) throw new Error(`${def.id}: unknown variant "${variantId}". Available: ${Object.keys(def.variants).join(', ')}`);
    this.def = def; this.id = def.id; this.variant = variantId;
    this.params = resolveParams(def, variant, opts.params);
    this.colors = resolveColors(def, variant, opts.colors);
    this.seed = opts.seed ?? 1;
    this.group = new THREE.Group(); this.group.name = `${def.id}:${variantId}`;
    this.rig = new THREE.Group(); this.rig.name = 'rig'; this.group.add(this.rig);
    this.parts = {}; this.anchors = {};
    this._slotMats = []; this._own = [];
    this.verbs = { ...COMMON_VERBS, ...(def.verbs || {}) };
    this.clips = [];
    this._t = 0;
    def.build(this._makeCtx());
    if (opts.scale) this.group.scale.setScalar(opts.scale);
    this.update(0);
  }

  own(m) { this._own.push(m); return m; }

  _slotMat(slot, kind, o) {
    if (!(slot in this.colors)) throw new Error(`${this.id}: build() used unknown color slot "${slot}"`);
    const key = `${kind}|${slot}|${JSON.stringify(o || {})}`;
    let hit = this._slotMats.find((m) => m.key === key);
    if (!hit) {
      const mat = kind === 'unlit' ? unlitMaterial(this.colors[slot], o) : toonMaterial(this.colors[slot], o);
      hit = { key, slot, mat }; this._slotMats.push(hit);
    }
    return hit.mat;
  }

  _makeCtx() {
    const prop = this;
    return {
      THREE, variant: this.variant, params: this.params, colors: this.colors, rng: mulberry32(this.seed), rig: this.rig,
      /** shared toon material for a colour slot (recolouring the slot recolours every mesh using it) */
      mat: (slot, o) => prop._slotMat(slot, 'toon', o),
      /** shared flat (unlit) material for a colour slot: screens, light cones */
      unlit: (slot, o) => prop._slotMat(slot, 'unlit', o),
      /** a private material that is not tied to a slot (disposed with the prop) */
      own: (m) => { prop._own.push(m); return m; },
      group(name, o = {}) {
        const g = new THREE.Group(); g.name = name;
        if (o.pos) g.position.set(...o.pos);
        if (o.rot) g.rotation.set(...o.rot);
        (o.parent || prop.rig).add(g);
        if (name) { if (prop.parts[name]) throw new Error(`${prop.id}: duplicate part "${name}"`); prop.parts[name] = g; }
        return g;
      },
      /**
       * mesh(name, geometry, slot, { parent, pos, rot, scale, outline, unlit, material, matOpts, cast })
       * name = null for decoration nobody animates. outline = world-unit thickness (0 = none).
       */
      mesh(name, geometry, slot, o = {}) {
        const material = o.material ? prop.own(o.material) : o.unlit ? prop._slotMat(slot, 'unlit', o.matOpts) : prop._slotMat(slot, 'toon', o.matOpts);
        const m = new THREE.Mesh(geometry, material);
        m.name = name || `${slot}_mesh`;
        if (o.pos) m.position.set(...o.pos);
        if (o.rot) m.rotation.set(...o.rot);
        if (o.scale !== undefined) typeof o.scale === 'number' ? m.scale.setScalar(o.scale) : m.scale.set(...o.scale);
        m.castShadow = o.cast ?? true;
        (o.parent || prop.rig).add(m);
        const ol = o.outline ?? DEFAULT_OUTLINE;
        if (ol > 0) addOutline(m, ol, undefined, o.outlineGeometry);
        if (o.fx) m.userData.fx = true;
        if (name) { if (prop.parts[name]) throw new Error(`${prop.id}: duplicate part "${name}"`); prop.parts[name] = m; }
        return m;
      },
      /** a named point other systems can use (character hand, caption target, camera focus) */
      anchor(name, pos, parent) {
        const a = new THREE.Object3D(); a.name = `anchor:${name}`; a.position.set(...pos);
        (parent || prop.rig).add(a); prop.anchors[name] = a; return a;
      },
    };
  }

  /** Re-colour slots after creation: setColors({ body: '#ff0000' }) */
  setColors(map) {
    for (const [k, v] of Object.entries(map)) {
      if (!(k in this.def.colorSlots)) throw new Error(`${this.id}: unknown color slot "${k}"`);
      if (!HEX.test(v)) throw new Error(`${this.id}: color "${k}" must be #rrggbb`);
      this.colors[k] = v;
    }
    for (const m of this._slotMats) m.mat.color.set(this.colors[m.slot]);
    this.update(this._t);
    return this;
  }

  /** Schedule a verb: prop.queue('open', { at: 1.2, dur: 0.5, angle: 90 }) */
  queue(verb, spec = {}) {
    const v = this.verbs[verb];
    if (!v) throw new Error(`${this.id}: unknown verb "${verb}". Known: ${Object.keys(this.verbs).join(', ')}`);
    const { at = 0, dur = v.dur, ...rest } = spec;
    const params = {};
    for (const [k, pspec] of Object.entries(v.params || {})) params[k] = pspec.default;
    for (const [k, val] of Object.entries(rest)) {
      if (!(k in (v.params || {}))) throw new Error(`${this.id}.${verb}: unknown param "${k}". Known: ${Object.keys(v.params || {}).join(', ') || '(none)'}`);
      const opts = v.params[k].options;
      if (opts && !opts.includes(val)) throw new Error(`${this.id}.${verb}: param "${k}" must be one of ${opts.join(', ')}`);
      params[k] = val;
    }
    if (typeof at !== 'number' || at < 0) throw new Error(`${this.id}.${verb}: "at" must be seconds >= 0`);
    this.clips.push({ verb, at, dur: Math.max(1e-3, dur), params, order: this.clips.length });
    return this;
  }
  clear() { this.clips = []; this.update(this._t); return this; }

  /** Pose the prop at time t (seconds). Pure function of t and the queued clips. */
  update(t) {
    this._t = t;
    const s = this.def.initState ? this.def.initState(this) : {};
    s.rig = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1, sy: 1, sz: 1 };
    s.glow = 0; s.glowColor = '#ffd27a';
    const clips = [...this.clips].sort((a, b) => a.at - b.at || a.order - b.order);
    for (const c of clips) {
      const v = this.verbs[c.verb];
      if (t < c.at) { v.before?.(s, c.params, this); continue; }
      const local = t - c.at;
      v.apply(s, clamp(local / c.dur), c.params, this, local);
    }
    this.def.pose(this, s);
    const r = s.rig;
    this.rig.position.set(r.x, r.y, r.z);
    this.rig.rotation.set(r.rx, r.ry, r.rz);
    this.rig.scale.set(r.s * r.sx, r.s * r.sy, r.s * r.sz);
    const glowCol = new THREE.Color(s.glowColor);
    for (const m of this._slotMats) {
      if (m.mat.emissive) { m.mat.emissive.copy(glowCol); m.mat.emissiveIntensity = s.glow; }
    }
    this.state = s;
    return this;
  }

  /** World-space position of a named anchor (call after update). */
  anchorWorld(name, target = new THREE.Vector3()) {
    const a = this.anchors[name];
    if (!a) throw new Error(`${this.id}: no anchor "${name}". Known: ${Object.keys(this.anchors).join(', ')}`);
    this.group.updateMatrixWorld(true);
    return a.getWorldPosition(target);
  }

  /** Bounding box of the prop at rest (no clips), in group space. */
  restBounds() {
    const saved = this.clips, t = this._t;
    this.clips = []; this.update(0);
    this.group.updateMatrixWorld(true);
    const box = new THREE.Box3();
    this.group.traverse((o) => {
      if (!o.isMesh || o.userData.outline || o.userData.fx || !o.visible) return;
      o.geometry.boundingBox ?? o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    });
    this.clips = saved; this.update(t);
    return box;
  }

  dispose() {
    this.group.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
    for (const m of this._slotMats) m.mat.dispose();
    for (const g of this._extraGeo || []) g.dispose();
    for (const m of this._own) m.dispose();
  }
}
