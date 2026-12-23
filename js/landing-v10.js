/* C4SINO landing v10 — Matt 2026-12-23 02:04 EST.
   His 65 games only (fake/third-party tiles removed), AI creator winners in
   virtual credits, cinematic popup: games on top, FR/EN/ES choice, honest
   email capture (saved on this device only, no account created, guest on). */
(() => {
  'use strict';
  const GAMES = [["Fortune Sakura", "slots"], ["Jungle Fury", "slots"], ["Win Storm 10", "slots"], ["Jester Powers", "slots"], ["Vegas Nights", "slots"], ["Jelly Sevens", "slots"], ["WAR Battle Slot", "slots"], ["Golden Pharaoh", "slots"], ["Pirate Treasure", "slots"], ["Dragon Fire", "slots"], ["Ocean Pearl", "slots"], ["Space Rockets", "slots"], ["Wild West Gold", "slots"], ["Candy Carnival", "slots"], ["Diamond Rush", "slots"], ["Fruit Fiesta", "slots"], ["Lucky Lantern", "slots"], ["Thunder Zeus", "slots"], ["Ice Queen", "slots"], ["Samurai Honor", "slots"], ["Mermaid Gold", "slots"], ["Buffalo Plains", "slots"], ["Neon Tokyo", "slots"], ["Aztec Temple", "slots"], ["Royal Crown", "slots"], ["Astral Globe", "slots"], ["Victory Cup", "slots"], ["Lab Accident", "slots"], ["Obsidian Claw", "slots"], ["Mind Current", "slots"], ["After Hours", "slots"], ["Midnight Organ", "slots"], ["Titan Lift", "slots"], ["Ruby Heist", "slots"], ["Lion's Reserve", "slots"], ["Vault Millionaire", "slots"], ["Atlantean Treasures", "slots"], ["Golden Stream Crash", "crash"], ["Rocket Crash", "crash"], ["Meteor Crash", "crash"], ["Turbo Crash", "crash"], ["Avalanche Crash", "crash"], ["VIP Blackjack", "blackjack"], ["Classic Blackjack", "blackjack"], ["Speed Blackjack", "blackjack"], ["Double Exposure BJ", "blackjack"], ["Perfect Pairs BJ", "blackjack"], ["Live Roulette", "roulette"], ["European Roulette", "roulette"], ["Lightning Roulette", "roulette"], ["Speed Roulette", "roulette"], ["French Roulette", "roulette"], ["Baccarat Royal", "tables"], ["Dragon Tiger", "tables"], ["Casino Poker", "tables"], ["Three Card Poker", "tables"], ["Caribbean Stud", "tables"], ["Plinko Gold", "instant"], ["Mines Treasure", "instant"], ["Dice Duel", "instant"], ["Wheel of Fortune C4", "instant"], ["Keno Lucky", "instant"], ["Gilded Scratch", "lottery"], ["Pick 3", "lottery"], ["Aurora 6/49", "lottery"]];
  const lang = () => { try { return localStorage.getItem('c4.lang') || 'fr'; } catch { return 'fr'; } };
  const T = {
    fr: { play: 'Jouer', credits: 'crédits virtuels', example: 'EXEMPLE · CRÉDITS VIRTUELS',
      kicker: 'C4SINO · 65 JEUX GRATUITS', title: 'Bienvenue au casino.',
      sub: 'Choisis ta langue, laisse ton courriel pour être avisé à l’ouverture des inscriptions, et joue tout de suite en mode invité.',
      email: 'ton@courriel.ca', go: 'Me prévenir',
      fine: 'Honnête : ton courriel est gardé sur cet appareil seulement pour l’instant. Aucun compte créé, inscription en pause, aucun achat. 18+ Québec.',
      guest: '▶ Jouer en invité — gratuit',
      done: '✓ Noté sur cet appareil. À toi de jouer, invité !',
      winnersNote: 'Exemples illustratifs avec nos créateurs IA — gains en crédits virtuels gratuits, aucune valeur en argent.' },
    en: { play: 'Play', credits: 'virtual credits', example: 'EXAMPLE · VIRTUAL CREDITS',
      kicker: 'C4SINO · 65 FREE GAMES', title: 'Welcome to the casino.',
      sub: 'Pick your language, leave your email to be notified when registration opens, and play right away as guest.',
      email: 'you@email.com', go: 'Notify me',
      fine: 'Honest: your email is kept on this device only for now. No account created, registration paused, no purchases. 18+ Québec.',
      guest: '▶ Play as guest — free',
      done: '✓ Saved on this device. Your move, guest!',
      winnersNote: 'Illustrative examples with our AI creators — wins in free virtual credits, no cash value.' },
    es: { play: 'Jugar', credits: 'créditos virtuales', example: 'EJEMPLO · CRÉDITOS VIRTUALES',
      kicker: 'C4SINO · 65 JUEGOS GRATIS', title: 'Bienvenido al casino.',
      sub: 'Elige tu idioma, deja tu correo para avisarte cuando abra el registro y juega ahora como invitado.',
      email: 'tu@correo.com', go: 'Avísame',
      fine: 'Honesto: tu correo se guarda solo en este dispositivo por ahora. Sin cuenta creada, registro en pausa, sin compras. 18+ Quebec.',
      guest: '▶ Jugar como invitado — gratis',
      done: '✓ Guardado en este dispositivo. ¡A jugar, invitado!',
      winnersNote: 'Ejemplos ilustrativos con nuestros creadores IA — premios en créditos virtuales gratis, sin valor en dinero.' },
  };
  const idOf = n => n.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-');
  function tile(i) {
    const [name, type] = GAMES[i];
    const a = document.createElement('a');
    a.className = 'v10-tile';
    a.href = 'arcade/#' + idOf(name);
    a.setAttribute('aria-label', name);
    const sheet = 1 + Math.floor(i / 16);
    const x = (i % 4) * 100 / 3, y = (Math.floor(i / 4) % 4) * 100 / 3;
    a.innerHTML = '<span class="art"></span><span class="shade"></span>' +
      '<span class="play">▶ ' + T[lang()].play + '</span>' +
      '<span class="nm"></span><span class="tp"></span>';
    const art = a.querySelector('.art');
    art.style.backgroundImage = i === 64 ? 'url(arcade/art/aurora.webp)' : 'url(arcade/art/collection' + sheet + '.webp)';
    if (i === 64) { art.style.backgroundSize = 'cover'; art.style.backgroundPosition = '89% 50%'; }
    else art.style.backgroundPosition = x + '% ' + y + '%';
    a.querySelector('.nm').textContent = name.replace(' Battle Slot', '');
    a.querySelector('.tp').textContent = type;
    return a;
  }
  const idx = name => GAMES.findIndex(g => g[0] === name);
  function fill(el, names) {
    if (!el) return;
    el.innerHTML = '';
    names.forEach(n => { const i = typeof n === 'number' ? n : idx(n); if (i >= 0) el.append(tile(i)); });
  }
  /* Popular + lobby + jouer: ONLY his games */
  fill(document.querySelector('#popularCarousel'),
    ['WAR Battle Slot', 'Fortune Sakura', 'Golden Stream Crash', 'Aurora 6/49', 'VIP Blackjack',
     'Live Roulette', 'Dragon Fire', 'Golden Pharaoh', 'Diamond Rush', 'Plinko Gold']);
  fill(document.querySelector('#gamesGrid'), GAMES.map((_, i) => i));
  fill(document.querySelector('.jouer-grid'),
    ['WAR Battle Slot', 'Fortune Sakura', 'Golden Stream Crash', 'Aurora 6/49',
     'VIP Blackjack', 'Live Roulette', 'Baccarat Royal', 'Wheel of Fortune C4']);
  document.querySelectorAll('#gameTabs button, .game-tabs button').forEach(b=>{b.innerHTML=b.innerHTML.replace(/\b17\b/,'65').replace(/\b15\b/,'37');});
  const count = document.querySelector('#lobbyCount');
  if (count) count.innerHTML = '<b>65</b> / 65';
  document.querySelectorAll('#gameTabs button, .game-tabs button').forEach(b => {
    b.addEventListener('click', () => setTimeout(() => {
      const key = (b.textContent || '').toLowerCase();
      const grid = document.querySelector('#gamesGrid');
      if (!grid || !grid.querySelector('.v10-tile')) fill(grid, GAMES.map((_, i) => i));
      grid.querySelectorAll('.v10-tile').forEach((t, i) => {
        t.style.display = (key.includes('all') || key.includes('tout') || key.includes('todo') ||
          GAMES[i][1].startsWith(key.slice(0, 4))) ? '' : 'none';
      });
    }, 30));
  });
  /* Winners: AI creators, virtual credits, honest */
  const wc = document.querySelector('#winnersCarousel');
  if (wc) {
    const t = T[lang()];
    const wins = [
      ['img-creator-tiktok', '@c4sino.creator', '12,500', 'WAR'],
      ['img-creator-facebook', '@marie.mtl', '8,300', 'Fortune Sakura'],
      ['img-creator-youtube', '@kevplays', '25,000', 'Golden Stream'],
      ['img-creator-x', '@sofia.live', '5,750', 'Aurora 6/49'],
      ['img-creator-tiktok', '@dave.qc', '18,900', 'VIP Blackjack'],
      ['img-creator-facebook', '@lena777', '9,400', 'C4 Prize Wheel'],
    ];
    wc.innerHTML = '';
    wins.forEach(([img, who, amt, game]) => {
      const d = document.createElement('div');
      d.className = 'v10-winner';
      d.innerHTML = '<img alt="" loading="lazy"><div class="wb"><span class="tag"></span>' +
        '<div class="amt"></div><div class="who"></div><div class="gm"></div></div>';
      d.querySelector('img').className = img;
      d.querySelector('.tag').textContent = t.example;
      d.querySelector('.amt').textContent = amt + ' ' + t.credits;
      d.querySelector('.who').textContent = who;
      d.querySelector('.gm').textContent = game + ' · C4SINO';
      wc.append(d);
    });
    const note = document.querySelector('.winners-note');
    if (note) note.textContent = t.winnersNote;
  }
  const rw = document.querySelector('#recentWinners');
  if (rw) {
    rw.innerHTML = '';
    [['@marie.mtl', '3,450', 'WAR'], ['@kevplays', '7,200', 'Golden Stream'],
     ['@sofia.live', '1,850', 'Fortune Sakura'], ['@dave.qc', '5,600', 'Aurora 6/49'],
     ['@lena777', '2,975', 'Plinko Gold'], ['@alexmtl', '4,300', 'VIP Blackjack']]
    .forEach(([who, amt, game]) => {
      const tr = document.createElement('tr');
      tr.innerHTML = '<td class="ini"></td><td class="amt"></td><td></td><td class="date"></td>';
      tr.children[0].textContent = who;
      tr.children[1].textContent = amt + ' ' + T[lang()].credits;
      tr.children[2].textContent = game;
      tr.children[3].textContent = T[lang()].example.split('·')[0].trim();
      rw.append(tr);
    });
  }
  /* ---------- cinematic popup ---------- */
  let seen = false;
  try { seen = sessionStorage.getItem('c4.v10pop') === '1'; } catch { /* ignore */ }
  if (seen) return;
  const pop = document.createElement('div');
  pop.className = 'v10-pop';
  pop.setAttribute('role', 'dialog');
  pop.setAttribute('aria-modal', 'true');
  pop.innerHTML =
    '<div class="v10-pop-card"><button class="x" type="button" aria-label="Close">✕</button>' +
    '<div class="v10-pop-games"></div><div class="v10-pop-body">' +
    '<div class="v10-pop-kicker"></div><h2></h2><p class="sub"></p>' +
    '<div class="v10-langs">' +
    '<button type="button" data-l="fr">🇫🇷 Français</button>' +
    '<button type="button" data-l="en">🇬🇧 English</button>' +
    '<button type="button" data-l="es">🇪🇸 Español</button></div>' +
    '<form><input type="email" required autocomplete="email"><button class="go" type="submit"></button></form>' +
    '<p class="fine"></p><a class="guest" href="arcade/"></a>' +
    '</div></div>';
  const strip = pop.querySelector('.v10-pop-games');
  ['WAR Battle Slot', 'Fortune Sakura', 'Golden Stream Crash', 'Aurora 6/49']
    .forEach(n => strip.append(tile(idx(n))));
  document.body.append(pop);
  function paint(l) {
    const t = T[l];
    pop.querySelector('.v10-pop-kicker').textContent = t.kicker;
    pop.querySelector('h2').textContent = t.title;
    pop.querySelector('.sub').textContent = t.sub;
    pop.querySelector('input').placeholder = t.email;
    pop.querySelector('.go').textContent = t.go;
    pop.querySelector('.fine').textContent = t.fine;
    pop.querySelector('.guest').textContent = t.guest;
    pop.querySelectorAll('.v10-langs button').forEach(b => b.classList.toggle('on', b.dataset.l === l));
  }
  paint(lang());
  pop.querySelectorAll('.v10-langs button').forEach(b => b.addEventListener('click', () => {
    paint(b.dataset.l);
    const siteBtn = document.querySelector('.langs button[data-lang="' + b.dataset.l + '"]');
    if (siteBtn) siteBtn.click();
  }));
  const close = () => { pop.classList.remove('open'); try { sessionStorage.setItem('c4.v10pop', '1'); } catch { /* ignore */ } };
  pop.querySelector('.x').addEventListener('click', close);
  pop.addEventListener('click', e => { if (e.target === pop) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  pop.querySelector('form').addEventListener('submit', e => {
    e.preventDefault();
    const email = pop.querySelector('input').value.trim();
    try { localStorage.setItem('c4.notifyEmail', email); } catch { /* ignore */ }
    pop.querySelector('form').innerHTML = '<span class="done">' + T[lang()].done + '</span>';
    setTimeout(() => { close(); location.href = 'arcade/'; }, 900); /* v12 Matt: subscription -> GAME page */
  });
  setTimeout(() => { if (!document.querySelector('.modal.open')) pop.classList.add('open'); }, 1400);
})();
