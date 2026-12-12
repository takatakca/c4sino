#!/usr/bin/env python3
"""Fail-closed manifest tests for the C4SINO 18-route overlay."""
import pathlib
import tempfile
import unittest
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "scripts"))
import verify_live_overlay as live


def manifest_lines():
    return [f"{'a' * 64}  {route}" for route in live.CHECKS]


class ManifestTests(unittest.TestCase):
    def parse(self, lines):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "manifest.sha256"
            path.write_text("\n".join(lines) + "\n", encoding="utf-8")
            return live.load_manifest(path)

    def test_exact_18_routes_pass(self):
        parsed = self.parse(manifest_lines())
        self.assertEqual(set(parsed), set(live.CHECKS))
        self.assertEqual(len(parsed), 18)

    def test_missing_route_fails(self):
        with self.assertRaises(ValueError):
            self.parse(manifest_lines()[:-1])

    def test_duplicate_route_fails(self):
        lines = manifest_lines()
        with self.assertRaises(ValueError):
            self.parse(lines + [lines[0]])

    def test_unknown_route_fails(self):
        lines = manifest_lines()
        lines[-1] = f"{'b' * 64}  unexpected.html"
        with self.assertRaises(ValueError):
            self.parse(lines)

    def test_malformed_hash_fails(self):
        lines = manifest_lines()
        lines[0] = "not-a-sha  " + list(live.CHECKS)[0]
        with self.assertRaises(ValueError):
            self.parse(lines)

    def test_missing_manifest_fails(self):
        with tempfile.TemporaryDirectory() as td:
            with self.assertRaises(FileNotFoundError):
                live.load_manifest(pathlib.Path(td) / "missing.txt")



class ProofTests(unittest.TestCase):
    def setUp(self):
        self.bodies = {route: " ".join(need).encode() for route, (need, _) in live.CHECKS.items()}
        self.expected = {route: live.hashlib.sha256(body).hexdigest() for route, body in self.bodies.items()}

    def test_all_routes_and_aliases(self):
        def getter(url):
            path = url.removeprefix("http://test")
            route = live.ALIASES.get(path, path.lstrip("/"))
            return 200, self.bodies[route]
        lines, failures = live.verify_routes("http://test", self.expected, getter)
        self.assertEqual((len(lines), failures), (22, 0))

    def test_divergent_body(self):
        self.assertTrue(live.check_body("css/overlay.css", self.bodies["css/overlay.css"] + b" ", self.expected))

    def test_redirect_and_challenge_fail(self):
        for status, body in [(302, b""), (200, b"One moment, please..."), (0, b"")]:
            with self.subTest(status=status):
                _, failures = live.verify_routes("http://test", self.expected, lambda _: (status, body))
                self.assertEqual(failures, 22)

    def test_incomplete_expected_fails(self):
        self.expected.pop("index.html")
        with self.assertRaises(ValueError):
            live.verify_routes("http://test", self.expected, lambda _: self.fail("network called"))

    def test_real_archive(self):
        self.assertEqual(len(live.verify_archive(live.ARCHIVE, live.ARCHIVE_SUM, live.SUMS, live.ROOT)), 18)

    def test_bad_archive_and_manifest(self):
        with tempfile.TemporaryDirectory() as td:
            root = pathlib.Path(td)
            archive = root / "c4sino-restored-overlay.zip"
            checksum = root / "sum"
            manifest = root / "manifest"
            manifest.write_text("\n".join(f"{h}  {p}" for p,h in self.expected.items()) + "\n")
            def make_zip(entries):
                with live.zipfile.ZipFile(archive, "w") as z:
                    for path, body in entries:
                        z.writestr(path, body)
                checksum.write_text(live.hashlib.sha256(archive.read_bytes()).hexdigest() + "  c4sino-restored-overlay.zip\n")
            entries = list(self.bodies.items())
            make_zip(entries)
            self.assertEqual(len(live.verify_archive(archive, checksum, manifest)), 18)
            checksum.write_text("0" * 64 + "  c4sino-restored-overlay.zip\n")
            with self.assertRaises(ValueError):
                live.verify_archive(archive, checksum, manifest)
            for bad in [entries[:-1], entries + [("extra.html", b"extra")], [(entries[0][0], b"changed")] + entries[1:]]:
                make_zip(bad)
                with self.assertRaises(ValueError):
                    live.verify_archive(archive, checksum, manifest)
            make_zip(entries)
            manifest.write_text(manifest.read_text().replace(next(iter(self.expected.values())), "0" * 64))
            with self.assertRaises(ValueError):
                live.verify_archive(archive, checksum, manifest)


if __name__ == "__main__":
    unittest.main()
