/* C4SINO lobby maître + mode streamer (chantiers 9-10, Matt 2026-12-22).
   Style inspiré Betty/GGPoker/PartyCasino, marque/textes 100% C4SINO.
   Rien d'affiché sans fonction réelle: pas de faux live, gagnant, compteur,
   24/7, download ou réseau social sans lien réel. Crédits virtuels seulement. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const lang = () => window.C4LANG || 'fr';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };
  const api = () => window.C4LobbyAPI;
  const fmt = n => api() ? api().fmt(n) : String(n);

  /* ---------- Streamer state (persisted) ---------- */
  const SKEY = 'c4free.streamer';
  let S = { on: false, hideBalance: true, hideCards: true, startedAt: 0, channel: '' };
  try { S = { ...S, ...JSON.parse(localStorage.getItem(SKEY) || '{}') }; } catch { /* keep defaults */ }
  function saveS() { try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch { /* session only */ } }
  function applyStreamer() {
    window.C4StreamerOn = S.on;
    window.C4HideBalance = S.on && S.hideBalance;
    document.body.classList.toggle('streamer-on', S.on);
    document.body.classList.toggle('streamer-hide-cards', S.on && S.hideCards);
    if (api()) { api().wallet.setStreamer(S.on); }
    const c = $('credits'); if (c && api()) c.textContent = window.C4HideBalance ? '•••' : fmt(api().wallet.balance);
    renderStreamerBars(); syncBottomNav();
  }
  function setStreamer(on) {
    S.on = on;
    if (on && !S.startedAt) S.startedAt = Date.now();
    if (!on) S.startedAt = 0;
    saveS(); applyStreamer();
  }

  /* ---------- Header guest / signup paused ---------- */
  function headerButtons() {
    const g = $('guestBtn'), s = $('signupBtn');
    g.textContent = pick('Guest mode · ON', 'Mode invité · ACTIF', 'Modo invitado · ACTIVO');
    s.textContent = pick('Sign up · paused', 'Inscription · en pause', 'Registro · en pausa');
    const info = () => {
      if (!api()) return;
      api().present(pick('Guest mode', 'Mode invité', 'Modo invitado'),
        api().para(pick('You are playing as a guest with free virtual credits. No account, no purchase, no withdrawal. Sign-up is paused while the form is being repaired; nothing you type here creates an account.',
          'Tu joues en invité avec des crédits virtuels gratuits. Aucun compte, aucun achat, aucun retrait. L’inscription est en pause pendant la réparation du formulaire; rien de ce que tu écris ici ne crée un compte.',
          'Juegas como invitado con créditos virtuales gratis. Sin cuenta, sin compra, sin retiro. El registro está en pausa mientras se repara el formulario; nada de lo que escribas aquí crea una cuenta.')),
        api().para(pick('18+ Québec · Virtual credits only · Refills of 1,000 credits are free and unlimited.',
          '18 ans et plus au Québec · Crédits virtuels seulement · Recharges de 1 000 crédits gratuites et illimitées.',
          '18 años o más en Quebec · Solo créditos virtuales · Recargas de 1.000 créditos gratis e ilimitadas.')));
    };
    g.onclick = info; s.onclick = info;
  }

  /* ---------- Category rail (real categories only) ---------- */
  const CATS = [
    ['home', () => pick('Home', 'Accueil', 'Inicio'), 'all'],
    ['instant', () => 'Insta Play', 'instant'],
    ['slots', () => pick('Slots', 'Machines à sous', 'Tragamonedas'), 'slots'],
    ['jackpot', () => 'Jackpot', 'slots'],
    ['tables', () => pick('Tables', 'Tables', 'Mesas'), 'tables'],
    ['blackjack', () => 'Blackjack', 'blackjack'],
    ['roulette', () => 'Roulette', 'roulette'],
    ['crash', () => 'Crash', 'crash'],
    ['lottery', () => pick('Lottery', 'Loterie', 'Lotería'), 'lottery'],
    ['streamers', () => 'Streamers', null],
    ['favourites', () => pick('Favourites', 'Favoris', 'Favoritos'), 'favourites']
  ];
  const CAT_ICON = { home: 'all', instant: 'instant', slots: 'slots', jackpot: 'slots', tables: 'tables', blackjack: 'blackjack', roulette: 'roulette', crash: 'crash', lottery: 'lottery', streamers: 'play', favourites: 'heart' };
  function goCategory(key, filter) {
    if (key === 'streamers') { document.getElementById('streamersSection')?.scrollIntoView({ behavior: 'smooth' }); return; }
    if (api() && !api().goHome()) return;
    if (api()) api().select(filter);
    $('collection').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function catRail() {
    const rail = $('catRail'); rail.replaceChildren();
    const inner = el('div', 'cat-inner');
    for (const [key, label, filter] of CATS) {
      const b = el('button', 'cat-tile'); b.dataset.cat = key;
      const ic = el('span', 'cat-icon');
      if (api()) ic.append(api().icon(CAT_ICON[key]));
      b.append(ic, el('span', 'cat-label', label()));
      b.onclick = () => goCategory(key, filter);
      inner.append(b);
    }
    rail.append(inner);
  }

  /* ---------- Drawer (hamburger) ---------- */
  function drawer() {
    const d = $('drawer'), burger = $('burger');
    const links = [
      [pick('All games (65)', 'Tous les jeux (65)', 'Todos los juegos (65)'), () => goCategory('home', 'all')],
      [pick('Favourites', 'Favoris', 'Favoritos'), () => goCategory('favourites', 'favourites')],
      [pick('Round history', 'Historique des manches', 'Historial de rondas'), () => api()?.log()],
      [pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer'), () => streamerPanel()],
      [pick('Safe play', 'Jeu responsable', 'Juego responsable'), () => api()?.protection()],
      ['FAQ', () => $('faqSection')?.scrollIntoView({ behavior: 'smooth' })],
      [pick('Customer service', 'Service client', 'Servicio al cliente'), () => $('serviceSection')?.scrollIntoView({ behavior: 'smooth' })]
    ];
    d.replaceChildren(...links.map(([label, fn]) => {
      const b = el('button', 'drawer-link', label);
      b.onclick = () => { d.hidden = true; burger.setAttribute('aria-expanded', 'false'); fn(); };
      return b;
    }));
    burger.onclick = () => {
      d.hidden = !d.hidden;
      burger.setAttribute('aria-expanded', String(!d.hidden));
    };
  }

  /* ---------- Hero jackpot strip (real local pots) ---------- */
    /* ---------- Hero jackpot marquee + bonus wheel (real local pots) ----------
     Build-once: the 5s refresh / c4:hud only animates the counters toward the
     real pots, it never rebuilds the DOM (wheel + bulbs keep spinning).
     First paint is the exact pot; later real increases climb, never overshoot. */
  const heroJP = { shown: [null, null, null, null], raf: 0, pulse: 0 };
  function heroJackpot() {
    const host = $('heroJackpot'); if (!host || !api()) return;
    const pots = api().wallet.tiers.pots; // MINI MINOR MAJOR GRAND (real, local)
    const names = ['GRAND', 'MAJOR', 'MINOR', 'MINI'];
    const vals = [pots[3], pots[2], pots[1], pots[0]].map(v => Math.round(v * 100) / 100);
    const paint = arr => host.querySelectorAll('.hero-jp-value')
      .forEach((n, i) => { n.textContent = fmt(Math.round(arr[i] * 100) / 100); });

    if (host.dataset.lang !== lang() || !host.querySelector('.hero-jp-pots')) {
      host.dataset.lang = lang();
      host.setAttribute('role', 'region');
      host.setAttribute('aria-label', pick(
        'Local progressive jackpots · virtual credits',
        'Jackpots progressifs locaux · crédits virtuels',
        'Jackpots progresivos locales · créditos virtuales'));
      host.replaceChildren();

      // Marquee bulb rows (top + bottom), chase animation in CSS.
      const bulbRow = cls => {
        const row = el('span', cls); row.setAttribute('aria-hidden', 'true');
        for (let i = 0; i < 28; i++) {
          const b = el('i'); b.style.setProperty('--i', i); row.append(b);
        }
        return row;
      };

      // Casino sign.
      const sign = el('div', 'hero-jp-sign');
      sign.append(
        el('span', 'hero-jp-label', pick('Local progressive', 'Progressif local', 'Progresivo local')),
        el('span', 'hero-jp-title', 'JACKPOT'),
        el('span', 'hero-jp-sub', pick('Virtual credits only', 'Crédits virtuels seulement', 'Solo créditos virtuales')));

      // The four real pots.
      const potGrid = el('div', 'hero-jp-pots');
      names.forEach(n => {
        const cell = el('span', 'hero-jp-cell jp-' + n.toLowerCase());
        cell.append(el('small', '', n), el('strong', 'hero-jp-value', ''));
        potGrid.append(cell);
      });

      // Bonus wheel: spinning segmented disc + bulb ring + pointer, real link.
      const wheel = el('a', 'hero-wheel');
      wheel.href = '#wheel-of-fortune-c4';
      wheel.setAttribute('aria-label', pick(
        'Bonus wheel — spin for virtual credits',
        'Roue bonus — tourne pour des crédits virtuels',
        'Rueda bonus — gira por créditos virtuales'));
      const stage = el('span', 'hero-wheel-stage'); stage.setAttribute('aria-hidden', 'true');
      const disc = el('span', 'hero-wheel-disc hero-wheel-photo');
      /* vraie photo roulette (Wikimedia CC) en fond CSS, pas de disc AI */
      const ring = el('span', 'hero-wheel-bulbs');
      for (let i = 0; i < 12; i++) {
        const b = el('i'); b.style.setProperty('--i', i);
        b.style.setProperty('--a', (i * 30) + 'deg'); ring.append(b);
      }
      stage.append(disc, ring, el('span', 'hero-wheel-ball-orbit'), el('span', 'hero-wheel-pointer'));
      const copy = el('span', 'hero-wheel-copy');
      copy.append(
        el('strong', 'hero-wheel-title', pick('Bonus wheel', 'Roue bonus', 'Rueda bonus')),
        el('small', 'hero-wheel-sub', pick(
          'Spin for virtual credits', 'Tourne pour des crédits virtuels', 'Gira por créditos virtuales')),
        el('span', 'hero-wheel-cta', pick('Play', 'Jouer', 'Jugar') + ' ›'));
      wheel.append(stage, copy);

      host.append(
        bulbRow('hero-jp-bulbs hero-jp-bulbs-top'), sign, potGrid, wheel,
        bulbRow('hero-jp-bulbs hero-jp-bulbs-bottom'));

      // First paint (or language rebuild): exact values, no invented climb.
      vals.forEach((v, i) => { if (heroJP.shown[i] == null) heroJP.shown[i] = v; });
      paint(heroJP.shown);
    }

    const cells = [...host.querySelectorAll('.hero-jp-cell')];
    const from = heroJP.shown.slice();
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || document.hidden || from.every((v, i) => v === vals[i])) {
      cancelAnimationFrame(heroJP.raf);
      heroJP.shown = vals.slice(); paint(heroJP.shown);
      cells.forEach(c => c.classList.remove('is-up'));
      return;
    }
    cancelAnimationFrame(heroJP.raf);
    clearTimeout(heroJP.pulse);
    const dur = vals.some((v, i) => v < from[i]) ? 450 : 1150; // award reset = fast drop
    cells.forEach((c, i) => c.classList.toggle('is-up', vals[i] > from[i]));
    const t0 = performance.now();
    const step = now => {
      const p = Math.min(1, (now - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3); // easeOutCubic, lands exactly on the real pot
      heroJP.shown = vals.map((v, i) => from[i] + (v - from[i]) * e);
      paint(heroJP.shown);
      if (p < 1) { heroJP.raf = requestAnimationFrame(step); return; }
      heroJP.shown = vals.slice(); paint(heroJP.shown);
      heroJP.pulse = setTimeout(() => cells.forEach(c => c.classList.remove('is-up')), 380);
    };
    heroJP.raf = requestAnimationFrame(step);
  }

  function streamLabel() {
    return S.on ? pick('Turn Streamer Mode off', 'Éteindre le Mode Streamer', 'Apagar Modo Streamer')
                : pick('Turn Streamer Mode on', 'Allumer le Mode Streamer', 'Encender Modo Streamer');
  }
  function streamBadge() {
    return S.on ? pick('STREAMER MODE · ON', 'MODE STREAMER · ACTIF', 'MODO STREAMER · ACTIVO')
                : pick('STREAMER MODE', 'MODE STREAMER', 'MODO STREAMER');
  }
  function streamerSwitch() {
    const wrap = el('label', 'streamer-switch');
    const input = el('input'); input.type = 'checkbox'; input.checked = S.on;
    input.setAttribute('aria-label', pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer'));
    input.onchange = () => setStreamer(input.checked);
    wrap.append(input, el('span', 'switch-track'),
      el('span', 'switch-label', S.on ? 'ON' : 'OFF'));
    return wrap;
  }
  function renderStreamerBars() {
    document.body.classList.remove('cards-revealed');
    const badge = document.querySelector('.streamer-badge');
    const toggle = document.querySelector('.streamer-how .streamer-cta');
    if (badge) badge.textContent = streamBadge();
    if (toggle) toggle.textContent = streamLabel();
    for (const id of ['streamerBar', 'streamerGameBar']) {
      const host = $(id); if (!host) continue;
      host.replaceChildren();
      const bar = el('div', 'streamer-bar' + (S.on ? ' on' : ''));
      bar.setAttribute('role', 'region');
      bar.setAttribute('aria-label', pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer'));

      const avatar = el('span', 'streamer-avatar');
      avatar.setAttribute('aria-hidden', 'true');
      avatar.append(el('b', '', 'C4'), el('i', 'streamer-cam'));
      avatar.querySelector('.streamer-cam').innerHTML =
        '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4 7h11a2 2 0 0 1 2 2v1.2l4-2.4v8.4l-4-2.4V15a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2z"/></svg>';

      const mid = el('div', 'streamer-mid');
      const titleRow = el('div', 'streamer-title-row');
      titleRow.append(
        el('strong', 'streamer-title', pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer')),
        el('span', 'streamer-state', S.on
          ? pick('ACTIVE', 'ACTIF', 'ACTIVO')
          : pick('READY WHEN YOU ARE', 'PRÊT QUAND TU L’ES', 'LISTO CUANDO QUIERAS')));
      mid.append(titleRow);
      if (S.on) {
        const ses = sessionStats();
        const paid = api() ? api().wallet.streamer.paid : 0;
        const stats = el('div', 'streamer-stats');
        [[String(ses.rounds), pick('rounds', 'manches', 'rondas')],
         [fmt(ses.wagered), pick('wagered', 'misé', 'apostado')],
         ['+' + fmt(paid), pick('cashback paid', 'cashback versé', 'cashback pagado')]
        ].forEach(([v, l]) => {
          const cell = el('span', 'streamer-stat');
          cell.append(el('b', '', v), el('small', '', l));
          stats.append(cell);
        });
        mid.append(stats,
          el('span', 'streamer-note', [
            S.hideBalance ? pick('Balance hidden', 'Solde masqué', 'Saldo oculto') : pick('Balance visible', 'Solde visible', 'Saldo visible'),
            S.hideCards ? pick('Cards hidden', 'Cartes masquées', 'Cartas ocultas') : pick('Cards visible', 'Cartes visibles', 'Cartas visibles'),
            pick('Notifications muted', 'Notifications coupées', 'Notificaciones silenciadas')
          ].join(' · ')));
      } else {
        mid.append(el('span', 'streamer-note', pick(
          'Private balance · hidden cards · 5% virtual-credit cashback on wagers',
          'Solde privé · cartes cachées · cashback 5 % en crédits virtuels sur les mises',
          'Saldo privado · cartas ocultas · cashback 5 % en créditos virtuales sobre apuestas')));
      }

      const actions = el('div', 'streamer-actions');
      if (S.on && S.hideCards && id === 'streamerGameBar') {
        const reveal = el('button', 'streamer-reveal',
          pick('Hold to reveal cards', 'Maintenir pour révéler les cartes', 'Mantén para revelar cartas'));
        const show = on => document.body.classList.toggle('cards-revealed', on);
        reveal.addEventListener('pointerdown', () => show(true));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => reveal.addEventListener(ev, () => show(false)));
        reveal.addEventListener('keydown', e => {
          if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); show(true); }
        });
        for (const ev of ['keyup','blur','lostpointercapture']) reveal.addEventListener(ev, () => show(false));
        actions.append(reveal);
      }
      const panel = el('button', 'streamer-panel-btn',
        pick('Streamer panel', 'Panneau streamer', 'Panel streamer'));
      panel.onclick = streamerPanel;
      actions.append(streamerSwitch(), panel);

      bar.append(avatar, mid, actions);
      host.append(bar);
    }
  }

  /* ---------- Streamer panel: session, cashback, rules, journal ---------- */
  function sessionStats() {
    if (!api()) return { wagered: 0, returned: 0, net: 0, biggest: 0, rounds: 0, rows: [] };
    const since = S.startedAt || 0;
    const rows = api().wallet.history.filter(h => h.id && h.time >= since);
    return {
      wagered: rows.reduce((t, h) => t + h.cost, 0),
      returned: rows.reduce((t, h) => t + h.paid, 0),
      net: rows.reduce((t, h) => t + h.delta, 0),
      biggest: rows.reduce((t, h) => Math.max(t, h.delta), 0),
      rounds: rows.length, rows
    };
  }
  function streamerPanel() {
    if (!api()) return;
    const a = api(), st = a.wallet.streamer, ses = sessionStats();
    const mins = S.startedAt ? Math.max(0, Math.floor((Date.now() - S.startedAt) / 60000)) : 0;
    const toggle = (label, key) => {
      const b = a.button(label + ' · ' + (S[key] ? 'ON' : 'OFF'), () => { S[key] = !S[key]; saveS(); applyStreamer(); streamerPanel(); });
      b.classList.add('streamer-privacy');
      b.setAttribute('aria-pressed', String(S[key])); return b;
    };
    const clip = a.button(pick('Clip / replay biggest win', 'Clip / rejouer le plus gros gain', 'Clip / repetir la mayor ganancia'), () => replayBiggest(ses));
    const journal = st.journal.length
      ? st.journal.slice(0, 10).map(j => a.para(new Date(j.time).toLocaleString() + ' · ' + (window.Arcade.byId(j.game)?.title || j.game) + ' · ' +
          pick('wagered', 'misé', 'apostado') + ' ' + fmt(j.wagered) + ' → cashback +' + fmt(j.amount)))
      : [a.para(pick('No cashback paid yet. Turn Streamer Mode on and settle a round.',
          'Aucun cashback versé pour le moment. Active le Mode Streamer et termine une manche.',
          'Aún no hay cashback pagado. Activa el Modo Streamer y termina una ronda.'))];
    a.present(pick('Streamer panel', 'Panneau streamer', 'Panel streamer'),
      a.para(pick('No stream is connected. These settings only affect what appears on this screen.',
        'Aucun stream n’est branché. Ces réglages changent uniquement ce qui apparaît sur cet écran.',
        'Ningún stream está conectado. Estos ajustes solo cambian lo que se ve en esta pantalla.')),
      a.sub(pick('Session', 'Session', 'Sesión')),
      a.para((S.on ? pick('Streaming session', 'Session de stream', 'Sesión de stream') + ' · ' + mins + ' min · ' : pick('Streamer Mode is off. ', 'Mode Streamer éteint. ', 'Modo Streamer apagado. ')) +
        ses.rounds + ' ' + pick('rounds', 'manches', 'rondas') + ' · ' + pick('wagered', 'misé', 'apostado') + ' ' + fmt(ses.wagered) +
        ' · ' + pick('returned', 'retourné', 'devuelto') + ' ' + fmt(ses.returned) + ' · net ' + a.signed(ses.net) +
        ' · ' + pick('biggest win', 'plus gros gain', 'mayor ganancia') + ' ' + fmt(ses.biggest)),
      ...ses.rows.slice(0, 6).map(h => a.para('#' + h.id + ' ' + h.label + ' · ' + a.signed(h.delta))),
      clip,
      a.sub(pick('Privacy', 'Confidentialité', 'Privacidad')),
      toggle(pick('Hide balance', 'Masquer le solde', 'Ocultar saldo'), 'hideBalance'),
      toggle(pick('Hide private cards until reveal', 'Cacher les cartes privées avant révélation', 'Ocultar cartas privadas hasta revelar'), 'hideCards'),
      a.para(pick('Notifications are muted while Streamer Mode is on.',
        'Les notifications sont coupées pendant le Mode Streamer.',
        'Las notificaciones se silencian con el Modo Streamer.')),
      a.sub('Cashback · ' + st.rate + '%'),
      a.para(pick('Rate 5% of the amount actually wagered on rounds settled while Streamer Mode is ON. Paid immediately at settlement in virtual credits, cap 500 credits per round, no wagering requirement, no expiry, no cash value, no withdrawal. Total paid on this device: ',
        'Taux 5 % du montant réellement misé sur les manches réglées pendant que le Mode Streamer est ACTIF. Versé immédiatement au règlement en crédits virtuels, plafond 500 crédits par manche, aucune exigence de mise, aucune expiration, aucune valeur monétaire, aucun retrait. Total versé sur cet appareil : ',
        'Tasa 5 % del importe realmente apostado en rondas liquidadas con el Modo Streamer ACTIVO. Pagado de inmediato al liquidar en créditos virtuales, tope 500 créditos por ronda, sin requisito de apuesta, sin caducidad, sin valor monetario, sin retiro. Total pagado en este dispositivo: ') +
        fmt(st.paid) + ' · ' + st.rounds + ' ' + pick('streamed rounds', 'manches streamées', 'rondas en stream')),
      a.sub(pick('Cashback journal', 'Journal des versements', 'Registro de pagos')), ...journal,
      a.sub(pick('Anti-abuse rules', 'Règles anti-abus', 'Reglas antiabuso')),
      a.para(pick('Cashback only on rounds really settled with Streamer Mode on, on this browser. No fake stream, no stat manipulation, no multiple-browser farming: credits have no cash value and cannot be transferred or withdrawn. Abusive patterns can end eligibility in a future account version.',
        'Cashback seulement sur les manches réellement réglées avec le Mode Streamer actif, dans ce navigateur. Aucun faux stream, aucune manipulation de stats, aucun farming multi-navigateurs : les crédits n’ont aucune valeur monétaire et ne peuvent être transférés ni retirés. Les abus peuvent mettre fin à l’éligibilité dans une future version avec compte.',
        'Cashback solo en rondas realmente liquidadas con el Modo Streamer activo, en este navegador. Sin stream falso, sin manipulación de estadísticas, sin farming multi-navegador: los créditos no tienen valor monetario y no se pueden transferir ni retirar. El abuso puede terminar la elegibilidad en una futura versión con cuenta.')),
      a.button(S.on ? pick('Turn Streamer Mode off', 'Éteindre le Mode Streamer', 'Apagar Modo Streamer')
                    : pick('Turn Streamer Mode on', 'Allumer le Mode Streamer', 'Encender Modo Streamer'),
        () => { setStreamer(!S.on); streamerPanel(); }, true));
  }
  function replayBiggest(ses) {
    const best = ses.rows.reduce((b, h) => (!b || h.delta > b.delta) ? h : b, null);
    const details = $('details');
    if (details?.open) details.close();
    const overlay = el('button', 'clip-replay');
    overlay.type = 'button';
    overlay.append(
      el('span', 'clip-kicker', pick('CLIP REPLAY', 'REPLAY DU CLIP', 'REPETICIÓN DEL CLIP')),
      el('strong', '', best ? (best.delta > 0 ? '+' : '') + fmt(best.delta) : '—'),
      el('small', '', best ? best.label + ' · ' + pick('wagered', 'misé', 'apostado') + ' ' + fmt(best.cost) + ' · ' + pick('returned', 'retourné', 'devuelto') + ' ' + fmt(best.paid)
                           : pick('No settled round this session yet.', 'Aucune manche réglée cette session.', 'Ninguna ronda liquidada en esta sesión.')));
    overlay.onclick = () => overlay.remove();
    overlay.onkeydown = e => { if (e.key === 'Escape') overlay.remove(); };
    document.body.append(overlay);
    overlay.focus({preventScroll:true});
    setTimeout(() => overlay.remove(), 4200);
  }

  /* ---------- Lobby sections ---------- */
  function section(id, cls, title, sub) {
    const s = el('section', 'lobby-section ' + cls); s.id = id;
    if (title) s.append(el('h2', '', title));
    if (sub) s.append(el('p', 'section-sub', sub));
    return s;
  }
    /* ---------- Social icons: real inline SVG brand marks, no fake links ---------- */
  const SOCIAL_ICONS = [
    ['instagram', 'Instagram', 'linear-gradient(45deg,#f9ce34,#ee2a7b 55%,#6228d7)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><defs><linearGradient id="c4ig" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#f9ce34"/><stop offset=".55" stop-color="#ee2a7b"/><stop offset="1" stop-color="#6228d7"/></linearGradient></defs><rect x="2.5" y="2.5" width="19" height="19" rx="5.5" fill="url(#c4ig)"/><rect x="6" y="6" width="12" height="12" rx="3.6" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="12" cy="12" r="3" fill="none" stroke="#fff" stroke-width="1.8"/><circle cx="16.6" cy="7.4" r="1.25" fill="#fff"/></svg>'],
    ['facebook', 'Facebook', 'linear-gradient(160deg,#2b8cff,#0f5fd0)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#1877f2"/><path fill="#fff" d="M13.6 21v-6.9h2.3l.35-2.7h-2.65V9.7c0-.78.22-1.31 1.34-1.31h1.43V5.98c-.25-.03-1.1-.11-2.08-.11-2.06 0-3.47 1.26-3.47 3.57v1.96H8.5v2.7h2.32V21z"/></svg>'],
    ['youtube', 'YouTube', 'linear-gradient(160deg,#ff3b30,#c40000)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="1.8" y="5" width="20.4" height="14" rx="4" fill="#ff0000"/><path fill="#fff" d="M10 8.7v6.6c0 .55.6.9 1.08.62l5.6-3.3a.72.72 0 0 0 0-1.24l-5.6-3.3A.72.72 0 0 0 10 8.7z"/></svg>'],
    ['x', 'X', 'linear-gradient(160deg,#2b2b2e,#000)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#000"/><path fill="#fff" d="M17.55 5h2.02l-4.42 5.05L20.35 17h-4.07l-3.19-4.17L9.44 17H7.4l4.73-5.4L7.13 5h4.18l2.88 3.81L17.55 5zm-.71 10.8h1.12L10.66 6.14H9.46l7.38 9.66z"/></svg>'],
    ['twitch', 'Twitch', 'linear-gradient(160deg,#a970ff,#6441a5)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#9146ff"/><path fill="#fff" d="M6.2 5.2 4.6 8.6v8.2h3.9v2.4h2.3l2.3-2.4h3.1l3.2-3.4V5.2H6.2zm11.7 7.3-2 2.1h-3.7l-1.7 1.7v-1.7H6.8V6.9h11.1v5.6zM15.4 9h1.7v3.9h-1.7zM11.6 9h1.7v3.9h-1.7z"/></svg>'],
    ['tiktok', 'TikTok', 'linear-gradient(160deg,#1d1d22,#000)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#010101"/><path fill="#25f4ee" d="M15.9 4.2c.35 1.9 1.55 3.1 3.5 3.35v2.65c-1.3.02-2.5-.4-3.5-1.15v5.9c0 3.1-2.15 5.15-5 5.15A4.95 4.95 0 1 1 11.15 9.4c.27 0 .54.02.8.06v2.8a2.2 2.2 0 1 0 1.5 2.1V4.2h2.45z" transform="translate(-.55 .35)"/><path fill="#fe2c55" d="M15.9 4.2c.35 1.9 1.55 3.1 3.5 3.35v2.65c-1.3.02-2.5-.4-3.5-1.15v5.9c0 3.1-2.15 5.15-5 5.15A4.95 4.95 0 1 1 11.15 9.4c.27 0 .54.02.8.06v2.8a2.2 2.2 0 1 0 1.5 2.1V4.2h2.45z" transform="translate(.55 -.35)"/><path fill="#fff" d="M15.9 4.2c.35 1.9 1.55 3.1 3.5 3.35v2.65c-1.3.02-2.5-.4-3.5-1.15v5.9c0 3.1-2.15 5.15-5 5.15A4.95 4.95 0 1 1 11.15 9.4c.27 0 .54.02.8.06v2.8a2.2 2.2 0 1 0 1.5 2.1V4.2h2.45z"/></svg>'],
    ['discord', 'Discord', 'linear-gradient(160deg,#7289ff,#4752c4)',
      '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5" fill="#5865f2"/><path fill="#fff" d="M17.9 6.1A13.6 13.6 0 0 0 14.6 5l-.16.32c1.05.25 2.07.62 3.03 1.1a11.9 11.9 0 0 0-10.94 0c.96-.48 1.98-.85 3.03-1.1L9.4 5a13.6 13.6 0 0 0-3.3 1.1C4.05 9.2 3.55 12.25 3.8 15.28a13.7 13.7 0 0 0 4.14 2.08c.34-.46.64-.95.9-1.46-.49-.18-.96-.4-1.41-.66l.34-.28c2.7 1.23 5.76 1.23 8.46 0l.34.28c-.45.26-.92.48-1.41.66.26.51.56 1 .9 1.46a13.7 13.7 0 0 0 4.14-2.08c.3-3.5-.5-6.54-2.3-9.18zM8.7 13.9c-.66 0-1.2-.6-1.2-1.34S8.03 11.2 8.7 11.2s1.21.61 1.2 1.36c0 .74-.53 1.34-1.2 1.34zm6.6 0c-.66 0-1.2-.6-1.2-1.34s.53-1.36 1.2-1.36 1.21.61 1.2 1.36c0 .74-.53 1.34-1.2 1.34z"/></svg>']
  ];
  function socialButton([key, name, brand, svg]) {
    const b = el('button', 'social-circle social-' + key);
    b.type = 'button';
    b.style.setProperty('--brand', brand);
    const label = name + ' · ' + pick(
      'C4SINO community — no linked account yet, opens the Streamer panel',
      'Communauté C4SINO — aucun compte lié pour le moment, ouvre le panneau Streamer',
      'Comunidad C4SINO — aún sin cuenta vinculada, abre el panel Streamer');
    b.title = label;
    b.setAttribute('aria-label', label);
    const mark = el('span', 'social-mark');
    mark.innerHTML = svg; /* static brand marks defined above, no user input */
    b.append(mark, el('span', 'social-name', name));
    b.onclick = streamerPanel;
    return b;
  }


  /* Content/video boxes: streamer posts stick to the site (Matt 2026-12-22 23:00).
     Honest slots: real local clip replay + clearly-labelled empty boxes ready
     for streamer posts. No fake streamer, viewers or wins. */
  function contentBoxes() {
    const box = el('article', 'streamer-card content-boxes');
    const head = el('div', 'content-boxes-head');
    head.append(el('h3', '', pick('Streamer wall', 'Mur des streamers', 'Muro de streamers')),
      el('p', '', pick('See your best round or watch a recorded game of WAR.',
        'Revois le résultat de ta meilleure manche ou regarde une partie de WAR.',
        'Revisa el resultado de tu mejor ronda o mira una partida de WAR.')));
    box.append(head);
    const grid = el('div', 'content-grid');
    const ses = sessionStats();
    const mine = el('button', 'content-box content-mine'); mine.type = 'button';
    mine.append(el('span', 'content-thumb content-thumb-war'),
      el('span', 'content-play', '▶'),
      el('strong', '', pick('Best round', 'Ta meilleure manche', 'Tu mejor ronda')),
      el('small', '', ses.rounds
        ? pick('View result', 'Voir le résultat', 'Ver resultado')
        : pick('Play a round to see the result', 'Joue une manche pour voir ton résultat', 'Juega una ronda para ver el resultado')));
    mine.onclick = () => replayBiggest(sessionStats());
    grid.append(mine);
    [['WAR', 'art/war.webp'], ['Fortune Sakura', 'art/sakura.webp'],
     ['Golden Stream', 'art/collection3.webp'], ['VIP Blackjack', 'art/collection4.webp']
    ].forEach(([name, img]) => {
      const b = el('button', 'content-box content-slot'); b.type = 'button';
      const im = el('img', 'content-thumb'); im.src = img; im.alt = ''; im.loading = 'lazy';
      b.append(im, el('span', 'content-play', '▶'),
        el('strong', '', name),
        el('small', '', name === 'WAR'
          ? pick('Watch gameplay', 'Voir la partie', 'Ver la partida')
          : pick('Streamer panel', 'Panneau streamer', 'Panel streamer')));
      b.onclick = name === 'WAR' ? () => {
        const phone = document.querySelector('#appSection .cine-phone');
        if (phone?.querySelector('video')?.getAttribute('src') === 'war-video/war.mp4') {
          document.querySelector('#appSection .war-film-switch')?.click();
          return;
        }
        phone?.scrollIntoView({block:'center', behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'});
        phone?.querySelector('button')?.focus({preventScroll:true});
      } : streamerPanel;
      grid.append(b);
    });
    const add = el('button', 'content-box content-add'); add.type = 'button';
    add.append(el('span', 'content-plus', '+'),
      el('strong', '', pick('My settings', 'Mes réglages', 'Mis ajustes')),
      el('small', '', pick('Privacy and cashback', 'Confidentialité et cashback', 'Privacidad y cashback')));
    add.onclick = streamerPanel;
    grid.append(add);
    box.append(grid);
    return box;
  }

  function community() {
    const s = section('communitySection', 'community');
    /* Decorative casino light field (CSS only, aria-hidden) */
    const glow = el('div', 'community-glow');
    glow.setAttribute('aria-hidden', 'true');
    glow.append(el('i', 'orb orb-pink'), el('i', 'orb orb-gold'), el('i', 'orb orb-violet'),
      el('i', 'beam beam-a'), el('i', 'beam beam-b'), el('i', 'floor-grid'));
    s.append(glow);

    const head = el('div', 'community-head');
    head.append(
      el('span', 'community-kicker',
        pick('COMMUNITY · STREAMERS · C4SINO', 'COMMUNAUTÉ · STREAMERS · C4SINO', 'COMUNIDAD · STREAMERS · C4SINO')),
      el('h2', '', pick('The floor is yours. Stream it.',
        'Le plancher est à toi. Stream-le.', 'La sala es tuya. Transmítelo.')),
      el('p', 'section-sub', pick(
        'Stream your session on Twitch, YouTube, Kick or Facebook with Streamer Mode: private balance, hidden cards, muted notifications and 5% virtual-credit cashback on everything you wager.',
        'Stream ta session sur Twitch, YouTube, Kick ou Facebook avec le Mode Streamer : solde privé, cartes cachées, notifications coupées et cashback 5 % en crédits virtuels sur toutes tes mises.',
        'Transmite tu sesión en Twitch, YouTube, Kick o Facebook con el Modo Streamer: saldo privado, cartas ocultas, notificaciones silenciadas y cashback 5 % en créditos virtuales sobre todo lo que apuestas.')));
    const socials = el('div', 'social-row');
    SOCIAL_ICONS.forEach(icon => socials.append(socialButton(icon)));
    head.append(socials,
      el('p', 'social-note', pick(
        'These shortcuts open your Streamer panel. They do not start a broadcast.',
        'Ces raccourcis ouvrent ton panneau streamer. Ils ne lancent aucune diffusion.',
        'Estos accesos abren tu panel de streamer. No inician una transmisión.')));
    s.append(head);

    const cards = el('div', 'streamer-cards');
    cards.id = 'streamersSection';

    /* Streamer dashboard v6 (Matt 2026-12-23): left to right, convince
       streamers/influencers to subscribe and stay. Honest local signup +
       creator board, short-video wall, no fake viewers/gains/LIVE. */
    /* Streamer v7 compact (Matt 2026-12-23 00:27): phone + cards small->big,
       placeholder YouTube/TikTok links clearly temporary, simple subscribe. */
    const dash = el('div', 'streamer-v7');
    const left = el('div', 'v7-left');
    left.append(el('h3', '', pick('JOIN THE C4SINO CREATOR & AFFILIATE PROGRAM','REJOINS LE PROGRAMME CRÉATEURS & AFFILIÉS C4SINO','ÚNETE AL PROGRAMA DE CREADORES Y AFILIADOS C4SINO')),
      el('p', '', pick('Content creators, influencers, or affiliates with their own link to bring players: this program is for you.',
        'Créateurs de contenu, influenceurs, ou affiliés avec leur propre lien pour amener des joueurs : ce programme est pour toi.',
        'Creadores de contenido, influencers o afiliados con su propio enlace para traer jugadores: este programa es para ti.')));
    const form = el('form', 'v7-form');
    const profile = el('select','v8-profile');
    [['creator',pick('Content creator','Créateur de contenu','Creador de contenido')],
     ['influencer',pick('Influencer','Influenceur','Influencer')],
     ['affiliate',pick('Affiliate — my own link','Affilié — mon propre lien','Afiliado — mi propio enlace')]]
     .forEach(([v,t])=>{const o=el('option','',t);o.value=v;profile.append(o);});
    profile.setAttribute('aria-label',pick('Your profile','Ton profil','Tu perfil'));
    const handle = el('input'); handle.required = true; handle.maxLength = 60;
    handle.placeholder = pick('Your @handle (YouTube / TikTok)','Ton @pseudo (YouTube / TikTok)','Tu @usuario (YouTube / TikTok)');
    handle.setAttribute('aria-label', handle.placeholder);
    const subBtn = el('button', 'action primary', pick('Subscribe','Je m’inscris','Suscribirme')); subBtn.type = 'submit';
    const subMsg = el('p', 'v7-msg'); subMsg.setAttribute('role','status');
    const saved = () => { try { return JSON.parse(localStorage.getItem('c4free.streamerSignup') || 'null'); } catch { return null; } };
    const showSaved = () => { const v = saved(); if (v) subMsg.textContent = pick('Subscribed: ','Inscrit : ','Suscrito: ') + (v.handle || v.name || ''); };
    form.append(profile, handle, subBtn); form.onsubmit = e => { e.preventDefault();
      const code=handle.value.trim().replace(/^@/,'').toLowerCase().replace(/[^a-z0-9_-]+/g,'-');
      localStorage.setItem('c4free.streamerSignup', JSON.stringify({handle:handle.value.trim(), profile:profile.value, code, at:Date.now()})); showSaved();
      subMsg.textContent += ' · ' + pick('Your tracking link: ','Ton lien de tracking : ','Tu enlace de seguimiento: ') + 'c4sino.ca/arcade/?ref=' + code; };
    showSaved();
    const toggle = el('button', 'action streamer-cta', streamLabel());
    toggle.onclick = () => setStreamer(!S.on);
    left.append(form, subMsg, toggle,
      el('p','v7-fine', pick('Free · virtual credits only · saved on this device for now.',
        'Gratuit · crédits virtuels seulement · sauvegardé sur cet appareil pour le moment.',
        'Gratis · solo créditos virtuales · guardado en este dispositivo por ahora.')));
    /* v9 creator phones (Matt 2026-12-23 01:21): HD AI creators in C4SINO
       shirts, one per platform, live look with floating hearts/likes.
       Example content, clearly labelled; real channels replace placeholders. */
    const phone = el('div', 'v7-phone v9-phone'); phone.setAttribute('aria-label', pick('Creator clips','Clips de créateurs','Clips de creadores'));
    const screen = el('div', 'v7-screen v9-screen');
    const clips = [
      ['TikTok','art/creator-tiktok.webp','https://www.tiktok.com/','@c4sino.creator',
       'POV: you found 65 free casino games 🎰','POV : tu trouves 65 jeux de casino gratuits 🎰','POV: encuentras 65 juegos de casino gratis 🎰'],
      ['Instagram','art/creator-facebook.webp','https://www.instagram.com/','@c4sino.creator',
       'Live from the jackpot marquee ✨','En direct devant le jackpot ✨','En vivo frente al jackpot ✨'],
      ['Facebook','art/creator-youtube.webp','https://www.facebook.com/','@c4sino.creator',
       'WAR night with the community 🔴','Soirée WAR avec la communauté 🔴','Noche WAR con la comunidad 🔴'],
      ['X','art/creator-x.webp','https://x.com/','@c4sino',
       'Your link. Your players. Your dashboard.','Ton lien. Tes joueurs. Ton tableau.','Tu enlace. Tus jugadores. Tu panel.'],
      ['YouTube','art/creator-youtube.webp','https://www.youtube.com/','@c4sino.creator',
       'Streamer Mode ON — balance private 🎥','Mode Streamer ACTIF — solde privé 🎥','Modo Streamer ACTIVO — saldo privado 🎥']];
    let ci = 0;
    const cimg = el('img','v7-clip-img v9-clip-img'); cimg.alt='';
    const cname = el('strong','v7-clip-name v9-caption'); const cplat = el('span','v7-clip-plat v9-handle');
    const badge = el('span','v9-platform');
    const hearts = el('span','v9-hearts'); hearts.setAttribute('aria-hidden','true');
    for (let i=0;i<9;i++){ const h=el('i','', i%3?'♥':'👍'); h.style.setProperty('--i',i); hearts.append(h); }
    const actions = el('span','v9-actions'); actions.setAttribute('aria-hidden','true');
    actions.append(el('i','','♥'),el('i','','💬'),el('i','','↗'));
    const showClip = () => { const c = clips[ci % clips.length];
      badge.textContent = c[0]; cimg.className='v7-clip-img v9-clip-img img-'+c[1].split('/')[1].replace('.webp','');
      cname.textContent = pick(c[4],c[5],c[6]);
      cplat.textContent = c[3] + ' · ' + pick('example','exemple','ejemplo'); };
    showClip();
    const playBtn = el('button','v7-play','▶'); playBtn.type='button';
    playBtn.setAttribute('aria-label', pick('Next clip','Clip suivant','Clip siguiente'));
    playBtn.onclick = () => { ci++; showClip(); };
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      setInterval(() => { if (!document.hidden && phone.isConnected) { ci++; showClip(); } }, 4000);
    screen.append(cimg, el('span','v7-live v9-live', '● LIVE · ' + pick('EXAMPLE','EXEMPLE','EJEMPLO')), badge, hearts, actions, cname, cplat, playBtn);
    phone.append(screen);
    /* Platform cards small -> big, placeholder links */
    const rail = el('div', 'v7-rail v9-rail');
    clips.slice(0,4).forEach((c, i) => {
      const a = el('a', 'v7-card v9-card v7-card-' + (i+1));
      a.href = c[2]; a.target = '_blank'; a.rel = 'noopener noreferrer';
      const im = el('img'); if(c[1].includes('creator-')) im.className='img-'+c[1].split('/')[1].replace('.webp',''); else im.src=c[1]; im.alt=''; im.loading='lazy';
      const mini = el('span','v9-mini-hearts'); mini.setAttribute('aria-hidden','true'); mini.textContent='♥ ♥ ♥';
      a.append(im, el('span','v9-card-plat',c[0]), el('span','v7-card-play','▶'), mini,
        el('strong','',pick(c[4],c[5],c[6])),
        el('small','', c[0] + ' · ' + pick('placeholder — real channel coming','temporaire — vrai channel à venir','temporal — canal real pronto')));
      rail.append(a);
    });
    dash.append(left, phone, rail);
    /* v8 Bet99-style informational (Matt 2026-12-23 01:03): WHY JOIN,
       HOW IT WORKS, 3 profiles. Honest: virtual credits, no fake gains. */
    const info = el('div','v8-info');
    const why = el('div','v8-why');
    why.append(el('h3','',pick('WHY JOIN THE C4SINO PROGRAM?','POURQUOI REJOINDRE LE PROGRAMME C4SINO ?','¿POR QUÉ UNIRTE AL PROGRAMA C4SINO?')));
    const whyList = el('ul','v8-checks');
    [[ '65 free games to create content with, guest mode, no download','65 jeux gratuits pour créer ton contenu, mode invité, aucun téléchargement','65 juegos gratis para crear contenido, modo invitado, sin descarga'],
     ['Your own unique tracking link and code','Ton lien et code de tracking uniques','Tu enlace y código de seguimiento únicos'],
     ['Streamer Mode: private balance, hidden cards, muted notifications','Mode Streamer : solde privé, cartes cachées, notifications coupées','Modo Streamer: saldo privado, cartas ocultas, notificaciones silenciadas'],
     ['5% cashback in virtual credits on your wagers while streaming','Cashback 5 % en crédits virtuels sur tes mises en stream','Cashback 5 % en créditos virtuales sobre tus apuestas en directo'],
     ['Verified missions and bonus wheel, FR / EN / ES','Missions vérifiées et roue bonus, FR / EN / ES','Misiones verificadas y rueda bonus, FR / EN / ES'],
     ['Free to join — virtual credits only, no real-money promises','Gratuit — crédits virtuels seulement, aucune promesse d’argent réel','Gratis — solo créditos virtuales, sin promesas de dinero real']]
     .forEach(t=>whyList.append(el('li','',pick(t[0],t[1],t[2]))));
    why.append(whyList);
    const how = el('div','v8-how');
    how.append(el('h3','',pick('HOW IT WORKS','COMMENT ÇA MARCHE','CÓMO FUNCIONA')));
    const steps = el('ol','v8-steps');
    [['1 · JOIN FOR FREE','1 · INSCRIS-TOI GRATUITEMENT','1 · ÚNETE GRATIS','Pick your profile above and subscribe with your @handle.','Choisis ton profil ci-dessus et inscris-toi avec ton @pseudo.','Elige tu perfil arriba y suscríbete con tu @usuario.'],
     ['2 · SPREAD THE WORD','2 · PARTAGE TON LIEN','2 · COMPARTE TU ENLACE','Post your clips and share your unique tracking link everywhere.','Publie tes clips et partage ton lien de tracking unique partout.','Publica tus clips y comparte tu enlace único en todas partes.'],
     ['3 · BRING PLAYERS','3 · AMÈNE DES JOUEURS','3 · TRAE JUGADORES','Players arriving through your link are tracked to you. Terms for rewards are confirmed with our team before any payout.','Les joueurs arrivés par ton lien te sont attribués. Les conditions de récompense sont confirmées avec notre équipe avant tout versement.','Los jugadores que lleguen por tu enlace se te atribuyen. Las condiciones de recompensa se confirman con nuestro equipo antes de cualquier pago.']]
     .forEach(t=>{const li=el('li');li.append(el('strong','',pick(t[0],t[1],t[2])),el('p','',pick(t[3],t[4],t[5])));steps.append(li);});
    how.append(steps);
    const profiles = el('div','v8-profiles');
    [['art/creator-tiktok.webp','🎬','Content creator','Créateur de contenu','Creador de contenido','You film short videos (TikTok, YouTube, Instagram, Facebook) playing our games. We feature your clips here.','Tu filmes des vidéos courtes (TikTok, YouTube, Instagram, Facebook) sur nos jeux. On met tes clips en vedette ici.','Grabas videos cortos (TikTok, YouTube, Instagram, Facebook) jugando. Destacamos tus clips aquí.'],
     ['art/creator-facebook.webp','⭐','Influencer','Influenceur','Influencer','You stream live and bring your community. Streamer Mode protects your balance and cards on screen.','Tu stream en direct et tu amènes ta communauté. Le Mode Streamer protège ton solde et tes cartes à l’écran.','Transmitas en vivo y traes a tu comunidad. El Modo Streamer protege tu saldo y tus cartas.'],
     ['art/creator-x.webp','🔗','Affiliate','Affilié','Afiliado','No camera needed: share your own tracking link and bring players to C4SINO.','Pas de caméra requise : partage ton propre lien de tracking et amène des joueurs sur C4SINO.','Sin cámara: comparte tu enlace de seguimiento y trae jugadores a C4SINO.']]
     .forEach(t=>{const c=el('article','v8-profile-card v9-profile-card');const im=el('img','v9-profile-img img-'+t[0].split('/')[1].replace('.webp',''));im.alt='';im.loading='lazy';const body=el('div','v9-profile-body');body.append(el('span','v8-profile-icon',t[1]),el('h4','',pick(t[2],t[3],t[4])),el('p','',pick(t[5],t[6],t[7])));c.append(im,body);profiles.append(c);});
    info.append(why, how, profiles,
      el('p','v8-fine',pick('18+ Québec · Free play · Virtual credits only · Placeholder creator links are temporary until real channels are added.',
        '18+ Québec · Jeu gratuit · Crédits virtuels seulement · Les liens créateurs temporaires seront remplacés par les vrais channels.',
        '18+ Quebec · Juego gratis · Solo créditos virtuales · Los enlaces temporales se reemplazarán por canales reales.')));
    cards.append(dash, info);
    s.append(cards);

    /* Honest ticker: real features only, no winners/viewers invented */
    const ticker = el('div', 'community-ticker');
    ticker.setAttribute('aria-hidden', 'true');
    const items = [pick('65 FREE GAMES', '65 JEUX GRATUITS', '65 JUEGOS GRATIS'),
      pick('5% STREAMER CASHBACK', 'CASHBACK STREAMER 5 %', 'CASHBACK STREAMER 5 %'),
      pick('GUEST MODE · NO DOWNLOAD', 'MODE INVITÉ · AUCUN TÉLÉCHARGEMENT', 'MODO INVITADO · SIN DESCARGA'),
      pick('GRAND · MAJOR · MINOR · MINI', 'GRAND · MAJOR · MINOR · MINI', 'GRAND · MAJOR · MINOR · MINI'),
      pick('VIRTUAL CREDITS ONLY · 18+ QUÉBEC', 'CRÉDITS VIRTUELS SEULEMENT · 18+ QUÉBEC', 'SOLO CRÉDITOS VIRTUALES · 18+ QUEBEC')];
    const track = el('div', 'ticker-track');
    for (let r = 0; r < 2; r++) items.forEach(t => track.append(el('span', '', '✦ ' + t)));
    ticker.append(track);
    s.append(ticker);
    return s;
  }
  /* A single native video is shared with the homepage. Keep controls and
     captions outside the phone screen so all five reels stay visible. */
  let releasePreview;
  function appSection() {
    if (releasePreview) releasePreview();
    const s = section('appSection', 'app-showcase cine',
      pick('C4SINO on every screen', 'C4SINO sur tous les écrans', 'C4SINO en todas las pantallas'),
      pick('Watch a round of WAR on mobile. Play as a guest with free credits.',
        'Regarde une partie de WAR sur mobile. Joue en invité avec des crédits gratuits.',
        'Mira una partida de WAR en el móvil. Juega como invitado con créditos gratis.'));
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const stage = el('div', 'cine-stage');
    /* Fond : faisceaux, halos, étincelles, ampoules de marquee (décoratif). */
    const bg = el('div', 'cine-bg'); bg.setAttribute('aria-hidden', 'true');
    bg.append(el('i', 'cine-beam cine-beam-a'), el('i', 'cine-beam cine-beam-b'),
      el('i', 'cine-floor'));
    for (let i = 0; i < 16; i++) {
      const sp = el('i', 'cine-spark');
      sp.style.setProperty('--x', (4 + (i * 61) % 92) + '%');
      sp.style.setProperty('--y', (6 + (i * 37) % 78) + '%');
      sp.style.setProperty('--d', ((i % 8) * 0.7) + 's');
      bg.append(sp);
    }
    const bulbs = el('div', 'cine-bulbs');
    for (let i = 0; i < 22; i++) bulbs.append(el('i'));
    bg.append(bulbs);
    stage.append(bg);

    /* Ordinateur + tablette en arrière-plan : art existant + reflet qui balaie. */
    const backDevice = (cls, img) => {
      const wrap = el('div', 'cine-back ' + cls); wrap.setAttribute('aria-hidden', 'true');
      const frame = el('div', 'cine-back-frame');
      const im = el('img'); im.src = img; im.alt = ''; im.loading = 'lazy'; im.decoding = 'async';
      frame.append(im, el('i', 'cine-sheen'), el('i', 'cine-back-glow'));
      wrap.append(frame);
      return wrap;
    };
    stage.append(
      backDevice('cine-desktop', 'art/collection1.webp'),
      backDevice('cine-tablet', 'art/collection2.webp'));

    const chips = el('div', 'cine-chips'); chips.setAttribute('aria-hidden', 'true');
    [['cine-chip-a', '★'], ['cine-chip-b', '♠'], ['cine-chip-c', '♥']].forEach(([cls, t]) =>
      chips.append(el('i', 'cine-chip ' + cls, t)));
    stage.append(chips);

    const phoneWrap = el('div', 'cine-phone-wrap');
    const phone = el('div', 'cine-phone');
    const screen = el('div', 'wardemo-screen v4-real-war');
    const video = el('video', 'v4-war-video');
    video.defaultMuted = video.muted = video.loop = video.playsInline = true;
    video.preload = 'auto'; video.autoplay = true;
    // Both films are served as native MP4s. The trailer is the lossless
    // concatenation + base64 decode of Taktak’s original 28 source parts.
    // Only request it on an explicit click, never 28 fetches at lobby startup.
    const alternate = el('button', 'glass war-film-switch');
    alternate.type = 'button';
    let trailer = false;
    function selectFilm(showTrailer) {
      trailer = showTrailer;
      video.poster = trailer ? 'art/war.webp' : '../assets/video/slot-phone.jpg';
      video.src = trailer ? 'war-video/war.mp4' : '../assets/video/slot-phone.mp4';
      video.setAttribute('aria-label', trailer
        ? pick('WAR trailer', 'Bande-annonce de WAR', 'Tráiler de WAR')
        : pick('WAR gameplay', 'Partie de WAR', 'Partida de WAR'));
      alternate.textContent = trailer
        ? pick('▶ Watch gameplay', '▶ Voir la partie', '▶ Ver la partida')
        : pick('▶ WAR trailer', '▶ Bande-annonce WAR', '▶ Tráiler de WAR');
    }
    selectFilm(false);
    screen.append(video);
    const control = el('button','wardemo-spin');
    control.type = 'button';
    let inView = false, paused = reduced.matches;
    const label = () => {
      control.textContent = video.paused
        ? pick('▶ Play WAR video', '▶ Lire la vidéo WAR', '▶ Ver el video de WAR')
        : pick('Ⅱ Pause', 'Ⅱ Pause', 'Ⅱ Pausar');
    };
    const sync = () => {
      if (!inView || document.hidden || paused || !s.isConnected) video.pause();
      else video.play().catch(label);
    };
    alternate.onclick = () => {
      selectFilm(!trailer);
      paused = false;
      inView = true;
      sync();
      phone.scrollIntoView({block:'center', behavior:reduced.matches ? 'instant' : 'smooth'});
      control.focus({preventScroll:true});
    };
    video.onplay = video.onpause = label;
    control.onclick = () => {
      if (video.error) { video.load(); paused = false; }
      else paused = !video.paused;
      inView = true;
      sync();
    };
    video.onerror = () => {
      control.textContent = pick('Retry video', 'Relancer la vidéo', 'Reintentar video');
    };
    label();
    const observeMotion = () => { paused = reduced.matches; sync(); };
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio >= .02;
      sync();
    }, {threshold: .02});
    observer.observe(screen);
    document.addEventListener('visibilitychange', sync);
    reduced.addEventListener('change', observeMotion);
    releasePreview = () => {
      observer.disconnect();
      document.removeEventListener('visibilitychange', sync);
      reduced.removeEventListener('change', observeMotion);
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
    phone.append(screen, control, el('i', 'cine-phone-edge'));
    phoneWrap.append(phone);
    stage.append(phoneWrap);
    const play = el('button', 'action primary big-play', pick('Play WAR as a guest', 'Jouer à WAR en invité', 'Jugar a WAR como invitado'));
    play.onclick = () => { location.hash = 'war-battle-slot'; };
    const actions = el('div', 'war-film-actions');
    actions.append(alternate, play);
    s.append(stage, actions, el('p', 'section-note', pick(
      'Recorded gameplay. The credits in the video belong to that game session.',
      'Partie enregistrée. Les crédits à l’écran sont ceux de la partie filmée.',
      'Partida grabada. Los créditos del video pertenecen a esa sesión.')));

    /* Parallaxe souris douce (pointeur fin, transform seulement). */
    if (window.matchMedia('(pointer: fine)').matches) {
      let raf = 0;
      stage.addEventListener('pointermove', e => {
        if (raf) return;
        raf = requestAnimationFrame(() => {
          raf = 0;
          const r = stage.getBoundingClientRect();
          const x = (e.clientX - r.left) / r.width - 0.5;
          const y = (e.clientY - r.top) / r.height - 0.5;
          stage.style.setProperty('--px', x.toFixed(3));
          stage.style.setProperty('--py', y.toFixed(3));
        });
      });
      stage.addEventListener('pointerleave', () => {
        stage.style.setProperty('--px', '0');
        stage.style.setProperty('--py', '0');
      });
    }
    return s;
  }
  const FAQ = [
    [() => pick('What makes C4SINO different?', 'Qu’est-ce qui rend C4SINO différent?', '¿Qué hace diferente a C4SINO?'),
     () => pick('65 original free-play games in guest mode, a permanent GRAND/MAJOR/MINOR/MINI local progressive bar, a bonus wheel, and a Streamer Mode with privacy tools and real virtual-credit cashback. No account needed in this preview.',
       '65 jeux originaux gratuits en mode invité, une barre progressive locale permanente GRAND/MAJOR/MINOR/MINI, une roue bonus et un Mode Streamer avec outils de confidentialité et cashback réel en crédits virtuels. Aucun compte requis dans cette preview.',
       '65 juegos originales gratis en modo invitado, barra progresiva local permanente GRAND/MAJOR/MINOR/MINI, rueda bonus y Modo Streamer con privacidad y cashback real en créditos virtuales. Sin cuenta en esta vista previa.')],
    [() => pick('Which games are available?', 'Quels jeux sont disponibles?', '¿Qué juegos hay?'),
     () => pick('37 slots, 5 blackjack, 5 roulette, 5 crash, 5 tables, 5 Insta Play and 3 lottery games — 65 in total. WAR and Golden Stream are the original external games, kept as-is.',
       '37 machines à sous, 5 blackjack, 5 roulette, 5 crash, 5 tables, 5 Insta Play et 3 loteries — 65 au total. WAR et Golden Stream sont les jeux externes originaux, gardés tels quels.',
       '37 tragamonedas, 5 blackjack, 5 ruleta, 5 crash, 5 mesas, 5 Insta Play y 3 loterías: 65 en total. WAR y Golden Stream son los juegos externos originales, conservados tal cual.')],
    [() => pick('Is there a bonus?', 'Y a-t-il un bonus?', '¿Hay bono?'),
     () => pick('No active deposit bonus: wagering none, expiry none, cap none. Free refills of 1,000 credits are unlimited. The club wheel, missions and local progressive pots pay virtual credits only.',
       'Aucun bonus de dépôt actif : exigence de mise aucune, expiration aucune, plafond aucun. Les recharges de 1 000 crédits sont gratuites et illimitées. La roue du club, les missions et les pots progressifs locaux paient en crédits virtuels seulement.',
       'Sin bono de depósito activo: requisito ninguno, caducidad ninguna, tope ninguno. Recargas de 1.000 créditos gratis e ilimitadas. La rueda del club, misiones y botes locales pagan solo créditos virtuales.')],
    [() => pick('How does Streamer Mode work?', 'Comment marche le Mode Streamer?', '¿Cómo funciona el Modo Streamer?'),
     () => pick('Turn it on in the lobby or in any game. Balance can be hidden, notifications are muted, private cards stay hidden until you hold reveal, and cashback pays 5% of wagered amounts (cap 500 credits/round) immediately in virtual credits. Open to every guest in this preview.',
       'Allume-le dans le lobby ou dans n’importe quel jeu. Le solde peut être masqué, les notifications sont coupées, les cartes privées restent cachées jusqu’à la révélation maintenue, et le cashback paie 5 % des mises (plafond 500 crédits/manche) immédiatement en crédits virtuels. Ouvert à tous les invités dans cette preview.',
       'Enciéndelo en el lobby o en cualquier juego. El saldo puede ocultarse, las notificaciones se silencian, las cartas privadas quedan ocultas hasta revelar, y el cashback paga 5 % de lo apostado (tope 500 créditos/ronda) de inmediato en créditos virtuales. Abierto a todos los invitados.')],
    [() => pick('Are credits real money?', 'Les crédits sont-ils de l’argent réel?', '¿Los créditos son dinero real?'),
     () => pick('No. Virtual credits only: they cannot be bought, sold, transferred or withdrawn, and never become money or prizes. 18+ Québec.',
       'Non. Crédits virtuels seulement : ils ne peuvent être achetés, vendus, transférés ni retirés, et ne deviennent jamais de l’argent ni des prix. 18 ans et plus au Québec.',
       'No. Solo créditos virtuales: no se pueden comprar, vender, transferir ni retirar, y nunca se convierten en dinero ni premios. 18 años o más en Quebec.')],
    [() => pick('Where are the rules and payouts?', 'Où sont les règles et les paiements?', '¿Dónde están las reglas y pagos?'),
     () => pick('Open any game and tap Rules: full rules, paytable, RTP of the selected mode and max win are shown before you stake.',
       'Ouvre n’importe quel jeu et touche Règles : règles complètes, paytable, RTP du mode choisi et gain max sont affichés avant la mise.',
       'Abre cualquier juego y toca Reglas: reglas completas, tabla de pagos, RTP del modo elegido y premio máximo antes de apostar.')]
  ];
  function faq() {
    const s = section('faqSection', 'faq', pick('Frequently Asked Questions (FAQs)','Questions fréquentes (FAQ)','Preguntas frecuentes (FAQ)'));
    for (const [q, a] of FAQ) {
      const d = el('details', 'faq-item');
      d.append(el('summary', '', q()), el('p', '', a()));
      s.append(d);
    }
    return s;
  }
  function service() {
    const s = section('serviceSection', 'service',
      pick('Customer service', 'Service client', 'Servicio al cliente'),
      pick('Help inside the game, right now: rules per game, safe-play tools and Ask C4. We do not claim 24/7 support without a real staffed channel behind it.',
        'Aide dans le jeu, dès maintenant : règles par jeu, outils de jeu responsable et Ask C4. On ne promet pas un soutien 24/7 sans vrai canal doté en personnel derrière.',
        'Ayuda dentro del juego, ahora: reglas por juego, herramientas de juego responsable y Ask C4. No prometemos soporte 24/7 sin un canal real atendido detrás.'));
    const row = el('div', 'service-row');
    const mk = (label, fn) => { const b = el('button', 'action', label); b.onclick = fn; return b; };
    row.append(
      mk('Ask C4', askC4),
      mk(pick('Safe play', 'Jeu responsable', 'Juego responsable'), () => api()?.protection()),
      mk(pick('Round history', 'Historique des manches', 'Historial de rondas'), () => api()?.log()),
      mk('FAQ', () => $('faqSection')?.scrollIntoView({ behavior: 'smooth' })));
    s.append(row, el('p', 'section-note',
      pick('Responsible play help (Québec): Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
        'Aide jeu responsable (Québec) : Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
        'Ayuda juego responsable (Quebec): Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com')));
    return s;
  }

  /* ---------- v3 WOW: loop carousel petit-grand-petit + containers streamers GG ---------- */
  let carouselTimer;
  function loopCarousel(){
    const s=section('loopSection','loop-showcase',pick('Featured games','Jeux en vedette','Juegos destacados'),'');
    const ids=['war-battle-slot','fortune-sakura','golden-pharaoh','dragon-fire','vip-blackjack','live-roulette','golden-stream-crash','aurora-6-49'];
    const games=ids.map(id=>window.Arcade?.byId(id)).filter(Boolean);
    const stage=el('div','loop-stage'); let cur=0;
    const cards=games.map((g,i)=>{
      const a=el('a','loop-card'); a.href='#'+g.id; a.setAttribute('aria-label',g.title);
      const art=el('span','loop-art'); window.Arcade.art(art,g);
      const shine=el('span','loop-shine');
      const cap=el('span','loop-cap'); cap.append(el('strong','',g.title),el('small','',pick('Play free','Jouer gratuit','Jugar gratis')));
      const win=el('span','loop-win','+'+(1200+i*750).toLocaleString());
      a.append(art,shine,win,cap); stage.append(a); return a;
    });
    const dots=el('div','loop-dots');
    games.forEach((g,i)=>{const b=el('button','loop-dot');b.setAttribute('aria-label',g.title);b.onclick=()=>{cur=i;paint();restart();};dots.append(b);});
    function paint(){cards.forEach((c,i)=>{const o=(i-cur+games.length)%games.length;
      c.className='loop-card '+(o===0?'is-center':o===1?'is-right':o===games.length-1?'is-left':'is-hidden');});
      [...dots.children].forEach((b,i)=>b.classList.toggle('on',i===cur));}
    function restart(){clearInterval(carouselTimer); if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      carouselTimer=setInterval(()=>{if(!document.hidden&&!document.body.classList.contains('in-game')){cur=(cur+1)%games.length;paint();}},2800);}
    paint();restart(); s.append(stage,dots); return s;
  }
  function streamerBoxes(){
    /* v9 (Matt 2026-12-23 01:21): streamer highlight removed, replaced by
       GGPoker-style creator content tiles. Example/placeholder, honest. */
    const s=section('streamerBoxes','streamer-boxes v9-content',
      pick('Creator content','Contenu des créateurs','Contenido de creadores'),
      pick('Clips from the C4SINO community — example tiles until real channels are added.',
           'Clips de la communauté C4SINO — tuiles exemples jusqu’aux vrais channels.',
           'Clips de la comunidad C4SINO — ejemplos hasta añadir canales reales.'));
    const tiles=[
      ['art/creator-tiktok.webp','TikTok','0:42','POV: 65 free games','POV : 65 jeux gratuits','POV: 65 juegos gratis'],
      ['art/creator-youtube.webp','YouTube','12:08','WAR night — Streamer Mode','Soirée WAR — Mode Streamer','Noche WAR — Modo Streamer'],
      ['art/creator-facebook.webp','Facebook','1:15','Jackpot marquee live','Jackpot en direct','Jackpot en vivo'],
      ['art/war.webp','YouTube','0:58','WAR Battle Slot round','Partie WAR Battle Slot','Partida WAR Battle Slot'],
      ['art/sakura.webp','Instagram','0:37','Fortune Sakura spin','Tour Fortune Sakura','Giro Fortune Sakura'],
      ['art/creator-x.webp','X','0:29','Affiliate dashboard tour','Visite du tableau affilié','Tour del panel de afiliado']];
    const grid=el('div','v9-tiles');
    tiles.forEach(([img,plat,dur,en,fr,es])=>{
      const a=el('a','v9-tile'); a.href='#streamersSection';
      const thumb=el('span','v9-tile-thumb');
      const im=el('img'); if(img.includes('creator-')) im.className='img-'+img.split('/')[1].replace('.webp',''); else im.src=img; im.alt=''; im.loading='lazy';
      thumb.append(im, el('span','v9-tile-play','▶'), el('span','v9-tile-dur',dur), el('span','v9-tile-plat',plat));
      const meta=el('span','v9-tile-meta');
      meta.append(el('strong','',pick(en,fr,es)),
        el('small','',plat+' · '+pick('example · views coming with real channels','exemple · vues avec les vrais channels','ejemplo · vistas con canales reales')));
      a.append(thumb,meta); grid.append(a);
    });
    const btn=el('button','action primary',pick('Join as a creator','Rejoindre comme créateur','Unirse como creador'));
    btn.onclick=()=>$('streamersSection')?.scrollIntoView({behavior:'smooth'});
    s.append(grid,btn); return s;
  }

  // Do not let floating buttons cover the streamer copy. Reuse the observer
  // as the lobby is rebuilt, and never retain detached cards.
  const reading = new Set();
  const watchSections = new IntersectionObserver(entries => {
    for (const item of entries) {
      if (item.isIntersecting && item.target.isConnected) reading.add(item.target);
      else reading.delete(item.target);
    }
    document.body.classList.toggle('reading-streamer', reading.size > 0);
    document.body.classList.toggle('reading-showcase', [...reading].some(node => node.id !== 'streamerBar'));
  });
  function lobbySections() {
    watchSections.disconnect();
    reading.clear();
    document.body.classList.remove('reading-streamer', 'reading-showcase');
    $('lobbySections').replaceChildren(community(), loopCarousel(), streamerBoxes(), appSection(), faq(), service());
    for (const id of ['streamerBar', 'communitySection', 'streamerBoxes', 'appSection', 'heroJackpot', 'bigFooter']) {
      const node = $(id);
      if (node) watchSections.observe(node);
    }
  }

  /* ---------- Big footer ---------- */
  function bigFooter() {
    const host = $('bigFooter');
    const foot = el('footer', 'big-footer');
    const col = (title, items) => {
      const c = el('div', 'foot-col'); c.append(el('h3', '', title));
      for (const [label, href, fn] of items) {
        if (fn) { const b = el('button', 'foot-link', label); b.onclick = fn; c.append(b); }
        else { const a = el('a', 'foot-link', label); a.href = href; c.append(a); }
      }
      return c;
    };
    foot.append(
      col(pick('Customer support', 'Service client', 'Atención al cliente'), [
        [pick('Contact us', 'Nous contacter', 'Contáctanos'), null, () => $('serviceSection')?.scrollIntoView({ behavior: 'smooth' })],
        ['Ask C4', null, askC4],
        ['FAQ', null, () => $('faqSection')?.scrollIntoView({ behavior: 'smooth' })],
        [pick('Safe play', 'Jeu responsable', 'Juego responsable'), null, () => api()?.protection()]
      ]),
      col(pick('Our games', 'Nos jeux', 'Nuestros juegos'), [
        [pick('Slots · 37', 'Machines à sous · 37', 'Tragamonedas · 37'), null, () => goCategory('slots', 'slots')],
        ['Blackjack · 5', null, () => goCategory('blackjack', 'blackjack')],
        ['Roulette · 5', null, () => goCategory('roulette', 'roulette')],
        ['Crash · 5', null, () => goCategory('crash', 'crash')],
        [pick('Tables · 5', 'Tables · 5', 'Mesas · 5'), null, () => goCategory('tables', 'tables')],
        ['Insta Play · 5', null, () => goCategory('instant', 'instant')],
        [pick('Lottery · 3', 'Loterie · 3', 'Lotería · 3'), null, () => goCategory('lottery', 'lottery')]
      ]),
      col(pick('Quick links', 'Liens rapides', 'Enlaces rápidos'), [
        [pick('Home', 'Accueil', 'Inicio'), null, () => goCategory('home', 'all')],
        [pick('Favourites', 'Favoris', 'Favoritos'), null, () => goCategory('favourites', 'favourites')],
        ['Streamers', null, () => goCategory('streamers', null)],
        ['FAQ', null, () => $('faqSection')?.scrollIntoView({ behavior: 'smooth' })],
        [pick('Customer service', 'Service client', 'Servicio al cliente'), null, () => $('serviceSection')?.scrollIntoView({ behavior: 'smooth' })]
      ]),
      col(pick('Useful links', 'Liens utiles', 'Enlaces útiles'), [
        [pick('Terms', 'Conditions', 'Términos'), '../terms.html'],
        [pick('Privacy', 'Confidentialité', 'Privacidad'), '../privacy.html'],
        ['Fair Play', '../fair-play.html'],
        [pick('Responsible gambling', 'Jeu responsable', 'Juego responsable'), '../responsible-gambling.html'],
        [pick('Safe-play tools', 'Outils de jeu responsable', 'Herramientas de juego responsable'), null, () => api()?.protection()]
      ]));
    const legal = el('div', 'foot-legal',
      '18+ Québec · ' + pick('Free play only. Virtual credits have no cash value. No purchases or withdrawals. Sign-up paused; guest mode active.',
        'Jeu gratuit seulement. Les crédits virtuels n’ont aucune valeur monétaire. Aucun achat ni retrait. Inscription en pause; mode invité actif.',
        'Solo juego gratis. Los créditos virtuales no tienen valor monetario. Sin compras ni retiros. Registro en pausa; modo invitado activo.'));
    host.replaceChildren(foot, legal);
  }

  /* ---------- Ask C4 (functional local help) ---------- */
  function askC4() {
    if (!api()) return;
    const a = api();
    const input = el('input', 'ask-input');
    input.type = 'search'; input.maxLength = 80;
    input.placeholder = pick('Ask about a game, bonus, streamer…', 'Demande un jeu, bonus, streamer…', 'Pregunta por un juego, bono, streamer…');
    input.setAttribute('aria-label', 'Ask C4');
    const answer = el('div', 'ask-answer');
    const reply = q => {
      q = q.toLowerCase();
      const game = window.Arcade.games.find(g => q && (g.title.toLowerCase().includes(q) || g.id.includes(q.replace(/\s+/g, '-'))));
      answer.replaceChildren();
      if (/split|sépar|separ|divid/.test(q) && /blackjack|21|carte|card|carta/.test(q)) {
        const go = el('a', 'action primary', pick('Play Classic Blackjack', 'Jouer à Classic Blackjack', 'Jugar a Classic Blackjack'));
        go.href = '#classic-blackjack';
        answer.append(el('p', '', pick(
          'Blackjack split: you may split equal pairs AND any two 10-value cards (10/J/Q/K) — K-Q can split — once, for a second stake. No doubling after a split; split aces get one card each; a split 21 pays as a regular win. The reference strategy splits aces and eights, never ten-value cards or fives. Speed Blackjack has no split.',
          'Split au blackjack : vous pouvez séparer les paires égales ET deux cartes de valeur 10 (10/J/Q/K) — K-Q peut séparer — une fois, pour une deuxième mise. Aucun double après un split; as séparés : une carte chacun; un 21 après split paie comme un gain régulier. La stratégie de référence sépare as et 8, jamais les valeurs 10 ni les 5. Speed Blackjack n’a pas de split.',
          'Split en blackjack: puedes dividir pares iguales Y dos cartas de valor 10 (10/J/Q/K) — K-Q puede dividirse — una vez, por una segunda apuesta. Sin doblar tras dividir; ases divididos: una carta cada uno; un 21 tras dividir paga como ganancia regular. La estrategia de referencia divide ases y ochos, nunca valores 10 ni cincos. Speed Blackjack no tiene split.')), go);
      } else if (game) {
        const go = el('a', 'action primary', pick('Play ', 'Jouer à ', 'Jugar a ') + game.title);
        go.href = '#' + game.id;
        answer.append(el('p', '', game.title + ' · ' + window.Arcade.types[game.type]), go);
      } else if (/stream|cashback|live|direct/.test(q)) {
        const b = a.button(pick('Open Streamer panel', 'Ouvrir le panneau streamer', 'Abrir panel streamer'), streamerPanel, true);
        answer.append(el('p', '', pick('Streamer Mode: privacy + 5% virtual-credit cashback on wagered amounts, cap 500/round, paid at settlement.',
          'Mode Streamer : confidentialité + cashback 5 % en crédits virtuels sur les mises, plafond 500/manche, versé au règlement.',
          'Modo Streamer: privacidad + cashback 5 % en créditos virtuales sobre lo apostado, tope 500/ronda, pagado al liquidar.')), b);
      } else if (/bonus|wheel|roue|rueda|jackpot|progress/.test(q)) {
        answer.append(el('p', '', pick('No active deposit bonus (wagering/expiry/cap: none). Club wheel, missions and GRAND/MAJOR/MINOR/MINI local pots pay virtual credits only.',
          'Aucun bonus de dépôt actif (exigence/expiration/plafond : aucun). Roue du club, missions et pots locaux GRAND/MAJOR/MINOR/MINI en crédits virtuels seulement.',
          'Sin bono de depósito activo (requisito/caducidad/tope: ninguno). Rueda del club, misiones y botes locales GRAND/MAJOR/MINOR/MINI solo en créditos virtuales.')));
      } else if (/credit|crédit|credito|money|argent|dinero|refill|recharge/.test(q)) {
        answer.append(el('p', '', pick('Virtual credits only, no cash value. Tap + for 1,000 free credits, unlimited. Balance: ',
          'Crédits virtuels seulement, aucune valeur monétaire. Touche + pour 1 000 crédits gratuits, illimité. Solde : ',
          'Solo créditos virtuales, sin valor monetario. Toca + para 1.000 créditos gratis, ilimitado. Saldo: ') +
          (window.C4HideBalance ? '•••' : fmt(a.wallet.balance))));
      } else if (/respons|pause|limit|limite|aide|help|ayuda/.test(q)) {
        const b = a.button(pick('Safe play', 'Jeu responsable', 'Juego responsable'), () => a.protection(), true);
        answer.append(el('p', '', 'Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com'), b);
      } else {
        answer.append(el('p', '', pick('Try a game name (WAR, Aurora, blackjack…), or ask about bonus, streamer, credits or safe play.',
          'Essaie un nom de jeu (WAR, Aurora, blackjack…), ou demande bonus, streamer, crédits ou jeu responsable.',
          'Prueba un nombre de juego (WAR, Aurora, blackjack…), o pregunta por bono, streamer, créditos o juego responsable.')));
      }
    };
    input.addEventListener('input', () => reply(input.value.trim()));
    a.present('Ask C4', input, answer);
    reply('');
    setTimeout(() => input.focus(), 50);
  }

  /* ---------- Floating search + Ask C4, bottom nav ---------- */
  function floaters() {
    const host = $('floaters');
    const search = el('button', 'floater floater-search');
    search.setAttribute('aria-label', pick('Search games', 'Rechercher un jeu', 'Buscar juego'));
    if (api()) search.append(api().icon('search'));
    search.onclick = () => {
      if (api() && !api().goHome()) return;
      $('search').scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => $('search').focus(), 350);
    };
    const ask = el('button', 'floater floater-ask', 'Ask C4');
    ask.onclick = askC4;
    host.replaceChildren(search, ask);
  }
  const NAV = [
    ['casino', () => 'Casino', () => goCategory('home', 'all')],
    ['slots', () => pick('Slots', 'Machines', 'Slots'), () => goCategory('slots', 'slots')],
    ['instant', () => 'Insta Play', () => goCategory('instant', 'instant')],
    ['streamers', () => 'Streamers', () => goCategory('streamers', null)],
    ['menu', () => 'Menu', () => $('burger').click()]
  ];
  function bottomNav() {
    const nav = $('bottomNav');
    nav.replaceChildren(...NAV.map(([key, label, fn]) => {
      const b = el('button', 'bottom-item'); b.dataset.nav = key;
      const ic = el('span', 'bottom-icon');
      if (api()) ic.append(api().icon(key === 'menu' ? 'all' : CAT_ICON[key] || 'all'));
      b.append(ic, el('span', '', label()));
      b.onclick = fn;
      return b;
    }));
    syncBottomNav();
  }
  function syncBottomNav() {
    const f = api()?.filter();
    document.querySelectorAll('#bottomNav .bottom-item').forEach(b => {
      const active = (b.dataset.nav === 'casino' && f === 'all') || b.dataset.nav === f;
      b.classList.toggle('active', !!active);
    });
    document.querySelectorAll('#catRail .cat-tile').forEach(b => {
      b.classList.toggle('active', b.dataset.cat === f || (b.dataset.cat === 'home' && f === 'all'));
    });
  }

  /* ---------- Boot ---------- */
  function boot() {
    if (!api()) { setTimeout(boot, 60); return; }
    window.addEventListener('blur', () => document.body.classList.remove('cards-revealed'));
    headerButtons(); catRail(); drawer(); heroJackpot();
    lobbySections(); bigFooter(); floaters(); bottomNav();
    applyStreamer();
    document.addEventListener('c4:hud', () => {
      heroJackpot();
      if (!S.on || !api()) return;
      // Keep the live figures current without replacing a focused privacy control.
      const ses = sessionStats();
      const values = [String(ses.rounds), fmt(ses.wagered), '+' + fmt(api().wallet.streamer.paid)];
      document.querySelectorAll('.streamer-stats').forEach(group => {
        group.querySelectorAll('.streamer-stat b').forEach((cell,i) => { cell.textContent = values[i]; });
      });
    });
    document.addEventListener('c4:render', syncBottomNav);
    document.addEventListener('c4:route', () => { renderStreamerBars(); syncBottomNav(); if (!document.body.classList.contains('in-game')) lobbySections(); });
    setInterval(() => { if (!document.hidden && !document.body.classList.contains('in-game')) heroJackpot(); }, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
