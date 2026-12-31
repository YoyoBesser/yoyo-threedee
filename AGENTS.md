# AGENTS.md

Instructions for coding agents working in this repo.

## What this repo is

3D printing projects, one folder per project at the repo root. Each project
has its own README; the root README lists them. Everything is printed on a
**Bambu P2S** with a 256 × 256 × 256 mm build volume, so every model must fit it.

| Project | What it is |
|---|---|
| `tools/` | Repo checks in Python (uv project), e.g. `check_lfs.py` |
| `adjustable-laptop-stand/` | Parametric vertical stand for several laptops: three.js browser preview and STL export, geometry built with manifold-3d |

When you add a project, give it its own folder and README, and add a row to
the table in the root `README.md` and here.

## Conventions for all projects

- Units are millimetres. Axes: Z is up, and the model sits on Z = 0 so it is
  ready for the slicer.
- Models are parametric code, not hand-edited meshes. Change the source and
  regenerate the STL; never edit an STL directly.
- Ready-to-print STLs go in the project's `stl/` folder and are committed.
  When a change alters the geometry, regenerate those STLs (and any preview
  image) or say that they are now out of date.
- Real-world sizes (laptops, screws, devices) come from the maker's published
  specs. Note the source in a comment next to the number.
- Check every generated model fits the 256 mm bed, and say so if it doesn't.
- 3D models and images (`.stl`, `.3mf`, `.png`, `.jpg`, `.jpeg`, `.gif`,
  `.webp`) are stored in Git LFS (see `.gitattributes`). A new binary type
  gets a `.gitattributes` line and goes in `LFS_SUFFIXES` in
  `tools/check_lfs.py`. The `gitLfs` check fails if one is committed outside
  LFS; fix with `git add --renormalize .`.
- Scripts are Python, run with uv, not bash: a uv script (PEP 723 header, run
  with `uv run`) or code in the `tools/` uv project. No bash scripts, in CI or
  elsewhere; CI logic lives in the Dagger module and these Python tools.
- Not committed (see `.gitignore`): `node_modules`, `*.gcode`, `*.3mf.bak`,
  `.DS_Store`.

## Testing

Everything in this repo must be tested, and every test must run in two places:

- **Local gate**: a single command per project that runs all of its tests and
  fails on any failure. Run it before every commit; don't commit or push while
  it fails.
- **CI**: the same tests run on every push and pull request, and a failing run
  blocks the merge.

How it's wired:

- Each project's tests run with `npm test` in its folder (fast, for while you
  work).
- The gate for the whole repo is Dagger: `dagger check` at the repo root runs
  every project's tests in a container (Dagger CLI v1.0.1 and a running Docker
  engine needed). The checks are in `.dagger/modules/ci/src/index.ts`, one
  `@check()` function per project; a new project adds its own check there.
  `dagger check -l` lists them.
- GitHub Actions (`.github/workflows/ci.yml`) runs the same `dagger check` on
  every push to main and every pull request.
- Python code (`tools/`) is tested with pytest and needs **100% line and
  branch coverage**; `uv run pytest` in `tools/` fails below that, and so does
  the `toolsTests` Dagger check. Don't exclude code from coverage to reach it.
- After changing the Dagger module, run `dagger generate -y` and commit the
  generated files and `dagger.lock`; `dagger check` fails if they are stale.
- The Node projects' container image in the Dagger module is Playwright's,
  and its tag must match the `playwright` version in `package.json`; bump
  them together. The Python tools use the uv image (`UV_IMAGE`).

Rules:

- New code, new projects and bug fixes come with tests in the same change.
  A project without tests isn't done.
- For models, test the geometry, not just that the code runs: the solid is
  valid (manifold, no errors), it fits the 256 mm bed, and the key dimensions
  (slot widths, heights, spacing) match the parameters.
- Changes to a preview page need a test that it loads and builds the model
  without errors.
- Keep local and CI in step: CI runs the same command as the local gate, so a
  pass locally means a pass in CI.
- Never skip, disable or weaken a test to get a change through. If a test is
  wrong, fix it and say why.

## Licensing and remixes

Some projects are remixes of other people's models. Keep the original
author's credit and license in the project's README, `LICENSE.md` and any
page it serves, keep their original files under `original/` for reference,
and respect the license terms (for example, no commercial use under
CC BY-NC-SA).

## adjustable-laptop-stand

Remix of windy (Chen Ma)'s Printables model 986699, **CC BY-NC-SA 4.0**:
keep the credit, don't use it commercially.

Node project, ES modules, two dependencies (`three`, `manifold-3d`). From
`adjustable-laptop-stand/`:

```sh
npm install
npm start                      # preview at http://localhost:5173 (add -- --no-open to skip the browser)
node cli.mjs --laptops x1c13,mbp14,mbp14 --clearance 4 --gap 12 --out stl/
node cli.mjs --help
```

The CLI prints the slot widths, the size, whether it fits the P2S bed and the
mesh status; use it to check a geometry change (`status` must be `NoError`).
Tests are in `test/` (Node's built-in test runner, Playwright for the
page): `npm test` here, or `dagger check` at the repo root. The first
`npm test` on a new machine needs `npx playwright install chromium`.

Files:

- `src/stand.js`: all geometry, shared by the page and the CLI so the
  download matches the preview. Every number in `DEFAULTS` is also a CLI
  option (`--pegHeight 90`).
- `src/laptops.js`: laptop presets (thickness at the thickest point, width,
  depth), with spec sources in the comment.
- `src/app.js`, `index.html`, `src/style.css`: the preview page. Settings are
  kept in the URL hash.
- `serve.mjs`: the dependency-free local server behind `npm start`.
- `original/`: windy's original STLs, for reference only.

Design: each laptop sits between its own pair of identical pegs (a flat plate
with a sloped buttress behind it, one of the pair mirrored). `clearance` is the
extra room in a slot beyond the laptop's thickness; `gap` is the dead space
between one laptop's back peg foot and the next laptop's front peg foot. The
rows of pegs each stand in a shallow recessed track in the base (`trackDepth`,
`trackSide`), like the original's slot track. The base is never shallower
than `minBaseLength` (120 mm) so it doesn't tip.

`manifold-3d` objects are WebAssembly memory: free every intermediate with
`.delete()` (see the `tmp` list in `buildStand`), or the page leaks memory on
every slider move.

The `/laptop-stand` skill in `.claude/skills/` covers running and using it.
