# AGENTS.md

3D print projects. One folder each. Printer: Bambu P2S, bed 256 × 256 × 256 mm. Every model must fit.

Follows [yoyo-repo-conventions](https://github.com/YoyoBesser/yoyo-repo-conventions)
(skills `repo-layout`, `repo-tooling`, `repo-ci`, `repo-docs`, `repo-prs`). Rules below are
specific to this repo and win on conflict.

Read the AGENTS.md of the folder you work in:

| Folder | What | Details |
|---|---|---|
| `adjustable-laptop-stand/` | Parametric laptop stand: three.js preview, STL export | [AGENTS.md](adjustable-laptop-stand/AGENTS.md) |
| `tools/` | Repo checks, Python uv project | [AGENTS.md](tools/AGENTS.md) |
| `.dagger/` + `.github/` | CI: Dagger checks, GitHub Action | [AGENTS.md](.dagger/AGENTS.md) |
| `docs/<project>/` | Long explanations code comments link to. Hosted as HTML | [build-docs.md](docs/tools/build-docs.md) |
| `docs/changelog/` | One entry per change | [README.md](docs/changelog/README.md) |

## Rules (all folders)
- **Public repo.** Everything pushed is world-readable, history too. No secrets, tokens, keys, private info (emails, addresses, names of others, private URLs, account ids). Check the diff before every commit and push.
- Everything tested, tests in same change, including JS projects (node:test + Playwright). Gate: `dagger check`.
- `.stl .3mf .png .jpg .jpeg .gif .webp` → Git LFS.
- mm, Z up, model on Z = 0. Models are code; never edit STL.
- `docs/<project>/`: `<project>` = the project's top-level folder name (`docs/ci/` = repo CI). Rendered + hosted at `yonatan.besser.dev/yoyo-threedee/docs/<project>/`; the projects page card links there with `?ref=`. Every docs page shows `← Back to <ref>`.
- Real sizes from maker specs, source in `docs/`.
- Remixes: keep author credit + license, originals in `original/`, obey license.
- New project: own folder + README + AGENTS.md (+ `CLAUDE.md` with `@AGENTS.md`), row here + root README, Dagger check. Hosted app → add to `site()` + a card on yonatan.besser.dev Projects tab (`_data/projects.yml` in yoyobesser.github.io).
