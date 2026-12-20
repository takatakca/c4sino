#!/usr/bin/env python3
"""Fail-closed manifest tests for the C4SINO 18-route overlay."""
from contextlib import redirect_stderr, redirect_stdout
import io
import pathlib
import tempfile
import unittest
from unittest.mock import MagicMock, patch
from email.message import Message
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

    def test_report_records_exact_observed_and_expected_hash_without_body(self):
        route = "index.html"
        body = self.bodies[route] + b" private-body-marker"
        lines, failures = live.verify_routes("http://test", self.expected, lambda _: (200, body))
        line = next(line for line in lines if line.startswith("FAIL /index.html "))
        self.assertEqual(failures, 22)
        self.assertIn(f"HTTP 200; bytes={len(body)}", line)
        self.assertIn(f"sha256={live.hashlib.sha256(body).hexdigest()}", line)
        self.assertIn(f"expected-sha256={self.expected[route]}", line)
        self.assertIn("SHA-256 mismatch", line)
        self.assertNotIn("private-body-marker", line)

    def test_report_does_not_hash_unavailable_or_oversized_responses(self):
        for status, body, label in [
            (0, b"", "HTTP unavailable"),
            (404, b"", "HTTP 404"),
            (200, b"x" * 2_000_001, "HTTP 200"),
        ]:
            with self.subTest(status=status, size=len(body)):
                lines, failures = live.verify_routes("http://test", self.expected, lambda _: (status, body))
                self.assertEqual(failures, 22)
                self.assertTrue(all(label in line and "; sha256=unavailable;" in line for line in lines))

    def test_baseline_and_interstitial_are_failures_not_alternate_successes(self):
        prior = b"earlier content"
        wait = b"<head><title>One moment, please...</title></head>private-marker"
        def get(url):
            if url in ("http://test/index.html", "http://test/"):
                return 200, prior
            if url.endswith("/css/overlay.css"):
                return 404, b""
            return 200, wait

        with patch.object(live, "previous_hashes", return_value={"index.html": live.hashlib.sha256(prior).hexdigest()}):
            lines, failures = live.verify_routes("http://test", self.expected, get)
        self.assertEqual(failures, 22)
        self.assertEqual(sum("matches prior site" in line for line in lines), 2)
        self.assertEqual(sum("interstitial title" in line for line in lines), 19)
        self.assertTrue(any("HTTP 404" in line for line in lines))
        self.assertNotIn("private-marker", "\\n".join(lines))

    def test_prior_site_reference_is_optional_and_bound_to_target_hashes(self):
        expected = live.load_manifest(live.SUMS)
        previous = live.previous_hashes(expected)
        self.assertEqual(len(previous), 14)
        self.assertNotIn("css/overlay.css", previous)
        self.assertNotIn("index.html", live.previous_hashes({**expected, "index.html": "0" * 64}))
        with patch.object(live, "BASELINE", live.ROOT / "missing.csv"):
            self.assertEqual(live.previous_hashes(expected), {})

    def test_public_home_title_is_bounded_and_single_line(self):
        body = b"<html><head><title>C4SINO &amp; Help\nOfficial</title></head><body>not logged</body></html>"
        self.assertEqual(live.public_title(body), '"C4SINO & Help Official"')
        title = live.public_title(("<head><title>" + "a" * 200 + "</title></head>").encode())
        self.assertEqual(len(title), 162)
        self.assertEqual(live.public_title(b"<body><title>not head</title></body>"), "unavailable")
        self.assertEqual(live.public_title(b"<head><title>a</title><title>b</title></head>"), "unavailable")
        self.assertEqual(live.public_title(b"<head><title>unfinished"), "unavailable")
        escaped = live.public_title("<head><title>Title\u202e\x1b</title></head>".encode())
        self.assertNotIn("\u202e", escaped)
        self.assertNotIn("\x1b", escaped)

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


