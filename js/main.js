/* ============================================================
   C4SINO — landing page interactions
   ============================================================ */
(function () {
  // Year
  const yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  // ---- Games data ----
  const games = [
    { name: "Starlight Spins",   cat: "Slots",    emoji: "🌟", g: "#7b4dff,#c23bff" },
    { name: "Nova Fortune",      cat: "Slots",    emoji: "💫", g: "#3be0ff,#7b4dff" },
    { name: "Cosmic 7s",         cat: "Slots",    emoji: "7️⃣", g: "#e8a63d,#c23bff" },
    { name: "Galaxy Gold",       cat: "Jackpots", emoji: "🪙", g: "#ffcf5c,#e8a63d" },
    { name: "Live Roulette",     cat: "Live",     emoji: "🎡", g: "#c23bff,#5e34d6" },
    { name: "Blackjack VIP",     cat: "Table",    emoji: "🃏", g: "#1aa6d6,#3be0ff" },
    { name: "Zodiac Baccarat",   cat: "Table",    emoji: "🀄", g: "#7b4dff,#241a5c" },
    { name: "Meteor Megaways",   cat: "Slots",    emoji: "☄️", g: "#ff6b6b,#e8a63d" },
    { name: "Lunar Poker",       cat: "Table",    emoji: "♠️", g: "#3be0ff,#1b1446" },
    { name: "Supernova Jackpot", cat: "Jackpots", emoji: "💥", g: "#ffcf5c,#ff6b6b" },
    { name: "Live Dream Catcher",cat: "Live",     emoji: "🎯", g: "#c23bff,#3be0ff" },
    { name: "Astro Reels",       cat: "Slots",    emoji: "🔭", g: "#5e34d6,#c23bff" },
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
    games
      .filter((g) => active === "All" || g.cat === active)
      .forEach((g) => {
        const tile = document.createElement("a");
        tile.href = "signup.html";
        tile.className = "game";
        tile.style.background = `linear-gradient(160deg, ${g.g})`;
        tile.innerHTML =
          `<div class="emoji">${g.emoji}</div>` +
          `<div class="play"><span>▶ Play</span></div>` +
          `<div class="gname">${g.name}</div>` +
          `<div class="gcat">${g.cat}</div>`;
        gridEl.appendChild(tile);
      });
  }
  if (tabsEl && gridEl) { renderTabs(); renderGames(); }

  // ---- FAQ ----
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
      item.innerHTML =
        `<div class="q-head">${f.q}<span class="chev">+</span></div>` +
        `<div class="q-body"><p>${f.a}</p></div>`;
      item.querySelector(".q-head").onclick = () => item.classList.toggle("open");
      faqEl.appendChild(item);
    });
  }
})();
