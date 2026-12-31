// Repo CI checks for `dagger check`: docs/ci/dagger.md#flow
import { dag as core, Workspace, Directory, Container } from "@dagger.io/core"
import { object, func, check } from "@dagger.io/module"

// Tag = `playwright` npm version: docs/ci/dagger.md#images
const PLAYWRIGHT_IMAGE = "mcr.microsoft.com/playwright:v1.66.1-noble"
const UV_IMAGE = "ghcr.io/astral-sh/uv:0.14.0-python3.13-trixie"

// Files the laptop stand page loads (index.html importmap): docs/ci/pages.md#site
const STAND_FILES = [
  "index.html", "LICENSE.md", "src/**", "original/supportx4.stl",
  "node_modules/three/build/three.module.js", "node_modules/three/build/three.core.js",
  "node_modules/three/examples/jsm/**", "node_modules/three/LICENSE",
  "node_modules/manifold-3d/manifold.js", "node_modules/manifold-3d/manifold.wasm", "node_modules/manifold-3d/LICENSE",
]
const REPO_URL = "https://github.com/YoyoBesser/yoyo-threedee"
const REDIRECT = `<!DOCTYPE html>
<meta charset="utf-8"><title>Yoyo's 3D printing projects</title>
<meta http-equiv="refresh" content="0; url=adjustable-laptop-stand/">
<a href="adjustable-laptop-stand/">Laptop stand maker</a>
`

@object()
export class Ci {
  source: Directory
  /** Repo .git, for checks on what is committed: docs/ci/dagger.md#git-index */
  git: Directory

  constructor(ws: Workspace) {
    this.source = ws.directory("/", {
      exclude: ["**/node_modules", "**/.git", "**/.dagger", "**/.venv", "**/*.gcode", "**/.DS_Store"],
    })
    this.git = ws.directory("/.git")
  }

  /** tools/ with its locked Python packages installed. */
  @func()
  tools(): Container {
    return core
      .container()
      .from(UV_IMAGE)
      .withMountedCache("/root/.cache/uv", core.cacheVolume("uv"))
      .withEnvVariable("UV_LINK_MODE", "copy")
      .withDirectory("/src/tools", this.source.directory("tools"))
      .withWorkdir("/src/tools")
      .withExec(["uv", "sync", "--locked"])
  }

  /** tools/: pytest, with 100% line and branch coverage required. */
  @func()
  @check()
  async toolsTests(): Promise<void> {
    await this.tools().withExec(["uv", "run", "pytest"]).sync()
  }

  /** Every committed 3D model and image is stored in Git LFS. */
  @func()
  @check()
  async gitLfs(): Promise<void> {
    await this.tools()
      .withDirectory("/src/.git", this.git)
      .withExec(["git", "config", "--global", "--add", "safe.directory", "*"])
      .withExec(["uv", "run", "check_lfs.py", "/src"])
      .sync()
  }

  /** A Node project's folder with its locked packages installed. */
  @func()
  nodeProject(path: string): Container {
    return core
      .container()
      .from(PLAYWRIGHT_IMAGE)
      .withMountedCache("/root/.npm", core.cacheVolume("npm"))
      .withDirectory(`/src/${path}`, this.source.directory(path))
      .withWorkdir(`/src/${path}`)
      .withExec(["npm", "ci", "--no-audit", "--no-fund"])
  }

  /** docs/<project>/*.md rendered to HTML: docs/tools/build-docs.md */
  @func()
  docsSite(): Directory {
    return this.tools()
      .withDirectory("/src/docs", this.source.directory("docs"))
      .withExec(["uv", "run", "build_docs.py", "/src/docs", "/out", "--repo-url", REPO_URL])
      .directory("/out")
  }

  /** Docs back link (?ref=) in Chromium, on the rendered docs. docs/tools/build-docs.md#back-link */
  @func()
  @check()
  async docsBackLink(): Promise<void> {
    await this.nodeProject("tools")
      .withDirectory("/site", this.docsSite())
      .withEnvVariable("DOCS_SITE", "/site")
      .withExec(["node", "--test", "tests/back_link.test.mjs"])
      .sync()
  }

  /** GitHub Pages site: each project at <project>/, its docs at docs/<project>/. docs/ci/pages.md#site */
  @func()
  site(): Directory {
    const stand = this.nodeProject("adjustable-laptop-stand").directory(".")
    return core
      .directory()
      .withDirectory("adjustable-laptop-stand", stand, { include: STAND_FILES })
      .withFile("adjustable-laptop-stand/preview.png", this.source.file("adjustable-laptop-stand/stl/preview.png"))
      .withDirectory("docs", this.docsSite())
      .withNewFile("index.html", REDIRECT)
  }

  /** Built site: preview-page tests run against it, not the source folder. */
  @func()
  @check()
  async siteTest(): Promise<void> {
    await this.nodeProject("adjustable-laptop-stand")
      .withDirectory("/site", this.site())
      .withEnvVariable("STAND_ROOT", "/site/adjustable-laptop-stand")
      .withExec(["node", "--test", "test/page.test.mjs"])
      .sync()
  }

  /** adjustable-laptop-stand: geometry, CLI and preview-page tests (npm test). */
  @func()
  @check()
  async laptopStand(): Promise<void> {
    await this.nodeProject("adjustable-laptop-stand")
      .withExec(["npm", "test"])
      .sync()
  }
}
