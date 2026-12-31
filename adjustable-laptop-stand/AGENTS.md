# adjustable-laptop-stand

Remix of windy (Chen Ma), Printables 986699, CC BY-NC-SA 4.0. Keep credit (README, `LICENSE.md`, page). No commercial use.

```sh
npm install
npx playwright install chromium   # once, page tests
npm start                         # http://localhost:5173 (-- --no-open)
npm test
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
```

## Files
- `src/stand.js`: all geometry, shared by page + CLI. Every `DEFAULTS` number is a CLI flag.
- `src/laptops.js`: presets. Spec sources: `docs/adjustable-laptop-stand/laptops.md`.
- `src/app.js`, `index.html`, `src/style.css`: preview. Settings in URL hash.
- `src/tips.js`: slider help tooltips (picture + text).
- `serve.mjs`: local server (`--root DIR` serves a built site). `cli.mjs`: STL from command line.
- `test/`: node:test (geometry, CLI) + Playwright (page).
- `stl/`: ready STLs + `preview.png`. `original/`: windy's files, reference only.

## Design
Detail: `docs/adjustable-laptop-stand/geometry.md`, `docs/adjustable-laptop-stand/preview.md`.
- Each laptop between own pair of identical pegs (one mirrored).
- `clearance` = slot room beyond laptop thickness. `gap` = dead space between neighbouring peg feet.
- Peg rows stand in recessed track (`trackDepth`, `trackSide`).
- Base ≥ `minBaseLength` 120 mm.

## Rules
- Geometry change → regenerate `stl/` + `preview.png`, or say stale. Report bed fit.
- Test geometry (valid solid, bed fit, dimensions match params), not just that it runs.
- Page change → test page loads + builds, no errors.
- Page loads a new file → add to `STAND_FILES` (Pages build): `docs/ci/pages.md#site`.
- manifold-3d objects are wasm memory. `.delete()` every intermediate (`tmp` list in `buildStand`) or page leaks per slider move.
- `playwright` version = Playwright image tag in `.dagger/modules/ci/src/index.ts`. Bump together.
- Skill: `/laptop-stand`.
