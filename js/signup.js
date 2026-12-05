/* ============================================================
   C4SINO — signup handling
   Validates name / email / phone, stores the lead, then sends
   the player to the confirmation page.

   Storage priority:
     1. Supabase REST (when js/config.js is filled in)
     2. localStorage fallback (preview mode)
   ============================================================ */
(function () {
  const form = document.getElementById("signupForm");
  if (!form) return;

  const cfg = window.C4SINO_CONFIG || {};
  const statusEl = document.getElementById("formStatus");
  const submitBtn = document.getElementById("submitBtn");

  // Carry the prize won on the wheel through to signup (set by the claim modal).
  let wonPrize = "";
  try { wonPrize = sessionStorage.getItem("c4sino_prize") || ""; } catch (_) {}
  const prizeBanner = document.getElementById("wonPrize");
  if (prizeBanner && wonPrize) {
    prizeBanner.innerHTML = '🎉 You won <span class="amt">' + wonPrize + '</span> — finish signup to claim it!';
    prizeBanner.hidden = false;
  }

  const fields = {
    name: document.getElementById("name"),
    email: document.getElementById("email"),
    phone: document.getElementById("phone"),
    cc: document.getElementById("cc"),
    consent: document.getElementById("consent"),
  };

  function setError(id, message) {
    const wrap = document.getElementById("f-" + id);
    if (!wrap) return;
    wrap.classList.toggle("err", !!message);
    const msg = wrap.querySelector(".msg");
    if (msg) msg.textContent = message || "";
  }

  function validate() {
    let ok = true;
    const name = fields.name.value.trim();
    const email = fields.email.value.trim();
    const phone = fields.phone.value.trim();

    if (name.length < 2) { setError("name", "Please enter your full name."); ok = false; }
    else setError("name", "");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { setError("email", "Enter a valid email address."); ok = false; }
    else setError("email", "");

    const digits = phone.replace(/\D/g, "");
    if (digits.length < 6) { setError("phone", "Enter a valid phone number."); ok = false; }
    else setError("phone", "");

    if (!fields.consent.checked) { statusEl.textContent = "Please confirm you are 19+ and agree to the terms."; statusEl.className = "form-status bad"; ok = false; }
    else if (ok) { statusEl.textContent = ""; statusEl.className = "form-status"; }

    return ok;
  }

  async function saveToSupabase(lead) {
    const url = cfg.SUPABASE_URL;
    const key = cfg.SUPABASE_ANON_KEY;
    const table = cfg.LEADS_TABLE || "leads";
    if (!url || !key) return { via: "local" };

    const res = await fetch(`${url}/rest/v1/${table}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": key,
        "Authorization": "Bearer " + key,
        "Prefer": "return=minimal",
      },
      body: JSON.stringify(lead),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error("Supabase " + res.status + ": " + text);
    }
    return { via: "supabase" };
  }

  function saveLocally(lead) {
    try {
      const all = JSON.parse(localStorage.getItem("c4sino_leads") || "[]");
      all.push(lead);
      localStorage.setItem("c4sino_leads", JSON.stringify(all));
    } catch (e) { /* ignore */ }
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (!validate()) return;

    const cc = fields.cc.value.replace(/[a-z]/g, ""); // strip the "ca" disambiguator
    // Note the prize the player was promised. The leads table has no prize
    // column, so fold it into `source` to avoid breaking the insert.
    const lead = {
      name: fields.name.value.trim(),
      email: fields.email.value.trim().toLowerCase(),
      phone: cc + " " + fields.phone.value.trim(),
      source: wonPrize ? ("landing · won: " + wonPrize) : "landing",
      created_at: new Date().toISOString(),
    };

    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="c4-spin" aria-hidden="true"></span>Creating your account…';
    statusEl.textContent = "";
    statusEl.className = "form-status";

    // Always keep a local copy, then try the cloud.
    saveLocally(lead);

    try {
      const r = await saveToSupabase(lead);
      // Stash the name for a personalised welcome page
      try { sessionStorage.setItem("c4sino_name", lead.name); } catch (_) {}
      window.location.href = "welcome.html";
      void r;
    } catch (err) {
      // Even if the cloud call fails, we already saved locally — don't lose the lead.
      console.warn(err);
      try { sessionStorage.setItem("c4sino_name", lead.name); } catch (_) {}
      window.location.href = "welcome.html";
    }
  });

  // Clear a field error as the user fixes it
  ["name", "email", "phone"].forEach((id) => {
    fields[id].addEventListener("input", () => setError(id, ""));
  });
})();
