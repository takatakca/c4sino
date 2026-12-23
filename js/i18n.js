/* C4SINO i18n FR/EN/ES — sélecteur visible, détection navigateur, défaut FR (loi Matt).
   Dictionnaire des écrans principaux + blackjack + signup + termes.
   Règles longues slots/roulette/crash/instant + historique + statuts : FR/EN/ES (corrections checker 2026-12-22). */
(function () {
  'use strict';
  var stored = null;
  try { stored = localStorage.getItem('c4lang'); } catch (e) {}
  var nav = (navigator.languages && navigator.languages[0]) || navigator.language || '';
  var lang = ['fr', 'en', 'es'].indexOf(stored) >= 0 ? stored
    : /^fr/i.test(nav) ? 'fr' : /^es/i.test(nav) ? 'es' : /^en/i.test(nav) ? 'en' : 'fr';
  window.C4LANG = lang;
  document.documentElement.lang = lang === 'fr' ? 'fr-CA' : lang;

  var D = {
    // Header / lobby
    'Games': ['Jeux', 'Juegos'], 'Favourites': ['Favoris', 'Favoritos'], 'History': ['Historique', 'Historial'],
    'Safe play': ['Jeu responsable', 'Juego responsable'], 'Free credits': ['Crédits gratuits', 'Créditos gratis'],
    'Featured draw': ['Tirage en vedette', 'Sorteo destacado'],
    'Pick six numbers. Watch the draw under the northern lights.': ['Choisis six numéros. Regarde le tirage sous les aurores boréales.', 'Elige seis números. Mira el sorteo bajo las auroras boreales.'],
    'Play free': ['Jouer gratuitement', 'Jugar gratis'], 'How to play': ['Comment jouer', 'Cómo jugar'],
    'All games': ['Tous les jeux', 'Todos los juegos'], 'Search': ['Rechercher', 'Buscar'],
    'Show all games': ['Voir tous les jeux', 'Ver todos los juegos'],
    'No games match that search.': ['Aucun jeu ne correspond à cette recherche.', 'Ningún juego coincide con esa búsqueda.'],
    'Select a heart to save a favourite.': ['Touche un cœur pour enregistrer un favori.', 'Toca un corazón para guardar un favorito.'],
    'Results': ['Résultats', 'Resultados'], 'All': ['Tous', 'Todos'], 'Lottery': ['Loterie', 'Lotería'],
    'Slots': ['Machines à sous', 'Tragamonedas'], 'Blackjack': ['Blackjack', 'Blackjack'],
    'Roulette': ['Roulette', 'Ruleta'], 'Crash': ['Crash', 'Crash'], 'Tables': ['Tables', 'Mesas'],
    'Instant': ['Instantané', 'Instantáneo'],
    'Free play only. Virtual credits have no cash value. No purchases or withdrawals.':
      ['Jeu gratuit seulement. Les crédits virtuels n’ont aucune valeur monétaire. Aucun achat ni retrait.',
       'Solo juego gratis. Los créditos virtuales no tienen valor monetario. Sin compras ni retiros.'],
    'Player protection': ['Protection du joueur', 'Protección del jugador'],
    'Terms': ['Conditions', 'Términos'], 'Privacy': ['Confidentialité', 'Privacidad'],
    'Fair Play': ['Jeu équitable', 'Juego limpio'], 'Responsible gambling': ['Jeu responsable', 'Juego responsable'],
    // Player bar
    'Rules': ['Règles', 'Reglas'], 'Stake': ['Mise', 'Apuesta'], 'Net result': ['Résultat net', 'Resultado neto'],
    'Round history': ['Historique des manches', 'Historial de rondas'], 'Take a break': ['Faire une pause', 'Tomar un descanso'],
    'Virtual credits only · No cash value': ['Crédits virtuels seulement · Aucune valeur monétaire', 'Solo créditos virtuales · Sin valor monetario'],
    'Free play': ['Jeu gratuit', 'Juego gratis'],
    // Blackjack actions / table
    'Hit': ['Tirer', 'Pedir'], 'Stand': ['Rester', 'Plantarse'], 'Double': ['Doubler', 'Doblar'],
    'Split': ['Séparer (split)', 'Dividir (split)'], 'Surrender': ['Abandonner', 'Rendirse'],
    'Insurance': ['Assurance', 'Seguro'], 'No insurance': ['Sans assurance', 'Sin seguro'],
    'Even money': ['Argent égal', 'Dinero parejo'], 'Deal': ['Distribuer', 'Repartir'],
    'Dealer': ['Croupier', 'Crupier'], 'You': ['Vous', 'Tú'], 'Your hand': ['Votre main', 'Tu mano'],
    'Pairs on': ['Paires activées', 'Pares activados'], 'Pairs off': ['Paires désactivées', 'Pares desactivados'],
    '1 seat': ['1 siège', '1 asiento'], '2 seats': ['2 sièges', '2 asientos'], '3 seats': ['3 sièges', '3 asientos'],
    'Fold': ['Passer', 'Retirarse'], 'Play': ['Jouer', 'Jugar'], 'Raise': ['Relancer', 'Subir'],
    'Player': ['Joueur', 'Jugador'], 'Banker': ['Banque', 'Banca'], 'Tie': ['Égalité', 'Empate'],
    'Dragon': ['Dragon', 'Dragón'], 'Tiger': ['Tigre', 'Tigre'],
    'Hold all': ['Tout garder', 'Guardar todo'], 'Release all': ['Tout relâcher', 'Soltar todo'], 'Draw': ['Tirer', 'Robar'],
    'Dealer stands on all 17s': ['Le croupier reste sur tous les 17', 'El crupier se planta en todos los 17'],
    'Dealer hits soft 17 · Dealer wins ordinary ties': ['Croupier tire sur 17 souple · Le croupier gagne les égalités ordinaires', 'El crupier pide con 17 suave · El crupier gana los empates ordinarios'],
    'One decision · Hit takes one card': ['Une décision · Tirer = une seule carte', 'Una decisión · Pedir = una sola carta'],
    'No opening pair': ['Aucune paire initiale', 'Sin par inicial'],
    'Insurance is optional': ['L’assurance est facultative', 'El seguro es opcional'],
    'Protect your natural': ['Protégez votre naturel', 'Protege tu natural'],
    'A separate side bet': ['Un pari annexe distinct', 'Una apuesta lateral separada'],
    'Pairs pays on your first two cards, even if you lose the main hand.':
      ['Les paires paient sur vos deux premières cartes, même si vous perdez la main principale.',
       'Los pares pagan con tus dos primeras cartas, aunque pierdas la mano principal.'],
    'Both cards in view': ['Les deux cartes visibles', 'Ambas cartas visibles'],
    'Dealer wins ties except matching naturals. Dealer hits soft 17.':
      ['Le croupier gagne les égalités sauf naturels identiques. Il tire sur 17 souple.',
       'El crupier gana los empates salvo naturales iguales. Pide con 17 suave.'],
    'Aim for 21': ['Visez 21', 'Busca 21'],
    'Aces count 1 or 11. A natural wins 3:2 unless the dealer also has one.':
      ['Les as valent 1 ou 11. Un naturel paie 3:2 sauf si le croupier en a aussi un.',
       'Los ases valen 1 u 11. Un natural paga 3:2 salvo que el crupier también tenga uno.'],
    'Five cards or 21': ['Cinq cartes ou 21', 'Cinco cartas o 21'],
    'A safe fifth card beats the dealer after the natural check.':
      ['Une cinquième carte sûre bat le croupier après la vérification du naturel.',
       'Una quinta carta segura vence al crupier tras la comprobación del natural.'],
    'One extra card': ['Une carte de plus', 'Una carta más'],
    'Hit once or stand. A total over 21 loses.': ['Tirez une fois ou restez. Plus de 21 perd.', 'Pide una vez o plántate. Más de 21 pierde.'],
    '2½ stakes reserved · Unused credits returned': ['2½ mises réservées · Crédits inutilisés rendus', '2½ apuestas reservadas · Créditos no usados devueltos'],
    '2 stakes reserved · Unused stake returned': ['2 mises réservées · Mise inutilisée rendue', '2 apuestas reservadas · Apuesta no usada devuelta'],
    'One stake · One decision': ['Une mise · Une décision', 'Una apuesta · Una decisión'],
    '3½ stakes reserved · Pairs RTP 93.89% · Combined ≈96.81%':
      ['3½ mises réservées · RTP paires 93,89 % · Combiné ≈96,81 %', '3½ apuestas reservadas · RTP pares 93,89 % · Combinado ≈96,81 %'],
    '2½ stakes reserved · Add a pair bet for a second stake':
      ['2½ mises réservées · Ajoutez le pari paires pour une deuxième mise', '2½ apuestas reservadas · Añade la apuesta de pares por una segunda apuesta'],
    // Club
    'Club progressive': ['Progressif du club', 'Progresivo del club'],
    'Club progressive · ticket wheel only': ['Progressif du club · roue tickets seulement', 'Progresivo del club · solo rueda de tickets'],
    'Festival club': ['Club festival', 'Club festival'], 'Festival wheel': ['Roue festival', 'Rueda festival'],
    'Open bonus wheel': ['Ouvrir la roue bonus', 'Abrir la rueda bonus'],
    'Missions': ['Missions', 'Misiones'], 'Five-round cup': ['Coupe 5 manches', 'Copa de 5 rondas'],
    'Ticket': ['Ticket', 'Ticket'], '20 credits': ['20 crédits', '20 créditos'], '2 for 40': ['2 pour 40', '2 por 40'],
    'Claim': ['Réclamer', 'Reclamar'], 'Locked': ['Verrouillé', 'Bloqueado'], 'Done': ['Fait', 'Hecho'],
    'Free festival pass active': ['Passe festival gratuite active', 'Pase festival gratis activo'],
    'Activate free pass · 2 tickets': ['Activer la passe gratuite · 2 tickets', 'Activar pase gratis · 2 tickets'],
    'One free festival pass on this browser. No payment, account or renewal.':
      ['Une passe festival gratuite sur ce navigateur. Aucun paiement, compte ni renouvellement.',
       'Un pase festival gratis en este navegador. Sin pago, cuenta ni renovación.'],
    'Eight equally likely sectors. All amounts are free credits with no cash value.':
      ['Huit secteurs également probables. Tous les montants sont des crédits gratuits sans valeur monétaire.',
       'Ocho sectores igualmente probables. Todos los montos son créditos gratis sin valor monetario.'],
    'Enter local cup': ['Entrer dans la coupe locale', 'Entrar en la copa local'],
    'Net win': ['Gain net', 'Ganancia neta'], 'Big win': ['Gros gain', 'Gran ganancia'],
    // Safe play / age gate / dialogs
    'Adults only · 18+': ['Adultes seulement · 18+ (Québec)', 'Solo adultos · 18+ (Quebec)'],
    'Recognize a scam': ['Reconnaître une arnaque', 'Reconocer una estafa'],
    'This browser': ['Ce navigateur', 'Este navegador'],
    'Take a 15-minute break': ['Pause de 15 minutes', 'Pausa de 15 minutos'],
    'I am 18 or older': ['J’ai 18 ans ou plus', 'Tengo 18 años o más'],
    '18+ · Play with sound': ['18+ · Jouer avec le son', '18+ · Jugar con sonido'],
    'Return to games': ['Retour aux jeux', 'Volver a los juegos'],
    'Free play · 18+': ['Jeu gratuit · 18+ (Québec)', 'Juego gratis · 18+ (Quebec)'],
    'These simulated games are for adults only. Virtual credits cannot be bought, sold or exchanged for prizes.':
      ['Ces jeux simulés sont réservés aux adultes (18 ans et plus au Québec). Les crédits virtuels ne peuvent être achetés, vendus ni échangés contre des prix.',
       'Estos juegos simulados son solo para adultos (18 años o más en Quebec). Los créditos virtuales no se pueden comprar, vender ni canjear por premios.'],
    'Never pay anyone to collect a win or refill your credits.':
      ['Ne payez jamais personne pour encaisser un gain ou recharger vos crédits.',
       'Nunca pagues a nadie para cobrar una ganancia o recargar tus créditos.'],
    'Everything here is a simulation. Credits are free, cannot be transferred and never become money. Your balance and last 100 entries are stored on this device when browser storage is available. Finish a round before closing the page. Finished draws are saved. Leaving an unresolved game forfeits the committed stake. Unused reserves are released.':
      ['Tout ici est une simulation. Les crédits sont gratuits, non transférables et ne deviennent jamais de l’argent. Votre solde et vos 100 dernières entrées sont conservés sur cet appareil. Terminez une manche avant de fermer la page. Les tirages terminés sont enregistrés. Quitter une partie non résolue fait perdre la mise engagée. Les réserves inutilisées sont libérées. Toute défectuosité annule la manche et ses paiements en crédits virtuels.',
       'Todo aquí es una simulación. Los créditos son gratis, no transferibles y nunca se convierten en dinero. Tu saldo y tus últimas 100 entradas se guardan en este dispositivo. Termina una ronda antes de cerrar la página. Los sorteos terminados se guardan. Salir de una partida sin resolver pierde la apuesta comprometida. Las reservas no usadas se liberan. Cualquier mal funcionamiento anula la ronda y sus pagos en créditos virtuales.'],
    'Never pay to refill or release a prize. We do not ask for a card, bank details, a password or a verification code in a game. Ignore anyone offering guaranteed wins, and leave any copy of the game that asks you to pay.':
      ['Ne payez jamais pour recharger ou débloquer un prix. Nous ne demandons ni carte, ni coordonnées bancaires, ni mot de passe, ni code dans un jeu. Ignorez les gains garantis et quittez toute copie qui demande de payer.',
       'Nunca pagues para recargar o liberar un premio. No pedimos tarjeta, datos bancarios, contraseña ni código en un juego. Ignora las ganancias garantizadas y sal de cualquier copia que pida pagar.'],
    'Return to player is an average over many plays. Different strategies, stakes and choices can affect the return. Your next result is never adjusted to match this percentage.':
      ['Le retour au joueur est une moyenne sur de nombreuses parties. Stratégies, mises et choix peuvent l’affecter. Votre prochain résultat n’est jamais ajusté pour correspondre à ce pourcentage.',
       'El retorno al jugador es un promedio de muchas partidas. Estrategias, apuestas y elecciones pueden afectarlo. Tu próximo resultado nunca se ajusta a este porcentaje.'],
    'Your play on this device': ['Votre jeu sur cet appareil', 'Tu juego en este dispositivo'],
    'All returns include the original stake when applicable. The net result subtracts your cost. Each outcome is drawn on your device. No money or real prizes are involved.':
      ['Tous les retours incluent la mise initiale le cas échéant. Le résultat net soustrait votre coût. Chaque résultat est tiré sur votre appareil. Aucun argent ni prix réel. Aucun bonus actif : crédits virtuels seulement, aucun achat ni retrait.',
       'Todos los retornos incluyen la apuesta inicial cuando aplica. El resultado neto resta tu costo. Cada resultado se sortea en tu dispositivo. Sin dinero ni premios reales. Sin bono activo: solo créditos virtuales, sin compras ni retiros.'],
    'No settled rounds yet': ['Aucune manche réglée', 'Sin rondas liquidadas'],
    'Finish the round before switching games.': ['Terminez la manche avant de changer de jeu.', 'Termina la ronda antes de cambiar de juego.'],
    'Retry': ['Réessayer', 'Reintentar'],
    'Festival club': ['Club festival', 'Club festival'],
    'Festival wheel': ['Roue festival', 'Rueda festival'],
    'Missions & free pass': ['Missions et pass gratuit', 'Misiones y pase gratis'],
    'Open bonus wheel': ['Ouvrir la roue bonus', 'Abrir rueda bonus'],
    'Free festival pass active': ['Pass festival gratuit actif', 'Pase festival gratis activo'],
    'Ticket': ['Ticket', 'Ticket'],
    '20 credits': ['20 crédits', '20 créditos'],
    '2 for 40': ['2 pour 40', '2 por 40'],
    'Eight equally likely sectors. All amounts are free credits with no cash value.':
      ['Huit secteurs également probables. Tous les montants sont des crédits gratuits sans valeur monétaire.',
       'Ocho sectores igualmente probables. Todos los importes son créditos gratis sin valor monetario.'],
    // Signup
    'Create your account': ['Créez votre compte', 'Crea tu cuenta'],
    'Full name': ['Nom complet', 'Nombre completo'], 'Email address': ['Adresse courriel', 'Correo electrónico'],
    'Phone number': ['Numéro de téléphone', 'Número de teléfono'],
    '← Back': ['← Retour', '← Volver'],
    'No active bonus · Virtual credits only · No purchases or withdrawals':
      ['Aucun bonus actif · Crédits virtuels seulement · Aucun achat ni retrait',
       'Sin bono activo · Solo créditos virtuales · Sin compras ni retiros'],
    'Registration is currently unavailable. No account has been created. Please do not enter personal information.':
      ['L’inscription est présentement indisponible. Aucun compte n’a été créé. N’entrez aucun renseignement personnel.',
       'El registro no está disponible actualmente. No se ha creado ninguna cuenta. No ingreses información personal.'],
    'Responsible gambling resources / Ressources de jeu responsable':
      ['Ressources de jeu responsable (Québec, 18+)', 'Recursos de juego responsable (Quebec, 18+)']
  };
  var P = [
    [/^Hand (\d+)$/, 'Main $1', 'Mano $1'],
    [/^Seat (\d+)$/, 'Siège $1', 'Asiento $1'],
    [/^(\d+) min · (\d+) rounds? · Free play$/, '$1 min · $2 manches · Jeu gratuit', '$1 min · $2 rondas · Juego gratis'],
    [/^Break · (\d+) min left$/, 'Pause · $1 min restantes', 'Pausa · quedan $1 min'],
    [/^Wheel · (\d+)$/, 'Roue · $1', 'Rueda · $1'],
    [/^Cup · (\d+)\/5$/, 'Coupe · $1/5', 'Copa · $1/5'],
    [/^Use 1 ticket · (\d+) left$/, 'Utiliser 1 ticket · $1 restants', 'Usar 1 ticket · quedan $1'],
    [/^Spin for (\d+) free credits$/, 'Tourner pour $1 crédits gratuits', 'Girar por $1 créditos gratis'],
    [/^1 in 8 for the local jackpot · (.+) credits$/, '1 sur 8 pour le jackpot local · $1 crédits', '1 de 8 para el jackpot local · $1 créditos'],
    [/^Credit wheel · RTP 95% · (.+)$/, 'Roue crédits · RTP 95 % · $1', 'Rueda de créditos · RTP 95 % · $1'],
    [/^Round in progress · (.+) credits in play$/, 'Manche en cours · $1 crédits en jeu', 'Ronda en curso · $1 créditos en juego'],
    [/^(.+) wagered · (.+) returned$/, '$1 misés · $2 retournés', '$1 apostados · $2 devueltos'],
    [/^Pair · (\d+):1$/, 'Paire · $1:1', 'Par · $1:1']
  ];
  function tr(text) {
    if (lang === 'en' || !text) return text;
    var i = lang === 'fr' ? 0 : 1, key = text.trim();
    if (D[key]) return text.replace(key, D[key][i]);
    for (var j = 0; j < P.length; j++) if (P[j][0].test(key)) return text.replace(key, key.replace(P[j][0], P[j][i + 1]));
    return text;
  }
  window.C4T = tr;
  function walk(root) {
    if (lang === 'en' || !root) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      if (n.parentNode && /^(SCRIPT|STYLE)$/.test(n.parentNode.nodeName)) continue;
      var v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v;
    }
    root.querySelectorAll && root.querySelectorAll('[placeholder],[title],[aria-label]').forEach(function (e) {
      ['placeholder', 'title', 'aria-label'].forEach(function (a) {
        if (e.hasAttribute(a)) e.setAttribute(a, tr(e.getAttribute(a)));
      });
    });
  }
  function selector() {
    if (document.getElementById('c4lang')) return;
    var box = document.createElement('div');
    box.id = 'c4lang'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Langue / Language / Idioma');
    box.style.cssText = 'display:inline-flex;gap:2px;align-items:center;margin:0 6px';
    ['fr', 'en', 'es'].forEach(function (l) {
      var b = document.createElement('button');
      b.type = 'button'; b.textContent = l.toUpperCase(); b.lang = l;
      b.setAttribute('aria-pressed', String(l === lang));
      b.style.cssText = 'padding:6px 9px;border-radius:999px;border:1px solid currentColor;background:' +
        (l === lang ? 'rgba(233,182,76,.9);color:#141c2e' : 'transparent') + ';font-weight:800;cursor:pointer';
      b.onclick = function () { try { localStorage.setItem('c4lang', l); } catch (e) {} location.reload(); };
      box.appendChild(b);
    });
    var host = document.querySelector('.utilities') || document.querySelector('.nav-cta') ||
      document.querySelector('.lang-switch') || document.querySelector('header') || document.body;
    if (host === document.body) { box.style.position = 'fixed'; box.style.top = '8px'; box.style.right = '8px'; box.style.zIndex = '9999'; }
    host.appendChild(box);
  }
  function init() {
    selector(); walk(document.body);
    if (lang !== 'en' && window.MutationObserver) {
      var busy = false;
      new MutationObserver(function () {
        if (busy) return; busy = true;
        requestAnimationFrame(function () { walk(document.body); busy = false; });
      }).observe(document.body, { childList: true, subtree: true, characterData: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
