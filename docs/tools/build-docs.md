# build_docs.py

Code: `tools/build_docs.py`. Run: `uv run build_docs.py ../docs OUT --repo-url https://github.com/YoyoBesser/yoyo-threedee`.

## How it works
- Each `docs/<project>/` folder → `OUT/<project>/`: one `.html` per `.md`, plus `index.html` listing the pages by their `# ` title.
- Heading ids match GitHub's anchors (`## Peg pairs` → `#peg-pairs`), so code-comment links like `geometry.md#tracks` work on both.
- Links to `.md` inside `docs/` → `.html`. Other relative links (code, AGENTS.md) → the file on GitHub `main`. Absolute URLs untouched.
- Files at the top of `docs/` are skipped; only project folders render.
