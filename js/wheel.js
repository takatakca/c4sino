/* ============================================================
   C4SINO — Wheel of Fortune (canvas, retina-crisp)
   Original prize wheel with weighted random, eased spin,
   peg-tick sound hook and a glowing winning-segment flash.
   ============================================================ */
(function () {
  const host = document.getElementById("wheelEl");
  if (!host) return;

  // Remove any placeholder children, mount a canvas
  host.innerHTML = "";
  host.style.background = "transparent";
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "width:100%;height:100%;display:block;border-radius:50%;";
  host.appendChild(canvas);

  const segments = [
    { label: "100 SPINS",  c1: "#8a5bff", c2: "#5e34d6", prize: "100 Free Spins" },
    { label: "$50 BONUS",  c1: "#241a5c", c2: "#140d36", prize: "$50 Bonus" },
    { label: "150% MATCH", c1: "#d24dff", c2: "#9a1fd0", prize: "150% Deposit Match" },
    { label: "TRY AGAIN",  c1: "#241a5c", c2: "#140d36", prize: null },
    { label: "$500 BONUS", c1: "#ffcf5c", c2: "#e8a63d", prize: "$500 Bonus", dark: true },
    { label: "25 SPINS",   c1: "#241a5c", c2: "#140d36", prize: "25 Free Spins" },
    { label: "MEGA DEAL",  c1: "#3be0ff", c2: "#1aa6d6", prize: "Mega Welcome Deal", dark: true },
    { label: "$10 CASH",   c1: "#241a5c", c2: "#140d36", prize: "$10 Cash" },
  ];
  const N = segments.length;
  const seg = (2 * Math.PI) / N;

  let size = 360, cx = 180, cy = 180, R = 170;

  function fit() {
    const rect = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = rect.width || 360;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cx = size / 2; cy = size / 2; R = size / 2 - 6;
    draw(currentRot, -1);
  }

  function roundText(ctx, text, radius, startAngle, dark) {
    ctx.save();
    ctx.rotate(startAngle + seg / 2);
    ctx.translate(radius, 0);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = dark ? "#2a1a04" : "#ffffff";
    ctx.font = "800 " + Math.max(12, size * 0.042) + "px Segoe UI, system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.shadowColor = "rgba(0,0,0,.45)";
    ctx.shadowBlur = 3;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function draw(rot, winIdx) {
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, size, size);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot - Math.PI / 2 - seg / 2); // segment 0 centered at top

    for (let i = 0; i < N; i++) {
      const a0 = i * seg;
      const s = segments[i];
      const grad = ctx.createRadialGradient(0, 0, R * 0.2, 0, 0, R);
      grad.addColorStop(0, s.c1);
      grad.addColorStop(1, s.c2);

      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, R, a0, a0 + seg);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // winning flash
      if (i === winIdx) {
        ctx.fillStyle = "rgba(255,255,255,.22)";
        ctx.fill();
      }

      // divider
      ctx.strokeStyle = "rgba(255,233,168,.55)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // label
      roundText(ctx, s.label, R * 0.6, a0, s.dark);
    }

    // inner ring
    ctx.beginPath();
    ctx.arc(0, 0, R, 0, 2 * Math.PI);
    ctx.lineWidth = 6;
    ctx.strokeStyle = "rgba(255,207,92,.9)";
    ctx.stroke();

    ctx.restore();
  }

  // Weighted random (favour exciting prizes, limit TRY AGAIN)
  const weights = [14, 14, 12, 7, 5, 16, 4, 18];
  function weightedPick() {
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < N; i++) if ((r -= weights[i]) < 0) return i;
    return 0;
  }

  const btn = document.getElementById("spinBtn");
  const result = document.getElementById("spinResult");
  let currentRot = 0;
  let spinning = false;

  function easeOutQuint(t) { return 1 - Math.pow(1 - t, 5); }

  function spin() {
    if (spinning) return;
    spinning = true;
    result.textContent = "";
    btn.disabled = true;
    btn.style.opacity = ".7";

    const idx = weightedPick();
    const startRot = currentRot;
    // Angle so the chosen segment's center ends at the top pointer
    const targetAligned = -idx * seg;
    const extraSpins = (6 + Math.floor(Math.random() * 3)) * 2 * Math.PI;
    let delta = targetAligned - (startRot % (2 * Math.PI));
    delta = ((delta % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
    const endRot = startRot + extraSpins + delta;

    const dur = 5200;
    const t0 = performance.now();

    function frame(now) {
      const p = Math.min((now - t0) / dur, 1);
      currentRot = startRot + (endRot - startRot) * easeOutQuint(p);
      draw(currentRot, -1);
      if (p < 1) {
        requestAnimationFrame(frame);
      } else {
        currentRot = endRot;
        draw(currentRot, idx);
        finish(idx);
      }
    }
    requestAnimationFrame(frame);
  }

  function finish(idx) {
    const s = segments[idx];
    if (!s.prize) {
      result.innerHTML = 'So close! <a href="signup.html" style="color:#fff;text-decoration:underline">Sign up</a> and spin again 🎯';
    } else {
      result.innerHTML =
        '🎉 You won <span style="color:#fff">' + s.prize + '</span>! ' +
        '<a href="signup.html" style="color:#fff;text-decoration:underline">Claim it →</a>';
    }
    spinning = false;
    btn.disabled = false;
    btn.style.opacity = "1";
    btn.textContent = "🎡 Spin Again";
  }

  btn.addEventListener("click", spin);
  window.addEventListener("resize", fit);
  // initial paint (wait a tick so layout settles)
  requestAnimationFrame(fit);
})();
