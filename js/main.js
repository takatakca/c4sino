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

  /* ---------- game data (real game art supplied by provider: CT Interactive + partners) ---------- */
  const games = [
    { name: "Jester Powers",            cat: "Slots", img: "jester-powers", hot: true, pop: true },
    { name: "Win Storm 10",             cat: "Slots", img: "win-storm-10",  hot: true, pop: true },
    { name: "The Shining Globe Deluxe", cat: "Slots", img: "shining-globe", hot: true, pop: true },
    { name: "Just Win!",                cat: "Slots", img: "just-win",      pop: true },
    { name: "Jelly Sevens",             cat: "Slots", img: "jelly-sevens",  pop: true },
    { name: "Oops!",                    cat: "Slots", img: "oops",          pop: true },
    { name: "Devil's Finger",           cat: "Slots", img: "devils-finger", hot: true },
    { name: "Brain Washed",             cat: "Slots", img: "brain-washed" },
    { name: "Office Party",             cat: "Slots", img: "office-party" },
    { name: "Orphan Organ",             cat: "Slots", img: "orphan-organ" },
    { name: "Swoll",                    cat: "Slots", img: "swoll", hot: true },
  ];

  /* tiles show the real game art (title is baked into the artwork, so no name overlay) */
  function tile(g, href = "signup.html") {
    const img = `assets/games/${g.img}.jpg`;
    const a = document.createElement("a");
    a.href = href; a.className = "game";
    a.setAttribute("aria-label", g.name);
    a.innerHTML =
      (g.hot ? '<div class="hot">🔥 Hot</div>' : "") +
      `<div class="art" style="background-image:url('${img}')"></div>` +
      `<div class="frame"></div>` +
      `<div class="ribbon">${g.cat}</div>` +
      `<div class="play"><span>▶ Play</span></div>`;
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
  if (gridEl) games.forEach((g) => gridEl.appendChild(tile(g)));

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
      a.innerHTML = `<div class="pot">$${j.pot.toLocaleString("en-US")}</div><span class="sym">${j.sym}</span><div class="pname">${j.name}</div>`;
      prog.appendChild(a);
    });
  }

  /* ---------- winners carousel ---------- */
  const names = ["J.T.", "R.H.", "S.B.", "G.M.", "M.G.", "A.E.", "N.S.", "D.K.", "L.P.", "C.A."];
  const faces = ["🧑", "🧔", "👩", "👨‍🦳", "🧑‍🦲", "👩‍🦰", "🧑‍🦱", "👨"];
  const wc = $("#winnersCarousel");
  if (wc) {
    const wnames = ["J.T.", "R.H.", "S.B.", "G.M.", "M.G."];
    const amts = ["$8,300,000", "$10,000,000", "$1,000,000", "$3,900,000", "€4,200,000"];
    const wdates = ["04/14", "07/29", "10/17", "08/30", "01/21"];
    amts.forEach((amt, i) => {
      const d = document.createElement("div");
      d.className = "winner-card";
      d.innerHTML =
        `<div class="photo">` +
          `<div class="silho"></div>` +
          `<div class="cheque">` +
            `<div class="ch-top"><span class="ch-brand">C4<b>SINO</b></span><span class="ch-stamp">WINNER</span></div>` +
            `<div class="ch-pay">Pay to the order of</div>` +
            `<div class="ch-name">${wnames[i]}</div>` +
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

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.14 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));
})();
