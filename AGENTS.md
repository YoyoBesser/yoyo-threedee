# AGENTS.md

3D print projects. One folder each. Printer: Bambu P2S, bed 256 × 256 × 256 mm. Every model must fit.

Read the AGENTS.md of the folder you work in:

| Folder | What | Details |
|---|---|---|
| `adjustable-laptop-stand/` | Parametric laptop stand: three.js preview, STL export | [AGENTS.md](adjustable-laptop-stand/AGENTS.md) |
| `tools/` | Repo checks, Python uv project | [AGENTS.md](tools/AGENTS.md) |
| `.dagger/` + `.github/` | CI: Dagger checks, GitHub Action | [AGENTS.md](.dagger/AGENTS.md) |

## Rules (all folders)
- Everything tested, tests in same change. Gate: `dagger check` at repo root, must pass before commit/push. CI runs same. Never skip or weaken a test.
- Scripts: Python + uv. No bash scripts.
- `.stl .3mf .png .jpg .jpeg .gif .webp` → Git LFS.
- mm, Z up, model on Z = 0. Models are code; never edit STL.
- Real sizes from maker specs, source in comment.
- Remixes: keep author credit + license, originals in `original/`, obey license.
- New project: own folder + README + AGENTS.md (+ `CLAUDE.md` with `@AGENTS.md`), row here + root README, Dagger check.
