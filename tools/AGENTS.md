# tools

Repo checks in Python. uv project.

```sh
uv sync
uv run pytest            # fails below 100% coverage
uv run build_docs.py ../docs OUT --repo-url https://github.com/YoyoBesser/yoyo-threedee
```

- Scripts: PEP 723 header, run with `uv run`. No bash.
- pytest, 100% line + branch coverage, enforced in `pyproject.toml`. No coverage excludes.
- `build_docs.py` (`docs/tools/build-docs.md`): `docs/<project>/*.md` → HTML for Pages. Dagger `docsSite()`. Every page needs the `← Back to` link (`?ref=`, kept across docs links).
- `npm test`: browser tests (`tests/*.test.mjs`) of tool output. `playwright` version = Dagger Playwright image tag.
- CI: the shared `Conventions.pythonProjects` check runs uv sync, ruff and pytest here. Git LFS is checked by the shared `Conventions.gitLfs`.
- New tool → tests in `tests/`.
