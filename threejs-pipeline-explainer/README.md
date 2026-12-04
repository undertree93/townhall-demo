# Three.js pipeline / assembly-line explainer (portable skill)

Interactive 3D explainer of any process: a conveyor carries packages past role
stations (AI bot + human), forks into parallel lanes, runs backward rework loops
through decision gates. Orbit / zoom / pan / click-to-focus. Builds into ONE
self-contained HTML file that opens by double-click — no server, no internet.

## Build

```bash
cd template
npm install        # first time (pulls three + esbuild)
node build.mjs     # -> dist/index.html
```
Open `template/dist/index.html` in any browser.

## Make your own flow

Edit `template/flow.js` — only the CONFIG block at the top:
- `ROLES`  : the stations (name, color, position x, lane side, gate flag, copy, avatar id)
- `LOOPS`  : rework loops (from x, to x, depth, label)
- `fwd`    : the forward belt paths (spine + diverge/converge lane pairs)
Edit the title in `template/page.html`. Then `node build.mjs` again.

## Avatars

Default faces live in `assets/` (`bot.png` + 7 people). An avatar is chosen by a
station's `id` → `assets/<id>.png`. Drop in your own PNGs (transparent, square)
with the same names to rebrand. They get inlined into the HTML at build time.

See `SKILL.md` for the full design rules, review checklist and test procedure.
