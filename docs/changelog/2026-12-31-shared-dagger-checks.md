# CI on the shared conventions Dagger module; Dependabot

- **What:** `dagger.toml` installs the `conventions` module (layout, doc links, Git LFS, `tools/` Python with ruff, actionlint). The repo's `gitLfs` and `toolsTests` checks and `tools/check_lfs.py` are gone; the shared checks replace them. `tools/` passes ruff. Adds `.github/dependabot.yml` (actions, npm, uv). Plugin pinned to `ref: v0.2.0`.
- **Why:** one CI base for all repos; shared `gitLfs` reads git via `ws.git()`, so `dagger check` works in git worktrees.
- **Where:** `dagger.toml`, `dagger.lock`, `.dagger/`, `tools/`, `docs/ci/dagger.md`, `.github/`, `.claude/settings.json`.
- **Action needed:** none
- **Manual:** none
