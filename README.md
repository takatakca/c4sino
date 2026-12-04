# C4SINO

An original, premium cosmic-themed casino landing page with a lead-capture funnel.

> **Note:** This is C4SINO's own brand and design — not a copy of any existing
> casino. The look, colours, copy, logo and the interactive Wheel of Fortune
> are all original. C4SINO is a demonstration brand; add your own licensing,
> legal pages and responsible-gaming information before going live.

## Flow

1. **`index.html`** — landing page: hero, interactive spinning Wheel of Fortune,
   welcome bonuses, games lobby, how-it-works, trust/payments, FAQ, footer.
2. **`signup.html`** — the only form: **name, email, phone** (+ 18+ consent).
3. **`welcome.html`** — confirmation page ("You're in — automatically signed up").
   Leads are stored on submit.

## Project structure

```
index.html          Landing page
signup.html         Signup form (name / email / phone)
welcome.html        Confirmation / thank-you page
css/styles.css      All styling (cosmic/premium theme, responsive)
js/wheel.js         Canvas Wheel of Fortune (weighted random, eased spin)
js/main.js          Games grid, category tabs, FAQ
js/config.js        ← put your Supabase URL + anon key here
js/signup.js        Validation + save (Supabase, with local fallback)
js/welcome.js       Confetti + personalised greeting
supabase/schema.sql Table + security policy to run in Supabase
```

## Run locally

It's plain static HTML — no build step. Either open `index.html` directly, or
serve the folder:

```bash
python3 -m http.server 8000
```

Then visit <http://localhost:8000>.

## Connecting lead storage (Supabase)

Until this is set up, submissions are saved to the browser's `localStorage`
(preview only). To store leads in the cloud:

1. Create a project at <https://supabase.com>.
2. In **SQL Editor**, run `supabase/schema.sql` (creates the `leads` table and a
   policy that lets the public site *insert* leads but not read them).
3. In **Project Settings → API**, copy **Project URL** and the **anon public**
   key.
4. Paste both into `js/config.js`:

   ```js
   window.C4SINO_CONFIG = {
     SUPABASE_URL: "https://YOURPROJECT.supabase.co",
     SUPABASE_ANON_KEY: "eyJhbGci...",
     LEADS_TABLE: "leads",
   };
   ```

5. View submitted leads anytime in Supabase → **Table editor → leads**.

> Use the **anon/public** key only (it's meant for browsers). Never put the
> `service_role` key in frontend files.

## Deploy

Any static host works: GitHub Pages, Netlify, Vercel, Cloudflare Pages.
Just publish the repository root.

## Responsible gaming

This template includes an 18+ notice and a responsible-gaming line in the
footer. Replace the placeholder legal links (`#`) with real Terms, Privacy
Policy, and Responsible Gaming pages, and the correct licensing details for
your jurisdiction before operating a real money service.
