/* ============================================================
   C4SINO — LUXURY Wheel of Fortune
   Canvas segments (glossy), DOM marquee bulbs (chase + strobe),
   motion blur on spin, white-flash + win banner + coin burst.
   ============================================================ */
(function () {
  const host = document.getElementById("wheelEl");
  if (!host) return;
  const box = document.querySelector(".wheel-box");

  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:100%;height:100%;display:block;";
  host.appendChild(canvas);

  // Prize segments — gold Money Wheel. Radial labels + icon per wedge.
  const segments = [
    { icon: "🏆", label: "JACKPOT",   c1: "#5cc95c", c2: "#1d7a33", prize: "🏆 10,000 free credits!", big: true },
    { icon: "💵", label: "500 CR",      c1: "#ffdf7a", c2: "#e3920f", prize: "500 free credits", dark: true },
    { icon: "🎰", label: "100 CR", c1: "#23a6c9", c2: "#036d8c", prize: "100 free credits" },
    { icon: "💀", label: "BANKRUPT",  c1: "#394150", c2: "#0b0f16", prize: null, bust: true },
    { icon: "🪙", label: "50 CR",       c1: "#ffdf7a", c2: "#e3920f", prize: "50 free credits", dark: true },
    { icon: "💵", label: "250 CR",c1: "#23a6c9", c2: "#036d8c", prize: "250 free credits" },
    { icon: "💎", label: "GEMS",     c1: "#9a5cff", c2: "#4b1fa6", prize: "Mega Gem free credits" },
    { icon: "💰", label: "200 CR",      c1: "#ffdf7a", c2: "#e3920f", prize: "200 free credits", dark: true },
    { icon: "🔁", label: "TRY AGAIN", c1: "#2a3340", c2: "#141c26", prize: null },
    { icon: "7️⃣", label: "LUCKY 7",  c1: "#ff5a4d", c2: "#c01f12", prize: "Lucky 7 — 77 free credits" },
  ];
  const N = segments.length;
  const seg = (2 * Math.PI) / N;
  let size = 400, cx = 200, cy = 200, R = 186;

  // ---- marquee bulbs around the rim ----
  const ring = document.createElement("div");
  ring.className = "bulb-ring";
  if (box) box.appendChild(ring);
  const BULBS = 28;
  const bulbEls = [];
  for (let i = 0; i < BULBS; i++) {
    const b = document.createElement("div");
    b.className = "bulb";
    b.dataset.ang = (i / BULBS) * 360;
    b.style.animationDelay = (i * (1.2 / BULBS)).toFixed(3) + "s";
    ring.appendChild(b);
    bulbEls.push(b);
  }
  function placeBulbs() {
    const r = size / 2 + 7; // just outside the rim, scales with wheel
    bulbEls.forEach((b) => { b.style.transform = `rotate(${b.dataset.ang}deg) translateY(${-r}px)`; });
  }

  function fit() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = rect.width || 400;
    canvas.width = size * dpr; canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = size / 2; cy = size / 2; R = size / 2 - 4;
    placeBulbs();
    draw(currentRot, -1);
  }

  // Radial label: reads along the spoke (center -> rim), with an icon near the rim.
  // Dynamically flips so a wedge in the lower half isn't drawn upside-down.
  function drawLabel(ctx, i, a0, rot) {
    const s = segments[i];
    ctx.save();
    ctx.rotate(a0 + seg / 2);                 // +x axis now bisects the wedge
    const phi = rot - Math.PI / 2 + a0;       // on-screen angle of the outward direction
    const flip = Math.cos(phi) < 0;
    if (flip) ctx.rotate(Math.PI);
    const dir = flip ? -1 : 1;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0,0,0,.55)"; ctx.shadowBlur = 4;

    // clean radial label — no icons/emojis; sits in the outer ring, clear of the hub
    ctx.fillStyle = s.dark ? "#2a1a04" : "#ffffff";
    let fs = Math.round(size * (s.big ? 0.05 : 0.04));
    const maxLen = R * .405;
    ctx.font = "900 " + fs + "px 'Segoe UI',system-ui,sans-serif";
    while (ctx.measureText(s.label).width > maxLen && fs > 9) {
      fs--; ctx.font = "900 " + fs + "px 'Segoe UI',system-ui,sans-serif";
    }
    ctx.fillText(s.label, dir * R * .704, 0, maxLen);
    ctx.restore();
  }

  // Only the enamel and pins turn. The rim reflects light from a fixed
  // source, and the pawl is lifted when a divider passes twelve o’clock.
  const pawl = box?.querySelector('.wheel-pointer');
  function hardware(ctx, rot) {
    const brass = ctx.createLinearGradient(-R * .58, -R, R * .58, R);
    ['#974506','#ffdb80','#fff8dc','#ac5d0c','#fff4ba','#d8871b','#773a08','#e1a549','#fff2b2'].forEach((c,i) => brass.addColorStop(i/8, c));
    function hoop(r, width, fill) {
      ctx.beginPath(); ctx.arc(0,0,R*r,0,Math.PI*2);
      ctx.lineWidth = width; ctx.strokeStyle = fill; ctx.stroke();
    }
    const glass = ctx.createRadialGradient(0,0,0,0,0,R);
    glass.addColorStop(0,'#08030986'); glass.addColorStop(.47,'#03020a20');
    glass.addColorStop(.7,'#ffffff00'); glass.addColorStop(.91,'#11040014');
    glass.addColorStop(.965,'#110300b5'); glass.addColorStop(1,'#11030000');
    ctx.beginPath(); ctx.arc(0,0,R,0,Math.PI*2);
    ctx.fillStyle = glass; ctx.fill();
    hoop(.472, R*.018, brass);
    hoop(.489, 1, '#ffe8a6');
    hoop(.966, R*.076, '#472205');
    hoop(.977, R*.055, brass);
    hoop(.985, 1, '#fff7cf');
    hoop(.964, 1, '#7a4717');
    hoop(.925, 1.5, brass);
    const r = R * .028;
    for (let i=0; i<N; i++) {
      const angle = rot - Math.PI/2 + seg*(i-.5);
      const x = Math.cos(angle)*R*.94, y = Math.sin(angle)*R*.94;
      ctx.beginPath(); ctx.arc(x+1,y+2,r*1.2,0,Math.PI*2);
      ctx.fillStyle = '#291108bf'; ctx.fill();
      const head = ctx.createRadialGradient(x-r*.3,y-r*.4,0,x,y,r);
      head.addColorStop(0,'#fff'); head.addColorStop(.25,'#fff1b8');
      head.addColorStop(.66,'#d78018'); head.addColorStop(.87,'#734008'); head.addColorStop(1,'#ffe6a5');
      ctx.beginPath(); ctx.arc(x,y,r,0,Math.PI*2); ctx.fillStyle = head; ctx.fill();
    }
    if (pawl && !reduce) {
      const phase = ((rot/seg + .5) % 1 + 1) % 1;
      const angle = phase > .87 ? (phase - .87) * -110 : -14.3*Math.exp(-phase*19)*Math.cos(phase*27);
      pawl.style.transform = 'translateX(-50%) rotate(' + angle.toFixed(2) + 'deg)';
    }
  }

  function draw(rot, winIdx, pulse) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot - Math.PI / 2 - seg / 2);

    for (let i = 0; i < N; i++) {
      const a0 = i * seg, s = segments[i];
      const grad = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R);
      grad.addColorStop(0, s.c1);
      grad.addColorStop(1, s.c2);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, a0, a0 + seg);
      ctx.closePath();
      ctx.fillStyle = grad; ctx.fill();

      // gloss highlight on one edge
      const gl = ctx.createLinearGradient(0, 0, Math.cos(a0) * R, Math.sin(a0) * R);
      gl.addColorStop(0, "rgba(255,255,255,0)");
      gl.addColorStop(1, "rgba(255,255,255,.12)");
      ctx.fillStyle = gl; ctx.fill();

      // winning wedge: pulsing bright overlay
      if (i === winIdx) {
        const a = 0.20 + 0.55 * (pulse || 0);
        ctx.fillStyle = "rgba(255,255,255," + a.toFixed(3) + ")"; ctx.fill();
      }

      ctx.strokeStyle = "rgba(255,233,168,.6)"; ctx.lineWidth = 2; ctx.stroke();
      drawLabel(ctx, i, a0, rot);
    }

    // winning wedge glow outline
    if (winIdx >= 0) {
      const a0 = winIdx * seg;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R, a0, a0 + seg); ctx.closePath();
      ctx.lineWidth = 4 + 3 * (pulse || 0);
      ctx.strokeStyle = "rgba(255,255,255," + (0.5 + 0.5 * (pulse || 0)).toFixed(3) + ")";
      ctx.shadowColor = "rgba(255,221,120,.95)"; ctx.shadowBlur = 18 * (0.4 + (pulse || 0));
      ctx.stroke(); ctx.shadowBlur = 0;
    }

    ctx.rotate(-rot + Math.PI / 2 + seg / 2);
    hardware(ctx, rot);
    ctx.restore();
  }

  // weighting: keep jackpot/bankrupt/try-again rare, prizes generous
  const weights = [2, 14, 12, 4, 15, 10, 7, 14, 8, 7];
  function pick() {
    const t = weights.reduce((a, b) => a + b, 0);
    const word = new Uint32Array(1);
    const range = 2 ** 32, limit = range - (range % t);
    do { crypto.getRandomValues(word); } while (word[0] >= limit);
    let r = word[0] % t;
    for (let i = 0; i < N; i++) if ((r -= weights[i]) < 0) return i;
    return 0;
  }

  const btn = document.getElementById("wheelBtn");
  const result = document.getElementById("spinResult");
  let currentRot = 0, spinning = false;
  let winHold = -1, winT0 = 0;       // post-spin flashing winner
  // A short push followed by a free coast and a gentle mechanical stop.
  function spinTravel(t) {
    const push = .115;
    const scale = push / 2 + (1 - push) / 3;
    if (t < push) return t * t / (2 * push * scale);
    return 1 - (1 - push) / (3 * scale) * Math.pow((1 - t) / (1 - push), 3);
  }

  function spin() {
    if (spinning) return;
    spinning = true;
    // Tell the page a spin has begun so the auto welcome popup stands down
    // immediately (rather than popping up over a spinning wheel).
    document.dispatchEvent(new CustomEvent("c4:spinstart"));
    result.textContent = "";
    btn.disabled = true; btn.style.opacity = ".7";
    if (box) box.classList.add("spinning");

    const idx = pick();
    const start = currentRot;
    const aligned = -idx * seg;
    const extra = (7 + Math.floor(Math.random() * 3)) * 2 * Math.PI;
    let delta = aligned - (start % (2 * Math.PI));
    delta = ((delta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const end = start + extra + delta;
    const dur = reduce ? 240 : 5600, t0 = performance.now();

    // Settle exactly once, no matter who gets here first.
    let settled = false;
    const settle = () => {
      if (settled) return; settled = true;
      currentRot = end; draw(currentRot, idx); finish(idx);
    };

    (function frame(now) {
      if (settled) return;
      const p = Math.min((now - t0) / dur, 1);
      currentRot = reduce ? end : start + (end - start) * spinTravel(p);
      draw(currentRot, -1);
      if (p < 1) requestAnimationFrame(frame);
      else settle();
    })(t0);

    // Safety net: requestAnimationFrame is throttled/suspended in background
    // tabs and most headless/automated browsers, so the rAF loop above can
    // never reach p=1 — which would mean finish() (and the c4:spin event that
    // opens the claim modal) never fires. This timer force-settles the spin so
    // the modal ALWAYS appears. setTimeout still fires when a tab regains focus.
    setTimeout(settle, dur + 400);
  }

  function finish(idx) {
    const s = segments[idx];
    if (box) box.classList.remove("spinning");
    spinning = false; btn.disabled = false; btn.style.opacity = "1";
    btn.textContent = "🎡 Spin Again";

    // start the winner flash/pulse (driven in the idle loop)
    winHold = idx; winT0 = performance.now();

    if (!s.prize) {
      const msg = s.bust
        ? 'Bankrupt! 😅 <a href="signup.html" style="color:#fff;text-decoration:underline">Sign up</a> to play free as guest &amp; spin again'
        : 'So close! <a href="signup.html" style="color:#fff;text-decoration:underline">Sign up</a> &amp; spin again 🎯';
      result.innerHTML = msg;
      document.dispatchEvent(new CustomEvent("c4:spin", { detail: { won: false, label: s.label } }));
      return;
    }
    // Spectacle — quick flash here; fireworks/confetti handled by celebrate.js via the c4:spin event
    flash();
    result.innerHTML = '🎉 Virtual credits: <span style="color:#fff">' + s.prize + '</span>! <a href="signup.html" style="color:#fff;text-decoration:underline">Play as guest →</a>';
    document.dispatchEvent(new CustomEvent("c4:spin", { detail: { won: true, prize: s.prize, big: !!s.big } }));
  }

  function flash() {
    let f = document.querySelector(".win-flash");
    if (!f) { f = document.createElement("div"); f.className = "win-flash"; document.body.appendChild(f); }
    f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
  }

  function banner(s) {
    let b = document.querySelector(".win-banner");
    if (!b) { b = document.createElement("div"); b.className = "win-banner"; document.body.appendChild(b); }
    b.innerHTML = '<div class="big gold-text">' + (s.big ? "JACKPOT · CREDITS!" : "FREE CREDITS!") + '</div><div class="prize">' + s.prize + "</div>";
    b.classList.remove("go"); void b.offsetWidth; b.classList.add("go");
  }

  function burst() {
    const host2 = document.body;
    const colors = ["#ffd15c", "#ff3bd0", "#2ff0ff", "#8a4dff", "#fff4cf", "#ff2e63", "#2ee6a0"];
    const coins = ["🪙", "💰", "💎", "⭐"];
    for (let i = 0; i < 80; i++) {
      const bit = document.createElement("i");
      const useCoin = Math.random() > 0.55;
      if (useCoin) {
        bit.textContent = coins[(Math.random() * coins.length) | 0];
        bit.style.cssText = "position:fixed;z-index:93;pointer-events:none;font-size:" + (16 + Math.random() * 18) + "px;";
      } else {
        bit.style.cssText = "position:fixed;z-index:93;pointer-events:none;width:10px;height:15px;background:" + colors[(Math.random() * colors.length) | 0] + ";" + (Math.random() > .5 ? "border-radius:50%;" : "");
      }
      const startX = window.innerWidth / 2, startY = window.innerHeight / 2;
      bit.style.left = startX + "px"; bit.style.top = startY + "px";
      document.body.appendChild(bit);
      const ang = Math.random() * Math.PI * 2;
      const vel = 120 + Math.random() * 380;
      const dx = Math.cos(ang) * vel, dy = Math.sin(ang) * vel - 180;
      const rot = (Math.random() * 720 - 360);
      bit.animate(
        [
          { transform: "translate(0,0) rotate(0)", opacity: 1 },
          { transform: `translate(${dx}px, ${dy + 500}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: 1600 + Math.random() * 900, easing: "cubic-bezier(.15,.6,.3,1)" }
      ).onfinish = () => bit.remove();
    }
  }

  /* ---- idle loop: gentle continuous spin + periodic jackpot flash ----
     This is the live "hero clip" effect (gold wheel turning, lights &
     jackpot flashes, looping) rendered in-canvas — no video, no credits. */
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let lastIdle = 0;
  function idle(now) {
    const dt = Math.min(50, Math.max(0, now - lastIdle));
    lastIdle = now;
    if (!reduce && !spinning && !document.hidden && host.getBoundingClientRect().bottom > 0) {
      if (winHold >= 0) {
        const el = performance.now() - winT0;
        const pulse = 0.5 + 0.5 * Math.sin(el / 1000 * Math.PI * 6);
        draw(currentRot, winHold, pulse);
        if (box) box.classList.toggle("flash", pulse > 0.62);
        if (el > 2600) { winHold = -1; if (box) box.classList.remove("flash"); }
      } else {
        currentRot += dt * .00024; draw(currentRot, -1);
      }
    }
    requestAnimationFrame(idle);
  }
  if (!reduce) {
    setInterval(() => {
      if (!spinning && winHold < 0 && box) { box.classList.add("flash"); setTimeout(() => box.classList.remove("flash"), 650); }
    }, 4800);
  }

  btn.addEventListener("click", spin);
  // Let players spin by clicking the wheel itself — not just the button.
  // The canvas, pointer and center hub are all children of .wheel-box, so a
  // click on any of them bubbles here. spin() already no-ops while spinning.
  if (box) {
    box.style.cursor = "pointer";
    box.setAttribute("role", "button");
    box.setAttribute("tabindex", "0");
    box.setAttribute("aria-label", "Spin the wheel");
    box.addEventListener("click", spin);
    box.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); spin(); }
    });
  }
  window.addEventListener("resize", fit);
  requestAnimationFrame(fit);
  requestAnimationFrame(idle);
})();
