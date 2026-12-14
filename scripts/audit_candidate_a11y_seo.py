#!/usr/bin/env python3
"""Audit accessibilité / SEO d'un arbre candidat C4SINO (copie privée, jamais la production).

Sert --root en local, ouvre chaque page dans Chromium sans cliquer ni soumettre quoi que ce
soit, puis relève :
  * les violations axe-core (WCAG 2.0/2.1 A et AA + bonnes pratiques) à 1280 px et 390 px ;
  * le débordement horizontal à 320, 390 et 1280 px ;
  * la visibilité du focus clavier (Tab) sur les éléments ajoutés par la surcouche
    (sélecteur de langue, bulle d'aide) : capture de la zone avec et sans focus ;
  * les signaux SEO statiques : <title>, meta description, robots, canonique, hreflang
    (réciprocité), titre de niveau 1, liens internes, liens « # », liens externes.

Le fichier JSON produit est lié au SHA-256 de l'archive candidate (--zip) pour qu'une preuve
ne puisse pas être confondue avec celle d'un autre candidat.

Exemple :
  python3 scripts/audit_candidate_a11y_seo.py --root /chemin/copie-candidate \
      --axe /chemin/axe.min.js --zip dist/c4sino-restored-overlay.zip --out rapport.json
"""
from __future__ import annotations

import argparse
import functools
import hashlib
import http.server
import json
import pathlib
import re
import threading
from urllib.parse import urljoin, urlsplit

PAGES = ["", "signup.html", "welcome.html", "leads.html", "privacy.html", "en/privacy.html",
         "es/privacy.html", "fr/", "es/", "responsible-gambling.html",
         "en/responsible-gambling.html", "terms.html", "en/terms.html",
         "affiliate-disclosure.html", "en/affiliate-disclosure.html"]
