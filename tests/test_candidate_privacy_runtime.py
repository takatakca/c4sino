"""Les politiques de confidentialité du candidat doivent décrire ce que le site fait vraiment.

Référence : docs/runtime/candidate-runtime.json, produit par
scripts/observe_candidate_runtime.py sur l'arbre fusionné (copie de production + ZIP).
Le test échoue si :
- la preuve ne porte pas sur le ZIP versionné (candidat reconstruit sans nouvelle observation) ;
- une clé de stockage ou un service tiers observé n'est pas déclaré dans les trois langues ;
- une politique déclare une clé ou un service qui n'existe plus (texte périmé après D2a) ;
- une affirmation absolue démentie par l'observation réapparaît ;
- le marqueur D2b (titre + coordonnées professionnelles du responsable) n'est pas dans le même
  état dans les trois langues, ou le responsable nommé disparaît.
"""
from __future__ import annotations

import hashlib
import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parent.parent
EVIDENCE = ROOT / "docs" / "runtime" / "candidate-runtime.json"
ZIP = ROOT / "dist" / "c4sino-restored-overlay.zip"
POLICIES = {
    "fr": ROOT / "restored-additions" / "privacy.html",
    "en": ROOT / "restored-additions" / "en" / "privacy.html",
    "es": ROOT / "restored-additions" / "es" / "privacy.html",
}
D2B_MARKER = "c4sino:d2b:en-attente"
DISMISSED_CLAIMS = [
    "rien n'est déposé dans votre navigateur",
    "nothing is stored in your browser",
    "nada se guarda en su navegador",
    "conforme à la Loi 25",
    "aligned with Quebec's Law 25",
    "alineada con la Ley 25",
]
KNOWN_THIRD_PARTY = ["fonts.googleapis.com", "fonts.gstatic.com"]


def _text(path: pathlib.Path) -> str:
    return path.read_text(encoding="utf-8")


class CandidatePrivacyMatchesObservedRuntime(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.evidence = json.loads(EVIDENCE.read_text(encoding="utf-8"))
        pages = cls.evidence["pages"].values()
        cls.keys = set()
        cls.hosts = set()
        cls.cookies = False
        for p in pages:
            cls.keys |= set(p["session_storage_keys"]) | set(p["local_storage_keys"])
            cls.keys |= {w.split(":", 1)[1] for w in p["storage_writes_in_loaded_code"]}
            cls.hosts |= set(p["third_party_hosts"])
            cls.cookies |= bool(p["cookies"])
        cls.texts = {lang: _text(path) for lang, path in POLICIES.items()}

    def test_evidence_is_for_the_versioned_candidate(self):
        self.assertEqual(
            self.evidence["candidate_zip_sha256"], hashlib.sha256(ZIP.read_bytes()).hexdigest(),
            "Le candidat a été reconstruit : relancer scripts/observe_candidate_runtime.py "
            "sur le nouvel arbre fusionné, puis revoir les politiques.")

    def test_every_page_was_observed(self):
        for page, r in self.evidence["pages"].items():
            self.assertEqual(r["http_status"], 200, page)
        self.assertIn("/", self.evidence["pages"])

    def test_observed_storage_and_third_parties_are_disclosed_in_all_languages(self):
        for lang, text in self.texts.items():
            for key in sorted(self.keys):
                if key not in text:
                    self.fail(f"{lang} : clé de stockage {key!r} non déclarée")
            for host in sorted(self.hosts):
                if host not in text:
                    self.fail(f"{lang} : service tiers {host!r} non déclaré")

    def test_no_stale_disclosure(self):
        for lang, text in self.texts.items():
            for key in set(re.findall(r"\bc4sino_[a-z_]+\b", text)):
                self.assertIn(key, self.keys, f"{lang} : clé {key!r} déclarée mais plus utilisée")
            for host in KNOWN_THIRD_PARTY:
                if host in text:
                    self.assertIn(host, self.hosts, f"{lang} : {host!r} déclaré mais plus appelé")

    def test_no_cookie_claim_matches_evidence(self):
        self.assertFalse(self.cookies, "Des témoins ont été observés : la mention « aucun témoin » "
                                       "des trois politiques doit être revue.")

    def test_dismissed_absolute_claims_do_not_return(self):
        for lang, text in self.texts.items():
            for claim in DISMISSED_CLAIMS:
                if claim in text:
                    self.fail(f"{lang} : affirmation démentie {claim!r}")

    def test_d2b_state_is_consistent_across_languages(self):
        states = {lang: (D2B_MARKER in text) for lang, text in self.texts.items()}
        self.assertEqual(len(set(states.values())), 1, f"marqueur D2b incohérent : {states}")
        for lang, text in self.texts.items():
            if "Pierre Lévesque" not in text:
                self.fail(f"{lang} : responsable absent")


if __name__ == "__main__":
    unittest.main()
