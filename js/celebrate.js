/* ============================================================
   C4SINO — win celebration
   Full-screen fireworks + confetti + "CONGRATULATIONS!" burst,
   fired on a winning spin (listens for the c4:spin event).
   Canvas-based, no assets, auto-stops when the show is over.
   ============================================================ */
(function () {
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let canvas, ctx, W = 0, H = 0, dpr = 1;
  let parts = [], raf = 0, running = false;
  let confettiUntil = 0, fireUntil = 0, lastFire = 0;

  const COLORS = ["#ffd15c", "#ff3bd0", "#2ff0ff", "#8a4dff", "#fff4cf", "#ff2e63", "#2ee6a0", "#f6c945"];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const col = () => COLORS[(Math.random() * COLORS.length) | 0];

  function ensure() {
    if (canvas) return;
    canvas = document.createElement("canvas");
    canvas.className = "celebrate";
    document.body.appendChild(canvas);
    ctx = canvas.getContext("2d");
    resize();
    window.addEventListener("resize", resize);
  }
  function resize() {
    if (!canvas) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function addConfetti(n) {
    for (let i = 0; i < n; i++) {
      parts.push({ t: "c", x: rnd(0, W), y: rnd(-40, -8), vx: rnd(-1.2, 1.2), vy: rnd(1.6, 3.8),
        g: 0.045, rot: rnd(0, 6.28), vr: rnd(-0.25, 0.25), w: rnd(5, 10), h: rnd(8, 15),
        c: col(), sw: rnd(0.6, 1.6), ph: rnd(0, 6.28) });
    }
  }
  function firework(x, y) {
    const c = col();
    const n = 42 + ((Math.random() * 26) | 0);
    const spd = rnd(2.6, 5.4);
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * 6.283 + rnd(-0.05, 0.05);
      const v = spd * rnd(0.5, 1);
      parts.push({ t: "s", x, y, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, g: 0.04,
        c: Math.random() < 0.3 ? "#fff4cf" : c, size: rnd(1.6, 3.2), a: 1, dec: rnd(0.012, 0.022) });
    }
    parts.push({ t: "ring", x, y, r: 2, a: 1, c: "#ffffff" });
  }

  function frame(now) {
    ctx.clearRect(0, 0, W, H);
    if (now < confettiUntil) addConfetti(5);
    if (now < fireUntil && now - lastFire > 230) { lastFire = now; firework(rnd(W * 0.15, W * 0.85), rnd(H * 0.12, H * 0.5)); }

    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      if (p.t === "c") {
        p.vy += p.g; p.x += p.vx + Math.sin(p.y * 0.02 + p.ph) * p.sw; p.y += p.vy; p.rot += p.vr;
        if (p.y > H + 24) { parts.splice(i, 1); continue; }
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.globalAlpha = 1; ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      } else if (p.t === "s") {
        p.vx *= 0.985; p.vy = p.vy * 0.985 + p.g; p.x += p.vx; p.y += p.vy; p.a -= p.dec;
        if (p.a <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.a); ctx.fillStyle = p.c;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.283); ctx.fill();
      } else { // expanding ring flash
        p.r += 6; p.a -= 0.08;
        if (p.a <= 0) { parts.splice(i, 1); continue; }
        ctx.globalAlpha = Math.max(0, p.a); ctx.strokeStyle = p.c; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (now < confettiUntil || now < fireUntil || parts.length) raf = requestAnimationFrame(frame);
    else running = false;
  }

  function title(text) {
    let el = document.querySelector(".celebrate-title");
    if (!el) { el = document.createElement("div"); el.className = "celebrate-title"; document.body.appendChild(el); }
    el.textContent = text;
    el.classList.remove("go"); void el.offsetWidth; el.classList.add("go");
  }

  function start() {
    if (reduce) return;
    ensure();
    const now = performance.now();
    confettiUntil = now + 2800; fireUntil = now + 2500; lastFire = 0;
    firework(W * 0.5, H * 0.3);
    setTimeout(() => firework(W * 0.28, H * 0.26), 150);
    setTimeout(() => firework(W * 0.72, H * 0.28), 280);
    addConfetti(90);
    title("CONGRATULATIONS!");
    if (!running) { running = true; raf = requestAnimationFrame(frame); }
  }

  document.addEventListener("c4:spin", (e) => { if (e && e.detail && e.detail.won) start(); });
})();
