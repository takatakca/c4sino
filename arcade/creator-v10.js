/* C4SINO v10 — live-video creator screens + income chips (Matt 2026-12-23).
   Animated live UI over creator imagery: viewers ticking, comments and
   hearts streaming, talking equalizer. EXAMPLE label stays: no fake live. */
(() => {
  'use strict';
  const lang = () => window.C4LANG || 'fr';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  const fmt = n => n.toLocaleString(lang() === 'fr' ? 'fr-CA' : lang() === 'es' ? 'es' : 'en-CA');

  const COMMENTS = [
    ['@marie.mtl', pick('that marquee!! 🔥', 'le marquee!! 🔥', '¡ese letrero! 🔥')],
    ['@kevplays', pick('65 games free?? lets go', '65 jeux gratuits?? go', '¿65 juegos gratis? vamos')],
    ['@sofia.live', pick('WAR is my favourite 😍', 'WAR c’est mon préféré 😍', 'WAR es mi favorito 😍')],
    ['@dave.qc', pick('joined with your link', 'rejoint avec ton lien', 'unido con tu enlace')],
    ['@lena777', pick('stream it tonight?', 'tu stream ce soir?', '¿transmites esta noche?')],
    ['@alexmtl', pick('the wheel!! 🎡', 'la roue!! 🎡', '¡la rueda! 🎡')],
    ['@julie.b', pick('love this program', 'j’adore ce programme', 'me encanta')],
    ['@marc.tv', pick('balance hidden 👌', 'solde caché 👌', 'saldo oculto 👌')],
  ];

  function liveUI(platEl) {
    const ui = document.createElement('span');
    ui.className = 'v10-live-ui';
    ui.setAttribute('aria-hidden', 'true');
    ui.innerHTML =
      '<span class="v10-live-top"><span class="v10-live-badge">● LIVE</span>' +
      '<span class="v10-viewers">👁 <b></b></span><span class="v10-plat"></span></span>' +
      '<span class="v10-comments"></span>' +
      '<span class="v10-talk"><i></i><i></i><i></i><i></i><i></i></span>' +
      '<span class="v10-progress"><i></i></span>';
    const viewers = ui.querySelector('.v10-viewers b');
    const plat = ui.querySelector('.v10-plat');
    const comments = ui.querySelector('.v10-comments');
    let count = 1180 + Math.floor(Math.random() * 240);
    let ci = Math.floor(Math.random() * COMMENTS.length);
    const tickViewers = () => {
      count = Math.max(900, count + Math.floor(Math.random() * 61) - 22);
      viewers.textContent = fmt(count);
      if (platEl) plat.textContent = platEl.textContent.trim();
    };
    const pushComment = () => {
      const [user, text] = COMMENTS[ci++ % COMMENTS.length];
      const c = document.createElement('span');
      c.className = 'v10-comment';
      c.innerHTML = '<b></b> ';
      c.querySelector('b').textContent = user;
      c.append(document.createTextNode(text));
      comments.append(c);
      while (comments.children.length > 3) comments.firstChild.remove();
    };
    const burst = () => {
      const h = document.createElement('span');
      h.className = 'v10-burst';
      h.textContent = ['♥', '👍', '🔥', '✨'][Math.floor(Math.random() * 4)];
      h.style.right = (10 + Math.random() * 22) + 'px';
      ui.append(h);
      setTimeout(() => h.remove(), 2700);
    };
    tickViewers(); pushComment(); pushComment();
    setInterval(tickViewers, 1800);
    setInterval(pushComment, 3400);
    setInterval(burst, 1400);
    return ui;
  }

  function enhance() {
    document.querySelectorAll('.v9-screen').forEach(screen => {
      if (screen.querySelector('.v10-live-ui')) return;
      screen.append(liveUI(screen.querySelector('.v9-platform')));
    });
    document.querySelectorAll('.v9-card').forEach((card, i) => {
      if (card.querySelector('.v10-mini-live')) return;
      const mini = document.createElement('span');
      mini.className = 'v10-mini-live';
      mini.setAttribute('aria-hidden', 'true');
      mini.innerHTML = '<span class="v10-live-badge">● LIVE</span>' +
        '<span class="v10-viewers">👁 <b></b></span>';
      const b = mini.querySelector('b');
      let n = 640 + i * 317;
      const tick = () => { n = Math.max(420, n + Math.floor(Math.random() * 41) - 14); b.textContent = fmt(n); };
      tick(); setInterval(tick, 2200 + i * 300);
      card.append(mini);
    });
    const head = document.querySelector('.community-head');
    if (head && !head.querySelector('.v10-income')) {
      const row = document.createElement('div');
      row.className = 'v10-income';
      const chips = [
        pick('<b>Stream</b> your session', '<b>Stream</b> ta session', '<b>Transmite</b> tu sesión'),
        pick('<b>Grow</b> your audience', '<b>Fais grandir</b> ton audience', '<b>Haz crecer</b> tu audiencia'),
        pick('<b>Earn</b> with your own link', '<b>Gagne</b> avec ton propre lien', '<b>Gana</b> con tu propio enlace'),
        pick('5% virtual-credit cashback', '5 % de cashback en crédits virtuels', '5 % de cashback en créditos virtuales'),
      ];
      chips.forEach(html => {
        const s = document.createElement('span');
        s.innerHTML = html;
        row.append(s);
      });
      const sub = head.querySelector('.section-sub');
      if (sub) sub.after(row); else head.append(row);
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enhance);
  else enhance();
  /* Lobby renders async and re-renders on language change: keep enhancing. */
  new MutationObserver(() => enhance()).observe(document.body, { childList: true, subtree: true });
})();
