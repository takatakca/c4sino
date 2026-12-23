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
  function heroJackpot() {
    const host = $('heroJackpot'); if (!host || !api()) return;
    const pots = api().wallet.tiers.pots; // MINI MINOR MAJOR GRAND
    const names = ['GRAND', 'MAJOR', 'MINOR', 'MINI'];
    const vals = [pots[3], pots[2], pots[1], pots[0]];
    host.replaceChildren();
    const label = el('span', 'hero-jp-label', pick('Local progressive · virtual credits', 'Progressif local · crédits virtuels', 'Progresivo local · créditos virtuales'));
    host.append(label);
    names.forEach((n, i) => {
      const cell = el('span', 'hero-jp-cell jp-' + n.toLowerCase());
      cell.append(el('small', '', n), el('strong', '', fmt(Math.round(vals[i] * 100) / 100)));
      host.append(cell);
    });
    const wheel = el('a', 'hero-wheel', pick('Bonus wheel', 'Roue bonus', 'Rueda bonus'));
    wheel.href = '#wheel-of-fortune-c4';
    const disc = el('span', 'hero-wheel-disc'); disc.setAttribute('aria-hidden', 'true');
    wheel.prepend(disc);
    host.append(wheel);
  }

  /* ---------- Streamer bars (lobby + game) ---------- */
  function streamerSwitch() {
    const wrap = el('label', 'streamer-switch');
    const input = el('input'); input.type = 'checkbox'; input.checked = S.on;
    input.setAttribute('aria-label', pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer'));
    input.onchange = () => setStreamer(input.checked);
    wrap.append(input, el('span', 'switch-track'), el('span', 'switch-label',
      pick('Streamer Mode', 'Mode Streamer', 'Modo Streamer') + (S.on ? ' · ON' : '')));
    return wrap;
  }
  function renderStreamerBars() {
    for (const id of ['streamerBar', 'streamerGameBar']) {
      const host = $(id); if (!host) continue;
      host.replaceChildren();
      const bar = el('div', 'streamer-bar' + (S.on ? ' on' : ''));
      const avatar = el('span', 'streamer-avatar', 'C4');
      bar.append(avatar, streamerSwitch());
      if (S.on) {
        bar.append(el('span', 'streamer-note', pick('Balance & notifications private · cashback 5% wagered',
          'Solde et notifications privés · cashback 5 % des mises',
          'Saldo y notificaciones privados · cashback 5 % de lo apostado')));
        const reveal = el('button', 'streamer-reveal', pick('Hold to reveal cards', 'Maintenir pour révéler les cartes', 'Mantén para revelar cartas'));
        const show = on => document.body.classList.toggle('cards-revealed', on);
        reveal.addEventListener('pointerdown', () => show(true));
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => reveal.addEventListener(ev, () => show(false)));
        bar.append(reveal);
      }
      const panel = el('button', 'streamer-panel-btn', pick('Streamer panel', 'Panneau streamer', 'Panel streamer'));
      panel.onclick = streamerPanel;
      bar.append(panel);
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
      a.para(pick('Open to every guest in this preview. Your name and email are never shown. No stream is connected here, so no LIVE badge is displayed.',
        'Ouvert à tous les invités dans cette preview. Ton nom et ton courriel ne sont jamais affichés. Aucun stream n’est branché ici, donc aucun badge EN DIRECT n’est affiché.',
        'Abierto a todos los invitados en esta vista previa. Tu nombre y correo nunca se muestran. Ningún stream está conectado aquí, así que no se muestra insignia EN VIVO.')),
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
    const overlay = el('div', 'clip-replay');
    overlay.append(
      el('span', 'clip-kicker', pick('CLIP REPLAY', 'REPLAY DU CLIP', 'REPETICIÓN DEL CLIP')),
      el('strong', '', best ? (best.delta > 0 ? '+' : '') + fmt(best.delta) : '—'),
      el('small', '', best ? best.label + ' · ' + pick('wagered', 'misé', 'apostado') + ' ' + fmt(best.cost) + ' · ' + pick('returned', 'retourné', 'devuelto') + ' ' + fmt(best.paid)
                           : pick('No settled round this session yet.', 'Aucune manche réglée cette session.', 'Ninguna ronda liquidada en esta sesión.')));
    overlay.onclick = () => overlay.remove();
    document.body.append(overlay);
    setTimeout(() => overlay.remove(), 4200);
  }

  /* ---------- Lobby sections ---------- */
  function section(id, cls, title, sub) {
    const s = el('section', 'lobby-section ' + cls); s.id = id;
    if (title) s.append(el('h2', '', title));
    if (sub) s.append(el('p', 'section-sub', sub));
    return s;
  }
  function community() {
    const s = section('communitySection', 'community',
      pick('A worldwide community playing to win', 'Une communauté mondiale qui joue pour gagner', 'Una comunidad mundial que juega para ganar'),
      pick('Stream your session on Twitch, YouTube, Kick or Facebook with Streamer Mode: private balance, hidden cards, muted notifications and 5% virtual-credit cashback on wagered amounts.',
        'Stream ta session sur Twitch, YouTube, Kick ou Facebook avec le Mode Streamer : solde privé, cartes cachées, notifications coupées et cashback 5 % en crédits virtuels sur les mises.',
        'Transmite tu sesión en Twitch, YouTube, Kick o Facebook con el Modo Streamer: saldo privado, cartas ocultas, notificaciones silenciadas y cashback 5 % en créditos virtuales sobre lo apostado.'));
    const socials = el('div', 'social-row');
    for (const name of ['Instagram','Facebook','Reddit','YouTube','X','Twitch','Telegram']) {
      const b = el('button', 'social-circle', name[0]); b.title = name; b.setAttribute('aria-label', name);
      b.onclick = streamerPanel; socials.append(b);
    }
    s.append(socials);
    const cards = el('div', 'streamer-cards'); cards.id = 'streamersSection';
    const honest = el('article', 'streamer-card honest');
    honest.append(el('h3', '', pick('Streamers', 'Streamers', 'Streamers')),
      el('p', '', pick('No stream is connected to this preview yet, so there is no LIVE rail and no invented viewer counts. Turn Streamer Mode on and your session panel, privacy tools and cashback journal work right now.',
        'Aucun stream n’est branché à cette preview pour le moment, donc aucun rail EN DIRECT et aucun compteur de spectateurs inventé. Allume le Mode Streamer : ton panneau de session, tes outils de confidentialité et ton journal de cashback fonctionnent dès maintenant.',
        'Ningún stream está conectado a esta vista previa todavía, así que no hay carril EN VIVO ni conteos de espectadores inventados. Enciende el Modo Streamer: tu panel de sesión, privacidad y registro de cashback funcionan ahora.')));
    const btn = el('button', 'action primary', pick('Open Streamer Mode', 'Ouvrir le Mode Streamer', 'Abrir Modo Streamer'));
    btn.onclick = streamerPanel; honest.append(btn);
    cards.append(honest);
    // Real local big wins only (this device), never invented winners.
    const wins = api() ? api().wallet.history.filter(h => h.id && h.delta > 0).slice(0, 4) : [];
    const feed = el('article', 'streamer-card wins-feed');
    feed.append(el('h3', '', pick('Your recent wins on this device', 'Tes gains récents sur cet appareil', 'Tus ganancias recientes en este dispositivo')));
    if (wins.length) wins.forEach(h => feed.append(el('p', 'win-row', h.label + ' · +' + fmt(h.delta) + ' ' + pick('credits', 'crédits', 'créditos'))));
    else feed.append(el('p', '', pick('No settled win yet on this device. Your real wins will appear here — never invented ones.',
      'Aucun gain réglé pour le moment sur cet appareil. Tes vrais gains apparaîtront ici — jamais des gains inventés.',
      'Ninguna ganancia liquidada aún en este dispositivo. Tus ganancias reales aparecerán aquí, nunca inventadas.')));
    cards.append(feed);
    s.append(cards);
    return s;
  }
  function appSection() {
    const s = section('appSection', 'app-showcase',
      pick('C4SINO on every screen', 'C4SINO sur tous les écrans', 'C4SINO en todas las pantallas'),
      pick('Phone, tablet or desktop: the same 65 free games, the same virtual credits, guest play with no download.',
        'Téléphone, tablette ou ordinateur : les mêmes 65 jeux gratuits, les mêmes crédits virtuels, jeu invité sans téléchargement.',
        'Teléfono, tableta o computadora: los mismos 65 juegos gratis, los mismos créditos virtuales, juego invitado sin descarga.'));
    const stage = el('div', 'device-stage');
    const mk = (cls, img, label) => {
      const d = el('figure', 'device ' + cls);
      const im = el('img'); im.src = img; im.alt = label; im.loading = 'lazy';
      d.append(im, el('figcaption', '', label)); return d;
    };
    stage.append(
      mk('device-desktop', 'art/collection1.webp', pick('Desktop', 'Ordinateur', 'Computadora')),
      mk('device-tablet', 'art/collection2.webp', pick('Tablet', 'Tablette', 'Tableta')),
      mk('device-phone', 'art/aurora.webp', pick('Phone', 'Téléphone', 'Teléfono')));
    const play = el('button', 'action primary big-play', pick('Play as guest', 'Jouer en invité', 'Jugar como invitado'));
    play.onclick = () => { goCategory('home', 'all'); };
    s.append(stage, play,
      el('p', 'section-note', pick('No app download is offered: there is no installable app yet, and we will not promise one that does not exist.',
        'Aucun téléchargement d’app n’est offert : il n’y a pas encore d’app installable, et on ne promettra pas ce qui n’existe pas.',
        'No se ofrece descarga de app: aún no hay app instalable y no prometeremos lo que no existe.')));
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
  function lobbySections() {
    $('lobbySections').replaceChildren(community(), appSection(), faq(), service());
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
    headerButtons(); catRail(); drawer(); heroJackpot();
    lobbySections(); bigFooter(); floaters(); bottomNav();
    applyStreamer();
    document.addEventListener('c4:hud', () => { heroJackpot(); });
    document.addEventListener('c4:render', syncBottomNav);
    document.addEventListener('c4:route', () => { renderStreamerBars(); syncBottomNav(); if (!document.body.classList.contains('in-game')) lobbySections(); });
    setInterval(() => { if (!document.hidden && !document.body.classList.contains('in-game')) heroJackpot(); }, 5000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
