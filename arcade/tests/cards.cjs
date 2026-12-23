// node --test arcade/tests/cards.cjs · no network or third-party test dependencies
const test = require('node:test');
const assert = require('node:assert/strict');
const {cards,cardRules,blackjack,classicTable,canSplit,shoe,sum,pairBonus,poker,compare,videoReturn,studReturn,baccarat,bankerDraws,duelGross,faceArt} = require('../cards.js');
const hand = str => str.split(' ').map(([rank,suit])=>'23456789TJQKA'.indexOf(rank)+13*'shcd'.indexOf(suit));
const score = str => poker(hand(str));

test('Shoe contains every card exactly once per deck and all engravings render',()=>{
  const draw = shoe(6,n=>n-1);
  const all = Array.from({length:312},draw);
  for(let i=0;i<52;i++) {
    assert.equal(all.filter(x=>x===i).length,6);
    assert.match(faceArt(i),/^<svg/);
    assert.doesNotMatch(faceArt(i),/NaN|undefined/);
  }
});

test('Soft totals, aces and all four pair-bet outcomes',()=>{
  assert.deepEqual(sum(hand('As Ah 5d')),{value:17,soft:true});
  assert.deepEqual(sum(hand('As Ah 5d 8s')),{value:15,soft:false});
  assert.deepEqual(['Ac Qc','Ac Ah','Ac As','Ac Ac'].map(s=>pairBonus(hand(s))),[0,7,13,26]);
});

test('Video pay table, low straights, kickers and equal ranks across suits',()=>{
  ['Ac Kh Qs Js 8h','Ts Th 9s 7h 2s','Jh Jd 7d 9s 4s','2s 2h 3s 3h 9s','Ks Kh Kc Jd 3h','Ah 2d 3c 4d 5s',
    '5s 3s As 7s 9s','4s 4c 4d 8h 8c','As Ac Ah Ad 2h','As 2s 3s 4s 5s','Th Jh Qh Kh Ah'].forEach((str,i)=>{
      assert.equal(videoReturn(score(str)),[0,0,1,2,3,4,6,9,25,50,800][i]);
    });
  assert.equal(compare(score('Ah 2d 3c 4d 5s'),score('2d 3d 4h 5h 6s')),-1);
  assert.equal(compare(score('Kh Kd 3c 3d 5s'),score('Kc Ks 3s 3h 4s')),1);
  assert.equal(compare(score('As Ks Js 5c 3c'),score('Ah Kh Jh 5s 3s')),0);
});

test('All 22,100 three-card combinations have the expected category counts',()=>{
  const counts = [0,0,0,0,0,0];
  for(let a=0;a<50;a++) for(let b=a+1;b<51;b++) for(let c=b+1;c<52;c++) counts[poker([a,b,c]).category]++;
  assert.deepEqual(counts,[16440,3744,1096,720,52,48]);
  assert.equal(compare(score('As 2h 3d'),score('3s 4s 6s')),1);
});

test('All 2,598,960 five-card combinations give the expected category counts',()=>{
  const counts = Array(10).fill(0);
  for(let a=0;a<48;a++) for(let b=a+1;b<49;b++) for(let c=b+1;c<50;c++)
    for(let d=c+1;d<51;d++) for(let e=d+1;e<52;e++) counts[poker([a,b,c,d,e]).category]++;
  assert.deepEqual(counts,[1302540,1098240,123552,54912,10200,5108,3744,624,36,4]);
});

test('Stud qualification, ante bonus and raises',()=>{
  assert.equal(studReturn(score('3c 4h 6h'),score('Jc 9h 8c'),true).gross,3);
  assert.equal(studReturn(score('3c 4h 6h'),score('Qc 9h 8c'),true).gross,0);
  assert.equal(studReturn(score('3c 4h 5h'),score('Qc Qh Qs'),true).gross,1);
  assert.equal(studReturn(score('3c 4c 5c'),score('Qc Qh Qs'),true).gross,9);
  const royal = score('As Ks Qs Js Ts');
  assert.equal(studReturn(royal,score('Ac Qs Jh 8d 7d'),false).gross,4);
  assert.equal(studReturn(royal,score('Ac Kh Jh 8d 7d'),false).gross,204);
  assert.equal(studReturn(royal,score('Ac Kc Qc Jc Tc'),false).gross,3);
});

