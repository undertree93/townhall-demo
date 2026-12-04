---
name: threejs-pipeline-explainer
description: Build an interactive 3D Three.js assembly-line explainer of a process (SDLC, claims, loan, manufacturing, any workflow). A conveyor carries packages past role stations (AI bot + human), forks into separate parallel lanes, runs backward rework loops through decision gates, and is viewable from any angle. Ships default avatars and a one-command build into a single self-contained HTML file that opens by double-click. Portable — copy this folder anywhere.
---

# Three.js pipeline / assembly-line explainer

Builds a navigable 3D **assembly line** of any multi-step process. A conveyor carries plain packages past a row of **stations** (an **AI-agent bot + a human** standee at each). The line **forks into separate parallel lanes** where steps run in parallel, runs **backward rework loops** (a different-colored belt) through **decision gates**, then finishes. Drag to orbit, scroll to zoom, right-drag/Shift-drag to pan, click a station to focus. It builds into **one self-contained HTML file** (Three.js + avatars inlined) that opens by double-click on any machine.

This skill is **self-contained and portable**: it ships the default face avatars in `assets/` and a template + builder in `template/`. Copy the whole folder to another machine and it still works.

## Package layout

```
threejs-pipeline-explainer/
  SKILL.md              ← this file
  README.md             ← quickstart
  assets/               ← DEFAULT avatars (bot.png + 7 faces). Swap in your own, same names.
  template/
    flow.js             ← the engine. Edit only the CONFIG block at the top for a new flow.
    page.html           ← HUD + CSS. Edit the <title>, <h1> and subtitle here.
    build.mjs           ← bundles + inlines assets → dist/index.html (one file)
    package.json        ← deps: three, esbuild
    dist/index.html     ← the deliverable (generated)
```

## Quickstart

```bash
cd template
npm install        # first time only — pulls three + esbuild
node build.mjs     # writes dist/index.html
# open dist/index.html in any browser (double-click). No server needed.
```

## Make a new flow (edit `template/flow.js` CONFIG, then rebuild)

- **`ROLES`** — one object per station: `{k,id,name,phase,color,x,side,gate?,head,tool,fut,cur,curHead}`.
  - `id` picks the avatar: `assets/<id>.png` (defaults: po, ba, sa, ux, dev, qa, ops; `bot` is the agent). Reuse ids freely, or drop your own PNGs into `assets/`.
  - `color` is a hex int (e.g. `0x1D9E75`), reused for the station ring, spotlight and chip.
  - `x` = position along the line; `side` = `'spine'` (z 0), `'back'` (a back lane), or `'front'` (a front lane).
  - `gate:true` marks a decision point a rework loop returns to.
  - `head`/`fut`/`cur`/`curHead` are the future/current-state copy; `tool` is the workbench name shown in the panel.
- **`LOOPS`** — rework loops: `{from, to, z, label}`. Belt runs backward (amber) from the `from` x to an earlier `to` x at depth `z`; `label` floats over it (e.g. `'disputed → re-investigate'`).
- **`fwd`** — the forward belt paths as polylines of `V(x,z)`: a spine segment, then for each parallel stage a **diverge → straight → converge** pair of lanes, then the next spine. Keep lanes on `z = ±LZ`.
- **Title** — edit `page.html` (`<title>`, `<h1>`, and the `#subLine` text).

Then `node build.mjs` and open `dist/index.html`.

## Design rules (the things people complain about — follow them)

