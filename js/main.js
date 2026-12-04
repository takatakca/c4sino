/* ============================================================
   C4SINO — landing interactions + cinematic motion
   ============================================================ */
(function () {
  const yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- floating gold particles (ambient) ---------- */
  (function particles() {
    const cv = document.getElementById("fx");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    let w, h, dpr;
    const P = [];
    const COUNT = Math.min(70, Math.floor(window.innerWidth / 22));

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = cv.width = innerWidth * dpr; h = cv.height = innerHeight * dpr;
      cv.style.width = innerWidth + "px"; cv.style.height = innerHeight + "px";
    }
    resize();
    addEventListener("resize", resize);

    for (let i = 0; i < COUNT; i++) {
      P.push({
        x: Math.random() * w, y: Math.random() * h,
        r: (1 + Math.random() * 2.6) * (dpr),
        s: (0.2 + Math.random() * 0.7) * dpr,
        a: 0.15 + Math.random() * 0.5,
        tw: Math.random() * Math.PI * 2,
        gold: Math.random() > 0.35,
      });
    }
    function tick() {
      ctx.clearRect(0, 0, w, h);
      for (const p of P) {
        p.y -= p.s; p.tw += 0.03;
        p.x += Math.sin(p.tw) * 0.3 * dpr;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        const flick = p.a * (0.6 + 0.4 * Math.sin(p.tw));
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, 7);
        ctx.fillStyle = p.gold
          ? "rgba(255,209,92," + flick + ")"
          : "rgba(255,255,255," + (flick * 0.8) + ")";
        ctx.shadowColor = p.gold ? "rgba(255,209,92,.9)" : "rgba(255,255,255,.7)";
        ctx.shadowBlur = 8 * dpr;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    }
    tick();
  })();

  /* ---------- jackpot ticker (counts up forever) ---------- */
  (function jackpot() {
    const el = document.getElementById("jackpot");
    if (!el) return;
    let v = 1284920 + Math.floor(Math.random() * 40000);
    setInterval(() => {
      v += Math.floor(Math.random() * 180) + 20;
      el.textContent = "$" + v.toLocaleString("en-US");
    }, 1400);
  })();

  /* ---------- live player count flicker ---------- */
  (function live() {
    const el = document.getElementById("liveCount");
    if (!el) return;
    let n = 2418;
    setInterval(() => {
      n += Math.floor(Math.random() * 15) - 6;
      if (n < 2200) n = 2200;
      el.textContent = n.toLocaleString("en-US");
    }, 2600);
  })();

  /* ---------- count-up stats on reveal ---------- */
  function countUp(el) {
    const target = +el.dataset.count;
    const prefix = el.dataset.prefix || "";
    const suffix = el.dataset.suffix || "";
    const dur = 1600, t0 = performance.now();
    function step(now) {
      const p = Math.min((now - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      let val = Math.floor(target * eased);
      let out = val >= 1000000 ? (val / 1000000).toFixed(1) + "M" : val.toLocaleString("en-US");
      el.textContent = prefix + out + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add("in");
        e.target.querySelectorAll?.("[data-count]").forEach(countUp);
        if (e.target.dataset && e.target.dataset.count) countUp(e.target);
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.2 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- winners ticker ---------- */
  const names = ["Jordan R.", "Maya S.", "Leo P.", "Aria K.", "Nico V.", "Sofia M.", "Ethan L.", "Zara B.", "Omar T.", "Chloe D.", "Liam G.", "Nina F."];
  const games = ["Starlight Spins", "Nova Fortune", "Galaxy Gold", "Supernova Jackpot", "Meteor Megaways", "Live Roulette", "Cosmic 7s", "Astro Reels"];
  const tickerEl = document.getElementById("ticker");
  if (tickerEl) {
    const items = [];
    for (let i = 0; i < 14; i++) {
      const name = names[(Math.random() * names.length) | 0];
      const game = games[(Math.random() * games.length) | 0];
      const amt = (Math.floor(Math.random() * 90) + 5) * (Math.random() > 0.7 ? 1000 : 100);
      items.push(`<span class="w"><span class="g">🏆</span> <b>${name}</b> won <b>$${amt.toLocaleString("en-US")}</b> on ${game}</span>`);
    }
    tickerEl.innerHTML = (items.join("") + items.join("")); // duplicate for seamless loop
  }

  /* ---------- games grid ---------- */
  const gameData = [
    { name: "Starlight Spins", cat: "Slots", emoji: "🌟", g: "#8a4dff,#ff3bd0", hot: true },
    { name: "Nova Fortune", cat: "Slots", emoji: "💫", g: "#2ff0ff,#8a4dff" },
    { name: "Cosmic 7s", cat: "Slots", emoji: "7️⃣", g: "#e8a63d,#ff3bd0", hot: true },
    { name: "Galaxy Gold", cat: "Jackpots", emoji: "🪙", g: "#ffd15c,#e8a63d" },
    { name: "Live Roulette", cat: "Live", emoji: "🎡", g: "#ff3bd0,#5a24c9" },
    { name: "Blackjack VIP", cat: "Table", emoji: "🃏", g: "#139ab0,#2ff0ff" },
    { name: "Astro Baccarat", cat: "Table", emoji: "🀄", g: "#8a4dff,#1b1340" },
    { name: "Meteor Megaways", cat: "Slots", emoji: "☄️", g: "#ff2e63,#e8a63d", hot: true },
    { name: "Lunar Poker", cat: "Table", emoji: "♠️", g: "#2ff0ff,#1b1340" },
    { name: "Supernova Jackpot", cat: "Jackpots", emoji: "💥", g: "#ffd15c,#ff2e63", hot: true },
    { name: "Dream Catcher", cat: "Live", emoji: "🎯", g: "#ff3bd0,#2ff0ff" },
    { name: "Astro Reels", cat: "Slots", emoji: "🔭", g: "#5a24c9,#ff3bd0" },
  ];
  const cats = ["All", "Slots", "Live", "Table", "Jackpots"];
  const tabsEl = document.getElementById("gameTabs");
  const gridEl = document.getElementById("gamesGrid");
  let active = "All";
  function renderTabs() {
    tabsEl.innerHTML = "";
    cats.forEach((c) => {
      const b = document.createElement("button");
      b.className = "game-tab" + (c === active ? " active" : "");
      b.textContent = c;
      b.onclick = () => { active = c; renderTabs(); renderGames(); };
      tabsEl.appendChild(b);
    });
  }
  function renderGames() {
    gridEl.innerHTML = "";
    gameData.filter((g) => active === "All" || g.cat === active).forEach((g) => {
      const t = document.createElement("a");
      t.href = "signup.html"; t.className = "game";
      t.style.background = `linear-gradient(160deg, ${g.g})`;
      t.innerHTML =
        (g.hot ? '<div class="hot">🔥 HOT</div>' : "") +
        `<div class="emoji">${g.emoji}</div>` +
        `<div class="play"><span>▶ Play</span></div>` +
        `<div class="gname">${g.name}</div><div class="gcat">${g.cat}</div>`;
      gridEl.appendChild(t);
    });
  }
  if (tabsEl && gridEl) { renderTabs(); renderGames(); }

  /* ---------- FAQ ---------- */
  const faqs = [
    { q: "How do I create a C4SINO account?", a: "Click “Join Now”, enter your name, email and phone number, and you're in. Your account and welcome bonus are set up automatically — no long forms." },
    { q: "Is my information safe?", a: "Yes. We use SSL encryption to protect every submission, and your details are stored securely. We never sell your personal data." },
    { q: "What welcome bonus do I get?", a: "New players unlock a three-tier welcome package — up to $1,500 in matched deposits plus 100 free spins across your first three deposits." },
    { q: "Which payment methods are supported?", a: "Visa, Mastercard, PayPal, Apple Pay, bank transfer, and major cryptocurrencies including Bitcoin and Ethereum." },
    { q: "Do I have to be a certain age to play?", a: "Yes — you must be 18 years or older (or the legal age in your jurisdiction) to register and play at C4SINO." },
    { q: "How fast are withdrawals?", a: "Most verified withdrawals are processed within hours, with instant payouts available on supported crypto and e-wallet methods." },
  ];
  const faqEl = document.getElementById("faqList");
  if (faqEl) {
    faqs.forEach((f) => {
      const item = document.createElement("div");
      item.className = "q";
      item.innerHTML = `<div class="q-head">${f.q}<span class="chev">+</span></div><div class="q-body"><p>${f.a}</p></div>`;
      item.querySelector(".q-head").onclick = () => item.classList.toggle("open");
      faqEl.appendChild(item);
    });
  }
})();
