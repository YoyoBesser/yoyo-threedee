import runpy
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import build_docs

REPO = "https://github.com/o/r"


@pytest.fixture
def docs(tmp_path: Path) -> Path:
    d = tmp_path / "repo" / "docs"
    (d / "proj").mkdir(parents=True)
    (d / "other").mkdir()
    (d / "README.md").write_text("not a project\n")  # file at top: skipped
    (d / "proj" / "a.md").write_text(
        "# Alpha <page>\n\n## Peg pairs\n\n"
        "[b](b.md#x) [b2](b.md) [o](../other/c.md) [img](pic.png) "
        "[agents](../../AGENTS.md#rules) [web](https://example.com/x.md) [here](#peg-pairs)\n"
    )
    (d / "proj" / "b.md").write_text("no heading\n\n```sh\nls\n```\n")
    (d / "other" / "c.md").write_text("# C\n")
    return d


def test_build_writes_pages_and_indexes(docs: Path, tmp_path: Path) -> None:
    out = tmp_path / "out"
    written = build_docs.build(docs, out, REPO)
    names = sorted(p.relative_to(out).as_posix() for p in written)
    assert names == [
        "other/c.html",
        "other/index.html",
        "proj/a.html",
        "proj/b.html",
        "proj/index.html",
    ]
    a = (out / "proj" / "a.html").read_text()
    assert "<title>Alpha &lt;page&gt;</title>" in a
    assert '<h2 id="peg-pairs">' in a
    assert 'href="b.html#x"' in a and 'href="b.html"' in a
    assert 'href="../other/c.html"' in a
    assert f'href="{REPO}/blob/main/docs/proj/pic.png"' in a
    assert f'href="{REPO}/blob/main/AGENTS.md#rules"' in a
    assert 'href="https://example.com/x.md"' in a
    assert 'href="#peg-pairs"' in a
    assert "<title>b</title>" in (out / "proj" / "b.html").read_text()
    assert (
        '<a id="back" href="https://yonatan.besser.dev/projects/">← Back to yonatan.besser.dev/projects/</a>'
        in a
    )
    assert 'searchParams.set("ref"' in a
    index = (out / "proj" / "index.html").read_text()
    assert '<li><a href="a.html">Alpha &lt;page&gt;</a></li>' in index
    assert '<li><a href="b.html">b</a></li>' in index


def test_main(docs: Path, tmp_path: Path, capsys: pytest.CaptureFixture[str]) -> None:
    assert (
        build_docs.main(
            [
                str(docs),
                str(tmp_path / "out"),
                "--repo-url",
                REPO + "/",
                "--back",
                "http://x.test/home/",
            ]
        )
        == 0
    )
    assert "Wrote 5 pages" in capsys.readouterr().out
    a = (tmp_path / "out" / "proj" / "a.html").read_text()
    assert f"{REPO}/blob/main/AGENTS.md" in a
    assert '<a id="back" href="http://x.test/home/">← Back to x.test/home/</a>' in a
    assert (
        'href="http://x.test/home/"'
        in (tmp_path / "out" / "proj" / "index.html").read_text()
    )


def test_script_entry(
    docs: Path, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(
        sys,
        "argv",
        ["build_docs.py", str(docs), str(tmp_path / "out"), "--repo-url", REPO],
    )
    with pytest.raises(SystemExit) as exit_:
        runpy.run_path(str(Path(build_docs.__file__)), run_name="__main__")
    assert exit_.value.code == 0
