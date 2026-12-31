# CI: Dagger + GitHub Actions

Detail: `docs/ci/dagger.md`.

- Gate: `dagger check` at repo root. Dagger CLI v1.0.1, Docker running. `dagger check -l` lists checks.
- `.github/workflows/ci.yml`: same `dagger check` on push to main + every PR (`dagger/dagger-for-github`, `version` pinned = local CLI).
- Checks: `modules/ci/src/index.ts`, one `@func() @check()` per project. Fail = throw or failing `withExec`.
  - `laptopStand`: `npm test` in Playwright image.
  - `toolsTests`: pytest + coverage in uv image.
  - `gitLfs`: `tools/check_lfs.py` on repo `.git`.
  - `siteTest`: page tests on the built Pages site.
  - `docsBackLink`: docs back-link script in Chromium.
- Pages: `site()` builds it, `ci.yml` jobs `site` + `deploy` publish on push to main. Detail: `docs/ci/pages.md`.
- Edit module → `dagger generate -y`, commit generated files + `dagger.lock`. Stale → check fails.
- Images: Playwright tag = `playwright` npm version. `UV_IMAGE` for Python.
- CI logic only here + `tools/`. No bash scripts.
