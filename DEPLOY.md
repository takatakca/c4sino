# C4SINO deployment

## Current production baseline
Drive's operations journal records the Mochahost UPDATE5 deployment as verified on 2026-12-05, 23:12–23:14 EST. Six files were uploaded (131,160 bytes total); the 17-tile lobby, welcome popup, wheel-to-result flow, `winners-gold.jpg`, and 19+ signup notice were observed. The old `winners-room.jpg` returned 404. The cPanel did not expose LiteSpeed Cache Manager; cache-busting was applied to the uploaded CSS/JS assets.

That UPDATE5 deployment is **not** the same as the safety revision in PR #1.

## Safety revision
PR #1 changes the homepage to an information-only page, adds responsible-gambling, affiliate-disclosure, privacy and terms pages, and disables registration. It has not been deployed. The existing ZIP is stale relative to these changes and must not be uploaded as the safety revision.

Before deployment:
1. Review and merge the safety PR only after source and checks are verified.
2. Rebuild the Mochahost package from the exact merged commit.
3. Verify the ZIP manifest and inspect the archive contents.
4. Upload through the authorized Mochahost owner route; no purchase or paid service is required.
5. Verify the live homepage, all new pages, and signup/welcome behavior.
6. Record timestamps, response codes, release/commit identity and file hashes.

## GitHub Pages
`.github/workflows/pages.yml` is manual-only (`workflow_dispatch`). It does not deploy on push. Do not enable a second production host without an explicit architecture decision.

## Production requirements not yet met
- No commercial operator destinations have been approved or activated.
- Legal entity details and final counsel-reviewed Terms/Privacy are missing.
- Province-specific operator authorization and marketing permissions must be verified before any affiliate promotion.
- The current registration system is disabled. Do not configure legacy Supabase/localStorage code.
- If future lead capture is authorized, implement an API using self-hosted PostgreSQL on Coolify only. MongoDB is prohibited. SMTP only for email.

— Taktak


## Verified safety package — 2026-12-06
- GitHub Actions run: `47673358149` — SUCCESS.
- Source commit used by the package build: `5beb70b3ff2b06d2d72c6a2e7d6e7bf0c9c8c33b` (main).
- Artifact: `c4sino-mochahost-safety`, artifact ID `15997598462`, expires 2026-12-13.
- Deployment ZIP: `c4sino-mochahost-safety-deploy.zip`, 1,683,636 bytes, 49 archive entries.
- SHA-256: `872ca7a2bf8cb1857ea1139eb1097a9a0493dad24adba42ad87c6e48f6e94204`.
- CI verified HTML/local links/sitemap/registration safety, then built and inspected the archive. The package contains the safety landing page, disabled signup/welcome pages, responsible-gambling/disclosure/privacy/terms pages, CSS, static assets, robots.txt, sitemap.xml and CNAME.
- This ZIP is prepared, not deployed. Owner must upload it to Mochahost and purge/refresh the HTML cache; after that, perform live URL verification and record the served release/hash.


## Bilingual safety release — 2026-12-06
- French remains the default homepage; complete English equivalents are under `/en/`.
- GitHub Actions run `47684394578` completed SUCCESS for source `f59426c08c97632a7f18d9d3d41b476d20dbe7a8`: HTML/local links/anchors, both language homepages, registration safety, sitemap, package build and package-content checks passed.
- Artifact ID `16002062396`, name `c4sino-mochahost-safety`, expires 2026-12-13.
- Inner Mochahost ZIP: `c4sino-mochahost-safety-bilingual-inner.zip`; 55 entries; 1,689,832 bytes; ZIP integrity PASS.
- Inner ZIP SHA-256: `0d2efeb42fe3f3a628608a83df59452ce118e94b20491ea31efc95669010bd9b`.
- The artifact download is a wrapper ZIP containing the actual deployment ZIP; use the inner file linked in the handoff, not the wrapper.
- This is a prepared package, **not a live deployment**. The C4SINO domain could not be resolved by the available live-check route during this pass; do not claim the new version is online. Owner-side Mochahost upload and a subsequent independent live verification remain mandatory.
