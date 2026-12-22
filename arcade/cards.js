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
  const pairBonus = ([a,b]) => rank(a) !== rank(b) ? 0 : a === b ? 26 : red(a) === red(b) ? 13 : 6;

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
  const duelGross = (dragon, choice, winner) => winner === 2 ? (choice === 2 ? 9 : dragon ? 0.5 : 1)
    : winner === choice ? (!dragon && choice === 1 ? 1.95 : 2) : 0;

  const basic = 'Aim for 21 without going over. Aces count 1 or 11, face cards 10. Hit draws a card. Stand ends your hand. A regular win returns 2× your stake including the stake. ';
  const common = 'Dealer stands on all 17s. Ties push. An initial ace and ten-value card beats a drawn 21 and pays 3:2. ';
  const dbl = 'Two stakes are reserved. Double on your first two cards to use the second stake and take exactly one more card. Otherwise the unused stake comes back. ';
  const split = 'You may instead split equal ranks once for the second stake. No doubling after a split. Split aces get one card each. Split 21 pays as a regular win. ';
  const bjText = [
    common + dbl + split + 'VIP allows late surrender of an unsplit opening hand for half the active stake. Five cards totaling 21 or less win automatically after the natural check.',
    common + dbl + split,
    common + 'Speed uses one stake. Choose Hit or Stand once. After your third card the dealer plays automatically. No decision timer.',
    'Both dealer cards are exposed. The dealer hits soft 17 and wins all ties except matching naturals, which push. A natural pays even money. ' + dbl,
    common + 'Optional Pairs costs a second stake. The opening pair alone pays 5:1 for opposite colors, 12:1 for matching colors or 25:1 for identical suits. The side bet settles even if the main hand loses.'
  ];
  const tableText = [
    'Choose Player (1:1), Banker (0.95:1 after commission), or Tie (8:1). A tie returns either main stake. Aces count 1, tens and pictures 0. Only the last digit counts. An opening 8 or 9 ends the draw. Player draws on 0–5. If Player stands, Banker draws on 0–5. Otherwise Banker draws on 0–2, on 3 except against an 8, on 4 against 2–7, on 5 against 4–7, and on 6 against 6–7. Closest to 9 wins.',
    'Choose Dragon or Tiger (1:1), or Tie (8:1). Each side gets one card. Highest rank wins. Aces are low, kings high and suits have no value. A tie returns half a Dragon or Tiger stake.',
    'Tap any cards to hold them and draw once to replace the others. No dealer. Total returns including stake, per credit played — jacks or better 1, two pair 2, three of a kind 3, straight 4, flush 6, full house 9, four of a kind 25, straight flush 50, royal flush 800. All other hands return zero.',
    'Two stakes are reserved. Fold to forfeit the ante and recover the other stake, or Play to use it. Dealer needs queen high or better. Otherwise the ante pays 1:1 and Play is returned. Win both at 1:1 or push ties. On Play, a straight adds 1×, trips 4× and a straight flush 5× regardless of dealer. Hand order, low to high — high card, pair, flush, straight, trips, straight flush.',
    'Three stakes are reserved. See one dealer card before folding (lose the ante only) or raising with the other two stakes. Dealer needs ace-king high or better. Otherwise the ante pays 1:1 and the raise returns. Ties push. A winning ante pays 1:1. Winning raise odds — high card or pair 1:1, two pair 2:1, trips 3:1, straight 4:1, flush 5:1, full house 7:1, quads 20:1, straight flush 50:1, royal flush 100:1.'
  ];
  function cardRules(game) {
    const v = game.variant;
    if (!Number.isInteger(v) || v<0 || v>4 || (!isBJ(game) && game.type !== 'tables')) throw new RangeError('Unknown card table');
    const decks = isBJ(game) ? (v === 4 ? 6 : 1) : v <= 1 ? 8 : 1;
    return (isBJ(game) ? basic + bjText[v] : tableText[v]) +
      ' Fresh shuffle each round (' + decks + (decks > 1 ? ' decks).' : ' deck).');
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
  function portrait(r,ink) {
    const hat = r === 11 ? '<path fill="'+ink+'" d="M21 19Q22 6 39 11L53 15 48 20Z"/><path fill="#f5c666" d="M25 17Q14 8 34 5L32 10Z"/>'
      : '<path fill="#f7cc69" d="M23 20L19 9 29 14 34 6 40 14 50 9 46 20Z"/><path fill="'+ink+'" d="M34 11l3 4 -3 3 -3 -3Z"/>';
    const beard = r === 13 ? '<path fill="#ac612c" d="M28 26Q26 41 43 32Q45 42 34 45Q24 40 28 26Z"/>'
      : r === 12 ? '<path fill="#f4bc61" d="M30 21Q14 18 21 42L29 39Z"/>' : '';
    const half = '<g stroke="#152436" stroke-width="1.2" stroke-linejoin="round">'+
      '<path fill="'+ink+'" d="M15 52V42L31 34 46 37 57 47V52Z"/>'+
      '<path fill="#ffdb9f" d="M27 18L43 18 42 23 46 28 43 29 42 35 31 35 25 27Z"/>'+
      '<path fill="#914129" d="M21 33Q16 16 33 18L28 32Z"/>'+hat+beard+
      '<path d="M36 23L40 23M38 24V26M39 31H43"/>'+
      '<path fill="#e2ac4e" d="M17 42L24 39 49 52H37Z"/><path fill="#fff2c7" d="M54 43L50 40 33 51 40 52Z"/></g>';
    return '<rect x="14" y="7" width="44" height="86" rx="2" fill="#c9e1df" stroke="#916a33"/>'+half+'<g transform="rotate(180 36 50)">'+half+'</g>';
  }
  function faceArt(c) {
    const r = rank(c), ink = red(c) ? '#b9213d' : '#112335';
    const pip = (x,y,s) => '<path transform="translate('+x+' '+y+') scale('+s+')'+(y>50?' rotate(180)':'')+'" d="'+shapes[suit(c)]+'"/>';
    const corner = '<text x="8" y="15" text-anchor="middle" font-size="'+(r===10?11:14.5)+'" font-family="Georgia,serif" font-weight="bold">'+face(r)+'</text>'+pip(8,23,.42);
    const center = r === 14 ? pip(36,50,1.7) : r>10 ?
      '<g transform="translate(2.16 0) scale(.94 1)">'+portrait(r,ink)+'</g>' : positions[r].map(([x,y])=>pip(x,y,.62)).join('');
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
    const sides = dragon ? ['Dragon','Tiger','Tie'] : ['Player','Banker','Tie'];
    const table = node('section', 'ct-table ct-v'+theme+(ctx.motion ? ' ct-animate' : ''));
    const felt = node('div','ct-felt'), board = node('div','ct-board');
    const hint = node('div','ct-hint'), bar = node('div','ct-bar');
    const chips = node('div','ct-chips');
    for (let i=0;i<3;i++) chips.append(node('i','ct-chip'));
    chips.setAttribute('aria-hidden','true');
    board.setAttribute('aria-live','polite');
    hint.setAttribute('aria-live','polite');
    felt.append(chips,board);
    table.append(felt,hint,bar);
    root.replaceChildren(table);
    let active = false, disposed = false, draw, unit, reserve, side = 0, pairs = false;
    let player, dealer, hands, current, doubled, held;
    function action(text,fn,primary=false,pressed=null) {
      const el = ctx.button(text,() => {
        if (disposed || !bar.contains(el)) return;
        const keepFocus = document.activeElement === el;
        fn();
        if (keepFocus && !disposed && !bar.contains(el)) {
          const next = Array.from(bar.children).find(b=>b.textContent === text) || bar.firstElementChild;
          next?.focus({preventScroll:true});
        }
      },primary);
      if (pressed !== null) el.setAttribute('aria-pressed',String(pressed));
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
        el.addEventListener('click',() => {
          if (!active || disposed || !board.contains(el)) return;
          held[index] = !held[index];
          el.setAttribute('aria-pressed',String(held[index]));
          caption.textContent = held[index] ? 'Held' : 'Hold';
          sound('tick');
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
        const el = card(c,i,options.hold,options.enter?.(i) ?? true);
        if (options.flip?.(i)) el.className += ' ct-turnover';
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
    }
    function ready() {
      bar.replaceChildren();
      reserve = theme === 9 ? 3 : [0,1,3,8].includes(theme) || (theme === 4 && pairs) ? 2 : 1;
      if (theme === 5 || dragon) {
        sides.forEach((name,i) => {
          action(name,()=>{side = i; sound('tick'); ready();},false,side === i);
        });
        const odds = side === 2 ? '8:1' : !dragon && side === 1 ? '0.95:1' : '1:1';
        hint.textContent = sides[side]+' pays '+odds+(side === 2 ? '' : dragon ? ' · Tie returns half' : ' · Tie returns stake');
      } else if (theme === 4) {
        action(pairs ? 'Pairs on' : 'Pairs off',()=>{pairs = !pairs; sound('tick'); ready();},false,pairs);
        hint.textContent = pairs ? '2 stakes · One on blackjack, one on pairs' : '1 stake · Add a pair bet for a second stake';
      } else if (theme === 9 || theme === 8) {
        hint.textContent = reserve+' stakes reserved · Fold to recover '+(reserve-1);
      } else if (reserve === 2) {
        hint.textContent = '2 stakes reserved · Unused stake returned';
      } else hint.textContent = theme === 7 ? 'Hold cards, then draw once' : 'One stake · One decision';
      action('Deal', deal, true);
    }
    function settle(multiplier,message) {
      if (!active || disposed) return;
      active = false;
      ctx.finish(Math.round(multiplier * unit * 100)/100,message);
      if (!disposed) ready();
    }
    function deal() {
      if (active || disposed) return;
      unit = ctx.stake();
      if (!ctx.begin(reserve)) return;
      active = true;
      bar.replaceChildren();
      board.replaceChildren();
      draw = shoe(theme === 4 ? 6 : theme === 5 || dragon ? 8 : 1,rand);
      sound('deal');
      if (bj) openBlackjack();
      else if (theme <= 6) duel();
      else openPoker();
    }
    function duel() {
      [player,dealer] = dragon ? [[draw()],[draw()]] : baccarat(draw);
      const value = a => dragon ? dragonValue(a[0]) : baccaratSum(a);
      const a = value(player), b = value(dealer);
      const winner = a === b ? 2 : a > b ? 0 : 1;
      const result = duelGross(dragon,side,winner);
      const label = x => dragon ? (x === 1 ? 'A' : face(x)) : String(x);
      const box = node('div','ct-duel');
      board.append(box);
      row(sides[0],player,label(a),{selected:winner===0,container:box});
      row(sides[1],dealer,label(b),{selected:winner===1,container:box});
      settle(result,(winner === 2 ? 'Tie' : sides[winner]+' wins')+' · Your pick: '+sides[side]);
    }
    function openPoker() {
      const n = theme === 8 ? 3 : 5;
      player = Array.from({length:n},draw);
      if (theme === 7) {
        held = Array(5).fill(false);
        row('Your hand',player,poker(player).label,{hold:true});
        hint.textContent = 'Tap cards to hold · Unheld cards will be replaced';
        action('Draw',() => {
          sound('deal');
          player = player.map((c,i)=>held[i] ? c : draw());
          const best = poker(player), gross = videoReturn(best);
          board.replaceChildren();
          row('Final hand',player,best.label,{enter:i=>!held[i]});
          settle(gross,best.label + (gross === 1 ? ' · Stake returned' : !gross ? ' · No payout' : ''));
        },true);
      } else {
        dealer = Array.from({length:n},draw);
        row('Dealer',dealer.map((c,i) => theme === 9 && !i ? c : null),theme === 9 ? 'A-K+' : 'Q+');
        row('You',player,poker(player).label,{selected:true});
        hint.textContent = theme === 8 ? 'Play one more stake or fold' : 'Raise two stakes or fold';
        action('Fold',()=>settle(reserve-1,'Fold · Ante lost'));
        action(theme === 8 ? 'Play' : 'Raise',()=> {
          sound('deal');
          const p = poker(player), d = poker(dealer);
          const result = studReturn(p,d,theme === 8);
          board.replaceChildren();
          row('Dealer',dealer,d.label,{enter:i=>theme === 8 || i>0,flip:i=>theme === 8 || i>0});
          row('You',player,p.label,{enter:()=>false});
          settle(result.gross,result.msg);
        }, true);
      }
    }
    function openBlackjack() {
      player = [draw()]; dealer = [draw()];
      player.push(draw()); dealer.push(draw());
      current = 0;
      doubled = false;
      hands = [player];
      if (sum(player).value === 21 || sum(dealer).value === 21) return resolveBJ(false,true);
      showBJ(false,true);
    }
    function showBJ(over,first=false,changed=-1,oldDealer=2) {
      const reveal = over || v === 3;
      const visible = reveal ? dealer : [dealer[0],null];
      const score = hand => {
        const {value,soft} = sum(hand);
        return value > 21 ? 'Bust · '+value : value === 21 ? '21' : soft ? 'Soft '+value : String(value);
      };
      board.replaceChildren();
      row('Dealer',visible,reveal ? score(dealer) : face(rank(dealer[0]))+' + ?',{
        enter:i=>first || (over && ((i===1 && v!==3) || i>=oldDealer)),
        flip:i=>over && !first && i===1 && v!==3
      });
      const split = hands.length > 1;
      const box = node('div',split ? 'ct-split' : 'ct-single');
      board.append(box);
      hands.forEach((hand,i) => {
        row(split ? 'Hand '+(i+1) : 'You',hand,score(hand),{
          selected:!over && i===current, container:box, enter:j=>first || ((changed===i || changed===2) && j===hand.length-1)
        });
      });
      if (over) return;
      const hand = hands[current], opening = !split && hand.length === 2;
      bar.replaceChildren();
      hint.textContent = split ? 'Play hand '+(current+1)+' of 2' : v === 2 ? 'One decision · Hit takes one card' :
        v === 4 && pairs ? (pairBonus(player) ? 'Pair · '+(pairBonus(player)-1)+':1' : 'No opening pair') :
        v === 3 ? 'Dealer hits soft 17 · Dealer wins ordinary ties' : 'Dealer stands on all 17s';
      action('Hit',()=>take(false),true);
      action('Stand',()=>advance(-1));
      if (opening && [0,1,3].includes(v)) action('Double',()=>take(true));
      if (opening && v <= 1 && rank(hand[0])===rank(hand[1])) {
        action('Split',()=> {
          sound('deal');
          hands = [[hand[0],draw()],[hand[1],draw()]];
          if (rank(hand[0])===14) return resolveBJ(false,false,2);
          current = hands.findIndex(h=>sum(h).value < 21);
          if (current < 0) return resolveBJ(false,false,2);
          showBJ(false,false,2);
        });
      }
      if (v===0 && opening) action('Surrender',()=>resolveBJ(true));
    }
    function take(double) {
      doubled = double;
      const hand = hands[current];
      hand.push(draw());
      sound('deal');
      if (doubled || v===2 || sum(hand).value>=21 || (v===0 && hand.length===5)) return advance(current);
      showBJ(false,false,current);
    }
    function advance(changed) {
      do { current++; } while (current<hands.length && sum(hands[current]).value>=21);
      if (current===hands.length) resolveBJ(false,false,changed);
      else showBJ(false,false,changed);
    }
    function resolveBJ(surrender,first=false,changed=-1) {
      const charlie = hand => v===0 && hand.length===5 && sum(hand).value<=21;
      const oldDealer = dealer.length;
      if (!first && !surrender && hands.some(h=>!charlie(h) && sum(h).value<=21)) {
        while (sum(dealer).value<17 || (v===3 && sum(dealer).value===17 && sum(dealer).soft)) dealer.push(draw());
      }
      const d = sum(dealer).value, natural = dealer.length===2 && d===21;
      const sideBet = v===4 && pairs;
      const bonus = sideBet ? pairBonus(player) : 0;
      const cost = doubled ? 2 : 1;
      const unused = reserve - cost*hands.length - Number(sideBet);
      let gross = unused + bonus;
      const results = hands.map(hand=>{
        const n = sum(hand).value;
        if (surrender) {gross += .5; return 'Surrender';}
        if (n>21) return 'Bust';
        if (n===21 && hand.length===2 && hands.length===1 && !natural) {
          gross += v===3 ? 2 : 2.5;
          return 'Blackjack';
        }
        if (charlie(hand)) {gross += cost*2; return 'Five-card Charlie';}
        if (n===d && (v!==3 || natural)) {gross += cost; return 'Push';}
        if (n>d || d>21) {gross += cost*2; return d>21 ? 'Dealer bust' : 'Win';}
        return natural ? 'Dealer blackjack' : 'Dealer wins';
      });
      showBJ(true,first,changed,oldDealer);
      settle(gross,results.join(' / ')+(sideBet ? bonus ? ' · Pair pays '+(bonus-1)+':1' : ' · No pair' : ''));
    }
    intro();
    ready();
    return () => { disposed = true; table.remove(); };
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = {cards,cardRules,shoe,sum,pairBonus,poker,compare,videoReturn,studReturn,baccarat,bankerDraws,duelGross,faceArt};
  } else {
    A.cards = cards;
    A.cardRules = cardRules;
  }
})(typeof window === 'undefined' ? {} : (window.Arcade ||= {}));
