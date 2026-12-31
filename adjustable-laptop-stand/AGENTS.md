# adjustable-laptop-stand

Remix of windy (Chen Ma), Printables 986699, CC BY-NC-SA 4.0. Keep credit (README, `LICENSE.md`, page). No commercial use.

```sh
npm install
npx playwright install chromium   # once, page tests
npm start                         # http://localhost:5173 (-- --no-open)
npm test
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 5 --out stl/   # base + peg copy
```

## Files
- `src/stand.js`: all geometry, shared by page + CLI. Every `DEFAULTS` number is a CLI flag.
- `src/laptops.js`: presets. Spec sources: `docs/adjustable-laptop-stand/laptops.md`.
- `src/app.js`, `index.html`, `src/style.css`: preview. Settings in URL hash.
- `src/tips.js`: slider help tooltips (picture + text).
- `serve.mjs`: local server (`--root DIR` serves a built site). `cli.mjs`: STL from command line.
- `test/`: node:test (geometry, CLI) + Playwright (page).
- `stl/`: ready STLs + `preview.png`. `original/`: windy's files. `supportx4.stl` = the peg, served as the peg download, unchanged.

## Design
Detail: `docs/adjustable-laptop-stand/geometry.md`, `docs/adjustable-laptop-stand/preview.md`.
- Page makes the base only. Pegs = windy's, unchanged, screwed in its slots (M5×10 + M5 nut). Print 1 base + 4 pegs per laptop.
- Slot profile + peg size measured from `original/`; tests compare against those files. Don't change `SLOT`/`PEG`, or old pegs stop fitting.
- `clearance` = slot room beyond laptop thickness. `gap` = dead space between neighbouring peg feet. `slotTravel` = slot past outer screws.
- Base ≥ `minBaseLength` 120 mm.

## Rules
- Geometry change → regenerate `stl/` + `preview.png`, or say stale. Report bed fit.
- Test geometry (valid solid, bed fit, dimensions match params), not just that it runs.
- Page change → test page loads + builds, no errors.
- Page loads a new file → add to `STAND_FILES` (Pages build): `docs/ci/pages.md#site`.
- manifold-3d objects are wasm memory. `.delete()` every intermediate (`tmp` list in `buildBase`) or page leaks per slider move.
- `playwright` version = Playwright image tag in `.dagger/modules/ci/src/index.ts`. Bump together.
- Skill: `/laptop-stand`.
