# C4SINO

C4SINO is currently an information-only website. It is not a casino operator and does not offer wagering, deposits, player accounts, bonuses, prizes, or game play.

## Current public pages
- `en/index.html` and the `en/` folder — complete English-language equivalents; French remains the default landing page.
- `index.html` — information-only home page; no gambling calls to action.
- `responsible-gambling.html` — responsible-gambling information and official Québec support resources.
- `affiliate-disclosure.html` — current and future commercial relationship disclosure.
- `privacy.html` — interim privacy notice for a site without registration forms.
- `terms.html` — interim information-site terms; not a substitute for final legal terms.

## Safety state
- `signup.html` and `welcome.html` explicitly state registration is unavailable.
- `js/signup.js` blocks submission and disables all form controls.
- The French and English homepages do not contain the former prize wheel, bonus promises, fictitious winner cards, or operator redirects.
- No operator destination is activated until the operator, province eligibility, regulatory status, and approved marketing terms are verified.
- The old `js/config.js`, `js/signup.js`, and `supabase/schema.sql` materials are legacy artifacts. Supabase is not an approved production backend for this project. Do not configure them or collect leads with them.
- Any future lead capture requires an approved API backed by self-hosted PostgreSQL on Coolify, appropriate privacy notices, access controls, retention rules, and security review. MongoDB is prohibited. Email, if ever needed, must use SMTP.

## Local preview
This is a static HTML/CSS site. From the repository root:

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deployment discipline
The production UPDATE5 deployment was verified on Mochahost on 2026-12-05 at 23:12–23:14 EST (see Drive journal). The new information-only safety revision is a separate change and has **not** been deployed. Rebuild the deployment package from the approved branch before any subsequent upload. Do not upload the old `dist/c4sino-mochahost.zip` as a substitute for the new revision.

## Before any commercial activation
1. Confirm the legal entity and responsible contact.
2. Confirm the intended province(s), local legal age and advertising rules.
3. Verify each operator's active authorization in each target territory and obtain written approval for the specific affiliate links and creative.
4. Complete final legal/privacy terms and independent compliance review.
5. Only then consider enabling approved, age-appropriate operator information. No real-money gameplay or registration is implemented here.

— Taktak
