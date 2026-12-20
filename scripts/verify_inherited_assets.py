#!/usr/bin/env python3
"""Read-only evidence for the five inherited icons/logo outside the overlay ZIP."""
from __future__ import annotations

import argparse
import datetime
import hashlib
from pathlib import Path
from typing import TextIO

import verify_live_overlay as live

ASSETS = (
    "assets/apple-touch-icon.png",
    "assets/favicon-32.png",
    "assets/favicon-64.png",
    "assets/favicon.ico",
    "assets/logo-mark.png",
)
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
ICO_MAGIC = b"\x00\x00\x01\x00"
MAX_BYTES = 2_000_000


def signature_ok(name: str, body: bytes) -> bool:
    magic = PNG_MAGIC if name.endswith(".png") else ICO_MAGIC
    return len(body) > len(magic) and body.startswith(magic)


def references(root: Path) -> dict[str, bytes]:
    expected = {}
    for name in ASSETS:
        path = root / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"missing regular repository asset: {name}")
        if path.stat().st_size > MAX_BYTES:
            raise ValueError(f"oversized repository asset: {name}")
        body = path.read_bytes()
        if not signature_ok(name, body):
            raise ValueError(f"invalid repository asset signature: {name}")
        expected[name] = body
    return expected


def report(root: Path, getter=None, *, output: TextIO | None = None) -> tuple[int, str]:
    """Compare exact bytes with this checkout; no claim about browser decoding."""
    getter = getter or live.fetch
    lines = []

    def record(line: str) -> None:
        lines.append(line)
        if output is not None:
            output.write(line + "\n")

    record(f"Inherited asset proof — {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    failed = 0
    try:
        origins = live.PUBLIC_ORIGINS
        if len(origins) != 2 or set(origins) != {"https://c4sino.ca", "https://www.c4sino.ca"}:
            raise ValueError("expected both distinct HTTPS origins")
        expected = references(root)
        if len(expected) != 5 or set(expected) != set(ASSETS):
            raise ValueError("incomplete inherited asset inventory")
        for base in origins:
            for name, wanted in expected.items():
                status, body = getter(f"{base}/{name}")
                complete = status == 200 and len(body) <= MAX_BYTES
                digest = hashlib.sha256(body).hexdigest() if complete else "unavailable"
                target = hashlib.sha256(wanted).hexdigest()
                problems = []
                if not complete:
                    problems.append("response unavailable or oversized")
                else:
                    if not signature_ok(name, body):
                        problems.append("invalid image signature")
                        # Record a fixed diagnostic only, never the remote page or its title.
                        prefix = body[:256].lstrip().lower()
                        if prefix.startswith((b"<!doctype html", b"<html")):
                            problems.append("HTML instead of image")
                    if body != wanted:
                        problems.append("repository bytes differ")
                failed += bool(problems)
                label = str(status) if status else "unavailable"
                record(f"{'FAIL' if problems else 'OK'} asset {base}/{name} — HTTP {label}; "
                       f"bytes={len(body)}; sha256={digest}; expected-sha256={target}"
                       + ("; " + "; ".join(problems) if problems else ""))
        record(f"{'FAIL' if failed else 'PASS'} inherited assets: {10 - failed}/10 exact repository matches.")
        record("Separate from the 44 overlay paths. No browser decoding, media-type or legal certification.")
    except (OSError, ValueError) as exc:
        failed = 1
        record(f"FAIL preflight: {exc}")
    record(f"Finished UTC {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    return int(bool(failed)), "\n".join(lines) + "\n"


def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args(argv)
    if args.out is None:
        code, result = report(live.ROOT)
    else:
        try:
            with args.out.open("x", encoding="utf-8", buffering=1) as output:
                code, result = report(live.ROOT, output=output)
        except OSError as exc:
            print(f"FAIL report: {exc}")
            return 1
    print(result, end="")
    return code


if __name__ == "__main__":
    raise SystemExit(main())
