#!/usr/bin/env python3
"""Observe le comportement réel du candidat dans Chromium et écrit la preuve
utilisée par tests/test_candidate_privacy_runtime.py.

Pourquoi : les politiques de confidentialité du candidat doivent décrire ce que
les pages font vraiment (stockage du navigateur, services tiers). Le dépôt ne
contient pas les scripts hérités servis en production (js/main.js et
css/styles.css du dépôt sont des versions historiques différentes) : la seule
référence fiable est donc l'observation de l'arbre fusionné.

Préparation (lecture seule, aucune écriture en production) :
  1. copier par GET les fichiers servis par https://c4sino.ca (accueil, pages
     fermées, css/, js/, assets/ référencés) dans un dossier privé RACINE ;
  2. extraire dist/c4sino-restored-overlay.zip par-dessus RACINE ;
  3. python3 scripts/observe_candidate_runtime.py --root RACINE

Méthode : serveur local, profil Chromium neuf par page, chargement puis 6 s
d'attente, AUCUN clic, AUCUNE saisie. Les écritures qui exigent une interaction
(par ex. un tour de roue) sont relevées séparément par lecture statique des
seuls scripts que chaque page charge réellement (code_paths).

Sortie : docs/runtime/candidate-runtime.json (empreinte du ZIP incluse : toute
reconstruction du candidat impose une nouvelle observation).
"""
from __future__ import annotations

import argparse
import datetime
import functools
import hashlib
import http.server
import json
import os
import pathlib
import re
import threading
from urllib.parse import urlparse

ROOT_REPO = pathlib.Path(__file__).resolve().parent.parent
ZIP = ROOT_REPO / "dist" / "c4sino-restored-overlay.zip"
OUT = ROOT_REPO / "docs" / "runtime" / "candidate-runtime.json"
PAGES = ["", "signup.html", "welcome.html", "leads.html", "privacy.html", "en/privacy.html",
         "es/privacy.html", "fr/", "es/", "responsible-gambling.html", "terms.html",
         "affiliate-disclosure.html"]
STORAGE_WRITE = re.compile(r'(sessionStorage|localStorage)\.setItem\(\s*["\']([A-Za-z0-9_.-]+)["\']')


def referenced_scripts(root: pathlib.Path, page: str) -> list[pathlib.Path]:
    html_path = root / (page + "index.html" if page.endswith("/") or page == "" else page)
    if not html_path.is_file():
        return []
    html = html_path.read_text(encoding="utf-8", errors="replace")
    out = []
    for src in re.findall(r'<script[^>]+src="([^"?#]+)', html):
        if re.match(r"^(https?:)?//", src):
            continue
        p = (root / src.lstrip("/")) if src.startswith("/") else (html_path.parent / src)
        if p.is_file():
            out.append(p.resolve())
    return out


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", required=True, help="arbre fusionné : copie de production + ZIP extrait")
    ap.add_argument("--chrome", default=os.environ.get("CHROME", "/usr/bin/google-chrome"))
    ap.add_argument("--out", default=str(OUT))
    args = ap.parse_args()
    root = pathlib.Path(args.root).resolve()

    from playwright.sync_api import sync_playwright  # import tardif : seul ce script en dépend

    class QuietHandler(http.server.SimpleHTTPRequestHandler):
        def log_message(self, *a, **k):  # journal local inutile dans la preuve
            pass

    handler = functools.partial(QuietHandler, directory=str(root))
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/"

    pages: dict[str, dict] = {}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chrome)
        for page in PAGES:
            ctx = browser.new_context(viewport={"width": 1280, "height": 900})
            pg = ctx.new_page()
            hosts: set[str] = set()
            pg.on("request", lambda r: hosts.add(urlparse(r.url).hostname or ""))
            resp = pg.goto(base + page, wait_until="load")
            pg.wait_for_timeout(6000)
            state = pg.evaluate("""() => ({
              session: Object.keys(sessionStorage).sort(),
              local: Object.keys(localStorage).sort(),
              cookies: document.cookie !== '',
              forms: document.forms.length,
              inputs: document.querySelectorAll('input,select,textarea').length,
              scripts: document.scripts.length })""")
            code_paths = sorted({f"{m.group(1)}:{m.group(2)}"
                                 for js in referenced_scripts(root, page)
                                 for m in STORAGE_WRITE.finditer(js.read_text(encoding="utf-8", errors="replace"))})
            pages["/" + page] = {
                "http_status": resp.status if resp else None,
                "session_storage_keys": state["session"],
                "local_storage_keys": state["local"],
                "cookies": state["cookies"],
                "third_party_hosts": sorted(h for h in hosts if h not in ("127.0.0.1", "localhost", "")),
                "forms": state["forms"], "inputs": state["inputs"], "scripts": state["scripts"],
                "storage_writes_in_loaded_code": code_paths,
            }
            ctx.close()
        browser.close()
    srv.shutdown()

    evidence = {
        "observed_utc": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "candidate_zip_sha256": hashlib.sha256(ZIP.read_bytes()).hexdigest(),
        "method": "Chromium, profil neuf par page, chargement + 6 s, aucun clic ni saisie ; "
                  "storage_writes_in_loaded_code = lecture statique des scripts chargés par la page",
        "pages": pages,
    }
    out = pathlib.Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(evidence, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    bad = [p for p, r in pages.items() if r["http_status"] != 200]
    print(f"{len(pages)} pages observées, ZIP {evidence['candidate_zip_sha256'][:16]}…"
          + (f" — HTTP ≠ 200 : {bad}" if bad else ""))
    return 1 if bad else 0


if __name__ == "__main__":
    raise SystemExit(main())