test('Baccarat third-card tableau, naturals, ties and commission',()=>{
  const permitted = ['0123456789','0123456789','0123456789','012345679','234567','4567','67','','',''];
  for(let bank=0;bank<=9;bank++) {
    assert.equal(bankerDraws(bank,null),bank<=5);
    for(let extra=0;extra<=9;extra++) assert.equal(bankerDraws(bank,extra),permitted[bank].includes(String(extra)));
  }
  for(const [sequence,counts] of [['As Th 8d 3h',[2,2]],['2c 3c Qs Kd 8d',[3,2]],['7h Ac Th 4s 9c',[2,3]],['As 3h 2s Kd 4s Ac',[3,3]]]) {
    const seq = hand(sequence);
    assert.deepEqual(baccarat(()=>seq.shift()).map(x=>x.length),counts);
    assert.equal(seq.length,0);
  }
  assert.equal(duelGross(false,1,1),1.95);
  assert.equal(duelGross(false,1,2),1);
  assert.equal(duelGross(true,1,2),.5);
  assert.equal(duelGross(true,2,2),12); // Tie 11:1 (chantier 7)
});

// Minimal DOM boundary to exercise the same action closures and wallet interface as the browser.
class El {
  constructor(){this.children=[]; this.style={setProperty(){},removeProperty(){}}; this.dataset={}; const set=new Set(); this.classList={add:(...c)=>c.forEach(x=>set.add(x)),remove:(...c)=>c.forEach(x=>set.delete(x)),toggle:(c,f)=>f?set.add(c):set.delete(c),contains:c=>set.has(c)};}
  setAttribute(k,v){this[k]=v;}
  removeAttribute(k){delete this[k];}
  append(...nodes){this.children.push(...nodes);}
  insertBefore(node,ref){const i=this.children.indexOf(ref);this.children.splice(i<0?this.children.length:i,0,node);}
  prepend(...nodes){this.children.unshift(...nodes);}
  replaceChildren(...nodes){this.children=nodes;}
  contains(el){return this===el || this.children.some(c=>c.contains(el));}
  addEventListener(type,fn){if(type==='click')this.click=fn;}
  remove(){}
  removeEventListener(){}
  focus(){}
  getBoundingClientRect(){return {width:100,height:100,left:0,top:0};}
  cloneNode(){return new El();}
  all(){return [this,...this.children.flatMap(c=>c.all())];}
  querySelectorAll(){return this.all().slice(1);}
  querySelector(){return this.all()[1]||null;}
}
global.document={createElement:()=>new El()};
function session(index,sequence,decline=false) {
  const game = {type:index<5?'blackjack':'tables',variant:index%5};
  const root = new El(), chosen = hand(sequence), ledger = [];
  const shoe = Array.from({length:(index===4?6:index===5||index===6?8:1)*52},(_,i)=>i%52);
  const cleanup = cards({game,root,stake:()=>10,begin:n=>{if (decline) return false;ledger.push(-10*n);return true;},
    finish:amount=>ledger.push(amount),sound:()=>{},rand:n=>{
      assert.equal(n,shoe.length);
      const i = shoe.indexOf(chosen.shift());
      assert.notEqual(i,-1);
      shoe.splice(i,1);
      return i;
    },button:(label,fn)=>Object.assign(new El(),{textContent:label,click:fn})});
  assert.ok(cardRules(game).length>100);
  function click(text) {
    const b = root.all().find(el=>el.textContent===text || el['aria-label']===text);
    assert.ok(b,'Missing '+text+' at table '+index+' have: '+root.all().map(el=>el.textContent).filter(Boolean).join('|'));
    b.click({});
    return ()=>b.click({});
  }
  return {click,ledger,cleanup};
}
test('All 10 games settle once, with unused reserves restored',()=>{
  for(const [idx,seq,actions,expected] of [
    [0,'2s 4s 2h 5h 3d 4d As',['Deal','Hit','Hit','Hit'],[-25,35]],
    [0,'2s 4s 2h 5h',['Deal','Surrender'],[-25,20]],
    [1,'As Js Kc 8h',['Deal'],[-25,40]],
    [1,'As Js Ah 8h 9h 7s',['Deal','Split'],[-25,35]],
    [1,'2c Js 8d 8s Kh',['Deal','Double'],[-25,45]],
    [1,'Kc Js 8d 8s Kh',['Deal','Hit'],[-25,15]],
    [2,'2c Js 8d 8s Kh',['Deal','Hit'],[-10,20]],
    [3,'Qc Js 8d 8s',['Deal','Stand'],[-20,10]],
    [3,'Qc As 8d 6s 9c 3h',['Deal','Stand'],[-20,10]],
    [3,'Ac As Qd Ks',['Deal'],[-20,20]],
    [4,'Kc Js Kc 8s',['Pairs off','Deal','Stand'],[-35,295]], // perfect pair 260 + main win 20 + unused reserve 15
    [5,'2s 9s 3c Ks',['Banker','Deal'],[-10,19.5]],
    [6,'As Ac',['Dragon','Deal'],[-10,5]],
    [7,'As Ks Qs Js 2h Ts',['Deal','Hold A of spades','Hold K of spades','Hold Q of spades','Hold J of spades','Draw'],[-10,8000]],
    [8,'7h 8s 9h Qs Kh 3h',['Deal','Play'],[-20,50]],
    [9,'7c 7h Js Qd Ac 2s 3s 6c 9d Ah',['Deal','Raise'],[-30,40]],
    [9,'7c 7h Js Qd Ac 2s 3s 6c 9d Ah',['Deal','Fold'],[-30,20]]
  ]) {
    const s = session(idx,seq);
    const stale = actions.map(s.click);
    stale.forEach(fn=>fn());
    assert.deepEqual(s.ledger,expected,'Table '+idx+' '+seq);
    s.cleanup();
  }
});
test('Rejected bets draw no cards. Cleanup invalidates outstanding buttons.',()=>{
  const s = session(1,'As',true);
  s.click('Deal');
  assert.deepEqual(s.ledger,[]);
  s.cleanup();
  s.click('Deal');
  assert.deepEqual(s.ledger,[]);
});