class TransportTests(unittest.TestCase):
    def response(self, body, lengths=()):
        response = MagicMock()
        response.geturl.return_value = "https://c4sino.ca/"
        response.getcode.return_value = 200
        response.headers = Message()
        for length in lengths:
            response.headers.add_header("Content-Length", length)
        response.read.return_value = body
        opener = MagicMock()
        opener.open.return_value.__enter__.return_value = response
        with patch.object(live.urllib.request, "build_opener", return_value=opener):
            return live.fetch("https://c4sino.ca/")

    def test_complete_response_with_or_without_length(self):
        for lengths in ((), ("3",)):
            with self.subTest(lengths=lengths):
                self.assertEqual(self.response(b"abc", lengths), (200, b"abc"))

    def test_incomplete_or_ambiguous_declared_length_is_unverified(self):
        for lengths in (("4",), ("2",), ("invalid",), ("3", "3"), ("-1",)):
            with self.subTest(lengths=lengths):
                self.assertEqual(self.response(b"abc", lengths), (0, b""))


class TwoDomainTests(unittest.TestCase):
    def setUp(self):
        self.urls = {}
        with live.zipfile.ZipFile(live.ARCHIVE) as archive:
            for base in ("https://c4sino.ca", "https://www.c4sino.ca"):
                for name in archive.namelist():
                    self.urls[base + "/" + name] = (200, archive.read(name))
                for prefix in ("/", "/fr/", "/es/", "/en/"):
                    self.urls[base + prefix] = (200, archive.read(prefix[1:] + "index.html"))
        self.calls = []
        self.enterContext(patch.object(live, "fetch", self.get))

    def get(self, url):
        self.calls.append(url)
        return self.urls[url]

    def invoke(self, *flags):
        output = io.StringIO()
        with redirect_stdout(output):
            result = live.main(list(flags))
        return result, output.getvalue()

    def test_two_complete_hosts_and_saved_report(self):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "report.txt"
            code, report = self.invoke("--both-domains", "--out", str(path))
            self.assertEqual(path.read_text(encoding="utf-8"), report)
        self.assertEqual(code, 0)
        self.assertCountEqual(self.calls, self.urls.keys())
        self.assertEqual(len(self.calls), 44)
        self.assertIn("PASS total: 44/44", report)
        self.assertIn(live.hashlib.sha256(live.ARCHIVE.read_bytes()).hexdigest(), report)

    def test_interrupted_second_host_retains_first_host_evidence(self):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "interrupted.txt"
            evidence_during_request = []

            def interrupt_on_second_host(url):
                if url.startswith("https://www.c4sino.ca/"):
                    evidence_during_request.append(path.read_text(encoding="utf-8"))
                    raise KeyboardInterrupt
                return self.get(url)

            with patch.object(live, "fetch", interrupt_on_second_host), self.assertRaises(KeyboardInterrupt):
                self.invoke("--both-domains", "--out", str(path))

            partial = path.read_text(encoding="utf-8")
            self.assertEqual(evidence_during_request, [partial])
        self.assertEqual(len(self.calls), 22)
        self.assertIn("PASS archive: exact 18 paths", partial)
        self.assertIn("PASS https://c4sino.ca: 22/22 paths", partial)
        self.assertIn("Origin https://www.c4sino.ca", partial)
        self.assertNotIn("PASS total", partial)
        self.assertNotIn("Finished UTC", partial)

    def test_two_origins_must_be_distinct_and_exact_before_fetch(self):
        apex, www = "https://c4sino.ca", "https://www.c4sino.ca"
        for hosts in ((), (www,), (apex, apex), (www, www), (apex, www, apex),
                      (apex, "https://other.invalid")):
            with self.subTest(hosts=hosts), patch.object(live, "PUBLIC_ORIGINS", hosts):
                self.calls.clear()
                rc, report = self.invoke("--both-domains")
                self.assertEqual(rc, 1)
                self.assertNotIn("PASS total", report)
                self.assertEqual(self.calls, [])

    def test_short_or_duplicate_results_cannot_certify_a_domain(self):
        original = live.verify_routes
        for duplicate in (False, True):
            def incomplete(base, expected, getter=None):
                lines, failed = original(base, expected, getter)
                if base == "https://www.c4sino.ca":
                    lines.pop()
                    if duplicate:
                        lines.append(lines[0])
                return lines, failed
            with self.subTest(duplicate=duplicate), patch.object(live, "verify_routes", incomplete):
                rc, report = self.invoke("--both-domains")
                self.assertEqual(rc, 1)
                self.assertNotIn("PASS total", report)

    def test_duplicate_route_with_different_metadata_or_wrong_count_fails(self):
        original = live.verify_routes
        for fault in ("duplicate", "wrong-count"):
            def inconsistent(base, expected, getter=None):
                lines, failed = original(base, expected, getter)
                if base == "https://www.c4sino.ca":
                    if fault == "duplicate":
                        lines[-1] = lines[0] + "; altered metadata"
                    else:
                        lines[0] = lines[0].replace("OK   ", "FAIL ", 1)
                return lines, failed
            with self.subTest(fault=fault), patch.object(live, "verify_routes", inconsistent):
                rc, report = self.invoke("--both-domains")
                self.assertEqual(rc, 1)
                self.assertNotIn("PASS total", report)
                self.assertIn("inconsistent results", report)

    def test_existing_report_is_preserved_before_any_request(self):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "report.txt"
            path.write_bytes(b"previous evidence")
            for flag in ("--both-domains", "--archive-only"):
                with self.subTest(flag=flag):
                    rc, report = self.invoke(flag, "--out", str(path))
                    self.assertEqual(path.read_bytes(), b"previous evidence")
                    self.assertEqual(self.calls, [])
                    self.assertEqual(rc, 1)
                    self.assertIn("FAIL", report)

    def test_missing_output_directory_stops_before_fetch(self):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "missing" / "new-report.txt"
            rc, report = self.invoke("--both-domains", "--out", str(path))
            self.assertEqual(rc, 1)
            self.assertEqual(self.calls, [])
            self.assertNotIn("PASS", report)

    def test_new_report_records_failure_for_either_domain(self):
        with tempfile.TemporaryDirectory() as td:
            path = pathlib.Path(td) / "failed.txt"
            self.urls["https://www.c4sino.ca/es/"] = (404, b"")
            rc, report = self.invoke("--both-domains", "--out", str(path))
            self.assertEqual(rc, 1)
            self.assertIn("FAIL total: 43/44", report)
            self.assertEqual(path.read_text(encoding="utf-8"), report)

    def test_failure_on_either_host_still_checks_both(self):
        for url, failure in [
            ("https://c4sino.ca/es/", (404, b"")),
            ("https://www.c4sino.ca/welcome.html", (200, b"different")),
            ("https://c4sino.ca/", (0, b"")),
            ("https://www.c4sino.ca/en/", (301, b"")),
        ]:
            with self.subTest(url=url), patch.dict(self.urls, {url: failure}):
                self.calls.clear()
                code, report = self.invoke("--both-domains")
                self.assertEqual(code, 1)
                self.assertCountEqual(self.calls, self.urls.keys())
                self.assertIn("FAIL total: 43/44", report)
                origin = "/".join(url.split("/", 3)[:3])
                self.assertIn(f"FAIL {origin}:", report)

    def test_no_fetch_if_alias_is_missing_or_points_to_wrong_index(self):
        for path in ("/", "/fr/", "/es/", "/en/"):
            for replacement in (None, "signup.html"):
                with self.subTest(path=path, replacement=replacement), patch.dict(live.ALIASES):
                    if replacement is None:
                        del live.ALIASES[path]
                    else:
                        live.ALIASES[path] = replacement
                    self.assertEqual(self.invoke("--both-domains")[0], 1)
                    self.assertEqual(self.calls, [])

    def test_no_fetch_when_offline_or_archive_invalid(self):
        self.assertEqual(self.invoke("--archive-only")[0], 0)
        with patch.object(live, "verify_archive", side_effect=ValueError("invalid ZIP")):
            self.assertEqual(self.invoke("--both-domains")[0], 1)
        self.assertEqual(self.calls, [])

    def test_modes_are_exclusive(self):
        for flags in (["--archive-only"], ["--base", "https://c4sino.ca"]):
            with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit) as error:
                self.invoke("--both-domains", *flags)
            self.assertEqual(error.exception.code, 2)
        self.assertEqual(self.calls, [])

    def test_single_domain_stays_scoped(self):
        for base in ("https://www.c4sino.ca", "https://c4sino.ca"):
            self.calls.clear()
            code, report = self.invoke("--base", base + "/")
            self.assertEqual(code, 0)
            self.assertIn(f"PASS {base}: 22/22", report)
            self.assertEqual(len(self.calls), 22)
            self.assertTrue(all(url.startswith(base + "/") for url in self.calls))


if __name__ == "__main__":
    unittest.main()
