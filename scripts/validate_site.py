#!/usr/bin/env python3
"""Small dependency-free validation suite for the C4SINO static safety site."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
EXCLUDED = {".git", "node_modules", "dist"}

class PageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids = set()
        self.links = []
        self.lang = None
        self.title_open = False
        self.title = []
        self.in_title = False
        self.forms = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang")
        if tag == "title":
            self.in_title = True
        if tag == "form":
            self.forms += 1
        if a.get("id"):
            self.ids.add(a["id"])
        if a.get("name"):
            self.ids.add(a["name"])
        for key in ("href", "src"):
            value = a.get(key)
            if value:
                self.links.append(value)
    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
    def handle_data(self, data):
        if self.in_title:
            self.title.append(data)

def fail(message):
    print("FAIL:", message)
    return 1

html_files = []
for path in ROOT.rglob("*.html"):
    if any(part in EXCLUDED for part in path.parts):
        continue
    html_files.append(path)

if not html_files:
    sys.exit(fail("No source HTML files found"))

parsed = {}
errors = []
for page in sorted(html_files):
    parser = PageParser()
    try:
        parser.feed(page.read_text(encoding="utf-8"))
    except Exception as exc:
        errors.append(f"{page.relative_to(ROOT)}: HTML parse error: {exc}")
        continue
    if not parser.lang:
        errors.append(f"{page.relative_to(ROOT)}: missing html lang")
    if not "".join(parser.title).strip():
        errors.append(f"{page.relative_to(ROOT)}: missing title")
    parsed[page] = parser

for page, parser in parsed.items():
    for raw in parser.links:
        parts = urlsplit(raw)
        if parts.scheme or parts.netloc or raw.startswith("//") or raw.startswith("data:"):
            continue
        target_path = parts.path
        if not target_path:
            target = page
        elif target_path.startswith("/"):
            target = ROOT / target_path.lstrip("/")
        else:
            target = (page.parent / target_path).resolve()
        if target.is_dir():
            target = target / "index.html"
        if not target.exists():
            errors.append(f"{page.relative_to(ROOT)}: broken local link {raw}")
            continue
        if parts.fragment and target in parsed:
            if parts.fragment not in parsed[target].ids:
                errors.append(f"{page.relative_to(ROOT)}: missing anchor {raw}")

signup = ROOT / "signup.html"
welcome = ROOT / "welcome.html"
home = ROOT / "index.html"
if signup.exists():
    source = signup.read_text(encoding="utf-8").lower()
    if "<form" in source or "<input" in source:
        errors.append("signup.html must not collect personal information")
    if "registration unavailable" not in source:
        errors.append("signup.html must clearly state registration unavailable")
if welcome.exists():
    source = welcome.read_text(encoding="utf-8").lower()
    if "your c4sino account has been created" in source or "automatically signed up" in source:
        errors.append("welcome.html must not falsely claim account creation")
    if "registration unavailable" not in source:
        errors.append("welcome.html must clearly state registration unavailable")
if home.exists():
    source = home.read_text(encoding="utf-8").lower()
    for phrase in ("welcome bonus", "deposit bonus", "free spins", "jackpot", "million", "spinbtn", "you won", "winner", "80 chances", "deposit match"):
        if phrase in source:
            errors.append(f"index.html contains unverified promotional claim/token: {phrase}")

sitemap = ROOT / "sitemap.xml"
if sitemap.exists():
    try:
        tree = ET.parse(sitemap)
        ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        for loc in tree.findall(".//sm:loc", ns):
            path = urlsplit(loc.text or "").path or "/"
            target = ROOT / (path.lstrip("/") or "index.html")
            if target.is_dir():
                target = target / "index.html"
            if not target.exists():
                errors.append(f"sitemap points to missing file: {loc.text}")
    except ET.ParseError as exc:
        errors.append(f"sitemap.xml invalid XML: {exc}")

if errors:
    for item in errors:
        print("FAIL:", item)
    sys.exit(1)

print(f"PASS: {len(parsed)} HTML pages parsed; local links, anchors, signup safety and sitemap verified.")