// Chantier 2 (2026-12-22) : split valeur-10, Perfect Pairs main complète,
// mixed 6:1, split Double Exposure. Moteur seul, sans DOM.
test('Split offered for equal pairs and any two 10-value cards (K-Q)',()=>{
  assert.deepEqual(['Ah Ts','Kh Qc','Th Jc','Qh Qc','8h 8c','9h Tc'].map(x=>canSplit(hand(x))),
    [false,true,true,true,true,false]);
  const scripted=(v,seq,pairs)=>{const q=hand(seq);let i=0;return blackjack(v,()=>q[i++],pairs);};
  // VIP : K♥ Q♣ = 20 vs dealer 8 -> Split offert (cas Matt)
  assert.ok(scripted(0,'Kh 8s Qc 6d').actions.includes('Split'));
  // Classic multi-sièges : siège 2 avec K-Q -> Split sur ce siège
  const q=hand('5h Kh 9c 8s 6d Qc 7h 6s');let i=0;
  const t=classicTable(3,()=>q[i++]); t.act('Stand');
  assert.ok(t.actions.includes('Split'));
  // Double Exposure : paire de 8 et K-Q -> Split
  assert.ok(scripted(3,'8h Ts 8c 6d').actions.includes('Split'));
  assert.ok(scripted(3,'Kh Ts Qc 6d').actions.includes('Split'));
  // Split K-Q règle deux mains, mise totale 2
  const st=scripted(0,'Kh 8s Qc 6d Ts 9h 7c');
  st.act('Split'); assert.equal(st.hands.length,2);
  st.act('Stand'); st.act('Stand');
  assert.equal(st.result.wager,2);
});
test('Perfect Pairs main hand is complete; mixed pair pays 6:1',()=>{
  const scripted=(seq,pairs)=>{const q=hand(seq);let i=0;return blackjack(4,()=>q[i++],pairs);};
  assert.deepEqual(scripted('Kh 8s Qc 6d',true).actions,['Hit','Stand','Double','Split','Surrender']);
  const vsAce=scripted('5h As 6c 9d Ts',true);
  assert.ok(vsAce.actions.includes('Insurance'));
  vsAce.act('No insurance');
  assert.ok(vsAce.actions.includes('Double')); // 11 vs as
  assert.equal(pairBonus(hand('8h 8s')),7);   // mixed 6:1
  assert.equal(pairBonus(hand('8h 8d')),13);  // coloured 12:1
  assert.equal(pairBonus(hand('8h 8h')),26);  // perfect 25:1
  assert.match(cardRules({type:'blackjack',variant:4}),/mixed pair \(opposite colours\) 6:1/);
  assert.match(cardRules({type:'blackjack',variant:0}),/any two 10-value cards \(10\/J\/Q\/K\)/);
  assert.match(cardRules({type:'blackjack',variant:3}),/known dealer total/);
});
