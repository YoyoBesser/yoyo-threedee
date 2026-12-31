// CI for this repo: every project's full test suite, run in a container.
// `dagger check` runs it locally and in GitHub Actions, the same way.
import { dag as core, Workspace, Directory, Container } from "@dagger.io/core"
import { object, func, check } from "@dagger.io/module"

// Node, plus Chromium for the preview-page tests. The tag must match the
// `playwright` version in each project's package.json.
const PLAYWRIGHT_IMAGE = "mcr.microsoft.com/playwright:v1.66.1-noble"
// uv with Python and git, for the Python tools in tools/.
const UV_IMAGE = "ghcr.io/astral-sh/uv:0.14.0-python3.13-trixie"

@object()
export class Ci {
  source: Directory
  /** The repo's git index and objects (no working files), for checks on what is committed. */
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

  /** adjustable-laptop-stand: geometry, CLI and preview-page tests (npm test). */
  @func()
  @check()
  async laptopStand(): Promise<void> {
    await this.nodeProject("adjustable-laptop-stand")
      .withExec(["npm", "test"])
      .sync()
  }
}
