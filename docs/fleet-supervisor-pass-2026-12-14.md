# C4SINO — Fleet supervisor pass / ÉCRAN 13 — 2026-12-14

**Verdict: NO-GO LIVE — production overlay not deployed or certified.** This report covers the public C4SINO root on Mochahost (c4sino.ca and www.c4sino.ca), not the separate Golden Stream/game/war services.

## Executive result

- **Production acceptance: 0/44 routes passed; 100% remains.** This is the percentage against the additive-overlay release gate, not a claim that the owner-restored site itself is offline.
- **Offline release artifact: PASS 18/18 files and 18/18 SHA-256 entries.** The candidate overlay ZIP is 72,456 bytes with SHA-256 9620cdfe8e1af5d87ef138cf4397bd917b0c6db192cd40fd1196b5b0c08a3e28.
- The fresh public probe ran from a GitHub-hosted runner at **2026-12-14 07:08:04 UTC** (run #59, attempt 2, workflow run ID 49087770202, job 151459919427). It tested 22 paths on each hostname: **0/22 on https://c4sino.ca and 0/22 on https://www.c4sino.ca**. Total: **0/44**.
- Static/offline validation job in the same run remained successful. Main's latest verified push CI is run 49070888068 on main 95a90c3120ef9b9dbfd3216a731b858ed5bb7a89 (success).
- The production release is not a Coolify deployment. Repo docs specify a manually operated Mochahost root. Coolify/PostgreSQL is only a prerequisite if data collection is ever reintroduced; the current informational site does not collect data. No Coolify action or credential was available or appropriate for the static production root.

## Live evidence — exact URLs checked

The GitHub-hosted read-only verifier checked these 18 file paths on **both** public hosts:

    /index.html
    /signup.html
    /welcome.html
    /fr/index.html
    /es/index.html
    /es/privacy.html
    /privacy.html
    /en/privacy.html
    /responsible-gambling.html
    /en/responsible-gambling.html
    /terms.html
    /en/terms.html
    /affiliate-disclosure.html
    /en/affiliate-disclosure.html
    /en/index.html
    /leads.html
    /css/overlay.css
    /css/safety.css

It also checked these four directory aliases on both hosts:

    /
    /fr/
    /es/
    /en/

Fresh attempt 2 findings, repeated identically for apex and www:

- HTTP 404: /fr/index.html, /es/index.html, /es/privacy.html, /css/overlay.css, plus aliases /fr/ and /es/.
- The other 16 paths returned content that did **not** match the candidate's required SHA-256 and/or expected markers.
- On /signup.html, forbidden <form, <input, and <script markers remain in the response; the candidate expects the registration-disabled page.
- On /welcome.html, the candidate's “No account has been created” and help markers are missing and a <script marker remains.
- The FR/EN privacy and responsible-gambling, terms, disclosure and CSS responses also do not match the candidate. The exact route-by-route result is stored in the run artifact below.

**Fresh CI report artifact:** [run #59 public live proof — attempt 2](https://github.com/takatakca/c4sino/actions/runs/49087770202/artifacts/16725008111).  
**Workflow run:** [49087770202](https://github.com/takatakca/c4sino/actions/runs/49087770202).

This confirms a real production content mismatch against the candidate. It does not establish that every mismatched response is the historic original byte-for-byte, and it is not a declaration that the domains are generally offline. A separate direct probe from this ChatGPT execution environment could not resolve either hostname (curl error 6 / HTTP 000); that local resolver failure is not used as evidence of a public outage. No anti-bot workaround was attempted.

## Root cause and safe deployment decision

C4SINO's production root was restored by the owner on 2026-12-07. The repository's README and DEPLOY.md explicitly prohibit replacing it with the informational ZIP and state that Mochahost publication is a manual owner/operator action. GitHub push CI packages and tests files; it does not automatically publish to Mochahost. The current overlay was validated offline but there is no evidence it was ever transferred to production.

The exact release gate is documented in docs/overlay-proof-2026-12-12.md:

- **D1:** decisions and evidence for footer seals/claims.
- **D2:** actual browser/session storage and hosting/anti-bot processing, privacy wording and an approved professional contact channel.
- **D3:** treatment of simulated wins/counters/offers and non-approved links.
- **D4:** legal operating entity, jurisdiction and legal review.
- **D5:** explicit authorization of the exact final candidate SHA-256, hostname/root, authorized operator, backup and rollback plan.

The latest accessible GitHub record (issue #2 and its Dec 14 project updates) still records these owner decisions as unprovided. D1–D4 affect the content itself; changing it without the owner's evidence/decision could publish inaccurate legal or commercial claims. D5 requires the operator to inventory the real Mochahost root, preserve a private backup outside the web root, rehearse rollback on a separate copy, and approve an exact final artifact. No cPanel/FTP/WHM access, account credentials, real server-root inventory or backup evidence is available in this session.

**Safest reversible choice:** leave the owner-restored production untouched; do not upload either ZIP; do not purge cache, delete files, change DNS, merge the draft verification PRs, or modify legal/promotional copy. The information ZIP dist/c4sino-mochahost.zip must never be extracted over this restored root. The current overlay ZIP is technically valid but is not a D1–D4 approved final release and is not authorized for publication by D5.

The previously documented 503 for war.c4sino.ca and goldstream.c4sino.ca is historical, outside this 44-route root-site scope, and does not explain the C4SINO root mismatch. game.c4sino.ca / Golden Stream remains explicitly out of scope and was not touched.

## Repository and test evidence

- Repository: [takatakca/c4sino](https://github.com/takatakca/c4sino), default branch main.
- Main before this documentation update: 95a90c3120ef9b9dbfd3216a731b858ed5bb7a89.
- Latest main push workflow: [run #58](https://github.com/takatakca/c4sino/actions/runs/49070888068), success.
- Current Draft PR #6: [read-only 22-route probe](https://github.com/takatakca/c4sino/pull/6), head 2341e57868dd677c7923f5e08f6ff703e1be77e0.
- Current Draft PR #7: [offline-copy/rollback checks and 44-route probe](https://github.com/takatakca/c4sino/pull/7), head c08a2c1235e243f7e63b8a27df558d210534af07. Compared with current main it is **5 commits ahead / 3 behind** (diverged); it must be reconciled and CI rerun on a final candidate before any future merge. Both PRs remain draft/open.
- Run #59 attempt 2: static/offline job SUCCESS; live-read-only job FAILURE at 0/44; proof artifact upload SUCCESS. The offline archive preflight in the job reported exactly 18 paths, 18 SHA-256 entries, and 15 source additions.
- The public runner showed 4 file-path 404s and 2 alias 404s per hostname, with the other 16 paths mismatching. No production file, DNS, service setting, credentials, account, or deployment was changed.

## Work performed in this pass

1. Recovered the project README, deployment guide, status history, overlay decision/proof dossier, CI workflows, latest main commits, PRs #6/#7 and issue #2.
2. Reran only the failed read-only public-verification job (run #59 attempt 2); no production action was part of that retry.
3. Recorded the result in this report and the main status file. No application source, ZIP, manifest, workflow, production page or hosting configuration was modified.
4. No email, external message, purchase, payment, reset, disconnect, DNS change, upload, merge or deployment was performed.

## Remaining work and completion percentage

| Gate | Result | Remaining |
|---|---:|---:|
| Offline overlay archive integrity | 18/18 PASS | 0% |
| Public exact-content route gate | 0/44 PASS | 100% |
| Owner D1–D4 content/legal decisions | Not evidenced | 100% |
| D5 host/root/backup/rollback/publication authorization | Not evidenced | 100% |
| Post-publication browser/runtime/privacy acceptance | Not run; no authorized deployment | 100% |
| **Production release overall** | **NO-GO LIVE** | **100%** |

The next valid release path is: obtain and document D1–D4; finalize and rebuild one exact candidate; reconcile PR #6/#7 or retire the redundant path; obtain D5 for that exact hash and root; have the authorized operator inventory and back up the Mochahost root and rehearse rollback; publish only the approved additive overlay; then require **44/44** exact public checks followed by non-transactional FR/EN/ES browser, privacy/storage and accessibility checks.

## Google Drive record availability

The project history references Drive handoff and decision documents, including the owner D1–D5 sheet. In this session the Google Drive connector reports DISABLED_BY_ADMIN / NOT_AVAILABLE, so I could not re-read or update those Drive files. No Drive write is claimed. This report is the accessible GitHub record; the Drive copy remains outstanding until the administrator enables the connector or an authorized Drive-writing route is provided.

---
