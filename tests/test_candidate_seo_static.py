"""Garde-fou statique accessibilité/SEO du candidat (archive dist/, sans navigateur ni réseau).

Fige les correctifs de l'audit du 14 décembre 2026 (docs/audit-2026-12-14/) : repères
uniques, titre de niveau 1, bulle d'aide dans un repère nommé, hreflang réciproques,
canoniques absolues, titres uniques et descriptions utiles sur les pages indexables, et
contraste du sélecteur de langue posé sur la barre claire de l'accueil.
"""
import re
import unittest
import zipfile
from html.parser import HTMLParser

from scripts.build_restored_overlay import DIST

SITE = "https://c4sino.ca/"
REDIRECTS = {"en/index.html"}
UBAR_BACKGROUND = "#e9edf1"   # .ubar du propriétaire (css/styles.css, hors surcouche)


class Head(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.title, self.in_title = "", False
        self.meta, self.canonical, self.alternates = {}, None, {}
        self.level1 = self.mains = 0
        self.navs, self.open_tags, self.help_in_aside = [], [], []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "title":
            self.in_title = True
        if tag == "meta" and "name" in a:
            self.meta[a["name"]] = a.get("content", "")
        if tag == "link" and a.get("rel") == "canonical":
            self.canonical = a.get("href")
        if tag == "link" and a.get("rel") == "alternate" and "hreflang" in a:
            self.alternates[a["hreflang"]] = a.get("href")
        if tag == "h1" or (a.get("role") == "heading" and a.get("aria-level") == "1"):
            self.level1 += 1
        if tag == "main" or a.get("role") == "main":
            self.mains += 1
        if tag == "nav" or a.get("role") == "navigation":
            self.navs.append(a.get("aria-label", ""))
        if tag == "a" and set((a.get("class") or "").split()) & {"c4-help", "help-bubble"}:
            self.help_in_aside.append(any(t == "aside" and lbl for t, lbl in self.open_tags))
        if tag not in ("meta", "link", "br", "img", "input", "source"):
            self.open_tags.append((tag, a.get("aria-label")))

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        for i in range(len(self.open_tags) - 1, -1, -1):
            if self.open_tags[i][0] == tag:
                del self.open_tags[i:]
                break

    def handle_data(self, data):
        if self.in_title:
            self.title += data


def luminance(hex_color):
    channels = [int(hex_color[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    lin = [c / 12.92 if c <= 0.03928 else ((c + 0.055) / 1.055) ** 2.4 for c in channels]
    return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2]


def contrast(fg, bg):
    hi, lo = sorted((luminance(fg), luminance(bg)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


class CandidateSeoA11y(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with zipfile.ZipFile(DIST / "c4sino-restored-overlay.zip") as archive:
            cls.files = {n: archive.read(n).decode("utf-8") for n in archive.namelist()}
        cls.pages = {n: Head(h) for n, h in cls.files.items() if n.endswith(".html") and n not in REDIRECTS}

    def indexable(self):
        return {n: p for n, p in self.pages.items()
                if not p.meta.get("robots", "").replace(" ", "").startswith("noindex")}

    def test_landmarks_and_level_one_heading(self):
        for name, page in self.pages.items():
            with self.subTest(page=name):
                self.assertEqual(page.level1, 1, "un seul titre de niveau 1")
                self.assertEqual(page.mains, 1, "un seul repère main")
                if len(page.navs) > 1:
                    self.assertTrue(all(page.navs), f"navigation sans nom : {page.navs}")
                    self.assertEqual(len(set(page.navs)), len(page.navs), f"noms en double : {page.navs}")
                self.assertEqual(page.help_in_aside, [True], "bulle d'aide unique, dans un <aside> nommé")

    def test_indexable_pages_metadata(self):
        pages = self.indexable()
        self.assertGreaterEqual(len(pages), 10)
        titles = [p.title.strip() for p in pages.values()]
        self.assertEqual(len(titles), len(set(titles)), "titres en double parmi les pages indexables")
        for name, page in pages.items():
            with self.subTest(page=name):
                self.assertTrue(page.canonical and page.canonical.startswith(SITE), page.canonical)
                self.assertTrue(18 <= len(page.title.strip()) <= 65, page.title)
                self.assertTrue(50 <= len(page.meta.get("description", "")) <= 200,
                                page.meta.get("description"))
        for name in ("signup.html", "welcome.html", "leads.html"):
            self.assertTrue(self.pages[name].meta.get("robots", "").startswith("noindex"), name)

    def test_hreflang_sets_are_reciprocal(self):
        by_canonical = {p.canonical: n for n, p in self.indexable().items()}
        checked = 0
        for name, page in self.indexable().items():
            if not page.alternates:
                continue
            with self.subTest(page=name):
                self.assertIn(page.canonical, page.alternates.values(), "l'ensemble inclut la page elle-même")
                self.assertIn("x-default", page.alternates)
                for lang, href in page.alternates.items():
                    self.assertIn(href, by_canonical, f"{lang} → {href} absent du candidat")
                    self.assertEqual(self.pages[by_canonical[href]].alternates, page.alternates,
                                     f"ensemble non réciproque avec {by_canonical[href]}")
                checked += 1
        self.assertEqual(checked, len(self.indexable()), "chaque page indexable porte son ensemble hreflang")

    def test_redirect_and_owner_home_semantics(self):
        redirect = self.files["en/index.html"]
        self.assertIn('http-equiv="refresh" content="0;url=../index.html"', redirect)
        self.assertIn(f'rel="canonical" href="{SITE}"', redirect)
        home = self.files["index.html"]
        self.assertFalse('role="tablist"' in home, "groupe de filtres, pas d'onglets ARIA sans role=tab")
        self.assertIn('id="gameTabs" role="group"', home)
        self.assertIn('<div class="ubar" role="navigation" aria-label="Account and language">', home)

    def test_language_selector_contrast_on_home_bar(self):
        css = self.files["css/overlay.css"]
        link = re.search(r"\.ubar \.c4-lang a\{color:(#[0-9a-f]{6})", css)
        current = re.search(r'\.ubar \.c4-lang a\[aria-current="true"\]\{color:(#[0-9a-f]{6});'
                            r"background:(#[0-9a-f]{6})", css)
        self.assertIsNotNone(link)
        self.assertIsNotNone(current)
        self.assertGreaterEqual(contrast(link.group(1), UBAR_BACKGROUND), 4.5)
        self.assertGreaterEqual(contrast(current.group(1), current.group(2)), 4.5)

    def test_overlay_css_never_restyles_the_owner_site(self):
        # Consigne : aucune modification visuelle du site de Matt sans son accord. Chaque règle
        # de css/overlay.css doit viser un ajout de la surcouche (classes .c4-…).
        css = re.sub(r"/\*.*?\*/", "", self.files["css/overlay.css"], flags=re.S)
        selectors = [s.strip() for block in re.findall(r"([^{}]+)\{", css)
                     for s in block.split(",") if s.strip() and not s.strip().startswith("@")]
        self.assertTrue(selectors)
        self.assertEqual([s for s in selectors if ".c4-" not in s], [],
                         "règle visant un élément du propriétaire")


if __name__ == "__main__":
    unittest.main()
