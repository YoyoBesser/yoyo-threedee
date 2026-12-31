# Dagger CI

Code: `.dagger/modules/ci/src/index.ts`, `.github/workflows/ci.yml`. Rules: [.dagger/AGENTS.md](../../.dagger/AGENTS.md).

## Flow
`dagger check` runs every check in containers. GitHub Action runs the same command; failing check fails the workflow.

## Images
- `PLAYWRIGHT_IMAGE`: Node + Chromium for page tests. Tag must equal `playwright` npm version.
- `UV_IMAGE`: uv + Python + git for `tools/`.

## Git index
`gitLfs` mounts the repo's `.git` (`ws.directory("/.git")`) at `/src/.git`; no worktree needed. `safe.directory '*'` avoids git's dubious-ownership error on the mounted repo.
