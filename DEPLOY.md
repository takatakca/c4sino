# Deploying C4SINO

The site is plain static HTML/CSS/JS at the repo root — it hosts anywhere.
Nothing auto-publishes; you choose when it goes live.

## Option A — GitHub Pages (ready to activate)

A manual deploy workflow is already in the repo: `.github/workflows/pages.yml`.
It is **manual-only** (does not run on push), so the site stays private until
you deliberately publish.

To publish:
1. GitHub → repo **Settings → Pages** → **Source: GitHub Actions**.
2. GitHub → **Actions** tab → **Deploy C4SINO to GitHub Pages** → **Run workflow**.
3. When it finishes, the live URL is shown in the workflow summary
   (typically `https://takatakca.github.io/c4sino/`).

To make it auto-publish on every push instead, add this under `on:` in
`.github/workflows/pages.yml`:

```yaml
  push:
    branches: [main]
```

### Simpler alternative (no workflow)
Settings → Pages → **Source: Deploy from a branch** → Branch `main` / folder `/ (root)`.
(The `.nojekyll` file is already present so assets serve correctly.)

## Option B — Vercel / Netlify
Import the repo; framework preset **None/Other**; output directory **/** (root).
No build command needed.

## Before real-money / production
- Fill `js/config.js` with your Supabase URL + anon key (see `README.md`),
  and run `supabase/schema.sql` once in the Supabase SQL editor.
- Add real Terms, Privacy, Responsible Gaming pages and your licensing details.
- The `leads.html` page is a local testing dashboard — keep it `noindex`
  (already set) or remove it in production.
