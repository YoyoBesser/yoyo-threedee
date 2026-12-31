#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.13"
# dependencies = []
# ///
"""Fail if any committed (or staged) 3D model or image is not stored in Git LFS.

Reads the git index, so it needs git but not git-lfs:
    uv run tools/check_lfs.py [REPO]
"""

from __future__ import annotations

import subprocess
import sys
from pathlib import Path

LFS_SUFFIXES = {".stl", ".3mf", ".png", ".jpg", ".jpeg", ".gif", ".webp"}
POINTER_PREFIX = b"version https://git-lfs"


def git(repo: Path, *args: str, stdin: bytes | None = None) -> bytes:
    return subprocess.run(
        ["git", "-C", str(repo), *args], input=stdin, capture_output=True, check=True
    ).stdout


def tracked_assets(repo: Path) -> list[tuple[str, str]]:
    """(blob id, path) of every model or image in the index."""
    out = []
    for entry in git(repo, "ls-files", "-s", "-z").split(b"\0"):
        if not entry:
            continue
        meta, path = entry.decode().split("\t", 1)
        blob = meta.split()[1]
        if Path(path).suffix.lower() in LFS_SUFFIXES:
            out.append((blob, path))
    return out


def not_in_lfs(repo: Path) -> list[str]:
    """Paths of models and images whose index blob is not an LFS pointer."""
    return [
        path
        for blob, path in tracked_assets(repo)
        if not git(repo, "cat-file", "blob", blob).startswith(POINTER_PREFIX)
    ]


def main(argv: list[str]) -> int:
    repo = Path(argv[0]) if argv else Path.cwd()
    bad = not_in_lfs(repo)
    for path in bad:
        print(f"NOT IN LFS: {path}")
    if bad:
        print(
            "Some models or images are not in Git LFS. "
            "Check .gitattributes, then run: git add --renormalize .",
            file=sys.stderr,
        )
        return 1
    print(f"All {len(tracked_assets(repo))} models and images are in Git LFS.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv[1:]))
