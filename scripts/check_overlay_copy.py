#!/usr/bin/env python3
"""Compare an offline copy with the reviewed C4SINO manifest. No network or writes."""
import argparse
import csv
import hashlib
import io
import zipfile
from pathlib import Path
import stat

import verify_live_overlay as overlay

# Original CSV export (UTF-8 BOM, CRLF). Re-review both sides for a new candidate.
MANIFEST_SHA256 = "b7301a484150fdd3e435f376e09b87a71ddb5a598318facb9cdd579f5de5f6f1"


def read_baseline(path: Path) -> dict[str, str | None]:
    # Drive text exports may normalize line endings or strip the BOM.
    text = path.read_text(encoding="utf-8-sig")
    data = text.replace("\n", "\r\n").encode("utf-8-sig")
    if hashlib.sha256(data).hexdigest() != MANIFEST_SHA256:
        raise ValueError("Unexpected CSV. Use the original 35ddbee3 export.")
    expected = overlay.verify_archive(overlay.ARCHIVE, overlay.ARCHIVE_SUM, overlay.SUMS, overlay.ROOT)
    digest = hashlib.sha256(overlay.ARCHIVE.read_bytes()).hexdigest()
    before = {}
    for row in csv.DictReader(io.StringIO(text)):
        name = row["Chemin relatif"]
        if row["SHA-256 ZIP"] != digest or row["SHA-256 cible"] != expected.get(name):
            raise ValueError(f"Candidate differs from CSV: {name}")
        before[name] = row["SHA-256 public avant"] if row["HTTP avant"] == "200" else None
    if before.keys() != expected.keys():
        raise ValueError("Incomplete baseline")
    return before


def local_file(root: Path, name: str) -> Path | None:
    path = root
    for part in Path(name).parts:
        path = path / part
        try:
            mode = path.lstat().st_mode
        except FileNotFoundError:
            return None
        if stat.S_ISLNK(mode):
            raise ValueError(f"Symbolic link in copy: {name}")
    if not stat.S_ISREG(mode):
        raise ValueError(f"Expected regular file: {name}")
    return path


def differences(root: Path, baseline: dict[str, str | None]) -> list[str]:
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Expected a local directory containing the restored site")
    problems = []
    for name, expected in baseline.items():
        path = local_file(root, name)
        if expected is None:
            if path is not None:
                problems.append(f"{name}: planned addition already exists")
        elif path is None:
            problems.append(f"{name}: missing original")
        else:
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
                    problems.append(f"{name}: different original")
    return problems


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--copy", type=Path, required=True)
    parser.add_argument("--csv", type=Path, required=True)
    args = parser.parse_args()
    try:
        baseline = read_baseline(args.csv)
        problems = differences(args.copy, baseline)
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile) as error:
        print(f"STOP: {error}")
        return 1
    if problems:
        for problem in problems:
            print(f"STOP: {problem}")
        return 1
    print("PASS offline baseline: 14 matching originals, 4 paths absent. Publication still requires approval.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
