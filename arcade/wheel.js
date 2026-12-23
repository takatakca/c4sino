/* C4SINO · single-round roulette and multiplier games. Rendering has no say in outcomes. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, half = Math.PI / 2, clamp = (x, max=1) => Math.min(max, Math.max(0, x));
  const range = (size, start=0) => Array.from({length:size}, (_, i) => i + start);
  const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const EU = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const US = [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,'00',1,27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
  const color = n => !n || n==='00' ? 'green' : RED.has(n) ? 'red' : 'black';
  const dialNames = ['Double zero · simulated','Single zero','Electric draw','Quick spin','La partage · En prison'];
  const lang = () => (typeof window !== 'undefined' && window.C4LANG) || 'en';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  function bets(v) {
    const book = [], add = (type,numbers,label) => book.push({
      type, numbers, label:label || numbers.join(' / '), gross:Math.floor(36/numbers.length)
    });
    const seq = range(36,1);
    add('Outside',seq.filter(n=>RED.has(n)),'Red');
    add('Outside',seq.filter(n=>!RED.has(n)),'Black');
    add('Outside',range(18,1),'1–18');
    add('Outside',seq.filter(n=>n%2===0),'Even');
    add('Outside',seq.filter(n=>n%2),'Odd');
    add('Outside',range(18,19),'19–36');
    for (let i=0; i<3; i++) add('Dozen',range(12,i*12+1),['1st 12','2nd 12','3rd 12'][i]);
    for (let i=0; i<3; i++) add('Column',seq.filter(n=>(n-1)%3===i),'Column '+(i+1));
    const slots=v===0 ? [0,'00',...seq] : [0,...seq];
    slots.forEach(n=>add('Straight',[n]));
    const zeros=v===0 ? [[0,'00'],[0,1],[0,2],['00',2],['00',3]] : [[0,1],[0,2],[0,3]];
    zeros.forEach(pair=>add('Split',pair));
    for (const n of seq) {
      if (n%3!==0) add('Split',[n,n+1]);
      if (n<=33) add('Split',[n,n+3]);
      if (n%3===1) {
        add('Street',range(3,n));
        if (n<=31) add('Six line',range(6,n));
      }
      if (n<=33 && n%3!==0) add('Corner',[n,n+1,n+3,n+4]);
    }
    add('Trio',[0,1,2]);
    if (v===0) {
      add('Trio',[0,'00',2]); add('Trio',['00',2,3]);
      add('Top five',[0,'00',1,2,3]);
    } else {
      add('Trio',[0,2,3]); add('First four',[0,1,2,3]);
    }
    return book;
  }
  function bonusNumbers(rand) {
    const left=range(37);
    return [37,36,35].map(length=>left.splice(rand(length),1)[0]);
  }
  // French roulette zero rule: prison === undefined means La partage (half
  // back). Otherwise prison is the second spin: an imprisoned even-money bet
  // returns its stake if the second spin wins for it, and loses otherwise
  // (including a second zero). In this free simulation the second spin is
  // drawn immediately in the same round; in a casino the bet stays in prison
  // for the next spin.
  function pays(v,bet,n,bonus,prison) {
    if (bet.numbers.includes(n)) return v===2 && bet.type==='Straight' ? (bonus.includes(n) ? 104 : 30) : bet.gross;
    if (v===4 && n===0 && bet.type==='Outside')
      return prison === undefined ? .5 : bet.numbers.includes(prison) ? 1 : 0;
    return 0;
  }

  // Racetrack calls expand into ordinary chips. No special payout path.
  function calls(v,book) {
    const wheel=v===0?US:EU, combos=[];
    function pack(type,label,groups){
      const chips=groups.map(group=>book.findIndex(b=>b.numbers.length===group.length && group.every(n=>b.numbers.includes(n))));
      if(chips.includes(-1)) throw new Error('Invalid call bet');
      combos.push({type,label,chips,numbers:[...new Set(groups.flat())]});
    }
    if(v!==0){
      pack('Call bets','Voisins du zéro',[[0,2,3],[0,2,3],[4,7],[12,15],[18,21],[19,22],[25,26,28,29],[25,26,28,29],[32,35]]);
      pack('Call bets','Tiers du cylindre',[[5,8],[10,11],[13,16],[23,24],[27,30],[33,36]]);
      pack('Call bets','Orphelins',[[1],[6,9],[14,17],[17,20],[31,34]]);
      pack('Call bets','Jeu zéro',[[0,3],[12,15],[26],[32,35]]);
    }
    for(const n of (v===0?[0,'00']:[0]).concat(range(36,1))){
      const index=wheel.indexOf(n);
      pack('Neighbours',String(n)+' ± 2',[-2,-1,0,1,2].map(i=>[wheel[(index+i+wheel.length)%wheel.length]]));
    }
    return combos;
  }
  function betRTP(v,type,prisonMode=false) {
    // Boosted single hits also average 36×: (34·30 + 3·104) / 37.
    if(v===0) return (type==='Top five'?35:36)/38;
    if(v===4 && type==='Outside') return prisonMode ? (36+18/37)/37 : 36.5/37;
    return 36/37;
  }
  function ticket(v,book,chips,stake,result,bonus=[],prison) {
    if(!Array.isArray(chips) || !chips.length || chips.length>100 || chips.some(i=>!Number.isInteger(i) || !book[i])) throw new RangeError('Invalid chip list');
    let paid=0,hits=0,expected=0;
    for(const i of chips) {
      const b=book[i], factor=pays(v,b,result,bonus,prison);
      if(factor) hits++;
      paid+=factor*stake;
      expected+=betRTP(v,b.type,prison!==undefined);
    }
    return {paid,hits,expected:expected/chips.length,cost:stake*chips.length};
  }

  const tracks = [
    {name:'Steady flow',goals:[125,150,200,300,500,1000,2500]},
    {name:'Two-stage ascent',goals:[125,150,200,300,500,1000,2500,5000]},
    {name:'Rapid descent',goals:[110,125,150,200,300,400,500]},
    {name:'Gear shifts',goals:[125,150,200,300,500,1000]},
    {name:'Snow steps',goals:[125,150,200,300,400,600,1000]}
  ];
  // First unreachable hundredth. Settlement uses integers so reaching a target
  // exactly always counts. Neither frame rate nor a delayed click changes the draw.
  const limit = roll => Math.max(100,Math.floor(98000000 / roll) + 1);
  const odds = target => Math.floor(98000000/target) / 10000;
  const credits = (ratio,stake) => Math.round(Math.round(ratio*200)*stake/2)/100;
  const percent=(ratio,places=2)=>(ratio*100).toFixed(places)+'%';
  // P(150 reached but not target) and P(target reached) are disjoint.
  // Use actual rounded credit awards for both, including half-cent ties.
  function targetRTP(target,split=false,stake=1,bankAt=150) {
    const reach=Math.floor(98000000/target);
    const bank=split && target>=bankAt;
    const partial=bank ? Math.floor(98000000/bankAt)-reach : 0;
    const award=credits(bank ? (bankAt+target)/200 : target/100,stake);
    return (partial*credits(bankAt/200,stake)+reach*award)/(1000000*stake);
  }
  function wheelRTP(game){
    if(game.type==='crash') return '≈98%';
    return ['92.11–94.74%','97.30%','97.30%','97.30%','97.30–98.65%'][game.variant];
  }
  const snow = [100,110,125,135,150,175,200,250,300,350,400,500,600,800,1000];
  function rise(v,t) {
    t=Math.max(0,t);
    if (v===4) return snow[Math.min(snow.length-1,Math.floor(t/.72))];
    let x=.2*t;
    if (v===1) x=.125*t+.023*t*t;
    if (v===2) x=.39*t;
    if (v===3) {
      let from=100;
      for (const gear of [150,200,300,500,1000]) {
        if (t<1.12) return from + Math.floor((gear-from)*t/1.12);
        if (t<1.72) return gear;
        t-=1.72; from=gear;
      }
      return 1000;
    }
    return Math.min(tracks[v].goals.at(-1),Math.floor(100*Math.exp(x)));
  }
  function phase(v,t,target,bust,split,manual,bankAt=150) {
    const value=Math.min(target,rise(v,t)), lost=value>=bust;
    const bank=split && value>=bankAt && bust>bankAt ? bankAt/200 : 0;
    return {
      done:lost || value===target || manual,
      shown:lost ? Math.max(100, bust-1) : value,
      lost, bank,
      gross:bank+(lost ? 0 : value/(bank ? 200 : 100))
    };
  }
  // Invert the same monotone path the HUD uses, including stepped climbs
  // and flat gear changes. A timer can then settle independently of frames.
  function crossing(v,threshold){
    if(threshold<=100)return 0;
    let lo=0,hi=21;
    for(let i=0;i<33;i++){
      const t=(lo+hi)/2;
      if(rise(v,t)>=threshold)hi=t;
      else lo=t;
    }
    return hi;
  }
  function rules(game) {
    const v=game.variant;
    if (game.type==='crash') {
      const variantText=[
        pick('Steady climb. The optional split banks half your stake at 1.50× and sends the other half to 3×. Early collection before 1.50× takes all. After banking, the first half is protected and the second still runs.',
          'Montée régulière. Le split facultatif encaisse la moitié de votre mise à 1,50× et envoie l’autre moitié à 3×. Encaisser avant 1,50× prend tout. Après l’encaissement, la première moitié est protégée et la deuxième continue.',
          'Subida constante. El split opcional cobra la mitad de tu apuesta a 1,50× y envía la otra mitad a 3×. Cobrar antes de 1,50× toma todo. Tras cobrar, la primera mitad queda protegida y la segunda sigue.'),
        pick('An accelerating ascent with a 50× ceiling. The target remains locked after launch.',
          'Montée accélérée avec plafond 50×. La cible reste verrouillée après le lancement.',
          'Ascenso acelerado con techo 50×. El objetivo queda bloqueado tras el lanzamiento.'),
        pick('Fast descent with a 5× ceiling. Select a target before launch for hands-free collection.',
          'Descente rapide avec plafond 5×. Choisissez une cible avant le lancement pour un encaissement mains libres.',
          'Descenso rápido con techo 5×. Elige un objetivo antes del lanzamiento para cobrar sin manos.'),
        pick('The multiplier pauses briefly at each gear change. You may collect during a pause. Maximum 10×.',
          'Le multiplicateur pause brièvement à chaque changement de vitesse. Vous pouvez encaisser pendant une pause. Maximum 10×.',
          'El multiplicador pausa brevemente en cada cambio de marcha. Puedes cobrar durante una pausa. Máximo 10×.'),
        pick('Every 0.72 seconds the multiplier steps up to a new ledge, stopping at 10×. You can collect on each reached ledge.',
          'Toutes les 0,72 secondes, le multiplicateur monte à un nouveau palier, jusqu’à 10×. Vous pouvez encaisser à chaque palier atteint.',
          'Cada 0,72 segundos el multiplicador sube a un nuevo escalón, hasta 10×. Puedes cobrar en cada escalón alcanzado.')
      ][v];
      return [
        pick('Choose a target, then launch one round. Collect early or your selected target collects automatically. A stop before collection loses the uncollected stake. The clock runs even when the tab is hidden. Collection uses the multiplier when the game handles your click. Animation and device speed do not determine the stop.',
          'Choisissez une cible, puis lancez une manche. Encaissez tôt ou votre cible choisie encaisse automatiquement. Un arrêt avant l’encaissement perd la mise non encaissée. L’horloge roule même quand l’onglet est caché. L’encaissement utilise le multiplicateur au moment où le jeu traite votre clic. L’animation et la vitesse de l’appareil ne déterminent pas l’arrêt.',
          'Elige un objetivo y lanza una ronda. Cobra antes o tu objetivo elegido cobra automáticamente. Una parada antes de cobrar pierde la apuesta no cobrada. El reloj corre aunque la pestaña esté oculta. El cobro usa el multiplicador cuando el juego procesa tu clic. La animación y la velocidad del dispositivo no determinan la parada.'),
        variantText,
        pick('Optional half bank. Choose a first milestone below your final target. Half of the original stake collects there. The rest continues to the final target unless you collect earlier. A stop after banking preserves the first half. Collect before the first milestone to take the entire running amount. This costs one stake in total. The two milestones share the same stop.',
          'Moitié encaissée facultative. Choisissez un premier jalon sous votre cible finale. La moitié de la mise originale s’y encaisse. Le reste continue vers la cible finale sauf encaissement plus tôt. Un arrêt après l’encaissement préserve la première moitié. Encaissez avant le premier jalon pour prendre tout le montant en cours. Coût total : une mise. Les deux jalons partagent le même arrêt.',
          'Mitad cobrada opcional. Elige un primer hito bajo tu objetivo final. La mitad de la apuesta original se cobra allí. El resto sigue al objetivo final salvo cobro antes. Una parada tras cobrar preserva la primera mitad. Cobra antes del primer hito para tomar todo el importe en curso. Costo total: una apuesta. Ambos hitos comparten la misma parada.'),
        pick('A uniform draw from 1 to 1,000,000 sets the stop. Chance of reaching a fixed multiplier m is floor(980,000 ÷ m) in 1,000,000. A 2× target succeeds 49% of the time. Exactly 2% stop immediately. Returns include stake and round to the nearest 0.01 credit, half up.',
          'Un tirage uniforme de 1 à 1 000 000 fixe l’arrêt. La chance d’atteindre un multiplicateur fixe m est floor(980 000 ÷ m) sur 1 000 000. Une cible 2× réussit 49 % du temps. Exactement 2 % s’arrêtent immédiatement. Les retours incluent la mise et arrondissent au 0,01 crédit près, demi vers le haut.',
          'Un sorteo uniforme de 1 a 1.000.000 fija la parada. La probabilidad de alcanzar un multiplicador fijo m es floor(980.000 ÷ m) en 1.000.000. Un objetivo 2× acierta el 49 % de las veces. Exactamente el 2 % se detiene de inmediato. Los retornos incluyen la apuesta y redondean al 0,01 crédito, mitad hacia arriba.'),
        pick('Theoretical return (RTP) is the chance of reaching a target times its gross multiplier. It describes many rounds, never a guaranteed result. The figures below assume automatic collection. Early collection changes the target.',
          'Le retour théorique (RTP) est la chance d’atteindre une cible multipliée par son multiplicateur brut. Il décrit beaucoup de manches, jamais un résultat garanti. Les chiffres ci-dessous supposent un encaissement automatique. Encaisser tôt change la cible.',
          'El retorno teórico (RTP) es la probabilidad de alcanzar un objetivo por su multiplicador bruto. Describe muchas rondas, nunca un resultado garantizado. Las cifras siguientes suponen cobro automático. Cobrar antes cambia el objetivo.'),
        tracks[v].goals.map(n=>(n/100).toFixed(2)+'× · '+percent(targetRTP(n),6)).join('\n'),
        ...(v===0?[pick('Split target · '+percent(targetRTP(300,true),6)+' RTP. The first bank pays 0.75× if 1.50× is reached, plus 1.50× if 3× is reached. Manual collection after banking returns 0.75× plus half the current multiplier, rounded once.',
          'Cible split · RTP '+percent(targetRTP(300,true),6)+'. Le premier encaissement paie 0,75× si 1,50× est atteint, plus 1,50× si 3× est atteint. Encaisser manuellement après retourne 0,75× plus la moitié du multiplicateur courant, arrondi une fois.',
          'Objetivo split · RTP '+percent(targetRTP(300,true),6)+'. El primer cobro paga 0,75× si se alcanza 1,50×, más 1,50× si se alcanza 3×. Cobrar manualmente después devuelve 0,75× más la mitad del multiplicador actual, redondeado una vez.')]:[]),
        pick('Essential rules: collect before the stop or lose the uncollected stake. Exactly 2% of rounds stop immediately at 1.00×. RTP is about 98% at any fixed target and is shown exactly per target above. Virtual credits only, 18+ Québec, no active bonus: wagering none, expiry none, cap none.',
          'Règles essentielles : encaissez avant l’arrêt ou perdez la mise non encaissée. Exactement 2 % des manches s’arrêtent immédiatement à 1,00×. RTP ≈98 % à toute cible fixe, exact par cible ci-dessus. Crédits virtuels seulement, 18 ans et plus au Québec, aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun.',
          'Reglas esenciales: cobra antes de la parada o pierde la apuesta no cobrada. Exactamente el 2 % de las rondas se detiene de inmediato en 1,00×. RTP ≈98 % en cualquier objetivo fijo, exacto por objetivo arriba. Solo créditos virtuales, 18 años o más en Quebec, sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno.')
      ].join('\n\n');
    }
    const intro=[
      pick('A simulated double-zero wheel with 38 equally likely pockets. No live dealer. The top five (0, 00, 1, 2, 3) return 7×.',
        'Roue double-zéro simulée, 38 cases équiprobables. Aucun croupier en direct. Les cinq du haut (0, 00, 1, 2, 3) retournent 7×.',
        'Ruleta simulada de doble cero, 38 casillas equiprobables. Sin crupier en vivo. Los cinco de arriba (0, 00, 1, 2, 3) devuelven 7×.'),
      pick('A single-zero wheel with 37 equally likely pockets.',
        'Roue à un zéro, 37 cases équiprobables.',
        'Ruleta de un cero, 37 casillas equiprobables.'),
      pick('Single zero, 37 equally likely pockets. Every spin draws three distinct boost numbers independently of the result. A straight hit returns 104× on a boost, otherwise 30×. The chance of a boosted hit on a chosen number is 3 in 1,369.',
        'Un zéro, 37 cases équiprobables. Chaque tour tire trois numéros boost distincts, indépendamment du résultat. Un plein retourne 104× sur un boost, sinon 30×. La chance d’un plein boosté sur un numéro choisi est de 3 sur 1 369.',
        'Un cero, 37 casillas equiprobables. Cada giro sortea tres números boost distintos, independientemente del resultado. Un pleno devuelve 104× con boost, si no 30×. La probabilidad de pleno con boost en un número elegido es 3 en 1.369.'),
      pick('Quick single-zero spins with 37 equally likely pockets. Only the animation time changes.',
        'Tours rapides à un zéro, 37 cases équiprobables. Seul le temps d’animation change.',
        'Giros rápidos de un cero, 37 casillas equiprobables. Solo cambia el tiempo de animación.'),
      pick('La partage and En prison on a single-zero wheel with 37 equally likely pockets. Choose the zero rule before spinning. La partage: zero returns half your stake on red, black, even, odd, low and high bets. En prison: on zero those even-money bets are imprisoned and a second spin is drawn immediately in this free simulation (in a casino the bet would stay for the next spin); if the second spin wins for the bet, the stake returns, otherwise it is lost, including on a second zero.',
        'La partage et En prison sur une roue à un zéro, 37 cases équiprobables. Choisissez la règle du zéro avant de spinner. La partage : le zéro rend la moitié de votre mise sur rouge, noir, pair, impair, manque et passe. En prison : sur zéro, ces chances simples sont emprisonnées et un deuxième tour est tiré immédiatement dans cette simulation gratuite (au casino, la mise resterait pour le prochain tour); si le deuxième tour gagne pour le pari, la mise revient, sinon elle est perdue, y compris sur un deuxième zéro.',
        'La partage y En prison en una ruleta de un cero, 37 casillas equiprobables. Elige la regla del cero antes de girar. La partage: el cero devuelve la mitad de tu apuesta en rojo, negro, par, impar, falta y pasa. En prison: con cero, esas apuestas simples quedan encarceladas y un segundo giro se sortea de inmediato en esta simulación gratis (en un casino la apuesta quedaría para el siguiente giro); si el segundo giro gana para la apuesta, esta vuelve, si no se pierde, incluido con un segundo cero.')
    ][v];
    const rtpLine=[
      pick('Theoretical RTP is 36/38 (94.74%) for standard bets and 35/38 (92.11%) for top five.',
        'RTP théorique : 36/38 (94,74 %) pour les paris standard et 35/38 (92,11 %) pour les cinq du haut.',
        'RTP teórico: 36/38 (94,74 %) en apuestas estándar y 35/38 (92,11 %) en los cinco de arriba.'),
      pick('Theoretical RTP is 36/37 (97.30%) for every bet.','RTP théorique : 36/37 (97,30 %) pour chaque pari.','RTP teórico: 36/37 (97,30 %) en cada apuesta.'),
      pick('Theoretical RTP is 36/37 (97.30%) for every bet. On a straight hit the average return is (34 × 30 + 3 × 104) / 37 = 36×.',
        'RTP théorique : 36/37 (97,30 %) pour chaque pari. Sur un plein, le retour moyen est (34 × 30 + 3 × 104) / 37 = 36×.',
        'RTP teórico: 36/37 (97,30 %) en cada apuesta. Con un pleno, el retorno medio es (34 × 30 + 3 × 104) / 37 = 36×.'),
      pick('Theoretical RTP is 36/37 (97.30%) for every bet.','RTP théorique : 36/37 (97,30 %) pour chaque pari.','RTP teórico: 36/37 (97,30 %) en cada apuesta.'),
      pick('Theoretical RTP on even-money outside bets is 36.5/37 (98.65%) with La partage and (36+18/37)/37 (98.61%) with En prison, 36/37 (97.30%) for other bets.',
        'RTP théorique sur les chances simples : 36,5/37 (98,65 %) avec La partage et (36+18/37)/37 (98,61 %) avec En prison, 36/37 (97,30 %) pour les autres paris.',
        'RTP teórico en apuestas simples: 36,5/37 (98,65 %) con La partage y (36+18/37)/37 (98,61 %) con En prison, 36/37 (97,30 %) en las demás apuestas.')
    ][v];
    return [
      intro,
      pick('Reveal now skips the remaining animation and uses the same locked result. Choose Short spin for a faster presentation. Neither setting changes the odds. Tap a number or outside area to place a chip. Use the menus and Add for combinations. Undo removes the last placement. Tap a listed bet to remove one chip. Clear empties your selection. Rebet restores the previous layout without spinning. One chip equals the current stake. Changing the stake reprices all chips. Only Spin costs credits, up to 100 chips per round.',
        'Révéler saute le reste de l’animation et utilise le même résultat verrouillé. Choisissez Tour court pour une présentation plus rapide. Aucun réglage ne change les chances. Touchez un numéro ou une zone extérieure pour placer un jeton. Utilisez les menus et Ajouter pour les combinaisons. Annuler retire le dernier placement. Touchez un pari listé pour retirer un jeton. Effacer vide votre sélection. Remiser restaure la disposition précédente sans spinner. Un jeton égale la mise choisie. Changer la mise recalcule tous les jetons. Seul Spinner coûte des crédits, jusqu’à 100 jetons par manche.',
        'Revelar salta el resto de la animación y usa el mismo resultado bloqueado. Elige Giro corto para una presentación más rápida. Ningún ajuste cambia las probabilidades. Toca un número o una zona exterior para colocar una ficha. Usa los menús y Añadir para combinaciones. Deshacer retira la última colocación. Toca una apuesta listada para retirar una ficha. Borrar vacía tu selección. Reapostar restaura la disposición anterior sin girar. Una ficha equivale a la apuesta elegida. Cambiar la apuesta recalcula todas las fichas. Solo Girar cuesta créditos, hasta 100 fichas por ronda.'),
      pick('Every matching chip pays, even on overlapping bets. Hit chance per bet is covered pockets divided by total pockets. Green pockets are outside 1–36 and neither even nor odd. Neighbours in the menu covers the chosen number and two pockets on each side with five straight chips.',
        'Chaque jeton gagnant paie, même sur des paris qui se chevauchent. La chance par pari est les cases couvertes divisées par les cases totales. Les cases vertes sont hors 1–36, ni paires ni impaires. Voisins dans le menu couvre le numéro choisi et deux cases de chaque côté avec cinq jetons pleins.',
        'Cada ficha ganadora paga, incluso en apuestas solapadas. La probabilidad por apuesta es casillas cubiertas divididas entre casillas totales. Las casillas verdes están fuera de 1–36, ni pares ni impares. Vecinos en el menú cubre el número elegido y dos casillas de cada lado con cinco fichas plenas.')
        +(v===0?'':pick(' Call bets place individual chips on a wheel sector. Voisins du zéro costs 9 chips, Tiers du cylindre 6, Orphelins 5 and Jeu zéro 4. Check each placement in the chip list.',
          ' Les paris annoncés placent des jetons individuels sur un secteur de la roue. Voisins du zéro coûte 9 jetons, Tiers du cylindre 6, Orphelins 5 et Jeu zéro 4. Vérifiez chaque placement dans la liste des jetons.',
          ' Las apuestas anunciadas colocan fichas individuales en un sector de la ruleta. Voisins du zéro cuesta 9 fichas, Tiers du cylindre 6, Orphelins 5 y Jeu zéro 4. Revisa cada colocación en la lista de fichas.')),
      pick('On the racetrack, choose a pocket and 0 to 5 neighbours on each side. The highlighted pockets follow the actual wheel order. Add places one straight chip on each highlighted number. Sector buttons preview their exact chip combinations before you add them. Saved layouts remember chip positions and counts on this device. Restoring a layout adds one group at the current chip value. Undo removes the last group.',
        'Sur la piste, choisissez une case et 0 à 5 voisins de chaque côté. Les cases surlignées suivent l’ordre réel de la roue. Ajouter place un jeton plein sur chaque numéro surligné. Les boutons de secteur prévisualisent leurs combinaisons exactes de jetons avant l’ajout. Les dispositions sauvegardées retiennent positions et nombres de jetons sur cet appareil. Restaurer une disposition ajoute un groupe à la valeur de jeton actuelle. Annuler retire le dernier groupe.',
        'En la pista, elige una casilla y de 0 a 5 vecinos de cada lado. Las casillas resaltadas siguen el orden real de la ruleta. Añadir coloca una ficha plena en cada número resaltado. Los botones de sector previsualizan sus combinaciones exactas de fichas antes de añadirlas. Las disposiciones guardadas recuerdan posiciones y cantidades de fichas en este dispositivo. Restaurar una disposición añade un grupo al valor de ficha actual. Deshacer retira el último grupo.'),
      rtpLine+pick(' The ticket shows the average across all chips. RTP is a long-run average, never a promised return.',
        ' Le ticket montre la moyenne sur tous les jetons. Le RTP est une moyenne à long terme, jamais un retour promis.',
        ' El ticket muestra el promedio de todas las fichas. El RTP es un promedio a largo plazo, nunca un retorno prometido.'),
      pick('Gross returns include the stake. '+(v===2 ? '' : 'Straight 36×, ')+'split 18×, street or trio 12×, corner'+(v===0?'':' or first four')+' 9×, six line 6×, dozen or column 3×, outside 2×. Other results return zero.',
        'Les retours bruts incluent la mise. '+(v===2 ? '' : 'Plein 36×, ')+'cheval 18×, transversale ou trio 12×, carré'+(v===0?'':' ou premier quatre')+' 9×, sixain 6×, douzaine ou colonne 3×, chance extérieure 2×. Les autres résultats retournent zéro.',
        'Los retornos brutos incluyen la apuesta. '+(v===2 ? '' : 'Pleno 36×, ')+'caballo 18×, calle o trío 12×, cuadro'+(v===0?'':' o primer cuatro')+' 9×, seisena 6×, docena o columna 3×, apuesta exterior 2×. Los demás resultados devuelven cero.'),
      [pick('Disclaimer: Studio Roulette is a simulated double-zero wheel. There is no live dealer, no studio and no live stream; it is not a live-casino product.',
          'Avertissement : Studio Roulette est une roue double-zéro simulée. Aucun croupier en direct, aucun studio, aucun direct; ce n’est pas un produit de casino en direct.',
          'Aviso: Studio Roulette es una ruleta simulada de doble cero. Sin crupier en vivo, sin estudio y sin directo; no es un producto de casino en vivo.'),
       '',
       pick('Disclaimer: Volt Roulette is an original variant, not Lightning Roulette. Here exactly 3 boost numbers are drawn every spin and a boosted straight pays 104× (30× otherwise); Lightning Roulette draws 1–5 numbers paying 50×–500×. RTP here is 97.30% on every bet.',
          'Avertissement : Volt Roulette est une variante originale, pas Lightning Roulette. Ici exactement 3 numéros boost par tour, plein boosté 104× (30× sinon); Lightning Roulette tire 1 à 5 numéros payant 50×–500×. RTP ici : 97,30 % sur chaque pari.',
          'Aviso: Volt Roulette es una variante original, no Lightning Roulette. Aquí se sortean exactamente 3 números boost por giro y un pleno con boost paga 104× (30× si no); Lightning Roulette sortea 1–5 números que pagan 50×–500×. RTP aquí: 97,30 % en cada apuesta.'),
       '',
       pick('French roulette zero rules: La partage returns half on zero (RTP 98.65% on even-money bets). En prison imprisons the bet for a second spin drawn immediately here; stake back only if that spin wins for the bet (RTP 98.61%).',
          'Règles du zéro à la française : La partage rend la moitié sur zéro (RTP 98,65 % sur les chances simples). En prison emprisonne la mise pour un deuxième tour tiré immédiatement ici; mise rendue seulement si ce tour gagne pour le pari (RTP 98,61 %).',
          'Reglas del cero en la ruleta francesa: La partage devuelve la mitad con cero (RTP 98,65 % en apuestas simples). En prison encarcela la apuesta para un segundo giro sorteado de inmediato aquí; apuesta devuelta solo si ese giro gana para la apuesta (RTP 98,61 %).')][v],
      pick('Essential rules: one chip equals the current stake, up to 100 chips. Every matching chip pays, including overlaps. Green pockets are outside 1–36. Virtual credits only, 18+ Québec, no active bonus: wagering none, expiry none, cap none.',
        'Règles essentielles : un jeton = la mise choisie, jusqu’à 100 jetons. Chaque jeton gagnant paie, chevauchements inclus. Les cases vertes sont hors 1–36. Crédits virtuels seulement, 18 ans et plus au Québec, aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun.',
        'Reglas esenciales: una ficha = la apuesta elegida, hasta 100 fichas. Cada ficha ganadora paga, incluidos solapamientos. Las casillas verdes están fuera de 1–36. Solo créditos virtuales, 18 años o más en Quebec, sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno.')
    ].filter(Boolean).join('\n\n');
  }

  function node(tag,cls,content) {
    const el=document.createElement(tag);
    if (cls) el.className=cls;
    if (content!=null) el.textContent=content;
    return el;
  }
  function picker(label,options) {
    const el=node('select','rw-menu');
    el.setAttribute('aria-label',label);
    el.replaceChildren(...options.map(([value,title])=>new Option(title,value)));
    return el;
  }
  function gradient(g,stops) {
    stops.forEach((stop,i)=>g.addColorStop(i/(stops.length-1),stop)); return g;
  }
  const radial=(c,x,y,r,...colors)=>gradient(c.createRadialGradient(x,y,0,x,y,r),colors);
  const linear=(c,x,y,w,h,...colors)=>gradient(c.createLinearGradient(x,y,w,h),colors);
  function circle(c,x,y,r,fill,stroke,width=1) {
    c.beginPath(); c.arc(x,y,r,0,TAU);
    if(fill){c.fillStyle=fill; c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function path(c,arr,fill,stroke,width=1) {
    c.beginPath();
    for(let i=0;i<arr.length;i+=2) i===0?c.moveTo(arr[i],arr[i+1]):c.lineTo(arr[i],arr[i+1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  const brass = ['#5c2b0c','#ffcc71','#fff3bc','#a8642d','#633109','#e7a646','#fff4c9','#aa6a2d'];
  const gilt=(c,r)=>linear(c,-r,-r,r,r,...brass);
  const colors={red:'#c62240',green:'#058367',black:'#111421'};
  // A 600-unit wheel cached per game. Only its orientation and the ivory
  // ball are updated during the spin. The ball settles inside the drawn pocket.
  function rotor(c,pockets,v) {
    const step=TAU/pockets.length;
    c.save(); c.translate(300,300);
    const metal=gilt(c,247);
    circle(c,0,0,247,'#170f13',metal,5);
    c.textAlign='center';c.textBaseline='middle';c.font='bold 23px Georgia, serif';
    for(const n of pockets) {
      const paint = colors[color(n)];
      c.beginPath();c.moveTo(0,0);c.arc(0,0,242,-half-step/2,-half+step/2);c.closePath();
      c.fillStyle=linear(c,0,-242,0,-170,paint,paint,'#211119',paint); c.fill();
      c.strokeStyle='#e9bf7d';c.lineWidth=1.4;c.stroke();
      c.fillStyle='#fff8dd';c.fillText(String(n),0,-222,33);
      c.save(); c.rotate(step/2);c.fillStyle='#ffdd98';c.fillRect(-1.7,-205,3.4,34);c.restore();
      c.rotate(step);
    }
    circle(c,0,0,204,null,metal,4);
    const shade = ['#134a3b','#532622','#503165','#302956','#163e52'][v];
    circle(c,0,0,171,radial(c,0,0,171,'#170f12',shade,'#160d14',shade,'#100d12'),metal,5);
    for (let j=0;j<16;j++) {
      path(c,[0,-157,-23,-111,0,-87,23,-111],j%2?'#ffffff08':'#09071330','#f6d78c55',1.3);
      path(c,[0,-146,-8,-110,0,-115,8,-110],'#e3b76077');
      circle(c,0,-161,3,metal);
      c.rotate(TAU/16);
    }
    for (const r of [165,157,99,91]) circle(c,0,0,r,null,metal,2);
    circle(c,0,0,84,radial(c,-22,-32,125,'#626271','#202032','#070812'),metal,6);
    for (let j=0;j<4;j++) {
      path(c,[-16,0,-6,-105,6,-105,16,0],linear(c,-12,0,12,0,...brass),'#321d12',2);
      circle(c,0,-107,14,radial(c,-5,-113,21,'#fffdd2','#ffbe5f','#683112'));
      c.rotate(half);
    }
    circle(c,0,0,45,metal,'#351909',3);
    circle(c,0,0,35,radial(c,-12,-15,48,'#fffce0','#ffdd7c','#a55d1e','#462504'));
    circle(c,-10,-14,8,'#fffbdc');
    c.restore();
  }
  const ease=u=>{const t=clamp(u);return t*t*(3-2*t);};
  function position(pockets,n,progress,from={angle:0,ball:0,r:262},dock=0) {
    // World-space clockwise rotor and counter-rotating ball. Only the dated
    // ticket chooses the pocket. Camera, speed and skips never re-sample it.
    const t=clamp(progress),pitch=TAU/pockets.length;
    const end=pitch*pockets.indexOf(n);
    const revolutions=4*TAU+mod(dock-end-from.angle,TAU);
    const angle=from.angle+revolutions*(1-(1-t)**1.68);
    const travel=12*TAU+mod(from.ball-from.angle-end,TAU);
    const roll=clamp(t/.89), drop=ease((t-.60)/.205);
    const bounce=clamp((t-.755)/.192);
    const wobble=Math.sin(TAU*bounce*2.6)*(1-bounce)**1.65;
    const ball=angle+end+travel*(1-roll)**1.82+pitch*.34*wobble;
    const lift=ease(t/.048);
    const r=from.r+(262-from.r)*lift-74*drop+17*wobble;
    const hop=Math.sin(Math.PI*clamp(t/.062))*34+Math.abs(wobble)*27+
      4*Math.abs(Math.sin((angle-ball)*pockets.length/2))*Math.sin(Math.PI*clamp((t-.665)/.222));
    return {angle,ball,r,hop};
  }
  // A moving pinhole camera projects the sloped bed, the brass fences,
  // raised spindle and ball independently. Pocket labels follow the local
  // tangent plane so they foreshorten naturally on the far side.
  function theatre(c,w,h,v,pockets,pos,stars,u){
    const pitch=TAU/pockets.length;
    const facing=.48*Math.sin(u*4.05-.85)-.12;
    const focus=ease((u-.62)/.285), settle=ease((u-.9)/.1);
    const tilt=.74-.35*ease(u/.32)+.23*ease((u-.44)/.35)-.17*settle;
    const cos=Math.cos(tilt),sin=Math.sin(tilt);
    const scale=Math.min(w/682,h/557)*(.985+.11*Math.sin(u*3.8)+focus*1.21);
    const f=1190;
    function project(r,a,z=0){
      const x=r*Math.sin(a+facing),y=-r*Math.cos(a+facing);
      const d=scale*f/(f-y*sin-z*cos);
      return [x*d,(y*cos-z*sin)*d,d];
    }
    const track=project(199,pos.ball,5);
    const fade=focus*.92;
    const cx=w*(.5+.028*Math.sin(6*u)*(1-focus))-track[0]*fade;
    const cy=h*(.47+.015*Math.sin(4*u))-track[1]*fade;
    const varnish=linear(c,0,0,w,h,'#0b080f','#321726','#160b14','#05050b');
    c.fillStyle=varnish;c.fillRect(0,0,w,h);
    const hue=['#309e81','#df9253','#8066ff','#2f8adc','#197e96'][v];
    c.save();c.globalAlpha=.27;
    glow(c,w*.75,h*.18,w*.64,hue);
    for(let i=0;i<23;i++){
      const k=noise(75+i);
      glow(c,w*mod(i*.361+u*.01,1),h*noise(117+i),2+15*k,'#e5b477');
    }
    c.restore();
    c.save();c.translate(cx,cy);
    const metal=linear(c,-300*scale,-130*scale,257*scale,180*scale,...brass);
    const wood=linear(c,-303*scale,-225*scale,235*scale,140*scale,'#2e130f','#984725','#351314','#160a09','#814224','#311619','#ad562a');
    const green=linear(c,0,-190*scale,0,200*scale,'#e4a767','#4b2215','#ac4d28','#271315');
    function dot(r,a,z,size,fill,stroke){
      const [x,y,d]=project(r,a,z);
      circle(c,x,y,size*d,fill,stroke,.85*d);
    }
    function lathe(r1,z1,r2,z2,fill,steps=96,start=0,sweep=TAU,stroke=null){
      c.beginPath();
      for(let i=0;i<=steps;i++){
        const p=project(r1,start+sweep*i/steps,z1);
        if(!i)c.moveTo(p[0],p[1]);else c.lineTo(p[0],p[1]);
      }
      for(let i=steps;i>=0;i--){
        const p=project(r2,start+sweep*i/steps,z2);c.lineTo(p[0],p[1]);
      }
      c.closePath();c.fillStyle=fill;c.fill('evenodd');
      if(stroke){c.strokeStyle=stroke;c.lineWidth=.8*scale;c.stroke();}
    }
    function panel(points,paint,edge,width=1){
      c.beginPath();
      points.forEach(([x,y],i)=>i===0?c.moveTo(x,y):c.lineTo(x,y));
      c.closePath();c.fillStyle=paint;c.fill();
      if(edge){c.lineWidth=width*scale;c.strokeStyle=edge;c.stroke();}
    }
    function spindleBall(r,a,z,radius){
      const [x,y,d]=project(r,a,z),s=radius*d;
      circle(c,x,y,s,radial(c,x-s*.36,y-s*.5,s*1.55,'#fffde3','#ffd285','#995824','#3b1e12','#fcb64d'),'#3b190e',d);
      circle(c,x-s*.29,y-s*.48,s*.17,'#ffffed');
    }
    // Side faces, beveled timber and the outer track.
    lathe(311,-54,0,-54,'#0c0609');
    lathe(311,-52,311,38,wood,64,half-facing,Math.PI);
    for(const z of [-46,-38,0,9,32])lathe(311,z,311,z+3,metal,64,half-facing,Math.PI);
    lathe(312,36,306,43,metal);
    lathe(306,43,282,43,wood);
    for(let i=0;i<5;i++)lathe(302-i*3,43,301-i*3,43,i%2?'#ffcc8325':'#0900084f');
    lathe(283,43,279,41,metal);
    lathe(279,41,269,22,'#301606');
    lathe(269,22,246,7,green);
    for(let j=0;j<24;j++){
      const a=j*TAU/24;
      dot(292,a,44,2.7,'#fff3b3','#622f10');
      if(j%3===0)panel([project(264,a,25),project(254,a+.026,21),project(249,a,19),project(254,a-.026,21)],metal,'#592412');
    }
    lathe(249,8,243,7,metal);lathe(243,7,167,-4,'#251615');
    for(let i=0;i<pockets.length;i++){
      const code=pockets[i],a=pos.angle+i*pitch,ink=colors[color(code)];
      const start=a-pitch/2;
      lathe(242,7,205,2,ink,4,start,pitch,'#e8ae66');
      lathe(204,1,169,-3,'#100b11',4,start,pitch);
      lathe(201,0,170,-2,ink,4,start+.011,pitch-.022);
      lathe(198,0,171,-2,'#03041088',4,start+.011,pitch-.022);
      const p=project(222,a,6),left=project(222,a-.004,6),right=project(222,a+.004,6);
      const up=project(223,a,6.14),down=project(221,a,5.86);
      c.save();
      c.transform((right[0]-left[0])/1.776,(right[1]-left[1])/1.776,(down[0]-up[0])/2,(down[1]-up[1])/2,p[0],p[1]);
      c.textAlign='center';c.textBaseline='middle';
      c.font='bold 22px Georgia,serif';c.fillStyle='#fff7dc';c.fillText(String(code),0,1,31);
      c.restore();
      panel([project(169,start,-2),project(205,start,3),project(205,start,9),project(169,start,7)],'#755024');
      lathe(205,9,169,7,metal,1,start-.008,.016);
      if(stars.includes(code)){
        lathe(202,3,171,0,'#ffc358',3,start+.018,pitch-.036);
        dot(187,a,4,3,'white');
        if(u<.92){
          const [x,y,d]=project(185,a,8);
          c.save();c.globalAlpha=.38+.24*Math.sin(TAU*9*u+i);
          glow(c,x,y,d*46,'#a597ff');c.restore();
        }
      }
    }
    lathe(206,4,202,5,metal);lathe(172,4,166,7,metal);
    // The bowl slopes upwards towards the turret. Inlaid diamonds rotate
    // with the wheel, while specular highlights stay fixed in the room.
    const tint=['#145a4a','#5d291b','#291345','#202543','#11404d'][v];
    lathe(167,6,71,35,linear(c,-118*scale,-115*scale,109*scale,92*scale,'#120a13',tint,'#12090f',tint,'#291217'));
    for(let j=0;j<16;j++){
      const a=pos.angle+TAU*j/16;
      panel([project(157,a,9),project(119,a+.147,21),project(89,a,30),project(119,a-.147,21)],
        j%2?'#ffc57419':'#150b1259','#f0d48c5e');
      panel([project(151,a,11),project(126,a+.049,19),project(106,a,25),project(126,a-.049,19)],'#c9a15d88');
    }
    for(const r of [161,153,98,86])lathe(r,6+(167-r)*.3,r-1.8,7+(167-r)*.3,metal);
    for(let i=0;i<2;i++){
      const a=i*Math.PI-facing+u*.185;
      lathe(308,44,81,34,'#fff2c807',14,a-.21,.45);
      lathe(284,44,86,33,'#fff9ce0e',12,a-.13,.11);
      const [x,y]=project(290,a,45);
      glow(c,x,y,17*scale,'#f6c567');
    }
    function marble(){
      const r=pos.r,angle=pos.ball,height=Math.max(-1,(r-204)*.14)+Math.max(0,r-244)*.47;
      const floor=project(r,angle,height),p=project(r,angle,height+12+(pos.hop||0));
      const [x,y,d]=p,s=d*11.5;
      c.save();c.translate(floor[0]+4*d,floor[1]+2*d);
      c.scale(1,.64);circle(c,0,0,s*1.24,'#03040a90');c.restore();
      if(u<.62){
        c.save();c.globalAlpha=.29*(1-u/.62);
        lathe(r+3,height+10,r-3,height+10,'#fff5cf',12,angle,.12);
        c.restore();
      }
      circle(c,x,y,s,radial(c,x-s*.31,y-s*.55,s*1.55,'white','#fff6e6','#e6d7b8','#76634c','#efe3b4'),'#761f0a',d*.7);
      circle(c,x-s*.27,y-s*.46,s*.22,'#fff');
      if(u>.911){
        c.save();c.globalAlpha=ease((u-.911)/.05);
        circle(c,x,y,s*1.36,null,'#ffdf87',2.4*d);
        c.restore();
      }
    }
    const front=-Math.cos(pos.ball+facing)>0;
    if(!front)marble();
    lathe(75,34,72,42,metal);
    lathe(72,42,42,63,'#151221');
    lathe(57,53,49,58,metal);
    lathe(43,63,24,68,metal);
    lathe(24,68,18,103,metal,32,half-facing,Math.PI);
    for(let i=0;i<4;i++){
      const a=pos.angle+half*i;
      panel([project(0,a,80),project(83,a-.056,78),project(83,a+.056,78)],metal,'#c99454');
      spindleBall(83,a,78,11);
    }
    spindleBall(0,0,101,22);
    if(front)marble();
    c.restore();
    c.fillStyle=linear(c,0,0,0,h,'#05051759','#05051700','#05051700','#04041063');c.fillRect(0,0,w,h);
  }
  function discharge(c,tip,seed,energy) {
    c.save();
    c.rotate(tip); c.globalCompositeOperation='lighter';
    c.globalAlpha=energy;
    const bolt=[0,-28];
    for(let i=1;i<12;i++){
      const x=(noise(seed+31*i)-.5)*40;
      const y=-28-13*i;
      bolt.push(x,y);
      if(i===3||i===8){
        const side=i===3?1:-1;
        path(c,[x,y,x+18*side,y-10,x+13*side,y-19,x+40*side,y-33],null,'#b88aff',1.8);
      }
    }
    bolt.push(0,-190);
    path(c,bolt,null,'#8036ff55',16);
    path(c,bolt,null,'#5239e99a',7);
    path(c,bolt,null,'#bcdfff',2.2);
    flare(c,0,-191,11,'#769aff');
    c.restore();
  }
  function wheelFace(c,layer,pos,n,lit,bonus,pockets,phase=0,preview=[]) {
    c.clearRect(0,0,600,600);
    c.save(); c.translate(300,300);
    const outer=gilt(c,290);
    circle(c,0,0,294,outer,'#2e160e',2);
    circle(c,0,0,283,radial(c,0,0,283,'#2b1512','#431807','#150c09'),'#331813',3);
    for (const radius of [275,278,281]) circle(c,0,0,radius,null,'#e99d4e66',1);
    circle(c,0,0,274,null,'#f4c777',2);
    circle(c,0,0,260,null,'#000000aa',15);
    for(let j=0;j<24;j++){
      circle(c,0,-287,3.6,'#fff2c8','#906436',.8);
      if(j%3===0) path(c,[0,-280,5,-274,0,-268,-5,-274],outer);
      c.rotate(TAU/24);
    }
    c.save();c.rotate(pos.angle);c.drawImage(layer,-300,-300,600,600);
    for(const id of preview){
      c.save();c.rotate(TAU*pockets.indexOf(id)/pockets.length);
      c.beginPath();c.arc(0,0,190,-half-2.93/pockets.length,-half+2.93/pockets.length);
      c.lineWidth=17;c.strokeStyle='#ffdb69';c.stroke();
      circle(c,0,-190,4,'#fffcdc');c.restore();
    }
    for(const id of bonus){
      c.save();c.rotate(TAU*pockets.indexOf(id)/pockets.length);
      path(c,[0,-201,11,-190,0,-175,-11,-190],'#ffde64','#fffce1',2);
      c.restore();
      if(phase>0 && phase<.93){
        const pulse=phase*3.8+pockets.indexOf(id)/11;
        const power=.27+.66*Math.sin(pulse*Math.PI)**4;
        discharge(c,TAU*pockets.indexOf(id)/pockets.length,Math.floor(pulse*14),power);
      }
    }
    c.restore();
    if(phase>0 && phase<1) {
      c.save();c.rotate(phase*TAU*.55);c.globalCompositeOperation='lighter';
      for(const side of [-1,1]){
        glow(c,side*201,-208,38,'#ff9e24');
        flare(c,side*201,-208,7,'#ffeda4');
      }
      c.restore();
    }
    circle(c,0,0,280,linear(c,-190,-192,192,190,'#fff6dd25','#00000000','#ffffff00','#10072018'));
    if(lit){
      c.save();c.rotate(pos.ball); c.shadowColor='#cc8623';c.shadowBlur=18;
      circle(c,0,-221,21,colors[color(n)],'#fff8ad',3);
      c.save(); c.translate(0,-221); c.rotate(-pos.ball);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffaed';
      c.font='bold 24px Georgia,serif';c.fillText(String(n),0,0); c.restore();c.restore();
      circle(c,0,0,76,colors[color(n)],outer,7);
      circle(c,0,0,66,null,'#fff6c26b',2);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffaed';
      c.font='bold 84px Georgia,serif';c.fillText(String(n),0,0);
    }
    if(!lit && pos.r>240){
      for(let j=1;j<=8;j++){
        c.save();c.rotate(pos.ball+j*.035);
        circle(c,0,-pos.r,11-j*.8,'rgba(255,239,181,'+(9-j)/44+')');c.restore();
      }
    }
    c.rotate(pos.ball);
    circle(c,3,-pos.r+5,14,'#08040ca0');
    circle(c,0,-pos.r,12,radial(c,-4,-pos.r-4,16,'white','#fffcdf','#bcaa87'));
    circle(c,-3,-pos.r-5,3.5,'#fff');
    c.restore();
  }

  function roulette(ctx) {
    const {root,game,button,rand,sound}=ctx, v=game.variant, pockets=v===0?US:EU;
    const el=node('section','rw rw-roulette rw-v'+v), dial=node('div','rw-dial');
    const canvas=node('canvas','rw-wheel'), layer=node('canvas');
    canvas.width=canvas.height=layer.width=layer.height=600;
    canvas.setAttribute('aria-hidden','true');
    rotor(layer.getContext('2d'),pockets,v);
    const c=canvas.getContext('2d');
    const call=node('div','rw-call',dialNames[v]), list=node('div','rw-history');
    list.setAttribute('aria-label','Recent results');
    const badge=node('div','rw-caption',pockets.length+' pockets');
    const meta=node('div','rw-meta');meta.append(badge,call,list);dial.append(canvas,meta);
    const panel=node('div','rw-panel'), field=node('div','rw-felt');
    const book=bets(v), options=book.concat(calls(v,book)), types=[...new Set(options.map(b=>b.type))];
    const menus=node('div','rw-menus');
    const kind=picker('Bet type',types.map(type=>[type,type])), group=picker('Bet selection',[]);
    const readout=node('div','rw-readout'); readout.setAttribute('aria-live','polite');
    const buttons=[];
    function key(i,label,where,cls) {
      const b=book[i], cell=node('button','rw-key '+cls,label || b.label);
      cell.type='button';cell.dataset.bet=i;cell.style.gridArea=where;
      cell.setAttribute('aria-label',b.type+' '+b.label);
      cell.addEventListener('click',()=>place(i));
      buttons.push([cell,i]);field.append(cell);
    }
    const idx=n=>book.findIndex(b=>b.type==='Straight' && b.numbers[0]===n);
    key(idx(0),'',v===0?'3 / 1 / 5 / 2':'1 / 1 / 5 / 2','rw-green');
    if(v===0) key(idx('00'),'','1 / 1 / 3 / 2','rw-green');
    for (let n=1;n<=36;n++) {
      const row=[1,3,2][n%3];
      key(idx(n),'',row+' / '+(2+Math.floor((n-1)/3)),'rw-'+color(n));
    }
    for (let j=0;j<3;j++) {
      key(9+j,'2:1',(3-j)+' / 14','rw-out');
      key(6+j,'','4 / '+(2+4*j)+' / 5 / span 4','rw-out');
    }
    [2,3,0,1,4,5].forEach((i,j)=>key(i,'','5 / '+(2+j*2)+' / 6 / span 2',i<2?'rw-'+['red','black'][i]:'rw-out'));
    const spin=button('Spin',start,true);spin.classList.add('rw-spin');
    const preview=node('span','rw-preview');
    const halo=node('span','rw-rim');
    const housing=node('div','rw-housing');housing.append(canvas,halo);
    dial.prepend(housing);meta.append(preview);
    function ripple(target,cls){
      if(!ctx.motion || !target.animate)return;
      const frames=cls==='button'?
        [{transform:'scale(.94)'},{transform:'scale(1.03)'},{transform:'scale(1)'}]:
        [{filter:'brightness(1.5)'},{filter:'brightness(1)'}];
      target.animate(frames,{duration:cls==='button'?210:370,easing:'ease-out'});
    }
    const footer=node('div','rw-footer');
    let quick=!ctx.motion, land=null, paidLegs=new Map();
    const shorter=button('Short spin',()=>{
      if(ended||busy)return;
      quick=!quick;shorter.setAttribute('aria-pressed',String(quick));sound('click');
    });
    shorter.classList.add('rw-fast');shorter.setAttribute('aria-pressed',String(quick));
    shorter.hidden=!ctx.motion;
    let prisonMode=false;
    if(v===4){
      const zeroRule=button('Zero: La partage',()=>{
        if(busy||ended)return;
        prisonMode=!prisonMode;
        zeroRule.textContent=prisonMode?'Zero: En prison':'Zero: La partage';
        zeroRule.setAttribute('aria-pressed',String(prisonMode));
        sound('click');refresh();
      });
      zeroRule.classList.add('rw-fast');zeroRule.setAttribute('aria-pressed','false');
      zeroRule.title='French roulette zero rule for even-money bets';
      footer.append(zeroRule);
    }
    footer.append(readout,shorter,spin);
    const studio=node('div','rw-studio'), cinema=node('canvas','rw-camera');
    const studioTop=node('div','rw-headline'),studioTime=node('span','rw-studio-time');
    const studioTitle=node('span','rw-stage-title',dialNames[v]);
    const studioFoot=node('div','rw-bottom-bar');
    const studioLabel=node('span','rw-stage-label'),studioFill=node('div','rw-scrub');
    const reveal=button('Reveal now',()=>{if(land)land();});
    reveal.classList.add('rw-reveal');
    cinema.setAttribute('aria-hidden','true');
    studioTop.append(studioTitle,studioTime);studioFoot.append(studioLabel,reveal);
    studio.setAttribute('role','group');studio.setAttribute('aria-label','Wheel in motion');
    studio.append(cinema,studioTop,studioFoot,studioFill);
    studio.hidden=true;const lens=cinema.getContext('2d',{alpha:false});
    const breakdown=node('div','rw-payouts');breakdown.hidden=true;
    const slip=node('div','rw-slip'), edit=node('div','rw-edit'), total=node('strong','rw-total');
    slip.setAttribute('aria-label','Staged chips. Tap a selection to remove one chip.');
    total.setAttribute('aria-live','polite');
    function control(label,name,fn) {
      const b=button(label,()=>{if(!busy && !ended){ripple(b,'button');fn();}});b.classList.add('rw-'+name);return b;
    }
    const add=control('+ Chip','add',()=>place(current));
    const undo=control('Undo','undo',()=>{steps.pop();change();});
    const clear=control('Clear','clear',()=>{steps=[];change();});
    const rebet=control('Rebet','rebet',()=>{if(!steps.length){steps=last.map(row=>row.slice());change();ripple(field,'felt');}});
    edit.append(undo,clear,rebet,total);
    menus.append(kind,group,add);
    const tabs=node('div','rw-tabs'), track=node('div','rw-track'), saved=node('div','rw-saved');
    tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Choose betting layout');
    panel.append(tabs,menus,field,track,saved,slip,edit,footer,breakdown);el.append(dial,panel,studio);root.append(el);
    let current=-1,busy=false,ended=false,raf,watchdog,last=[],steps=[],lastResult;
    let lastPos={angle:0,ball:0,r:262};
    let page=0,radius=2,centre=0,sector=null;
    const pages=['Table','Racetrack','Saved'].map((label,i)=>{
      const tab=control(label,'tab',()=>{
        page=i;
        refresh();illuminate();
      });
      tabs.append(tab);return tab;
    });
    const trackFace=node('div','rw-track-face'), trackMap=node('div','rw-track-map');
    const svg=(name,attrs)=>{
      const e=document.createElementNS('http://www.w3.org/2000/svg',name);
      for(const [k,val] of Object.entries(attrs)) e.setAttribute(k,val);
      return e;
    };
    const diagram=svg('svg',{role:'group','aria-label':'Wheel order · choose a centre pocket'});
    trackMap.append(diagram);
    const trackCells=pockets.map((n,i)=>{
      const g=svg('g',{role:'button',tabindex:i===0?'0':'-1','aria-label':'Pocket '+n});
      const base=svg('path',{fill:colors[color(n)]});
      const label=svg('text',{'text-anchor':'middle',dy:'.35em'});label.textContent=n;
      const mark=svg('circle',{r:3.4});
      g.append(base,label,mark);diagram.append(g);
      function pick(focus){
        if(busy||ended)return;
        centre=i;sector=null;refresh();illuminate();sound('click');
        if(focus)g.focus({preventScroll:true});
      }
      g.addEventListener('click',()=>pick(false));
      g.addEventListener('keydown',e=>{
        if(busy||ended)return;
        if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(true);return;}
        const dir=['ArrowRight','ArrowDown'].includes(e.key)?1:['ArrowLeft','ArrowUp'].includes(e.key)?-1:0;
        if(dir){e.preventDefault();trackCells[mod(i+dir,pockets.length)].pick(true);}
      });
      return {n,g,base,label,mark,pick};
    });
    // Equal arc lengths along the centreline keep the two curved ends in
    // wheel order. A narrower screen uses a vertical oval with larger keys.
    let orientation;
    function fitTrack(){
      if(track.hidden||ended)return;
      const vertical=track.clientWidth<452;
      if(vertical===orientation)return;
      orientation=vertical;trackFace.classList.toggle('rw-vertical',vertical);
      const w=vertical?326:602,h=vertical?384:232, radius=(Math.min(w,h)-59)/2;
      const straight=Math.max(w,h)-Math.min(w,h),halfCircle=Math.PI*radius;
      const perimeter=2*(straight+halfCircle),pitch=perimeter/pockets.length;
      diagram.setAttribute('viewBox','0 0 '+w+' '+h);
      const point=(d,offset)=>{
        let t=mod(d+(vertical?2*straight+1.5*halfCircle:straight/2),perimeter);
        const a=straight/2,r=radius+offset;
        let x,y;
        if(t<straight){x=t-a;y=-r;}
        else if(t<straight+halfCircle){
          const k=(t-straight)/radius;x=a+r*Math.sin(k);y=-r*Math.cos(k);
        }else if(t<2*straight+halfCircle){x=a-(t-straight-halfCircle);y=r;}
        else{
          const k=(t-2*straight-halfCircle)/radius;
          x=-a-r*Math.sin(k);y=r*Math.cos(k);
        }
        return vertical?[w/2-y,h/2+x]:[w/2+x,h/2+y];
      };
      trackCells.forEach(({base,label,mark},i)=>{
        const edge=(sign)=>range(7).map(j=>point(pitch*(i+sign*(j/6-.5)),sign*23));
        base.setAttribute('d','M'+[...edge(1),...edge(-1)].map(p=>p.join(' ')).join(' L')+' Z');
        const [tx,ty]=point(pitch*i,1),[cx,cy]=point(pitch*i,-15);
        label.setAttribute('x',tx);label.setAttribute('y',ty);
        mark.setAttribute('cx',cx);mark.setAttribute('cy',cy);
      });
    }
    const trackObserver=typeof ResizeObserver==='function'?new ResizeObserver(fitTrack):null;
    trackObserver?.observe(trackFace);
    const trackCore=node('div','rw-track-core'),ring=node('div','rw-radius');
    const focusText=node('strong','rw-centre'),radiusText=node('span'),costText=node('span','rw-track-cost');
    function shift(delta){
      radius=clamp(radius+delta,5);sector=null;refresh();illuminate();sound('click');
    }
    const fewer=control('−','fewer',()=>shift(-1)),more=control('+','more',()=>shift(1));
    fewer.setAttribute('aria-label','Fewer neighbours per side');
    more.setAttribute('aria-label','More neighbours per side');
    ring.append(fewer,radiusText,more);
    const addTrack=control('Add','track-add',()=>{
      const group=trackGroup();
      if(steps.flat().length+group.chips.length>100)return;
      steps.push(group.chips.slice());change();ripple(trackFace,'felt');
    });
    costText.setAttribute('aria-live','polite');
    trackCore.append(focusText,ring,costText,addTrack);
    trackFace.append(trackMap,trackCore);track.append(trackFace);
    const sectorStrip=node('div','rw-sector-strip');
    const sectorKeys=options.filter(o=>o.type==='Call bets').map(o=>{
      const key=control(o.label,'sector',()=>{
        sector=sector===o?null:o;refresh();illuminate();sound('click');
      });
      key.append(node('small','',o.chips.length+' chips'));sectorStrip.append(key);
      return [key,o];
    });
    if(sectorKeys.length)track.append(sectorStrip);
    const outline=node('div','rw-neighbours');track.append(outline);
    function trackGroup(){
      if(sector)return sector;
      const numbers=range(2*radius+1).map(k=>pockets[mod(centre+k-radius,pockets.length)]);
      return {chips:numbers.map(idx),numbers,label:'Pocket '+pockets[centre]+(radius?' ± '+radius:'')};
    }
    function drawTrack(cover,total){
      fitTrack();
      const target=trackGroup();
      for(const [i,{n,g}] of trackCells.entries()){
        g.setAttribute('tabindex',i===centre&&!busy?'0':'-1');
        g.setAttribute('aria-pressed',String(target.numbers.includes(n)));
        g.setAttribute('aria-disabled',String(busy));
        g.classList.toggle('rw-current',!sector&&i===centre);
        g.classList.toggle('rw-covered',cover.has(n));
        g.classList.toggle('rw-picked',lastResult===n);
      }
      for(const [key,o] of sectorKeys){
        key.disabled=busy;key.setAttribute('aria-pressed',String(sector===o));
      }
      focusText.textContent=sector?sector.label:'Pocket '+pockets[centre];
      radiusText.textContent=radius+' each side';
      fewer.disabled=busy||radius===0;more.disabled=busy||radius===5;
      ring.hidden=!!sector;
      const count=target.chips.length;
      addTrack.disabled=busy||total+count>100;
      addTrack.textContent='Add '+count+(count===1?' chip':' chips');
      costText.textContent=count*ctx.stake()+' cr · '+target.numbers.length+' / '+pockets.length;
      outline.textContent=target.numbers.join(' · ');
    }
    // A layout contains chip indexes only. Credit balances and settled
    // outcomes never come from the layout file.
    const storeKey='c4free.layouts.v1.'+game.id;
    let presets=[null,null,null],memoryOnly=false;
    const validLayout=a=>Array.isArray(a)&&a.length>0&&a.length<=100&&a.every(i=>Number.isInteger(i)&&i>=0&&i<book.length);
    try{
      const raw=localStorage.getItem(storeKey);
      if(raw&&raw.length<2000){
        const source=JSON.parse(raw);
        if(Array.isArray(source))presets=presets.map((_,i)=>validLayout(source[i])?source[i]:null);
      }
    }catch{memoryOnly=true;}
    const saveHint=node('p','rw-save-hint');saveHint.setAttribute('aria-live','polite');
    function storeLayout(i,data){
      presets[i]=data;
      try{localStorage.setItem(storeKey,JSON.stringify(presets));memoryOnly=false;}catch{memoryOnly=true;}
      refresh();sound('click');
    }
    const slots=presets.map((_,i)=>{
      const row=node('div','rw-save-row'), info=node('div','rw-save-info'),caption=node('strong'),contents=node('small');
      info.append(caption,contents);
      const put=control('Save','save',()=>{
        const chips=steps.flat();
        if(validLayout(chips))storeLayout(i,chips);
      });
      const load=control('Add','load',()=>{
        const chips=presets[i];
        if(!validLayout(chips)||steps.flat().length+chips.length>100)return;
        steps.push(chips.slice());change();ripple(row,'felt');
      });
      const drop=control('×','forget',()=>storeLayout(i,null));
      drop.setAttribute('aria-label','Forget layout '+(i+1));
      row.append(info,put,load,drop);saved.append(row);
      return {caption,contents,put,load,drop};
    });
    saved.append(saveHint);
    function drawSaved(total){
      slots.forEach(({caption,contents,put,load,drop},i)=>{
        const data=presets[i],count=data?.length||0;
        caption.textContent='Layout '+(i+1)+(data?' · '+count+(count===1?' chip':' chips')+' · '+count*ctx.stake()+' cr':' · Empty');
        put.disabled=busy||!total;put.textContent=data?'Replace':'Save';
        drop.disabled=busy||!data;load.disabled=busy||!data||count+total>100;
        const counts=new Map();for(const j of data||[])counts.set(j,(counts.get(j)||0)+1);
        contents.textContent=data?Array.from(counts,([j,n])=>book[j].label+(n>1?' ×'+n:'')).join(' · '):'Stage your bets first';
        contents.title=contents.textContent;
      });
      saveHint.textContent=(memoryOnly?'Stored for this visit. ':'Saved on this device. ')+'Add uses your current chip value. Spin confirms the full ticket.';
    }
    function change() {
      lastResult=undefined;paidLegs.clear();breakdown.hidden=true;
      refresh(); sound('click');illuminate();
    }
    function illuminate(){
      if(busy||ended)return;
      const staged=steps.flat();
      const selection=page===1?trackGroup():options[current];
      const mapped=selection.chips?selection.numbers:[...new Set(staged.flatMap(i=>book[i].numbers))];
      const highlight=mapped.length<=18?mapped:[];
      wheelFace(c,layer,lastPos,lastResult??0,lastResult!==undefined,[],pockets,0,highlight);
      preview.textContent=selection.chips?selection.label+' · '+selection.numbers.length+' pockets':staged.length?'Gold marks covered pockets':'';
      if(!selection.chips && mapped.length>18)preview.textContent=mapped.length+' pockets covered';
    }
    function select(i) {
      if (busy || ended || !options[i]) return;
      const bet=options[i];
      if (options[current]?.type!==bet.type) {
        kind.value=bet.type;
        group.replaceChildren(...options.flatMap((b,j)=>b.type===bet.type?[new Option(b.label,j)]:[]));
      }
      group.value=String(i);
      current=i;
    }
    function place(i) {
      if(busy || ended || !options[i]) return;
      select(i);
      const stack=options[i].chips || [i];
      if(steps.flat().length+stack.length>100){refresh();return;}
      steps.push(stack.slice());change();
      if(stack.length>1)ripple(field,'felt');
      else {
        const entry=buttons.find(([,n])=>n===i);
        if(entry)ripple(entry[0],'button');
      }
      if(slip.lastElementChild)ripple(slip.lastElementChild,'button');
      slip.scrollLeft=slip.scrollWidth;
    }
    function removeOne(i) {
      if(busy || ended)return;
      for(let j=steps.length-1;j>=0;j--){
        const k=steps[j].lastIndexOf(i);
        if(k<0)continue;
        steps[j].splice(k,1);
        if(!steps[j].length)steps.splice(j,1);
        break;
      }
      change();
    }
    function refresh(){
      const chips=steps.flat(), counts=new Map(), bet=options[current];
      for(const i of chips)counts.set(i,(counts.get(i)||0)+1);
      const cover=new Set(chips.flatMap(i=>book[i].numbers));
      pages.forEach((tab,i)=>{tab.disabled=busy;tab.setAttribute('aria-pressed',String(i===page));});
      menus.hidden=field.hidden=page!==0;track.hidden=page!==1;saved.hidden=page!==2;
      if(page===1)drawTrack(cover,chips.length);
      if(page===2)drawSaved(chips.length);
      const toAdd=bet.chips?.length||1;
      add.textContent=toAdd>1?'+'+toAdd+' chips':'+ Chip';
      add.disabled=busy || chips.length+toAdd>100;
      kind.disabled=group.disabled=busy;
      shorter.disabled=busy;
      undo.disabled=clear.disabled=spin.disabled=busy || !chips.length;
      rebet.disabled=busy || !last.length || !!chips.length;
      total.textContent=chips.length+(chips.length===1?' chip':' chips')+' · '+(chips.length*ctx.stake()).toLocaleString('en-CA')+' cr';
      total.title='Chips staged · total credits';
      for(const [cell,j] of buttons){
        const b=book[j], count=counts.get(j)||0;
        cell.disabled=busy || chips.length>=100;
        cell.setAttribute('aria-pressed',String(count>0));
        cell.setAttribute('aria-label',b.type+' '+b.label+(count?' · '+count+' chips':''));
        if(count) cell.dataset.count=count; else delete cell.dataset.count;
        cell.classList.toggle('rw-hit',b.type==='Straight' && cover.has(b.numbers[0]));
        cell.classList.toggle('rw-winner',b.type==='Straight' && b.numbers[0]===lastResult);
        cell.classList.toggle('rw-cashed',paidLegs.has(j));
        if(paidLegs.has(j))cell.title=b.label+' · '+paidLegs.get(j).paid+' returned';
        else cell.removeAttribute('title');
      }
      const elements=Array.from(counts,([i,count])=>{
        const title=book[i].label;
        const chip=node('button','rw-tag',title+' ×'+count);
        chip.type='button';chip.disabled=busy;
        chip.setAttribute('aria-label','Remove one '+title+' chip. '+count+' staged.');
        chip.onclick=()=>removeOne(i);
        return chip;
      });
      if(!elements.length)elements.push(node('span','',page===1?'Choose a centre, then add the highlighted chips.':page===2?'Add a saved layout to stage its chips.':last.length?'Rebet your last layout or place new chips.':'Tap the felt to place chips, or select a bet and add it.'));
      slip.replaceChildren(...elements);
      spin.textContent=busy?'Spinning…':'Spin';
      const selected=page===1?trackGroup().chips:bet.chips || [current];
      const fraction=ticket(v,book,chips.length?chips:selected,1,undefined,[],prisonMode?-1:undefined).expected;
      const gain=bet.chips?bet.numbers.length+' pockets':(v===2 && bet.type==='Straight'?'30× / 104×':bet.gross+'×')+' · '+bet.numbers.length+'/'+pockets.length;
      const preview=chips.length+selected.length>100?'100-chip limit':chips.length?cover.size+'/'+pockets.length+' covered':page===1?trackGroup().label:page===2?'No chips staged':gain;
      add.title='Add '+bet.label+' · '+gain+' · '+percent(betRTP(v,bet.type,prisonMode))+' RTP';
      readout.replaceChildren(node('strong','',preview),node('small','',(chips.length?'Ticket':'Bet')+' RTP '+percent(fraction)));
    }
    kind.onchange=()=>{select(options.findIndex(b=>b.type===kind.value));refresh();illuminate();};
    group.onchange=()=>{select(Number(group.value));refresh();illuminate();};
    root.addEventListener('stakechange',refresh);
    function start() {
      if(busy || ended || !steps.length) return;
      const chips=steps.flat(), stake=ctx.stake();
      const result=pockets[rand(pockets.length)], stars=v===2?bonusNumbers(rand):[];
      const prison=v===4&&prisonMode?pockets[rand(pockets.length)]:undefined;
      const dock=TAU*rand(pockets.length)/pockets.length;
      const slipResult=ticket(v,book,chips,stake,result,stars,prison);
      if(!ctx.begin(chips.length))return;
      const payoutText=result+' '+color(result)+' · '+slipResult.hits+' of '+chips.length+
        (chips.length===1?' chip paid':' chips paid')+' · '+slipResult.paid+' returned'+(stars.length?' · boost '+stars.join(', '):'')+(prison!==undefined&&result===0?' · En prison second spin '+prison:'');
      ctx.resolve?.(slipResult.paid,payoutText,slipResult.cost);
      busy=true;lastResult=undefined;paidLegs.clear();breakdown.hidden=true;
      refresh();
      el.classList.add('rw-spinning');
      preview.textContent=stars.length?'Straight boost · 104×':'Bets locked';
      call.textContent=stars.length?'Boost '+stars.join(' · '):'Ball in play';
      const duration=!ctx.motion?280:quick?1600:[9450,9920,10600,8120,10160][v];
      let lastTick=0, lastIndex=-1,lastRender=-100,lastStage=-1,lastTime=-1;
      let useLens=!!(ctx.motion&&!quick&&lens);
      function resetCamera(){
        const width=studio.clientWidth||650,height=studio.clientHeight||500;
        const scale=Math.min(2,window.devicePixelRatio||1,1200/width);
        cinema.width=Math.round(width*scale);cinema.height=Math.round(height*scale);
        lens.setTransform(scale,0,0,scale,0,0);
        return {width,height};
      }
      let size;
      const hideCamera=()=>{
        if(studio.hidden)return;
        studio.hidden=true;panel.inert=false;dial.inert=false;
        studio.classList.remove('rw-live-camera');
      };
      if(useLens){
        studio.hidden=false;studio.classList.add('rw-live-camera');panel.inert=true;dial.inert=true;
        studioTime.textContent='';studioLabel.textContent='Bets locked · '+slipResult.cost+' cr';
        studioTitle.textContent=stars.length?'Boost · '+stars.join(' · '):dialNames[v];
        studioFill.style.transform='scaleX(0)';
        const bounds=studio.getBoundingClientRect();
        if(bounds.top<0||bounds.bottom>innerHeight)studio.scrollIntoView({block:'center',behavior:'smooth'});
        reveal.focus({preventScroll:true});size=resetCamera();
      }
      const started=performance.now();
      const from={angle:mod(lastPos.angle,TAU),ball:mod(lastPos.ball,TAU),r:lastPos.r};
      function settle(){
        if(ended || !busy)return;
        busy=false;el.classList.remove('rw-spinning');land=null;
        const moveFocus=document.activeElement===reveal;hideCamera();
        cancelAnimationFrame(raf);clearTimeout(watchdog);
        const text=result+' '+color(result);
        const {paid,cost,hits}=slipResult;
        last=steps;steps=[];lastResult=result;
        preview.textContent=stars.includes(result)?'Boost hit · '+result:paid+' credits returned';
        call.textContent=stars.length?'Boost '+stars.join(' · '):text;
        list.prepend(node('span','rw-'+color(result),String(result)));
        if(list.childElementCount>5)list.lastElementChild.remove();
        ctx.finish(paid,payoutText);
        for(const i of chips){
          const factor=pays(v,book[i],result,stars,prison);
          if(!factor)continue;
          const hit=paidLegs.get(i)||{n:0,paid:0,factor};
          hit.n++;hit.paid+=factor*stake;paidLegs.set(i,hit);
        }
        breakdown.replaceChildren();
        if(paidLegs.size){
          for(const [i,leg] of paidLegs){
            const row=node('div','rw-paid-leg');
            row.append(node('span','',book[i].label+' · '+leg.n+' × '+stake+' cr · '+leg.factor+'×'),node('strong','',leg.paid.toLocaleString('en-CA')+' cr'));
            breakdown.append(row);
          }
          breakdown.hidden=false;
          if(hits===1)preview.textContent=book[paidLegs.keys().next().value].label+' · '+paid+' returned';
        }
        refresh();ripple(housing,'felt');sound(paid>=10*cost?'big':paid>cost?'win':paid===cost?'click':'stop');
        if(moveFocus)rebet.focus({preventScroll:true});
      }
      function finishSpin(){
        if(!busy||ended)return;
        lastPos=position(pockets,result,1,from,dock);
        try{wheelFace(c,layer,lastPos,result,true,stars,pockets);}finally{settle();}
      }
      land=finishSpin;
      function frame(){
        if(ended || !busy)return;
        const now=performance.now(),elapsed=now-started,t=clamp(elapsed/duration);
        if(t>=1){finishSpin();return;}
        if(ctx.motion&&now-lastRender>=20){
          lastRender=now;
          lastPos=position(pockets,result,t,from,dock);
          if(useLens){
            try{
              if(size.width!==studio.clientWidth||size.height!==studio.clientHeight)size=resetCamera();
              theatre(lens,size.width,size.height,v,pockets,lastPos,stars,t);
            }catch{useLens=false;hideCamera();}
            const time=Math.ceil((duration-elapsed)/100);
            if(time!==lastTime){
              lastTime=time;studioTime.textContent=(time/10).toFixed(1)+' s';
              studioFill.style.transform='scaleX('+t+')';
            }
          }
          if(!useLens)wheelFace(c,layer,lastPos,result,false,stars,pockets,t);
          const stage=t<.055?0:t<.61?1:t<.765?2:t<.914?3:4;
          if(stage!==lastStage){
            lastStage=stage;
            studioLabel.textContent=['Bets locked · '+slipResult.cost+' cr','Ball on the track','Ball descending','In the pockets',result+' · '+color(result)][stage];
            sound(['slide','roll','drum','drop','chime'][stage],stage);
          }
          const tick=Math.floor((lastPos.angle-lastPos.ball)*pockets.length/TAU);
          if(stage<4&&tick!==lastIndex&&now-lastTick>(stage<2?130:70)){
            sound(stage===3?'drop':'tick',Math.abs(tick)%5);lastIndex=tick;lastTick=now;
          }
        }
        raf=requestAnimationFrame(frame);
      }
      // A throttled tab, user skip and normal landing all share one settlement.
      watchdog=setTimeout(finishSpin,duration+100);
      raf=requestAnimationFrame(frame);sound('spin');
    }
    select(0);refresh();
    wheelFace(c,layer,lastPos,0,false,[],pockets);
    return ()=>{ended=true;trackObserver?.disconnect();root.removeEventListener('stakechange',refresh);cancelAnimationFrame(raf);clearTimeout(watchdog);el.remove();};
  }

  // The illustration follows a tracking camera. Every layer moves at its own
  // speed. These repeatable coordinates are decoration and never supply a draw.
  const noise=i=>((Math.sin(i*7.591+1.73)*15489.131)%1+1)%1;
  const mod=(x,n)=>((x%n)+n)%n;
  const sky=[
    ['#100e30','#5d2739','#ec7729','#ffcb57','#3a1525'],
    ['#06091d','#162665','#5a47be','#ff70ab','#160d36'],
    ['#190c25','#4e1730','#ce2523','#ffac44','#360f25'],
    ['#070a22','#291567','#9b2689','#ff7277','#160935'],
    ['#071634','#105680','#40c9d6','#effdec','#1c3870']
  ];
  const sparks=['#ffda68','#82f6ff','#ff9044','#fd70dc','#a6fff4'];
  function glow(c,x,y,r,rgb) {
    circle(c,x,y,r,radial(c,x,y,r,rgb+'cd',rgb+'45',rgb+'00'));
  }
  function flare(c,x,y,r,ink) {
    glow(c,x,y,2*r,ink);
    path(c,[x-r,y,x-r*.13,y-r*.13,x,y-r*1.5,x+r*.13,y-r*.13,x+r,y,x+r*.13,y+r*.13,x,y+r*1.5,x-r*.13,y+r*.13],'#fffde2');
  }
  function ridge(c,w,y,t,seed,height,paint,snowy) {
    const step=125,off=mod(t,step),first=Math.floor(t/step);
    for (let i=-1;i<=w/step+1;i++) {
      const j=i+seed+first, x=i*step-off, high=y-height*(.38+.62*noise(j));
      const base=y+8*noise(j);
      path(c,[x-step,base,x-25,high+12,x,high,x+21,high+24,x+56,high+47,x+step,y,x+step,380,x-step,380],paint);
      path(c,[x-step,base,x-25,high+12,x,high,x-2,high+32,x-18,high+48,x-21,high+75,x-53,y+34,x-step,y+39],'#08102d66');
      if(snowy){
        path(c,[x-60,high+46,x-25,high+12,x,high,x+21,high+24,x+56,high+47,x+29,high+35,x+36,high+52,x+3,high+21,x-14,high+35,x-11,high+18,x-30,high+27],'#e6fbff');
        path(c,[x,high,x+21,high+24,x+65,high+54,x+86,y,x+63,y-24,x+36,high+56,x+16,high+38],'#78d4ff85');
      } else path(c,[x-30,high+16,x,high,x+21,high+24,x+65,high+56,x+17,high+28,x-3,high+7],'#ffa44177');
    }
  }
  function backdrop(c,v,w,t) {
    const colors=sky[v];
    c.fillStyle=linear(c,0,0,0,360,...colors);c.fillRect(0,0,w,360);
    const sunX=w*.72;
    glow(c,sunX,160,240,sparks[v]);
    for(let j=0;j<118;j++){
      const x=mod(noise(j)*w-t*3,w),y=noise(j+239)*207;
      c.globalAlpha=.6+Math.sin(j+t*1.2)*.24;
      if (j%19===0) flare(c,x,y,3+noise(j)*4,sparks[v]);
      else circle(c,x,y,noise(j+11)*1.4,'#fffde3');
    }
    c.globalAlpha=1;
    if(v===1) {
      const x=w*.45;
      glow(c,x,323,193,'#ffaacc');
      circle(c,x,323,129,radial(c,x+66,246,136,'#ffddc6','#9c5ece','#292355','#100e2c'),'#ffc9e1',3);
      c.save(); c.translate(x,323); c.rotate(-.3);
      for (let i=0;i<9;i++) {
        c.strokeStyle=i%2?'#ffb0e099':'#ffdbefbb'; c.lineWidth=i%3+1;
        c.beginPath(); c.ellipse(0,0,179+i*6,32+i*2,0,-.4,Math.PI+.4); c.stroke();
      }
      c.restore();
      circle(c,w*.86,76,34,radial(c,w*.89,66,50,'#ffdd95','#c166ab','#382c78'));
      return;
    }
    if(v===3) {
      const sx=w*.67;
      c.save();c.beginPath(); c.arc(sx,191,111,0,TAU); c.clip();
      c.fillStyle=linear(c,0,81,0,300,'#fff59c','#ff6e51','#fa147f');
      c.fillRect(sx-115,70,230,85);
      for(let i=0;i<14;i++) c.fillRect(sx-115,157+i*12,230,11-i*.6);
      c.restore();
      for(let i=0;i<=w/36+1;i++) {
        const j=i+Math.floor(t*56/36),x=i*36-mod(t*56,36),h=32+noise(j)*98;
        c.fillStyle=linear(c,0,220-h,0,220,'#271457','#080d2f');
        c.fillRect(x,220-h,35,h);c.fillRect(x+8,220-h-7,15,10);
        c.fillRect(x+13,220-h-19,1,21);
        for(let z=0;z<14;z++){
          if(noise(j*9+z)>.6) continue;
          c.fillStyle=(z+j)%2?'#44e5ff66':'#ff799a99';
          c.fillRect(x+4+(z%3)*10,228-h+Math.floor(z/3)*8,6,3);
        }
      }
      c.fillStyle=linear(c,0,219,0,360,'#0b0a1b','#291748','#092b57');c.fillRect(0,219,w,145);
      c.fillStyle='#7ce4fa'; c.fillRect(0,224,w,2);
      for(let i=0;i<9;i++) {
        const x=mod(i*152-530*t,1368)/1368*(w+190)-180;
        path(c,[x,314,x+126,314,x+107,321,x-19,321],'#73fbff88');
        path(c,[x+15,336,x+162,336],null,'#ff3dab77',3);
        path(c,[x-21,229,x+62,229],null,'#fba5fa',3);
      }
      return;
    }
    const snowy=v===4;
    if (snowy) {
      for(let j=0;j<3;j++){
        c.beginPath(); c.moveTo(0,0);
        for(let x=0;x<w+6;x+=5) {
          const amount=75-j*14+Math.sin(x*.014+j*.33+.55*t)*30+Math.sin(x*.031)*15;
          c.lineTo(x,amount);
        }
        c.lineTo(w,0);c.closePath();
        c.fillStyle=linear(c,0,0,0,109,'#30a8fa00','#64ffdd25','#bffcf317');c.fill();
      }
    }
    circle(c,sunX,170,80,linear(c,0,90,0,242,'#fffeea',snowy?'#89f6ff':'#ffb343'));
    ridge(c,w,270,t*14,9,157,snowy?'#5188b0':v===0?'#944230':'#a32f29',snowy);
    ridge(c,w,310,t*29,31,124,snowy?'#214773':'#40182c',snowy);
    if(snowy){
      for(let i=0;i<w/20+1;i++){
        const x=i*20-mod(t*43,20),h=26+noise(i+Math.floor(t*43/20))*48;
        for(let j=0;j<3;j++) path(c,[x,278-h+j*15,x-16,331-h+j*15,x+16,331-h+j*15],'#0c2952');
      }
      path(c,[0,263,w,316,w,370,0,370],linear(c,0,268,0,360,'#fff','#75c6ed'));
      for(let j=0;j<30;j++){
        const x=mod(noise(j)*w-t*213,w), y=280+54*x/w+noise(j+15)*35;
        path(c,[x,y,x+21,y+2],null,'#f4ffff',3);
      }
    } else {
      ridge(c,w,338,t*70,52,68,'#230f20',false);
      for(let i=0;i<8;i++){
        const x=mod(i*283+t*180,w+180)-94, y=mod(i*127+t*52,246);
        path(c,[x-82,y-24,x,y,x-30,y-7],linear(c,x-78,y,x,y,'#ed411500','#ffdd7c'));
        glow(c,x,y,9,'#ffcc43');
      }
    }
  }
  // Golden Stream. Travel in world space projects onto a winding river.
  // The current, reflected gold, mountain ridges and halo are separate layers.
  function stream(c,w,t,p,ended){
    const sx=w*.7, sy=107, flow=t+.32*t*p;
    c.fillStyle=linear(c,0,0,0,247,'#090c25','#441938','#ce4234','#ff9344','#ffdd78','#2a0f23');
    c.fillRect(0,0,w,360);
    c.save();c.globalCompositeOperation='lighter';
    glow(c,sx,sy,151,'#d04f17');
    for(let i=0;i<31;i++){
      const angle=i*2.39+.019*t, dist=174+noise(i)*298;
      path(c,[sx,sy,sx+Math.cos(angle)*dist,sy+Math.sin(angle)*dist,sx+Math.cos(angle+.04)*dist,sy+Math.sin(angle+.04)*dist],'#ff995710');
    }
    c.restore();
    circle(c,sx,sy,41,linear(c,0,64,0,148,'#fffdca','#ffef94','#ffae32'));
    for(let i=0;i<75;i++){
      const x=mod(noise(i+49)*(w+112)-t*3,w+112)-80,y=noise(i*13+1)*118;
      path(c,[x,y,x+41,y-noise(i)*6,x+98,y-3,x+61,y+2,x+19,y+3],i%2?'#4a102833':'#ff9d492e');
      if(i%3===0)circle(c,x,y*.59,noise(i+19)+.35,'#fff9cf96');
    }
    for(let layer=0;layer<3;layer++){
      const depth=(layer+1)/3,base=159+layer*30;
      const color=['#7d2631','#491c31','#180f22'][layer];
      for(const side of [-1,1]){
        const span=w*.145;
        for(let j=0;j<6;j++){
          const px=sx+side*(span*(j+.55)+depth*12*Math.sin(t*.12));
          const h=20+depth*(63+noise(j*3+layer+side)*122)*Math.min(1,.16+j*.56);
          const x=px+side*span*.23,top=base-h;
          const left=x-span*side*1.28,right=x+span*side*1.45;
          const face=linear(c,x,top,x,base,'#21172e',color,'#100b19');
          path(c,[left,base,x-side*span*.52,top+h*.52,x-side*span*.26,top+h*.21,x,top,x+side*span*.37,top+h*.3,right,base,right,369,left,369],face);
          path(c,[left,base,x-side*span*.52,top+h*.52,x-side*span*.26,top+h*.21,x,top,x+side*span*.17,top+h*.39,x-side*span*.32,top+h*.65,x,base],['#d76243','#833036','#4c2531'][layer]);
          path(c,[x-side*span*.52,top+h*.52,x-side*span*.26,top+h*.21,x,top,x-side*span*.18,top+h*.26,x-side*span*.13,top+h*.39],'#ffb9628c');
          for(let k=0;k<9;k++){
            const off=side*span*(k-4)/8,a=top+h*(noise(k+j)*.23+.1+Math.abs(k-4)*.09);
            path(c,[x+off,a,x+off*1.7-side*14,base,x+off*1.48,base],k%2?'#070c2277':'#f4aa4119');
          }
        }
      }
      c.fillStyle=linear(c,0,base-33,0,base+36,'#ff8a2a00','#e86a2b40','#0f091c00');
      c.fillRect(0,base-33,w,69);
    }
    // Perspective increases speed and width at the camera. Each highlight
    // samples the same channel, so the near and far currents stay connected.
    function project(q,lane=0){
      const z=.47*q/(1-.53*q), y=153+z*241;
      const centre=sx+w*(.018+.135*z)*Math.sin(13*z+.37*t+1.3);
      const radius=w*(.005+.16*z**1.38);
      return [centre+radius*lane,y];
    }
    const section=(lane,extent,ink)=>{
      const points=[];
      for(let i=0;i<=68;i++)points.push(...project(i/68,lane-extent));
      for(let i=68;i>=0;i--)points.push(...project(i/68,lane+extent));
      path(c,points,ink);
    };
    for(const side of [-1,1]){
      for(let j=0;j<27;j++){
        const q=j/27, [x,y]=project(q,side*1.06), [nx,ny]=project(q+.04,side*1.12);
        const spread=side*w*(.067+q*.19)*(.78+noise(j+9)*.67);
        const height=(11+q*87)*noise(j*3+side);
        path(c,[x,y,x+spread,y-height,nx+spread*1.42,ny+21,nx,ny],j%2?'#280f19':'#32151f');
        path(c,[x,y,x+spread,y-height,nx+spread*.42,ny+2],j%2?'#793322':'#452027');
        path(c,[x,y,x+spread*.37,y-height*.34,nx,ny],'#da672154');
      }
    }
    section(0,1.55,'#ff770b31');section(0,1.22,'#ff790949');
    section(0,1.02,'#ffba33');
    section(0,.98,linear(c,0,150,0,390,'#fff993','#ffa612','#dc5004','#ffa913','#8a1809'));
    section(.16,.66,'#ffda464d');
    c.save();c.globalCompositeOperation='lighter';
    for(let i=0;i<27;i++){
      const line=[];
      const lane=2*noise(5+i)-1;
      for(let j=0;j<=52;j++){
        const q=j/52;
        line.push(...project(q,lane+.039*Math.sin(q*22+t*.81+i*2.7)));
      }
      path(c,line,null,i%3===0?'#ffe06b81':'#fff5a138',1+noise(i*29)*2.5);
    }
    for(let i=0;i<82;i++){
      const q=mod(noise(i+30)+flow*(.24+noise(i)*.31),1), lane=(noise(i+71)-.5)*1.96;
      const [x,y]=project(q,lane);
      const from=project(Math.max(0,q-.038),lane);
      path(c,[...from,x,y],null,'#ffd26c99',.42+q*1.7);
      if(i%12===0)flare(c,x,y,3+q*4,'#ffcd46');
    }
    c.restore();
    const [x,base]=project(.68+.10*p);
    const y=base-79-14*p+Math.sin(t*2.7)*5;
    for(let j=0;j<74;j++){
      const u=mod(noise(j)+t*.27,1), dx=Math.sin(7*u+j*5)*76*(1+u*.5);
      const py=base-(6+noise(j+77)*187)*u;
      c.globalAlpha=Math.sin(u*Math.PI);
      if(j%9===0)flare(c,x+dx,py,3.6,'#ff8e12');
      else circle(c,x+dx,py,1+noise(j+17)*1.9,'#ffde76');
    }
    c.globalAlpha=1;
    c.save();c.translate(x,base-2);c.scale(1,.15);
    glow(c,0,0,115,'#ffe637');circle(c,0,0,75,null,'#fff49f89',6);c.restore();
    glow(c,x,y,121,'#fc8d07');
    const z=Math.min(1,w/690)*(.87+.10*p);
    distanceStreaks(c,w,0,t,p);
    wake(c,x,y,0,t,p,z);
    c.save();c.translate(x,y);
    c.scale(z,z);coin(c,t);
    c.restore();
    c.fillStyle=linear(c,0,0,w*.63,0,'#0a0d1bf7','#100e24a8','#0d071400'); c.fillRect(0,0,w,360);
    c.fillStyle=linear(c,0,273,0,360,'#14051500','#07071ddd'); c.fillRect(0,273,w,88);
    if(ended){c.fillStyle='#100b2644'; c.fillRect(0,0,w,360);}
  }
  function coin(c,t) {
    const tip=.52*Math.cos(t*1.97+.42), ell=Math.cos(tip);
    c.save();c.rotate(-.22+.16*Math.sin(t*2.1));c.scale(ell,1);
    const shine=linear(c,-78,-78,77,78,'#572103','#d07307','#fff9ad','#ac4904','#44160d','#ffb52e');
    for (let i=16;i>0;i--) circle(c,-i*Math.sin(tip)*1.6,5,78,i%2?shine:'#8f3a03');
    circle(c,0,0,78,shine,'#ffefa4',3);
    circle(c,0,0,66,radial(c,-29,-34,114,'#ffc855','#b84e07','#662405'),'#713100',3);
    circle(c,0,0,61,null,'#ffd474',1.6);
    for(let j=0;j<60;j++) {
      c.fillStyle=j%2?'#8c3405':'#fff2a5'; c.fillRect(-1.6,-75,3.2,6); c.rotate(TAU/60);
    }
    const diamond=[0,-53,42,0,0,53,-42,0];
    path(c,diamond,'#3819058a',shine,3);
    c.font='900 103px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    c.fillStyle='#6d2902';c.fillText('4',1,9);
    c.fillStyle=linear(c,0,-48,0,45,'#fff9ae','#ffcf54','#b75906','#ffdd5e','#fff49a');
    c.fillText('4',0,5);c.strokeStyle='#fff7ae';c.lineWidth=2;c.strokeText('4',0,5);
    c.save();c.beginPath();c.arc(0,0,77,0,TAU);c.clip();
    const edge=-130+260*mod(.3*t+.59,1);
    c.fillStyle=linear(c,edge-26,0,edge+29,25,'#fffad400','#fffdcc6f','#fffbe500');c.fillRect(-81,-81,162,162);
    c.restore();
    flare(c,47,-59,16+Math.sin(t*4)*6,'#fff48b');
    c.restore();
  }
  // A low orbit seen through a tracking camera. Star travel is projected
  // by depth. The atmosphere, rings and flight path move independently.
  function orbit(c,w,t,p){
    c.fillStyle=linear(c,0,0,0,360,'#010617','#0a1341','#33275f','#ff8144');
    c.fillRect(0,0,w,360);
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<13;j++){
      glow(c,mod(w*.6+mathWave(j)*w*.52-t*9,w),78+Math.cos(j*2.8)*47,120,j%2?'#070a21':'#120716');
    }
    for(let i=0;i<193;i++){
      const d=.18+noise(i+74)**2, speed=(23+2*t)*d;
      const x=mod(noise(i+194)*w-speed*t,w),y=mod(noise(i)*341+speed*t*.83,341);
      path(c,[x,y,x+d*(1+p*8),y-d*(1+p*7)],null,i%3?'#b1d7ffc2':'#fedcbdc4',.4+noise(i+18)*1.3);
      if(i%41===0)flare(c,x,y,3.5,'#85a1ff');
    }
    c.restore();
    const px=w*.86,py=94+t*1.8;
    circle(c,px,py,55,radial(c,px-36,py-21,90,'#ffd4b4','#b45786','#302456','#181733'));
    c.save();c.translate(px,py);c.rotate(-.36);
    for(let i=0;i<6;i++){
      c.beginPath();c.ellipse(0,0,75+5*i,11+i,0,-.89,Math.PI+.89);
      c.strokeStyle=i%2?'#ffc5c7a4':'#d88ede88';c.lineWidth=i%2?3:1;c.stroke();
    }
    c.restore();
    const horizon=182+82*p, cx=w*.41, r=w*.92, cy=horizon+r;
    glow(c,cx+36,horizon-8,132,'#ff9758');
    circle(c,cx+36,horizon-8,24,'#fffad3');
    for(let j=6;j>0;j--)circle(c,cx,cy,r+4*j,null,'#55baff28',8);
    c.save();c.beginPath();c.arc(cx,cy,r,0,TAU);c.clip();
    c.fillStyle=linear(c,0,horizon,0,horizon+196,'#fff8c8','#4ec4ef','#2056b3','#17245b','#050f25');
    c.fillRect(0,horizon,w,307);
    for(let j=0;j<69;j++){
      const x=mod(noise(j)*w-t*23,w),y=horizon+noise(j+39)*152;
      c.fillStyle=j%2?'#b9ece441':'#26779c72';
      c.beginPath();c.ellipse(x,y,19+noise(j+85)*59,1+noise(31+j)*7,.08*Math.sin(j),0,TAU);c.fill();
    }
    c.restore();
    for(let k=0;k<26;k++){
      const x=mod(k*53+t*(k%3+1)*17,w+180)-85,y=317+Math.sin(k*14)*33;
      glow(c,x,y,60+noise(k)*47,k%2?'#7285c6':'#453e81');
    }
    flare(c,cx+39,horizon-10,21,'#ffcb7e');
    function mathWave(i){return Math.sin(i*4.37);}
  }
  function rocket(c,t) {
    c.save(); c.rotate(.43+.1*Math.sin(t*1.2));
    c.save(); c.globalCompositeOperation='lighter';
    for(let i=0;i<55;i++){
      const u=mod(noise(i)+t*1.55,1), x=(noise(i+17)-.5)*(20+66*u);
      path(c,[x,74+u*127,x*.89,65+u*117],null,i%2?'#9beafaac':'#fff0a7c7',1.7);
    }
    c.restore();
    glow(c,0,72,74,'#17cfff');
    for(let j=0;j<5;j++){
      const end=150-j*12+Math.sin(t*28+j)*15, radius=24-j*4;
      path(c,[-radius,65,0,end,radius,65],linear(c,0,65,0,end,'#f3ffff','#68f5ff','#4086ff00'));
    }
    const silver=linear(c,-26,0,27,0,'#a1c4ec','#fff','#dbf8ff','#576694','#344565');
    const blue=linear(c,-31,0,26,0,'#571127','#ff4c48','#a0091c','#4f0721');
    c.fillStyle=silver;c.fillRect(-17,49,34,20);
    for(let i=0;i<4;i++) {c.fillStyle=blue;c.fillRect(-18,52+i*4,36,2);}
    for(let d of [-1,1]){
      path(c,[d*14,2,d*40,29,d*43,66,d*17,49],blue,'#64ecff',2);
      path(c,[d*27,22,d*40,36,d*40,56,d*35,51],'#ff7169');
    }
    c.beginPath(); c.moveTo(0,-96);c.quadraticCurveTo(-43,-55,-20,49);c.lineTo(20,49);c.quadraticCurveTo(43,-55,0,-96);c.fillStyle=silver;c.fill();
    c.beginPath();c.moveTo(-22,-55);c.quadraticCurveTo(-16,-79,0,-96);c.quadraticCurveTo(16,-79,22,-55);
    c.quadraticCurveTo(0,-48,-22,-55);c.fillStyle=linear(c,-20,0,22,0,'#ff4b65','#ffc6b8','#f13b5e','#c6113c');c.fill();
    circle(c,0,-21,18,blue,'#113462',2);
    circle(c,0,-21,14,radial(c,-6,-28,25,'#f6ffff','#64f7ff','#0f427d','#19184b'),'#d1ffff',2);
    c.fillStyle=blue;c.fillRect(-22,35,44,9);c.fillStyle='#f74559';c.fillRect(-22,31,44,3);
    path(c,[-12,16,0,2,12,16,0,11],'#1352a8');
    c.fillStyle='#cc1624';c.fillRect(-20,25,40,4);
    for(let j=0;j<10;j++){
      c.save();c.translate(0,-21);c.rotate(TAU*j/10);
      circle(c,0,16,1.15,'#f2edcc');c.restore();
    }
    c.fillStyle='#ffffffb7';c.fillRect(-16,-44,2,41);
    c.fillStyle='#fff8cc';c.font='bold 10px Georgia,serif';c.textAlign='center';c.fillText('C4',0,44);
    flare(c,0,75,15,'#d8f8ff'); c.restore();
  }
  function asteroidSky(c,w,t,p){
    const travel=t*(1+.17*t);
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<4;j++){
      const x=mod(j*192+travel*362,w+480)-106,y=mod(j*89+travel*176,376);
      path(c,[x-205,y-110,x,y,x-260,y-103],linear(c,x-223,y-110,x,y,'#d81a0100','#ff572aa8'));
      flare(c,x,y,7,'#ff8d16');
    }
    c.restore();
    const h=333-p*49;
    c.fillStyle=linear(c,0,h,0,360,'#fcb714','#bb2810','#3e0712');c.fillRect(0,h,w,130);
    for(let i=0;i<96;i++){
      const x=mod(noise(i+18)*w-travel*34,w),y=h+noise(i)*58;
      path(c,[x,y,x+noise(i*3)*40,y-.9],null,i%2?'#fcb136':'#f4591c',1+noise(i)*3);
    }
    for(let j=0;j<37;j++){
      const x=mod(noise(j)*w-travel*87,w), y=h+21+noise(j+97)*25;
      path(c,[x-14,y+13,x,y-13-noise(j)*41,x+25,y-2,x+37,384,x-14,384],'#170c21');
      path(c,[x-14,y+13,x,y-13-noise(j)*41,x+12,y-14],null,'#ff592b89',2);
    }
    for(let j=0;j<78;j++){
      const u=mod(noise(j*3)+t*(.31+noise(j)*.43),1);
      const x=mod(noise(j)*w-u*130,w), y=h+20-u*110;
      circle(c,x,y,noise(j+83)*2.2,'#ffca5aca');
    }
  }
  function meteor(c,t) {
    c.save(); c.rotate(.55);
    c.save();c.globalCompositeOperation='lighter';
    for(let j=0;j<28;j++){
      const life=mod(noise(j)+t*.94,1),x=-35-275*life,y=(noise(j+81)-.5)*(76+176*life);
      glow(c,x,y,(1-life)*29+9,j%2?'#e63902':'#982207');
      path(c,[x-37,y,x+7,y+1],null,'#ffc26caa',1.6);
    }
    c.restore();
    for (let j=0;j<30;j++){
      const y=55*Math.sin(j*6.1), length=110+noise(j)*247+Math.sin(t*17+j)*18;
      path(c,[-length,y*.75+Math.sin(j)*28,-7,y-13,18,y+10],linear(c,-length,y,-40,y,'#d6330300','#ff5a1e8f',j%2?'#fff391':'#ffa110'));
    }
    glow(c,0,0,125,'#ffb129');
    c.rotate(t*.63);const edges=[];
    for(let j=0;j<13;j++){
      const r=50+noise(j+49)*20;edges.push([Math.cos(j*TAU/13)*r,Math.sin(j*TAU/13)*r]);
    }
    path(c,edges.flat(),'#f6690f','#fff288',8);
    for(let j=0;j<13;j++){
      const a=edges[j],b=edges[(j+1)%13];
      const center=[a[0]*.49+noise(j)*12,a[1]*.65];
      path(c,[0,0,...a,...b],j%2?'#531321':'#832225');
      path(c,[0,0,...center,...b],j%2?'#24132a':'#37121c');
      if(j%3)path(c,[...a,...center,b[0]*.18,b[1]*.24],null,linear(c,...a,0,0,'#ffeb7d','#fc5a06','#9c2422'),2.5);
    }
    for (let j=0;j<12;j++){
      const x=66*noise(j+66)-33,y=66*noise(j+70)-33,r=3+8*noise(j);
      circle(c,x,y,r,radial(c,x-2,y-2,r,'#130e22','#261329','#682424'));
    }
    glow(c,-12,34,17,'#ff892a');
    for(let j=0;j<18;j++){
      const r=65+mod(t*23+noise(j)*73,53),angle=j*1.74-t*.8;
      const x=Math.cos(angle)*r,y=Math.sin(angle)*r;
      const size=2+8*noise(j+21);
      path(c,[x-size,y,x,y-size,x+size,y+3,x+2,y+size],'#4e120c','#ff9a35',1.5);
      path(c,[x-size,y,x,y-size,x+3,y+1],'#ef4117');
    }
    c.restore();
  }
  function speedway(c,w,t,p){
    const vx=w*.68+Math.sin(t*.8)*21,vy=180,travel=t*(.55+t*.032);
    c.fillStyle=linear(c,0,vy,0,365,'#441445','#182059','#100a23','#320e47');
    c.fillRect(0,vy,w,190);
    for(const d of [-1,1]){
      path(c,[vx,vy,vx+d*w,vy-36,vx+d*w,367,vx+d*291,367],'#100c25');
      for(let lane=1;lane<7;lane++){
        path(c,[vx,vy,vx+d*(83+lane*96),370],null,lane===3?'#ff1ca2':'#6f69b6a0',lane===3?5:1);
      }
      for(let j=0;j<10;j++){
        const q=mod(j*.1-travel*.6,1);
        const z=.14*q/(1.14-q), x=vx+d*z*w*.72, y=vy+z*224;
        const beam=40+z*456;
        path(c,[x,y,x,y-beam,x-d*beam*.16,y-beam*1.12],null,'#242240',5+5*z);
        path(c,[x+d*1,y-beam*.12,x+d*1,y-beam,x-d*beam*.16,y-beam*1.12],null,d===1?'#52faff':'#ff42bb',1+3*z);
        glow(c,x,y-beam,16+28*z,d===1?'#30e2ff':'#ff32b7');
        const mark=d*195*z;
        path(c,[vx+mark,vy+z*187,vx+mark*1.25,vy+z*234],null,'#a5ffee',1+z*6);
      }
      for(let n=0;n<40;n++){
        const q=mod(noise(n)+travel*.43,1), u=q*q;
        const x=vx+d*(95+u*w*.62), y=vy+(noise(n+91)-.54)*u*420;
        path(c,[x,y,x+d*(24+u*98),y+(y-vy)*.29],null,n%2?'#63faffbd':'#fd46acb8',.7+p*1.7);
      }
    }
    for(let j=0;j<52;j++){
      const d=noise(j)-.5,z=mod(noise(j+91)-travel*1.1,1)**2;
      path(c,[vx+d*z*w,vy+z*185,vx+d*z*w*.96,vy+z*178],null,'#d186ff7d',1.2);
    }
  }
  function racer(c,t) {
    c.save(); c.translate(0,4+Math.sin(t*24)*.85);c.scale(1.16,1.16);
    const lacquer=linear(c,0,-59,0,47,'#c9ff4c','#468313','#8be92c','#dcff62','#56a816','#164617','#a2f424');
    const glass=linear(c,0,-54,0,-18,'#a0effd','#304063','#091531','#010517');
    const chrome=linear(c,0,-35,0,20,'#d7edff','#4470b7','#1d2341','#5d5c8a');
    c.save();c.translate(0,51);c.scale(1,.17);glow(c,0,0,155,'#9bff23');c.restore();
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      c.fillStyle='#060816';c.fillRect(75,16,29,44);
      for(let k=0;k<6;k++){
        path(c,[76+k*5,44,80+k*5,59],null,'#181d30',2);
      }
      path(c,[0,-57,38,-55,57,-41,76,-18,98,-15,108,8,104,40,89,49,-1,48],lacquer);
      path(c,[0,-51,36,-50,48,-41,66,-19,0,-21],glass,'#3c7c35',1.6);
      path(c,[31,-48,39,-47,58,-23,47,-24],d===1?'#61d1e07d':'#de5cc878');
      path(c,[74,-15,79,-25,104,-32,109,-23,88,-18,82,-11],lacquer,'#112435',2);
      path(c,[0,-16,45,-15,24,6,0,14],'#ceff59');
      path(c,[24,6,55,-16,76,-18,44,9],'#418616');
      path(c,[34,6,72,-20,89,-15,61,-8],lacquer);
      path(c,[28,10,102,-11,99,6,88,18,42,15],'#071526',chrome,1.5);
      path(c,[41,9,96,-5,85,7,58,11],'#e3ffff');
      path(c,[54,8,81,3,85,11,66,12],'#71eeff');
      path(c,[0,19,29,20,54,45,0,46],'#050916');
      path(c,[57,22,98,14,96,39,62,42,48,32],'#071022');
      for(let j=0;j<4;j++)path(c,[60+j*8,23,69+j*8,37],null,'#32395a',2);
      path(c,[0,48,51,43,96,42,112,36,107,48,78,53,0,53],'#040711',chrome,1.2);
      c.globalCompositeOperation='lighter';
      path(c,[68,4,86,3,146,189,50,189],linear(c,71,3,92,170,'#b1f7ff68','#71caf900'));
      glow(c,80,6,21,'#68dcff');flare(c,79,6,9,'#66faff');
      c.restore();
    }
    path(c,[-7,7,7,7,0,17],'#112637','#f5ffcf',1);
    c.fillStyle='#d1ff58'; c.font='bold 9px system-ui,sans-serif';c.textAlign='center';c.fillText('C4',0,35);
    c.restore();
  }
  function powder(c,w,t,p){
    const speed=1+.12*t;
    for(let i=0;i<52;i++){
      const x=mod(noise(i)*w-t*66,w), y=clamp((x/w)*.5+.5)*293+Math.sin(i*2)*27;
      glow(c,x,y,21+noise(i+88)*36,'#e7fdff');
    }
    const lane=w*.67;
    path(c,[0,244,lane-134,272,lane+87,311,w,292,w,360,0,360],linear(c,0,260,0,360,'#f5ffff','#9ac9e8','#446ea0'));
    for(let i=0;i<98;i++){
      const z=.26+noise(i+89)*1.4;
      const x=mod(noise(i)*w-t*90*z*speed,w);
      const y=mod(noise(i+4)*360+t*57*z*speed,360);
      path(c,[x,y,x-z*(4+3*p),y+z*3],null,'#fffefaad',.5+z);
      if(i%13===0)flare(c,x,y,2.6,'#aadbff');
    }
  }
  function rider(c,t) {
    c.save();c.rotate(-.19+Math.sin(t*1.8)*.14);
    for(let i=0;i<50;i++) {
      const dist=mod(211*t+i*53,207);
      circle(c,-65-dist,58+noise(i+7)*dist*.67-26,noise(2*i+1)*5,'#e6fbffcf');
    }
    path(c,[-100,54,-77,65,83,65,103,51,91,68,82,73,-80,73,-96,66],'#162d53','#60f6ff',3);
    path(c,[-50,63,-30,42,-46,12,-22,-2,18,0,45,24,42,46,64,55,62,64,21,63,17,36,-7,28,-10,52,-28,64],'#10243e','#92e5ec',2);
    path(c,[-44,5,-31,-42,-20,-56,4,-66,29,-48,12,-4,-2,7,-30,14],linear(c,-37,-42,14,4,'#fff08b','#ff9928','#f43120'),'#ffcf72',2);
    path(c,[-8,-57,6,-65,41,-41,84,-51,89,-40,40,-23,3,-36],'#ff8522');
    path(c,[-15,-51,-59,-28,-84,-43,-91,-32,-58,-9,-8,-32],'#ff952d');
    path(c,[-34,-30,-24,-37,-6,11,-16,14],'#e7ffed');
    circle(c,14,-76,21,'#132645','#ddfffa',3);
    path(c,[11,-83,37,-81,36,-69,22,-66,9,-73],linear(c,11,-73,36,-73,'#1ab5ed','#d7fffc','#20ccdf'));
    circle(c,87,-47,8,'#163449');circle(c,-89,-39,8,'#163449'); c.restore();
  }
  // Trails are emitted in local 3D space behind each moving object. A
  // depth coordinate determines speed, radius and apparent length. The
  // artwork never reads a future stop or uses the game's random source.
  function wake(c,x,y,v,t,p,z){
    if(t<=0)return;
    const speed=1+p*.67;
    const ink=['#ffb444','#63cfff','#ff5c29','#b5ff68','#eaffff'][v];
    const alpha=ease(t/.28);
    const up=v===1?.43+.1*Math.sin(t*1.2):v===2?.55:v===4?-.17:0;
    c.save();c.translate(x,y);c.rotate(up);c.scale(z,z);
    c.globalCompositeOperation='lighter';
    const segments=22;
    function plume(u,i){
      const angle=TAU*2.2*u-3.7*t+i*Math.PI;
      const bend=Math.sin(angle),depth=Math.cos(angle);
      const d=460/(460+depth*u*97+u*260);
      const r=14+u*64;
      let side=r*bend, dist=u*(339+162*p);
      let dx=0,dy=0;
      if(v===1){dx=side*(.35+.66*u);dy=63+dist;}
      if(v===2){dx=-38-dist;dy=side*(.59+u*.6);}
      if(v===3){dx=(i?1:-1)*(74+dist*1.7);dy=7+dist*.6+side*.17;}
      if(v===4){dx=-59-dist;dy=58-4*u*(1-u)*75+side*.39;}
      if(v===0){
        dx=side*(1.24+u)+Math.sin(t*1.6+u*6)*28*u;
        dy=26+dist*.73;
      }
      return [dx*d,dy*d,d];
    }
    for(let i=0;i<2;i++){
      let prev=plume(0,i);
      for(let j=1;j<=segments;j++){
        const u=j/segments;
        const next=plume(u,i);
        const width=(1-u)*next[2]*(v===4?6:3.4);
        c.globalAlpha=alpha*(1-u)**1.4*(v===0?.34:.54);
        path(c,[prev[0],prev[1],next[0],next[1]],null,ink,Math.max(.3,width*5));
        c.globalAlpha=alpha*(1-u)*.82;
        path(c,[prev[0],prev[1],next[0],next[1]],null,'#fffbdf',Math.max(.32,width*.54));
        prev=next;
      }
    }
    for(let i=0;i<49;i++){
      const u=mod(noise(i*23)+t*(.59+.33*noise(i*3+8))*speed,1);
      const prev=plume(Math.max(0,u-.025-.025*p),i%2),now=plume(u,i%2);
      const billow=(noise(i+71)-.5)*(24+80*u),height=(noise(i+26)-.5)*54;
      c.globalAlpha=alpha*(1-u)*.81;
      path(c,[prev[0]+billow,prev[1]+height,now[0]+billow,now[1]+height],null,ink,.52+1.55*now[2]);
      if(i%9===0)glow(c,now[0]+billow,now[1]+height,3+4*now[2],ink);
    }
    c.restore();
  }
  function distanceStreaks(c,w,v,t,p){
    const speed=[.75,1,1.36,1.46,.84][v],vpX=w*[.69,.73,.72,.67,.62][v],vpY=[139,127,213,129,156][v];
    c.save();c.globalCompositeOperation='lighter';
    const strength=ease(t/.4)*(.52+.34*p);
    for(let j=0;j<56;j++){
      const angle=TAU*noise(57+7*j);
      const depth=mod(noise(j*31)+t*speed*.53,1);
      const r0=.11+noise(j+158)*.32;
      const k=r0/(1.2-depth),tail=r0/(1.2-depth+.095+.05*p);
      const dx=w*.64*Math.sin(angle),dy=253*Math.cos(angle);
      const a=vpX+k*dx,b=vpY+k*dy;
      if(a<.41*w||b>353)continue;
      c.globalAlpha=strength*Math.sin(depth*Math.PI);
      path(c,[vpX+tail*dx,vpY+tail*dy,a,b],null,sparks[v],.45+1.9*depth*depth);
      if(j%7===0)glow(c,a,b,3+5*depth,sparks[v]);
    }
    c.restore();
  }
  function scene(c,w,v,t,progress,ended) {
    if(v===0)return stream(c,w,t,progress,ended);
    if(v===1)orbit(c,w,t,progress);
    else backdrop(c,v,w,t);
    if(v===2)asteroidSky(c,w,t,progress);
    if(v===3)speedway(c,w,t,progress);
    if(v===4)powder(c,w,t,progress);
    const arc=mod(t*.59+.27,1),lift=4*arc*(1-arc);
    const x=v===3?w*.68+Math.sin(t*1.7)*12:w*.71+(progress-.4)*w*.09;
    const y=v===3 ? 235 : v===4 ? 222-69*lift : 171+Math.sin(t*1.8)*9 + [0,-74,95,0,0][v]*(progress-.4);
    for (let i=0;i<36;i++) {
      const d=mod(i*173+t*115,w), py=noise(i+71)*360;
      path(c,[w-d,py,w-d+2+noise(i)*19,py+(v===2?-8:v===4?5:0)],null,sparks[v]+'63',1.6);
    }
    const zoom=clamp(w/610)*(.97+.06*progress);
    distanceStreaks(c,w,v,t,progress);
    wake(c,x,y,v,t,progress,zoom);
    c.save();c.translate(x,y);c.scale(zoom,zoom);
    if(v===4)c.rotate((arc-.5)*lift*.53);
    [coin,rocket,meteor,racer,rider][v](c,t);
    c.restore();
    if(v===4){
      for(let i=0;i<37;i++){
        const u=mod(noise(i)+t*.92,1);
        const x0=x-47-u*228, y0=278-44*Math.sin(u*Math.PI)*noise(i+44)-18*u;
        circle(c,x0,y0,noise(i+19)*6.5,'#f0ffffce');
      }
    }
    c.fillStyle=linear(c,0,0,w*.7,0,'#050a21e8','#050a2199','#050a2100'); c.fillRect(0,0,w,360);
    c.fillStyle=linear(c,0,265,0,360,'#03061600','#030616cc'); c.fillRect(0,264,w,96);
    if(ended){c.fillStyle='#0b0a2638'; c.fillRect(0,0,w,360);}
  }

  function crash(ctx) {
    const {root,game,button,sound}=ctx, v=game.variant, track=tracks[v];
    const el=node('section','rw rw-crash'), screen=node('div','rw-screen'), canvas=node('canvas','rw-canvas');
    el.style.setProperty('--rw-tone',sparks[v]);
    canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d');
    const hud=node('div','rw-hud'), badge=node('div','rw-caption',track.name), number=node('strong','rw-number','1.00×');
    const caption=node('div','rw-note'), rail=node('div','rw-rail'), fill=node('div','rw-fill');
    const mark=node('span','rw-flag');
    rail.setAttribute('role','progressbar');rail.setAttribute('aria-label','Progress towards auto-collect');
    hud.append(badge,number,caption);
    rail.append(fill,mark);screen.append(canvas,hud,rail);
    const controls=node('div','rw-controls'), field=node('label','rw-target');
    const factor=n=>(n/100).toFixed(2)+'×';
    const choices=track.goals.map(n=>[n,factor(n)]);
    if(v===0) choices.push(['split','Split 1.5× / 3×']);
    if(v!==4)choices.push(['custom','Custom target']);
    const menu=picker('Auto-collect at',choices); menu.value='200';
    const stageControls=node('div','rw-plan');
    const custom=node('input','rw-menu rw-custom');
    custom.type='number';custom.min='1.01';custom.max=String(track.goals.at(-1)/100);
    custom.step='0.01';custom.inputMode='decimal';custom.value='2.25';custom.hidden=true;
    custom.setAttribute('aria-label','Custom target multiplier');
    const firstMenu=picker('Bank half at',[]), firstField=node('label','rw-first');
    firstField.append(node('span','rw-label','Bank half'),firstMenu);
    const schedule=node('div','rw-schedule');
    const firstGoal=node('span','rw-first-goal'),endGoal=node('span','rw-end-goal');
    const checkpoint=node('span','rw-checkpoint');
    schedule.append(firstGoal,endGoal);stageControls.append(custom,firstField,schedule);
    rail.append(checkpoint);
    const probability=node('small','rw-probability'), chance=node('span'), expected=node('span','rw-expected');
    probability.append(chance,expected);
    field.append(node('span','rw-label','Auto-collect'),menu);
    const launch=button('Launch',start,true), collect=button('Collect',take,true);
    launch.classList.add('rw-launch');collect.classList.add('rw-collect');collect.disabled=true;
    const routeLight=node('div','rw-flight-light'),routeTip=node('span','rw-route-tip');
    const speedBars=node('div','rw-speed-bars');
    for(let i=0;i<20;i++)speedBars.append(node('i'));
    routeLight.append(speedBars,routeTip);screen.append(routeLight);
    routeLight.setAttribute('aria-hidden','true');
    controls.append(field,probability,launch,collect);
    const recent=node('div','rw-flight-history');
    recent.setAttribute('aria-label','Last six rounds in this game');
    recent.hidden=true;
    el.append(screen,controls,stageControls,recent);root.append(el);
    let frameId, clockId, unlockId, active=false, closed=false, bust=0, stake=0, born=0, target, split, bank=0;
    let bankAt=0,released=true,beat=-1,barCount=-1;
    let renderPeriod=22,bankPulse=null;
    let lastValue=-1,lastPaint=0, artworkTime=0, progress=0, lost=false, units=935;
    function resize(){
      const ratio=Math.min(window.devicePixelRatio || 1,2);
      const w=screen.clientWidth||720,h=screen.clientHeight||275;
      const width=Math.round(w*ratio), height=Math.round(h*ratio);
      if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
      const scale=height/360;
      units=width/scale;
      if(c)c.setTransform(scale,0,0,scale,0,0);
      paint();
    }
    function paint(){
      if(!c || canvas.hidden)return;
      try{
        const startPaint=performance.now();
        scene(c,units,v,artworkTime,progress,lost);
        // Preserve input headroom on slower devices. No simulation clock
        // depends on the art frame rate.
        const spent=performance.now()-startPaint;
        if(spent>10)renderPeriod=Math.min(80,Math.max(renderPeriod,spent*2.2));
      }catch{
        // The text multiplier, deadline and collection remain available.
        canvas.hidden=true;
      }
    }
    const observer=typeof ResizeObserver==='function' ? new ResizeObserver(()=>{if(!closed)resize();}) : null;
    observer?.observe(screen);
    function updateExpected(){
      if(!target)return;
      const selected=targetRTP(target,split,ctx.stake(),bankAt);
      expected.textContent='RTP '+percent(selected,selected===.98?2:6);
      const unit=ctx.stake();
      const amount=credits(split?(target+bankAt)/200:target/100,unit);
      firstGoal.hidden=!split;
      firstGoal.textContent=split?'Half at '+factor(bankAt)+' · '+credits(bankAt/200,unit).toFixed(2)+' cr':'';
      endGoal.textContent='At '+factor(target)+' · '+amount.toFixed(2)+' cr total';
    }
    function setGoal(){
      if (active || closed) return;
      custom.hidden=menu.value!=='custom';
      const preset=menu.value==='split';
      target=preset?300:custom.hidden?Number(menu.value):Math.round(custom.valueAsNumber*100);
      const valid=Number.isInteger(target)&&target>=101&&target<=track.goals.at(-1)&&
        (custom.hidden?track.goals.includes(target):custom.validity.valid);
      custom.setAttribute('aria-invalid',String(!valid));launch.disabled=!released||!valid;
      checkpoint.hidden=true;checkpoint.classList.remove('rw-reached');
      speedBars.style.setProperty('--fill','0%');routeTip.textContent='';
      routeLight.hidden=true;
      firstGoal.classList.remove('rw-reached');
      if(!valid){
        target=0;firstMenu.disabled=true;chance.textContent='Enter 1.01 to '+custom.max;
        expected.textContent='Two decimal places';caption.textContent='Choose a valid target';
        firstGoal.hidden=true;endGoal.textContent='Enter a multiplier';mark.textContent='';return;
      }
      const previous=Number(firstMenu.value)||0;
      const candidates=(v===4?snow:range(9,11).map(n=>n*10).concat(track.goals))
        .filter(n=>n>100&&n<target);
      const gates=[...new Set(candidates)].sort((a,b)=>a-b);
      bankAt=preset?150:gates.includes(previous)?previous:0;
      firstMenu.replaceChildren(new Option('Off','0'),...gates.map(n=>new Option(factor(n),n)));
      firstMenu.value=String(bankAt);firstMenu.disabled=!gates.length;
      split=bankAt>0;
      checkpoint.hidden=!split;
      if(split)checkpoint.style.left=(Math.log(bankAt/100)/Math.log(target/100)*100)+'%';
      mark.textContent=split?'½ at '+factor(bankAt)+'  ·  ½ at '+factor(target):factor(target);
      chance.textContent=split?odds(bankAt).toFixed(2)+'% / '+odds(target).toFixed(2)+'% reach':odds(target).toFixed(2)+'% reach target';
      updateExpected();
      caption.textContent=split?'Bank half, then keep climbing':'Collect early or at target';
      lost=false;progress=0;artworkTime=0;
      badge.textContent=track.name;number.textContent='1.00×';fill.style.width='0%';rail.setAttribute('aria-valuenow','0');
      el.classList.remove('rw-lost','rw-taken');paint();
    }
    root.addEventListener('stakechange',updateExpected);
    menu.onchange=setGoal;custom.oninput=setGoal;
    firstMenu.onchange=()=>{if(menu.value==='split')menu.value='300';setGoal();};
    resize();setGoal();
    function start(event){
      if(active || closed || launch.disabled) return;
      setGoal();
      if(!target || launch.disabled)return;
      stake=ctx.stake();
      const draw=limit(ctx.rand(1000000)+1);
      if(!ctx.begin()) return;
      bust=draw;born=performance.now();bank=0;lastValue=-1;
      active=launch.disabled=menu.disabled=custom.disabled=firstMenu.disabled=true;collect.disabled=false;
      lastPaint=0;beat=-1;barCount=-1;renderPeriod=22;
      routeLight.hidden=false;routeTip.textContent='';el.classList.add('rw-flight');
      badge.textContent=track.name;
      const deadline=born+1000*crossing(v,Math.min(target,bust));
      const firstDeadline=split&&bankAt<bust?born+1000*crossing(v,bankAt):deadline;
      function deadlineReached(){
        if(closed || !active)return;
        const left=(bank?deadline:firstDeadline)-performance.now();
        if(left>0)clockId=setTimeout(deadlineReached,Math.ceil(left));
        else {
          cancelAnimationFrame(frameId);
          advance(false);
          if(active)clockId=setTimeout(deadlineReached,Math.max(1,Math.ceil(deadline-performance.now())));
        }
      }
      clockId=setTimeout(deadlineReached,Math.ceil(firstDeadline-born)+1);
      if(event?.detail===0)collect.focus({preventScroll:true});
      sound('spin');if(ctx.motion)sound(['chime','lift','roll','drum','slide'][v],v);
      advance(false);
    }
    // Capture on initial press. A click generated later by that same action
    // cannot debit, pay twice or collect a subsequent flight.
    let consumedPointer=false;
    collect.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || !active || closed)return;
      consumedPointer=true;
      advance(true);
    });
    collect.addEventListener('keydown',e=>{
      if(e.key!=='Enter' && e.key!==' ')return;
      e.preventDefault();
      if(!e.repeat)advance(true);
    });
    function take(e){
      if(consumedPointer&&e?.detail>0){consumedPointer=false;return;}
      advance(true);
    }
    function advance(manual) {
      if(!active || closed) return;
      const now=performance.now(),elapsed=(now-born)/1000;
      const r=phase(v,elapsed,target,bust,split,manual,bankAt);
      if (r.bank && !bank) {
        bank=r.bank;
        checkpoint.classList.add('rw-reached');firstGoal.classList.add('rw-reached');
        if(!r.done){
          ctx.resolve?.(credits(bank,stake),'Interrupted · half banked at '+factor(bankAt),stake);
          sound('chime',2);
          if(ctx.motion&&checkpoint.animate){
            bankPulse?.cancel();
            bankPulse=checkpoint.animate([{boxShadow:'0 0 0 2px #9bffef'},{boxShadow:'0 0 0 25px #9bffef00'}],{duration:630});
          }
        }
      }
      if (r.done || lastValue!==r.shown) {
        if(!r.done && lastValue>0 && track.goals.some(n=>lastValue<n && r.shown>=n)) sound('tick');
        lastValue=r.shown;
        number.textContent=(r.shown/100).toFixed(2)+'×';
        progress=clamp(Math.log(r.shown/100)/Math.log(target/100));
        fill.style.width=(progress*100).toFixed(2)+'%';
        rail.setAttribute('aria-valuenow',String(Math.floor(progress*100)));
        caption.textContent=bank?credits(bank,stake).toFixed(2)+' credits banked':'Collect early or at target';
        collect.textContent='Collect '+credits(r.gross,stake).toFixed(2);
      }
      const bars=Math.min(20,Math.floor(progress*20));
      if(barCount!==bars||r.done){
        barCount=bars;speedBars.style.setProperty('--fill',(5*bars)+'%');
        routeTip.textContent=r.done?(r.lost?'Stop':manual?'Collected':'Target'):factor(target)+' goal';
      }
      if(!r.done){
        const pulse=Math.floor(elapsed*1.35+progress*4);
        if(pulse!==beat&&ctx.motion&&elapsed>.32){
          beat=pulse;sound(['pin','lift','roll','slide','tick'][v],Math.min(10,Math.round(progress*10)));
        }
        if(ctx.motion&&now-lastPaint>=renderPeriod){
          lastPaint=now;artworkTime=elapsed;lost=false;paint();
        }
        frameId=requestAnimationFrame(()=>advance(false));return;
      }
      active=false;cancelAnimationFrame(frameId);clearTimeout(clockId);
      menu.disabled=custom.disabled=false;firstMenu.disabled=firstMenu.options.length<=1;collect.disabled=true;collect.textContent='Collect';
      // Absorb a second tap even when the draw stopped on the opening frame.
      if(elapsed<.4){
        released=false;unlockId=setTimeout(()=>{released=true;launch.disabled=!target;},400-elapsed*1000);
      }
      else launch.disabled=false;
      const verdict=r.lost?'Stopped':r.shown===target?'At target':'Collected';
      el.classList.remove('rw-flight');
      el.classList.add(r.lost?'rw-lost':'rw-taken');
      badge.textContent=verdict;
      const paid=credits(r.gross,stake);
      caption.textContent=paid?paid.toFixed(2)+' credits returned':'No return';
      const summary=verdict+' at '+number.textContent+(bank?' · half banked at '+factor(bankAt):'')+' · '+paid+' returned';
      ctx.finish(paid,summary);
      // Commit before the final frame or any nonessential effects.
      artworkTime=ctx.motion?elapsed:0;lost=r.lost;paint();
      if(ctx.motion&&number.animate){
        const frames=paid>stake?
          [{transform:'scale(1)'},{transform:'scale(1.05)',offset:.3},{transform:'scale(1)'}]:
          [{opacity:.79},{opacity:1}];
        number.animate(frames,{duration:470,easing:'ease-out'});
      }
      const item=node('span',paid>stake?'rw-up':paid===stake?'rw-even':'rw-down',number.textContent);
      item.title=summary;item.setAttribute('aria-label',summary);
      recent.hidden=false;recent.prepend(item);
      if(recent.childElementCount>6)recent.lastElementChild.remove();
      sound(paid>=10*stake?'big':paid>stake?'win':paid===stake?'click':'stop');
    }
    return ()=>{closed=true;bankPulse?.cancel();root.removeEventListener('stakechange',updateExpected);observer?.disconnect();cancelAnimationFrame(frameId);clearTimeout(clockId);clearTimeout(unlockId);el.remove();};
  }
  if (typeof module!=='undefined' && module.exports) {
    module.exports={EU,US,calls,betRTP,ticket,targetRTP,wheelRTP,color,bets,pays,bonusNumbers,position,limit,odds,rise,phase,crossing,credits,rules,tracks,rotor,wheelFace,scene,crash,roulette};
  }
  if (typeof window!=='undefined') {
    const app=window.Arcade=window.Arcade||{};
    app.wheel=ctx=>ctx.game.type==='roulette'?roulette(ctx):crash(ctx);
    app.wheelRules=rules;
    app.wheelRTP=wheelRTP;
  }
})();
