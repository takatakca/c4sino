/* C4SINO · original free-play card tables. All prices are multiples of the selected credit stake. */
(function (A) {
  'use strict';
  const suits = ['spades', 'hearts', 'clubs', 'diamonds'];
  const rank = card => card % 13 + 2;
  const suit = card => Math.floor(card / 13);
  const face = value => ({11:'J', 12:'Q', 13:'K', 14:'A'}[value] || String(value));
  const red = card => suit(card) % 2;
  const isBJ = game => game.type === 'blackjack';
  const shoe = (decks, rand) => {
    const cards = Array.from({length:52 * decks}, (_, i) => i % 52);
    return () => cards.splice(rand(cards.length), 1)[0];
  };
  const sum = cards => {
    let total = 0, ace = false;
    for (const c of cards) {
      ace ||= rank(c) === 14;
      total += rank(c) === 14 ? 1 : Math.min(rank(c), 10);
    }
    const soft = ace && total <= 11;
    return {value:total + (soft ? 10 : 0), soft};
  };
  const pairBonus = ([a,b]) => rank(a) !== rank(b) ? 0 : a === b ? 26 : red(a) === red(b) ? 13 : 7;
  const tenValue = card => Math.min(rank(card),10) === 10 && rank(card) !== 14;
  const canSplit = hand => hand.length === 2 && (rank(hand[0]) === rank(hand[1]) || (tenValue(hand[0]) && tenValue(hand[1])));

  // Browser and offline RTP verifier use the same action list and settlement engine.
  // Values are in units of the opening stake. Unused reserves never enter the RTP denominator.
  function blackjack(v,draw,pairs=false) {
    const player = [draw()], dealer = [draw()];
    player.push(draw()); dealer.push(draw());
    const hands=[player], paidPair=v===4 && pairs, exposure=v===3;
    const state={dealer,hands,current:0,doubled:false,insured:false,actions:[],result:null};
    const initial=sum(player).value===21, houseNatural=sum(dealer).value===21;
    const charlie=h=>v===0 && h.length===5 && sum(h).value<=21;
    function finish(reason) {
      const surrendered=reason==='Surrender';
      if (!initial && !houseNatural && !surrendered && hands.some(h=>!charlie(h) && sum(h).value<=21)) {
        while (true) {
          const house=sum(dealer);
          if (house.value>17 || house.value===17 && !(exposure && house.soft)) break;
          dealer.push(draw());
        }
      }
      const d=sum(dealer).value, cost=state.doubled ? 2 : 1;
      const pair=paidPair ? pairBonus(player) : 0;
      const wager=cost*hands.length + Number(paidPair) + (state.insured ? .5 : 0);
      let payout=pair + (state.insured && houseNatural ? 1.5 : 0);
      const results=hands.map(h=>{
        const n=sum(h).value;
        if(surrendered){payout+=.5;return 'Surrender';}
        if(n>21) return 'Bust';
        if(initial && !houseNatural){payout+=exposure ? 2 : 2.5;return 'Blackjack';}
        if(charlie(h)){payout+=cost*2;return 'Five-card Charlie';}
        if(n===d && (!exposure || houseNatural)){payout+=cost;return 'Push';}
        if(n>d || d>21){payout+=cost*2;return d>21 ? 'Dealer bust' : 'Win';}
        return houseNatural ? 'Dealer blackjack' : 'Dealer wins';
      });
      let message=results.join(' / ');
      if(state.insured) message+=initial ? ' · Even money' : houseNatural ? ' · Insurance pays 2:1' : ' · Insurance lost';
      if(paidPair) message+=pair ? ' · Pair pays '+(pair-1)+':1' : ' · No pair';
      state.actions=[];
      state.result={wager,payout,message,results};
    }
    function options() {
      const hand=hands[state.current], opening=hands.length===1 && hand.length===2;
      state.actions=['Hit','Stand'];
      if(opening && v!==2) state.actions.push('Double');
      if(opening && v!==2 && canSplit(hand)) state.actions.push('Split');
      if(opening && (v===0 || v===4)) state.actions.push('Surrender');
    }
    function peek() {
      if (initial || houseNatural) finish();
      else options();
    }
    function advance() {
      while(state.current<hands.length && sum(hands[state.current]).value>=21) state.current++;
      if(state.current===hands.length) finish();
      else options();
    }
    state.act=action=>{
      if(!state.actions.includes(action)) throw new Error('Action unavailable');
      if(action==='Insurance' || action==='Even money' || action==='No insurance') {
        state.insured=action!=='No insurance';
        return peek();
      }
      const hand=hands[state.current];
      if(action==='Surrender') return finish(action);
      if(action==='Split') {
        hands.splice(0,1,[hand[0],draw()],[hand[1],draw()]);
        if(rank(hand[0])===14) return finish();
        return advance();
      }
      if(action==='Hit' || action==='Double') {
        state.doubled=action==='Double';
        hand.push(draw());
        if(!state.doubled && v!==2 && sum(hand).value<21 && !charlie(hand)) return options();
      }
      state.current++;
      advance();
    };
    // The choice is offered on every dealer ace before the hidden card is checked.
    if((v<2 || v===4) && rank(dealer[0])===14) state.actions=['No insurance',initial ? 'Even money' : 'Insurance'];
    else peek();
    return state;
  }

  // Compare lexicographically, never using suit to break ties. An ace plays low only in A23 or A2345.
  const five = ['High card','Pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush','Royal flush'];
  const three = ['High card','Pair','Flush','Straight','Three of a kind','Straight flush'];
  function poker(cards) {
    const short = cards.length === 3;
    const values = cards.map(rank).sort((a,b) => b-a);
    const groups = [...new Set(values)].map(v => [values.filter(x => x === v).length,v])
      .sort(([a,x],[b,y]) => b-a || y-x);
    const flush = cards.every(c => suit(c) === suit(cards[0]));
    const wheel = values[0] === 14 && values[1] === cards.length && values.at(-1) === 2;
    const straight = values.length === groups.length && (wheel || values[0]-values.at(-1) === values.length-1);
    const n = groups[0][0], pair = groups[1]?.[0] === 2;
    let category;
    if (short) category = straight && flush ? 5 : n === 3 ? 4 : straight ? 3 : flush ? 2 : n === 2 ? 1 : 0;
    else category = straight && flush ? (values[0] === 14 && !wheel ? 9 : 8)
      : n === 4 ? 7 : n === 3 && pair ? 6 : flush ? 5 : straight ? 4 : n === 3 ? 3 : pair ? 2 : n === 2 ? 1 : 0;
    const order = straight ? [wheel ? cards.length : values[0]] : groups.map(g => g[1]);
    const label = (short ? three : five)[category];
    return {category, order, label:category === 0 ? face(order[0]) + ' high' : label};
  }
  function compare(p,d) {
    const a = [p.category,...p.order], b = [d.category,...d.order];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return Math.sign(a[i]-b[i]);
    return 0;
  }
  const drawPays = [0,1,2,3,4,6,9,25,50,800];
  function videoReturn(p) {
    return p.category === 1 && p.order[0] < 11 ? 0 : drawPays[p.category];
  }
  function combination(p) {
    const [a,b]=p.order;
    const plural=n=>['','','twos','threes','fours','fives','sixes','sevens','eights','nines','tens','jacks','queens','kings','aces'][n];
    switch (p.label) {
      case 'Pair': return 'Pair of '+plural(a);
      case 'Two pair': return 'Two pair, '+plural(a)+' and '+plural(b);
      case 'Three of a kind': return 'Three '+plural(a);
      case 'Four of a kind': return 'Four '+plural(a);
      case 'Full house': return plural(a)+' full of '+plural(b);
      case 'Flush': case 'Straight': case 'Straight flush': return p.label+', '+face(a)+' high';
      default: return p.label;
    }
  }
  function studReturn(p,d,short) {
    const qualifies = d.category > 0 || (short ? d.order[0] >= 12 : d.order[0] === 14 && d.order[1] === 13);
    const bonus = short ? [0,0,0,1,4,5][p.category] : 0;
    const play = short ? 1 : 2;
    const odds = short ? 1 : [1,1,2,3,4,5,7,20,50,100][p.category];
    const result = compare(p,d);
    const gross = !qualifies ? play + 2 : !result ? play + 1 : result < 0 ? 0 : 2 + play * (odds + 1);
    const msg = !qualifies ? 'Dealer does not qualify' : !result ? 'Push' : result > 0 ? 'You win' : 'Dealer wins';
    return {gross:gross+bonus, msg:msg+(bonus ? ' · Bonus +' + bonus + '×' : '')};
  }
  const dragonValue = card => rank(card) === 14 ? 1 : rank(card);
  const baccaratSum = cards => cards.reduce((s,c) => s + Math.min(10,dragonValue(c)), 0) % 10;
  function bankerDraws(total, third) {
    if (third == null) return total <= 5;
    return total <= 2 || (total === 3 && third !== 8) || (total === 4 && third >= 2 && third <= 7)
      || (total === 5 && third >= 4 && third <= 7) || (total === 6 && (third === 6 || third === 7));
  }
  function baccarat(draw) {
    const p = [draw()], d = [draw()];
    p.push(draw()); d.push(draw());
    if (Math.max(baccaratSum(p),baccaratSum(d)) < 8) {
      if (baccaratSum(p) < 6) p.push(draw());
      if (bankerDraws(baccaratSum(d),p.length === 3 ? baccaratSum([p[2]]) : null)) d.push(draw());
    }
    return [p,d];
  }
  // Dragon Tiger standard paytable: sides 1:1 (half back on tie), Tie 11:1,
  // Suited Tie (same rank and suit) 50:1. Baccarat Tie stays 8:1.
  const duelGross = (dragon, choice, winner, suited = false) =>
    choice === 3 ? (winner === 2 && suited ? 51 : 0)
    : winner === 2 ? (choice === 2 ? (dragon ? 12 : 9) : dragon ? 0.5 : 1)
    : winner === choice ? (!dragon && choice === 1 ? 1.95 : 2) : 0;
  // Three Card Poker Pair Plus standard paytable (gross, stake included):
  // pair 2, flush 5, straight 7, trips 31, straight flush 41. Exact RTP
  // 21,588 / 22,100 = 97.68% over all three-card hands.
  const pairPlusGross = hand => { const c = poker(hand).category;
    return [0,2,5,7,31,41][c]; };

  // Classic with several seats. Every seat draws from the same shoe, and
  // insurance decisions for all seats finish before the dealer checks the hole.
  function classicTable(count,draw) {
    const hands=Array.from({length:count},(_,seat)=>({
      seat, cards:[draw()], split:'', insured:false, cost:1, natural:false, done:false
    }));
    const dealer=[draw()];
    for(const h of hands) {
      h.cards.push(draw());
      h.natural=sum(h.cards).value===21;
    }
    dealer.push(draw());
    const dealerBJ=sum(dealer).value===21;
    const t={hands,dealer,seat:0,actions:[],phase:'insurance',result:null};
    t.wager=()=>hands.reduce((n,h)=>n+h.cost+(h.insured?.5:0),0);
    function conclude(){
      if(!dealerBJ && hands.some(h=>!h.natural && sum(h.cards).value<=21)){
        while(sum(dealer).value<17)dealer.push(draw());
      }
      const d=sum(dealer).value;
      let payout=0;
      for(const h of hands) {
        const n=sum(h.cards).value;
        let gross=0;
        if(h.natural && !dealerBJ){gross=2.5;h.result='Blackjack';}
        else if(h.natural){gross=1;h.result='Push';}
        else if(dealerBJ){h.result='Dealer BJ';}
        else if(n>21){h.result='Bust';}
        else if(d>21 || n>d){gross=2*h.cost;h.result='Win';}
        else if(n===d){gross=h.cost;h.result='Push';}
        else h.result='Loss';
        h.paid=gross+(h.insured && dealerBJ ? 1.5:0);
        h.net=h.paid-h.cost-(h.insured?.5:0);
        payout+=h.paid;
      }
      t.actions=[];
      t.phase='done';
      t.result={payout,wager:t.wager(),dealerBJ};
    }
    function proceed(){
      while(t.seat<hands.length){
        const h=hands[t.seat];
        if(h.cards.length===1)h.cards.push(draw());
        if(h.natural || h.done || sum(h.cards).value>=21){
          h.done=true;t.seat++;continue;
        }
        t.actions=['Hit','Stand'];
        if(!h.split && h.cards.length===2){
          t.actions.push('Double');
          if(canSplit(h.cards))t.actions.push('Split');
        }
        return;
      }
      conclude();
    }
    function insuranceOrPlay(){
      if(rank(dealer[0])===14 && t.seat<count){
        t.actions=['No insurance',hands[t.seat].natural?'Even money':'Insurance'];
        return;
      }
      t.seat=0;t.phase='play';
      if(dealerBJ)conclude();
      else proceed();
    }
    t.act=choice=>{
      if(!t.actions.includes(choice))throw new Error('Action unavailable');
      const h=hands[t.seat];
      if(t.phase==='insurance'){
        h.insured=choice!=='No insurance';t.seat++;
        insuranceOrPlay();return;
      }
      if(choice==='Split'){
        h.split='A';
        const second={seat:h.seat,cards:[h.cards.pop()],split:'B',cost:1,insured:false,natural:false,done:false};
        hands.splice(t.seat+1,0,second);
        h.cards.push(draw());
        if(rank(h.cards[0])===14){
          second.cards.push(draw());
          h.done=second.done=true;
        }
      }else{
        if(choice==='Double')h.cost=2;
        if(choice!=='Stand')h.cards.push(draw());
        if(choice!=='Hit')h.done=true;
      }
      proceed();
    };
    insuranceOrPlay();
    return t;
  }

  // FR/EN/ES (loi Matt) : langue choisie par js/i18n.js, défaut EN hors navigateur.
  const lang = () => (typeof window !== 'undefined' && window.C4LANG) || 'en';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  const malfunction = () => pick(
    'Any malfunction voids the round and its virtual-credit payouts. An unresolved interrupted round forfeits the committed stake; unused reserves are released and finished draws are saved. Free play, 18+ in Québec: virtual credits only, no active bonus, no purchases or withdrawals.',
    'Toute défectuosité annule la manche et ses paiements en crédits virtuels. Une manche interrompue non résolue perd la mise engagée; les réserves inutilisées sont libérées et les tirages terminés sont enregistrés. Jeu gratuit, 18 ans et plus au Québec : crédits virtuels seulement, aucun bonus actif, aucun achat ni retrait.',
    'Cualquier mal funcionamiento anula la ronda y sus pagos en créditos virtuales. Una ronda interrumpida sin resolver pierde la apuesta comprometida; las reservas no usadas se liberan y los sorteos terminados se guardan. Juego gratis, 18 años o más en Quebec: solo créditos virtuales, sin bono activo, sin compras ni retiros.');
  function bjRules(v) {
    const basic = pick(
      'Aim for 21 without going over. A bust loses immediately. The dealer draws below 17. A dealer bust pays all surviving hands. Aces count 1 or 11, face cards 10. Hit draws a card. Stand ends your hand. A regular win returns 2× your stake including the stake. ',
      'Visez 21 sans dépasser. Dépasser perd immédiatement. Le croupier tire sous 17. Un croupier qui dépasse paie toutes les mains restantes. Les as valent 1 ou 11, les figures 10. Tirer = une carte. Rester = fin de la main. Un gain régulier retourne 2× la mise, mise incluse. ',
      'Busca 21 sin pasarte. Pasarse pierde de inmediato. El crupier pide por debajo de 17. Si el crupier se pasa, paga todas las manos restantes. Los ases valen 1 u 11, las figuras 10. Pedir = una carta. Plantarse = fin de la mano. Una ganancia regular devuelve 2× la apuesta, apuesta incluida. ');
    const common = pick(
      'Dealer stands on all 17s. Ties push. An initial ace and ten-value card beats a drawn 21 and pays 3:2. ',
      'Le croupier reste sur tous les 17. Égalité = mise rendue. As + carte de valeur 10 initial bat un 21 tiré et paie 3:2. ',
      'El crupier se planta en todos los 17. Empate = apuesta devuelta. As + carta de valor 10 inicial vence un 21 robado y paga 3:2. ');
    const dbl = pick(
      'Double on your first two cards to use the second stake and take exactly one more card. Unused reserves are returned. ',
      'Doubler sur vos deux premières cartes utilise la deuxième mise et donne exactement une carte de plus. Les réserves inutilisées sont rendues. ',
      'Doblar con tus dos primeras cartas usa la segunda apuesta y da exactamente una carta más. Las reservas no usadas se devuelven. ');
    const split = pick(
      'You may instead split once for the second stake: split equal pairs AND any two 10-value cards (10/J/Q/K) — for example K-Q can split. No doubling after a split. Split aces get one card each. Split 21 pays as a regular win. ',
      'Vous pouvez plutôt séparer (split) une fois pour la deuxième mise : paires égales ET deux cartes de valeur 10 (10/J/Q/K) — par exemple K-Q peut séparer. Aucun double après un split. As séparés : une carte chacun. Un 21 après split paie comme un gain régulier. ',
      'Puedes dividir (split) una vez por la segunda apuesta: pares iguales Y dos cartas de valor 10 (10/J/Q/K) — por ejemplo K-Q puede dividirse. Sin doblar tras dividir. Ases divididos: una carta cada uno. Un 21 tras dividir paga como ganancia regular. ');
    const insurance = pick(
      'Reserve 2.5 stakes for the opening hand, a possible double or split and optional insurance. Against a dealer ace you may insure half a stake before the dealer peeks. Insurance pays 2:1 if the dealer has blackjack, otherwise it loses. With a natural this same bet is called Even money and guarantees a net one-stake win. Choose No insurance to decline. The dealer checks any ace or ten-value upcard before other decisions. Dealer blackjack beats every hand except another natural, which pushes. ',
      'Réserve de 2,5 mises : main initiale, double ou split possible et assurance facultative. Contre un as du croupier, assurez une demi-mise avant sa vérification. L’assurance paie 2:1 si le croupier a blackjack, sinon elle perd. Avec un naturel, ce pari s’appelle argent égal et garantit un gain net d’une mise. Choisissez « Sans assurance » pour refuser. Le croupier vérifie as ou valeur 10 visible avant les autres décisions. Son blackjack bat tout sauf un autre naturel (égalité). ',
      'Reserva de 2,5 apuestas: mano inicial, posible doble o split y seguro opcional. Contra un as del crupier, asegura media apuesta antes de su comprobación. El seguro paga 2:1 si el crupier tiene blackjack; si no, pierde. Con un natural, esta apuesta se llama dinero parejo y garantiza una ganancia neta de una apuesta. Elige «Sin seguro» para rechazar. El crupier comprueba as o valor 10 visible antes de las demás decisiones. Su blackjack vence todo salvo otro natural (empate). ');
    const texts = [
      common + '\n\n' + insurance + '\n\n' + dbl + split + pick(
        'VIP allows late surrender of an unsplit opening hand for half the active stake. Five cards totaling 21 or less win automatically after the natural check.',
        'VIP permet l’abandon tardif d’une main initiale non séparée pour la moitié de la mise active. Cinq cartes totalisant 21 ou moins gagnent automatiquement après la vérification du naturel.',
        'VIP permite rendirse tarde con una mano inicial sin dividir por la mitad de la apuesta activa. Cinco cartas que sumen 21 o menos ganan automáticamente tras la comprobación del natural.'),
      common + '\n\n' + pick(
        'Choose one, two or three seats before the deal. Every seat uses your selected stake, shares one shuffled deck and faces the same dealer. Decide on insurance for each seat before the dealer checks. Play seats from left to right, completing both split hands before advancing. Each seat can double or split independently, including any two 10-value cards (10/J/Q/K). No surrender in Classic. One combined ledger entry shows the final result of all seats. The reference RTP below covers the single-seat strategy only.',
        'Choisissez un, deux ou trois sièges avant la donne. Chaque siège utilise votre mise, partage un jeu mélangé et affronte le même croupier. Décidez l’assurance de chaque siège avant sa vérification. Jouez de gauche à droite, en finissant les deux mains séparées avant d’avancer. Chaque siège peut doubler ou séparer indépendamment, y compris deux cartes de valeur 10 (10/J/Q/K). Aucun abandon en Classic. Une seule entrée d’historique combine tous les sièges. Le RTP de référence ci-dessous couvre la stratégie à un siège seulement.',
        'Elige uno, dos o tres asientos antes de repartir. Cada asiento usa tu apuesta, comparte una baraja mezclada y enfrenta al mismo crupier. Decide el seguro de cada asiento antes de su comprobación. Juega de izquierda a derecha, terminando ambas manos divididas antes de avanzar. Cada asiento puede doblar o dividir de forma independiente, incluidas dos cartas de valor 10 (10/J/Q/K). Sin rendirse en Classic. Una sola entrada del historial combina todos los asientos. El RTP de referencia cubre solo la estrategia de un asiento.')
        + '\n\n' + insurance + '\n\n' + dbl + split,
      common + pick(
        'Speed uses one stake. One decision only: Hit once or Stand. No double, no split, no surrender and no insurance. After your third card the dealer plays automatically. No decision timer. Disclaimer: this is a one-decision variant, not standard Speed Blackjack (which keeps all decisions under a timer); its reference RTP is about 95.50%, well below Classic.',
        'Speed utilise une mise. Une seule décision : tirer une fois ou rester. Aucun double, aucun split, aucun abandon, aucune assurance. Après votre troisième carte, le croupier joue automatiquement. Aucun minuteur. Avertissement : variante à une décision, pas le Speed Blackjack standard (toutes les décisions sous minuteur); RTP de référence ≈95,50 %, bien sous Classic.',
        'Speed usa una apuesta. Una sola decisión: pedir una vez o plantarse. Sin doblar, sin dividir, sin rendirse y sin seguro. Tras tu tercera carta, el crupier juega automáticamente. Sin temporizador. Aviso: variante de una decisión, no el Speed Blackjack estándar (todas las decisiones con temporizador); RTP de referencia ≈95,50 %, muy por debajo de Classic.'),
      pick(
        'Two stakes are reserved. Both dealer cards are exposed. The dealer hits soft 17 and wins all ties except matching naturals, which push. A natural pays even money (1:1). No surrender and no insurance (both dealer cards are known). ',
        'Deux mises réservées. Les deux cartes du croupier sont exposées. Il tire sur 17 souple et gagne toutes les égalités sauf naturels identiques (mise rendue). Un naturel paie argent égal (1:1). Aucun abandon ni assurance (les deux cartes du croupier sont connues). ',
        'Dos apuestas reservadas. Ambas cartas del crupier están expuestas. Pide con 17 suave y gana todos los empates salvo naturales iguales (apuesta devuelta). Un natural paga dinero parejo (1:1). Sin rendirse ni seguro (ambas cartas del crupier son conocidas). ')
        + dbl + split,
      common + '\n\n' + insurance + '\n\n' + dbl + split + pick(
        'Perfect Pairs main hand is a full blackjack hand: Hit, Stand, Double, Split (pairs and any two 10-value cards 10/J/Q/K), late Surrender and Insurance are all offered. Reserve is 2.5 stakes without the side bet and 3.5 stakes with it (split + side bet + insurance). Optional Pairs costs a second stake and pays on the opening two cards alone: mixed pair (opposite colours) 6:1, coloured pair (same colour) 12:1, perfect pair (identical suit) 25:1. The side bet settles even if the main hand loses or surrenders.',
        'La main principale Perfect Pairs est un blackjack complet : tirer, rester, doubler, séparer (paires et deux cartes de valeur 10 10/J/Q/K), abandon tardif et assurance sont tous offerts. Réserve : 2,5 mises sans le pari annexe, 3,5 mises avec (split + pari annexe + assurance). Le pari Paires facultatif coûte une deuxième mise et paie sur les deux premières cartes seulement : paire mixte (couleurs opposées) 6:1, paire colorée (même couleur) 12:1, paire parfaite (même enseigne) 25:1. Le pari annexe se règle même si la main principale perd ou abandonne.',
        'La mano principal de Perfect Pairs es un blackjack completo: pedir, plantarse, doblar, dividir (pares y dos cartas de valor 10 10/J/Q/K), rendirse tarde y seguro están disponibles. Reserva: 2,5 apuestas sin la apuesta lateral y 3,5 con ella (split + lateral + seguro). La apuesta Pares opcional cuesta una segunda apuesta y paga solo con las dos primeras cartas: par mixto (colores opuestos) 6:1, par de color (mismo color) 12:1, par perfecto (mismo palo) 25:1. La apuesta lateral se liquida aunque la mano principal pierda o se rinda.')
    ];
    return basic + texts[v];
  }
  // Tables rules FR/EN/ES (résidu chantiers 1-4 fermé pour les tables).
  function tableRules(v) {
    const texts = [
      pick('Choose Player (1:1), Banker (0.95:1 after commission), or Tie (8:1). A tie returns either main stake. Aces count 1, tens and pictures 0. Only the last digit counts. An opening 8 or 9 ends the draw. Player draws on 0–5. If Player stands, Banker draws on 0–5. Otherwise Banker draws on 0–2, on 3 except against an 8, on 4 against 2–7, on 5 against 4–7, and on 6 against 6–7. Closest to 9 wins.',
        'Choisissez Joueur (1:1), Banquier (0,95:1 après commission) ou Égalité (8:1). Une égalité rend la mise principale. As = 1, dix et figures = 0. Seul le dernier chiffre compte. Un 8 ou 9 initial termine le tirage. Joueur tire sur 0–5. Si Joueur reste, Banquier tire sur 0–5. Sinon Banquier tire sur 0–2, sur 3 sauf contre un 8, sur 4 contre 2–7, sur 5 contre 4–7 et sur 6 contre 6–7. Le plus près de 9 gagne.',
        'Elige Jugador (1:1), Banca (0,95:1 tras comisión) o Empate (8:1). Un empate devuelve la apuesta principal. Ases = 1, dieces y figuras = 0. Solo cuenta el último dígito. Un 8 o 9 inicial termina el sorteo. Jugador pide con 0–5. Si Jugador se planta, Banca pide con 0–5. Si no, Banca pide con 0–2, con 3 salvo contra un 8, con 4 contra 2–7, con 5 contra 4–7 y con 6 contra 6–7. Gana el más cercano a 9.'),
      pick('Choose Dragon or Tiger (1:1), Tie (11:1), or Suited Tie (50:1, same rank and suit). Each side gets one card from eight decks. Highest rank wins. Aces are low, kings high. Suits have no value except for Suited Tie. A tie returns half a Dragon or Tiger stake. Exact RTP: sides 96.27%, Tie 89.64% (12×31/415), Suited Tie 86.02% (51×7/415).',
        'Choisissez Dragon ou Tigre (1:1), Égalité (11:1) ou Égalité assortie (50:1, même rang et même enseigne). Chaque côté reçoit une carte de huit jeux. Le rang le plus haut gagne. As bas, roi haut. Les enseignes ne comptent que pour l’égalité assortie. Une égalité rend la moitié d’une mise Dragon/Tigre. RTP exact : côtés 96,27 %, Égalité 89,64 % (12×31/415), Égalité assortie 86,02 % (51×7/415).',
        'Elige Dragón o Tigre (1:1), Empate (11:1) o Empate del mismo palo (50:1, mismo rango y palo). Cada lado recibe una carta de ocho barajas. Gana el rango más alto. As bajo, rey alto. Los palos solo cuentan para el empate del mismo palo. Un empate devuelve la mitad de una apuesta Dragón/Tigre. RTP exacto: lados 96,27 %, Empate 89,64 % (12×31/415), Empate del mismo palo 86,02 % (51×7/415).'),
      pick('Jacks or Better video poker. Tap any cards to hold them and draw once to replace the others. No dealer. Total returns including stake, per credit played — jacks or better 1, two pair 2, three of a kind 3, straight 4, flush 6, full house 9, four of a kind 25, straight flush 50, royal flush 800. All other hands return zero.',
        'Vidéo poker Jacks or Better (valets ou mieux). Touchez les cartes à garder, puis tirez une fois pour remplacer les autres. Aucun croupier. Retours totaux mise incluse, par crédit joué — paire de valets ou mieux 1, deux paires 2, brelan 3, suite 4, couleur 6, main pleine 9, carré 25, quinte flush 50, quinte royale 800. Toute autre main retourne zéro.',
        'Video póker Jacks or Better (jotas o mejor). Toca las cartas a guardar y roba una vez para reemplazar las demás. Sin crupier. Retornos totales con apuesta incluida, por crédito jugado — pareja de jotas o mejor 1, doble pareja 2, trío 3, escalera 4, color 6, full 9, póker 25, escalera de color 50, escalera real 800. Cualquier otra mano devuelve cero.'),
      pick('Two stakes are reserved, three with Pair Plus. Fold to forfeit the ante and recover the rest, or Play to use the second stake. Dealer needs queen high or better. Otherwise the ante pays 1:1 and Play is returned. Win both at 1:1 or push ties. On Play, a straight adds 1×, trips 4× and a straight flush 5× regardless of dealer. Optional Pair Plus costs one extra stake and pays on your three cards alone, even if you fold: pair 1:1, flush 4:1, straight 6:1, trips 30:1, straight flush 40:1. Pair Plus exact RTP 97.68% (21,588/22,100). Hand order, low to high — high card, pair, flush, straight, trips, straight flush.',
        'Deux mises réservées, trois avec Pair Plus. Passer perd l’ante et récupère le reste; Jouer utilise la deuxième mise. Le croupier doit avoir dame haute ou mieux, sinon l’ante paie 1:1 et Jouer est rendu. Gagnez les deux à 1:1, égalité = mise rendue. En jouant, suite +1×, brelan +4×, quinte flush +5× peu importe le croupier. Pair Plus facultatif coûte une mise de plus et paie sur vos trois cartes seulement, même si vous passez : paire 1:1, couleur 4:1, suite 6:1, brelan 30:1, quinte flush 40:1. RTP exact Pair Plus 97,68 % (21 588/22 100). Ordre des mains, bas à haut — carte haute, paire, couleur, suite, brelan, quinte flush.',
        'Dos apuestas reservadas, tres con Pair Plus. Retirarse pierde el ante y recupera el resto; Jugar usa la segunda apuesta. El crupier necesita dama alta o mejor; si no, el ante paga 1:1 y Jugar se devuelve. Gana ambas a 1:1, empate = apuesta devuelta. Al jugar, escalera +1×, trío +4×, escalera de color +5× sin importar el crupier. Pair Plus opcional cuesta una apuesta extra y paga solo con tus tres cartas, incluso si te retiras: pareja 1:1, color 4:1, escalera 6:1, trío 30:1, escalera de color 40:1. RTP exacto Pair Plus 97,68 % (21.588/22.100). Orden de manos, bajo a alto — carta alta, pareja, color, escalera, trío, escalera de color.'),
      pick('Three stakes are reserved. See one dealer card before folding (lose the ante only) or raising with the other two stakes. Dealer needs ace-king high or better. Otherwise the ante pays 1:1 and the raise returns. Ties push. A winning ante pays 1:1. Winning raise odds — high card or pair 1:1, two pair 2:1, trips 3:1, straight 4:1, flush 5:1, full house 7:1, quads 20:1, straight flush 50:1, royal flush 100:1. There is NO progressive side bet in this version: unlike casino Caribbean Stud, no extra stake buys a progressive jackpot here. The GRAND/MAJOR/MINOR/MINI bar above the game is separate and applies to every game.',
        'Trois mises réservées. Voyez une carte du croupier avant de passer (perte de l’ante seulement) ou de relancer avec les deux autres mises. Le croupier doit avoir as-roi haut ou mieux, sinon l’ante paie 1:1 et la relance est rendue. Égalité = mise rendue. Ante gagnant 1:1. Cotes de relance gagnante — carte haute ou paire 1:1, deux paires 2:1, brelan 3:1, suite 4:1, couleur 5:1, main pleine 7:1, carré 20:1, quinte flush 50:1, quinte royale 100:1. Il n’y a AUCUN pari progressif annexe dans cette version : contrairement au Caribbean Stud de casino, aucune mise extra n’achète de jackpot progressif ici. La barre GRAND/MAJOR/MINOR/MINI au-dessus du jeu est séparée et s’applique à tous les jeux.',
        'Tres apuestas reservadas. Ve una carta del crupier antes de retirarte (pierdes solo el ante) o subir con las otras dos apuestas. El crupier necesita as-rey alto o mejor; si no, el ante paga 1:1 y la subida se devuelve. Empate = apuesta devuelta. Ante ganador 1:1. Cuotas de subida ganadora — carta alta o pareja 1:1, doble pareja 2:1, trío 3:1, escalera 4:1, color 5:1, full 7:1, póker 20:1, escalera de color 50:1, escalera real 100:1. NO hay apuesta lateral progresiva en esta versión: a diferencia del Caribbean Stud de casino, ninguna apuesta extra compra un jackpot progresivo aquí. La barra GRAND/MAJOR/MINOR/MINI sobre el juego es separada y aplica a todos los juegos.')
    ];
    return texts[v];
  }
  // Percent and 95% half-width. DE/PP recalculated 2026-12-22 by 2,000,000-round
  // simulation of the exact reference strategies below (split-10, PP full main,
  // mixed 6:1, DE strategy against the known dealer total). Others: prior run.
  const returns = [
    ['100.54','0.14'],['99.72','0.14'],['95.50','0.14'],['97.48','0.14'],['99.42','0.14'],
    ['98.76','98.94','85.64'],['96.27','96.27','89.64','86.02'],
    ['97.21','0.46'],['98.00','0.14'],['97.36','0.15']
  ];
  const tableIndex=game=>game.variant+(isBJ(game)?0:5);
  function cardRTP(game) {
    const i=tableIndex(game), r=returns[i];
    if(i===5) return r[0]+'% Player · '+r[1]+'% Banker · '+r[2]+'% Tie';
    if(i===6) return r[0]+'% sides · '+r[2]+'% Tie · '+r[3]+'% Suited Tie';
    return '≈'+r[0]+'%'+(i===4?pick(' main',' main',' principal'):i===1?pick(' one seat',' un siège',' un asiento'):'')+' · '+pick('strategy','stratégie','estrategia');
  }
  function rtpNotes(game) {
    const i=tableIndex(game), [value,margin]=returns[i];
    if(i===5 || i===6) return pick('Exact RTP, rounded to two decimals — ','RTP exact, arrondi à deux décimales — ','RTP exacto, redondeado a dos decimales — ')+cardRTP(game)+'. '+
      (i===5 ? pick('Calculated over all weighted six-card sequences in eight decks, including early stops.',
          'Calculé sur toutes les séquences pondérées de six cartes en huit jeux, arrêts précoces inclus.',
          'Calculado sobre todas las secuencias ponderadas de seis cartas en ocho barajas, incluidas paradas tempranas.') :
        pick('Of 415 cards left after the first draw, 31 tie it and 7 match rank and suit. Each side wins 192 of 415 deals on average. Tie RTP = 12×31/415 = 89.64%. Suited Tie RTP = 51×7/415 = 86.02%.',
          'Sur 415 cartes restantes après le premier tirage, 31 égalisent et 7 correspondent en rang et enseigne. Chaque côté gagne 192 donnes sur 415 en moyenne. RTP Égalité = 12×31/415 = 89,64 %. RTP Égalité assortie = 51×7/415 = 86,02 %.',
          'De 415 cartas restantes tras el primer sorteo, 31 empatan y 7 coinciden en rango y palo. Cada lado gana 192 de 415 repartos en promedio. RTP Empate = 12×31/415 = 89,64 %. RTP Empate del mismo palo = 51×7/415 = 86,02 %.'));
    const benchmark=pick(
      'Reference RTP ≈ '+value+'% over 2,000,000 shuffled rounds (approximate 95% sampling margin ±'+margin+' percentage points). Total returns divided by credits wagered, excluding unused reserves. Results depend on decisions and vary by session. This benchmark does not guarantee any return.',
      'RTP de référence ≈ '+value+' % sur 2 000 000 de manches mélangées (marge d’échantillonnage 95 % ≈ ±'+margin+' points). Retours totaux divisés par les crédits misés, réserves inutilisées exclues. Les résultats dépendent des décisions et varient par session. Aucun retour n’est garanti.',
      'RTP de referencia ≈ '+value+' % en 2 000 000 de rondas mezcladas (margen de muestreo 95 % ≈ ±'+margin+' puntos). Retornos totales divididos por créditos apostados, excluidas las reservas no usadas. Los resultados dependen de las decisiones y varían por sesión. Ningún retorno está garantizado.');
    const hand=pick(
      'Stand on hard 17+, hard 13–16 against 2–6 or hard 12 against 4–6. Stand on soft 19+, or soft 18 against 2–8. Hit otherwise when permitted.',
      'Restez sur 17 dur et plus, 13–16 dur contre 2–6 ou 12 dur contre 4–6. Restez sur 19 souple et plus, ou 18 souple contre 2–8. Tirez sinon quand permis.',
      'Plántate con 17 duro o más, 13–16 duro contra 2–6 o 12 duro contra 4–6. Plántate con 19 suave o más, o 18 suave contra 2–8. Pide en los demás casos cuando se permita.');
    const double=pick(
      'Double hard 11 against 2–10, hard 10 against 2–9, hard 9 against 3–6 when allowed. ',
      'Doublez 11 dur contre 2–10, 10 dur contre 2–9, 9 dur contre 3–6 quand permis. ',
      'Dobla 11 duro contra 2–10, 10 duro contra 2–9, 9 duro contra 3–6 cuando se permita. ');
    const noTenSplit=pick(
      ' Splitting any two 10-value cards (10/J/Q/K) is allowed, but this reference strategy never splits ten-value cards or fives.',
      ' Séparer deux cartes de valeur 10 (10/J/Q/K) est permis, mais cette stratégie de référence ne sépare jamais les valeurs 10 ni les 5.',
      ' Dividir dos cartas de valor 10 (10/J/Q/K) está permitido, pero esta estrategia de referencia nunca divide valores 10 ni cincos.');
    const strategy=[
      pick('Decline insurance and even money. Split aces and eights. Surrender hard 16 against 9, ten-value or ace when eligible. ',
           'Refusez assurance et argent égal. Séparez as et 8. Abandonnez 16 dur contre 9, valeur 10 ou as quand admissible. ',
           'Rechaza seguro y dinero parejo. Divide ases y ochos. Ríndete con 16 duro contra 9, valor 10 o as cuando sea posible. ')
        +double+hand+noTenSplit+pick(' The five-card bonus gave the simulated player a small advantage.',
           ' Le bonus cinq cartes a donné un petit avantage au joueur simulé.',
           ' El bonus de cinco cartas dio una pequeña ventaja al jugador simulado.'),
      pick('Decline insurance and even money. Split aces and eights. ',
           'Refusez assurance et argent égal. Séparez as et 8. ',
           'Rechaza seguro y dinero parejo. Divide ases y ochos. ')+double+hand+noTenSplit,
      hand+pick(' One hit maximum.',' Une seule carte maximum.',' Una sola carta como máximo.'),
      pick(
        'Play against the known dealer total. Split aces and eights. If the dealer already stands (17 or more, except soft 17), hit until ahead of the known total — ties lose — and double hard 11 against a standing total of 19 or less. If the dealer must draw (16 or less, or soft 17), double hard 9–11, stand on hard 12+ or soft 18+, and hit otherwise.',
        'Jouez contre le total connu du croupier. Séparez as et 8. Si le croupier reste déjà (17 ou plus, sauf 17 souple), tirez jusqu’à dépasser son total connu — les égalités perdent — et doublez 11 dur contre un total fixe de 19 ou moins. Si le croupier doit tirer (16 ou moins, ou 17 souple), doublez 9–11 dur, restez sur 12 dur et plus ou 18 souple et plus, tirez sinon.',
        'Juega contra el total conocido del crupier. Divide ases y ochos. Si el crupier ya se planta (17 o más, salvo 17 suave), pide hasta superar su total conocido — los empates pierden — y dobla 11 duro contra un total fijo de 19 o menos. Si el crupier debe pedir (16 o menos, o 17 suave), dobla 9–11 duro, plántate con 12 duro o más o 18 suave o más, y pide en los demás casos.')
        +noTenSplit,
      pick('Decline insurance and even money. Split aces and eights. Surrender hard 16 against 9, ten-value or ace (not a pair of eights). ',
           'Refusez assurance et argent égal. Séparez as et 8. Abandonnez 16 dur contre 9, valeur 10 ou as (pas une paire de 8). ',
           'Rechaza seguro y dinero parejo. Divide ases y ochos. Ríndete con 16 duro contra 9, valor 10 o as (no con un par de ochos). ')
        +double+hand+noTenSplit+pick(
        ' The optional Pairs side bet (mixed 6:1, coloured 12:1, perfect 25:1) has exact RTP 93.89% (292 ÷ 311). With equal main and side stakes, combined reference RTP is about 96.81%.',
        ' Le pari annexe Paires facultatif (mixte 6:1, colorée 12:1, parfaite 25:1) a un RTP exact de 93,89 % (292 ÷ 311). À mises égales main + annexe, le RTP combiné de référence est d’environ 96,81 %.',
        ' La apuesta lateral Pares opcional (mixto 6:1, color 12:1, perfecto 25:1) tiene RTP exacto 93,89 % (292 ÷ 311). Con apuestas iguales principal + lateral, el RTP combinado de referencia es ≈96,81 %.'),
      null,null,
      pick('Keep a straight or better. Otherwise keep the first available choice in this order — four to a royal, all matching ranks, four to a flush, all jacks or higher. Draw replacements for the rest.',
        'Gardez une suite ou mieux. Sinon gardez le premier choix disponible dans cet ordre — quatre vers une royale, tous les rangs identiques, quatre vers une couleur, tous les valets ou plus. Tirez des remplacements pour le reste.',
        'Guarda una escalera o mejor. Si no, guarda la primera opción disponible en este orden — cuatro hacia una real, todos los rangos iguales, cuatro hacia un color, todas las jotas o más. Roba reemplazos para el resto.'),
      pick('Play a pair or better, or a high card hand of queen-six-four or better. Fold otherwise.',
        'Jouez une paire ou mieux, ou une main haute dame-six-quatre ou mieux. Passez sinon.',
        'Juega un par o mejor, o una mano alta dama-seis-cuatro o mejor. Retírate si no.'),
      pick('Raise with ace-king high or better. Fold otherwise. This comparison ignores the dealer upcard.',
        'Relancez avec as-roi haut ou mieux. Passez sinon. Cette comparaison ignore la carte visible du croupier.',
        'Sube con as-rey alto o mejor. Retírate si no. Esta comparación ignora la carta visible del crupier.')
    ];
    return benchmark+'\n\n'+pick('Reference strategy · ','Stratégie de référence · ','Estrategia de referencia · ')+strategy[i];
  }
  function cardRules(game) {
    const v = game.variant;
    if (!Number.isInteger(v) || v<0 || v>4 || (!isBJ(game) && game.type !== 'tables')) throw new RangeError('Unknown card table');
    const decks = isBJ(game) ? (v === 4 ? 6 : 1) : v <= 1 ? 8 : 1;
    const shuffle = pick(' Fresh shuffle each round ('+decks+(decks>1?' decks).':' deck).'),
      ' Nouveau mélange chaque manche ('+decks+(decks>1?' jeux).':' jeu).'),
      ' Mezcla nueva cada ronda ('+decks+(decks>1?' barajas).':' baraja).'));
    return (isBJ(game) ? bjRules(v) : tableRules(v)).trim() + shuffle + '\n\n' + rtpNotes(game) + '\n\n' + malfunction();
  }

  // Bespoke card engravings. Face and suit data are derived from the local shoe only.
  const shapes = [
    'M0 -12C-4 -6 -10 -4 -10 2A5.6 5.6 0 0 0 -1.4 7Q-1.5 10 -5 12H5Q1.5 10 1.4 7A5.6 5.6 0 0 0 10 2C10 -4 4 -6 0 -12Z',
    'M0 11C-5 6 -11 2 -11 -4C-11 -11 -3 -12 0 -7C3 -12 11 -11 11 -4C11 2 5 6 0 11Z',
    'M-3 -2A5.5 5.5 0 1 1 3 -2A5.8 5.8 0 1 1 1.5 7Q1.5 10 5 12H-5Q-1.5 10 -1.5 7A5.8 5.8 0 1 1 -3 -2Z',
    'M0 -12L9 0 0 12 -9 0Z'
  ];
  const positions = {
    2:[[36,20],[36,80]],3:[[36,20],[36,50],[36,80]],
    4:[[23,20],[49,20],[23,80],[49,80]],
    6:[[23,18],[49,18],[23,50],[49,50],[23,82],[49,82]],
    9:[...[18,39,61,82].flatMap(y => [[23,y],[49,y]]),[36,50]]
  };
  positions[5] = [...positions[4],[36,50]];
  positions[7] = [...positions[6],[36,34]];
  positions[8] = [...positions[7],[36,66]];
  positions[10] = [...positions[9].slice(0,8),[36,28],[36,72]];
  function portrait(r,ink,s) {
    const court=['#153968','#bf2a42','#006654','#94213c'][s];
    const hair=['#753925','#372433','#bf7846','#50261f'][s];
    const gold='#ebba54',line='#231b24';
    const royal=r!==11;
    const crown=royal?
      '<path d="M23 19 18 8 26 12 29 6 34 12 40 6 43 12 51 8 46 19Z" fill="'+gold+'"/>'+
      '<path d="M24 16H45M21 11l4 3 4-5 5 5 5-5 4 5 5-3" fill="none" stroke="#9f532b" stroke-width=".65"/>'+
      '<path d="M31 15l3-2 3 2-3 3Z" fill="'+court+'"/>'+
      [23,28,40,45].map(x=>'<circle cx="'+x+'" cy="15" r=".9" fill="#fff4c6"/>').join(''):
      '<path d="M20 18Q21 10 31 9L46 12 52 16 47 19H24Z" fill="'+court+'"/>'+
      '<path d="M30 16Q29 5 16 7 23 10 15 15 23 13 26 18Z" fill="'+gold+'"/>'+
      '<path d="M20 18L43 15 53 18 29 21Z" fill="'+gold+'"/>';
    const extra=r===13?
      '<path d="M26 25Q30 37 36 34L44 33Q45 41 33 45L25 39Z" fill="'+hair+'"/>'+
      '<path d="M28 33q1 7 6 9M32 35l4 6M37 36l1 3M43 31q-3-4-8 1" fill="none" stroke="#fac074" stroke-width=".7"/>':
      r===12?
      '<path d="M25 21Q16 22 17 42L25 38 31 41 28 23Z" fill="'+gold+'"/>'+
      '<path d="M22 26L19 38M25 28V36M26 29L29 37" fill="none" stroke="#b7692e" stroke-width=".7"/>'+
      '<path d="M27 26Q26 32 24 33l3 2 3-2Z" fill="#fff2c7"/>':
      '<path d="M28 28Q28 34 22 34L28 37 33 34Z" fill="'+hair+'"/>';
    const regalia=r===12?
      '<g transform="translate(50 32)"><path d="M-1 0L3 14" fill="none"/>'+
       [0,72,144,216,288].map(t=>'<ellipse cx="0" cy="-3" rx="2" ry="3.1" transform="rotate('+t+')" fill="#e34356"/>').join('')+
       '<circle r="2.3" fill="#f8d878"/></g>':
      '<path d="M50 46 48 26 50 21 53 26 52 46Z" fill="'+(royal?gold:'#d7e9ee')+'"/>'+
      '<path d="M50 24V40" fill="none" stroke="#797171" stroke-width=".58"/>'+
      (royal?'<path d="M49 26l-4-5 4-3 2-5 2 5 4 3-4 5Z" fill="'+gold+'"/><circle cx="51" cy="21" r="1.9" fill="'+court+'"/>':
         '<path d="M46 40h10v2H46Z" fill="'+gold+'"/>');
    const half='<g stroke="'+line+'" stroke-width=".88" stroke-linecap="round" stroke-linejoin="round">'+
      '<path d="M15 50V42L31 34 44 36 57 46V50Z" fill="'+court+'"/>'+
      '<path d="M18 41L24 38 44 50H33Z" fill="#fff1cb"/>'+
      '<path d="M15 48L21 44 29 50H22Z" fill="'+gold+'"/>'+
      '<path d="M20 41L36 50M24 40L40 50M29 37L47 49M33 36L51 49" stroke="'+gold+'" fill="none"/>'+
      '<path d="M29 14L44 17 42 23 46 28 43 29 42 35 34 36 29 33 24 26Z" fill="#ffe0b9"/>'+
      '<path d="M30 19Q24 25 30 32L26 34Q23 33 23 30 18 30 20 25 17 19 22 18Z" fill="'+hair+'"/>'+
      '<path d="M25 20Q21 21 23 28M28 22Q25 27 27 29" stroke="#f3b075" fill="none" stroke-width=".65"/>'+
      '<path d="M34 22L39 21 41 22M35 24Q38 22 40 24L36 25ZM41 25L43 28 41 28" fill="#fff"/>'+
      '<circle cx="38" cy="24" r=".89" fill="'+line+'"/>'+
      '<path d="M38 31L43 31 41 32Z" fill="#a11136" stroke="#9e2730" stroke-width=".5"/>'+
      extra+crown+regalia+
      '<path d="M49 37q-4 0-4 4l4 4 5-2-1-4h-4Z" fill="#ffdaac"/>'+
      '<path d="M48 39L52 39M48 41L53 41M49 43H52" fill="none" stroke-width=".46"/>'+
      '<path d="'+shapes[s]+'" fill="'+ink+'" stroke="#fff7d9" transform="translate(19.8 34.8) scale(.33)"/>'+
      '</g>';
    return '<rect x="14" y="5.5" width="44" height="89" rx="2" fill="#f8eecd" stroke="#815629" stroke-width=".8"/>'+
      '<path d="M15.6 7.2H56.4V92.8H15.6Z" fill="none" stroke="#b88e45" stroke-width=".6"/>'+
      half+'<g transform="rotate(180 36 50)">'+half+'</g>'+
      '<path d="M16 50H56M28 50l8-4 8 4-8 4Z" stroke="#3c2930" stroke-width=".75" fill="'+gold+'"/>'+
      '<path d="M31 50L36 48 41 50 36 52Z" fill="'+ink+'"/>';
  }
  function aceArt(c,ink) {
    const spokes=Array.from({length:32},(_,i)=>
      '<path d="M36 31V'+(i%4===0?25:i%2?29:27)+'" transform="rotate('+(i*11.25)+' 36 50)"/>').join('');
    return '<g stroke="#bb9355" fill="none" stroke-width=".55"><circle cx="36" cy="50" r="18"/>'+
      '<circle cx="36" cy="50" r="17" stroke-dasharray="1 1.4"/>'+spokes+
      '<path d="M36 15 39 22 36 25 33 22ZM36 85 39 78 36 75 33 78Z" fill="#f4d685"/></g>'+
      '<path fill="'+ink+'" d="'+shapes[suit(c)]+'" transform="translate(36 50) scale(1.33)"/>'+
      '<path d="'+shapes[suit(c)]+'" transform="translate(36 50) scale(1.02)" stroke="#f7da86" fill="none" stroke-width=".58"/>'+
      '<path d="M36 44 40 49 36 54 32 49Z" fill="#e7b04f" stroke="#ffe6be" stroke-width=".5"/>';
  }
  function faceArt(c) {
    const r = rank(c), ink = red(c) ? '#b9213d' : '#112335';
    const pip = (x,y,s) => '<path transform="translate('+x+' '+y+') scale('+s+')'+(y>50?' rotate(180)':'')+'" d="'+shapes[suit(c)]+'"/>';
    const corner = '<text x="8" y="15" text-anchor="middle" font-size="'+(r===10?12.8:15.8)+'" font-family="Georgia,serif" font-weight="bold" letter-spacing="-.6">'+face(r)+'</text>'+pip(8,23,.47);
    const center = r === 14 ? aceArt(c,ink) : r>10 ?
      '<g transform="translate(2.16 0) scale(.94 1)">'+portrait(r,ink,suit(c))+'</g>' : positions[r].map(([x,y])=>pip(x,y,.62)).join('');
    return '<svg viewBox="0 0 72 100" aria-hidden="true" fill="'+ink+'">'+corner+'<g transform="rotate(180 36 50)">'+corner+'</g>'+center+'</svg>';
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  const motifs = [
    ['Five-card Charlie', 'Five safe cards win'],
    ['Natural blackjack', 'Pays 3 to 2',25,11],
    ['One decision', 'Hit or stand',38,22],
    ['Both cards visible', 'Dealer wins ordinary ties',50,10],
    ['Opening pair', 'Optional side stake',23,49],
    ['Closest to nine', 'Player · Banker · Tie',18,0],
    ['High card wins', 'Ace low · King high',11,22],
    ['Jacks or better', 'Five cards · One draw'],
    ['Queen high', 'Dealer qualification',23,4],
    ['Ace-King high', 'Dealer qualification',12,37]
  ];
  function cards(ctx) {
    const {root, game, sound, rand} = ctx;
    cardRules(game);
    const v = game.variant, bj = isBJ(game), theme = bj ? v : v+5;
    const dragon = theme === 6;
    const sides = dragon ? ['Dragon','Tiger','Tie','Suited Tie'] : ['Player','Banker','Tie'];
    const table = node('section', 'ct-table ct-v'+theme+(ctx.motion ? ' ct-animate' : ''));
    const felt = node('div','ct-felt'), board = node('div','ct-board');
    const hint = node('div','ct-hint'), bar = node('div','ct-bar');
    const guide = node('div','ct-guide');
    guide.setAttribute('aria-live','polite');
    function explain(title,detail) {
      guide.replaceChildren(node('strong','ct-guide-title',title),node('span','ct-guide-copy',detail));
    }
    const chips = node('div','ct-chips');
    for (let i=0;i<3;i++) chips.append(node('i','ct-chip'));
    chips.setAttribute('aria-hidden','true');
    board.setAttribute('aria-live','polite');
    hint.setAttribute('aria-live','polite');
    const shoeStack=node('div','ct-shoe');
    shoeStack.setAttribute('aria-hidden','true');
    shoeStack.append(card(null,0,false,false));
    const riskBadge=node('span','ct-risk');
    riskBadge.hidden=true;
    felt.append(shoeStack,chips,board,riskBadge);
    let committed=0;
    function risk(multiplier) {
      if (committed===multiplier) return;
      committed=multiplier;
      ctx.risk?.(multiplier*unit);
      setStack(multiplier*unit);
      riskBadge.hidden=false;
      riskBadge.textContent='In play · '+(unit*multiplier);
    }
    table.append(felt,guide,hint,bar);
    // A six-row bead plate records every completed coup in order. The road
    // puts a switch on the next column and marks ties on the last decision.
    const coups=[];
    if(theme===5 || dragon){
      const ribbon=node('section','ct-road');
      const toolbar=node('div','ct-road-head');
      const totals=node('div','ct-road-totals');
      const panel=node('div','ct-road-grid');
      const modes=node('div','ct-road-tools');
      const legend=node('div','ct-road-legend');
      const badge=[dragon?'D':'P',dragon?'T':'B',dragon?'=':'T'];
      let streaks=false,cursor=0;
      const inspector=node('div','ct-inspector');
      const summary=node('div','ct-inspector-title');
      const detail=node('div','ct-inspector-detail');
      const rewind=ctx.button('‹',()=>inspect(cursor-1)),forward=ctx.button('›',()=>inspect(cursor+1));
      rewind.setAttribute('aria-label','Previous coup');forward.setAttribute('aria-label','Next coup');
      const record=node('div','ct-record');
      record.setAttribute('aria-live','polite');
      record.append(summary,detail);
      inspector.append(rewind,record,forward);inspector.hidden=true;
      function inspect(i){
        if(!coups[i])return;
        const c=coups[i];
        cursor=i;
        summary.textContent='#'+(i+1)+' · '+sides[c.winner]+' · '+c.detail;
        detail.textContent=c.note;
        rewind.disabled=i===0;forward.disabled=i===coups.length-1;
        inspector.hidden=false;
        for(const b of panel.children)b.setAttribute('aria-pressed',String(+b.dataset.index===i));
      }
      const keys=['Bead plate','Big road'].map((text,index)=>{
        const button=ctx.button(text,()=>{
          streaks=!!index;
          sound('tick');paint();
        });
        modes.append(button);return button;
      });
      toolbar.append(totals,modes);
      ribbon.append(toolbar,panel,legend,inspector);
      table.append(ribbon);
      function paint(){
        keys.forEach((b,i)=>b.setAttribute('aria-pressed',String(streaks===!!i)));
        totals.replaceChildren(...sides.map((s,i)=>node('span','ct-side-'+i,s+' '+coups.filter(c=>c.winner===i).length)));
        panel.replaceChildren();
        const cells=[];
        const cols=18;
        let max=-1,column=-1,rowIndex=0,origin=-1,last=null,tail=false,leadingTies=0;
        const taken=new Set();
        for(const [i,coup] of coups.entries()){
          if(!streaks){
            column=Math.floor(i/6);rowIndex=i%6;
          }else if(coup.winner===2){
            if(last)last.ties++;
            else leadingTies++;
            continue;
          }else if(!last || last.winner!==coup.winner){
            column=++origin;rowIndex=0;tail=false;
            while(taken.has(column+'/0'))column=++origin;
          }else if(tail || rowIndex===5 || taken.has(column+'/'+(rowIndex+1))){
            tail=true;column++;
          }else rowIndex++;
          last={...coup,i,column,rowIndex,ties:leadingTies};
          leadingTies=0;
          taken.add(column+'/'+rowIndex);cells.push(last);
          max=Math.max(max,column);
        }
        if(leadingTies)cells.push({i:0,column:0,rowIndex:0,ties:leadingTies,winner:2,detail:'Opening ties'});
        const first=Math.max(0,max-cols+1);
        for(const entry of cells){
          if(entry.column<first)continue;
          const chip=node('button','ct-bead ct-side-'+entry.winner+(streaks?' ct-streak':''),
            streaks?(entry.ties?entry.ties:''):badge[entry.winner]);
          chip.type='button';
          chip.dataset.index=entry.i;
          chip.onclick=()=>inspect(entry.i);
          chip.setAttribute('aria-pressed',String(cursor===entry.i));
          chip.style.gridColumn=entry.column-first+1;
          chip.style.gridRow=entry.rowIndex+1;
          const copy='Round '+(entry.i+1)+' · '+sides[entry.winner]+' · '+entry.detail+(entry.ties?' · Ties '+entry.ties:'');
          chip.title=copy;chip.setAttribute('aria-label',copy);panel.append(chip);
        }
        legend.textContent=!coups.length?'Your results appear here after the first deal.':
          streaks?'Same winner runs down. A switch starts a new column. Numbers inside the rings count ties.':
          'Read down each column · '+badge.map((x,i)=>x+' '+sides[i]).join(' · ');
      }
      paint();
      table.recordCoup=(winner,detail,note)=>{
        coups.push({winner,detail,note});
        cursor=coups.length-1;
        paint();inspect(cursor);
      };
    }
    root.replaceChildren(table);
    let active = false, disposed = false, draw, unit, reserve, side = 0, pairs = false, pairPlus = false;
    let player, dealer, handState, held, seatCount=1;
    let sidePanel;
    if(bj && theme!==1){
      sidePanel=node('section','ct-bj-feature');
      sidePanel.setAttribute('aria-live','polite');
      table.insertBefore(sidePanel,guide);
    }
    function blackjackFeature(state){
      if(!sidePanel)return;
      const play=state && !state.result;
      const hand=state?.hands[play?state.current:0];
      const total=hand?sum(hand):null;
      const bank=active?unit:ctx.stake();
      const title=node('strong','ct-feature-name');
      const items=node('div','ct-feature-items');
      const foot=node('span','ct-feature-explain');
      sidePanel.replaceChildren(title,items,foot);
      const badge=(label,value,on=false)=>{
        const piece=node('div','ct-feature-item'+(on?' ct-earned':''));
        piece.append(node('span','',label),node('strong','',value));
        items.append(piece);
      };
      if(theme===0){
        title.textContent='Five-card Charlie';
        const n=hand?.length||0;
        for(let i=0;i<5;i++)badge('Card '+(i+1),i<n?face(rank(hand[i]))+'♠♥♣♦'[suit(hand[i])]:'◇',i<n);
        const qualified=state?.hands.some(h=>h.length===5 && sum(h).value<=21);
        foot.textContent=qualified?'Five safe cards · Charlie wins automatically.':
          play?(state.hands.length===2?'Hand '+(state.current+1)+' · ':'')+
            (5-n)+' more safe card'+(n===4?'':'s')+' needed · '+(state.actions.includes('Surrender')?'Surrender releases '+bank/2+' credits.':'Stay at 21 or less.'):
            'Five cards totaling 21 or less beat the dealer after the blackjack check.';
      }else if(theme===2){
        title.textContent='Speed · One decision';
        if(!hand){
          badge('Option 1','Stand');badge('Option 2','Hit once');
          foot.textContent='The draw guide shows how each possible next rank affects your total.';
          return;
        }
        const opening=hand.slice(0,2);
        const map=Array.from({length:10},(_,i)=>{
          const card=i?i-1:12;
          const val=sum([...opening,card]).value;
          return {name:i===9?'10+':face(rank(card)),value:val};
        });
        items.classList.add('ct-ranks');
        map.forEach((entry,i)=>{
          const hit=hand.length===3&&Math.min(10,dragonValue(hand[2]))===i+1;
          badge(entry.name,entry.value>21?'Bust':entry.value,hit);
        });
        foot.textContent=hand.length===3?'Your third card · '+face(rank(hand[2]))+' · Final '+total.value:
          'Totals after one hit · 10+ includes J, Q and K. You cannot draw twice.';
      }else if(theme===3){
        title.textContent='Double Exposure';
        const seen=state?sum(state.dealer):null;
        const moving=seen&&(seen.value<17 || (seen.value===17 && seen.soft));
        badge('Dealer',seen?(seen.soft?'Soft ':'')+seen.value:'Open');
        badge('You',hand?(total.soft?'Soft ':'')+total.value:'—');
        badge('Rule',moving?'Draw':seen?'Final':'Hit soft 17',!!moving);
        foot.textContent=play && !moving?'Dealer stands · '+(seen.value===21?'An ordinary 21 loses a tie.':('You need '+(seen.value+1)+' or higher to win.')):
          'Both dealer cards are face up. Ordinary ties go to the dealer.';
      }else{
        title.textContent=pairs?'Perfect Pairs · '+bank+' extra credits':'Perfect Pairs · Optional';
        const award=hand?pairBonus(hand):0;
        badge('Mixed · 6:1',bank*7,!!(pairs&&award===7));
        badge('Colour · 12:1',bank*13,!!(pairs&&award===13));
        badge('Perfect · 25:1',bank*26,!!(pairs&&award===26));
        foot.textContent=pairs&&hand?(award?'Opening pair returns '+(award*bank)+' regardless of your final total.':'No opening pair. The side stake loses.'):
          'Returns include the side stake. Only your first two cards count.';
      }
    }
    const updateFeatures=()=>{if(!active)blackjackFeature(null);};
    if(sidePanel)root.addEventListener('stakechange',updateFeatures);
    let showPay=()=>{};
    if(theme>=7) {
      const video=theme===7,short=theme===8;
      const payBoard=node('section','ct-pay-board');
      const heading=node('div','ct-pay-heading');
      const currency=node('span','ct-pay-stake');
      const lines=node('div','ct-pay-lines');
      const explanation=node('div','ct-pay-explain');
      const preview=node('div','ct-pay-preview');
      heading.append(node('strong','',video?'Jacks or better':short?'Ante bonus':'Raise wins'),currency);
      payBoard.append(heading,lines,preview,explanation);
      table.append(payBoard);
      const payData=video?drawPays:short?[0,0,0,1,4,5]:[1,1,2,3,4,5,7,20,50,100];
      const source=short?three:five;
      const samples=short?
        [[],[],[],[2,16,30],[10,23,36],[3,4,5]]:
        [[12,24,34,44,1],[10,23,27,47,4],[10,23,27,40,4],[3,16,29,7,11],[1,15,29,43,5],
          [1,3,7,10,12],[8,21,34,3,16],[2,15,28,41,10],[0,1,2,3,4],[8,9,10,11,12]];
      let selected=-1,made=null,final=false,rate=ctx.stake();
      const linesList=[];
      function describe(category) {
        selected=selected===category?-1:category;
        for(const item of linesList)item.b.setAttribute('aria-expanded',String(item.i===selected));
        preview.replaceChildren();
        if(selected<0)return;
        const fan=node('div','ct-sample-cards');
        samples[selected].forEach((value,i)=>fan.append(card(value,i,false,false)));
        const legend=video && selected===1?'Jacks or higher':source[selected];
        const amount=payData[selected]*rate*(theme===9?2:1);
        const text=video?'Returns '+amount+' including stake':short?'Adds '+amount+' to your return after Play':
          'Winning raise earns '+amount+' on '+(2*rate)+' credits, plus the ante win.';
        const info=node('div','ct-pay-info');
        info.append(node('strong','','Example · '+legend),node('span','',text));
        preview.append(fan,info);
      }
      for(let i=payData.length-1;i>=0;i--){
        if(!payData[i])continue;
        const b=node('button','ct-pay-line');
        b.type='button';b.setAttribute('aria-expanded','false');
        const amount=node('strong','');
        b.append(node('span','',video && i===1?'Jacks or better':source[i]),amount);
        b.onclick=()=>{sound('click');describe(i);};
        linesList.push({b,i,amount});lines.append(b);
      }
      function refreshPay(){
        if(selected>=0)describe(selected);
        rate=active?unit:ctx.stake();
        const category=made && (!video || videoReturn(made))?made.category:-1;
        currency.textContent=(short?'Bonus':video?'Total return':'Profit on raise')+' · '+(theme===9?rate*2:rate)+' credits';
        for(const {b,i,amount} of linesList){
          const sum=payData[i]*rate*(theme===9?2:1);
          amount.textContent=(video?'':'+')+sum.toLocaleString('en-CA');
          b.classList.toggle('ct-is-hand',category===i);
        }
        const foot=video?'Tap a row for a sample hand.':
          short?'Paid on Play even if the dealer wins. Tap for an example.':
          'Requires a qualifying dealer and a winning hand. Tap for an example.';
        explanation.textContent=(category>=0 && payData[category]?
          (final?'Final':'Opening')+' · '+combination(made)+' · ':'')+foot;
      }
      showPay=(madeHand,complete=false)=>{made=madeHand;final=complete;refreshPay();};
      table.stakePrices=()=>showPay(null);
      root.addEventListener('stakechange',table.stakePrices);refreshPay();
    }
    // One sequence per player decision. The shoe and payout are resolved by
    // the rules engine before starting a reveal. Skipping only seeks to its end.
    const stage=node('div','ct-production');
    const ribbon=node('div','ct-cue');
    const caption=node('span','ct-cue-text');
    const meter=node('div','ct-meter');
    const amountSleeve=node('span','ct-chip-count');
    const labelRound=['Velvet room','Classic · 21','Speed · 21','Open table','Perfect Pairs','Baccarat','Dragon Tiger','Draw poker','Three card','Caribbean Stud'][theme];
    const pace=ctx.button('',()=>{
      if(sequence){finishSequence(sequence,true);return;}
      fast=!fast;sound('click');idleCue();
    });
    const bank=node('div','ct-stack-tray');
    bank.setAttribute('aria-hidden','true');
    for(let k=0;k<13;k++){
      const plaque=node('i','ct-tray-stack');
      plaque.style.setProperty('--j',k);bank.append(plaque);
    }
    const stamp=node('div','ct-stamp',bj?'21':theme===5?'9':theme===6?'K':theme===8?'3':'5');
    stamp.setAttribute('aria-hidden','true');
    chips.append(amountSleeve);
    felt.prepend(stamp,bank);
    stage.append(ribbon,pace);ribbon.append(caption,meter);table.insertBefore(stage,felt);
    caption.setAttribute('role','status');
    meter.setAttribute('aria-hidden','true');
    pace.classList.add('ct-pace');
    let fast=!ctx.motion,sequence=null,payout=null,decision=null;
    const steps=[];
    function idleCue(){
      caption.textContent=labelRound+' · '+(active?'Your decision':'Table ready');
      pace.textContent=fast?'Quick':'Cinema';
      pace.setAttribute('aria-label',fast?'Quick deals on. Switch to cinematic deals':'Cinematic deals on. Switch to quick deals');
      pace.setAttribute('aria-pressed',String(!fast));
      pace.disabled=!ctx.motion;
      if(!ctx.motion)pace.title='Reduced motion is enabled on this device';
      meter.replaceChildren();
    }
    function setStack(amount) {
      const count=amount>=100?5:amount>=25?4:amount>=10?3:amount>=5?2:1;
      const tier=amount>=100?'onyx':amount>=25?'jade':amount>=10?'royal':'ruby';
      chips.dataset.tier=tier;
      for(const chip of chips.querySelectorAll('.ct-chip'))chip.remove();
      for(let i=0;i<count;i++){
        const piece=node('i','ct-chip');
        piece.style.setProperty('--level',i);
        piece.style.setProperty('--turn',(i*19)%45+'deg');
        chips.insertBefore(piece,amountSleeve);
      }
      amountSleeve.textContent=amount.toLocaleString('en-CA');
    }
    const refreshStack=()=>{if(!active)setStack(ctx.stake()*(theme===1?seatCount:theme===4&&pairs?2:1));};
    root.addEventListener('stakechange',refreshStack);
    function clearCue(q){
      for(const timer of q.timeouts)clearTimeout(timer);
      for(const a of q.animations)a.cancel();
      for(const node of q.temporary)node.remove();
      for(const {el} of q.steps){
        el.style.removeProperty('opacity');
        el.style.removeProperty('z-index');
      }
      for(const area of q.areas){area.inert=false;area.removeAttribute('aria-hidden');}
      table.classList.remove('ct-running','ct-hidden-result');
      felt.removeAttribute('aria-busy');
    }
    function finishSequence(q,skipped=false){
      if(disposed||sequence!==q)return;
      clearCue(q);
      sequence=null;
      const final=payout;
      payout=null;
      if(final)final();
      if(disposed)return;
      idleCue();
      if(skipped||q.restoreFocus) {
        const next=Array.from(bar.children).find(b=>b.textContent===q.lastAction)||
          bar.querySelector('.primary')||bar.firstElementChild;
        next?.focus({preventScroll:true});
      }
    }
    function delay(q,ms,fn){
      q.timeouts.push(setTimeout(()=>{if(sequence===q&&!disposed)fn();},ms));
    }
    function tween(q,el,frames,duration,delay=0,easing='linear'){
      const a=el.animate(frames,{duration,delay,easing,fill:'both'});
      q.animations.push(a);
      return a;
    }
    function sweep(q,previous){
      const rect=felt.getBoundingClientRect();
      for(const [i,{copy,r}] of previous.entries()){
        copy.className='ct-card ct-swept'+(copy.classList.contains('ct-back')?' ct-back':'');
        copy.querySelector('.ct-hold')?.remove();
        copy.setAttribute('aria-hidden','true');copy.tabIndex=-1;copy.inert=true;
        Object.assign(copy.style,{width:r.width+'px',height:r.height+'px',left:(r.left-rect.left)+'px',top:(r.top-rect.top)+'px'});
        copy.style.setProperty('--card-w',r.width+'px');
        felt.append(copy);q.temporary.push(copy);
        const dx=rect.width*.76+rect.left-r.left,dy=rect.top-r.top;
        tween(q,copy,[
          {opacity:1,transform:'none'},
          {opacity:1,transform:'translate('+dx*.32+'px,'+dy*.36+'px) rotate(8deg)',offset:.5},
          {opacity:0,transform:'translate('+dx+'px,'+(dy-60)+'px) rotate(19deg) scale(.73)'}
        ],455,Math.min(120,i*19),'cubic-bezier(.47,.01,.72,.52)');
      }
      sound('slide',0);
    }
    function flyCards(q,fromShoe){
      // Offset the actual source and destination centres. A card reaches
      // its recipient face down, then rolls through its edge over the felt.
      const isSpeed=theme===2;
      const short=isSpeed||q.steps.length>6;
      const spacing=isSpeed?280:short?347:theme===6?810:theme===5?525:487;
      let start=fromShoe?510:135;
      const shoe=shoeStack.getBoundingClientRect(), mat=felt.getBoundingClientRect();
      const sx=shoe.width?shoe.left+shoe.width*.5:mat.left+mat.width*.09;
      const sy=shoe.width?shoe.top+shoe.height*.5:mat.top+22;
      const startPoints=q.steps.map(({el})=>el.getBoundingClientRect());
      const ticks=q.steps.map(()=>node('i','ct-beat'));
      meter.append(...ticks);
      for(const [index,step] of q.steps.entries()){
        const {el,flip,c,name}=step;
        const at=startPoints[index],dx=sx-at.left-at.width*.5,dy=sy-at.top-at.height*.5;
        const faceDown=c==null,last=index===q.steps.length-1;
        if(flip)start+=220;
        if(last && payout && !isSpeed)start+=180;
        const duration=flip?885:isSpeed?515:short?645:765;
        const position=start;
        const angle=faceDown?0:180;
        const extra=name==='Dealer'?-.6:1;
        const frames=flip?[
          {transform:'perspective(660px) rotateY(180deg)',opacity:1},
          {transform:'perspective(660px) translateY(-7%) rotateZ(-4deg) rotateY(154deg)',offset:.28},
          {transform:'perspective(660px) translateY(-13%) translateZ(27px) rotateY(91deg)',offset:.55},
          {transform:'perspective(660px) translateY(-5%) rotateY(14deg)',offset:.85},
          {transform:'perspective(660px) rotateY(0deg)',opacity:1}
        ]:[
          {opacity:0,transform:'perspective(680px) translate('+dx+'px,'+dy+'px) rotateZ(-17deg) rotateY('+angle+'deg) scale(.76)'},
          {opacity:1,transform:'perspective(680px) translate('+dx*.95+'px,'+dy*.88+'px) rotateZ(-15deg) rotateY('+angle+'deg) scale(.83)',offset:.09},
          {opacity:1,transform:'perspective(680px) translate3d('+dx*.29+'px,'+(dy*.29-20)+'px,24px) rotateZ('+(7*extra)+'deg) rotateX(10deg) rotateY('+(faceDown?0:168)+'deg)',offset:.4},
          {opacity:1,transform:'perspective(680px) translate3d('+dx*.08+'px,'+(dy*.08-12)+'px,21px) rotateZ('+(3*extra)+'deg) rotateY('+(faceDown?0:92)+'deg)',offset:.6},
          {opacity:1,transform:'perspective(680px) translateY(-3px) rotateZ(-1deg) rotateY('+(faceDown?0:8)+'deg)',offset:.85},
          {opacity:1,transform:'perspective(680px) rotateY(0deg)'}
        ];
        if(!faceDown)el.classList.add('ct-turnover');
        el.style.zIndex=String(10+index);
        tween(q,el,frames,duration,position,'linear');
        delay(q,position,()=>{
          sound(flip?'lift':'slide',Math.round(4*(at.left+at.width*.5-mat.left)/Math.max(1,mat.width)));
          caption.textContent=(flip?'Reveal · ':'Dealing · ')+(name||'Hand')+' · '+(index+1)+' / '+q.steps.length;
          ticks[index].classList.add('ct-beat-lit');
        });
        delay(q,position+duration*.86,()=>sound('drop',index%5));
        start+=flip?765:spacing;
        if(last)return position+duration+105;
      }
      return start;
    }
    function cashChips(q,at){
      const won=decision.delta>0,refund=decision.delta===0;
      const dx=won?'14%':'-18%';
      const frames=refund?[
        {transform:'translateY(0)'},{transform:'translateY(-4px)'},{transform:'translateY(0)'}
      ]:[
        {opacity:1,transform:'translate(0,0) rotate(-10deg)'},
        {opacity:1,transform:'translate('+dx+',-6px) rotate(-4deg)',offset:.28},
        {opacity:0,transform:won?'translate(20%,180px) rotate(13deg)':'translate(-49cqw,-26px) rotate(-25deg) scale(.8)'}
      ];
      tween(q,chips,frames,520,at,'cubic-bezier(.41,.04,.67,.89)');
      if(won){
        const paid=chips.cloneNode(true);
        paid.classList.add('ct-reward-stack');
        paid.querySelector('.ct-chip-count').textContent=decision.paid.toLocaleString('en-CA');
        felt.append(paid);q.temporary.push(paid);
        tween(q,paid,[
          {opacity:0,transform:'translate(-28cqw,-96px) scale(.75)'},
          {opacity:1,transform:'translate(-60px,-8px) rotate(10deg)',offset:.51},
          {opacity:1,transform:'translate(-60px,-6px) rotate(10deg)',offset:.72},
          {opacity:0,transform:'translate(-32px,180px) rotate(-8deg)'}
        ],780,Math.max(0,at-170),'ease-in-out');
      }
      delay(q,at,()=>{caption.textContent='Settling the hand';sound('roll',won?4:1);});
      return at+650;
    }
    function presentDeal(previous,restoreFocus,lastAction){
      const queued=steps.splice(0).sort((a,b)=>Number(a.dealer)-Number(b.dealer)||a.offset-b.offset);
      if(!queued.length&&!payout){idleCue();return false;}
      const q={steps:queued,animations:[],timeouts:[],areas:[],temporary:[],restoreFocus,lastAction};
      sequence=q;
      if(fast||!ctx.motion||!felt.animate){finishSequence(q);return true;}
      try {
        table.classList.add('ct-running');
        if(payout)table.classList.add('ct-hidden-result');
        felt.setAttribute('aria-busy','true');
        q.areas=[board,hint,guide,bar,...table.querySelectorAll('.ct-road,.ct-bj-feature,.ct-pay-board')];
        for(const area of q.areas){area.inert=true;area.setAttribute('aria-hidden','true');}
        pace.disabled=false;
        pace.textContent='Reveal now';pace.setAttribute('aria-label','Skip this animation and reveal the hand');
        if(restoreFocus)pace.focus({preventScroll:true});
        caption.textContent=previous.length?'Clearing the table':'Dealing';
        if(previous.length)sweep(q,previous);
        let end=flyCards(q,!!previous.length);
        if(payout)end=cashChips(q,end);
        delay(q,end,()=>finishSequence(q));
      }catch{
        // A rendering failure can never strand reserved credits.
        finishSequence(q);
      }
      return true;
    }
    idleCue();
    refreshStack();
    function action(text,fn,primary=false,pressed=null) {
      const el = ctx.button(text,event => {
        if (sequence || disposed || !bar.contains(el) || (text==='Deal'&&event?.detail>1)) return;
        const keepFocus = document.activeElement === el;
        const previous=text==='Deal'&&!fast?Array.from(board.querySelectorAll('.ct-spread .ct-card'),old=>({
          copy:old.cloneNode(true),r:old.getBoundingClientRect()
        })):[];
        fn();
        if(disposed)return;
        if(presentDeal(previous,keepFocus,text))return;
        refreshStack();
        if (keepFocus && !disposed && !bar.contains(el)) {
          const next = Array.from(bar.children).find(b=>b.textContent === text) || bar.firstElementChild;
          next?.focus({preventScroll:true});
        }
      },primary);
      if (pressed !== null) el.setAttribute('aria-pressed',String(pressed));
      el.addEventListener('keydown',event=>{if(event.repeat&&['Enter',' '].includes(event.key))event.preventDefault();});
      bar.append(el);
      return el;
    }
    function card(c,index,interactive=false,enter=true) {
      const el = node(interactive ? 'button' : 'span','ct-card'+(c == null ? ' ct-back' : '')+(enter ? ' ct-dealt' : ''));
      el.style.setProperty('--delay',index*53+'ms');
      const label = c == null ? 'Face down' : face(rank(c))+' of '+suits[suit(c)];
      el.setAttribute('aria-label',label);
      if (c != null) el.innerHTML = faceArt(c);
      else el.append(node('i','ct-monogram','4'));
      if (!interactive) el.setAttribute('role','img');
      else {
        el.type = 'button';
        el.setAttribute('aria-label','Hold '+label);
        el.setAttribute('aria-pressed','false');
        const caption = node('span','ct-hold','Hold');
        el.append(caption);
        let swipe=null,dragged=false;
        const setHeld=next=>{
          if (sequence || !active || disposed || !board.contains(el)) return;
          if (held[index]===next) return;
          held[index]=next;
          el.setAttribute('aria-pressed',String(held[index]));
          caption.textContent = held[index] ? 'Held' : 'Hold';
          describeHold();
          sound(next?'tick':'click');
        };
        el.addEventListener('pointerdown',e=>{
          if(!e.isPrimary || e.button!==0 || !active) return;
          dragged=false;
          swipe={id:e.pointerId,y:e.clientY};
          el.setPointerCapture(e.pointerId);
        });
        el.addEventListener('pointermove',e=>{
          if(!swipe || swipe.id!==e.pointerId) return;
          const dy=e.clientY-swipe.y;
          if(Math.abs(dy)>10) dragged=true;
          if(ctx.motion) el.style.setProperty('--drag',Math.min(10,Math.max(-15,dy*.55))+'px');
        });
        const release=e=>{
          if(!swipe || swipe.id!==e.pointerId) return;
          const dy=e.clientY-swipe.y;
          swipe=null;
          el.style.removeProperty('--drag');
          if(e.type==='pointerup' && Math.abs(dy)>10) {
            dragged=true;
            setHeld(dy<0);
          }
        };
        el.addEventListener('pointerup',release);
        el.addEventListener('pointercancel',release);
        el.addEventListener('lostpointercapture',release);
        el.addEventListener('click',e=>{
          if(!dragged || !e?.detail) setHeld(!held[index]);
          dragged=false;
        });
      }
      return el;
    }
    function row(name,cards,score,options={}) {
      const group = node('div','ct-group'+(options.selected ? ' ct-turn' : ''));
      const badge = node('div','ct-badge');
      badge.append(node('span','ct-owner',name),node('strong','ct-score',score));
      const spread = node('div','ct-spread'+(options.hold ? ' ct-choice' : ''));
      spread.style.setProperty('--count', cards.length);
      cards.forEach((c,i) => {
        const enter=options.enter?.(i)??true;
        const el=card(c,i,options.hold,false);
        const offset=options.delay?.(i)??i*145;
        el.style.setProperty('--delay',offset+'ms');
        const flip=!!options.flip?.(i);
        const dealer=bj&&name==='Dealer'&&i>0&&!options.enter?.(0);
        if(enter)steps.push({el,c,name,offset,flip,dealer});
        spread.append(el);
      });
      group.append(badge,spread);
      (options.container || board).append(group);
    }
    function intro() {
      const [headline,subline,a,b] = motifs[theme];
      const fan = node('div','ct-fan');
      fan.setAttribute('aria-hidden','true');
      if (theme === 0 || theme === 7) {
        fan.className += ' ct-widefan';
        const motif = theme === 0 ? [0,14,28,42,5] : [1,15,30,9,22];
        motif.forEach((c,i)=>fan.append(card(c,i)));
      } else fan.append(card(null,0),card(a,1),card(b,2));
      board.append(fan,node('strong','ct-title',headline),node('div','ct-caption',subline));
      const tips=[
        ['Five cards or 21','A safe fifth card beats the dealer after the natural check.'],
        ['Aim for 21','Aces count 1 or 11. A natural wins 3:2 unless the dealer also has one.'],
        ['One extra card','Hit once or stand. A total over 21 loses.'],
        ['Both cards in view','Dealer wins ties except matching naturals. Dealer hits soft 17.'],
        ['A separate side bet','Pairs pays on your first two cards, even if you lose the main hand.'],
        ['Closest to nine','Only the last digit counts. Aces are 1. Tens and face cards are 0.'],
        ['One card per side','King is highest. Ace is lowest. A tied rank returns half of either side bet.'],
        ['One chance to redraw','Keep cards you want. A pair of jacks or higher returns at least your stake.'],
        ['Play or fold','See three cards before deciding. The dealer needs queen high or better.'],
        ['Compare five cards','See one dealer card before raising. The dealer needs ace-king high or better.']
      ];
      explain(...tips[theme]);
    }
    function ready() {
      bar.replaceChildren();
      reserve = theme === 9 ? 3 : theme < 2 || theme === 4 ? (theme === 4 && pairs ? 3.5 : 2.5) : theme === 8 ? 2 + (pairPlus ? 1 : 0) : theme === 3 ? 2 : 1;
      if(theme===1){
        reserve=seatCount*2.5;
        for(const n of [1,2,3]){
          const seat=action(n===1?'1 seat':n+' seats',()=>{
            if(seatCount===n)return;
            seatCount=n;sound('tick');
            board.replaceChildren();felt.className='ct-felt';
            table.classList.remove('ct-multi');
            intro();
            if(n>1)explain(n+' seats · one dealer','Each seat can split or double. The full table shares one deck.');
            ready();
          },false,n===seatCount);
          seat.classList.add('ct-seat-button');
        }
        stakeSummary();
      }else if (theme === 5 || dragon) {
        sides.forEach((name,i) => {
          action(name,()=>{side = i; sound('tick'); ready();},false,side === i);
        });
        const odds = side === 3 ? '50:1' : side === 2 ? (dragon ? '11:1' : '8:1') : !dragon && side === 1 ? '0.95:1' : '1:1';
        hint.textContent = sides[side]+' pays '+odds+' · RTP '+returns[theme][side]+'%'+(side === 2 ? '' : dragon ? ' · Tie returns half' : ' · Tie returns stake');
      } else if (theme === 4) {
        action(pairs ? 'Pairs on' : 'Pairs off',()=>{pairs = !pairs; sound('tick'); ready();blackjackFeature(null);},false,pairs);
        hint.textContent = pairs ? '3½ stakes reserved · Pairs RTP 93.89% · Combined ≈96.81%' : '2½ stakes reserved · Add a pair bet for a second stake';
      } else if (theme === 8) {
        action(pairPlus ? 'Pair Plus on' : 'Pair Plus off',()=>{pairPlus = !pairPlus; sound('tick'); ready();},false,pairPlus);
        hint.textContent = reserve+' stakes reserved · Pair Plus RTP 97.68% · Fold to recover '+(reserve-1);
      } else if (theme === 9) {
        hint.textContent = reserve+' stakes reserved · Fold to recover '+(reserve-1)+' · No progressive side bet';
      } else if (reserve === 2.5) {
        hint.textContent = '2½ stakes reserved · Unused credits returned';
      } else if (reserve === 2) {
        hint.textContent = '2 stakes reserved · Unused stake returned';
      } else hint.textContent = theme === 7 ? 'Hold cards, then draw once' : 'One stake · One decision';
      action('Deal', deal, true);
    }
    function stakeSummary(){
      if(active || theme!==1)return;
      const opening=seatCount*ctx.stake();
      hint.textContent=opening+' in play on deal · '+opening*2.5+' reserved · Unused credits returned';
    }
    function settle(multiplier,message,risk=reserve) {
      if (!active || disposed || payout) return;
      const gross=Math.round(multiplier*unit*100)/100,wager=unit*risk;
      const delta=Math.round((multiplier-reserve)*unit*100)/100;
      const paid=Math.round((wager+delta)*100)/100;
      decision={delta,paid};
      // Persist the fixed result before animation, including unspent reserve.
      ctx.resolve?.(gross,message,wager);
      payout=()=>{
        if(!active||disposed)return;
        active=false;
        committed=0;
        riskBadge.hidden=true;
        felt.className='ct-felt'+(delta>0?' ct-winner':'');
        sound(delta>0?(paid>=10*wager?'big':'win'):delta===0?'tick':'stop');
        ctx.finish(gross,message,wager);
        decision=null;
        if(!disposed){ready();refreshStack();}
      };
    }
    function deal() {
      if (active || disposed) return;
      unit = ctx.stake();
      if (!ctx.begin(reserve)) return;
      active = true;committed=0;
      guide.replaceChildren();
      felt.className='ct-felt ct-live';
      risk(theme===4 && pairs ? 2 : theme===1 ? seatCount : 1);
      bar.replaceChildren();
      board.replaceChildren();
      draw = shoe(theme === 4 ? 6 : theme === 5 || dragon ? 8 : 1,rand);
      sound('deal');
      if(theme===1 && seatCount>1) {
        table.classList.add('ct-multi');
        handState=classicTable(seatCount,draw);
        showSeats(true);
      }
      else if (bj) openBlackjack();
      else if (theme <= 6) duel();
      else openPoker();
    }
    function duel() {
      [player,dealer] = dragon ? [[draw()],[draw()]] : baccarat(draw);
      const value = a => dragon ? dragonValue(a[0]) : baccaratSum(a);
      const a = value(player), b = value(dealer);
      const winner = a === b ? 2 : a > b ? 0 : 1;
      const result = duelGross(dragon,side,winner,dragon && player[0] === dealer[0]);
      const label = x => dragon ? (x === 1 ? 'A' : face(x)) : String(x);
      const receipts=' · '+sides[side]+' '+unit+' → '+Math.round(unit*result*100)/100;
      const cardsOf=h=>h.map(c=>face(rank(c))+'♠♥♣♦'[suit(c)]).join(' ');
      const decision=()=>{
        const p=baccaratSum(player.slice(0,2)),d=baccaratSum(dealer.slice(0,2));
        if(Math.max(p,d)>=8)return 'Natural '+Math.max(p,d)+' · No third cards';
        const third=player.length===3?baccaratSum([player[2]]):null;
        const pAction=third===null?'Player stands on '+p:'Player draws '+third+' on '+p;
        const dAction='Banker '+(dealer.length===3?'draws '+baccaratSum([dealer[2]])+' on ':'stands on ')+d;
        const rule=third===null?'Banker draws on 0–5':
          ['Always draw at 0','Always draw at 1','Always draw at 2','Draw unless the third card is 8',
            'Draw against 2–7','Draw against 4–7','Draw against 6 or 7','Always stand at 7'][d];
        return pAction+' · '+dAction+' · '+rule;
      };
      const note=(dragon?'Dragon '+cardsOf(player)+' · Tiger '+cardsOf(dealer):
        'Player '+cardsOf(player)+' · Banker '+cardsOf(dealer)+' · '+decision())+receipts;
      table.recordCoup(winner,label(a)+' / '+label(b),note);
      const box = node('div','ct-duel');
      board.append(box);
      row(sides[0],player,label(a),{selected:winner===0,container:box,delay:i=>i*230});
      row(sides[1],dealer,label(b),{selected:winner===1,container:box,delay:i=>i*230+115});
      if(dragon) {
        explain(winner===2?'Same rank':sides[winner]+' wins',
          winner===2 ? (side===3?(player[0]===dealer[0]?'Suited tie pays 50:1.':'Tie, but not suited. Suited Tie loses.'):side===2?'Tie pays 11:1.':'Half of your stake comes back.') :
          label(Math.max(a,b))+' beats '+label(Math.min(a,b))+'. Aces are low. Suits do not break ties.');
      } else {
        const count=h=>h.map(c=>Math.min(10,dragonValue(c))%10).join(' + ')+' → '+baccaratSum(h);
        explain(winner===2?'Tie at '+a:sides[winner]+' wins with '+Math.max(a,b),
          'Player '+count(player)+'  ·  Banker '+count(dealer));
      }
      settle(result,(winner === 2 ? 'Tie' : sides[winner]+' wins')+' · '+note);
    }
    function describeHold() {
      const n=held.filter(Boolean).length;
      const made=poker(player);
      const pay=videoReturn(made);
      explain(combination(made)+' · '+n+' held',
        (n===5?'Keep all five':n===4?'Replace one card':'Replace '+(5-n)+' cards')+
        (pay?' · Current hand returns '+(unit*pay)+' if kept.':' · A low pair or high card pays zero.'));
    }
    function openPoker() {
      const n = theme === 8 ? 3 : 5;
      player = Array.from({length:n},draw);
      if (theme === 7) {
        held = Array(5).fill(false);
        showPay(poker(player));
        row('Your hand',player,poker(player).label,{hold:true,delay:i=>i*95});
        describeHold();
        hint.textContent = 'Tap or slide up to hold · Slide down to release';
        action('Hold all',()=>{
          for(const el of board.querySelectorAll('.ct-choice .ct-card[aria-pressed="false"]'))el.click();
          describeHold();
        });
        action('Release all',()=>{
          for(const el of board.querySelectorAll('.ct-choice .ct-card[aria-pressed="true"]'))el.click();
          describeHold();
        });
        action('Draw',() => {
          sound('deal');
          player = player.map((c,i)=>held[i] ? c : draw());
          const best = poker(player), gross = videoReturn(best);
          showPay(best,true);
          board.replaceChildren();
          row('Final hand',player,best.label,{enter:i=>!held[i],flip:i=>!held[i],delay:i=>i*94});
          explain(combination(best),gross ? gross+'× your '+unit+' credits = '+unit*gross+' returned.' :
            'You need a pair of jacks or better for a return.');
          settle(gross,best.label + (gross === 1 ? ' · Stake returned' : !gross ? ' · No payout' : ''));
        },true);
      } else {
        showPay(poker(player));
        dealer = Array.from({length:n},draw);
        row('Dealer',dealer.map((c,i) => theme === 9 && !i ? c : null),theme === 9 ? 'A-K+' : 'Q+',{delay:i=>i*146+73});
        row('You',player,poker(player).label,{selected:true,delay:i=>i*146});
        explain(combination(poker(player)), 'Fold costs '+unit+' credits. '+(theme===8?'Play':'Raise')+
          ' puts '+(unit*reserve)+' credits in play. Your choice affects the expected return.');
        hint.textContent = theme === 8 ? 'Play one more stake or fold' : 'Raise two stakes or fold';
        const ppGross = theme === 8 && pairPlus ? pairPlusGross(player) : 0;
        const ppNote = theme === 8 && pairPlus ? ' · Pair Plus '+(ppGross ? 'pays '+(ppGross-1)+':1' : 'loses') : '';
        action('Fold',()=>{
          showPay(null);
          explain('Folded · '+combination(poker(player)),'You lose the '+unit+' credit ante. The remaining '+(reserve-1)*unit+' credits return to your balance.'+(ppGross?' Pair Plus pays '+(ppGross*unit)+' credits.':''));
          settle(reserve-1+ppGross,'Fold · Ante lost'+ppNote,1+(theme===8&&pairPlus?1:0));
        });
        action(theme === 8 ? 'Play' : 'Raise',()=> {
          risk(reserve);
          sound('deal');
          const p = poker(player), d = poker(dealer);
          showPay(p,true);
          const result = studReturn(p,d,theme === 8);
          board.replaceChildren();
          row('Dealer',dealer,d.label,{enter:i=>theme === 8 || i>0,flip:i=>theme === 8 || i>0,delay:i=>i*123});
          row('You',player,p.label,{enter:()=>false});
          explain('You · '+combination(p),'Dealer · '+combination(d)+'. '+result.msg+'.'+(ppGross?' Pair Plus pays '+(ppGross*unit)+' credits.':''));
          settle(result.gross+ppGross,result.msg+ppNote);
        }, true);
      }
    }
    function showSeats(first,old=new Map()){
      const t=handState;
      const done=!!t.result, insuring=t.phase==='insurance';
      const current=done?null:t.hands[t.seat];
      const showTotal=cards=>{
        const s=sum(cards);
        return (s.value>21?'Bust ':s.soft && s.value<21?'Soft ':'')+s.value;
      };
      const label=h=>'Seat '+(h.seat+1)+h.split;
      const signed=n=>(n>0?'+':'')+n;
      const pitch=94,turn=seatCount+1;
      const visible=done?t.dealer:[t.dealer[0],null];
      risk(t.wager());
      board.replaceChildren();
      bar.replaceChildren();
      row('Dealer',visible,done?showTotal(t.dealer):face(rank(t.dealer[0]))+' + ?',{
        enter:i=>first || (done && i>=1),flip:i=>done && i===1,
        delay:i=>first?(seatCount+i*turn)*pitch:120+Math.max(0,i-1)*210
      });
      const arc=node('div','ct-seats');
      arc.style.setProperty('--seats',seatCount);
      for(let n=0;n<seatCount;n++){
        const seat=node('div','ct-seat'+(current?.seat===n?' ct-active-seat':''));
        const local=t.hands.filter(h=>h.seat===n);
        const total=local.reduce((sum,h)=>sum+(done?h.net:h.cost+(h.insured?.5:0)),0)*unit;
        const title=node('div','ct-seat-label');
        title.append(node('span','','Seat '+(n+1)),node('strong',done && total>0?'ct-plus':'',done?signed(total):String(total)));
        seat.append(title);
        for(const h of local){
          const hand=node('div','ct-seat-hand'+(h===current?' ct-hand-active':''));
          const prior=old.get(h);
          const main=h.cards;
          const name=h.split?h.split:h.natural?'BJ':'';
          row(name,main,showTotal(main),{
            container:hand,selected:h===current,
            enter:i=>first||!prior||prior[i]!==main[i],
            delay:i=>first?(n+i*turn)*pitch:h.split==='B'?100:0
          });
          const status=done ? h.result+(h.cost===2?' ×2':'') :
            h===current?(insuring?'Insure?':'Your turn'):
            h.natural?'Blackjack':h.done?(sum(h.cards).value>21?'Busted':h.cost===2?'Double':'Stand'):'Waiting';
          const footer=node('div','ct-seat-result'+(done && h.net>0?' ct-plus':''),status);
          hand.append(footer);
          if(h.insured)hand.append(node('div','ct-insured',insuring?'Insured':done && t.result.dealerBJ?'Cover paid':'Cover lost'));
          seat.append(hand);
        }
        arc.append(seat);
      }
      board.append(arc);
      if(done){
        const {wager,payout,dealerBJ}=t.result;
        const verdict=t.hands.map(h=>label(h)+' '+h.result+(h.insured?(dealerBJ?' + insurance':' − insurance'):'')+' '+signed(h.net*unit)).join(' · ');
        const dealerTotal=sum(t.dealer).value;
        const header=dealerBJ?'Dealer blackjack':dealerTotal>21?'Dealer bust · '+dealerTotal:'Dealer '+dealerTotal;
        explain(header,wager*unit+' wagered · '+payout*unit+' returned · Net '+signed((payout-wager)*unit));
        settle(payout+reserve-wager,verdict,wager);
        return;
      }
      if(insuring){
        explain(label(current)+' · Dealer ace',current.natural?'Even money guarantees a net win of '+unit+' on this seat.':
          'Insurance costs '+unit/2+' and pays 2:1 only if the dealer has blackjack.');
      }else{
        explain(label(current)+' · '+showTotal(current.cards),current.split?
          'Finish this split hand. A split 21 pays even money.':
          t.actions.includes('Split')?'This pair can split into two hands for '+unit+' more.':
          t.actions.includes('Double')?'Double adds '+unit+' credits and draws one final card.':'Hit for another card or stand on this hand.');
      }
      hint.textContent=t.wager()*unit+' in play · '+(reserve-t.wager())*unit+' still reserved';
      t.actions.forEach((name,i)=>action(name,()=>{
        const prior=new Map(t.hands.map(h=>[h,h.cards.slice()]));
        t.act(name);
        sound(['Hit','Double','Split'].includes(name)||t.result?'deal':'tick');
        showSeats(false,prior);
      },i===0));
    }
    function openBlackjack() {
      handState=blackjack(v,draw,pairs);
      showBJ(true);
    }
    function showBJ(first=false,changed=-1) {
      const {dealer,hands,current,result,actions,insured}=handState;
      blackjackFeature(handState);
      const reveal=!!result || v===3;
      const visible=reveal ? dealer : [dealer[0],null];
      const score = hand => {
        const {value,soft}=sum(hand);
        return value>21 ? 'Bust · '+value : value===21 ? '21' : soft ? 'Soft '+value : String(value);
      };
      board.replaceChildren();
      row('Dealer',visible,reveal ? score(dealer) : face(rank(dealer[0]))+' + ?',{
        enter:i=>first || (!!result && ((i===1 && v!==3) || i>=2)),
        flip:i=>result && !first && i===1 && v!==3,
        delay:i=>first ? 115+230*i : i===1 ? 25 : 180*(i-1)
      });
      const split=hands.length>1;
      const box=node('div',split ? 'ct-split' : 'ct-single');
      board.append(box);
      hands.forEach((hand,i)=>{
        row(split ? 'Hand '+(i+1) : 'You',hand,score(hand),{
          selected:!result && i===current,container:box,
          enter:j=>first || ((changed===i || changed===2) && j===hand.length-1),
          delay:j=>first ? j*230 : changed===2 ? i*95 : 0
        });
      });
      bar.replaceChildren();
      if(result) {
        const {wager,payout,message}=result;
        risk(wager);
        const counts=hands.map((hand,i)=>(split?'Hand '+(i+1):'You')+' '+sum(hand).value).join(' · ');
        const natural=hands.length===1 && hands[0].length===2 && sum(hands[0]).value===21;
        const reason=message==='Blackjack' && natural && v!==3?'Natural pays 3:2. ':
          message==='Push'?'Equal totals return the stake. ':
          message==='Surrender'?'Half of the main stake returns. ':
          message==='Bust'?'Over 21 loses immediately. ':
          message==='Dealer bust'?'Dealer went over 21. ':'';
        explain(counts+' · Dealer '+sum(dealer).value,reason+(wager*unit)+' wagered · '+(payout*unit)+' returned');
        settle(payout+reserve-wager,message,wager);
        return;
      }
      risk(hands.length+(insured ? .5 : 0)+Number(v===4 && pairs));
      const total=sum(hands[current]);
      if(actions.includes('No insurance')) {
        explain(actions.includes('Even money')?'Protect your natural':'Insurance is optional',
          'Costs '+(unit/2)+' credits. Pays only on dealer blackjack. Declining keeps the half stake.');
      } else {
        const options=actions.includes('Double')?'Double'+(actions.includes('Split')?' or split':'')+' uses '+unit+' more credits. ':
          v===2?'One hit maximum. ':'';
        explain((split?'Hand '+(current+1):'Your hand')+' · '+total.value+(total.soft?' soft':''),
          (total.soft?'An ace counts 11 and can drop to 1. ':total.value>=12?'A card above '+(21-total.value)+' can bust this hand. ':'')+
          options+(actions.includes('Surrender')?'Surrender returns half.':'Hit to draw or stand to keep this total.'));
      }
      hint.textContent=actions.includes('No insurance') ?
        (actions.includes('Even money') ? 'Blackjack · Even money locks in +'+unit+' credits' :
          'Dealer ace · Insurance costs '+(unit/2)+' credits and pays 2:1') :
        (insured ? 'Insurance lost · ' : '')+
        (split ? 'Play hand '+(current+1)+' of 2' : v===2 ? 'One decision · Hit takes one card' :
          v===4 && pairs ? (pairBonus(hands[0]) ? 'Pair · '+(pairBonus(hands[0])-1)+':1' : 'No opening pair') :
          v===3 ? 'Dealer hits soft 17 · Dealer wins ordinary ties' : 'Dealer stands on all 17s');
      actions.forEach((label,index)=>action(label,()=>{
        const change=label==='Split' ? 2 : label==='Hit'||label==='Double' ? current : -1;
        handState.act(label);
        sound(change>=0 || handState.result ? 'deal' : 'tick');
        showBJ(false,change);
      },index===0));
    }
    intro();
    ready();
    blackjackFeature(null);
    if(theme===1)root.addEventListener('stakechange',stakeSummary);
    return () => {
      disposed = true;
      if(sequence){clearCue(sequence);sequence=null;}
      root.removeEventListener('stakechange',refreshStack);
      root.removeEventListener('stakechange',stakeSummary);
      if(table.stakePrices)root.removeEventListener('stakechange',table.stakePrices);
      if(sidePanel)root.removeEventListener('stakechange',updateFeatures);
      table.remove();
    };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {cards,cardRules,cardRTP,returns,blackjack,classicTable,canSplit,rank,suit,baccaratSum,shoe,sum,pairBonus,poker,compare,videoReturn,studReturn,baccarat,bankerDraws,duelGross,pairPlusGross,faceArt};
  } else {
    A.cards = cards;
    A.cardRules = cardRules;
    A.cardRTP = cardRTP;
  }
})(typeof window === 'undefined' ? {} : (window.Arcade ||= {}));
