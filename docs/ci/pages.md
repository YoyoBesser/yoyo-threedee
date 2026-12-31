# GitHub Pages

Live: https://yonatan.besser.dev/yoyo-threedee/laptop-stand/ (repo Pages under the owner's custom domain).

## Site
`dagger call ci site -o _site` builds it. `site()` in `.dagger/modules/ci/src/index.ts`:
- `laptop-stand/`: the stand's `index.html`, `src/`, licenses, and only the `node_modules` files the importmap loads (`STAND_FILES`).
- `index.html`: redirect to `laptop-stand/`.

New file loaded by the page → add it to `STAND_FILES`, or the live page breaks. `siteTest` catches that.

## Site test
`siteTest` check runs `test/page.test.mjs` with `STAND_ROOT=/site/laptop-stand`, so `serve.mjs --root` serves the built site, not the source folder.

## Deploy
`.github/workflows/ci.yml` jobs `site` + `deploy`: only on push to `main`, only after `dagger-check` passes. Upload with `actions/upload-pages-artifact`, publish with `actions/deploy-pages`. Repo setting: Pages source = GitHub Actions.
