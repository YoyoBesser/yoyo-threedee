# build_docs.py

Code: `tools/build_docs.py`. Run: `uv run build_docs.py ../docs OUT --repo-url https://github.com/YoyoBesser/yoyo-threedee`.

## How it works
- Each `docs/<project>/` folder → `OUT/<project>/`: one `.html` per `.md`, plus `index.html` listing the pages by their `# ` title.
- Heading ids match GitHub's anchors (`## Peg pairs` → `#peg-pairs`), so code-comment links like `geometry.md#tracks` work on both.
- Links to `.md` inside `docs/` → `.html`. Other relative links (code, AGENTS.md) → the file on GitHub `main`. Absolute URLs untouched.
- Files at the top of `docs/` are skipped; only project folders render.

## Back link
- Every page has `← Back to <url>` (`#back`). Default: `--back`, `https://yonatan.besser.dev/projects/`.
- `?ref=<url>` overrides it (http/https only; anything else ignored). The Projects tab docs pill passes its own URL.
- The script adds the same `?ref=` to every relative link, so it survives moving between docs pages. External links and `#anchors` unchanged.
- Tests: pytest for the HTML, `tests/back_link.test.mjs` (Playwright, Dagger check `docsBackLink`) for the script.
