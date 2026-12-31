# AGENTS.md

3D print projects. One folder each, own README. Root README lists them. Printer: Bambu P2S, bed 256 × 256 × 256 mm. Every model must fit.

| Folder | What |
|---|---|
| `adjustable-laptop-stand/` | Parametric laptop stand. three.js preview, STL export, manifold-3d geometry |
| `tools/` | Repo checks, Python uv project (`check_lfs.py`) |

New project: own folder + README, add row here and in root README, add Dagger check.

## Rules
- mm. Z up. Model sits on Z = 0.
- Models are code. Never edit STL. Geometry change → regenerate `stl/` files + preview image, or say they're stale.
- Real sizes from maker specs. Source in comment next to number.
- Report bed fit for every model made.
- `.stl .3mf .png .jpg .jpeg .gif .webp` → Git LFS (`.gitattributes`). New binary type: add to `.gitattributes` + `LFS_SUFFIXES` in `tools/check_lfs.py`. Fix miss: `git add --renormalize .`.
- Scripts: Python + uv (PEP 723 script or `tools/`). No bash scripts. CI logic only in Dagger module + Python tools.
- Remixes: keep author credit + license in README, `LICENSE.md`, served page. Originals in `original/`. Obey license (NC = no commercial use).

## Testing
- Everything tested. Tests in same change as code. No tests = not done.
- Gate: `dagger check` at repo root (Dagger v1.0.1, Docker running). Must pass before commit/push. `dagger check -l` lists checks.
- CI: `.github/workflows/ci.yml` runs same `dagger check` on push to main + every PR.
- Checks: `.dagger/modules/ci/src/index.ts`, `@func() @check()` per project. Edit module → `dagger generate -y`, commit generated files + `dagger.lock` (stale check fails otherwise).
- Python: pytest, 100% line + branch coverage, enforced (`uv run pytest` in `tools/`). No coverage excludes.
- Models: test geometry (valid solid, bed fit, key dimensions match params), not just that code runs.
- Preview page change: test page loads + builds model, no errors.
- Never skip or weaken a test to pass. Wrong test → fix, say why.
- Playwright image tag in Dagger module = `playwright` version in `package.json`. Bump together.

## adjustable-laptop-stand
Remix of windy (Chen Ma), Printables 986699, CC BY-NC-SA 4.0. Keep credit. No commercial use.

```sh
cd adjustable-laptop-stand
npm install
npx playwright install chromium   # once, page tests
npm start                         # http://localhost:5173 (-- --no-open)
npm test
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
```

- `src/stand.js`: all geometry, shared by page + CLI. Every `DEFAULTS` number is a CLI flag.
- `src/laptops.js`: presets, spec sources in comment.
- `src/app.js`, `index.html`, `src/style.css`: preview. Settings in URL hash.
- `src/tips.js`: slider help tooltips (picture + text).
- `serve.mjs`: local server. `test/`: node:test + Playwright.
- Design: each laptop between own pair of identical pegs (one mirrored). `clearance` = slot room beyond laptop thickness. `gap` = dead space between neighbouring peg feet. Peg rows stand in recessed track (`trackDepth`, `trackSide`). Base ≥ `minBaseLength` 120 mm.
- manifold-3d objects are wasm memory. `.delete()` every intermediate (`tmp` list in `buildStand`) or page leaks per slider move.
- Skill: `/laptop-stand`.
