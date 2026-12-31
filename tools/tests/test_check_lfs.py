import runpy
import subprocess
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import check_lfs  # noqa: E402

POINTER = b"version https://git-lfs.github.com/spec/v1\noid sha256:" + b"0" * 64 + b"\nsize 3\n"


def run(repo: Path, *args: str) -> None:
    subprocess.run(["git", "-C", str(repo), *args], check=True, capture_output=True)


@pytest.fixture
def repo(tmp_path: Path) -> Path:
    run(tmp_path, "init", "-q")
    (tmp_path / "README.md").write_text("hi\n")  # not an asset: ignored
    run(tmp_path, "add", "README.md")
    return tmp_path


def add(repo: Path, name: str, data: bytes) -> None:
    path = repo / name
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(data)
    run(repo, "add", name)


def test_pointers_pass(repo, capsys):
    add(repo, "stl/part.stl", POINTER)
    add(repo, "img/Shot.PNG", POINTER)  # suffix match ignores case
    assert check_lfs.main([str(repo)]) == 0
    assert "All 2 models and images are in Git LFS." in capsys.readouterr().out


def test_raw_files_fail(repo, capsys):
    add(repo, "ok.stl", POINTER)
    add(repo, "raw.stl", b"solid x\nendsolid x\n")
    add(repo, "photo.jpg", b"\xff\xd8\xff")
    assert check_lfs.main([str(repo)]) == 1
    out, err = capsys.readouterr()
    assert "NOT IN LFS: raw.stl" in out and "NOT IN LFS: photo.jpg" in out
    assert "ok.stl" not in out
    assert "git add --renormalize" in err


def test_non_assets_are_ignored(repo):
    add(repo, "notes.txt", b"plain")
    assert check_lfs.tracked_assets(repo) == []
    assert check_lfs.main([str(repo)]) == 0


def test_defaults_to_current_directory(repo, monkeypatch):
    add(repo, "a.webp", b"RIFF")
    monkeypatch.chdir(repo)
    assert check_lfs.main([]) == 1


def test_runs_as_a_script(repo, monkeypatch):
    add(repo, "a.3mf", POINTER)
    monkeypatch.setattr(sys, "argv", ["check_lfs.py", str(repo)])
    with pytest.raises(SystemExit) as exit_:
        runpy.run_path(str(Path(check_lfs.__file__)), run_name="__main__")
    assert exit_.value.code == 0
