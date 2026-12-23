/* v12: subscription -> GAME page automatically (Matt 02:32). */
(() => {
  const form = document.getElementById('v12Sub');
  if (form) form.addEventListener('submit', e => {
    e.preventDefault();
    const email = form.querySelector('input').value.trim();
    try { localStorage.setItem('c4.notifyEmail', email); } catch { /* ignore */ }
    location.href = 'arcade/';
  });
})();
