#!/usr/bin/env python3
"""Preuve LIVE de la surcouche sur https://c4sino.ca — une commande.

Vérifie en production, en lecture seule :
- que les 18 fichiers servis correspondent EXACTEMENT aux fichiers de
  dist/c4sino-restored-overlay.sha256sums.txt (SHA-256) ;
- que chaque route de la surcouche répond 200 avec ses marqueurs attendus
  (sélecteur FR/EN/ES, bulle d'aide, « Registration unavailable », « No
  account has been created », « Pierre Lévesque », redirection en/, etc.) ;
- que l'accueil reste celui du propriétaire (« C4SINO™ ») : surcouche
  PAR-DESSUS, jamais remplacement.

AVANT téléversement, le rapport dit précisément ce qui manque (état FAIL
attendu). APRÈS téléversement par le propriétaire, PASS = preuve LIVE.
Signale aussi, à titre informatif, si la rangée de sceaux du pied de page
(Visa/Mastercard/eCOGRA…) est encore présente (patch optionnel
restored-footer-honesty.patch, décision Matt).

Usage : python3 scripts/verify_live_overlay.py [--base https://c4sino.ca] [--out fichier.txt]
Code retour 0 = PASS, 1 = FAIL. Aucune écriture distante, aucun envoi.
"""
from __future__ import annotations

import argparse
import datetime
import hashlib
import pathlib
import re
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
SUMS = ROOT / "dist" / "c4sino-restored-overlay.sha256sums.txt"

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


def fetch(url: str) -> tuple[int, bytes]:
    req = urllib.request.Request(url, headers={"User-Agent": "c4sino-live-proof/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            if r.geturl() != url:
                return 0, b"redirect: origin route not verified"
            return r.getcode(), r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read() if e.fp else b""
    except Exception as e:  # réseau
        return 0, str(e).encode()


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--base", default="https://c4sino.ca")
    ap.add_argument("--out")
    args = ap.parse_args()
    base = args.base.rstrip("/")

    try:
        expected = load_manifest(SUMS)
    except (OSError, ValueError) as exc:
        report = f"FAIL manifest: {exc}\n"
        print(report, end="")
        if args.out:
            pathlib.Path(args.out).write_text(report, encoding="utf-8")
        return 1

    lines: list[str] = []
    now = datetime.datetime.now(datetime.timezone.utc)
    lines.append(f"PREUVE LIVE c4sino — {now:%Y-%m-%d %H:%M:%S} UTC — base {base}")
    failures = 0
    missing_overlay = 0

    for route, (need, forbid) in CHECKS.items():
        code, body = fetch(f"{base}/{route}")
        text = body.decode("utf-8", errors="replace")
        problems: list[str] = []
        if code != 200:
            problems.append(f"HTTP {code}")
            if code == 404:
                missing_overlay += 1
        else:
            for n in need:
                if n not in text:
                    problems.append(f"marqueur absent: {n!r}")
            for f in forbid:
                if f.lower() in text.lower():
                    problems.append(f"contenu interdit présent: {f!r}")
            if route in expected:
                got = hashlib.sha256(body).hexdigest()
                if got != expected[route]:
                    problems.append(f"sha256 {got[:12]}… ≠ surcouche {expected[route][:12]}…")
                    missing_overlay += 1
        status = "OK " if not problems else "FAIL"
        if problems:
            failures += 1
        lines.append(f"{status} /{route}" + ("" if not problems else "  — " + "; ".join(problems)))

    # informatif : sceaux du pied de page (patch optionnel non appliqué ?)
    code, body = fetch(f"{base}/index.html")
    if code == 200:
        t = body.decode("utf-8", errors="replace")
        seals = [s for s in ("Mastercard", "Visa", "ecogra", "Fair Play", "SSL Secured") if s.lower() in t.lower()]
        if seals:
            lines.append(f"INFO  pied de page : sceaux encore présents ({', '.join(seals)}) — "
                         "patches/restored-footer-honesty.patch non appliqué (décision Matt).")
        else:
            lines.append("INFO  pied de page : sceaux retirés (restored-footer-honesty.patch appliqué).")

    if failures == 0:
        lines.append("RÉSULTAT : PASS — 18 empreintes vérifiées " + ("LIVE." if base == "https://c4sino.ca" else "sur la cible de test uniquement."))
    elif missing_overlay >= 3:
        lines.append(f"RÉSULTAT : FAIL ({failures} routes) — preuve de surcouche non acquise; "
                     "état de l’origine non certifié.")
    else:
        lines.append(f"RÉSULTAT : FAIL ({failures} routes) — déploiement partiel ou divergent : "
                     "STOP, reconstruire avec build_restored_overlay.py sur une copie fraîche du serveur.")

    report = "\n".join(lines) + "\n"
    print(report, end="")
    if args.out:
        pathlib.Path(args.out).write_text(report, encoding="utf-8")
    return 0 if failures == 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
