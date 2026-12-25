"""Cross-check offline receipts against the canonical route and asset verifiers."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import verify_inherited_assets as assets
import verify_live_overlay as live


def receipts(mapping):
    return [
        dict(url=base + path, status=200, expectedSha256=digest, actualSha256=digest)
        for base in live.PUBLIC_ORIGINS
        for path, digest in mapping.items()
    ]


class ReceiptTest(unittest.TestCase):
    def setUp(self):
        expected = live.load_manifest(live.SUMS)
        routes = {"/" + name: digest for name, digest in expected.items()}
        routes.update({path: expected[target] for path, target in live.ALIASES.items()})
        images = {"/" + name: hashlib.sha256(data).hexdigest()
                  for name, data in assets.references(ROOT).items()}
        self.receipt = dict(routes=receipts(routes), assets=receipts(images),
                            decisions={f"D{i}": f"fixture-{i}" for i in range(1, 6)})

    def run_checker(self, status, raw=None):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "receipt.json"
            path.write_text(json.dumps(self.receipt) if raw is None else raw, encoding="utf-8")
            proc = subprocess.run(["node", str(ROOT / "scripts/check-c4sino-manifest.mjs"), str(path)],
                                  cwd=tmp, capture_output=True, text=True, timeout=10)
        self.assertEqual(proc.returncode, status, proc.stderr)
        if status:
            self.assertEqual(proc.stdout, "")
            self.assertIn("HOLD", proc.stderr)
            self.assertNotIn("PRIVATE_FIXTURE", proc.stderr)

    def test_canonical_paths_and_hashes(self):
        self.assertEqual(len(self.receipt["routes"]), 44)
        self.assertEqual(len(self.receipt["assets"]), 10)
        self.run_checker(0)

    def test_forgeries_with_matching_claimed_hashes(self):
        for group, index in [("routes", 0), ("routes", -1), ("assets", 0)]:
            with self.subTest(group=group, index=index):
                row = self.receipt[group][index]
                original = row.copy()
                row.update(expectedSha256="0" * 64, actualSha256="0" * 64)
                self.run_checker(1)
                row.update(original)

    def test_missing_decision(self):
        self.receipt["decisions"]["D5"] = " "
        self.run_checker(1)

    def test_duplicate_path(self):
        self.receipt["routes"][0] = self.receipt["routes"][1]
        self.run_checker(1)

    def test_wrong_status(self):
        self.receipt["assets"][0]["status"] = 404
        self.run_checker(1)

    def test_malformed_json(self):
        self.run_checker(1, "PRIVATE_FIXTURE")
