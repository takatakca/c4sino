from contextlib import redirect_stderr, redirect_stdout
import hashlib
import io
from pathlib import Path
import shutil
import sys
import tempfile
import unittest
from unittest.mock import patch
import zipfile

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

    def test_baseline_rejects_hard_link_even_when_bytes_match(self):
        (self.root / "other.html").hardlink_to(self.original)
        problems = check.differences(self.root, self.baseline)
        self.assertEqual(len(problems), 1)
        self.assertIn("share a file", problems[0])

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


class ManifestTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.manifest = Path(directory.name) / "copy.csv"
        self.root = Path(directory.name) / "site"
        self.root.mkdir()
        overlay = check.overlay
        target = overlay.load_manifest(overlay.SUMS)
        checksum = hashlib.sha256(overlay.ARCHIVE.read_bytes()).hexdigest()
        self.lines = ["Chemin relatif,SHA-256 cible,SHA-256 ZIP,HTTP avant,SHA-256 public avant"]
        self.before = {}
        additions = {"css/overlay.css", "fr/index.html", "es/index.html", "es/privacy.html"}
        for name, digest in target.items():
            if name in additions:
                self.before[name] = None
                suffix = "404,"
            else:
                body = f"original {name}".encode()
                self.write(name, body)
                self.before[name] = hashlib.sha256(body).hexdigest()
                suffix = f"200,{self.before[name]}"
            self.lines.append(f"{name},{digest},{checksum},{suffix}")
        self.pin_fixture(self.lines)

    def write(self, name, body):
        path = self.root / name
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(body)

    def pin_fixture(self, lines):
        # Synthetic originals only. The real Drive export stays outside the repository.
        data = ("\r\n".join(lines) + "\r\n").encode("utf-8-sig")
        self.manifest.write_bytes(data)
        self.enterContext(patch.object(check, "MANIFEST_SHA256", hashlib.sha256(data).hexdigest()))

    def invoke(self, *flags):
        out = io.StringIO()
        with redirect_stdout(out):
            result = check.main(["--copy", str(self.root), "--csv", str(self.manifest), *flags])
        return result, out.getvalue()

    def snapshot(self, root=None):
        return {p: p.read_bytes() if p.is_file() else None for p in (root or self.root).rglob("*")}

    def test_manifest_binds_the_archive_with_either_line_ending(self):
        self.assertEqual(check.read_baseline(self.manifest), self.before)
        self.manifest.write_bytes(("\n".join(self.lines) + "\n").encode())
        self.assertEqual(check.read_baseline(self.manifest), self.before)
        self.manifest.write_bytes(self.manifest.read_bytes() + b"\n")
        for mode in ("baseline", "candidate"):
            self.assertEqual(self.invoke("--expect", mode)[0], 1)

    def test_reject_inconsistent_inventory_even_if_digest_matches(self):
        original = next(line for line in self.lines if line.startswith("signup.html,"))
        addition = next(line for line in self.lines if line.startswith("es/index.html,"))
        for old, new in [
            (original, original.replace(",200,", ",503,")),
            (original, original.split(",200,")[0] + ",404,"),
            (original, original[:-1]),
            (addition, addition + "0" * 64),
            (addition, addition.replace(",404,", ",200,") + "0" * 64),
            (original, original.replace("signup.html,", "signup.html,0")),
        ]:
            with self.subTest(row=new):
                self.pin_fixture([new if line == old else line for line in self.lines])
                with self.assertRaises(ValueError):
                    check.read_manifest(self.manifest)
        for rows in (self.lines + [original], self.lines[:-1]):
            self.pin_fixture(rows)
            with self.assertRaises(ValueError):
                check.read_manifest(self.manifest)

    def test_candidate_requires_matching_zip_even_on_complete_copy(self):
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            for name in archive.namelist():
                self.write(name, archive.read(name))
        checksum = hashlib.sha256(check.overlay.ARCHIVE.read_bytes()).hexdigest()
        self.pin_fixture([line.replace(checksum, "0" * 64) for line in self.lines])
        rc, report = self.invoke("--expect", "candidate")
        self.assertEqual(rc, 1)
        self.assertIn("Candidate differs from CSV", report)

    def test_only_complete_states_pass_and_copy_is_unchanged(self):
        self.write("other.txt", b"outside manifest")
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            names = archive.namelist()
            for count in range(len(names) + 1):
                with self.subTest(count=count):
                    before = self.snapshot()
                    rc, report = self.invoke()
                    self.assertEqual(rc, int(count != 0))
                    self.assertEqual(report.count("STOP:"), count)
                    rc, report = self.invoke("--expect", "candidate")
                    self.assertEqual(rc, int(count != 18))
                    self.assertEqual(report.count("STOP:"), 18 - count)
                    self.assertEqual(self.snapshot(), before)
                    if count == len(names):
                        self.assertIn("Do not overwrite", report)
                if count < len(names):
                    self.write(names[count], archive.read(names[count]))

    def test_candidate_rejects_hard_link_even_when_all_bytes_match(self):
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            for name in archive.namelist():
                self.write(name, archive.read(name))
        (self.root / "outside-manifest.html").hardlink_to(self.root / "signup.html")
        rc, report = self.invoke("--expect", "candidate")
        self.assertEqual(rc, 1)
        self.assertIn("signup.html: paths share a file", report)

    def test_candidate_reports_each_missing_or_changed_file(self):
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            for name in archive.namelist():
                self.write(name, archive.read(name))
            for name in archive.namelist():
                with self.subTest(name=name):
                    (self.root / name).unlink()
                    self.assertEqual(self.invoke("--expect", "candidate"),
                                     (1, f"STOP: {name}: missing candidate file\n"))
                    self.write(name, archive.read(name) + b" ")
                    self.assertEqual(self.invoke("--expect", "candidate"),
                                     (1, f"STOP: {name}: different candidate file\n"))
                    self.write(name, archive.read(name))

    def test_rollback_review_at_every_stage_never_writes(self):
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        saved = self.snapshot(backup)
        self.write("unlisted", b"unrelated")
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            names = archive.namelist()
            for count in range(19):
                before = self.snapshot()
                rc, report = self.invoke("--rollback-backup", str(backup))
                self.assertEqual(rc, 0)
                self.assertEqual(report.count("REVIEW "), count)
                for name in names[:count]:
                    kind = "replacement" if self.before[name] else "addition"
                    self.assertIn(f"REVIEW {kind}: {name}\n", report)
                self.assertEqual(self.snapshot(), before)
                self.assertEqual(self.snapshot(backup), saved)
                if count < len(names):
                    self.write(names[count], archive.read(names[count]))

    def test_rollback_unknown_bytes_or_missing_original_block_all_suggestions(self):
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            self.write("welcome.html", archive.read("welcome.html"))
        for name in ("signup.html", "es/privacy.html"):
            self.write(name, b"third state")
            rc, report = self.invoke("--rollback-backup", str(backup))
            self.assertEqual(rc, 1)
            self.assertIn(f"STOP: {name}", report)
            self.assertNotIn("REVIEW", report)
            (self.root / name).unlink()
            if self.before[name]:
                self.assertEqual(self.invoke("--rollback-backup", str(backup))[0], 1)
                shutil.copyfile(backup / name, self.root / name)

    def test_rollback_rejects_bad_backup(self):
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        (backup / "welcome.html").write_bytes(b"not original")
        (backup / "css/overlay.css").touch()
        rc, report = self.invoke("--rollback-backup", str(backup))
        self.assertEqual(rc, 1)
        self.assertIn("STOP backup: welcome.html", report)
        self.assertIn("STOP backup: css/overlay.css", report)
        self.assertNotIn("REVIEW", report)

    def test_rollback_requires_distinct_locations_and_files(self):
        for backup in (self.root, self.root.parent, self.root / "css"):
            self.assertEqual(self.invoke("--rollback-backup", str(backup))[0], 1)
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        (backup / "index.html").unlink()
        (backup / "index.html").hardlink_to(self.root / "index.html")
        rc, report = self.invoke("--rollback-backup", str(backup))
        self.assertEqual(rc, 1)
        self.assertIn("share a file", report)

    def test_rollback_cannot_replace_a_candidate_check(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
            self.invoke("--expect", "candidate", "--rollback-backup", str(self.root))
        self.assertEqual(error.exception.code, 2)

    def test_rollback_refuses_original_shared_under_another_name(self):
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        old = self.root / "signup.previous"
        (self.root / "signup.html").rename(old)
        (backup / "signup.html").unlink()
        (backup / "signup.html").hardlink_to(old)
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            self.write("signup.html", archive.read("signup.html"))
        rc, report = self.invoke("--rollback-backup", str(backup))
        self.assertEqual(rc, 1)
        self.assertIn("STOP", report)
        self.assertIn("signup.html", report)
        self.assertNotIn("REVIEW", report)

    def test_rollback_refuses_shared_addition_with_no_backup_counterpart(self):
        backup = shutil.copytree(self.root, self.root.parent / "backup")
        with zipfile.ZipFile(check.overlay.ARCHIVE) as archive:
            self.write("es/index.html", archive.read("es/index.html"))
        (backup / "other").hardlink_to(self.root / "es/index.html")
        rc, report = self.invoke("--rollback-backup", str(backup))
        self.assertEqual(rc, 1)
        self.assertIn("STOP", report)
        self.assertIn("es/index.html", report)
        self.assertNotIn("REVIEW", report)
