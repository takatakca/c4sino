"""Check the restored candidate itself, independently of the information site."""
import hashlib
import shutil
import subprocess
import tempfile
import unittest
from unittest.mock import patch as mock_patch
import zipfile
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit

from scripts import build_restored_overlay as builder
from scripts.build_restored_overlay import DIST, ROOT, SOURCE_SHA


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.links = set()
        self.ids = set()
        self.styles = set()
        self.active = []
        self.feed(html)
        self.close()

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag in ("form", "input", "select", "textarea", "button", "script", "iframe"):
            self.active.append(tag)
        if "id" in attributes:
            self.ids.add(attributes["id"])
        if tag == "a":
            self.links.add(attributes.get("href", ""))
        if tag == "link" and attributes.get("rel") == "stylesheet":
            self.styles.add(attributes["href"])


class RestoredRegistration(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with zipfile.ZipFile(DIST / "c4sino-restored-overlay.zip") as archive:
            cls.files = {name: archive.read(name) for name in archive.namelist()}

    def original_pages(self, root):
        # Reverse both patches on the shipped HTML, never on a live web root.
        for name in SOURCE_SHA:
            (root / name).write_bytes(self.files[name])
        for patch in ("restored-l25-languages.patch", "restored-registration.patch"):
            subprocess.run(["git", "apply", "--reverse", str(ROOT / "patches" / patch)],
                           cwd=root, check=True)

    def isolated_outputs(self, root):
        dist = root / "dist"
        dist.mkdir()
        for suffix in ("zip", "zip.sha256", "sha256sums.txt"):
            shutil.copyfile(DIST / f"c4sino-restored-overlay.{suffix}",
                            dist / f"c4sino-restored-overlay.{suffix}")
        return dist

    def test_patch_chain_matches_original_pages(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.original_pages(root)
            for name, expected in SOURCE_SHA.items():
                self.assertEqual(hashlib.sha256((root / name).read_bytes()).hexdigest(),
                                 expected, name)

    def test_existing_overlay_remains_readable_during_rebuild(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.original_pages(root)
            dist = self.isolated_outputs(root)
            target = dist / "c4sino-restored-overlay.zip"
            digest = hashlib.sha256(target.read_bytes()).digest()
            write = zipfile.ZipFile.writestr
            observations = []

            def observe(archive, *args, **kwargs):
                observations.append(hashlib.sha256(target.read_bytes()).digest() == digest)
                return write(archive, *args, **kwargs)

            with mock_patch.object(builder, "DIST", dist), mock_patch.object(
                builder.sys, "argv", ["build", "--restored", str(root)]
            ), mock_patch.object(zipfile.ZipFile, "writestr", observe):
                self.assertEqual(builder.main(), 0)
            self.assertEqual(observations, [True] * 18)
            self.assertEqual(hashlib.sha256(target.read_bytes()).digest(), digest)

    def test_interrupted_build_preserves_previous_files(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            self.original_pages(root)
            dist = self.isolated_outputs(root)
            (dist / "c4sino-restored-overlay.sha256sums.txt").write_bytes(b"earlier manifest")
            before = {p.name: p.read_bytes() for p in dist.iterdir()}
            with mock_patch.object(builder, "DIST", dist), mock_patch.object(
                builder.sys, "argv", ["build", "--restored", str(root)]
            ), mock_patch.object(zipfile.ZipFile, "writestr", side_effect=OSError("interrupted")):
                with self.assertRaisesRegex(OSError, "interrupted"):
                    builder.main()
            self.assertEqual(set(before), {p.name for p in dist.iterdir()})
            for path in dist.iterdir():
                self.assertTrue(path.read_bytes() == before[path.name], path.name)

    def test_closed_pages_in_three_languages(self):
        for name in ("signup.html", "welcome.html"):
            with self.subTest(name=name):
                html = self.files[name].decode()
                page = Page(html)
                self.assertIn("No account has been created", html)
                self.assertIn("Aucun compte n’a été créé", html)
                self.assertIn("No se ha creado ninguna cuenta", html)
                self.assertNotIn("automatically signed up", html)
                for lang in ("fr", "en", "es"):
                    self.assertIn("#" + lang, page.links)
                    self.assertIn(lang, page.ids)
                for url in ("privacy.html", "en/privacy.html", "es/privacy.html",
                            "responsible-gambling.html", "en/responsible-gambling.html",
                            "es/#recursos", "es/"):
                    self.assertIn(url, page.links)

    def test_spanish_routes_and_local_resources(self):
        for name in ("signup.html", "welcome.html", "es/index.html", "es/privacy.html"):
            with self.subTest(name=name):
                html = self.files[name].decode()
                page = Page(html)
                self.assertEqual(page.active, [])
                self.assertTrue(page.styles)
                if name.startswith("es/"):
                    self.assertIn('lang="es"', html)
                    self.assertEqual(self.files[name], (ROOT / "restored-additions" / name).read_bytes())
                for href in page.styles:
                    css = urljoin("/" + name, href).lstrip("/")
                    self.assertIn(css, ("css/safety.css", "css/overlay.css"))
                    self.assertNotRegex(self.files[css].decode().lower(), r"@import|https?://")
                for href in page.links:
                    self.assertTrue(href)
                    target = urlsplit(urljoin("/" + name, href))
                    if target.netloc:
                        continue
                    path = target.path.lstrip("/")
                    if not path or path.endswith("/"):
                        path += "index.html"
                    self.assertIn(path, self.files)
                    if target.fragment:
                        self.assertIn(target.fragment, Page(self.files[path].decode()).ids)
        self.assertIn("privacy.html", Page(self.files["es/index.html"].decode()).links)
        self.assertIn("Pierre Lévesque", self.files["es/privacy.html"].decode())
