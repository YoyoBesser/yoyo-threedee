# GitHub Pages

Live under the owner's custom domain:
- https://yonatan.besser.dev/yoyo-threedee/adjustable-laptop-stand/ (app, `preview.png` for the projects page card)
- https://yonatan.besser.dev/yoyo-threedee/docs/adjustable-laptop-stand/ (its docs)

## Site
`dagger call ci site -o _site` builds it. `site()` in `.dagger/modules/ci/src/index.ts`:
- `<project>/`: the app. Stand: `index.html`, `src/`, licenses, the peg STL (`original/supportx4.stl`), only the `node_modules` files the importmap loads (`STAND_FILES`), `preview.png` from `stl/`.
- `docs/<project>/`: `docs/` rendered by `tools/build_docs.py` (`docsSite()`).
- `index.html`: redirect to the stand.

New file loaded by the page → add it to `STAND_FILES`, or the live page breaks. `siteTest` catches that.

## Site test
`siteTest` check runs `test/page.test.mjs` with `STAND_ROOT=/site/adjustable-laptop-stand`, so `serve.mjs --root` serves the built site, not the source folder.

## Deploy
`.github/workflows/ci.yml` jobs `site` + `deploy`: only on push to `main`, only after `dagger-check` passes. Checkout with `lfs: true` (real `preview.png` and peg STL; `dagger-check` too, tests read `original/`). Upload with `actions/upload-pages-artifact`, publish with `actions/deploy-pages`. Repo setting: Pages source = GitHub Actions.
