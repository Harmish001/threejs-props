# Adding a prop

1. `mkdir src/props/<id>` and create `index.js` exporting `defineProp({...})`. Copy `src/props/chest/index.js` as a starting point (it has a hinge, contents and an effect).
2. Fill in the definition:
   - `id`, `name`, `category`, `tags` (4+), `description`
   - `colorSlots`: `{ slotName: '#rrggbb' }`. Name slots by role (`body`, `trim`, `metal`), not by colour.
   - `params`: `{ name: { type: 'number'|'boolean'|'enum', default, min, max | options, desc } }`
   - `variants`: 4 or more, each `{ description, params?, colors? }` overriding the defaults
   - `verbs`: `{ name: { desc, dur, params, before?, apply(state, p, params, prop, local) } }`
   - `initState(prop)`: starting values of your own state (open angle, fill level ...)
   - `build(ctx)`: create meshes with `ctx.mesh(name, geometry, slot, opts)`, groups with `ctx.group(name, opts)`, anchors with `ctx.anchor(name, [x,y,z], parent)`
   - `pose(prop, state)`: write **every** animated transform from `state` (absolute values, never `+=`)
   - `poseSlots` (colour slots read only by `pose()`, e.g. a tinted screen face) and `coverage` (extra param sets validate builds so every slot is exercised)
   - `demo` and `demoTimes`: a short verb timeline and the times to photograph it for the contact sheet
3. Register it in `src/registry.js`.
4. Run `npm run validate && npm run manifest && npm run previews && npm run gallery`, look at the PNG, then open `gallery.html` and check every variant.

## Rules that keep the library consistent

- Verbs edit `state`; only `pose()` touches meshes. That is what makes animation deterministic.
- A verb that should persist (open, crack, fill) must keep its value after `p` reaches 1. A pulse (shake, bounce) must return to rest.
- Use `ctx.rng()` for any randomness, never `Math.random()`.
- No textures, no external files, no network.
- Outline thickness is in world units (about 0.01-0.02). Thin shells need `outlineGeometry` (a simpler silhouette) or the hull spikes through.
- Profiles revolved with `lathe()` must rise monotonically in y. Use centripetal Catmull-Rom, not `SplineCurve`, which loops and folds the surface.
- Every colour slot must be used by at least one variant (`validate` fails otherwise), and every variant must rest on y = 0.
