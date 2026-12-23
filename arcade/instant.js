// C4SINO • Original free-play instant and draw games. All amounts are virtual.
// Outcomes are sampled once with ctx.rand. Animation never supplies entropy.
// ctx.begin and ctx.finish own the ledger. A mount owns one round at a time.
(() => {
  'use strict';
  const A = window.Arcade;
  const lang = () => (typeof window !== 'undefined' && window.C4LANG) || 'en';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  // Half of each symmetric board, edge to centre. All multipliers are exact
  // hundredths. Every stake allowed by the wallet is an integer.
  const risk = ['Calm','Balance','Peak'];
  const boards = {
    8: [[2,1.5,1.2,1,.6],[8,3,1.25,.75,.5],[28,6,1,.25,0]],
    10:[[6,2,1.5,1,.9,.75],[30,8,2.5,1,.5,.4],[80,13,3,.8,.25,0]],
    12:[[8,4,2,1.5,1,.9,.6],[55,12,5,2,1,.6,.1],[240,35,8,2,.5,.1,0]]
  };
  const sizes = Object.keys(boards).map(Number);
  function prizes(n,mode) {
    const half = boards[n][mode];
    return [...half,...half.slice(0,-1).reverse()];
  }
  const wedges = [
    [4, 0, 1, .5, 2, 0, 1, .5, 1.5, 0, 1, .5],
    [8, 0, 0, .5, 0, 0, 2, 0, 0, .5, 0, 0]
  ];
  const tickets = [
    {size: 40, count: 5, draw: 10, pays: [0, 0, 1, 4, 20, 500]},
    {size: 49, count: 6, draw: 6, pays: [0, 0, 1, 20, 200, 12500, 1000000]}
  ];
  const foils = [0, 1, 2, 5, 10, 25, 100];
  const weights = [560, 250, 136, 40, 10, 3, 1];
  const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
  const mult = n => fmt(n) + '×';
  const range = count => Array.from({length: count}, (_, i) => i);
  function choose(n, k) {
    let result = 1;
    for (let i = 1; i <= k; i++) result = result * (n + 1 - i) / i;
    return result;
  }
  // The return is expected gross virtual credits / whole-credit stake. Use
  // integer hundredths and exact counts until the final display division.
  const percent = value => (value*100).toFixed(2)+'%';
  const span = rates => percent(Math.min(...rates)).slice(0,-1)+'–'+percent(Math.max(...rates));
  function expected(pays,ways,total) {
    return pays.reduce((acc,pay,i)=>acc+Math.round(100*pay)*ways(i),0)/(100*total);
  }
  const boardRate = (n,index) => expected(prizes(n,index),i=>choose(n,i),2**n);
  const wheelRate = mode => expected(wedges[mode],()=>1,12);
  const drawRate = ({size,count,draw,pays}) =>
    expected(pays,i=>choose(count,i)*choose(size-count,draw-i),choose(size,draw));
  const minePay = (m,k) => Math.floor(97*choose(25,k)/choose(25-m,k))/100;
  const mineRate = (m,k) => minePay(m,k)*choose(25-m,k)/choose(25,k);
  const mineRates = m => range(25-m).map(i=>mineRate(m,i+1));
  const diceRates = [(15*2+6)/36,(15*2+6)/36,6*5.8/36,18*1.94/36,18*1.94/36];
  const sumWays=total=>6-Math.abs(7-total);
  const sumPay=total=>Math.floor(3492/sumWays(total))/100;
  const sumRates=range(11).map(i=>sumWays(i+2)*sumPay(i+2)/36);
  const foilRate = expected(foils,i=>weights[i],1000);
  const published = [
    span(sizes.flatMap(n=>risk.map((_,i)=>boardRate(n,i)))),
    span([3,5].flatMap(mineRates)), span([...diceRates,...sumRates]), span([0,1].map(wheelRate)),
    ...tickets.map(t=>percent(drawRate(t))), percent(foilRate), percent(960/1000)
  ];
  A.instantRTP = game => published[key(game)];
  function drawRules({size, count, draw, pays}) {
    const returns = pays.map((pay, k) => {
      const chances = choose(count, k) * choose(size - count, draw - k);
      return k + pick(' hits → ',' correspondances → ',' aciertos → ') + mult(pay) + ' (' + fmt(chances) + pick(' ways)',' façons)',' maneras)');
    });
    return pick('Select ' + count + ' numbers from 1–' + size + '. Quick pick chooses a fresh ticket. Choose 1 to 5 different lines. Tap a letter to edit a line, Quick pick to replace just that line or Fill gaps to finish incomplete lines. Each line costs one stake. ' + draw + ' different balls are drawn without replacement for all lines together. Order does not matter. Each return is multiplied by the stake per line. The total is the sum of all line returns. ',
        'Sélectionnez ' + count + ' numéros de 1 à ' + size + '. Choix rapide choisit un nouveau billet. Choisissez 1 à 5 lignes différentes. Touchez une lettre pour modifier une ligne, Choix rapide pour remplacer cette ligne ou Compléter pour finir les lignes incomplètes. Chaque ligne coûte une mise. ' + draw + ' boules différentes sont tirées sans remise pour toutes les lignes ensemble. L’ordre ne compte pas. Chaque retour est multiplié par la mise par ligne. Le total est la somme des retours de toutes les lignes. ',
        'Selecciona ' + count + ' números del 1 al ' + size + '. Elección rápida elige un boleto nuevo. Elige de 1 a 5 líneas distintas. Toca una letra para editar una línea, Elección rápida para reemplazar esa línea o Completar para terminar líneas incompletas. Cada línea cuesta una apuesta. Se sortean ' + draw + ' bolas distintas sin reemplazo para todas las líneas juntas. El orden no importa. Cada retorno se multiplica por la apuesta por línea. El total es la suma de los retornos de todas las líneas. ') +
      (size===49?pick('Double draw uses the same tickets in two independent draws. It costs two stakes per line. All 49 balls are back before the second mix. Both returns count, even when a number repeats across draws. ',
        'Le double tirage utilise les mêmes billets dans deux tirages indépendants. Il coûte deux mises par ligne. Les 49 boules reviennent avant le deuxième mélange. Les deux retours comptent, même si un numéro se répète entre tirages. ',
        'El doble sorteo usa los mismos boletos en dos sorteos independientes. Cuesta dos apuestas por línea. Las 49 bolas vuelven antes de la segunda mezcla. Ambos retornos cuentan, aunque un número se repita entre sorteos. '):'')+
      pick('There are ','Il y a ','Hay ') + fmt(choose(size, draw)) + pick(' equally likely sets.',' ensembles équiprobables.',' conjuntos equiprobables.') + '\n\n' + returns.join('\n') +
      '\n\n' + pick('All tickets have the same odds. RTP is the sum of each multiplier times its number of ways, divided by the total number of sets.',
        'Tous les billets ont les mêmes chances. Le RTP est la somme de chaque multiplicateur fois son nombre de façons, divisée par le nombre total d’ensembles.',
        'Todos los boletos tienen las mismas probabilidades. El RTP es la suma de cada multiplicador por su número de maneras, dividida entre el número total de conjuntos.');
  }
  function levels(sets) {
    return ['Balance', 'Peak'].map((label, i) => '\n' + label + ' · RTP ' + percent(wheelRate(i)) + ' · ' + sets[i].map(mult).join(', ')).join('\n') + '.';
  }
  function key(game) {
    const {variant, type} = game;
    if (!Number.isInteger(variant) || variant < 0 ||
        !(type === 'instant' && variant < 5 || type === 'lottery' && variant < 3)) {
      throw new RangeError('Invalid game variant');
    }
    return type === 'lottery' ? variant + 5 : variant;
  }
  function pinRules() {
    return pick('Choose the rows and risk. Drop 1, 3 or 5 balls in one round. Each ball costs one stake and takes its own independent path. The round returns the sum of the ball awards. Multiple balls can share a bin. Tap a result to trace its path. Inspect any bin before play to see its chance. Each row sends the ball left or right independently with equal probability. Risk changes payouts only. The animation follows the sampled path.',
        'Choisissez les rangées et le risque. Laissez tomber 1, 3 ou 5 boules en une manche. Chaque boule coûte une mise et suit son propre chemin indépendant. La manche retourne la somme des prix des boules. Plusieurs boules peuvent partager une case. Touchez un résultat pour tracer son chemin. Inspectez une case avant de jouer pour voir sa chance. Chaque rangée envoie la boule à gauche ou à droite indépendamment, à probabilité égale. Le risque change seulement les paiements. L’animation suit le chemin tiré.',
        'Elige las filas y el riesgo. Suelta 1, 3 o 5 bolas en una ronda. Cada bola cuesta una apuesta y sigue su propio camino independiente. La ronda devuelve la suma de los premios de las bolas. Varias bolas pueden compartir una casilla. Toca un resultado para trazar su camino. Inspecciona una casilla antes de jugar para ver su probabilidad. Cada fila envía la bola a izquierda o derecha independientemente, con igual probabilidad. El riesgo solo cambia los pagos. La animación sigue el camino sorteado.') + '\n\n' +
      sizes.map(n=>n+pick(' rows · ',' rangées · ',' filas · ')+fmt(2**n)+pick(' equally likely paths. Ways per bin, left to right — ',' chemins équiprobables. Façons par case, de gauche à droite — ',' caminos equiprobables. Maneras por casilla, de izquierda a derecha — ')+
      range(n+1).map(i=>choose(n,i)).join(', ')+'.\n'+risk.map((name,i)=>
        name+' · RTP '+percent(boardRate(n,i))+' · '+prizes(n,i).map(mult).join(', ')).join('\n')).join('\n\n');
  }
  A.instantRules = game => [
    pinRules,
    () => pick('Choose 3 or 5 mines hidden among 25 tiles. Manual play allows you to reveal one tile and collect after any safe pick. Closing the page after at least one gem collects the current multiplier automatically on return; closing before any gem forfeits the stake. Hitting a mine returns zero even if gems were found. In Route mode choose a sequence of tiles before starting. The first mine stops the run. If all selected tiles are safe the last one collects automatically. Hit a mine and the round returns zero. The final safe pick collects automatically.\n\nWith k gems exposed and m mines, the next tile is safe with chance (25 − m − k)/(25 − k). The multiplier is 0.97 divided by the chance of surviving all your picks, rounded down to hundredths.\n\nRTP at a gem target equals this rounded multiplier times the chance of reaching the target from the start. The tracker gives the exact return for that target, displayed to two decimal places.\n\n',
        'Choisissez 3 ou 5 mines cachées parmi 25 tuiles. En jeu manuel, révélez une tuile et encaissez après tout choix sûr. Fermer la page après au moins une gemme encaisse automatiquement le multiplicateur courant au retour; fermer avant toute gemme perd la mise. Toucher une mine retourne zéro même si des gemmes ont été trouvées. En mode Route, choisissez une séquence de tuiles avant de commencer. La première mine arrête la course. Si toutes les tuiles choisies sont sûres, la dernière encaisse automatiquement. Toucher une mine retourne zéro. Le dernier choix sûr encaisse automatiquement.\n\nAvec k gemmes exposées et m mines, la prochaine tuile est sûre avec probabilité (25 − m − k)/(25 − k). Le multiplicateur est 0,97 divisé par la chance de survivre à tous vos choix, arrondi vers le bas au centième.\n\nLe RTP à une cible de gemmes égale ce multiplicateur arrondi fois la chance d’atteindre la cible depuis le départ. Le suivi donne le retour exact pour cette cible, affiché à deux décimales.\n\n',
        'Elige 3 o 5 minas escondidas entre 25 casillas. En juego manual, revela una casilla y cobra tras cualquier elección segura. Cerrar la página tras al menos una gema cobra automáticamente el multiplicador actual al volver; cerrar antes de cualquier gema pierde la apuesta. Tocar una mina devuelve cero aunque se hayan encontrado gemas. En modo Ruta, elige una secuencia de casillas antes de empezar. La primera mina detiene la carrera. Si todas las casillas elegidas son seguras, la última cobra automáticamente. Tocar una mina devuelve cero. La última elección segura cobra automáticamente.\n\nCon k gemas expuestas y m minas, la siguiente casilla es segura con probabilidad (25 − m − k)/(25 − k). El multiplicador es 0,97 dividido entre la probabilidad de sobrevivir a todas tus elecciones, redondeado hacia abajo a centésimas.\n\nEl RTP en un objetivo de gemas es este multiplicador redondeado por la probabilidad de alcanzar el objetivo desde el inicio. El seguimiento da el retorno exacto para ese objetivo, mostrado con dos decimales.\n\n')
      +[3,5].map(m=>m+pick(' mines · RTP ',' mines · RTP ',' minas · RTP ')+span(mineRates(m))+pick(' across all targets',' sur toutes les cibles',' en todos los objetivos')).join('\n'),
    () => pick('Predict whether the front face of your ivory die will roll higher or lower than the red die, or call a tie. Each die is independent.\n\nHigher and lower each occur 15 times in 36 and pay 2×, with stake returned on ties (RTP '+percent(diceRates[0])+').\n\nCalling a tie pays 5.8× if equal (6 in 36, RTP '+percent(diceRates[2])+'). A wrong call returns zero. Odd and Even refer to the sum. Each wins 18 times in 36 and pays 1.94×. Exact total wins on the named sum only. All these bets cost one stake.\n\n',
        'Prédisez si la face avant de votre dé ivoire roulera plus haut ou plus bas que le dé rouge, ou annoncez une égalité. Chaque dé est indépendant.\n\nPlus haut et plus bas arrivent chacun 15 fois sur 36 et paient 2×, mise rendue sur égalité (RTP '+percent(diceRates[0])+').\n\nAnnoncer une égalité paie 5,8× si égal (6 sur 36, RTP '+percent(diceRates[2])+'). Un mauvais choix retourne zéro. Impair et Pair visent la somme. Chacun gagne 18 fois sur 36 et paie 1,94×. Total exact gagne seulement sur la somme nommée. Tous ces paris coûtent une mise.\n\n',
        'Predice si la cara frontal de tu dado marfil saldrá mayor o menor que el dado rojo, o anuncia un empate. Cada dado es independiente.\n\nMayor y menor ocurren cada uno 15 veces en 36 y pagan 2×, con apuesta devuelta en empates (RTP '+percent(diceRates[0])+').\n\nAnunciar un empate paga 5,8× si es igual (6 en 36, RTP '+percent(diceRates[2])+'). Una elección errónea devuelve cero. Impar y Par se refieren a la suma. Cada uno gana 18 veces en 36 y paga 1,94×. Total exacto gana solo con la suma nombrada. Todas estas apuestas cuestan una apuesta.\n\n')
      +sumRates.map((r,i)=>(i+2)+' · '+sumWays(i+2)+pick(' in 36 · ',' sur 36 · ',' en 36 · ')+mult(sumPay(i+2))+' · RTP '+percent(r)).join('\n'),
    () => pick('Choose a wheel. All 12 sectors have equal chances. Choose 1, 2 or 3 fixed pointers. Each costs one stake and pays the sector under it. Two pointers sit opposite each other and three are spaced four sectors apart. They share one spin, so their returns are correlated. The return per credit is unchanged. Sector values, clockwise from the first gold sector, are listed below. ',
        'Choisissez une roue. Les 12 secteurs ont des chances égales. Choisissez 1, 2 ou 3 pointeurs fixes. Chacun coûte une mise et paie le secteur sous lui. Deux pointeurs sont opposés et trois sont espacés de quatre secteurs. Ils partagent un tour, donc leurs retours sont corrélés. Le retour par crédit est inchangé. Les valeurs des secteurs, dans le sens horaire depuis le premier secteur or, sont listées ci-dessous. ',
        'Elige una rueda. Los 12 sectores tienen igual probabilidad. Elige 1, 2 o 3 punteros fijos. Cada uno cuesta una apuesta y paga el sector bajo él. Dos punteros están opuestos y tres están separados por cuatro sectores. Comparten un giro, así que sus retornos están correlacionados. El retorno por crédito no cambia. Los valores de los sectores, en sentido horario desde el primer sector dorado, se listan abajo. ') + levels(wedges),
    () => drawRules(tickets[0]),
    () => drawRules(tickets[1]),
    () => pick('Scratch, tap or use Reveal all to uncover all nine tiles. Find three identical jewels to receive their printed multiplier once. Choose one ticket or a book of three. Each ticket costs one stake and is drawn independently. Open the book once and reveal each ticket in turn. The sum of the awards is credited once, after the last ticket.\n\nChances per ticket\n',
        'Grattez, touchez ou utilisez Tout révéler pour découvrir les neuf tuiles. Trouvez trois joyaux identiques pour recevoir leur multiplicateur imprimé une fois. Choisissez un billet ou un carnet de trois. Chaque billet coûte une mise et est tiré indépendamment. Ouvrez le carnet une fois et révélez chaque billet à tour de rôle. La somme des prix est créditée une fois, après le dernier billet.\n\nChances par billet\n',
        'Rasca, toca o usa Revelar todo para descubrir las nueve casillas. Encuentra tres joyas iguales para recibir su multiplicador impreso una vez. Elige un boleto o un libro de tres. Cada boleto cuesta una apuesta y se sortea independientemente. Abre el libro una vez y revela cada boleto por turno. La suma de premios se acredita una vez, tras el último boleto.\n\nProbabilidades por boleto\n')
      + weights.map((w, i) => mult(foils[i]) + ' · ' + w + pick(' in 1,000',' sur 1 000',' en 1.000')).join('\n')
      + pick('\n\nA ticket without a trio returns zero. Weighted payouts total 997 credits per 1,000 credits staked on average.',
        '\n\nUn billet sans trio retourne zéro. Les paiements pondérés totalisent 997 crédits par 1 000 crédits misés en moyenne.',
        '\n\nUn boleto sin trío devuelve cero. Los pagos ponderados suman 997 créditos por cada 1.000 créditos apostados en promedio.'),
    () => pick('Choose three digits including repeats and leading zeros. Add up to four extra distinct lines, one stake each. The same draw and order setting apply to all lines. In Any order, permutations of a line are duplicates. Balls are drawn independently from 0 to 9.\n\nExact order pays 960× (1 in 1,000). Any order pays 160× with all distinct digits (6 in 1,000), 320× for one pair (3 in 1,000), or 960× for three identical digits (1 in 1,000). Otherwise the return is zero.\n\nEach choice returns 960 credits per 1,000 credits staked on average.',
        'Choisissez trois chiffres, répétitions et zéros initiaux inclus. Ajoutez jusqu’à quatre lignes distinctes de plus, une mise chacune. Le même tirage et le même réglage d’ordre s’appliquent à toutes les lignes. En ordre libre, les permutations d’une ligne sont des doublons. Les boules sont tirées indépendamment de 0 à 9.\n\nOrdre exact paie 960× (1 sur 1 000). Ordre libre paie 160× avec trois chiffres distincts (6 sur 1 000), 320× pour une paire (3 sur 1 000), ou 960× pour trois chiffres identiques (1 sur 1 000). Sinon le retour est zéro.\n\nChaque choix retourne 960 crédits par 1 000 crédits misés en moyenne.',
        'Elige tres dígitos, incluidas repeticiones y ceros iniciales. Añade hasta cuatro líneas distintas extra, una apuesta cada una. El mismo sorteo y ajuste de orden aplican a todas las líneas. En cualquier orden, las permutaciones de una línea son duplicados. Las bolas se sortean independientemente del 0 al 9.\n\nOrden exacto paga 960× (1 en 1.000). Cualquier orden paga 160× con tres dígitos distintos (6 en 1.000), 320× por un par (3 en 1.000), o 960× por tres dígitos iguales (1 en 1.000). Si no, el retorno es cero.\n\nCada elección devuelve 960 créditos por cada 1.000 créditos apostados en promedio.')
  ][key(game)]() + '\n\n' + [
    pick('Warning: Plinko RTP varies with rows and risk (see table above, from about 92.19%). The badge in the game shows the exact RTP of the mode you selected; changing risk changes the RTP, not only the variance.',
      'Avertissement : le RTP Plinko varie selon rangées et risque (tableau ci-dessus, dès ≈92,19 %). Le badge dans le jeu montre le RTP exact du mode choisi; changer le risque change le RTP, pas seulement la variance.',
      'Aviso: el RTP de Plinko varía según filas y riesgo (tabla arriba, desde ≈92,19 %). La insignia en el juego muestra el RTP exacto del modo elegido; cambiar el riesgo cambia el RTP, no solo la varianza.'),
    pick('Closing rule: after at least one gem, closing the page collects the current multiplier on return. Before any gem, the stake is forfeited. A mine returns zero.',
      'Règle de fermeture : après au moins une gemme, fermer la page encaisse le multiplicateur courant au retour. Avant toute gemme, la mise est perdue. Une mine retourne zéro.',
      'Regla de cierre: tras al menos una gema, cerrar la página cobra el multiplicador actual al volver. Antes de cualquier gema, la apuesta se pierde. Una mina devuelve cero.'),
    pick('Warning: RTP varies by bet type (see list above). The badge shows the range; each bet lists its exact RTP.',
      'Avertissement : le RTP varie selon le pari (liste ci-dessus). Le badge montre la fourchette; chaque pari affiche son RTP exact.',
      'Aviso: el RTP varía según la apuesta (lista arriba). La insignia muestra el rango; cada apuesta muestra su RTP exacto.'),
    pick('Warning: Wheel RTP varies by wheel (Balance 100%, Peak about 91.67%). The badge in the game shows the exact RTP of the wheel you selected; changing wheel changes the RTP, not only the variance. Pointers share one spin and are correlated.',
      'Avertissement : le RTP de la roue varie selon la roue (Balance 100 %, Peak ≈91,67 %). Le badge montre le RTP exact de la roue choisie; changer de roue change le RTP, pas seulement la variance. Les pointeurs partagent un tour et sont corrélés.',
      'Aviso: el RTP de la rueda varía según la rueda (Balance 100 %, Peak ≈91,67 %). La insignia muestra el RTP exacto de la rueda elegida; cambiar de rueda cambia el RTP, no solo la varianza. Los punteros comparten un giro y están correlacionados.'),
    pick('Disclaimer: Keno 5/40 is an original format (pick 5 of 40, 10 drawn, max 500×). It is not 80/20 keno and not Loto-Québec Banco (70 numbers, 20 drawn).',
      'Avertissement : Keno 5/40 est un format original (5 numéros sur 40, 10 tirés, max 500×). Ce n’est ni le keno 80/20 ni le Banco de Loto-Québec (70 numéros, 20 tirés).',
      'Aviso: Keno 5/40 es un formato original (5 números de 40, 10 sorteados, máx. 500×). No es el keno 80/20 ni el Banco de Loto-Québec (70 números, 20 sorteados).'),
    pick('Disclaimer: Aurora 6/49 is an original virtual draw (pick 6 of 49, max 1,000,000× in credits). It is not Lotto 6/49 or Québec 49: there is no bonus/complementary ball, no Gold Ball and no fixed cash jackpot; prize categories differ.',
      'Avertissement : Aurora 6/49 est un tirage virtuel original (6 numéros sur 49, max 1 000 000× en crédits). Ce n’est ni Lotto 6/49 ni Québec 49 : aucun numéro complémentaire, aucune Boule d’or, aucun gros lot fixe en argent; les catégories de lots diffèrent.',
      'Aviso: Aurora 6/49 es un sorteo virtual original (6 números de 49, máx. 1.000.000× en créditos). No es Lotto 6/49 ni Québec 49: sin número complementario, sin Bola de Oro y sin premio mayor fijo en dinero; las categorías difieren.'),
    '',
    pick('Disclaimer: Pick 3 · 960× is an original virtual game paying 960× exact order (RTP 96.00%). It is not Loto-Québec Quotidienne 3, whose exact-order prize is 450× per dollar; structures and prizes differ.',
      'Avertissement : Pick 3 · 960× est un jeu virtuel original payant 960× en ordre exact (RTP 96,00 %). Ce n’est pas la Quotidienne 3 de Loto-Québec, dont le lot en ordre exact est 450× par dollar; structures et lots diffèrent.',
      'Aviso: Pick 3 · 960× es un juego virtual original que paga 960× en orden exacto (RTP 96,00 %). No es la Quotidienne 3 de Loto-Québec, cuyo premio en orden exacto es 450× por dólar; estructuras y premios difieren.')
  ][key(game)] + '\n\nRTP '+A.instantRTP(game)+pick(' is the theoretical average return per credit over many rounds, rounded to two decimal places. Multipliers include your stake. Free credits have no cash value. ',
      ' est le retour moyen théorique par crédit sur beaucoup de manches, arrondi à deux décimales. Les multiplicateurs incluent votre mise. Les crédits gratuits n’ont aucune valeur monétaire. ',
      ' es el retorno medio teórico por crédito en muchas rondas, redondeado a dos decimales. Los multiplicadores incluyen tu apuesta. Los créditos gratis no tienen valor monetario. ') +
    pick('No active bonus: wagering none, expiry none, cap none. 18+ Québec.',
      'Aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun. 18 ans et plus au Québec.',
      'Sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno. 18 años o más en Quebec.');

  function node(parent, type, cls, text) {
    const n = document.createElement(type);
    n.className = cls;
    if (text !== undefined) n.textContent = text;
    parent.append(n);
    return n;
  }
  const panel = (p, cls) => node(p, 'div', cls);
  function press(parent, cls, text, handler) {
    const b = node(parent, 'button', cls, text);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }
  const label = (n, text) => n.setAttribute('aria-label', text);
  const selected = (n, yes) => n.setAttribute('aria-pressed', String(yes));
  function sample(rand, n, count = n) {
    const set = range(n);
    for (let i = 0; i < count; i++) {
      const k = i + rand(n - i);
      [set[k], set[i]] = [set[i], set[k]];
    }
    return set.slice(0, count);
  }
  function options(env, parent, labels, change) {
    const group = panel(parent, 'ci-options');
    const choices = labels.map((name, i) => press(group, 'ci-option', name, () => {
      if (env.busy()) return;
      choices.forEach((b, k) => selected(b, k === i));
      change(i);
    }));
    selected(choices[0], true);
    return choices;
  }
  function mount(ctx) {
    const {game, root, sound, motion, rand} = ctx;
    const index = key(game);
    const stage = panel(root, 'ci-stage ci-stage-' + index);
    const celebration = panel(stage,'ci-burst');
    celebration.setAttribute('aria-hidden','true');
    const body = panel(stage, 'ci-scene');
    const summary = panel(stage,'ci-summary');
    const note = node(summary, 'div', 'ci-note');
    note.setAttribute('role', 'status');
    const badge = node(summary, 'span', 'ci-rate');
    badge.title='Theoretical return over many rounds. Your results will vary.';
    const rate = (value,at='') => { badge.textContent='RTP '+at+(typeof value==='number'?percent(value):value); };
    rate(A.instantRTP(game));
    const controls = panel(stage, 'ci-controls');
    let working = false, closed = false, wager = 0, frame = 0;
    let pace=motion?0:2, flush=null;
    const transport=panel(stage,'ci-transport');
    const speeds=panel(transport,'ci-speeds');
    label(speeds,'Animation speed');speeds.setAttribute('role','group');
    const speedControls=['Cinema','Quick','Instant'].map((mode,i)=>press(speeds,'ci-tempo',mode,()=>{
      if(working||closed)return;
      pace=i;choosePace();sound('click');
    }));
    function choosePace(){
      speedControls.forEach((b,i)=>selected(b,i===pace));
      stage.classList.toggle('ci-low-motion',pace===2);
    }
    choosePace();
    const revealNow=press(transport,'ci-reveal-now','Show result',()=>{if(flush)flush();});
    revealNow.hidden=true;
    const running=on=>{
      revealNow.disabled=!on;revealNow.hidden=!on;
      speeds.hidden=on;
      stage.classList.toggle('ci-projecting',on);
    };
    const busy = () => working || closed;
    function action(name, handler, primary = false) {
      const b = ctx.button(name, e => {
        // On a double click, do not start a second round after an instant reveal.
        if (!closed && !(primary && !working && e && e.detail > 1)) handler();
      }, primary);
      b.addEventListener('keydown', e => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      controls.append(b);
      return b;
    }
    let units=1;
    function begin(count=1) {
      if (busy() || !Number.isInteger(count) || count<1 || count>(index===5?10:5)) return false;
      wager = ctx.stake();
      units=count;
      if (!ctx.begin(count)) return false;
      celebration.textContent='';
      stage.classList.remove('ci-profit');
      working = true;
      stage.querySelectorAll('button,select').forEach(b => { b.disabled = true; });
      return true;
    }
    function result(multiplier,description) {
      const cost=units*wager, paid=Math.round(wager*multiplier*100)/100;
      const detail=units===1?mult(multiplier):fmt(cost)+' staked · '+fmt(paid)+' returned';
      return [paid,description+' · '+detail,cost];
    }
    function settle(multiplier, description) {
      if (!working || closed) return;
      working = false;
      stage.querySelectorAll('button,select').forEach(b => { b.disabled = false; });
      ctx.finish(...result(multiplier,description));
      // Celebrate positive net results only. A returned stake is a push.
      if (multiplier>units) {
        stage.classList.add('ci-profit');
        if (motion&&pace!==2) {
          const colors=['#ffe89f','#fffbe4','#ffbe52','#fff2ae','var(--accent,#94f7d9)'];
          const count=multiplier>=10*units?42:26;
          for(let k=0;k<count;k++) {
            const fleck=node(celebration,'i','ci-fleck');
            const side=(k%2?1:-1);
            const distance=side*(12+(k*17)%32);
            const height=-(15+(k*19)%53);
            fleck.style.cssText='--x:'+distance+'cqw;--y:'+height+'%;--lift:'+height+
              'px;--delay:'+((k*31)%260)+'ms;--gold-fleck:'+colors[k%5]+';--turn:'+(side*(120+k*26))+'deg;'+
              'left:'+(50+side*8)+'%;top:'+(39+(k*23)%31)+'%;animation-duration:'+(1080+(k*59)%420)+'ms';
          }
        }
      }
      sound(multiplier>=units*10?'big':multiplier > units ? 'win' : multiplier === units ? 'click' : 'stop');
    }
    function animate(duration,paint,done) {
      if(closed)return;
      const start=performance.now(),length=duration*[1,.26,0][pace];
      let finished=false;
      function update(now,cut=false){
        if(finished||closed)return;
        const progress=cut||length===0?1:Math.min(1,Math.max(0,(now-start)/length));
        if(progress===1){
          finished=true;flush=null;cancelAnimationFrame(frame);frame=0;running(false);
          paint(1);done();
        }else{
          paint(progress);
          if(!finished)frame=requestAnimationFrame(update);
        }
      }
      if(length>0){
        flush=()=>update(start+length,true);
        running(true);
      }
      update(start);
    }
    function resolve(multiplier,message){
      if(working)ctx.resolve?.(...result(multiplier,message));
    }
    const listeners=new AbortController();
    const env = {body, note, controls, action, busy, begin, resolve, settle, animate, rand, sound, get motion(){return pace!==2;},rate,
      stake:ctx.stake, onStake:fn=>root.addEventListener('stakechange',fn,{signal:listeners.signal})};
    [plinko, mines, dice, wheel, e => ticket(e, tickets[0]), e => ticket(e, tickets[1]), scratch, pickThree][index](env);
    return () => {
      closed = true;
      listeners.abort();
      if (frame) cancelAnimationFrame(frame);
      stage.remove();
    };
  }
  A.instant = mount;

  // Shared high-density brass, glass and gemstone drawing tools.
  const TAU = Math.PI * 2;
  function canvas(parent, width, height, cls, title) {
    const c = node(parent, 'canvas', cls);
    c.width = width * 2;
    c.height = height * 2;
    c.setAttribute('role', 'img');
    label(c, title);
    const g = c.getContext('2d');
    g.scale(2, 2);
    return g;
  }
  function gradient(g, x, y, dx, dy, colors) {
    const fill = g.createLinearGradient(x, y, dx, dy);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function path(g, points, color, width = 1) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }
  function circle(g, x, y, radius, fill) {
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    g.fillStyle = fill;
    g.fill();
  }
  const brass = ['#634325','#f6d688','#fff7ce','#ae6520','#642c13','#ebb654','#fff3bc','#ac6a28'];
  const gold = ['#fffff2', '#fff7a5', '#e19823', '#713003', '#ffcc75'];
  const steel = ['#ffffff', '#dce9fc', '#879ab9', '#435269', '#bdd8f3'];
  function bead(g, x, y, r, colors) {
    const fill = g.createRadialGradient(x - r * .32, y - r * .4, r * .05, x, y, r);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    circle(g, x, y, r, fill);
  }
  function legend(g, text, x, y, size, color, maxWidth) {
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 ' + size + 'px system-ui,sans-serif';
    g.fillText(text, x, y, maxWidth);
  }

  // Trace only genuine prize patterns, joining cell centres rather than
  // drawing across the payout text. Percent coordinates survive rotation.
  function thread(parent, cells, color) {
    const veil = panel(parent,'ci-thread');
    veil.setAttribute('aria-hidden','true');
    function clear() {
      veil.textContent='';
    }
    function connect(indices) {
      clear();
      if (indices.length<2 || !parent.getBoundingClientRect) return;
      const r=parent.getBoundingClientRect();
      if (!r.width || !r.height) return;
      const coords=indices.map(i=>{
        const box=cells[i].getBoundingClientRect();
        return [(box.left+box.width/2-r.left)/r.width*1000,(box.top+box.height/2-r.top)/r.height*1000];
      });
      const g=canvas(veil,1000,1000,'ci-trace','');
      for(let i=1;i<coords.length;i++) {
        const [ax,ay]=coords[i-1],[bx,by]=coords[i];
        const length=Math.hypot(bx-ax,by-ay);
        if(!length) continue;
        const padding=Math.min(0.43,94/length);
        const at=t=>[ax+(bx-ax)*t,ay+(by-ay)*t];
        const shown=[at(padding),at(1-padding)];
        path(g,shown,'#1a0c0090',15);
        path(g,shown,color,9);
        path(g,shown,'#fff7d4',3);
        for(const [x,y] of shown) circle(g,x,y,7,color);
      }
    }
    return {clear,connect};
  }

  // The random left/right sequence is the source of truth. The path connects
  // the TOP contact of each pin to the next with a gravity arc. The next bit
  // selects the outgoing horizontal impulse, never a late change of result.
  function trajectory(n,route,time) {
    const edge=720/(2*(n+1)), height=324/n;
    if(time<=1) return [380, 33+54*time*time];
    const t=Math.min(n,time-1);
    const j=Math.min(n-1,Math.floor(t)), u=t-j;
    const left=380+(2*route[j]-j)*edge;
    const velocity=(route[j+1]===route[j]?-1:1)*edge;
    return [left+velocity*u,87+height*(j+u-1.82*u*(1-u))];
  }

  function plinko(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const machine = panel(body, 'ci-machine');
    const g = canvas(machine,760,436,'ci-plinko','Gold pinboard');
    const bins = panel(machine,'ci-bins');
    const base = document.createElement('canvas');
    base.width=1520; base.height=872;
    const d=base.getContext('2d');
    d.scale(2,2);
    let n=8, mode=1, pays, sockets, pitch, height, radius, peg, quantity=1;
    const counter=panel(machine,'ci-drop-header');
    machine.insertBefore(counter,g.canvas);
    const countPicker=panel(counter,'ci-drop-count');
    node(countPicker,'span','ci-setting-label','Balls');
    const price=node(counter,'strong','ci-drop-price');
    const logs=panel(machine,'ci-paths');logs.hidden=true;
    const tints=['#ffd063','#5cebe0','#f998c1','#a9b1ff','#adf775'];
    const finishes=[
      ['#fffff8','#fff398','#ffb323','#863808','#ffda6b'],
      ['#ffffff','#abfffc','#21dccc','#036970','#7dfffb'],
      ['#ffffff','#ffd2ec','#fa689c','#a01a56','#ffbee5'],
      ['#ffffff','#c2d2ff','#8084f9','#4d389c','#b6dfff'],
      ['#ffffff','#e8ffaf','#8ded46','#306d22','#b9fe88']
    ];
    function showPrice(){price.textContent=quantity+' × '+fmt(env.stake())+' · '+fmt(env.stake()*quantity)+' credits';}
    const shades = [
      ['#041921','#084952','#0c2730','#04151b'],
      ['#0a1225','#163968','#102341','#0d1020'],
      ['#160d2b','#52234e','#321839','#180d24']
    ];
    const light = ['#78ffe4','#9adcff','#ff9dbb'];

    function glow(c,x,y,r,color) {
      const fill=c.createRadialGradient(x,y,0,x,y,r);
      fill.addColorStop(0,color); fill.addColorStop(1,color.slice(0,7)+'00');
      circle(c,x,y,r,fill);
    }
    function arc(c,x,y,r,a,b,width,color) {
      c.beginPath(); c.arc(x,y,r,a,b); c.lineWidth=width; c.strokeStyle=color; c.stroke();
    }
    function medallion(x,caption,value) {
      d.save(); d.translate(x,109);
      const metal=gradient(d,-60,-62,55,65,brass);
      glow(d,0,0,100,'#020d1cfa');
      circle(d,0,0,69,metal); circle(d,0,0,66,'#0b141e');
      circle(d,0,0,56,metal); circle(d,0,0,54,gradient(d,0,-48,0,48,shades[mode]));
      for(let k=0;k<48;k++) {
        d.save(); d.rotate(k*TAU/48);
        path(d,[[0,-64],[0,k%4?-62:-58]],k%4?'#ecdaaa86':'#ffe397',k%4?1:2);
        d.restore();
      }
      path(d,[[-15,-32],[0,-39],[15,-32]],'#ffda95',1.5);
      path(d,[[-15,32],[0,39],[15,32]],'#ffda95',1.5);
      legend(d,caption,0,-14,13,light[mode],79);
      legend(d,value,0,11,caption==='ROWS'?30:21,'#fff1c8',89);
      arc(d,0,0,49,3.58,4.96,3,'#ffffff29');
      d.restore();
    }
    function build() {
      d.clearRect(0,0,760,436);
      const metal=gradient(d,0,12,0,432,brass);
      const hull=[[14,421],[338,18],[422,18],[746,421],[14,421]];
      path(d,hull,'#070d14',18);
      d.fillStyle=gradient(d,0,25,0,423,shades[mode]); d.fill();
      d.save();
      d.clip();
      // Engraved compass lines under smoked glass.
      for(let k=0;k<12;k++) arc(d,380,440,38+k*39,Math.PI,TAU,1,'#ffe8ab20');
      for(let k=0;k<=24;k++) {
        const a=k*Math.PI/24;
        path(d,[[380,440],[380+470*Math.cos(a),440-470*Math.sin(a)]],'#85e2ff13');
      }
      for(let k=0;k<158;k++) {
        const x=(k*167+17)%750,y=(k*139)%427;
        circle(d,x,y,k%7?1:1.55,k%7?'#b4dfff40':'#fff3ce70');
      }
      d.fillStyle=gradient(d,54,0,606,320,['#ffffff08','#ffffff1b','#ffffff02','#fed99708','#ffffff00']);
      d.fillRect(0,0,760,440); d.restore();
      path(d,hull,metal,11);
      path(d,hull,'#fff5d2be',1);
      for(const s of [-1,1]) {
        const rail=[[380+s*35,30],[380+s*340,410]];
        path(d,rail,'#030e1c',10);
        path(d,rail,light[mode],2);
        for(let i=0;i<n;i++) {
          const v=(i+.42)/n;
          bead(d,380+s*(48+315*v),30+384*v,4.5,gold);
        }
      }
      medallion(130,'RISK',risk[mode]);
      medallion(630,'ROWS',String(n));
      for(let i=0;i<n;i++) {
        for(let j=0;j<=i;j++) {
          const x=380+(j*2-i)*pitch,y=87+i*height+radius+peg;
          circle(d,x,y+3,peg+3,'#000b18af');
          circle(d,x,y,peg+2,metal);
          bead(d,x,y,peg,['#fff',light[mode],'#64809f','#1e2d46','#e5f4ff']);
        }
      }
      const cap=gradient(d,350,4,400,59,brass);
      circle(d,380,33,31,cap); circle(d,380,33,25,'#111a25');
      arc(d,380,33,19,0,TAU,1.5,light[mode]);
      path(d,[[8,428],[752,428]],'#120e0b',13);
      path(d,[[8,428],[752,428]],metal,8);
      for(let k=0;k<=n+1;k++) bead(d,20+pitch*2*k,422,4.5,gold);
    }
    function clearSurface(){
      g.clearRect(0,0,760,436);g.drawImage(base,0,0,760,436);
    }
    function paint(route,step=0,index=0,layer=false,off=0) {
      if(!layer)clearSurface();
      const shade=tints[index],coat=finishes[index];
      const point=t=>trajectory(n,route,t);
      if(route) {
        // Warm pin rings mark only actual contacts, never unchosen neighbours.
        for(let i=0;i<n&&i+1<=step;i++) {
          const x=380+(route[i]*2-i)*pitch,y=87+i*height+radius+peg;
          const age=step-i-1;
          glow(g,x,y,peg*4,shade+'80'); bead(g,x,y,peg+1,coat);
          if(age>=.94||step>=n+1) continue;
          g.save(); g.globalAlpha=1-age;
          arc(g,x,y,peg+age*height*.5,0,TAU,1.6,shade);
          for(let k=0;k<7;k++) {
            const a=k*TAU/7+i;
            const v=peg+age*height*(k%2?.78:.54);
            circle(g,x+v*Math.cos(a),y+v*Math.sin(a)+age*age*11,1.65,'#fff1aa');
          }
          g.restore();
        }
        // A fine persistent route also conveys the result without motion.
        const track=range(Math.ceil(step*6)+1).map(i=>point(Math.min(i/6,step)));
        path(g,track,shade+(layer?'7a':'b0'),layer?1.75:2.15);
        if(step<n+1) {
          for(let i=11;i>0;i--) {
            const [x,y]=point(Math.max(0,step-i*.042));
            circle(g,x,y,radius*(1-i/13),shade+'26');
          }
        }
      }
      const [px,y]=point(step),x=px+off;
      const size=step===0?14:radius;
      glow(g,x,y,size*3,shade+'70');
      bead(g,x,y,size,coat);
      arc(g,x,y,size*.8,3.59,4.85,size*.14,'#fffee4');
    }
    function inspect(i) {
      if(env.busy()) return;
      const ways=choose(n,i);
      note.textContent='Bin '+(i+1)+' · '+mult(pays[i])+' · '+ways+' in '+fmt(2**n)+' paths';
      sockets.forEach((b,k)=>b.classList[k===i?'add':'remove']('ci-inspect'));
    }
    function ready() {
      logs.hidden=true;logs.replaceChildren();showPrice();
      pays=prizes(n,mode);
      pitch=360/(n+1); height=324/n; radius=height*.243; peg=height*.145;
      build(); paint(null);
      bins.textContent='';
      sockets=pays.map((pay,i)=>{
        const grade=pay>=2?'sun':pay>1?'rose':pay===1?'mint':pay===0?'dark':'sea';
        const b=press(bins,'ci-bin ci-bin-'+grade,mult(pay),()=>inspect(i));
        label(b,'Bin '+(i+1)+' · '+mult(pay)+' · '+choose(n,i)+' in '+fmt(2**n)+' paths');
        return b;
      });
      label(g.canvas, n+' rows · '+risk[mode]+' risk · '+(n+1)+' bins');
      note.textContent='Select a bin to see its odds';
      env.rate(boardRate(n,mode));
    }
    function setting(title,values,selectedIndex,fn) {
      const unit=panel(controls,'ci-setting');
      node(unit,'span','ci-setting-label',title);
      const list=options(env,unit,values,i=>{fn(i);sound('click');ready();});
      list.forEach((b,i)=>selected(b,i===selectedIndex));
    }
    setting('Risk',risk,1,i=>{mode=i;});
    setting('Rows',sizes.map(String),0,i=>{n=sizes[i];});
    const sizesOfDrop=[1,3,5];
    options(env,countPicker,sizesOfDrop.map(String),i=>{
      quantity=sizesOfDrop[i];play.textContent=quantity===1?'Drop ball':'Drop '+quantity+' balls';
      ready();sound('click');
    });
    env.onStake(showPrice);
    const play=action('Drop ball',()=>{
      if(!begin(quantity))return;
      const unit=env.stake();
      const drops=range(quantity).map(index=>{
        const route=[0];
        for(let i=0;i<n;i++)route.push(route[i]+rand(2));
        const landing=route[n],pay=pays[landing];
        const trail=route.slice(1).map((k,i)=>k===route[i]?'L':'R').join('');
        return {route,landing,pay,trail,index,hit:0,landed:false};
      });
      const total=drops.reduce((sum,ball)=>sum+Math.round(ball.pay*100),0)/100;
      const receipt=quantity===1?
        'Bin '+(drops[0].landing+1)+' · '+risk[mode]+' · '+n+' rows · '+drops[0].trail:
        risk[mode]+' · '+n+' rows · '+drops.map(b=>'#'+(b.index+1)+' '+b.trail+' → '+fmt(unit*b.pay)).join(' · ');
      env.resolve(total,receipt);
      sockets.forEach(b=>{b.classList.remove('ci-landed','ci-inspect','ci-paid');delete b.dataset.landed;});
      note.textContent=quantity===1?'Ball in play · '+n+' rows':quantity+' balls in play · '+n+' rows';
      logs.replaceChildren();logs.hidden=false;
      const records=drops.map(ball=>{
        const item=press(logs,'ci-flight-log','',()=>{
          if(env.busy())return;
          records.forEach((row,i)=>selected(row.item,i===ball.index));
          sockets.forEach((b,i)=>b.classList.toggle('ci-inspect',i===ball.landing));
          paint(ball.route,n+1,ball.index);
          note.textContent='Ball '+(ball.index+1)+' · Bin '+(ball.landing+1)+' · '+ball.trail+' · '+fmt(unit*ball.pay)+' returned';
        });
        item.disabled=true;item.style.setProperty('--ball-tint',tints[ball.index]);selected(item,false);
        node(item,'i','ci-drop-orb',ball.index+1);
        const result=node(item,'span','ci-ball-return','—');
        label(item,'Ball '+(ball.index+1)+' in play');
        return {item,result};
      });
      const flight=380*Math.sqrt(height/40.5),drop=flight*Math.sqrt(54/(height*1.82));
      const duration=drop+flight*n,stagger=flight*1.69;
      const brake=duration*.76;
      const run=(duration-brake)*1.72;
      const full=brake+run+stagger*(quantity-1);
      const binsUsed=range(n+1).map(()=>0);
      let landed=0,lastPin=-100;
      animate(full,p=>{
        const clock=p*full;
        clearSurface();
        for(const ball of drops){
          const i=ball.index;
          const raw=clock-stagger*i;
          // A smooth time dilation near the final two rows, identical in every bin.
          const slow=Math.min(1,Math.max(0,(raw-brake)/run));
          const time=raw<brake?raw:brake+(duration-brake)*(1.72*slow-.72*slow*slow);
          if(raw>=brake&&!ball.braked){
            ball.braked=true;if(p<1)sound('lift',ball.index);
          }
          if(time<0&&p<1)continue;
          const done=p>=1||raw>=brake+run;
          const step=done?n+1:time<drop?time/drop:1+(time-drop)/flight;
          const hit=Math.floor(step);
          if(!ball.launched){
            ball.launched=true;
            records[i].item.classList.add('ci-airborne');
            if(env.motion)sound('deal');
          }
          if(env.motion&&hit>ball.hit&&hit<=n&&clock-lastPin>=65){
            sound('pin',hit);lastPin=clock;
          }
          ball.hit=hit;
          if(done&&!ball.landed){
            ball.landed=true;landed++;if(p<1)sound('drop',ball.index);
            const bin=sockets[ball.landing],amount=++binsUsed[ball.landing];
            bin.classList.add('ci-landed');if(ball.pay>1)bin.classList.add('ci-paid');
            if(amount>1)bin.dataset.landed=amount;
            const row=records[i];
            row.item.classList.remove('ci-airborne');row.item.classList.add('ci-grounded');
            row.result.textContent=mult(ball.pay);
            label(row.item,'Trace ball '+(i+1)+' · Bin '+(ball.landing+1)+' · '+fmt(unit*ball.pay)+' returned');
            note.textContent=landed+' of '+quantity+' landed';
            if(env.motion)sound('tick');
          }
          // Divide the width of a shared bin only after contact. The path
          // and the selected pocket are never displaced to a different bin.
          const same=done?drops.filter(b=>(p>=1||clock-stagger*b.index>=duration)&&b.landing===ball.landing):[];
          const offset=same.length<2?0:(same.indexOf(ball)-(same.length-1)/2)*Math.min(radius*1.9,1.55*pitch/same.length);
          paint(ball.route,step,i,true,offset);
        }
      },()=>{
        note.textContent=quantity===1?'Bin '+(drops[0].landing+1)+' of '+(n+1)+' · '+mult(total):
          quantity+' balls · '+fmt(unit*total)+' returned · Tap a ball for its path';
        settle(total,receipt);
      });
    },true);
    ready();
  }

  function wheel(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const mount=panel(body,'ci-wheel-cabinet');
    const g = canvas(mount, 320, 320, 'ci-wheel', 'Twelve-sector wheel with top pointer');
    const strip=panel(mount,'ci-wheel-key');
    let chips=[];
    const delta = TAU / 12;
    let mode = 0, position = 0, pointers=1;
    const tail=panel(body,'ci-round-feed');
    const stake=node(body,'strong','ci-pool-cost');
    function price(){stake.textContent=pointers+' × '+fmt(env.stake())+' · '+fmt(pointers*env.stake())+' credits';}
    env.onStake(price);
    const settings=panel(controls,'ci-setting');
    node(settings,'small','ci-setting-label','Pointers');
    options(env,settings,['1','2','3'],i=>{pointers=i+1;ready();});
    // Cache the engraved disk between frames. Rotate the art itself for each spin.
    const disk = document.createElement('canvas');
    disk.width = disk.height = 640;
    const d = disk.getContext('2d');
    d.scale(2, 2);
    d.translate(160, 160);
    function engrave() {
      d.clearRect(-160, -160, 320, 320);
      const rim = gradient(d, -140, -120, 140, 120, brass);
      circle(d, 0, 0, 153, rim);
      circle(d, 0, 0, 148, '#271823');
      circle(d, 0, 0, 135, rim);
      wedges[mode].forEach((pay, i) => {
        d.save(); d.rotate(i * delta);
        const colors = pay >= 4 ? ['#804117','#ffd77a','#cf7623'] : pay >= 2 ?
          ['#610d32','#ce2958','#821735'] : pay === 0 ? ['#080f26','#18284b','#0d182c'] :
          pay === 1 ? ['#06405a','#16a9a1','#036076'] : ['#332064','#724eaa','#39275f'];
        d.fillStyle = gradient(d, 0, -20, 0, -132, colors);
        d.beginPath(); d.moveTo(0, 0);
        d.arc(0, 0, 132, -TAU/4 - delta/2, -TAU/4 + delta/2);
        d.closePath(); d.fill(); d.lineWidth = 1; d.strokeStyle = '#ffe8a8'; d.stroke();
        const ink = pay >= 4 ? '#462508' : '#fff6e8';
        legend(d, mult(pay), 0, -103, 18, ink, 44);
        path(d, [[0,-62],[4,-70],[0,-78],[-4,-70],[0,-62]], ink);
        for (const a of [-delta/4, delta/4]) {
          bead(d, 141 * Math.sin(a), -141 * Math.cos(a), 4.3, gold);
        }
        bead(d,132*Math.sin(delta/2),-132*Math.cos(delta/2),3.1,steel);
        d.restore();
      });
    }
    function draw(turn, prize, speed=0) {
      g.clearRect(0, 0, 320, 320);
      g.save(); g.translate(160, 164); g.rotate(turn);
      g.drawImage(disk, -160, -160, 320, 320);
      g.restore();
      // The chaser bulbs are attached to the wheel. Each lamp catches the
      // fixed overhead key light as the brass bezel rotates underneath it.
      for(let i=0;i<24;i++) {
        const theta=turn+(i+.5)*TAU/24;
        const x=160+141*Math.sin(theta),y=164-141*Math.cos(theta);
        const level=Math.max(0,Math.cos(theta))**7;
        const lit=prize!==undefined?Math.max(0,Math.cos(theta*pointers))**7:level*(.3+.7*speed);
        if(lit<.02)continue;
        g.save();g.globalAlpha=lit;
        g.shadowColor='#fff6a4';g.shadowBlur=15;
        circle(g,x,y,4,'#fffce1');g.restore();
      }
      const shine=g.createRadialGradient(137,57,1,160,164,139);
      shine.addColorStop(0,'#fff3db39');shine.addColorStop(.7,'#ffffff00');
      shine.addColorStop(.95,'#16081e2f');shine.addColorStop(1,'#fff4c929');
      circle(g,160,164,133,shine);
      if(prize!==undefined) {
        g.beginPath();g.moveTo(160,164);
        g.arc(160,164,132,-TAU/4-delta/2,-TAU/4+delta/2);g.closePath();
        g.strokeStyle='#fff5c7';g.lineWidth=3;
        g.shadowBlur=8;g.shadowColor='#fff2b4';g.stroke();g.shadowBlur=0;
      }
      circle(g, 160, 164, 42, gradient(g, 122, 120, 194, 190, brass));
      circle(g, 160, 164, 35, '#111728');
      circle(g, 160, 164, 32, gradient(g, 160, 128, 160, 192, ['#60412f','#191d2a','#060b18']));
      legend(g, prize === undefined ? 'C4' : mult(prize), 160, 165, 25, '#ffe497', 54);
      for(let k=1;k<pointers;k++){
        g.save();g.translate(160,164);g.rotate(TAU*k/pointers);
        if(prize!==undefined){
          g.beginPath();g.moveTo(0,0);g.arc(0,0,132,-TAU/4-delta/2,-TAU/4+delta/2);g.closePath();
          g.strokeStyle='#8fffe8';g.lineWidth=2;g.stroke();
        }
        path(g,[[-12,-150],[0,-117],[12,-150],[-12,-150]],'#f9e6b6',2);
        g.fillStyle=gradient(g,-12,-150,12,-117,['#a5f9eb','#037c80','#93fce0']);g.fill();
        bead(g,0,-143,5,steel);g.restore();
      }
      // The ratchet flexes as each spoke passes, then rests on the centre line.
      const tooth=turn/delta-Math.floor(turn/delta);
      g.save();g.translate(160,13);g.rotate(-.31*Math.max(0,1-6*Math.abs(tooth-.5)));g.translate(-160,-13);
      g.beginPath();
      g.moveTo(146, 3); g.lineTo(174, 3); g.lineTo(160, 45); g.closePath();
      g.fillStyle = gradient(g, 146, 0, 174, 0, brass); g.fill();
      g.strokeStyle = '#fce2a4'; g.lineWidth = 1.5; g.stroke();
      bead(g, 160, 13, 6, ['#fff4ec','#fb6369','#8c0d29','#c03747']);
      g.restore();
    }
    function ready() {
      price();engrave(); draw(position);
      env.rate(wheelRate(mode));
      strip.textContent='';
      chips=[...new Set(wedges[mode])].sort((a,b)=>b-a).map(pay=>{
        const count=wedges[mode].filter(v=>v===pay).length;
        const chip=panel(strip,'ci-wedge');
        node(chip,'b','',mult(pay));
        node(chip,'span','',count+' / 12');
        label(chip,mult(pay)+' on '+count+' of 12 sectors');
        return {pay,chip};
      });
      note.textContent = '12 equal sectors · ' + (mode?'2':'3')+' above stake';
    }
    options(env, controls, ['Balance','Peak'], i => { mode = i; ready(); });
    action('Spin wheel', () => {
      if (!begin(pointers)) return;
      const chosen=rand(12),stops=range(pointers).map(i=>(chosen+i*12/pointers)%12);
      const awards=stops.map(i=>wedges[mode][i]),prize=awards.reduce((sum,pay)=>sum+pay,0);
      const summary=stops.map((s,i)=>'Sector '+(s+1)+' · '+mult(awards[i])).join(' / ')+' · '+(mode?'Peak':'Balance');
      env.resolve(prize,summary);
      const target = -chosen * delta;
      const distance = TAU * 8 + (target - position + TAU) % TAU;
      chips.forEach(({chip})=>chip.classList.remove('ci-pointed'));
      let prior = Math.round(position / delta);
      note.textContent='Wheel in motion';
      if(env.motion)sound('roll',mode);
      let phase=0,lastTick=-120;
      animate(6780, p => {
        // Constant positive angular acceleration, then a long deceleration to
        // the fixed sector centre. Nothing here reads a neighbouring award.
        const ramp=.115,coast=.31,slope=1/(coast-ramp*.5+(1-coast)/2.15);
        const turn=p<ramp?slope*p*p/(2*ramp):p<coast?slope*(p-ramp*.5):
          1-slope*(1-coast)*((1-p)/(1-coast))**2.15/2.15;
        const angle=position+distance*turn;
        if(p>=coast&&!phase){
          phase=1;note.textContent='Coasting · '+pointers+(pointers===1?' pointer':' pointers');
        }
        if(p>=.78&&phase===1){
          phase=2;if(p<1)sound('drum',pointers);
          note.textContent='Final turn';
        }
        const sector = Math.round(angle / delta);
        if(sector!==prior&&p<1&&p*6780-lastTick>62){sound('tick');lastTick=p*6780;}
        prior = sector;
        draw(angle, p === 1 ? prize : undefined,(1-p)**2);
      }, () => {
        position = target;
        for(const award of awards)chips.find(({pay})=>pay===award).chip.classList.add('ci-pointed');
        note.textContent=summary;
        const item=node(tail,'span',prize>pointers?'ci-net-up':'',awards.map(mult).join(' + '));
        tail.prepend(item);if(tail.childElementCount>5)tail.lastElementChild.remove();
        settle(prize,summary);
      });
    }, true);
    ready();
  }

  // Jewels are cut polygons, with fixed palettes and facets shared only by
  // the treasure tiles and scratch tickets. No image or font requests.
  const hues = [173, 218, 282, 332, 8, 44];
  function jewel(g, hue) {
    const p = [[3,22],[16,8],[48,8],[61,22],[32,55],[22,22],[42,22],[32,8]];
    const faces = [[0,1,5],[5,1,7],[7,5,6],[6,7,2],[6,2,3],[0,5,4],[5,6,4],[6,3,4]];
    const light = [61,84,57,96,67,38,69,47];
    g.save();
    faces.forEach((face, i) => {
      g.beginPath();
      face.forEach((j,k) => k ? g.lineTo(...p[j]) : g.moveTo(...p[j]));
      g.closePath();
      const tint = 'hsl(' + hue + ' 96% ' + light[i] + '%)';
      g.fillStyle = gradient(g, 0, i < 5 ? 5 : 22, 10, i < 5 ? 28 : 55,
        [tint, 'hsl(' + (hue+16) + ' 94% ' + (light[i] - 19) + '%)']);
      g.fill(); g.lineWidth = .8; g.strokeStyle = '#ffffff96'; g.stroke();
    });
    path(g, [[5,22],[17,9],[47,9]], '#fff9eb', 1.8);
    path(g, [[12,14],[22,14]], '#fff', 1.6);
    path(g, [[17,8],[17,19]], '#fff', 1.6);
    g.restore();
  }
  function bomb(g) {
    g.save();
    g.translate(32, 32);
    for (let i = 0; i < 8; i++) {
      path(g, [[0,-27],[0,-18]], '#ff9a7f', 5);
      g.rotate(TAU/8);
    }
    bead(g, 0, 0, 21, ['#ffc9be', '#f83356', '#75001b', '#e45b5b']);
    circle(g, 0, 0, 12, '#49091b');
    path(g, [[-5,-5],[5,5]], '#ffdad0', 3);
    path(g, [[5,-5],[-5,5]], '#ffdad0', 3);
    g.restore();
  }
  function mines(env) {
    const {body, controls, note, rand, action, begin, settle, busy, sound} = env;
    const cavern = panel(body,'ci-cavern');
    const board = panel(cavern,'ci-mines');
    const ladder = panel(cavern,'ci-ladder');
    let count = 3, traps = new Set(), active = false, gems = 0;
    const tiles = range(25).map(i => press(board, 'ci-mine', '', () => open(i)));
    const trail=thread(board,tiles,'#7cfde0');
    let picked=[],route=[],routing=false;
    const routeBar=panel(body,'ci-route-options');
    options(env,routeBar,['Manual','Route'],i=>{routing=!!i;ready();});
    const erase=press(routeBar,'ci-adjust-route','Clear route',()=>{if(!busy())ready();});
    function plan(){
      clear();
      track(route.length||1);
      tiles.forEach((b,i)=>{
        const order=route.indexOf(i);
        b.disabled=route.length===25-count&&order<0;
        if(order>=0){
          b.textContent=order+1;b.classList.add('ci-planned');
          label(b,'Route step '+(order+1)+' · Tile '+(i+1));
        }
      });
      trail.connect(route);
      play.disabled=!route.length;
      play.textContent=route.length?'Run '+route.length+' · '+mult(payout(route.length)):'Choose tiles';
      note.textContent=route.length?'All safe · '+percent(choose(25-count,route.length)/choose(25,route.length))+' · '+fmt(payout(route.length)*env.stake())+' credits':'Select your tiles in order · One stake';
    }
    env.onStake(()=>{if(routing&&!busy()&&play.textContent!=='New route')plan();});
    options(env, controls, ['3 mines','5 mines'], i => { count = i ? 5 : 3; ready(); });
    const play = action('Explore', () => {
      if(routing){
        if(busy())return;
        if(play.textContent==='New route'){ready();return;}
        if(!route.length||!begin())return;
        traps=new Set(sample(rand,25,count));
        const failure=route.findIndex(n=>traps.has(n));
        const steps=failure<0?route.length:failure+1;
        const gain=failure<0?payout(steps):0;
        const msg=count+' mines · Route '+route.map(n=>n+1).join(' → ')+(failure<0?' · All clear':' · Mine on step '+steps);
        env.resolve(gain,msg);
        play.textContent='Exploring…';
        let shown=0;
        if(env.motion)sound('drum',count);
        env.animate(580*steps+440,p=>{
          const target=Math.min(steps,Math.floor(p*(steps+.75)));
          tiles.forEach(b=>b.classList.remove('ci-survey'));
          if(shown<steps&&p<1)tiles[route[shown]].classList.add('ci-survey');
          while(shown<target){
            const i=route[shown++];
            tiles[i].textContent='';show(i,false);
            if(p<1)sound(traps.has(i)?'drum':'pin',shown);
            note.textContent='Route · '+shown+' / '+route.length;
          }
        },()=>{
          tiles.forEach(b=>b.classList.remove('ci-survey'));
          const opened=new Set(route.slice(0,steps));
          tiles.forEach((b,i)=>{if(!opened.has(i)){b.textContent='';show(i,true);}});
          trail.connect(route.slice(0,steps));
          note.textContent=(failure<0?'All '+steps+' safe':'Mine on step '+steps)+' · '+mult(gain);
          settle(gain,msg);
          play.textContent='New route';tiles.forEach(b=>b.disabled=true);
        });
        return;
      }
      if (active) {
        if (gems > 0) end(false);
        return;
      }
      if (!begin()) return;
      clear(); active = true;
      traps = new Set(sample(rand, 25, count));
      tiles.forEach(b => { b.disabled = false; });
      update();
    }, true);
    function clear() {
      gems = 0;
      picked=[];
      trail.clear();
      tiles.forEach((b,i) => {
        b.className = 'ci-mine'; b.textContent = ''; b.disabled = true;
        label(b, 'Covered tile ' + (i + 1));
      });
    }
    function ready() {
      route=[];erase.hidden=!routing;
      if(routing){plan();return;}
      play.textContent='Explore';play.disabled=false;
      clear();
      track(1);
      note.textContent = (25-count) + ' gems · Collect after any safe pick';
    }
    const payout = k => minePay(count,k);
    function track(target) {
      env.rate(mineRate(count,target),'at '+target+(target===1?' gem · ':' gems · '));
      ladder.textContent='';
      const first=Math.min(Math.max(1,target-1),23-count);
      for(let k=first;k<first+3;k++) {
        const row=panel(ladder,'ci-rung'+(target===k?' ci-current':''));
        node(row,'span','',k+(k===1?' gem':' gems'));
        node(row,'strong','',mult(payout(k)));
        node(row,'small','','RTP '+percent(mineRate(count,k)));
      }
    }
    function update() {
      play.disabled = !gems;
      play.textContent = gems ? 'Collect ' + mult(payout(gems)) : 'Pick a tile';
      track(gems||1);
      note.textContent = (25-count-gems) + ' safe of ' + (25-gems) + ' · Next ' + mult(payout(gems+1));
    }
    function show(i, faded) {
      const b = tiles[i], hit = traps.has(i);
      b.className = 'ci-mine ' + (hit ? 'ci-trap' : 'ci-found') + (faded ? ' ci-faded' : '');
      b.disabled = true;
      const name = (hit ? 'Mine ' : 'Gem ') + (i+1);
      label(b, name);
      const graphic = canvas(b, 64, 64, 'ci-gem', name);
      if (hit) bomb(graphic);
      else jewel(graphic, 170);
    }
    function end(lost) {
      active = false;
      tiles.forEach((b,i) => { if (!b.disabled) show(i, true); });
      const result = lost ? 0 : payout(gems);
      if(!lost)trail.connect(picked);
      track(lost ? gems+1 : gems);
      const message = lost ? 'Mine uncovered' : gems + (gems === 1 ? ' gem' : ' gems') + ' collected';
      note.textContent = message + ' · ' + mult(result);
      play.textContent = 'Explore';
      settle(result, count + ' mines · ' + message + (lost?' after '+gems+' safe picks':''));
      tiles.forEach(b => { b.disabled = true; });
    }
    function open(i) {
      if(routing){
        if(busy()||tiles[i].disabled)return;
        const k=route.indexOf(i);
        if(k>=0)route.splice(k,1);else route.push(i);
        sound('click');plan();return;
      }
      if (!busy() || !active || tiles[i].disabled) return;
      show(i, false);
      if (traps.has(i)) return end(true);
      picked.push(i);
      sound('deal');
      gems++;
      // Chantier 8: the collect value is resolved after every gem, so closing
      // the page now pays this multiplier on return instead of forfeiting it.
      env.resolve(payout(gems),count+' mines · '+gems+(gems===1?' gem':' gems')+' collected (page closed)');
      if (gems === 25-count) end(false);
      else update();
    }
    ready();
  }

  function dice(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const table = panel(body, 'ci-dice');
    const pips = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
    const rotations = [[0,0], [0,90], [90,0], [-90,0], [0,-90], [0,180]];
    function makeDie(name, tint, first) {
      const side = panel(table, 'ci-side ' + tint);
      const arena = panel(side, 'ci-die-space');
      const shadow=panel(arena,'ci-die-shadow');
      const cube = panel(arena, 'ci-cube');
      cube.setAttribute('role', 'img');
      rotations.forEach(([x,y],i) => {
        const face = panel(cube, 'ci-face');
        face.style.transform = 'rotateX(' + x + 'deg) rotateY(' + y + 'deg) translateZ(calc(var(--edge) / 2))';
        for (const cell of pips[i]) {
          const pip = node(face, 'i', 'ci-pip');
          pip.style.gridArea = (Math.floor(cell/3)+1) + ' / ' + (cell%3+1);
        }
      });
      const caption=node(side, 'div', 'ci-die-name', name);
      let last = first;
      function roll(to, p) {
        const travel = 1 - (1 - p) ** 2;
        const [x0,y0] = rotations[last], [x1,y1] = rotations[to];
        const x = -x0 + (x0 - x1 + 1440) * travel;
        const y = -y0 + (y0 - y1 + (first%2 ? 1080 : -1080)) * travel;
        // Energy falls with each bounce while the shadow spreads on the felt.
        const bounds=[0,.42,.69,.86,.955,1];
        const segment=p<.42?0:p<.69?1:p<.86?2:p<.955?3:4;
        const t=(p-bounds[segment])/(bounds[segment+1]-bounds[segment]);
        const height=[67,27.69,10.97,3.42,.77][segment]*4*t*(1-t);
        shadow.style.transform='translateY(8px) scale('+(1+height/180)+')';
        shadow.style.opacity=String(.85-height/95);
        const drift=(first%2?-1:1)*height*.19;
        cube.style.transform = 'translate3d('+drift+'px,' + (-height) + 'px,'+height*.33+'px) rotateX(-15deg) rotateY(' +
          (first ? -17 : 17) + 'deg) rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
        if (p === 1) {
          last = to;
          caption.textContent=name+' · '+(to+1);
          label(cube, name + ' ' + (to + 1));
        } else caption.textContent=name;
      }
      roll(first, 1);
      caption.textContent=name;
      return roll;
    }
    const left = makeDie('You', 'ci-ivory', 4);
    node(table, 'div', 'ci-versus', 'VS');
    const right = makeDie('House', 'ci-ruby', 1);
    let call=0;
    const calls=['Higher','Lower','Tie','Odd','Even','Total'];
    const choices=panel(body,'ci-duel-calls'),feed=panel(body,'ci-round-feed');
    const goal=node(choices,'select','ci-total');
    label(goal,'Exact total of both dice');
    for(let i=2;i<=12;i++){
      const opt=node(goal,'option','',i+' · '+mult(sumPay(i)));opt.value=i;
    }
    goal.value='7';goal.onchange=()=>{if(!env.busy())ready();};
    function ready(){
      goal.hidden=call!==5;
      const t=Number(goal.value);
      env.rate(call===5?sumRates[t-2]:diceRates[call]);
      note.textContent=call===5?'Total '+t+' · '+sumWays(t)+' in 36 · '+mult(sumPay(t)):
        call>=3?'Sum of both dice · '+calls[call]+' · 1.94×':
        call===2?'Call equal dice · 5.8×':'Your ivory die '+calls[call].toLowerCase()+' · 2× · Tie returns stake';
    }
    options(env,choices,calls,i=>{call=i;ready();});
    action('Roll',()=>{
      if(!begin())return;
      const a=rand(6),b=rand(6),sum=a+b+2,t=Number(goal.value);
      const winner=a>b?0:a<b?1:2;
      const result=call===5?(sum===t?sumPay(t):0):call>=3?(sum%2===(call===3?1:0)?1.94:0):
        call===winner?(winner===2?5.8:2):winner===2?1:0;
      const description='You '+(a+1)+' · House '+(b+1)+' · Sum '+sum+' · Called '+calls[call]+(call===5?' '+t:'');
      env.resolve(result,description);
      table.classList.remove('ci-duel-win');
      note.textContent = 'Rolling';
      if(env.motion)sound('roll',0);
      const beats=[.34,.485,.556,.69,.728,.77,.809,.876,.961];
      let beat=0,firstSettled=false;
      animate(2840,p=>{
        const one=Math.min(1,p/.81),two=Math.max(0,(p-.11)/.89);
        left(a,one);right(b,two);
        if(one===1&&!firstSettled&&p<1){
          firstSettled=true;note.textContent='Ivory · '+(a+1)+'  /  Red · Rolling';
        }
        if(p<1&&p>=beats[beat])sound('drop',beat++%4);
      }, () => {
        if(result>1)table.classList.add('ci-duel-win');
        const item=node(feed,'span',result>1?'ci-net-up':'',(a+1)+' + '+(b+1)+' → '+mult(result));
        feed.prepend(item);if(feed.childElementCount>6)feed.lastElementChild.remove();
        note.textContent=description+' · '+mult(result);
        settle(result,description);
      });
    }, true);
    ready();
  }

  // The selected numbers are already fixed by sample(). The air jet and
  // equal-mass sphere simulation only illustrate the independent draw.
  function aurora(parent) {
    const g = canvas(parent, 432, 386, 'ci-globe', 'Aurora draw machine');
    g.canvas.setAttribute('aria-hidden', 'true');
    g.translate(158, 164);
    const rim = gradient(g, -147, -110, 149, 126, brass);
    const hues = [156, 353, 41, 195, 263, 39];
    const set = range(49).map(i => {
      const a = i * 2.39996, r = 91 * Math.sqrt((i+.5)/49);
      const art = document.createElement('canvas');
      art.width = art.height = 168;
      const c = art.getContext('2d'), hue = hues[i % hues.length];
      c.scale(2,2);
      bead(c, 42, 42, 40, ['#fffffa','hsl('+hue+' 98% 55%)','hsl('+hue+' 96% 27%)',
        'hsl('+hue+' 98% 11%)','hsl('+hue+' 93% 53%)']);
      circle(c,42,42,26,'#fce6a8');
      circle(c,42,42,24,gradient(c,30,12,46,81,['#ffffff','#f6f2e9','#9f9cac']));
      legend(c,String(i+1),42,43,30,'#0d1521',40);
      c.save();c.translate(42,42);c.rotate(-.55);
      c.fillStyle='#ffffff75';c.beginPath();c.ellipse(0,-32,17,3,0,0,TAU);c.fill();c.restore();
      circle(c,19,17,3,'#ffffffc3');
      if([5,8].includes(i)){c.fillStyle='#071e38';c.fillRect(35,58,14,1.9);}
      return {i, art, x:r*Math.cos(a), y:r*Math.sin(a), z:(i*31%93)-46,
        dx:Math.cos(i)*125, dy:Math.sin(i)*125, dz:Math.cos(a)*110};
    });
    const start = set.map(({x,y,z,dx,dy,dz}) => ({x,y,z,dx,dy,dz}));
    let t = 0;
    function step(balls, mixing) {
      // 90 Hz bounded timesteps keep collision response stable on slower phones.
      for (const b of balls) {
        const jet = mixing && b.y>32 && Math.hypot(b.x,b.z)<82;
        b.dy += ((jet ? -2200 : 495) - b.dy*.53)/90;
        b.dx += ((mixing ? b.z*5 : 0) - b.dx*.49)/90;
        b.dz += ((mixing ? -b.x*5 : 0) - b.dz*.49)/90;
        b.x += b.dx/90; b.y += b.dy/90; b.z += b.dz/90;
      }
      for (let i=0; i<balls.length; i++) {
        const b = balls[i];
        for (let j=i+1; j<balls.length; j++) {
          const c=balls[j], x=b.x-c.x, y=b.y-c.y, z=b.z-c.z;
          const r2=x*x+y*y+z*z;
          if (r2>=34*34 || !r2) continue;
          const overlap=(34/Math.sqrt(r2)-1)*.5;
          b.x+=x*overlap; b.y+=y*overlap; b.z+=z*overlap;
          c.x-=x*overlap; c.y-=y*overlap; c.z-=z*overlap;
          const impulse=Math.min(0,((b.dx-c.dx)*x+(b.dy-c.dy)*y+(b.dz-c.dz)*z)/r2)*.9;
          b.dx-=x*impulse; b.dy-=y*impulse; b.dz-=z*impulse;
          c.dx+=x*impulse; c.dy+=y*impulse; c.dz+=z*impulse;
        }
        const radius=Math.hypot(b.x,b.y,b.z);
        if(radius<=113) continue;
        const outward=Math.max(0,b.x*b.dx+b.y*b.dy+b.z*b.dz)*1.8/(radius*radius);
        b.dx-=b.x*outward; b.dy-=b.y*outward; b.dz-=b.z*outward;
        b.x*=113/radius; b.y*=113/radius; b.z*=113/radius;
      }
    }
    function arc(radius, from, to, color, width) {
      g.beginPath(); g.arc(0,0,radius,from,to); g.strokeStyle=color; g.lineWidth=width; g.stroke();
    }
    function plinth(x,y,w,h,r,fill) {
      g.fillStyle=fill; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
    }
    const sat=x=>Math.max(0,Math.min(1,x));
    const ease=x=>{x=sat(x);return x*x*(3-2*x);};
    const metal=gradient(g,-145,0,248,0,brass);
    const rail=gradient(g,0,129,0,219,['#293957','#ffdf9c','#7f4719','#282f4a','#ffe6a3','#42210c']);
    const glass=g.createRadialGradient(-36,-49,8,0,0,133);
    glass.addColorStop(0,'#075b6fca');glass.addColorStop(.68,'#001527e8');
    glass.addColorStop(.89,'#023544');glass.addColorStop(1,'#8cfbddbc');
    const shine=gradient(g,110,0,254,0,['#0ecbfa13','#b2f9ff4a','#0b466c18','#c3fffe4a']);
    const podium=gradient(g,0,108,0,210,['#0c4056','#042135','#031220','#002c35']);
    const pockets=range(6).map(i=>-117+51*i);
    const lens=201;
    const trackY=177;
    function aura(x,y,r,hue,a=1){
      const halo=g.createRadialGradient(x,y,0,x,y,r);
      halo.addColorStop(0,hue);halo.addColorStop(1,hue.slice(0,7)+'00');
      g.save();g.globalAlpha=a;g.globalCompositeOperation='lighter';circle(g,x,y,r,halo);g.restore();
    }
    function tube(color,width){
      g.beginPath();g.moveTo(0,-119);
      g.bezierCurveTo(0,-142,24,-144,58,-144);g.lineTo(149,-144);
      g.bezierCurveTo(196,-144,lens,-105,lens,-63);g.lineTo(lens,115);
      g.quadraticCurveTo(lens,trackY,139,trackY);
      g.strokeStyle=color;g.lineWidth=width;g.stroke();
    }
    function sphere(ball,x,y,r,theta=0){
      g.save();g.translate(x,y);g.rotate(theta);
      g.drawImage(ball.art,-r,-r,2*r,2*r);g.restore();
    }
    function paint(balls,drawn,held,n,u,clock,charge=0){
      g.clearRect(-158,-164,432,386);
      g.lineCap='round';g.lineJoin='round';
      const current=drawn[n],match=held.has(current),hot=match?'#ffcb51':'#81e4ff';
      const active=current!==undefined;
      const phase=active?u:0;
      const extract=ease(phase/.26);
      const reveal=active&&phase>=.47;
      tube('#061124',38);tube(metal,34);tube('#021421',30);tube(shine,28);
      if(active) {
        g.save();g.setLineDash([4,17]);g.lineDashOffset=-clock*142;
        tube('#baf7f754',3);g.restore();
      }
      for(const side of [-1,1]){
        path(g,[[side*118,-4],[side*145,-4],[side*109,161]],'#061428',20);
        path(g,[[side*118,-4],[side*145,-4],[side*109,161]],rim,13);
        bead(g,side*145,-4,12,gold);bead(g,side*145,-4,7,steel);
      }
      arc(136,0,TAU,rim,7);
      circle(g,0,0,133,glass);
      g.save();g.beginPath();g.arc(0,0,131,0,TAU);g.clip();
      const impeller=clock*3.7;
      for(let i=0;i<9;i++){
        g.save();g.rotate(impeller+i*TAU/9);
        g.beginPath();g.moveTo(0,-7);g.bezierCurveTo(-5,-45,9,-90,46,-119);
        g.quadraticCurveTo(24,-124,8,-121);g.bezierCurveTo(-14,-92,-20,-32,0,-7);
        g.fillStyle='#55dbf51f';g.fill();g.restore();
      }
      if(drawn.length)for(let k=0;k<40;k++){
        const dy=111-((clock*(78+k%7*14)+k*31)%218);
        const x=(k%3-1)*73+26*Math.cos(k+clock*3);
        path(g,[[x,dy],[x+2,dy+3+k%8]],'#a3fbff22',.9);
      }
      const focus=active?set[current]:null;
      for(const b of balls.slice().sort((a,b)=>a.z-b.z)){
        if(b===focus&&phase>0)continue;
        const scale=520/(520-b.z);
        g.globalAlpha=.88+b.z/940;
        sphere(b,b.x*scale,b.y*scale,17.5*scale,Math.sin(clock*2+b.i*1.7)*.38);
      }
      g.globalAlpha=1;
      if(focus&&phase>0&&phase<.26){
        const scale=520/(520-focus.z);
        const x=focus.x*scale*(1-extract), y=focus.y*scale*(1-extract)-118*extract;
        aura(x,y,39,'#91eaf5',.45);
        sphere(focus,x,y,17.5*scale*(1-extract)+15*extract);
      }
      arc(130,0,TAU,'#ddfcff91',1.5);
      arc(117,3.63,4.71,'#edffff30',14);
      arc(120,3.4,4.51,'#e5fffeab',3);
      arc(114,5.56,6.06,'#ffffffab',4);
      arc(124,.3,1.02,'#f5fcfe91',3);
      g.restore();
      for(let i=0;i<78;i++){
        const a=TAU*i/78;
        const pulse=active&&Math.cos(a-clock*3.7)>.73;
        arc(135,a,a+.038,pulse?'#fffdea':'#543211',2.3);
      }
      for(const dir of [-1,1]){
        const f=active?.22+charge*.35+.14*Math.sin(clock*8):.1;
        aura(dir*100,69,72,'#43fff7',f);
      }
      plinth(-112,115,224,52,13,metal);
      plinth(-106,120,212,39,11,podium);
      for(let j=0;j<6;j++){
        const pos=-71+j*28;
        plinth(pos,130,23,6,3,j<n?'#9cfff0':j===n&&active?'#ffd773':'#3f5563');
      }
      plinth(-150,143,318,68,16,rail);
      plinth(-146,147,310,58,14,podium);
      path(g,[[-136,200],[152,200]],'#87ffd077',1.4);
      for(let i=0;i<6;i++){
        const x=pockets[i];
        circle(g,x,trackY,24,metal);circle(g,x,trackY,22,'#010a19');
        if(i<n){
          const b=set[drawn[i]];
          if(held.has(b.i))aura(x,trackY,29,'#ffd73e',.7);
          sphere(b,x,trackY,22);
        }else legend(g,String(i+1),x,trackY+1,13,i===n?'#ffd684':'#405369',29);
      }
      // The glass side chamber is the inspection window before each drop.
      const cy=-47;
      circle(g,lens,cy,66,'#060d1c');circle(g,lens,cy,63,metal);
      circle(g,lens,cy,58,glass);circle(g,lens,cy,53,'#031527');
      if(!reveal){
        legend(g,drawn.length?(active?'BALL':'DRAW'):'AURORA',lens,cy-21,11,'#9eeee6',90);
        legend(g,!drawn.length?'6/49':active?String(n+1).padStart(2,'0'):'6/6',lens,cy+5,30,'#fff2cc',87);
        legend(g,!drawn.length?'DRAW':active?'OF 6':'COMPLETE',lens,cy+29,10,'#e7cb8b',83);
      }
      const style=active?reveal?hot:'#8dfff1':'#9ce7ef';
      g.save();g.translate(lens,cy);
      arc(55,-Math.PI/2,-Math.PI/2+TAU*(active?Math.max(.01,phase):1),style,2.6);
      g.restore();
      if(active&&phase>=.26){
        const b=set[current];
        if(phase<.47){
          const a=sat((phase-.26)/.21);
          const x=lens*(1-(1-a)**1.82),y=-118-36*Math.sin(a*Math.PI)+71*a**3;
          sphere(b,x,y,15+4*a,TAU*a);
        }else if(phase<.74){
          const h=sat((phase-.47)/.27),mag=ease(h/.32)*(1-ease((h-.77)/.23));
          aura(lens,cy,68,style,.28+.41*mag);
          sphere(b,lens,cy,19+29*mag);
          if(match)for(let i=0;i<12;i++){
            const a=i*TAU/12+clock;
            const r=58+7*Math.sin(h*Math.PI);
            circle(g,lens+Math.sin(a)*r,cy+Math.cos(a)*r,1.5,'#fff091');
          }
        }else{
          const d=sat((phase-.74)/.26);
          const f1=sat(d/.62),f2=sat((d-.62)/.38);
          const y=cy+(trackY-cy)*f1*f1-12*Math.abs(Math.sin(f2*Math.PI*2))*(1-f2);
          const x=lens-(lens-pockets[n])*(1-(1-f2)**1.6);
          sphere(b,x,y,19+3*d,-4*f2);
        }
      }
      plinth(153,42,98,46,11,metal);plinth(156,45,92,40,9,'#041726');
      legend(g,active?(reveal?(match?'MATCH':'DRAWN'):'MIXING'):drawn.length?'HITS':'PICK',lens,57,10,style,79);
      const live=drawn.slice(0,n+(reveal?1:0)).filter(i=>held.has(i)).length;
      legend(g,drawn.length?live+' / 6':'6 of 49',lens,74,16,'#fff1cb',80);
      if(reveal&&phase>=.74)legend(g,String(current+1),lens,cy,37,style,87);
    }
    function reset(){
      set.forEach((b,i)=>Object.assign(b,start[i]));t=0;
      for(let k=0;k<28;k++)step(set,false);
      paint(set,[],new Set(),0,0,0);
    }
    // 1.55 s of mixing, then six independent lift / inspect / roll cues.
    // The extra pause on the last capsule is fixed for every outcome.
    const starts=[1.55,3.60,5.65,7.70,9.75,12.70];
    const length=15.25;
    function update(drawn,p,held){
      const clock=p*length;
      let n=0;
      while(n<6&&clock>=starts[n]+1.92)n++;
      const u=n===6?0:sat((clock-starts[n])/1.92);
      const extracted=drawn.slice(0,n);
      const remaining=set.filter(b=>!extracted.includes(b.i));
      const target=Math.floor(clock*90);
      for(let i=t;i<Math.min(t+12,target);i++)step(remaining,n<6);
      t=target;
      paint(remaining,drawn,held,n,u,clock,n===5?.85:.35);
      return {count:n+(u>=.47?1:0),lift:n+(u>=.12?1:0),drop:n+(u>=.90?1:0)};
    }
    reset();
    return {reset,update,duration:length*1000};
  }

  // The ten positions on this number lantern fill in the actual Keno draw order.
  function lantern(parent) {
    const g=canvas(parent,326,340,'ci-lantern','Keno draw lantern');
    g.translate(163,165);
    g.canvas.setAttribute('aria-hidden','true');
    const metal=gradient(g,-113,-125,97,146,brass);
    const blue=['#ebfaff','#ad94ff','#5655bb','#221343','#786bd2'];
    function paint(drawn=[],p=0,held=new Set()) {
      g.clearRect(-163,-165,326,340);
      const n=drawn.length?Math.min(10,Math.floor(p*10+.00001)):0;
      const current=n>0?drawn[n-1]:null;
      const pulse=p===1||!n?0:Math.sin((p*10%1)*Math.PI);
      circle(g,0,0,153,metal);circle(g,0,0,148,'#130f21');
      circle(g,0,0,142,gradient(g,-140,-36,119,97,['#4c3167','#140e23','#2c2559']));
      for(let k=0;k<60;k++) {
        g.save();g.rotate(TAU*k/60);
        path(g,[[0,-149],[0,k%6===0?-139:-145]],k%6===0?'#fbe4a9':'#b7a3c684',1.4);
        g.restore();
      }
      for(let k=0;k<10;k++) {
        const a=k*TAU/10,x=109*Math.sin(a),y=-109*Math.cos(a);
        circle(g,x,y,27,metal);circle(g,x,y,24,'#0e0c1c');
        if(k<n) {
          const match=held.has(drawn[k]);
          if(k===n-1&&pulse) {
            g.shadowColor=match?'#fff195':'#80d7ff';g.shadowBlur=22*pulse;
          }
          bead(g,x,y,22,match?gold:blue);g.shadowBlur=0;
          circle(g,x,y,15,match?'#fff1c7':'#f4efff');
          legend(g,drawn[k]+1,x,y,17,'#170e2a',26);
        } else {
          path(g,[[x,y-9],[x+6,y],[x,y+9],[x-6,y],[x,y-9]],'#a99dd980',1.5);
        }
      }
      if(drawn.length&&p<1){
        const progress=p*10-n;
        const a=(Math.max(0,n-1)+1-(1-progress)**2)*TAU/10;
        const x=109*Math.sin(a),y=-109*Math.cos(a);
        g.save();g.translate(x,y);g.lineWidth=2.6;
        g.shadowColor='#ffdb87';g.shadowBlur=10;g.strokeStyle='#ffefbf';
        g.beginPath();g.arc(0,0,28,0,TAU);g.stroke();g.restore();
        for(let j=0;j<12;j++){
          const t=a-j*.04;
          circle(g,146*Math.sin(t),-146*Math.cos(t),2.6-j*.18,'#fae2a6');
        }
      }
      circle(g,0,0,78,metal);circle(g,0,0,73,'#121123');
      circle(g,0,0,67,gradient(g,0,-64,0,67,['#2e2a53','#0c0918','#211b38']));
      legend(g,n?'BALL '+n+' / 10':'KENO',0,-32,12,'#bdafff',92);
      const chosen=current!==null && held.has(current);
      legend(g,n?String(current+1).padStart(2,'0'):'40',0,5,50+6*pulse,chosen?'#ffdb81':'#fcf7ff',93);
      legend(g,n?(chosen?'MATCH':'DRAWN'):'PICK 5',0,43,13,chosen?'#ffdd93':'#adf7ee',90);
    }
    paint();
    return paint;
  }

  function ticket(env, spec) {
    const {body, note, action, begin, busy, settle, animate, rand, sound} = env;
    const {size, count, draw, pays} = spec;
    const wrap = panel(body, 'ci-draw-wrap');
    const globe = size === 49 ? aurora(wrap) : null;
    const drum = size === 40 ? lantern(wrap) : null;
    const area = panel(wrap, 'ci-draw ci-draw-' + size);
    const tray = panel(area, 'ci-tray');
    const balls = range(draw).map(() => node(tray, 'span', 'ci-ball'));
    const grid = panel(area, 'ci-numbers');
    const lines=[new Set()];
    let active=0, last=null, quantity=1, review=0;
    const lineName=i=>'ABCDE'[i];
    const sorted=set=>[...set].sort((a,b)=>a-b);
    const numbers=set=>set.map(i=>i+1).join(' ');
    const keyOf=set=>sorted(set).join(',');
    function conflict(i,set=lines[i]){
      return set.size===count&&lines.some((other,k)=>i!==k&&other.size===count&&keyOf(set)===keyOf(other));
    }
    const ready=()=>lines.every((set,i)=>set.size===count&&!conflict(i));
    const bar=panel(body,'ci-slip');
    body.insertBefore(bar,wrap);
    const tabs=panel(bar,'ci-lines');
    tabs.setAttribute('role','group');
    label(tabs,'Choose a ticket to edit');
    const remove=press(tabs,'ci-adjust','−',()=>{
      if(busy()||lines.length<2)return;
      lines.splice(active,1);active=Math.min(active,lines.length-1);
      refresh();sound('click');
    });
    label(remove,'Remove selected line');
    const letters=range(5).map(i=>press(tabs,'ci-line',lineName(i),()=>selectLine(i)));
    const add=press(tabs,'ci-adjust','+',()=>{
      if(busy()||lines.length===5)return;
      active=lines.length;lines.push(new Set());refresh();sound('click');
    });
    label(add,'Add one line');
    const cost=node(bar,'strong','ci-slip-cost');
    const timeline=panel(body,'ci-draw-timeline');
    body.insertBefore(timeline,wrap);
    timeline.hidden=true;
    const modes=globe?options(env,bar,['Single draw','Double draw'],i=>{quantity=i+1;refresh();sound('click');}):[];
    const chapters=['Dawn','Dusk'].map((title,k)=>{
      const btn=press(timeline,'ci-chapter','',()=>{
        if(!last||busy()||k>=last.series.length)return;
        review=k;sound('tick');
        selectLine(active,true);
      });
      node(btn,'strong','ci-chapter-name',title);
      const chips=range(6).map(()=>node(btn,'span','ci-chapter-ball','–'));
      const sum=node(btn,'b','ci-chapter-sum','');
      return {btn,chips,sum};
    });
    function renderChapter(k,series,unit,shown=6){
      const r=series[k],{btn,chips,sum}=chapters[k];
      selected(btn,review===k);
      btn.disabled=busy();
      const found=lines[active];
      chips.forEach((ball,j)=>{
        ball.textContent=j<shown?r.drawn[j]+1:'–';
        ball.classList.toggle('lit',j<shown&&found.has(r.drawn[j]));
      });
      sum.textContent=shown<6?shown+'/6':fmt(r.paid*unit);
      label(btn,(k?'Dusk':'Dawn')+' · '+numbers(r.drawn.slice(0,shown))+(shown<6?'':' · '+fmt(r.paid*unit)+' returned'));
    }
    const book=panel(body,'ci-line-book');
    const buttons = range(size).map(i => press(grid, 'ci-number', i+1, () => {
      if (busy()) return;
      const picks=lines[active];
      if (picks.has(i)) picks.delete(i);
      else if (picks.size < count) picks.add(i);
      else return;
      refresh();sound('click');
    }));
    const payoutRow = panel(area, 'ci-payouts');
    const constellation=thread(grid,buttons,'#ffd883');
    const tiers = [];
    pays.forEach((pay,i) => {
      if (!pay) return;
      const tier = node(payoutRow,'div','ci-tier',i + ' hits');
      tiers[i] = tier;
      node(tier,'b','',mult(pay));
    });
    // Preserve manually selected numbers and complete the rest from the
    // complement. Choose unique lines without changing the public draw.
    function populate(i,keep){
      const fixed=keep?lines[i]:new Set();
      const pool=range(size).filter(n=>!fixed.has(n));
      const missing=count-fixed.size;
      const mix=sample(rand,pool.length).map(k=>pool[k]);
      const next=new Set([...fixed,...mix.slice(0,missing-1)]);
      // At most four numbers are excluded by the other four lines.
      const choice=mix.slice(missing-1).find(n=>!conflict(i,new Set([...next,n])));
      next.add(choice);
      lines[i]=next;
    }
    const quick = action('Quick pick', () => {
      if (busy()) return;
      populate(active,false);refresh();sound('deal');
    });
    const fill=action('Fill gaps',()=>{
      if(busy())return;
      lines.forEach((set,i)=>{if(set.size<count)populate(i,true);});
      refresh();sound('deal');
    });
    const clear = action('Clear', () => {
      if (!busy()) { lines[active].clear(); refresh(); }
    });
    const play = action('Draw ' + draw, () => {
      if (!ready() || !begin(lines.length*quantity)) return;
      refresh();
      if (env.motion) wrap.classList.add('ci-running');
      const unit=env.stake();
      const series=range(quantity).map(()=>{
        const drawn=sample(rand,size,draw);
        const results=lines.map(set=>{
          const matches=drawn.filter(n=>set.has(n));
          return {matches,pay:pays[matches.length]};
        });
        return {drawn,results,paid:results.reduce((sum,r)=>sum+r.pay,0)};
      });
      const total=series.reduce((sum,r)=>sum+r.paid,0);
      const linePays=lines.map((_,i)=>series.reduce((sum,r)=>sum+r.results[i].pay,0));
      const receipt=series.map(({drawn,paid},i)=>(quantity===1?'Draw':i?'Dusk':'Dawn')+' '+numbers(drawn)+' → '+fmt(paid*unit)).join(' · ')+
        ' · '+lines.map((line,i)=>lineName(i)+' '+numbers(sorted(line))+' → '+fmt(linePays[i]*unit)).join(' · ');
      env.resolve(total,receipt);
      const union=new Set(lines.flatMap(set=>[...set]));
      let which=-1,drawn,previousLift=0,previousDrop=0,lastBeat=0;
      const seen=new Set();
      let shown=0;
      function place(i){
        const n=drawn[i],match=lines[active].has(n);
        seen.add(n);
        buttons[n].classList.add(match?'ci-hit':'ci-out');
        label(buttons[n],'Number '+(n+1)+(match?', matched':', drawn'));
        balls[i].className='ci-ball ci-drawn'+(match?' ci-match':'');
        balls[i].textContent=n+1;
        lines.forEach((set,k)=>{
          const hits=[...set].filter(x=>seen.has(x)).length;
          letters[k].dataset.found=hits;
          const bead=book.querySelector('[data-slip="'+k+'"] [data-pick="'+n+'"]');
          if(bead)bead.classList.add('ci-found-number');
        });
        const matched=lines.filter(set=>set.has(n)).length;
        note.textContent='Ball '+(i+1)+' / '+draw+' · '+(n+1)+(matched?' matches '+matched+(matched===1?' line':' lines'):'');
      }
      const sectionTime=globe?globe.duration:draw*1060;
      const duration=sectionTime*quantity;
      animate(duration,p=>{
        const position=p*quantity;
        const k=Math.min(quantity-1,Math.floor(position));
        const progress=position-k;
        if(k!==which){
          which=k;review=k;drawn=series[k].drawn;
          shown=0;seen.clear();previousLift=previousDrop=lastBeat=0;
          if(globe)globe.reset();
          buttons.forEach(b=>b.classList.remove('ci-hit','ci-out'));
          balls.forEach(b=>{b.className='ci-ball';b.textContent='';});
          letters.forEach(b=>delete b.dataset.found);
          book.querySelectorAll('.ci-found-number').forEach(el=>el.classList.remove('ci-found-number'));
          timeline.hidden=quantity===1;
          if(quantity===2)for(let m=0;m<quantity;m++)renderChapter(m,series,unit,m<k?draw:0);
          note.textContent=(quantity===2?(k?'Dusk · ':'Dawn · '):'')+'Mixing '+size+' balls';
          if(p<1)sound('roll',k);
        }
        let target=0;
        if(globe){
          const cue=globe.update(drawn,progress,lines[active]);
          target=cue.count;
          if(cue.lift>previousLift&&p<1)sound('lift',cue.lift-1);
          if(cue.drop>previousDrop&&p<1)sound('drop',cue.drop-1);
          previousLift=cue.lift;previousDrop=cue.drop;
          const seconds=progress*sectionTime/1000;
          if(seconds-lastBeat>(seconds>11.65&&seconds<13?.28:.72)&&p<1&&seconds<13){
            sound('drum',target);lastBeat=seconds;
          }
        }else{
          const step=Math.min(draw,Math.max(0,(progress-.015)/.942*draw));
          target=Math.min(draw,Math.floor(step+.00001));
          drum(drawn,Math.min(1,step/draw),lines[active]);
        }
        if(shown<target){
          if(p<1)sound(union.has(drawn[target-1])?'chime':'tick',target-1);
          while(shown<target)place(shown++);
          if(quantity===2)renderChapter(k,series,unit,shown);
        }
      },()=>{
        wrap.classList.remove('ci-running');
        last={series,linePays,unit,total};
        settle(total,receipt);
        selectLine(active,true);
      });
    },true);
    function showCost(){
      const n=lines.length*quantity;
      cost.textContent=n+' × '+fmt(env.stake())+' · '+fmt(n*env.stake())+' credits';
      if(globe)play.textContent=quantity===2?'Draw twice':'Draw 6';
    }
    function update(){
      showCost();
      const picks=lines[active];
      modes.forEach(b=>b.disabled=busy());
      remove.disabled=busy()||lines.length<2;
      add.disabled=busy()||lines.length===5;
      letters.forEach((b,i)=>{
        b.hidden=i>=lines.length;b.disabled=busy();
        if(b.hidden)return;
        selected(b,i===active);
        const set=lines[i],r=last?.series[review].results[i];
        b.classList.toggle('ci-complete',set.size===count);
        b.classList.toggle('ci-duplicate',conflict(i));
        if(r)b.dataset.found=r.matches.length;
        else delete b.dataset.found;
        label(b,'Line '+lineName(i)+' · '+(r?r.matches.length+' matched':set.size+' selected'));
      });
      quick.disabled=busy();clear.disabled=busy()||!picks.size;
      fill.hidden=lines.length===1;
      fill.disabled=busy()||!lines.some(set=>set.size<count);
      play.disabled=busy()||!ready();
      buttons.forEach((b,i)=>{
        b.disabled=busy()||picks.size===count&&!picks.has(i);
        selected(b,picks.has(i));
      });
      book.replaceChildren();book.hidden=lines.length===1;
      if(book.hidden)return;
      lines.forEach((set,k)=>{
        const row=press(book,'ci-slip-row','',()=>selectLine(k));
        row.disabled=busy();row.dataset.slip=k;selected(row,active===k);
        const r=last?.series[review].results[k];
        const id=lineName(k),vals=sorted(set);
        node(row,'b','ci-slip-name',id);
        const rail=panel(row,'ci-slip-rail');
        for(let j=0;j<count;j++){
          const n=vals[j],hit=r?.matches.includes(n);
          const bead=node(rail,'span','ci-slip-pick'+(hit?' ci-found-number':''),n===undefined?'–':n+1);
          if(n!==undefined)bead.dataset.pick=n;
        }
        const detail=r?r.matches.length+' hit'+(r.matches.length===1?'':'s')+' · '+fmt(last.linePays[k]*last.unit):
          conflict(k)?'Duplicate':set.size===count?'Ready':set.size+' / '+count;
        node(row,'strong',r&&last.linePays[k]>quantity?'ci-slip-prize':'',detail);
        label(row,'Line '+id+' · '+numbers(vals)+' · '+detail+(r?' returned':''));
      });
    }
    function selectLine(index,quiet=false){
      if(busy()||index>=lines.length)return;
      active=index;
      if(!quiet)sound('click');
      if(!last)return refresh();
      const picks=lines[active],{drawn,results}=last.series[review],result=results[active],hits=result.matches.length;
      update();
      if(drum)drum(drawn,1,picks);
      if(globe)globe.update(drawn,1,picks);
      if(quantity===2)for(let k=0;k<quantity;k++)renderChapter(k,last.series,last.unit);
      tiers.forEach(t=>t.classList.remove('ci-earned'));
      if(tiers[hits])tiers[hits].classList.add('ci-earned');
      constellation.clear();
      if(result.pay>1)constellation.connect(result.matches);
      buttons.forEach((b,i)=>{
        const match=drawn.includes(i)?picks.has(i)?'matched':'drawn':'';
        b.className='ci-number'+(match==='matched'?' ci-hit':match?' ci-out':'');
        label(b,'Number '+(i+1)+(match?', '+match:''));
      });
      balls.forEach((b,i)=>{
        b.textContent=drawn[i]+1;
        b.className='ci-ball ci-drawn'+(picks.has(drawn[i])?' ci-match':'');
      });
      note.textContent=(quantity===2?(review?'Dusk · ':'Dawn · '):'')+(lines.length>1?'Line '+lineName(active)+' · ':'')+
        hits+' of '+count+' matched · '+mult(result.pay)+' · '+fmt(last.total*last.unit)+' returned in total';
    }
    function refresh(){
      last=null;review=0;timeline.hidden=true;
      constellation.clear();
      if(drum)drum();
      tiers.forEach(t=>t.classList.remove('ci-earned'));
      if(globe)globe.reset();
      balls.forEach(b=>{b.className='ci-ball';b.textContent='';});
      buttons.forEach((b,i)=>{b.className='ci-number';label(b,'Number '+(i+1));});
      const duplicate=lines.findIndex((set,i)=>conflict(i)),picks=lines[active];
      note.textContent=busy()?'Drawing '+draw+' balls':duplicate>=0?'Choose different numbers for line '+lineName(duplicate):
        ready()?(lines.length===1?'Ticket ready · '+numbers(sorted(picks)):lines.length+' lines ready · '+(quantity===1?'One shared draw':'Two shared draws')):
        picks.size<count?'Line '+lineName(active)+' · Pick '+(count-picks.size)+' more':
        'Complete line '+lineName(lines.findIndex(set=>set.size<count))+' or fill gaps';
      update();
    }
    env.onStake(showCost);
    refresh();
  }

  function scratch(env) {
    const {body, note, action, begin, settle, rand, sound} = env;
    const head=panel(body,'ci-book-head');
    let quantity=1,book=[],cursor=0,summary='',grand=0;
    options(env,head,['1 ticket','3 tickets'],i=>{quantity=i?3:1;prices();});
    const cost=node(head,'strong','ci-pool-cost');
    const progress=panel(body,'ci-round-feed');
    function prices(){
      cost.textContent=fmt(quantity*env.stake())+' credits';
      if(!env.busy())play.textContent=quantity===1?'Open ticket':'Open 3 tickets';
    }
    env.onStake(prices);
    const table = panel(body, 'ci-ticket');
    const legend = panel(table,'ci-jewel-guide');
    for(let i=0;i<6;i++) {
      const type=panel(legend,'ci-jewel-type');
      jewel(canvas(type,64,64,'ci-gem','Jewel for '+mult(foils[i+1])),hues[i]);
      node(type,'span','',mult(foils[i+1]));
    }
    const board = panel(table, 'ci-scratch');
    const cells = range(9).map(i => {
      const button = press(board, 'ci-seal', '', () => reveal(i));
      const art = canvas(button, 64, 64, 'ci-gem', 'Jewel');
      const value = node(button, 'span', 'ci-jewel-pay');
      const foil = canvas(button, 108, 86, 'ci-foil', 'Foil');
      foil.canvas.setAttribute('aria-hidden', 'true');
      return {button, art, value, foil};
    });
    let active = false, symbols = [], award = 0, exposed = 0, stroke = null, ticketNumber=0;
    const pattern=thread(board,cells.map(c=>c.button),'#ffd875');
    const stamp = document.createElement('canvas');
    stamp.width=216; stamp.height=172;
    function engraveFoil(g) {
      g.scale(2,2);
      g.fillStyle = gradient(g, -6, 86, 114, 0, ['#9a572a','#fff3bf','#e8ad5d','#f7d277','#fff7c3','#d4863a']);
      g.fillRect(0,0,108,86);
      for (let x = -84; x < 190; x += 6) {
        path(g, [[x,0],[x+86,86]], '#ffffff4c', 1);
        path(g, [[x,0],[x-86,86]], '#844d2021', 1);
      }
      g.strokeStyle = '#79451b6e';
      g.strokeRect(4,4,100,78);
      g.strokeRect(7,7,94,72);
      // Interlaced engraved rings and pin-light reflections on each seal.
      for (const x of [12,96]) for (const y of [12,74]) {
        bead(g,x,y,3.2,gold);
      }
      const rosette=range(97).map(j=>{
        const a=j*TAU/96,r=26+4*Math.sin(a*12);
        return [54+Math.cos(a)*r,43+Math.sin(a)*r];
      });
      path(g,rosette,'#fff8cecc',1.4);
      for (const r of [26,23]) {
        g.beginPath(); g.arc(54,43,r,0,TAU); g.stroke();
      }
      const star = range(17).map(j => {
        const r = j % 2 ? 6 : (j % 4 ? 13 : 20);
        return [54 + Math.cos(j*TAU/16)*r, 43 + Math.sin(j*TAU/16)*r];
      });
      path(g,star,'#7e4a1aa3',1);
      g.fillStyle = '#a45c2080'; g.fill();
      circle(g,54,43,4,'#fff5bd');
    }
    function cover({button, art, value, foil:g}, i) {
      button.disabled = !active;
      button.className = 'ci-seal';
      label(button, 'Reveal square ' + (i + 1));
      value.textContent = '';
      art.clearRect(0,0,64,64);
      g.globalCompositeOperation = 'source-over';
      g.drawImage(stamp,0,0,108,86);
    }
    function print(i) {
      // Draw only a touched square. Unopened prizes have no text in the DOM.
      const {art,value} = cells[i];
      if (value.textContent) return;
      jewel(art, hues[symbols[i]-1]);
      value.textContent = mult(foils[symbols[i]]);
      value.setAttribute('aria-hidden','true');
    }
    function reveal(i, audible = true) {
      const cell = cells[i];
      if (!active || cell.button.disabled) return;
      print(i);
      cell.button.disabled = true;
      cell.button.classList.add('ci-unsealed');
      cell.foil.clearRect(0,0,108,86);
      const amount = mult(foils[symbols[i]]);
      label(cell.button, 'Square ' + (i+1) + ' · ' + amount);
      if (audible) sound('tick');
      note.textContent = ++exposed + ' of 9 uncovered';
      if (exposed !== 9) return;
      stroke = null;
      active = false;
      board.classList.remove('ci-open');
      const result = foils[award];
      if (award) {
        const matching=[];
        cells.forEach(({button},j) => {
          if (symbols[j] === award) {
            button.classList.add('ci-triple');
            matching.push(j);
          }
        });
        pattern.connect(matching);
      }
      const message = award ? 'Three matching jewels' : 'No matching trio';
      note.textContent = message + ' · ' + mult(result);
      if(quantity>1)node(progress,'span',result>1?'ci-net-up':'','Ticket '+(cursor+1)+' · '+mult(result));
      if(cursor+1<quantity){
        play.textContent='Next ticket';play.disabled=false;
        return;
      }
      settle(grand,summary);prices();
      cells.forEach(({button}) => { button.disabled = true; });
    }
    function start() {
      if (active) {
        // A single, non-interruptible reveal. Individual scratch or keyboard
        // interactions still work between frames, without settling twice.
        play.disabled=true;
        const covered=cells.map(({button},i)=>button.disabled?-1:i).filter(i=>i>=0);
        const generation=ticketNumber;
        let shown=0;
        env.animate(covered.length*360,p=>{
          if(!active || generation!==ticketNumber) return;
          const target=Math.min(covered.length,1+Math.floor(p*covered.length));
          if(shown<target && p<1 && target%2) sound('tick');
          while(shown<target) reveal(covered[shown++],false);
        },()=>{});
        return;
      }
      if(env.busy()){
        if(cursor+1>=book.length)return;
        cursor++;
      }else{
        if(!begin(quantity))return;
        progress.replaceChildren();cursor=0;
        book=range(quantity).map(()=>{
          let ticket=rand(1000);
          return weights.findIndex(weight=>(ticket-=weight)<0);
        });
        grand=book.reduce((sum,i)=>sum+foils[i],0);
        summary=quantity===1?(book[0]?'Three matching jewels':'No matching trio'):
          book.map((i,j)=>'Ticket '+(j+1)+' · '+mult(foils[i])).join(' / ');
        env.resolve(grand,summary);
      }
      active=true;exposed=0;ticketNumber++;award=book[cursor];
      pattern.clear();board.classList.add('ci-open');
      // Fill with pairs and (on a losing ticket) one singleton. No accidental triples.
      const other = sample(rand,6).map(i => i+1).filter(i => i !== award);
      const set = award ? [award,award,award] : [other.pop()];
      while (set.length < 9) {
        const item = other.pop();
        set.push(item,item);
      }
      symbols = sample(rand,9).map(i => set[i]);
      cells.forEach(cover);
      play.textContent = 'Reveal all';
      play.disabled = false;
      note.textContent = 'Ticket '+(cursor+1)+' / '+quantity+' · Match 3 identical jewels';
    }
    // Pointer rubbing, single taps and keyboard buttons reveal the same result.
    function rub(e) {
      if (!active || !stroke || stroke.id !== e.pointerId) return;
      for (const [i,cell] of cells.entries()) {
        if (cell.button.disabled) continue;
        const r = cell.foil.canvas.getBoundingClientRect();
        const x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) continue;
        print(i);
        const g = cell.foil;
        g.globalCompositeOperation = 'destination-out';
        if(stroke.previous && stroke.previous.i===i) {
          path(g,[stroke.previous.point,[108*x,86*y]],'#000',32);
        }
        stroke.previous={i,point:[108*x,86*y]};
        circle(g,108*x,86*y,18,'#000');
        const zone = Math.floor(x*5) + Math.floor(y*4)*5;
        stroke.areas[i].add(zone);
        stroke.last = i;
        if (stroke.areas[i].size >= 4) reveal(i);
        return;
      }
    }
    board.addEventListener('pointerdown', e => {
      if (!active || !e.isPrimary || e.button !== 0) return;
      stroke = {id:e.pointerId, areas:cells.map(() => new Set()), last:null};
      board.setPointerCapture(e.pointerId); rub(e);
    });
    board.addEventListener('pointermove', rub);
    board.addEventListener('pointerup', e => {
      if (!stroke || e.pointerId !== stroke.id) return;
      if (stroke.last !== null) reveal(stroke.last);
      stroke = null;
    });
    board.addEventListener('pointercancel', () => { stroke = null; });
    engraveFoil(stamp.getContext('2d'));
    cells.forEach(cover);
    const play = action('Open ticket', start, true);prices();
    note.textContent = 'Match 3 identical jewels · Up to 100×';
  }

  function pickThree(env) {
    const {body, controls, note, action, begin, busy, settle, rand, animate, sound} = env;
    const machine = panel(body, 'ci-pick3');
    let mode = 0;
    const drums = range(3).map(i => {
      const drum = panel(machine, 'ci-drum');
      const well = panel(drum, 'ci-well');
      const crown=panel(well,'ci-crown');
      for(let k=0;k<3;k++)node(crown,'i','ci-lamp');
      const ball = node(well, 'span', 'ci-ball', '?');
      const slot = panel(drum, 'ci-slot');
      const select = node(slot, 'select', 'ci-digit');
      label(select, 'Your digit ' + (i+1));
      for (const k of range(10)) {
        const item = node(select, 'option', '', k);
        item.value = String(k);
      }
      select.value = String([2,7,4][i]);
      select.addEventListener('change', () => { if (!busy()) ready(); });
      return {ball, select,drum};
    });
    const digits = () => drums.map(({select}) => Number(select.value));
    const permutations = set => [0,1,3,6][new Set(set).size];
    const payout = set => 960 / (mode ? permutations(set) : 1);
    const slips=panel(body,'ci-triples');
    let active=0;
    const book=[digits()];
    const signature=set=>mode?[...set].sort().join(''):set.join('');
    const available=()=>new Set(book.map(signature)).size===book.length;
    function randomValid(except=-1){
      const used=new Set(book.filter((_,i)=>i!==except).map(signature));
      const all=range(1000).map(i=>String(i).padStart(3,'0').split('').map(Number)).filter(set=>!used.has(signature(set)));
      return all[rand(all.length)];
    }
    function select(k){
      active=k;
      drums.forEach(({select},i)=>{select.value=String(book[k][i]);});
      ready();
    }
    function refresh(winners){
      slips.replaceChildren();
      book.forEach((set,k)=>{
        const b=press(slips,'ci-triple-line',String.fromCharCode(65+k)+' · '+set.join('')+(winners?' · '+fmt(winners[k]*env.stake()):''),()=>{if(!busy())select(k);});
        b.disabled=busy();selected(b,k===active);
        if(winners?.[k])b.classList.add('ci-net-up');
      });
      const add=press(slips,'ci-change','+',()=>{
        if(busy()||book.length>=5)return;
        book.push(randomValid());select(book.length-1);
      });
      label(add,'Add a random ticket');add.disabled=busy()||book.length>=5;
      const sub=press(slips,'ci-change','−',()=>{
        if(busy()||book.length===1)return;
        book.splice(active,1);select(Math.min(active,book.length-1));
      });
      label(sub,'Remove current ticket');sub.disabled=busy()||book.length===1;
      node(slips,'strong','ci-pool-cost',book.length+' × '+fmt(env.stake())+' · '+fmt(book.length*env.stake())+' credits');
      play.disabled=busy()||!available();
    }
    function ready(){
      book[active]=digits();
      drums.forEach(({ball,drum})=>{
        ball.className='ci-ball';ball.textContent='?';ball.style.transform='';
        drum.classList.remove('ci-locked');
      });
      refresh();
      const ways=mode?permutations(digits()):1;
      note.textContent=available()?'Line '+String.fromCharCode(65+active)+' · '+ways+' in 1,000 · '+mult(payout(digits())):'Change duplicate lines to play';
    }
    env.onStake(ready);
    options(env,controls,['Exact','Any order'],i=>{mode=i;ready();});
    action('Quick pick',()=>{
      if(busy())return;
      book[active]=randomValid(active);select(active);
    });
    const play=action('Draw 3',()=>{
      if(!available()||!begin(book.length))return;
      const result=range(3).map(()=>rand(10));
      const winners=book.map(set=>signature(set)===signature(result)?payout(set):0);
      const prize=winners.reduce((a,b)=>a+b,0),match=prize>0;
      const receipt='Draw '+result.join('')+(mode?' · Any order':' · Exact order')+' · '+book.map((set,i)=>'Ticket '+set.join('')+' → '+fmt(winners[i]*env.stake())).join(' / ');
      env.resolve(prize,receipt);
      ready();note.textContent='Drawing · '+book.length+' ticket'+(book.length===1?'':'s');
      if(env.motion)sound('roll',1);
      let landed=0,lastClick=-.1;
      animate(6970,p=>{
        drums.forEach(({ball,drum},i)=>{
          const stop=[.38,.63,.97][i];
          const t=Math.min(1,Math.max(0,(p-stop+.19)/.19));
          if(!t&&p<stop){
            ball.textContent='?';
            ball.style.transform='translateY('+(-42+14*Math.sin(p*95+i*3))+'%) rotate('+(p*2130+i*35)+'deg)';
            if(i===landed&&p-lastClick>.077){sound('tick');lastClick=p;}
            return;
          }
          // Drop under gravity, then rebound twice with decreasing energy.
          const ramp = Math.min(1,t/.52);
          const u = t<.82?(t-.52)/.30:(t-.82)/.18;
          const lift = t<.52?59*(1-ramp*ramp):(t<.82?17:5)*4*u*(1-u);
          ball.style.transform = 'translateY(-' + lift + '%) rotate(' + ((1-t) * 540) + 'deg)';
          if (t === 1 && i === landed) {
            if(p<1)sound('drop',i);
            note.textContent='Digit '+(i+1)+' / 3 · '+result.slice(0,i+1).join(' ');
            ball.textContent = result[i];
            ball.classList.add('ci-rolled');
            drum.classList.add('ci-locked');
            landed++;
          }
        });
      }, () => {
        if (match) drums.forEach(({ball}) => ball.classList.add('ci-match'));
        note.textContent='Draw '+result.join('')+' · '+fmt(prize*env.stake())+' credits returned';
        settle(prize,receipt);refresh(winners);
      });
    }, true);
    ready();
  }
})();
