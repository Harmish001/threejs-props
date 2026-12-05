# toon-props

A library of 3D cartoon props for the `cartoon-story-short` skill. Every prop is built from code (no model files, no textures), comes in several **variants**, can be **recoloured and tweaked** with parameters, and is animated with **verbs** that are pure functions of time, so frame N always renders identically.

![vessel](previews/vessel.png)

## The twelve props so far

| prop | variants | verbs it adds (besides the common ones) |
|---|---|---|
| `vessel` | jar, vase, bottle, mug, urn | open, close, crack, fill, tilt |
| `door` | wood, double, arched, cell, glass | open, close, slam, knock |
| `chest` | treasure, suitcase, lockbox, crate | open, close, rattle, shine |
| `book` | hardcover, notebook, ledger, diary | open, close, flip |
| `screen` | phone, laptop, monitor, tv | power_on, power_off, show, flicker, type, buzz, open, close |
| `table` | dining, desk, counter, round, workbench | open_drawer, close_drawer |
| `chair` | chair, stool, armchair, office, bench | pull_out, tip_over, swivel |
| `money` | coins, notes, bag, bars | grow |
| `window` | sash, casement, round, sliding, shutters | open, close, crack, lights_on, lights_off |
| `bed` | single, double, hospital, crib, bunk | cover, uncover |
| `lamp` | desk, floor, street, lantern, candle | switch_on, switch_off, flicker, aim |
| `clock` | wall, alarm, grandfather, digital | set_time, run, ring |

**See everything at once:** open `gallery.html` (double-click, no server needed). Every prop and variant is a live 3D card: drag to orbit, click verbs, recolour slots, mark each one right or wrong, and copy your review.

Common verbs on every prop: `pop_in`, `pop_out`, `drop_in`, `shake`, `wobble`, `bounce`, `squash`, `spin`, `turn`, `slide`, `glow`, `glow_off`.

Full tables (sizes, colour slots, params, verbs, anchors) are in [docs/CATALOG.md](docs/CATALOG.md); the machine-readable version is [manifest.json](manifest.json). Contact sheets for each prop are in [previews/](previews/), and the interactive version is `gallery.html`.

## Quick start

```bash
npm install            # installs three (r187) for development
npm run validate       # builds every prop x variant, runs every verb, checks determinism
npm run manifest       # regenerates manifest.json and docs/CATALOG.md
npm run preview        # http://localhost:5173/preview/?mode=view&prop=vessel  (orbit, scrub, fire verbs)
npm run gallery        # rebuilds the single-file gallery.html
npm run previews       # contact-sheet PNGs into previews/ (needs python playwright + chromium)
```

```js
import { create } from './src/index.js';

const jar = create('vessel', {
  variant: 'jar',
  colors: { body: '#7a4fd1', lid: '#2b2540' },   // any colour slot of this prop, #rrggbb
  params: { height: 1.3, cracked: false },        // any param of this prop
  seed: 7,                                        // same seed = same crack pattern
  scale: 1,
});
scene.add(jar.group);
jar.group.position.set(0, 0, 0);                  // you own the root transform

jar.queue('pop_in', { at: 0.2 })
   .queue('shake',  { at: 1.5, dur: 0.6, amp: 0.1 })
   .queue('crack',  { at: 2.2 })
   .queue('open',   { at: 3.4 });

// every frame (t = seconds on your timeline):
jar.update(t);
```

Unknown variants, colour slots, params, verbs or verb params throw a clear error that lists the valid names, so a bad storyboard fails early instead of rendering something wrong.

## Conventions (every prop follows these)

- Units are metres, **y is up**, the origin is the **centre of the base** (the prop rests on y = 0), and the **front faces +z**.
- Small hand props (phone, jar, book, mug) are built about 2-3x real size so they read on a tall 9:16 frame. Use `scale` to adjust.
- Untextured toon materials with a 3-step gradient, plus an inverted-hull ink outline (`#1d1b2e`).
- Colours live in **slots** (`body`, `trim`, `lid` ...). Recolouring a slot recolours every mesh that uses it.
- `group` is yours to move; `rig` (inside it) is what verbs animate. Never move `rig` by hand.
- Anchors are named points (`top`, `front`, `handle`, `screen` ...) for placing characters' hands, captions and camera targets: `prop.anchorWorld('top')`.
- `restBounds()` returns the bounding box at rest, for camera framing and layout.

## Layout

```
manifest.json          machine catalog the skill reads (generated)
src/
  index.js             create(), list(), describe(), getDef()
  registry.js          every prop must be listed here
  core/                prop runtime, verbs, materials, geometry helpers (shared by all props)
  props/<id>/index.js  one folder per prop: params, variants, colour slots, verbs, build(), pose()
tools/                 validate, build-manifest, serve, render_previews
preview/               browser harness (film strip and interactive view)
docs/                  CATALOG (generated), ADDING_A_PROP, SKILL_INTEGRATION
previews/              contact sheets (generated)
```

## Adding a prop

See [docs/ADDING_A_PROP.md](docs/ADDING_A_PROP.md). Short version: copy a prop folder, fill in `defineProp({...})`, register it, run `npm run validate && npm run manifest && npm run previews`.

## Connecting it to the skill

See [docs/SKILL_INTEGRATION.md](docs/SKILL_INTEGRATION.md). The skill is **not wired to this repo yet**: that step comes after you approve the props.
