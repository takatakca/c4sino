#!/usr/bin/env python3
"""Build and verify the C4SINO Mochahost deployment package.

Usage (from the repository root):
    python3 scripts/build_package.py

Writes dist/c4sino-mochahost.zip and dist/c4sino-mochahost.zip.sha256.

The package is deliberately minimal: the free-play information pages
(French at the root, English under /en/, Spanish under /es/), their
first-party FR/EN/ES + facade scripts, stylesheets, icons/logo and site
metadata. It does NOT ship the arcade, game art, slot video, winners
photos or supabase/. Safety gates stay: no external scripts, no form
outside the paused signup page, no unverified promotional tokens on the
homepages, responsible-gambling link required. Uploading to Mochahost
stays an owner action.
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
    "privacy.html", "terms.html", "fair-play.html",
    "en/index.html", "en/responsible-gambling.html",
    "en/affiliate-disclosure.html", "en/privacy.html", "en/terms.html",
    "es/index.html", "es/privacy.html",
    "css/safety.css", "css/styles.css",
    "js/i18n.js", "js/main.js", "js/wheel.js", "js/celebrate.js",
    "js/config.js", "js/signup.js", "js/landing-v10.js",
    "assets/apple-touch-icon.png", "assets/favicon-32.png",
    "assets/favicon-64.png", "assets/favicon.ico", "assets/logo-mark.png",
]
FORBIDDEN_PREFIXES = ("assets/games", "assets/winners", "assets/video", "supabase", "arcade/")
ALLOWED_SCRIPTS = {"js/i18n.js", "js/main.js", "js/wheel.js", "js/celebrate.js", "js/config.js", "js/signup.js", "js/landing-v10.js"}


def fail(msg):
    print("FAIL:", msg)
    sys.exit(1)


def build():
    landing = open(os.path.join(ROOT, "js/landing-v10.js"), encoding="utf-8").read()
    if any(marker in landing.lower() for marker in ("<form", "c4.notifyemail", "type=\"email\"")):
        fail("landing script reintroduces email capture")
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
                data = z.read(n).decode("utf-8", "replace")
                low = data.lower()
                if "<form" in low and n != "signup.html":
                    fail(f"{n} contains a form outside the paused signup page")
                for src in __import__("re").findall(r'<script[^>]+src="([^"]+)"', data):
                    clean = src.split("?")[0]
                    if clean not in ALLOWED_SCRIPTS:
                        fail(f"{n} loads a non-allowlisted script: {src}")
                if "<script>" in low or "<script " in low and "src=" not in low:
                    fail(f"{n} contains an inline script")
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
