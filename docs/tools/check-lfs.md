# check_lfs.py

Code: `tools/check_lfs.py`. Run: `uv run tools/check_lfs.py [REPO]`.

## How it works
Reads the git index (`git ls-files -s`), so it covers staged files too. For each model/image (`LFS_SUFFIXES`, case-insensitive) checks the blob starts with `version https://git-lfs`. Needs git, not git-lfs. Exit 1 + list on any miss.
