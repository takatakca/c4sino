#!/usr/bin/env python3
"""Construit dist/c4sino-restored-overlay.zip — la surcouche pour la VERSION
RESTAURÉE de c4sino.ca (ajouts et correctifs seulement, jamais le paquet
d'information complet).

Entrée obligatoire : --restored CHEMIN, une copie hors production de la racine
Mochahost contenant index.html, signup.html et welcome.html EXACTEMENT aux
empreintes de DEPLOY.md (table « Correctif ciblé »). Le script refuse toute
copie divergente. Les trois fichiers reçoivent patches/restored-registration.patch
(retrait du faux parcours d'inscription — approuvé) puis
patches/restored-l25-languages.patch (sélecteur FR/EN/ES, bulle d'aide,
css/overlay.css), puis patches/restored-a11y-seo.patch (sémantique seulement :
canonique et hreflang de l'accueil, repères main/navigation/aside, titre de
niveau 1 par rôle ARIA, groupe de filtres au lieu d'un faux tablist, noindex
des pages d'inscription fermée — aucun texte ni élément visible du propriétaire
modifié). Le patch optionnel patches/restored-footer-honesty.patch
N'EST PAS appliqué ici : décision de Matt.

Sortie : dist/c4sino-restored-overlay.zip (déterministe),
dist/c4sino-restored-overlay.zip.sha256 et
dist/c4sino-restored-overlay.sha256sums.txt (empreintes de chaque fichier).
"""
from __future__ import annotations

import argparse
import hashlib
import pathlib
import shutil
import subprocess
import sys
import tempfile
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"

SOURCE_SHA = {
    "index.html": "ab5cdd761bad00ba4a88ebd4dff9da7ddc10e0f8c20236a067fcf356a90a993f",
    "signup.html": "e1a25b7a73fcdca97aa9a4a37a7dd452598b567fdd0df8db7d81117772bfe13c",
    "welcome.html": "bba9c29aab6efebf208f92142a31c804f87d47c267f48df176ec546130df5a51",
}

# chemin serveur -> source dans le dépôt (après les 3 fichiers corrigés)
ADDITIONS = {
    "css/overlay.css": "restored-additions/css/overlay.css",
    "css/safety.css": "restored-additions/css/safety.css",
    "fr/index.html": "restored-additions/fr/index.html",
    "es/index.html": "restored-additions/es/index.html",
    "es/privacy.html": "restored-additions/es/privacy.html",
    "en/index.html": "restored-additions/en/index.html",
    "privacy.html": "restored-additions/privacy.html",
    "en/privacy.html": "restored-additions/en/privacy.html",
    "terms.html": "restored-additions/terms.html",
    "en/terms.html": "restored-additions/en/terms.html",
    "responsible-gambling.html": "restored-additions/responsible-gambling.html",
    "en/responsible-gambling.html": "restored-additions/en/responsible-gambling.html",
    "affiliate-disclosure.html": "restored-additions/affiliate-disclosure.html",
    "en/affiliate-disclosure.html": "restored-additions/en/affiliate-disclosure.html",
    "leads.html": "restored-additions/leads.html",
}

ZIP_DATE = (2026, 12, 11, 0, 0, 0)


def sha256(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def run(cmd: list[str], cwd: pathlib.Path) -> None:
    subprocess.run(cmd, cwd=cwd, check=True, capture_output=True, text=True)


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--restored", required=True, help="copie hors production de la racine Mochahost")
    args = ap.parse_args()
    restored = pathlib.Path(args.restored).resolve()

    for name, want in SOURCE_SHA.items():
        src = restored / name
        if not src.is_file():
            print(f"ERREUR: {src} introuvable", file=sys.stderr)
            return 1
        got = sha256(src)
        if got != want:
            print(f"ERREUR: {name} ne correspond pas à la source restaurée de référence\n"
                  f"  attendu {want}\n  obtenu  {got}\n"
                  "Réconcilier la copie avec DEPLOY.md avant toute construction.", file=sys.stderr)
            return 1

    with tempfile.TemporaryDirectory() as td:
        work = pathlib.Path(td)
        for name in SOURCE_SHA:
            dest = work / name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(restored / name, dest)
            # Validate the bytes the patch chain will actually consume.
            if sha256(dest) != SOURCE_SHA[name]:
                print(f"ERREUR: copie divergente de {name}, construction annulée.", file=sys.stderr)
                return 1
        run(["git", "init", "-q", "."], work)
        run(["git", "apply", str(ROOT / "patches/restored-registration.patch")], work)
        run(["git", "apply", str(ROOT / "patches/restored-l25-languages.patch")], work)
        run(["git", "apply", str(ROOT / "patches/restored-a11y-seo.patch")], work)

        stage = work / "_stage"
        stage.mkdir()
        files: dict[str, pathlib.Path] = {}
        for name in SOURCE_SHA:
            out = stage / name
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(work / name, out)
            files[name] = out
        for arc, src in ADDITIONS.items():
            s = ROOT / src
            if not s.is_file():
                print(f"ERREUR: source manquante {src}", file=sys.stderr)
                return 1
            out = stage / arc
            out.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(s, out)
            files[arc] = out

        DIST.mkdir(exist_ok=True)
        # Finish all outputs before touching earlier evidence. Each replacement
        # stays on one filesystem. The archive checksum is published last.
        with tempfile.TemporaryDirectory(dir=DIST) as staging:
            pending = pathlib.Path(staging)
            sums_path = pending / "c4sino-restored-overlay.sha256sums.txt"
            lines = [f"{sha256(p)}  {arc}" for arc, p in sorted(files.items())]
            sums_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
            zip_path = pending / "c4sino-restored-overlay.zip"
            with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
                for arc in sorted(files):
                    info = zipfile.ZipInfo(arc, date_time=ZIP_DATE)
                    info.external_attr = 0o644 << 16
                    zf.writestr(info, files[arc].read_bytes())

            digest = sha256(zip_path)
            size = zip_path.stat().st_size
            checksum = pending / "c4sino-restored-overlay.zip.sha256"
            checksum.write_text(f"{digest}  {zip_path.name}\n", encoding="utf-8")
            for output in (sums_path, zip_path, checksum):
                destination = DIST / output.name
                if not destination.exists() or sha256(destination) != sha256(output):
                    output.replace(destination)
        print(f"PASS: {len(files)} fichiers, {size} octets, sha256 {digest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
