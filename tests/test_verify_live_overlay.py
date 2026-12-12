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


if __name__ == "__main__":
    unittest.main()
