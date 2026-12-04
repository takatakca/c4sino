/* ============================================================
   C4SINO — landing interactions + cinematic motion
   ============================================================ */
(function () {
  const yr = document.getElementById("yr");
  if (yr) yr.textContent = new Date().getFullYear();

  /* ---------- hero video: hide if it can't play (poster/gradient shows) ---------- */
  (function heroVideo() {
    const v = document.querySelector(".hero-video");
    if (!v) return;
    const hide = () => { v.style.display = "none"; };
    v.addEventListener("error", hide, true);               // source/codec failure
    v.querySelectorAll("source").forEach((s) => s.addEventListener("error", hide));
    v.play && Promise.resolve(v.play && v.play()).catch(() => {});
    setTimeout(() => { if (v.readyState < 2) hide(); }, 1800); // no decodable data -> show poster
  })();

  /* ---------- floating gold particles ---------- */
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
    resize(); addEventListener("resize", resize);
    for (let i = 0; i < COUNT; i++) P.push({ x: Math.random()*w, y: Math.random()*h, r:(1+Math.random()*2.6)*dpr, s:(.2+Math.random()*.7)*dpr, a:.15+Math.random()*.5, tw:Math.random()*6.28, gold:Math.random()>.35 });
    (function tick() {
      ctx.clearRect(0,0,w,h);
      for (const p of P) {
        p.y -= p.s; p.tw += .03; p.x += Math.sin(p.tw)*.3*dpr;
        if (p.y < -10) { p.y = h+10; p.x = Math.random()*w; }
        const fl = p.a*(.6+.4*Math.sin(p.tw));
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,7);
        ctx.fillStyle = p.gold ? "rgba(255,209,92,"+fl+")" : "rgba(255,255,255,"+(fl*.8)+")";
        ctx.shadowColor = p.gold ? "rgba(255,209,92,.9)" : "rgba(255,255,255,.7)"; ctx.shadowBlur = 8*dpr;
        ctx.fill();
      }
      requestAnimationFrame(tick);
    })();
  })();

  /* ---------- counting tickers ---------- */
  function ticker(id, start, min, max, ms) {
    const el = document.getElementById(id); if (!el) return;
    let v = start;
    setInterval(() => { v += Math.floor(Math.random()*(max-min))+min; el.textContent = "$"+v.toLocaleString("en-US"); }, ms);
  }
  ticker("jackpot", 1284920 + ((Math.random()*40000)|0), 20, 200, 1400);
  ticker("jpMega", 2840120 + ((Math.random()*50000)|0), 40, 400, 1200);
  ticker("jpMajor", 184930 + ((Math.random()*8000)|0), 10, 120, 1600);
  ticker("jpMinor", 12470 + ((Math.random()*2000)|0), 3, 40, 1800);

  /* ---------- live player count ---------- */
  (function () {
    const el = document.getElementById("liveCount"); if (!el) return;
    let n = 2418;
    setInterval(() => { n += (Math.random()*15|0)-6; if (n<2200) n=2200; el.textContent = n.toLocaleString("en-US"); }, 2600);
  })();

  /* ---------- count-up on reveal ---------- */
  function countUp(el) {
    const target = +el.dataset.count, prefix = el.dataset.prefix||"", suffix = el.dataset.suffix||"";
    const dur = 1600, t0 = performance.now();
    (function step(now){ const p=Math.min((now-t0)/dur,1), e=1-Math.pow(1-p,3); let v=Math.floor(target*e);
      let out = v>=1000000 ? (v/1000000).toFixed(1)+"M" : v.toLocaleString("en-US");
      el.textContent = prefix+out+suffix; if (p<1) requestAnimationFrame(step); })(t0);
  }

  /* ---------- scroll reveal ---------- */
  const io = new IntersectionObserver((es) => {
    es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in");
      e.target.querySelectorAll?.("[data-count]").forEach(countUp);
      if (e.target.dataset && e.target.dataset.count) countUp(e.target);
      io.unobserve(e.target); } });
  }, { threshold: .18 });
  document.querySelectorAll(".reveal").forEach((el) => io.observe(el));

  /* ---------- winners ticker (top bar) ---------- */
  const names = ["Jordan R.","Maya S.","Leo P.","Aria K.","Nico V.","Sofia M.","Ethan L.","Zara B.","Omar T.","Chloe D.","Liam G.","Nina F.","Ravi P.","Elena K."];
  const gnames = ["Starlight Spins","Nova Fortune","Galaxy Gold","Supernova Jackpot","Meteor Megaways","Live Roulette","Cosmic 7s","Astro Reels"];
  const tEl = document.getElementById("ticker");
  if (tEl) {
    const items = [];
    for (let i=0;i<14;i++){ const amt=(Math.floor(Math.random()*90)+5)*(Math.random()>.7?1000:100);
      items.push(`<span class="w"><span class="g">🏆</span> <b>${names[Math.random()*names.length|0]}</b> won <b>$${amt.toLocaleString("en-US")}</b> on ${gnames[Math.random()*gnames.length|0]}</span>`); }
    tEl.innerHTML = items.join("") + items.join("");
  }

  /* ---------- game data ---------- */
  const gameData = [
    { name:"Starlight Spins", cat:"Slots", emoji:"🌟", g:"#8a4dff,#ff3bd0", hot:true, pop:true },
    { name:"Nova Fortune", cat:"Slots", emoji:"💫", g:"#2ff0ff,#8a4dff", pop:true },
    { name:"Cosmic 7s", cat:"Slots", emoji:"7️⃣", g:"#e8a63d,#ff3bd0", hot:true, pop:true },
    { name:"Galaxy Gold", cat:"Jackpots", emoji:"🪙", g:"#ffd15c,#e8a63d", pop:true },
    { name:"Live Roulette", cat:"Live", emoji:"🎡", g:"#ff3bd0,#5a24c9", pop:true },
    { name:"Blackjack VIP", cat:"Table", emoji:"🃏", g:"#139ab0,#2ff0ff" },
    { name:"Astro Baccarat", cat:"Table", emoji:"🀄", g:"#8a4dff,#1b1340" },
    { name:"Meteor Megaways", cat:"Slots", emoji:"☄️", g:"#ff2e63,#e8a63d", hot:true, pop:true },
    { name:"Lunar Poker", cat:"Table", emoji:"♠️", g:"#2ff0ff,#1b1340" },
    { name:"Supernova Jackpot", cat:"Jackpots", emoji:"💥", g:"#ffd15c,#ff2e63", hot:true, pop:true },
    { name:"Dream Catcher", cat:"Live", emoji:"🎯", g:"#ff3bd0,#2ff0ff", pop:true },
    { name:"Astro Reels", cat:"Slots", emoji:"🔭", g:"#5a24c9,#ff3bd0" },
  ];
  function tileHTML(g) {
    return (g.hot ? '<div class="hot">🔥 HOT</div>' : "") +
      `<div class="emoji">${g.emoji}</div>` +
      `<div class="play"><span>▶ Play</span></div>` +
      `<div class="gname">${g.name}</div><div class="gcat">${g.cat}</div>`;
  }

  /* ---------- popular carousel ---------- */
  const carEl = document.getElementById("popularCarousel");
  if (carEl) {
    gameData.filter(g=>g.pop).concat(gameData.filter(g=>g.pop)).forEach((g) => {
      const t = document.createElement("a");
      t.href="signup.html"; t.className="game"; t.style.background=`linear-gradient(160deg, ${g.g})`;
      t.innerHTML = tileHTML(g); carEl.appendChild(t);
    });
    const step = 238;
    document.getElementById("carPrev")?.addEventListener("click", ()=>carEl.scrollBy({left:-step*2,behavior:"smooth"}));
    document.getElementById("carNext")?.addEventListener("click", ()=>carEl.scrollBy({left:step*2,behavior:"smooth"}));
  }

  /* ---------- top games grid ---------- */
  const cats = ["All","Slots","Live","Table","Jackpots"];
  const tabsEl = document.getElementById("gameTabs");
  const gridEl = document.getElementById("gamesGrid");
  let active = "All";
  function renderTabs(){ tabsEl.innerHTML=""; cats.forEach((c)=>{ const b=document.createElement("button");
    b.className="game-tab"+(c===active?" active":""); b.textContent=c; b.onclick=()=>{active=c;renderTabs();renderGames();}; tabsEl.appendChild(b); }); }
  function renderGames(){ gridEl.innerHTML=""; gameData.filter(g=>active==="All"||g.cat===active).forEach((g)=>{
    const t=document.createElement("a"); t.href="signup.html"; t.className="game"; t.style.background=`linear-gradient(160deg, ${g.g})`;
    t.innerHTML=tileHTML(g); gridEl.appendChild(t); }); }
  if (tabsEl && gridEl) { renderTabs(); renderGames(); }

  /* ---------- winners grid ---------- */
  const wg = document.getElementById("winnersGrid");
  if (wg) {
    const avs = ["🧑","👩","🧔","👱‍♀️","🧑‍🦱","👨‍🦰","👩‍🦳","🧑‍🦰"];
    for (let i=0;i<8;i++){
      const amt=(Math.floor(Math.random()*120)+8)*(Math.random()>.6?1000:100);
      const el=document.createElement("div"); el.className="winner";
      el.innerHTML = `<div class="av">${avs[i%avs.length]}</div>`+
        `<div><div class="wn">${names[Math.random()*names.length|0]}</div><div class="wg">${gnames[Math.random()*gnames.length|0]}</div></div>`+
        `<div class="wa">$${amt.toLocaleString("en-US")}</div>`;
      wg.appendChild(el);
    }
  }

  /* ---------- FAQ ---------- */
  const faqs = [
    { q:"How do I create a C4SINO account?", a:"Click “Join Now”, enter your name, email and phone number, and you're in. Your account and welcome bonus are set up automatically — no long forms." },
    { q:"How does the 5-tier welcome package work?", a:"Your first five deposits each receive a matched bonus plus free spins, building up to $1,500 + 300 free spins in total. Each tier is applied automatically when you deposit." },
    { q:"Is my information safe?", a:"Yes. We use SSL encryption to protect every submission, and your details are stored securely. We never sell your personal data." },
    { q:"Which payment methods are supported?", a:"Visa, Mastercard, PayPal, Apple Pay, bank transfer, and major cryptocurrencies including Bitcoin and Ethereum." },
    { q:"Can I play on mobile?", a:"Absolutely — C4SINO runs instantly in your mobile browser with no download needed, and a dedicated app experience is available too." },
    { q:"How fast are withdrawals?", a:"Most verified withdrawals are processed within hours, with instant payouts available on supported crypto and e-wallet methods." },
  ];
  const faqEl = document.getElementById("faqList");
  if (faqEl) faqs.forEach((f)=>{ const it=document.createElement("div"); it.className="q";
    it.innerHTML=`<div class="q-head">${f.q}<span class="chev">+</span></div><div class="q-body"><p>${f.a}</p></div>`;
    it.querySelector(".q-head").onclick=()=>it.classList.toggle("open"); faqEl.appendChild(it); });
})();
