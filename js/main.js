/* ============================================================
   C4SINO — landing interactions (HÉRITAGE — ancien entonnoir)
   Non livré dans le paquet (voir scripts/build_package.py).
   Pop-up d'accueil : vérité free-play (chantier 1, 2026-12-22) —
   aucun bonus actif, crédits virtuels, 18+ Québec.
   ============================================================ */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- lazy background images ----------
     Tiles/cards carry their image in data-bg and only fetch it when they
     scroll near the viewport. Keeps ~1MB of below-the-fold art off the
     initial load. Safe fallback sets everything eagerly if IO is missing. */
  const lazyIO = ("IntersectionObserver" in window)
    ? new IntersectionObserver((entries, obs) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const el = e.target, url = el.getAttribute("data-bg");
          if (url) { el.style.backgroundImage = `url('${url}')`; el.removeAttribute("data-bg"); }
          obs.unobserve(el);
        });
      }, { rootMargin: "300px" })
    : null;
  function lazyScan(root = document) {
    root.querySelectorAll("[data-bg]").forEach((el) => {
      if (lazyIO) lazyIO.observe(el);
      else { el.style.backgroundImage = `url('${el.getAttribute("data-bg")}')`; el.removeAttribute("data-bg"); }
    });
  }

  /* ---------- mobile nav ---------- */
  const nav = $("#mainnav"), tog = $("#navToggle");
  if (tog && nav) tog.addEventListener("click", () => nav.classList.toggle("open"));
  nav && nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => nav.classList.remove("open")));

  /* ---------- live player count ---------- */
  (function () {
    const el = $("#liveCount"); if (!el) return;
    let n = 2418;
    setInterval(() => { n += (Math.random() * 15 | 0) - 6; if (n < 2200) n = 2200; el.textContent = n.toLocaleString("en-US"); }, 2600);
  })();

  /* ---------- game data (real game art supplied by provider: CT Interactive + partners) ----------
     cats[0] is the primary category shown on the ribbon; extra tags (e.g. "Jackpots")
     let a game appear under more than one lobby filter. `label:true` draws the gold
     name plate for art that has no title baked in. */
  const games = [
    { name: "Jester Powers",            img: "jester-powers", cats: ["Slots"],            hot: true, pop: true },
    { name: "Win Storm 10",             img: "win-storm-10",  cats: ["Slots", "Jackpots"], hot: true, pop: true },
    { name: "The Shining Globe Deluxe", img: "shining-globe", cats: ["Slots", "Jackpots"], hot: true, pop: true },
    { name: "Just Win!",                img: "just-win",      cats: ["Slots"],            pop: true },
    { name: "Jelly Sevens",             img: "jelly-sevens",  cats: ["Slots"],            pop: true },
    { name: "Oops!",                    img: "oops",          cats: ["Slots"],            pop: true },
    { name: "Devil's Finger",           img: "devils-finger", cats: ["Slots"],            hot: true },
    { name: "Brain Washed",             img: "brain-washed",  cats: ["Slots"] },
    { name: "Office Party",             img: "office-party",  cats: ["Slots"] },
    { name: "Orphan Organ",             img: "orphan-organ",  cats: ["Slots"] },
    { name: "Swoll",                    img: "swoll",         cats: ["Slots"],            hot: true },
    { name: "Fortune Geisha",           img: "fortune-geisha", cats: ["Slots"],           label: true, isNew: true, hot: true, pop: true },
    { name: "Jungle Fury",              img: "jungle-fury",   cats: ["Slots", "Jackpots"], label: true, isNew: true, pop: true },
    { name: "Mouse Heist",              img: "mouse-heist",   cats: ["Slots"],            label: true, isNew: true },
    { name: "Vegas Nights",             img: "vegas-nights",  cats: ["Slots"],            label: true, isNew: true },
    { name: "VIP Blackjack",            img: "vip-blackjack", cats: ["Live"],             label: true, isNew: true, hot: true, pop: true },
    { name: "Live Roulette",            img: "live-dealer",   cats: ["Live"],             label: true, isNew: true },
  ];

  /* tiles show the real game art; art without a baked title gets a gold name plate */
  function tile(g, href = "signup.html") {
    const img = `assets/games/${g.img}.jpg`;
    const a = document.createElement("a");
    a.href = href; a.className = "game";
    a.setAttribute("aria-label", g.name);
    const badges =
      (g.hot || g.isNew)
        ? '<div class="badges">' +
            (g.hot ? '<div class="hot">🔥 Hot</div>' : "") +
            (g.isNew ? '<div class="new">✦ New</div>' : "") +
          "</div>"
        : "";
    a.innerHTML =
      badges +
      `<div class="art" data-bg="${img}"></div>` +
      `<div class="frame"></div>` +
      `<div class="ribbon">${g.cats[0]}</div>` +
      (g.label ? `<div class="logo">${g.name}</div>` : "") +
      `<div class="play"><span>▶ Play</span></div>`;
    return a;
  }

  /* ---------- popular carousel ---------- */
  const pop = $("#popularCarousel");
  if (pop) {
    games.filter((g) => g.pop).forEach((g) => pop.appendChild(tile(g)));
    lazyScan(pop);
    const step = 206 * 2;
    $("#popPrev")?.addEventListener("click", () => pop.scrollBy({ left: -step, behavior: "smooth" }));
    $("#popNext")?.addEventListener("click", () => pop.scrollBy({ left: step, behavior: "smooth" }));
  }

  /* ---------- games lobby: category tabs + live search ---------- */
  const gridEl = $("#gamesGrid");
  const tabsEl = $("#gameTabs");
  const searchEl = $("#gameSearch");
  const countEl = $("#lobbyCount");
  if (gridEl) {
    const matchCat = (g, cat) =>
      cat === "All" ? true :
      cat === "New" ? !!g.isNew :
      cat === "Hot" ? !!g.hot :
      g.cats.includes(cat);

    const tabs = [
      { key: "All",      label: "All Games" },
      { key: "Slots",    label: "Slots" },
      { key: "Live",     label: "Live Casino" },
      { key: "Jackpots", label: "Jackpots" },
      { key: "New",      label: "New" },
      { key: "Hot",      label: "Hot" },
    ];
    let active = "All";

    function render() {
      const q = (searchEl?.value || "").trim().toLowerCase();
      const list = games.filter((g) => matchCat(g, active) && (!q || g.name.toLowerCase().includes(q)));
      gridEl.innerHTML = "";
      if (!list.length) {
        gridEl.innerHTML = `<div class="grid-empty">No games match “${searchEl.value}”. Try another search.</div>`;
      } else {
        list.forEach((g) => gridEl.appendChild(tile(g)));
      }
      lazyScan(gridEl);
      if (countEl) countEl.innerHTML = `Showing <b>${list.length}</b> of <b>${games.length}</b> games`;
    }

    if (tabsEl) {
      tabs.forEach((t) => {
        const b = document.createElement("button");
        b.className = "game-tab" + (t.key === active ? " active" : "");
        b.type = "button";
        const n = games.filter((g) => matchCat(g, t.key)).length;
        b.innerHTML = `${t.label}<span class="n">${n}</span>`;
        b.addEventListener("click", () => {
          active = t.key;
          tabsEl.querySelectorAll(".game-tab").forEach((x) => x.classList.remove("active"));
          b.classList.add("active");
          render();
        });
        tabsEl.appendChild(b);
      });
    }
    searchEl?.addEventListener("input", render);
    render();
  }

  /* ---------- progressive slots ---------- */
  const prog = $("#progGrid");
  if (prog) {
    const jp = [
      { name: "C4 Mega Jackpot", sym: "🦁", g: "#2a8a3a,#0e3a16", pot: 2849328 },
      { name: "Vault Millionaire", sym: "🎡", g: "#1f3e8a,#0a1a47", pot: 1184930 },
      { name: "Atlantean Treasures", sym: "🔱", g: "#1f8a9a,#0a3a44", pot: 764210 },
    ];
    jp.forEach((j) => {
      const a = document.createElement("a");
      a.href = "signup.html"; a.className = "prog-card";
      a.style.background = `linear-gradient(155deg, ${j.g})`;
      a.innerHTML = `<div class="pot">${j.pot.toLocaleString("en-US")} credits</div><span class="sym">${j.sym}</span><div class="pname">${j.name}</div>`;
      prog.appendChild(a);
    });
  }

  /* ---------- winners carousel ---------- */
  const names = ["J.T.", "R.H.", "S.B.", "G.M.", "M.G.", "A.E.", "N.S.", "D.K.", "L.P.", "C.A."];
  const faces = ["🧑", "🧔", "👩", "👨‍🦳", "🧑‍🦲", "👩‍🦰", "🧑‍🦱", "👨"];
  const wc = $("#winnersCarousel");
  if (wc) {
    /* Illustrative winner cards — stylised avatars + novelty cheques, NOT real people. */
    const wins = [
      { name: "J.T.", amt: "8,300,000 credits",  date: "04/14", game: "C4 Mega Money Wheel" },
      { name: "R.H.", amt: "10,000,000 credits", date: "07/29", game: "C4 Mega Jackpot" },
      { name: "S.B.", amt: "1,000,000 credits",  date: "10/17", game: "Win Storm 10" },
      { name: "G.M.", amt: "3,900,000 credits",  date: "08/30", game: "Vault Millionaire" },
      { name: "M.G.", amt: "4,200,000 credits",  date: "01/21", game: "The Shining Globe Deluxe" },
      { name: "A.E.", amt: "2,450,000 credits",  date: "11/03", game: "Jester Powers" },
    ];
    wins.forEach((w, i) => {
      const d = document.createElement("div");
      d.className = "winner-card";
      const floor = `assets/winners/floor${(i % 3) + 1}.jpg`;
      d.innerHTML =
        `<div class="photo" data-bg="${floor}">` +
          `<div class="wtag">★ Illustrative · credits</div>` +
          `<div class="avatar"></div>` +
          `<div class="cheque">` +
            `<div class="ch-top"><span class="ch-brand">C4<b>SINO</b></span><span class="ch-stamp">CREDITS</span></div>` +
            `<div class="ch-pay">Illustrative example —</div>` +
            `<div class="ch-name">${w.name}</div>` +
            `<div class="ch-amt">${w.amt}</div>` +
            `<div class="ch-bot"><span class="sig">${w.game}</span><span>${w.date}</span></div>` +
          `</div>` +
        `</div>`;
      wc.appendChild(d);
    });
    lazyScan(wc);
    const step = 316 * 2;
    $("#winPrev")?.addEventListener("click", () => wc.scrollBy({ left: -step, behavior: "smooth" }));
    $("#winNext")?.addEventListener("click", () => wc.scrollBy({ left: step, behavior: "smooth" }));
  }

  /* ---------- network jackpots (affiliate: real casinos we promote) ----------
     RETIRÉ par décision de Matt (2026-12-07) : « laisse tomber » pour les
     trois destinations envisagées (Megabucks, Casino Plus, Seneca Allegany).
     Aucune destination n'est listée, aucun lien n'est activé. Ce fichier est
     de l'héritage (non livré dans le paquet) ; la liste reste vide. */
  const network = [];
  const jw = $("#jpWall");
  if (jw) {
    network.forEach((c, i) => {
      const floor = `assets/winners/floor${(i % 3) + 1}.jpg`;
      const a = document.createElement("div");
      a.className = "jp-card";
      a.setAttribute("data-bg", floor);
      const ext = c.url && c.url !== "#";
      a.innerHTML =
        `<div class="jp-badge">★ Jackpot</div>` +
        `<div class="jp-casino">${c.casino}</div>` +
        `<div class="jp-place">${c.place}</div>` +
        `<div class="jp-amt">${c.amt}</div>` +
        `<div class="jp-year">Jackpot payé · ${c.year}</div>` +
        `<a class="btn btn-green jp-btn" href="${c.url}"${ext ? ' target="_blank" rel="noopener"' : ""}>Jouer sur ${c.casino}</a>`;
      jw.appendChild(a);
    });
    lazyScan(jw);
  }

  /* ---------- recent winners table ---------- */
  const rw = $("#recentWinners");
  if (rw) {
    const gnames = ["Eruption Blaze Cashingo", "Kingfisher Hack&Stack", "Book of Rewards", "Big Bass Bash", "Queens of Ra", "Area Link Ultimate Luck", "Lucky Leprechaun Clusters", "Raging Gods: Olympus 3", "Amazing Legends Pyromania", "Divine Diamonds"];
    const cur = ["", ""];
    const today = new Date();
    const d = `${today.getDate()} ${today.toLocaleString("en-US", { month: "short" })}`;
    for (let i = 0; i < 12; i++) {
      const amt = (Math.floor(Math.random() * 14000) + 3000);
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="ini">${names[Math.random() * names.length | 0]}</td>` +
        `<td class="amt">${cur[Math.random() * cur.length | 0]}${amt.toLocaleString("en-US")}</td>` +
        `<td>${gnames[i % gnames.length]}</td>` +
        `<td class="date">${d}</td>`;
      rw.appendChild(tr);
    }
  }

  /* ---------- claim-bonus modal (auto-opens after a spin) ---------- */
  const claim = $("#claimModal");
  if (claim) {
    const titleEl   = $("#claimTitle", claim);
    const prizeEl   = $("#claimPrize", claim);
    const subEl     = $("#claimSub", claim);
    const badgeEl   = $("#claimBadge", claim);
    const eyebrowEl = $("#claimEyebrow", claim);

    function openClaim(d) {
      if (d.won) {
        badgeEl.textContent = "";
        if (eyebrowEl) eyebrowEl.textContent = "Your spin";
        titleEl.textContent = "Your result";
        prizeEl.textContent = d.prize;
        subEl.textContent = "Registration is unavailable right now, so no account is created here.";
        try { sessionStorage.setItem("c4sino_prize", d.prize); } catch (_) {}
      } else {
        badgeEl.textContent = "";
        if (eyebrowEl) eyebrowEl.textContent = "Not this time";
        titleEl.textContent = "No win this time";
        prizeEl.textContent = "Free play · Virtual credits only";
        subEl.textContent = "Free play only: virtual credits, no active bonus.";
      }
      revealModal();
    }
    let lastFocus = null;
    function revealModal() {
      lastFocus = document.activeElement;
      claim.classList.add("open");
      claim.setAttribute("aria-hidden", "false");
      // First genuinely focusable control (skip the backdrop div, which has
      // data-close but is not focusable). Defer to next frame so the
      // display:none -> display:grid style flushes before focus() runs.
      const f = claim.querySelector('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (f) requestAnimationFrame(() => { try { f.focus(); } catch (_) {} });
    }
    function closeClaim() {
      claim.classList.remove("open");
      claim.setAttribute("aria-hidden", "true");
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (_) {} lastFocus = null; }
    }
    // Free-play truth popup — no fake win, no active bonus (2026-12-22).
    // Registration stays paused; guest mode is the way in.
    function openWelcome() {
      badgeEl.textContent = "";
      if (eyebrowEl) eyebrowEl.textContent = "Welcome";
      titleEl.textContent = "Free play · Virtual credits";
      prizeEl.textContent = "No active bonus · No purchases or withdrawals";
      subEl.textContent = "Play as guest with virtual credits. Registration is paused right now.";
      revealModal();
    }

    let interacted = false;
    // Auto-popup on load: fire the welcome offer ~2.5s after load, once per
    // browser session, unless the player has already spun or a modal is open.
    const welcomeTimer = setTimeout(() => {
      if (interacted || claim.classList.contains("open")) return;
      let seen = false; try { seen = sessionStorage.getItem("c4sino_welcomed") === "1"; } catch (_) {}
      if (seen) return;
      openWelcome();
      try { sessionStorage.setItem("c4sino_welcomed", "1"); } catch (_) {}
    }, 2500);

    // A spin takes priority. The moment one STARTS, stand the welcome popup
    // down (and close it if it's already showing) so it never covers the wheel.
    document.addEventListener("c4:spinstart", () => {
      interacted = true; clearTimeout(welcomeTimer);
      if (claim.classList.contains("open")) closeClaim();
    });
    // When the spin settles, show the result ~1.5s later (lets the win flash play first).
    document.addEventListener("c4:spin", (e) => {
      interacted = true; clearTimeout(welcomeTimer);
      setTimeout(() => openClaim(e.detail || {}), 1500);
    });
    claim.querySelectorAll("[data-close]").forEach((x) => x.addEventListener("click", closeClaim));
    document.addEventListener("keydown", (e) => {
      if (!claim.classList.contains("open")) return;
      if (e.key === "Escape") { closeClaim(); return; }
      if (e.key === "Tab") {
        const f = claim.querySelectorAll('a[href], button, [tabindex]:not([tabindex="-1"])');
        if (!f.length) return;
        const first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    });
  }

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.14 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
/* Landing FR/EN/ES (Matt 2026-12-23): browser detection, FR default */
(function(){
  var saved=null; try{saved=localStorage.getItem('c4.lang')}catch(e){}
  var nav=(navigator.language||'fr').slice(0,2);
  var lang=saved||(['fr','en','es'].indexOf(nav)>=0?nav:'fr');
  function apply(l){
    lang=l; document.documentElement.lang=l==='fr'?'fr-CA':l;
    document.querySelectorAll('[data-fr]').forEach(function(n){
      n.textContent=n.getAttribute('data-'+l)||n.getAttribute('data-fr');
    });
    document.querySelectorAll('.langs button').forEach(function(b){
      b.classList.toggle('on',b.dataset.lang===l);
    });
    try{localStorage.setItem('c4.lang',l)}catch(e){}
  }
  document.querySelectorAll('.langs button').forEach(function(b){
    b.addEventListener('click',function(){apply(b.dataset.lang)});
  });
  apply(lang);
})();
