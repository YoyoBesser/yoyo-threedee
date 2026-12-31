# tools

Repo checks in Python. uv project.

```sh
uv sync
uv run pytest            # fails below 100% coverage
uv run check_lfs.py ..   # repo path
```

- Scripts: PEP 723 header, run with `uv run`. No bash.
- pytest, 100% line + branch coverage, enforced in `pyproject.toml`. No coverage excludes.
- `check_lfs.py` (`docs/tools/check-lfs.md`): fails if a committed model/image isn't an LFS pointer. Reads git index only (needs git, not git-lfs). New binary type → `LFS_SUFFIXES` + `.gitattributes`. Fix miss: `git add --renormalize .`.
- New tool → tests in `tests/`, then a Dagger check if CI should run it.
