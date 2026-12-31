// CI for this repo: every project's full test suite, run in a container.
// `dagger check` runs it locally and in GitHub Actions, the same way.
import { dag as core, Workspace, Directory, Container } from "@dagger.io/core"
import { object, func, check } from "@dagger.io/module"

// Node, plus Chromium for the preview-page tests. The tag must match the
// `playwright` version in each project's package.json.
const PLAYWRIGHT_IMAGE = "mcr.microsoft.com/playwright:v1.66.1-noble"

@object()
export class Ci {
  source: Directory

  constructor(ws: Workspace) {
    this.source = ws.directory("/", {
      exclude: ["**/node_modules", "**/.git", "**/.dagger", "**/*.gcode", "**/.DS_Store"],
    })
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
