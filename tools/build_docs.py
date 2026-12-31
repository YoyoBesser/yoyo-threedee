#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.13"
# dependencies = ["markdown>=3.7"]
# ///
"""Render docs/<project>/*.md to HTML for Pages: docs/tools/build-docs.md"""

from __future__ import annotations

import argparse
import html
import os
import re
import sys
from pathlib import Path

import markdown

LINK = re.compile(r'href="([^"#:]+)(#[^"]*)?"')
PAGE = """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>
body {{ font: 16px/1.6 system-ui, sans-serif; max-width: 46rem; margin: 2rem auto; padding: 0 1rem; color: #ddd; background: #1b1b1e; }}
a {{ color: #7cb7ff; }} code {{ background: #2a2a2e; padding: .1em .3em; border-radius: 4px; }}
pre {{ background: #2a2a2e; padding: 1em; overflow-x: auto; }} pre code {{ padding: 0; }}
nav {{ font-size: .9em; margin-bottom: 1.5rem; display: flex; gap: 1.5rem; flex-wrap: wrap; }}
</style></head>
<body><nav><a id="back" href="{back}">← Back to {back_label}</a><a href="index.html">{project} docs</a></nav>
{body}
<script>
// Back link from ?ref=, kept on links between docs pages: docs/tools/build-docs.md#back-link
(() => {{
  let ref;
  try {{ ref = new URL(new URLSearchParams(location.search).get("ref")); }} catch {{ return; }}
  if (!/^https?:$/.test(ref.protocol)) return;
  const back = document.getElementById("back");
  back.href = ref.href;
  back.textContent = "← Back to " + ref.host + ref.pathname;
  for (const a of document.querySelectorAll("a[href]")) {{
    const href = a.getAttribute("href");
    if (a === back || href.startsWith("#") || /^[a-z]+:/i.test(href)) continue;
    const url = new URL(href, location.href);
    url.searchParams.set("ref", ref.href);
    a.href = url.href;
  }}
}})();
</script>
</body></html>
"""
DEFAULT_BACK = "https://yonatan.besser.dev/projects/"


def title_of(text: str, fallback: str) -> str:
    for line in text.splitlines():
        if line.startswith("# "):
            return line[2:].strip()
    return fallback


def fix_links(body: str, page: Path, docs: Path, repo_url: str) -> str:
    """.md inside docs → .html; other relative links → file on GitHub."""

    def sub(m: re.Match[str]) -> str:
        target = (page.parent / m.group(1)).resolve()
        anchor = m.group(2) or ""
        if target.is_relative_to(docs) and target.suffix == ".md":
            rel = Path(os.path.relpath(target, page.parent)).with_suffix(".html")
            return f'href="{rel.as_posix()}{anchor}"'
        rel = target.relative_to(docs.parent).as_posix()
        return f'href="{repo_url}/blob/main/{rel}{anchor}"'

    return LINK.sub(sub, body)


def page_html(title: str, project: str, body: str, back: str) -> str:
    label = re.sub(r"^https?://", "", back)
    return PAGE.format(
        title=html.escape(title),
        project=html.escape(project),
        body=body,
        back=html.escape(back),
        back_label=html.escape(label),
    )


def render(
    page: Path, docs: Path, repo_url: str, back: str = DEFAULT_BACK
) -> tuple[str, str]:
    text = page.read_text()
    title = title_of(text, page.stem)
    body = markdown.markdown(text, extensions=["toc", "fenced_code", "tables"])
    body = fix_links(body, page, docs, repo_url)
    project = page.parent.relative_to(docs).parts[0]
    return title, page_html(title, project, body, back)


def build(docs: Path, out: Path, repo_url: str, back: str = DEFAULT_BACK) -> list[Path]:
    docs = docs.resolve()
    written = []
    for project in sorted(p for p in docs.iterdir() if p.is_dir()):
        items = []
        for page in sorted(project.rglob("*.md")):
            title, doc = render(page, docs, repo_url, back)
            dest = out / page.relative_to(docs).with_suffix(".html")
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.write_text(doc)
            written.append(dest)
            link = page.relative_to(project).with_suffix(".html").as_posix()
            items.append(f'<li><a href="{link}">{html.escape(title)}</a></li>')
        index = out / project.name / "index.html"
        index.parent.mkdir(parents=True, exist_ok=True)
        body = (
            f"<h1>{html.escape(project.name)}</h1>\n<ul>\n"
            + "\n".join(items)
            + "\n</ul>"
        )
        index.write_text(page_html(f"{project.name} docs", project.name, body, back))
        written.append(index)
    return written


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("docs", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument(
        "--repo-url", required=True, help="e.g. https://github.com/owner/repo"
    )
    ap.add_argument(
        "--back", default=DEFAULT_BACK, help="back link when the page has no ?ref="
    )
    args = ap.parse_args(argv)
    written = build(args.docs, args.out, args.repo_url.rstrip("/"), args.back)
    print(f"Wrote {len(written)} pages to {args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