REDIRECT_PAGES = ["en/index.html"]          # redirection immédiate : contrôle statique seulement
ADDED_FOCUS_TARGETS = ".c4-lang a, .lang-switch a, .c4-help, .help-bubble"
AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]
SITE = "https://c4sino.ca/"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def sha256(path: pathlib.Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def local_target(root: pathlib.Path, page: str, href: str) -> pathlib.Path | None:
    """Fichier local visé par un lien interne, ou None pour un lien externe/spécial."""
    if not href or href.startswith(("mailto:", "tel:", "javascript:", "#")):
        return None
    url = urlsplit(urljoin("https://local.invalid/" + page, href))
    if url.netloc != "local.invalid":
        return None
    path = url.path.lstrip("/")
    if not path or path.endswith("/"):
        path += "index.html"
    return root / path


SEO_JS = """() => {
  const meta = n => { const m = document.querySelector(`meta[name="${n}"]`); return m ? m.content : null; };
  const links = [...document.querySelectorAll('a')].map(a => ({href: a.getAttribute('href'),
      text: (a.innerText || a.getAttribute('aria-label') || '').trim().slice(0, 60),
      blank: a.target === '_blank', rel: a.rel || ''}));
  return {
    title: document.title, description: meta('description'), robots: meta('robots'),
    lang: document.documentElement.getAttribute('lang'),
    canonical: (document.querySelector('link[rel=canonical]') || {}).href || null,
    hreflang: [...document.querySelectorAll('link[rel=alternate][hreflang]')]
                .map(l => [l.getAttribute('hreflang'), l.href]),
    h1: document.querySelectorAll('h1, [role=heading][aria-level="1"]').length,
    main: document.querySelectorAll('main, [role=main]').length,
    imgs_sans_alt: [...document.images].filter(i => !i.hasAttribute('alt')).map(i => i.getAttribute('src')),
    links };
}"""

AXE_JS = """async (tags) => {
  const r = await axe.run(document, {runOnly: {type: 'tag', values: tags}});
  return r.violations.map(v => ({id: v.id, impact: v.impact, aide: v.help,
    noeuds: v.nodes.map(n => ({cible: (n.target || []).join(' '),
      resume: (n.failureSummary || '').split('\\n').slice(1).join(' ').slice(0, 220)}))}));
}"""


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--root", required=True, help="copie privée : racine restaurée + surcouche extraite")
    ap.add_argument("--axe", required=True, help="chemin de axe.min.js (axe-core)")
    ap.add_argument("--zip", help="archive candidate à laquelle lier le rapport")
    ap.add_argument("--chrome", default="/usr/bin/google-chrome")
    ap.add_argument("--out", required=True)
    args = ap.parse_args()

    from playwright.sync_api import sync_playwright

    root = pathlib.Path(args.root).resolve()
    axe_src = pathlib.Path(args.axe).read_text(encoding="utf-8")
    axe_version = (re.search(r"axe v([0-9.]+)", axe_src) or [None, "?"])[1]
    srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0),
                                          functools.partial(QuietHandler, directory=str(root)))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{srv.server_address[1]}/"
    report = {"candidate_zip_sha256": sha256(pathlib.Path(args.zip)) if args.zip else None,
              "axe_core": axe_version, "axe_tags": AXE_TAGS, "pages": {}}

    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=args.chrome)

        def context(width, height):
            ctx = browser.new_context(viewport={"width": width, "height": height})
            # Bloque tout appel hors du serveur local : aucun tiers, aucune production.
            ctx.route("**/*", lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
            # Pop-up différée de l'accueil (élément P de l'annexe) neutralisée pour l'audit.
            ctx.add_init_script("try{sessionStorage.setItem('c4sino_welcomed','1')}catch(e){}")
            return ctx

        for page_path in PAGES:
            entry: dict = {}
            for width, height, tag in ((1280, 900, "1280"), (390, 844, "390")):
                ctx = context(width, height)
                pg = ctx.new_page()
                pg.goto(base + page_path, wait_until="load")
                pg.wait_for_timeout(800)
                if tag == "1280":
                    entry["seo"] = pg.evaluate(SEO_JS)
                pg.add_script_tag(content=axe_src)
                entry[f"axe_{tag}"] = pg.evaluate(AXE_JS, AXE_TAGS)
                ctx.close()
            overflow = {}
            for width in (320, 390, 1280):
                ctx = context(width, 800)
                pg = ctx.new_page()
                pg.goto(base + page_path, wait_until="load")
                pg.wait_for_timeout(500)
                overflow[str(width)] = pg.evaluate(
                    "() => Math.max(0, document.documentElement.scrollWidth - window.innerWidth)")
                ctx.close()
            entry["debordement_px"] = overflow
            # Focus clavier sur les ajouts de la surcouche : capture de chaque cible sans focus
            # (défilement 0, sans défilement animé), puis Tab jusqu'à elle et nouvelle capture au
            # même défilement. Une différence de pixels = indicateur de focus visible.
            ctx = context(1280, 900)
            pg = ctx.new_page()
            pg.goto(base + page_path, wait_until="load")
            pg.add_style_tag(content="html{scroll-behavior:auto!important}")
            pg.wait_for_timeout(500)
            boxes = pg.evaluate(f"""() => [...document.querySelectorAll('{ADDED_FOCUS_TARGETS}')].map((a, i) => {{
                a.dataset.auditFocus = i; const r = a.getBoundingClientRect();
                return {{i, id: a.className + '|' + (a.getAttribute('href') || '') + '|' + a.textContent.trim(),
                         clip: {{x: Math.max(0, r.x - 8), y: Math.max(0, r.y - 8), width: r.width + 16, height: r.height + 16}}}}; }})""")
            unfocused = {b["i"]: pg.screenshot(clip=b["clip"]) for b in boxes if b["clip"]["width"] > 16}
            seen, focus = set(), []
            for _ in range(160):
                if len(seen) >= len(unfocused):
                    break
                pg.keyboard.press("Tab")
                idx = pg.evaluate("() => { const a = document.activeElement; window.scrollTo(0, 0);"
                                  " return a && a.dataset.auditFocus !== undefined ? +a.dataset.auditFocus : null; }")
                if idx is None or idx in seen or idx not in unfocused:
                    continue
                seen.add(idx)
                clip = next(b["clip"] for b in boxes if b["i"] == idx)
                focus.append({"element": next(b["id"] for b in boxes if b["i"] == idx),
                              "focus_visible": pg.screenshot(clip=clip) != unfocused[idx]})
            wanted = len(unfocused)
            entry["focus_ajouts"] = {"cibles": wanted, "atteintes_au_clavier": len(seen), "detail": focus}
            ctx.close()
            report["pages"]["/" + page_path] = entry
        browser.close()
    srv.shutdown()

    # Contrôles SEO croisés (liens internes, réciprocité hreflang) sur l'arbre servi.
    titles: dict[str, list[str]] = {}
    for page_path, entry in report["pages"].items():
        seo = entry["seo"]
        page = page_path.lstrip("/")
        if page.endswith("/") or not page:
            page += "index.html"
        broken = sorted({l["href"] for l in seo["links"]
                         if (t := local_target(root, page, l["href"] or "")) is not None and not t.is_file()})
        seo["liens_internes_casses"] = broken
        seo["liens_diese"] = [l["text"] for l in seo["links"] if l["href"] == "#"]
        seo["liens_externes"] = sorted({l["href"] for l in seo["links"]
                                        if (l["href"] or "").startswith("http")})
        seo["blank_sans_noopener"] = [l["href"] for l in seo["links"]
                                      if l["blank"] and "noopener" not in l["rel"]]
        del seo["links"]
        if not (seo["robots"] or "").startswith("noindex"):
            titles.setdefault(seo["title"], []).append(page_path)
    canon_of = {e["seo"]["canonical"]: p for p, e in report["pages"].items() if e["seo"]["canonical"]}
    reciprocity = []
    for page_path, entry in report["pages"].items():
        alts = dict(entry["seo"]["hreflang"])
        for lang, href in alts.items():
            target = canon_of.get(href)
            if target is None:
                reciprocity.append(f"{page_path}: {lang} → {href} hors des pages auditées")
                continue
            back = dict(report["pages"][target]["seo"]["hreflang"])
            if entry["seo"]["canonical"] not in back.values():
                reciprocity.append(f"{page_path}: {lang} → {target} sans retour")
    report["titres_en_double_indexables"] = {t: p for t, p in titles.items() if len(p) > 1}
    report["hreflang_non_reciproques"] = reciprocity
    redirects = {}
    for rp in REDIRECT_PAGES:
        html = (root / rp).read_text(encoding="utf-8")
        redirects[rp] = {"refresh_immediat": bool(re.search(r'http-equiv="refresh" content="0;', html)),
                         "canonique": (re.search(r'rel="canonical" href="([^"]+)"', html) or [None, None])[1]}
    report["redirections"] = redirects
    summary: dict[str, dict] = {}
    for page_path, entry in report["pages"].items():
        for tag in ("axe_1280", "axe_390"):
            for v in entry[tag]:
                s = summary.setdefault(v["id"], {"impact": v["impact"], "pages": set(), "noeuds": 0})
                s["pages"].add(page_path)
                s["noeuds"] += len(v["noeuds"])
    report["synthese_axe"] = {k: {"impact": v["impact"], "pages": sorted(v["pages"]), "noeuds": v["noeuds"]}
                              for k, v in sorted(summary.items())}
    pathlib.Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=1) + "\n",
                                      encoding="utf-8")
    print(f"{len(report['pages'])} pages auditées ; règles axe en échec : {len(summary)} ; "
          f"titres en double : {len(report['titres_en_double_indexables'])} ; "
          f"hreflang non réciproques : {len(reciprocity)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
