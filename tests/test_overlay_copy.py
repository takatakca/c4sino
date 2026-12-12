import hashlib
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import check_overlay_copy as check


class CopyTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        self.original = self.root / "signup.html"
        self.original.write_bytes(b"original")
        self.baseline = {"signup.html": hashlib.sha256(b"original").hexdigest(),
                         "es/index.html": None}

    def test_exact_copy_and_absent_directory(self):
        self.assertEqual(check.differences(self.root, self.baseline), [])
        self.assertFalse((self.root / "es").exists())
        self.assertEqual(self.original.read_bytes(), b"original")

    def test_changed_file_and_collision(self):
        self.original.write_bytes(b"changed")
        (self.root / "es").mkdir()
        (self.root / "es/index.html").touch()
        self.assertEqual(check.differences(self.root, self.baseline), [
            "signup.html: different original",
            "es/index.html: planned addition already exists",
        ])

    def test_missing_original(self):
        self.original.unlink()
        self.assertEqual(check.differences(self.root, self.baseline), ["signup.html: missing original"])

    def test_link_is_not_an_absent_directory(self):
        (self.root / "es").symlink_to(self.root / "missing", target_is_directory=True)
        with self.assertRaisesRegex(ValueError, "Symbolic link"):
            check.differences(self.root, self.baseline)

    def test_edited_csv(self):
        with self.assertRaisesRegex(ValueError, "Unexpected CSV"):
            check.read_baseline(self.original)

    def test_manifest_binds_the_archive_with_either_line_ending(self):
        overlay = check.overlay
        target = overlay.load_manifest(overlay.SUMS)
        checksum = hashlib.sha256(overlay.ARCHIVE.read_bytes()).hexdigest()
        lines = ["Chemin relatif,SHA-256 cible,SHA-256 ZIP,HTTP avant,SHA-256 public avant"]
        for name, digest in target.items():
            lines.append(f"{name},{digest},{checksum},404,")
        text = "\n".join(lines) + "\n"
        canonical = text.replace("\n", "\r\n").encode("utf-8-sig")
        manifest = self.root / "copy.csv"
        with patch.object(check, "MANIFEST_SHA256", hashlib.sha256(canonical).hexdigest()):
            for data in (canonical, text.encode()):
                manifest.write_bytes(data)
                self.assertEqual(check.read_baseline(manifest), dict.fromkeys(target))
            manifest.write_bytes(canonical.replace(b"404", b"200"))
            with self.assertRaisesRegex(ValueError, "Unexpected CSV"):
                check.read_baseline(manifest)
