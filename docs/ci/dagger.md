# Dagger CI

Code: `.dagger/modules/ci/src/index.ts`, `.github/workflows/ci.yml`. Rules: [.dagger/AGENTS.md](../../.dagger/AGENTS.md).

## Flow
`dagger check` runs every check in containers. GitHub Action runs the same command; failing check fails the workflow.

## Images
- `PLAYWRIGHT_IMAGE`: Node + Chromium for page tests. Tag must equal `playwright` npm version.
- `UV_IMAGE`: uv + Python + git for `tools/`.

## Shared checks
`dagger.toml` installs the `conventions` module from [yoyo-repo-conventions](https://github.com/YoyoBesser/yoyo-repo-conventions/blob/main/docs/dagger-module.md): `layout`, `docLinks`, `gitLfs`, `pythonProjects` (`tools/`: uv sync, ruff, pytest 100%) and `actionlint`. This module only holds checks specific to this repo.
