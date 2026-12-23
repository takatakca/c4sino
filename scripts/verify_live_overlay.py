#!/usr/bin/env python3
"""Read-only overlay byte proof. Offline archive validation is mandatory before any HTTP checks."""
from __future__ import annotations

import argparse
import csv
import datetime
import hashlib
import json
from html.parser import HTMLParser
import pathlib
import re
import urllib.request
import urllib.error
import zipfile
import stat
from typing import TextIO

ROOT = pathlib.Path(__file__).resolve().parent.parent
SUMS = ROOT / "dist" / "c4sino-restored-overlay.sha256sums.txt"
ARCHIVE = ROOT / "dist" / "c4sino-restored-overlay.zip"
ARCHIVE_SUM = ROOT / "dist" / "c4sino-restored-overlay.zip.sha256"
PRODUCTION = "https://c4sino.ca"
PUBLIC_ORIGINS = (PRODUCTION, "https://www.c4sino.ca")
ALIASES = {"/": "index.html", "/fr/": "fr/index.html", "/es/": "es/index.html", "/en/": "en/index.html"}

# route -> (marqueurs attendus [tous requis], interdits [aucun toléré])
CHECKS: dict[str, tuple[list[str], list[str]]] = {
    "index.html": (["c4-lang", "c4-help", "css/overlay.css", "C4SINO"], []),
    "signup.html": (["Registration unavailable", "c4-lang", "c4-help"], ["<form", "<input", "<script"]),
    "welcome.html": (["No account has been created", "c4-help"], ["<form", "<input", "<script"]),
    "fr/index.html": (["lang-switch", "help-bubble", "indisponible", "18"], []),
    "es/index.html": (["lang-switch", "help-bubble", "18"], []),
    "es/privacy.html": (["Pierre Lévesque"], []),
    "privacy.html": (["Pierre Lévesque", "Loi 25"], []),
    "en/privacy.html": (["Pierre Lévesque", "Law 25"], []),
    "responsible-gambling.html": (["lang-switch", "help-bubble"], []),
    "en/responsible-gambling.html": (["lang-switch", "help-bubble"], []),
    "terms.html": (["lang-switch"], []),
    "en/terms.html": (["lang-switch"], []),
    "affiliate-disclosure.html": (["lang-switch"], []),
    "en/affiliate-disclosure.html": (["lang-switch"], []),
    "en/index.html": (["url=../index.html"], []),
    "leads.html": (["désactiv"], ["<script"]),
    "css/overlay.css": ([".c4-help"], []),
    "css/safety.css": ([".lang-switch", ".help-bubble"], []),
}

def load_manifest(path: pathlib.Path) -> dict[str, str]:
    expected = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        match = re.fullmatch(r"([0-9a-f]{64})  (.+)", line)
        if not match:
            raise ValueError("malformed manifest entry")
        digest, route = match.groups()
        if route not in CHECKS or route in expected:
            raise ValueError(f"unexpected or duplicate route: {route}")
        expected[route] = digest
    if set(expected) != set(CHECKS) or len(expected) != 18:
        raise ValueError("manifest must contain exactly the 18 expected routes")
    return expected


def check_body(route: str, body: bytes, expected: dict[str, str]) -> list[str]:
    need, forbid = CHECKS[route]
    text = body.decode("utf-8", errors="replace")
    errors = []
    if hashlib.sha256(body).hexdigest() != expected[route]:
        errors.append("SHA-256 mismatch")
    errors.extend(f"missing marker {n!r}" for n in need if n not in text)
    errors.extend(f"forbidden marker {n!r}" for n in forbid if n.lower() in text.lower())
    if "one moment, please" in text.lower() or "checking your browser" in text.lower():
        errors.append("possible anti-bot challenge")
    return errors


