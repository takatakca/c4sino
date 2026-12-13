#!/usr/bin/env python3
"""Compare an offline copy with the reviewed C4SINO manifest. No network or writes."""
import argparse
import csv
import hashlib
import io
import re
import zipfile
from pathlib import Path
import stat

import verify_live_overlay as overlay

# Original CSV export (UTF-8 BOM, CRLF). Re-review both sides for a new candidate.
MANIFEST_SHA256 = "b7301a484150fdd3e435f376e09b87a71ddb5a598318facb9cdd579f5de5f6f1"
ADDITIONS = {"css/overlay.css", "es/index.html", "es/privacy.html", "fr/index.html"}


def read_manifest(path: Path) -> tuple[dict[str, str | None], dict[str, str]]:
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
        if name in before:
            raise ValueError(f"Duplicate CSV path: {name}")
        if name not in expected or row["SHA-256 ZIP"] != digest or row["SHA-256 cible"] != expected[name]:
            raise ValueError(f"Candidate differs from CSV: {name}")
        status, original = row["HTTP avant"], row["SHA-256 public avant"]
        if name in ADDITIONS:
            if status != "404" or original != "":
                raise ValueError(f"Invalid planned addition: {name}")
            before[name] = None
        elif status == "200" and re.fullmatch(r"[0-9a-f]{64}", original or ""):
            before[name] = original
        else:
            raise ValueError(f"Invalid original: {name}")
    if before.keys() != expected.keys():
        raise ValueError("Incomplete baseline")
    return before, expected


def read_baseline(path: Path) -> dict[str, str | None]:
    return read_manifest(path)[0]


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


def differences(root: Path, inventory: dict[str, str | None], label: str = "original") -> list[str]:
    if root.is_symlink() or not root.is_dir():
        raise ValueError("Expected a local directory containing the restored site")
    problems = []
    for name, expected in inventory.items():
        path = local_file(root, name)
        if expected is None:
            if path is not None:
                problems.append(f"{name}: planned addition already exists")
        elif path is None:
            problems.append(f"{name}: missing {label}")
        else:
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
                    problems.append(f"{name}: different {label}")
    return problems


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--copy", type=Path, required=True)
    parser.add_argument("--csv", type=Path, required=True)
    parser.add_argument("--expect", choices=("baseline", "candidate"), default="baseline",
                        help="Check the original copy (default) or all 18 corrected files.")
    args = parser.parse_args(argv)
    try:
        baseline, candidate = read_manifest(args.csv)
        if args.expect == "candidate":
            problems = differences(args.copy, candidate, "candidate file")
        else:
            problems = differences(args.copy, baseline)
    except (OSError, ValueError, RuntimeError, KeyError, csv.Error, zipfile.BadZipFile) as error:
        print(f"STOP: {error}")
        return 1
    if problems:
        for problem in problems:
            print(f"STOP: {problem}")
        return 1
    if args.expect == "candidate":
        print("PASS offline candidate: 18 matching files. Do not overwrite. No production proof.")
    else:
        print("PASS offline baseline: 14 matching originals, 4 paths absent. Publication still requires approval.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
