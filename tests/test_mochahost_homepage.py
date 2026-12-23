"""Regression: the minimal archive must not package the full landing page."""
import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("mochahost_package", ROOT / "scripts/build_package.py")
package = importlib.util.module_from_spec(spec)
spec.loader.exec_module(package)


class PackageHomepageTests(unittest.TestCase):
    def test_archive_uses_separate_information_homepage(self):
        with tempfile.TemporaryDirectory() as directory:
            out = str(Path(directory) / "site.zip")
            with patch.object(package, "OUT", out):
                package.build()
                package.verify()
            with zipfile.ZipFile(out) as archive:
                page = archive.read("index.html")
                self.assertEqual(page, (ROOT / package.PACKAGE_SOURCES["index.html"]).read_bytes())
                self.assertNotEqual(page, (ROOT / "index.html").read_bytes())
                self.assertNotIn(b"<form", page.lower())
                self.assertNotIn(b"<script", page.lower())
                self.assertNotIn(b"arcade/", page.lower())
                self.assertNotIn(package.PACKAGE_SOURCES["index.html"], archive.namelist())