def verify_archive(archive: pathlib.Path, checksum: pathlib.Path,
                   manifest: pathlib.Path, source_root: pathlib.Path | None = None) -> dict[str, str]:
    """Verify the exact archive, inventory, bytes, and optionally the 15 source additions."""
    expected = load_manifest(manifest)
    match = re.fullmatch(r"([0-9a-f]{64})  c4sino-restored-overlay\.zip\n?", checksum.read_text(encoding="utf-8"))
    if not match or hashlib.sha256(archive.read_bytes()).hexdigest() != match.group(1):
        raise ValueError("archive SHA-256 mismatch or invalid checksum file")
    with zipfile.ZipFile(archive) as z:
        entries = z.infolist()
        names = [i.filename for i in entries]
        if len(names) != 18 or set(names) != set(CHECKS):
            raise ValueError("ZIP must contain exactly the 18 distinct allowed paths")
        for info in entries:
            mode = stat.S_IFMT(info.external_attr >> 16)
            if info.is_dir() or mode not in (0, stat.S_IFREG) or info.flag_bits & 1:
                raise ValueError(f"invalid ZIP member: {info.filename}")
            if info.file_size > 2_000_000:
                raise ValueError(f"oversized ZIP member: {info.filename}")
            body = z.read(info)
            errors = check_body(info.filename, body, expected)
            if errors:
                raise ValueError(f"{info.filename}: {', '.join(errors)}")
            if source_root is not None and info.filename not in ("index.html", "signup.html", "welcome.html"):
                source = source_root / "restored-additions" / info.filename
                if source.read_bytes() != body:
                    raise ValueError(f"source differs from ZIP: {info.filename}")
    return expected


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        return None


def fetch(url: str) -> tuple[int, bytes]:
    req = urllib.request.Request(url, headers={
        "User-Agent": "c4sino-live-proof/2.0",
        "Accept-Encoding": "identity",
        "Cache-Control": "no-cache",
    })
    try:
        with urllib.request.build_opener(NoRedirect()).open(req, timeout=20) as r:
            if r.geturl() != url or r.headers.get("Content-Encoding", "identity").lower() != "identity":
                return 0, b"unverified response"
            body = r.read(2_000_001)
            # read(n) may return an early EOF without raising. Never label that
            # prefix as a complete response or certify it against the manifest.
            lengths = r.headers.get_all("Content-Length", [])
            if lengths and (len(lengths) != 1 or not re.fullmatch(r"[0-9]+", lengths[0])
                            or int(lengths[0]) != len(body)):
                return 0, b""
            return r.getcode(), body
    except urllib.error.HTTPError as exc:
        return exc.code, b""
    except Exception:
        return 0, b""


class HomeTitle(HTMLParser):
    """Capture only a single public title in head, never arbitrary page content."""
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_head = False
        self.in_title = False
        self.titles = []
        self.parts = []

    def handle_starttag(self, tag, attrs):
        if tag == "head":
            self.in_head = True
        elif tag == "title" and self.in_head:
            self.in_title = True
            self.parts = []

    def handle_endtag(self, tag):
        if tag == "title" and self.in_title:
            self.titles.append(" ".join("".join(self.parts).split()))
            self.in_title = False
        elif tag == "head":
            self.in_head = False
            self.in_title = False

    def handle_data(self, data):
        if self.in_title:
            self.parts.append(data)


def public_title(body: bytes) -> str:
    parser = HomeTitle()
    parser.feed(body.decode("utf-8", errors="replace"))
    parser.close()
    if len(parser.titles) != 1 or not parser.titles[0]:
        return "unavailable"
    # ASCII JSON escapes controls, line breaks and bidi characters; cap the
    # title so it cannot turn arbitrary response data into a long CI log.
    return json.dumps(parser.titles[0][:160], ensure_ascii=True)


BASELINE = ROOT / "docs" / "manifeste" / "C4SINO-fd18bfa3-manifeste-cible.csv"


def previous_hashes(expected: dict[str, str]) -> dict[str, str]:
    """Optional historical evidence, never used for acceptance."""
    try:
        with BASELINE.open(encoding="utf-8-sig", newline="") as source:
            return {
                row["Chemin relatif"]: row["SHA-256 public avant"]
                for row in csv.DictReader(source)
                if row["HTTP avant"] == "200"
                and expected.get(row["Chemin relatif"]) == row["SHA-256 cible"]
                and re.fullmatch(r"[0-9a-f]{64}", row["SHA-256 public avant"] or "")
            }
    except (OSError, UnicodeError, csv.Error, KeyError):
        return {}


