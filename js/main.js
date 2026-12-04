/* ============================================================
   C4SINO — landing interactions
   ============================================================ */
(function () {
  const $ = (s, r = document) => r.querySelector(s);
  const yr = $("#yr"); if (yr) yr.textContent = new Date().getFullYear();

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

  /* ---------- game data (original C4SINO titles) ---------- */
  const games = [
    { name: "Agent Nova MAX", cat: "Slots", sym: "🕵️", g: "#5a2a82,#2a0f4d", hot: true, pop: true },
    { name: "Fire & Roses Joker", cat: "Slots", sym: "🔥", g: "#c0392b,#7a1f12", pop: true },
    { name: "Immortal Nights", cat: "Slots", sym: "🧛", g: "#3a1020,#120307", pop: true },
    { name: "Lara's Tomb", cat: "Slots", sym: "🏺", g: "#8a6d1e,#3b2a08", pop: true },
    { name: "Rubies of Egypt", cat: "Slots", sym: "💎", g: "#9b1c2e,#4a0a12", pop: true },
    { name: "Space Enigma", cat: "Slots", sym: "🌟", g: "#4b2a8a,#1a0f3d", hot: true },
    { name: "Amazing Zeus", cat: "Slots", sym: "⚡", g: "#1f6fa8,#0c2f4a" },
    { name: "Fire Forge", cat: "Slots", sym: "🔨", g: "#b8420e,#5a1e06" },
    { name: "Doubloon Island", cat: "Jackpots", sym: "🏴‍☠️", g: "#1f8a7a,#0a3a33" },
    { name: "Sisters of Oz", cat: "Jackpots", sym: "💚", g: "#2a8a3a,#0e3a16" },
    { name: "Arena of Gold", cat: "Table", sym: "🏛️", g: "#9a7016,#4a3408" },
    { name: "Queen Alexandria", cat: "Slots", sym: "👑", g: "#a8761c,#4a3208" },
    { name: "10,000 Wishes", cat: "Jackpots", sym: "🎡", g: "#c99a1e,#5a430a", hot: true },
    { name: "Mystic Shrine", cat: "Slots", sym: "🏕️", g: "#2a6a3a,#0e2a16" },
    { name: "Divine Diamonds", cat: "Slots", sym: "💠", g: "#2a7aa8,#0c3147" },
    { name: "Thunder Struck", cat: "Live", sym: "🌩️", g: "#1f4e8a,#0a2147" },
    { name: "Treasure Quest", cat: "Live", sym: "🧭", g: "#8a6a1e,#3b2c08" },
    { name: "Joyful Joker", cat: "Table", sym: "🃏", g: "#9b1c4e,#4a0a22", pop: true },
  ];

  function tile(g, href = "signup.html") {
    const a = document.createElement("a");
    a.href = href; a.className = "game";
    a.innerHTML =
      (g.hot ? '<div class="hot">🔥 Hot</div>' : "") +
      `<div class="art" style="background:linear-gradient(155deg, ${g.g})"><span class="sym">${g.sym}</span></div>` +
      `<div class="scrim"></div>` +
      `<div class="play"><span>▶ Play</span></div>` +
      `<div class="gname">${g.name}</div><div class="gcat">${g.cat}</div>`;
    return a;
  }

  /* ---------- popular carousel ---------- */
  const pop = $("#popularCarousel");
  if (pop) {
    games.filter((g) => g.pop).forEach((g) => pop.appendChild(tile(g)));
    const step = 206 * 2;
    $("#popPrev")?.addEventListener("click", () => pop.scrollBy({ left: -step, behavior: "smooth" }));
    $("#popNext")?.addEventListener("click", () => pop.scrollBy({ left: step, behavior: "smooth" }));
  }

  /* ---------- top games grid (plain 6x3, like Zodiac) ---------- */
  const gridEl = $("#gamesGrid");
  if (gridEl) games.slice(0, 18).forEach((g) => gridEl.appendChild(tile(g)));

  /* ---------- cookie bar ---------- */
  (function () {
    const bar = $("#cookieBar"); if (!bar) return;
    let ok = false; try { ok = localStorage.getItem("c4sino_cookie") === "1"; } catch (_) {}
    if (!ok) bar.hidden = false;
    $("#cookieOk")?.addEventListener("click", () => { bar.hidden = true; try { localStorage.setItem("c4sino_cookie", "1"); } catch (_) {} });
  })();

  /* ---------- progressive slots ---------- */
  const prog = $("#progGrid");
  if (prog) {
    const jp = [
      { name: "Mega Moolah Nova", sym: "🦁", g: "#2a8a3a,#0e3a16", pot: 2849328 },
      { name: "Vault Millionaire", sym: "🎡", g: "#1f3e8a,#0a1a47", pot: 1184930 },
      { name: "Atlantean Treasures", sym: "🔱", g: "#1f8a9a,#0a3a44", pot: 764210 },
    ];
    jp.forEach((j) => {
      const a = document.createElement("a");
      a.href = "signup.html"; a.className = "prog-card";
      a.style.background = `linear-gradient(155deg, ${j.g})`;
      a.innerHTML = `<div class="pot" data-pot="${j.pot}">$${j.pot.toLocaleString("en-US")}</div><span class="sym">${j.sym}</span><div class="pname">${j.name}</div>`;
      prog.appendChild(a);
    });
    setInterval(() => {
      prog.querySelectorAll(".pot").forEach((el) => {
        let v = +el.dataset.pot + (Math.random() * 400 | 0) + 20;
        el.dataset.pot = v; el.textContent = "$" + v.toLocaleString("en-US");
      });
    }, 1500);
  }

  /* ---------- winners carousel ---------- */
  const names = ["J.T.", "R.H.", "S.B.", "G.M.", "M.G.", "A.E.", "N.S.", "D.K.", "L.P.", "C.A."];
  const faces = ["🧑", "🧔", "👩", "👨‍🦳", "🧑‍🦲", "👩‍🦰", "🧑‍🦱", "👨"];
  const wc = $("#winnersCarousel");
  if (wc) {
    const amts = ["$8,300,000", "$10,000,000", "$1,000,000", "$3,900,000", "$4,200,000", "$2,100,000", "$920,000", "$1,400,000"];
    const wdates = ["04/14", "07/29", "10/17", "08/30", "01/21", "11/03", "06/12", "02/08"];
    amts.forEach((amt, i) => {
      const d = document.createElement("div");
      d.className = "winner-card";
      d.innerHTML =
        `<div class="photo">` +
          `<div class="silho"></div>` +
          `<div class="cheque">` +
            `<div class="ch-top"><span class="ch-brand">C4<b>SINO</b></span><span class="ch-stamp">WINNER</span></div>` +
            `<div class="ch-pay">Pay to the order of</div>` +
            `<div class="ch-name">${names[i % names.length]}</div>` +
            `<div class="ch-amt">${amt}</div>` +
            `<div class="ch-bot"><span class="sig">C4 Mega Money Wheel</span><span>${wdates[i % wdates.length]}</span></div>` +
          `</div>` +
        `</div>`;
      wc.appendChild(d);
    });
    const step = 316 * 2;
    $("#winPrev")?.addEventListener("click", () => wc.scrollBy({ left: -step, behavior: "smooth" }));
    $("#winNext")?.addEventListener("click", () => wc.scrollBy({ left: step, behavior: "smooth" }));
  }

  /* ---------- recent winners table ---------- */
  const rw = $("#recentWinners");
  if (rw) {
    const gnames = ["Eruption Blaze Cashingo", "Kingfisher Hack&Stack", "Book of Rewards", "Big Bass Bash", "Queens of Ra", "Area Link Ultimate Luck", "Lucky Leprechaun Clusters", "Raging Gods: Olympus 3", "Amazing Legends Pyromania", "Divine Diamonds"];
    const cur = ["CA$", "$", "€"];
    const today = new Date();
    const d = `${today.getDate()} ${today.toLocaleString("en-US", { month: "short" })}`;
    for (let i = 0; i < 10; i++) {
      const amt = (Math.floor(Math.random() * 14000) + 3000);
      const tr = document.createElement("tr");
      tr.innerHTML = `<td class="ini">${names[Math.random() * names.length | 0]}</td>` +
        `<td class="amt">${cur[Math.random() * cur.length | 0]}${amt.toLocaleString("en-US")}</td>` +
        `<td>${gnames[i % gnames.length]}</td>` +
        `<td class="date">${d}</td>`;
      rw.appendChild(tr);
    }
  }

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.14 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
