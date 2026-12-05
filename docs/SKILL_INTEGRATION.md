# Using toon-props from the cartoon-story-short skill

Status: **designed, not wired yet.** Nothing in the skill changes until this first batch is approved.

## 1. Give the skill the repo

Pick one:

- **Git submodule** (recommended): `git submodule add <repo-url> toon-props` inside the skill folder. The skill pins a commit, so a library change never silently alters an old Short.
- **Copy**: put the repo (without `node_modules`) at `<skill>/assets/toon-props/`.

The skill's player already vendors three.js r187, the same version this library targets. The library imports the bare specifier `three`, so the player's import map must resolve it (it already does for `engine.js`).

## 2. Storyboard format for props

```json
"props": [
  {
    "id": "jar1",
    "lib": "vessel",
    "variant": "jar",
    "colors": { "body": "#7a4fd1" },
    "params": { "height": 1.3 },
    "seed": 3,
    "at": [0, 0, 0],
    "scale": 1,
    "anim": [
      { "verb": "pop_in", "at": 0.2 },
      { "verb": "crack",  "at": 4.1, "dur": 1.0 },
      { "verb": "open",   "at": 6.0 }
    ]
  }
]
```

`at` inside `anim` is seconds on the Short's timeline. Verb params go next to `verb`/`at`/`dur`.

## 3. Engine adapter (about 15 lines)

```js
import { create } from '../toon-props/src/index.js';

const live = [];
for (const s of storyboard.props || []) {
  const p = create(s.lib, { variant: s.variant, colors: s.colors, params: s.params, seed: s.seed, scale: s.scale });
  p.group.position.set(...(s.at || [0, 0, 0]));
  for (const { verb, ...rest } of s.anim || []) p.queue(verb, rest);
  scene.add(p.group); live.push(p);
}
// in the per-frame function, with t = current time in seconds:
for (const p of live) p.update(t);
```

Because `update(t)` is a pure function of `t`, it works with the skill's frame-by-frame renderer, scrubbing and re-renders.

## 4. Validate the storyboard against the manifest

`manifest.json` lists every prop, variant, colour slot, param (with type and range), verb (with params) and anchor. `validate_storyboard.py` can load it and reject, before rendering, any unknown `lib`, `variant`, colour slot, param, verb or verb param. The runtime throws the same errors with the list of valid names.

## 5. Choosing props (for the agent's instructions)

1. Read `manifest.json` and match the story's nouns to `tags` and `description`.
2. Prefer a library prop and recolour it to the story. Use `params` for size and shape.
3. If nothing fits, say so in the design step and generate a one-off prop; do not force a wrong variant.
4. Drive the story with verbs (the jar cracks, the door slams, the screen flickers) instead of cutting between still images.

## 6. Limits to know about

- Roughly three to eight props per shot is comfortable for software rendering; keep outlines and polygon counts as they are.
- Phones, books and mugs are intentionally oversized. Keep characters and props on the same scale decision per Short.
- Screens show built-in pictures (`lines`, `chat`, `bars_up`, `bars_down`, `alert`, `check`, `cross`, `play`, `loading`). Custom text on screens is not supported yet.