def verify_routes(base: str, expected: dict[str, str], getter=None) -> tuple[list[str], int]:
    if len(expected) != 18 or set(expected) != set(CHECKS):
        raise ValueError("incomplete route inventory")
    required = {prefix: prefix[1:] + "index.html" for prefix in ("/", "/fr/", "/es/", "/en/")}
    if ALIASES != required or not set(required.values()) <= expected.keys():
        raise ValueError("expected the four directory aliases and their exact index files")
    if getter is None:
        getter = fetch
    lines = []
    failures = 0
    routes = {"/" + route: route for route in CHECKS}
    routes.update(ALIASES)
    prior = previous_hashes(expected)
    for path, route in routes.items():
        status, body = getter(base + path)
        errors = [f"HTTP {status} (origin not verified)"] if status != 200 else check_body(route, body, expected)
        if len(body) > 2_000_000:
            errors.append("response too large")
        failures += bool(errors)
        # Log metadata only. A non-200 or truncated response cannot establish a
        # complete origin body hash; never report a hash of an empty placeholder.
        status_label = f"HTTP {status}" if status else "HTTP unavailable"
        observed = (hashlib.sha256(body).hexdigest()
                    if status == 200 and len(body) <= 2_000_000 else "unavailable")
        evidence = (f"{status_label}; bytes={len(body)}; "
                    f"sha256={observed}; expected-sha256={expected[route]}")
        if errors and observed != "unavailable":
            if observed == prior.get(route):
                evidence += "; matches prior site (2026-12-16)"
            elif re.search(rb"<title>\s*One moment, please\.\.\.\s*</title>", body[:16384], re.I):
                evidence += "; interstitial title"
        if path == "/":
            title = public_title(body) if status == 200 and len(body) <= 2_000_000 else "unavailable"
            evidence += f"; title={title}"
        lines.append(("FAIL " if errors else "OK   ") + path + " — " + evidence
                     + ("; " + "; ".join(errors) if errors else ""))
    return lines, failures


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser()
    target = ap.add_mutually_exclusive_group()
    target.add_argument("--base", default=PRODUCTION)
    target.add_argument("--both-domains", action="store_true",
                        help="Require 22 exact responses on each of c4sino.ca and www.c4sino.ca.")
    target.add_argument("--archive-only", action="store_true")
    ap.add_argument("--out", type=pathlib.Path, help="Create a new report file without replacing existing evidence.")
    args = ap.parse_args(argv)
    if args.out is None:
        code, report = build_report(args)
    else:
        try:
            # Reserve the destination before making a request. Never truncate an earlier report.
            with args.out.open("x", encoding="utf-8", buffering=1) as output:
                code, report = build_report(args, output=output)
        except OSError as exc:
            print(f"FAIL report: {exc}")
            return 1
    print(report, end="")
    return code


def build_report(args: argparse.Namespace, *, output: TextIO | None = None) -> tuple[int, str]:
    origins = PUBLIC_ORIGINS if args.both_domains else (args.base.rstrip("/"),)
    lines = []

    def record(line: str) -> None:
        lines.append(line)
        if output is not None:
            output.write(line + "\n")

    record(f"Overlay proof — {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    failures = 0
    try:
        if args.both_domains and (len(origins) != 2 or set(origins) != {"https://c4sino.ca", "https://www.c4sino.ca"}):
            raise ValueError("both distinct C4SINO HTTPS origins are required")
        expected = verify_archive(ARCHIVE, ARCHIVE_SUM, SUMS, ROOT)
        record("PASS archive: exact 18 paths, 18 SHA-256, 15 source additions.")
        record(f"ZIP SHA-256 {hashlib.sha256(ARCHIVE.read_bytes()).hexdigest()}")
        if args.archive_only:
            record("OFFLINE ONLY — no production proof.")
        else:
            passed = 0
            for base in origins:
                record(f"Origin {base}")
                routes, failed = verify_routes(base, expected)
                expected_paths = {"/" + route for route in CHECKS} | set(ALIASES)
                # Distinct log lines alone do not prove distinct routes:
                # a duplicate path with different metadata must still fail.
                reported = [re.match(r"^(FAIL |OK   )(/[^ ]*) — ", line) for line in routes]
                if (len(reported) != 22 or any(match is None for match in reported)
                        or {match.group(2) for match in reported} != expected_paths
                        or failed != sum(match.group(1) == "FAIL " for match in reported)):
                    raise ValueError(f"incomplete, duplicate or inconsistent results for {base}")
                for route in routes:
                    record(route)
                failures += failed
                passed += len(routes) - failed
                if failed:
                    record(f"FAIL {base}: {failed}/22 HTTP paths failed.")
                else:
                    scope = "public byte identity" if base in PUBLIC_ORIGINS else "test target only"
                    record(f"PASS {base}: 22/22 paths ({scope}).")
            if args.both_domains:
                record(f"{'FAIL' if failures else 'PASS'} total: {passed}/44 paths.")
            record("Byte comparison only. No legal or full runtime certification.")
    except (OSError, ValueError, RuntimeError, zipfile.BadZipFile, NotImplementedError) as exc:
        failures = 1
        record(f"FAIL preflight: {exc}")
    record(f"Finished UTC {datetime.datetime.now(datetime.timezone.utc).isoformat()}")
    return int(bool(failures)), "\n".join(lines) + "\n"


if __name__ == "__main__":
    raise SystemExit(main())
