/* ============================================================
   C4SINO — welcome page (confetti + personalised greeting)
   ============================================================ */
(function () {
  // Personalise with the name captured on the form (if present)
  try {
    const name = sessionStorage.getItem("c4sino_name");
    const slot = document.getElementById("nameSlot");
    if (name && slot) {
      const first = name.split(" ")[0];
      slot.textContent = ", " + first + "!";
    }
  } catch (_) {}

  // Show the prize won on the wheel, carried through the whole funnel.
  try {
    const prize = sessionStorage.getItem("c4sino_prize");
    const line = document.getElementById("wonLine");
    if (prize && line) {
      line.innerHTML = '🏆 Your prize — <span class="amt">' + prize + '</span> — is locked to this account.';
      line.hidden = false;
    }
  } catch (_) {}

  // Confetti (skip entirely when the visitor prefers reduced motion)
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const host = document.getElementById("confetti");
  if (!host || reduce) return;
  const colors = ["#ffcf5c", "#c23bff", "#3be0ff", "#7b4dff", "#ffe9a8", "#ff6b6b"];
  const count = 120;
  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    const c = colors[Math.floor(Math.random() * colors.length)];
    bit.style.background = c;
    bit.style.left = Math.random() * 100 + "vw";
    bit.style.animationDuration = 2.5 + Math.random() * 2.5 + "s";
    bit.style.animationDelay = Math.random() * 1.2 + "s";
    bit.style.transform = `rotate(${Math.random() * 360}deg)`;
    if (Math.random() > 0.5) bit.style.borderRadius = "50%";
    host.appendChild(bit);
  }
  // Clear confetti elements after the burst so the page stays light
  setTimeout(() => { host.innerHTML = ""; }, 6500);
})();
