/* ============================================================
   C4SINO — configuration
   ------------------------------------------------------------
   Fill these two values in AFTER you create the Supabase project.
   Until then, submissions fall back to the browser (localStorage)
   so you can preview the full flow.

   Where to find them in Supabase:
     Project Settings → API
       SUPABASE_URL      = "Project URL"
       SUPABASE_ANON_KEY = "anon public" key   (safe for the browser)

   The anon/public key is designed to be exposed in frontend code.
   Never put the "service_role" key here.
   ============================================================ */
window.C4SINO_CONFIG = {
  SUPABASE_URL: "",       // e.g. "https://abcdefgh.supabase.co"
  SUPABASE_ANON_KEY: "",  // e.g. "eyJhbGciOiJIUz..."
  LEADS_TABLE: "leads",
};
