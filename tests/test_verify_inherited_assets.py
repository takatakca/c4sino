"""Independent inherited-asset proof, with no network during unit tests."""
import io
import pathlib
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from html.parser import HTMLParser
from unittest.mock import patch
import zipfile

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import verify_inherited_assets as assets


class AssetLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = set()

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        value = values.get("src") if tag == "img" else values.get("href") if tag == "link" else None
        if value and value.startswith("assets/"):
            self.paths.add(value)


class AssetProofTests(unittest.TestCase):
    def setUp(self):
        self.reference = assets.references(assets.live.ROOT)
        self.responses = {f"{host}/{name}": (200, body)
                          for host in assets.live.PUBLIC_ORIGINS
                          for name, body in self.reference.items()}
        self.calls = []

    def get(self, url):
        self.calls.append(url)
        return self.responses[url]

    def test_inventory_matches_disabled_entry_page_references(self):
        parser = AssetLinks()
        with zipfile.ZipFile(assets.live.ARCHIVE) as archive:
            for name in ("signup.html", "welcome.html", "leads.html"):
                parser.feed(archive.read(name).decode("utf-8"))
        parser.close()
        self.assertEqual(parser.paths, set(assets.ASSETS))
        self.assertEqual(len(self.reference), 5)

    def test_complete_exact_matches_on_both_hosts(self):
        code, report = assets.report(assets.live.ROOT, self.get)
        self.assertEqual(code, 0)
        self.assertCountEqual(self.calls, self.responses)
        self.assertEqual(len(self.calls), 10)
        self.assertIn("PASS inherited assets: 10/10", report)

    def test_html_fallback_is_identified_without_recording_page_content(self):
        url = "https://c4sino.ca/assets/favicon-32.png"
        self.responses[url] = (200, b"  <!DOCTYPE html><html>private-response</html>")
        code, report = assets.report(assets.live.ROOT, self.get)
        self.assertEqual(code, 1)
        self.assertIn("HTML instead of image", report)
        self.assertNotIn("private-response", report)
        self.assertIn("9/10 exact repository matches", report)

    def test_http_errors_html_and_different_image_bytes_fail(self):
        url = "https://www.c4sino.ca/assets/favicon-32.png"
        for response in ((404, b""), (302, b""), (0, b""),
                         (200, b"<html>not an image</html>"),
                         (200, self.reference["assets/favicon-32.png"] + b"x"),
                         (200, b"x" * 2_000_001)):
            with self.subTest(status=response[0], size=len(response[1])):
                self.calls.clear()
                with patch.dict(self.responses, {url: response}):
                    code, report = assets.report(assets.live.ROOT, self.get)
                self.assertEqual(code, 1)
                self.assertEqual(len(self.calls), 10)
                self.assertIn("FAIL inherited assets: 9/10", report)
                self.assertNotIn("<html>", report)

    def test_missing_reference_or_duplicate_origin_stops_before_network(self):
        with tempfile.TemporaryDirectory() as tmp:
            code, _ = assets.report(pathlib.Path(tmp), self.get)
            self.assertEqual(code, 1)
            self.assertEqual(self.calls, [])
        with patch.object(assets.live, "PUBLIC_ORIGINS", ("https://c4sino.ca",) * 2):
            code, _ = assets.report(assets.live.ROOT, self.get)
            self.assertEqual(code, 1)
            self.assertEqual(self.calls, [])

    def test_existing_report_not_overwritten_or_fetched(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = pathlib.Path(tmp) / "proof.txt"
            out.write_text("existing", encoding="utf-8")
            with patch.object(assets, "report", side_effect=AssertionError("called")):
                self.assertEqual(assets.main(["--out", str(out)]), 1)
            self.assertEqual(out.read_text(encoding="utf-8"), "existing")


class AssetReportOutputTests(unittest.TestCase):
    def setUp(self):
        self.expected = {
            name: (assets.PNG_MAGIC if name.endswith(".png") else assets.ICO_MAGIC) + b"fixture"
            for name in assets.ASSETS
        }
        self.responses = {
            f"{host}/{name}": (200, body)
            for host in assets.live.PUBLIC_ORIGINS
            for name, body in self.expected.items()
        }

    def test_interruption_preserves_rows_already_written(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = pathlib.Path(tmp) / "proof.txt"
            calls = []
            saved_before_interruption = []

            def get(url):
                calls.append(url)
                if len(calls) == 6:
                    saved_before_interruption.append(out.read_text(encoding="utf-8"))
                    raise KeyboardInterrupt
                return self.responses[url]

            with (patch.object(assets, "references", return_value=self.expected),
                  patch.object(assets.live, "fetch", side_effect=get),
                  self.assertRaises(KeyboardInterrupt)):
                assets.main(["--out", str(out)])

            saved = out.read_text(encoding="utf-8")
            self.assertEqual(len(calls), 6)
            self.assertEqual(saved_before_interruption, [saved])
            self.assertTrue(saved.startswith("Inherited asset proof"))
            self.assertEqual(saved.count("OK asset "), 5)
            for url in calls[:5]:
                self.assertIn(f"OK asset {url} — HTTP 200", saved)
            self.assertNotIn("PASS inherited assets", saved)
            self.assertNotIn("Finished UTC", saved)

    def test_saved_report_matches_stdout_after_completion(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = pathlib.Path(tmp) / "proof.txt"
            stdout = io.StringIO()
            with (patch.object(assets, "references", return_value=self.expected),
                  patch.object(assets.live, "fetch", side_effect=self.responses.__getitem__),
                  redirect_stdout(stdout)):
                self.assertEqual(assets.main(["--out", str(out)]), 0)

            saved = out.read_text(encoding="utf-8")
            self.assertEqual(saved, stdout.getvalue())
            self.assertEqual(saved.count("OK asset "), 10)
            self.assertIn("PASS inherited assets: 10/10", saved)
