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

  // Prize segments — jackpot, bonuses, spins, cash
  const segments = [
    { label: "JACKPOT",    c1: "#ff2e63", c2: "#a3103b", prize: "🏆 GRAND JACKPOT", dark: false, big: true },
    { label: "$50 BONUS",  c1: "#1b1340", c2: "#0e0a28", prize: "$50 Bonus" },
    { label: "150% MATCH", c1: "#8a4dff", c2: "#5a24c9", prize: "150% Deposit Match" },
    { label: "25 SPINS",   c1: "#1b1340", c2: "#0e0a28", prize: "25 Free Spins" },
    { label: "$500 FREE",  c1: "#ffd15c", c2: "#c9881f", prize: "$500 Bonus", dark: true },
    { label: "TRY AGAIN",  c1: "#1b1340", c2: "#0e0a28", prize: null },
    { label: "MEGA DEAL",  c1: "#2ff0ff", c2: "#139ab0", prize: "Mega Welcome Deal", dark: true },
    { label: "100 SPINS",  c1: "#ff3bd0", c2: "#b4169a", prize: "100 Free Spins" },
  ];
  const N = segments.length;
  const seg = (2 * Math.PI) / N;
  let size = 400, cx = 200, cy = 200, R = 186;

  // ---- marquee bulbs around the rim ----
  const ring = document.createElement("div");
  ring.className = "bulb-ring";
  if (box) box.appendChild(ring);
  const BULBS = 28;
  for (let i = 0; i < BULBS; i++) {
    const b = document.createElement("div");
    b.className = "bulb";
    const ang = (i / BULBS) * 360;
    b.style.transform = `rotate(${ang}deg) translateY(-214px)`;
    b.style.animationDelay = (i * (1.2 / BULBS)).toFixed(3) + "s";
    ring.appendChild(b);
  }

  function fit() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = rect.width || 400;
    canvas.width = size * dpr; canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = size / 2; cy = size / 2; R = size / 2 - 4;
    draw(currentRot, -1);
  }

  function roundText(ctx, text, radius, startAngle, dark, big) {
    ctx.save();
    ctx.rotate(startAngle + seg / 2);
    ctx.translate(radius, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = dark ? "#2a1a04" : "#ffffff";
    ctx.font = (big ? "900 " : "800 ") + Math.max(12, size * (big ? 0.05 : 0.042)) + "px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,.5)"; ctx.shadowBlur = 4;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function draw(rot, winIdx) {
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

      if (i === winIdx) { ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fill(); }

      ctx.strokeStyle = "rgba(255,233,168,.6)"; ctx.lineWidth = 2; ctx.stroke();
      roundText(ctx, s.label, R * 0.62, a0, s.dark, s.big);
    }
    ctx.beginPath(); ctx.arc(0, 0, R, 0, 2 * Math.PI);
    ctx.lineWidth = 5; ctx.strokeStyle = "rgba(255,209,92,.9)"; ctx.stroke();
    ctx.restore();
  }

  // weighting: keep jackpot/try-again rare, prizes generous
  const weights = [3, 15, 12, 16, 5, 7, 5, 16];
  function pick() {
    const t = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * t;
    for (let i = 0; i < N; i++) if ((r -= weights[i]) < 0) return i;
    return 0;
  }

  const btn = document.getElementById("spinBtn");
  const result = document.getElementById("spinResult");
  let currentRot = 0, spinning = false;
  const easeOutQuint = (t) => 1 - Math.pow(1 - t, 5);

  function spin() {
    if (spinning) return;
    spinning = true;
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
    const dur = 5600, t0 = performance.now();

    (function frame(now) {
      const p = Math.min((now - t0) / dur, 1);
      currentRot = start + (end - start) * easeOutQuint(p);
      draw(currentRot, -1);
      if (p < 1) requestAnimationFrame(frame);
      else { currentRot = end; draw(currentRot, idx); finish(idx); }
    })(t0);
  }

  function finish(idx) {
    const s = segments[idx];
    if (box) box.classList.remove("spinning");
    spinning = false; btn.disabled = false; btn.style.opacity = "1";
    btn.textContent = "🎡 Spin Again";

    if (!s.prize) {
      result.innerHTML = 'So close! <a href="signup.html" style="color:#fff;text-decoration:underline">Sign up</a> &amp; spin again 🎯';
      return;
    }
    // Spectacle
    flash();
    banner(s);
    burst();
    result.innerHTML = '🎉 You won <span style="color:#fff">' + s.prize + '</span>! <a href="signup.html" style="color:#fff;text-decoration:underline">Claim it →</a>';
  }

  function flash() {
    let f = document.querySelector(".win-flash");
    if (!f) { f = document.createElement("div"); f.className = "win-flash"; document.body.appendChild(f); }
    f.classList.remove("go"); void f.offsetWidth; f.classList.add("go");
  }

  function banner(s) {
    let b = document.querySelector(".win-banner");
    if (!b) { b = document.createElement("div"); b.className = "win-banner"; document.body.appendChild(b); }
    b.innerHTML = '<div class="big gold-text">' + (s.big ? "JACKPOT!" : "YOU WON!") + '</div><div class="prize">' + s.prize + "</div>";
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

  btn.addEventListener("click", spin);
  window.addEventListener("resize", fit);
  requestAnimationFrame(fit);
})();
