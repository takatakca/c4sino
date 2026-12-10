#!/usr/bin/env python3
"""Build and verify the C4SINO Mochahost deployment package.

Usage (from the repository root):
    python3 scripts/build_package.py

Writes dist/c4sino-mochahost.zip and dist/c4sino-mochahost.zip.sha256.

The package is deliberately minimal: only the information-only pages
(French at the root, English under /en/, Spanish under /es/), the stylesheet, the icons /
logo they reference, and the site metadata. It does NOT ship the legacy
funnel (js/, wheel, sign-up scripts, game art, slot video, winners photos,
supabase/). Uploading to Mochahost stays an owner action.
"""
import hashlib
import os
import sys
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "dist", "c4sino-mochahost.zip")

FILES = [
    ".nojekyll", "CNAME", "robots.txt", "sitemap.xml",
    "index.html", "signup.html", "welcome.html", "leads.html",
    "responsible-gambling.html", "affiliate-disclosure.html",
    "privacy.html", "terms.html",
    "en/index.html", "en/responsible-gambling.html",
    "en/affiliate-disclosure.html", "en/privacy.html", "en/terms.html",
    "es/index.html", "es/privacy.html",
    "css/safety.css",
    "assets/apple-touch-icon.png", "assets/favicon-32.png",
    "assets/favicon-64.png", "assets/favicon.ico", "assets/logo-mark.png",
]
FORBIDDEN_PREFIXES = ("js/", "assets/games", "assets/winners", "assets/video", "supabase")


def fail(msg):
    print("FAIL:", msg)
    sys.exit(1)


def build():
    missing = [f for f in FILES if not os.path.isfile(os.path.join(ROOT, f))]
    if missing:
        fail(f"missing source files: {missing}")
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    if os.path.exists(OUT):
        os.remove(OUT)
    with zipfile.ZipFile(OUT, "w") as z:
        for f in sorted(FILES):
            info = zipfile.ZipInfo(f, date_time=(2026, 1, 1, 0, 0, 0))  # reproducible
            # Stored entries keep bytes identical across zlib implementations.
            info.create_system = 3
            info.external_attr = 0o644 << 16
            with open(os.path.join(ROOT, f), "rb") as fh:
                z.writestr(info, fh.read())


def verify():
    with zipfile.ZipFile(OUT) as z:
        if z.testzip() is not None:
            fail("zip integrity")
        names = set(z.namelist())
        if names != set(FILES):
            fail(f"unexpected contents: {sorted(names ^ set(FILES))}")
        for n in names:
            if n.startswith(FORBIDDEN_PREFIXES) or "winners-room" in n:
                fail(f"forbidden entry {n}")
            if n.endswith(".html"):
                data = z.read(n).lower()
                if b"<form" in data or b"<script" in data:
                    fail(f"{n} contains a form or script")
        for home in ("index.html", "en/index.html"):
            text = z.read(home).decode("utf-8").lower()
            for bad in ("spinbtn", "free spins", "jackpot", "million"):
                if bad in text:
                    fail(f"{home} contains '{bad}'")
            if "responsible-gambling.html" not in text:
                fail(f"{home} lacks the responsible-gambling link")
    digest = hashlib.sha256(open(OUT, "rb").read()).hexdigest()
    with open(OUT + ".sha256", "w") as fh:
        fh.write(f"{digest}  {os.path.basename(OUT)}\n")
    print(f"PASS: {len(names)} entries, {os.path.getsize(OUT)} bytes, sha256 {digest}")


if __name__ == "__main__":
    build()
    verify()
