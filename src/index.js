// Public API of the library.
//   import { list, describe, create } from 'toon-props';
//   const jar = create('vessel', { variant: 'jar', colors: { body: '#c8553d' }, params: { height: 1.1 } });
//   scene.add(jar.group); jar.queue('pop_in', { at: 0.2 }).queue('open', { at: 2 });
//   each frame: jar.update(t)
import * as THREE from 'three';
import { Prop } from './core/prop.js';
import { REGISTRY } from './registry.js';

export { Prop };
export const list = () => Object.keys(REGISTRY);
export const getDef = (id) => {
  const d = REGISTRY[id];
  if (!d) throw new Error(`Unknown prop "${id}". Available: ${Object.keys(REGISTRY).join(', ')}`);
  return d;
};
export const create = (id, opts = {}) => new Prop(getDef(id), opts);

/** Plain-JSON description of one prop (what manifest.json stores). */
export function describe(id) {
  const d = getDef(id);
  const verbs = { ...new Prop(d).verbs };
  const variants = {};
  for (const [vid, v] of Object.entries(d.variants)) {
    const p = create(id, { variant: vid });
    const b = p.restBounds(), size = b.getSize(new THREE.Vector3());
    variants[vid] = {
      description: v.description,
      colors: p.colors, params: p.params,
      size: { w: +size.x.toFixed(3), h: +size.y.toFixed(3), d: +size.z.toFixed(3) },
      anchors: Object.keys(p.anchors),
      parts: Object.keys(p.parts),
    };
    p.dispose();
  }
  return {
    id: d.id, name: d.name, category: d.category, tags: d.tags || [], description: d.description,
    colorSlots: d.colorSlots, params: d.params,
    verbs: Object.fromEntries(Object.entries(verbs).map(([k, v]) => [k, { description: v.desc, defaultDur: v.dur, params: v.params || {}, common: k in COMMON_NAMES }])),
    demo: d.demo || [],
    variants,
  };
}
import { COMMON_VERBS } from './core/verbs.js';
const COMMON_NAMES = COMMON_VERBS;