1. **Real conveyor, not stacked discs.** One continuous belt the stations sit along.
2. **Straight / orthogonal.** Axis-aligned straight segments; forks use short diagonal diverge/converge, not wavy curves.
3. **Smooth belt top — no lines on it.** No rails/slats/edge strips across the surface. Plain matte top.
4. **Sealed edges, seamed corners, no holes.** Each belt piece is a box with a matte **top face** + solid gray **side faces** (`[side,side,top,side,side,side]`). Overlap pieces slightly (`len+0.3`). **Drop a square filler at every vertex** (`cornerFill`) or diagonal/straight joins leave a missing corner.
5. **Parallel = SEPARATE lanes, not one wide block.** Each parallel step rides its OWN belt with an empty gap between lanes, so it's clear they take different paths and more branches can be added.
6. **Rework loops = a distinct belt that runs backward.** Different color (amber/terracotta) and set it a touch LOWER (`LOOPY`) so it never z-fights the grey where they meet. Float a `↩ label` over it. Packages on it travel upstream.
7. **Never let a bot/human stand ON a belt.** Workers stand off the belt (back lane → behind, front lane → in front). A station a loop attaches to has the loop's riser behind it — put that station's workers in FRONT instead.
8. **Don't overlap two different-colored belts at the same height** — z-fighting flickers. Use a height offset or a gap.
9. **2D avatar standees, not primitive 3D.** Flat PNG cutouts on a small stand (`MeshBasicMaterial`, `alphaTest:0.5`, `depthWrite:true`). Small. Bot + human side by side. No desks/monitors/props.
10. **Billboard the standees when orbit is on.** A flat cutout goes edge-on when you rotate, so each frame set its `rotation.y` to face the camera (Y-axis billboard). Clamp the polar angle (`~0.42..1.47`) so you can't go under the floor or fully top-down (where flat art thins out).
11. **Plain packages.** Matte cardboard box or manila folder. **No emissive glow, no spinning.**
12. **Bright office, not dark.** Light background + floor, **metallic gray** belt, strong hemisphere+ambient+directional light. Make free-floating HUD text (title/hint) dark so it reads on the light background; the side panel keeps its own dark card.
13. **Camera + mouse.** `OrbitControls` with a custom smooth wheel zoom (`enableZoom=false`; wheel → `off.setLength(clamp(len*Math.exp(dy*0.0011)))`). Left-drag rotate; **Shift+left OR right-drag pan** (prevent the context menu so right-drag works); don't clamp the pan target's vertical range too tightly or up/down movement feels dead. Cancel the focus animation on any user input (`controls 'start' → animating=false`). Select a station on `pointerup` only when the pointer moved <6px.
14. **Ship one self-contained file.** ES modules + importmap don't load from `file://`, so bundle with esbuild into one IIFE and inline the avatars as base64 (`build.mjs` does this). ~3 MB, double-click opens it.
15. **Licensing.** The shipped avatars are fine to reuse. Never lift copyrighted stock faces from a screenshot; use these, the user's own, or an openly-licensed set (e.g. DiceBear avataaars, commercial-OK).

## Review (do this after every build)

Render the overview + one focused station and check each — these are the exact things people flag:
- [ ] One continuous conveyor; straight/orthogonal; forks are clean diagonals.
- [ ] Belt top smooth (no rails/lines); edges solid; **corners filled** (no missing-corner notch at forks).
- [ ] Parallel steps are on SEPARATE lanes with a gap — not one wide block.
- [ ] Rework loops read as backward, distinct-color belts, lower than the grey (no color z-fight), with a label.
- [ ] **No bot/human stands on a belt**; loop risers don't pass through a station's feet (gate workers in front).
- [ ] Avatars are small 2D standees (bot + human), no desks/monitors; they face the camera from every orbit angle.
- [ ] Packages plain, no glow/spin.
- [ ] Bright/office scene; HUD title readable.
- [ ] Left-drag rotates; right/Shift-drag moves (incl. up/down); wheel zoom smooth/continuous; click focuses.
- [ ] `dist/index.html` opens from `file://` by double-click.

Fix anything unchecked, rebuild, review again.

## Test (headless, scripted)

Load the built file in headless Chromium with swiftshader; assert zero page errors and screenshot each state:
```js
const b = await chromium.launch({ args:['--use-gl=swiftshader','--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport:{width:1280,height:720} });
const errs=[]; p.on('pageerror',e=>errs.push(e.message));
await p.goto('file://.../template/dist/index.html',{waitUntil:'load'}); await p.waitForTimeout(3200);
await p.click('#overview'); await p.waitForTimeout(2200);
await p.mouse.down(); await p.mouse.move(1000,300,{steps:16}); await p.mouse.up();   // orbit
await p.mouse.down({button:'right'}); await p.mouse.move(400,180,{steps:12}); await p.mouse.up({button:'right'}); // pan
await p.click('#chips >> text=<a station>');                                           // focus
await p.screenshot({ path:'qa.png' });
```
Zero `pageerror`s + a screenshot that passes the Review = good. Full-flow regen test: change `ROLES`/`LOOPS`/`fwd`, rebuild, confirm the Review still passes — that proves the build is data-driven, not hand-tuned.
