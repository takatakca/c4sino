'use strict';
// Chantiers 5-8 (Matt 2026-12-22): tier bar, names/disclaimers, paytables, disclosure.
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
global.window=global;
require('../catalog.js'); require('../ledger.js');
const cards=require('../cards.js');
const wheel=require('../wheel.js');
const {wallet,games,byId,tierSpec}=window.Arcade;
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');

test('Chantier 5: tier bar seeds, contribution % moves counters, reset on drop',()=>{
  assert.deepEqual(tierSpec.map(t=>[t.name,t.seed,t.cap,t.rate]),
    [['MINI',100,500,0.8],['MINOR',500,2500,0.6],['MAJOR',2500,10000,0.4],['GRAND',10000,50000,0.2]]);
  const w=wallet();
  assert.deepEqual(w.tiers.pots,[100,500,2500,10000]);
  w.begin(games[1],10).settle(0,'loss');
  assert.deepEqual(w.tiers.pots,[100.08,500.06,2500.04,10000.02]); // 0.8/0.6/0.4/0.2% of 10
  // exact contribution even at stake 1 (fraction carried)
  const w2=wallet();
  for(let i=0;i<10;i++)w2.begin(games[1],1).settle(0,'loss');
  assert.deepEqual(w2.tiers.pots,[100.08,500.06,2500.04,10000.02]);
  // counters keep climbing and a tier eventually drops and resets to seed
  const w3=wallet(); let dropped=false;
  for(let i=0;i<4000&&!dropped;i++){
    w3.refill();
    const before=w3.tiers.awards;
    w3.begin(games[1],100).settle(0,'loss');
    if(w3.tiers.awards>before){dropped=true;
      assert.ok(w3.tiers.last.amount>=100);
      assert.ok(w3.history[0].message.includes('Progressive'));
    }
  }
  assert.ok(dropped,'MINI must drop by its cap');
});

test('Chantier 7: Dragon Tiger Tie 11:1 + Suited Tie 50:1, RTP recalculated',()=>{
  assert.equal(cards.duelGross(true,2,2),12);
  assert.equal(cards.duelGross(true,3,2,true),51);
  assert.equal(cards.duelGross(true,3,2,false),0);
  assert.equal(cards.duelGross(false,2,2),9); // baccarat tie unchanged 8:1
  assert.equal((100*12*31/415).toFixed(2),'89.64');
  assert.equal((100*51*7/415).toFixed(2),'86.02');
  const rules=cards.cardRules({type:'tables',variant:1});
  assert.ok(rules.includes('11:1')&&rules.includes('50:1')&&rules.includes('89.64'));
  assert.ok(cards.cardRTP({type:'tables',variant:1}).includes('Suited Tie'));
});

test('Chantier 7: Pair Plus standard paytable, exact RTP by enumeration',()=>{
  let total=0,n=0;
  for(let a=0;a<52;a++)for(let b=a+1;b<52;b++)for(let d=b+1;d<52;d++){
    total+=cards.pairPlusGross([a,b,d]);n++;
  }
  assert.equal(n,22100);assert.equal(total,21588);
  assert.equal((100*total/n).toFixed(2),'97.68');
  const rules=cards.cardRules({type:'tables',variant:3});
  assert.ok(rules.includes('Pair Plus')&&rules.includes('97.68'));
});

test('Chantier 7: Caribbean progressive absence is explicit FR/EN/ES',()=>{
  const rules=cards.cardRules({type:'tables',variant:4});
  assert.ok(rules.includes('NO progressive side bet'));
  const src=read('cards.js');
  assert.ok(src.includes('AUCUN pari progressif')&&src.includes('NO hay apuesta lateral progresiva'));
});

test('Chantier 7: French roulette en prison + la partage RTP',()=>{
  const book=wheel.bets(4),red=book[0];
  assert.equal(wheel.pays(4,red,0,[]),0.5);        // la partage
  assert.equal(wheel.pays(4,red,0,[],1),1);        // prison, second spin wins
  assert.equal(wheel.pays(4,red,0,[],2),0);        // prison, second spin loses
  assert.equal(wheel.pays(4,red,0,[],0),0);        // second zero loses
  assert.equal((wheel.betRTP(4,'Outside')*100).toFixed(2),'98.65');
  assert.equal((wheel.betRTP(4,'Outside',true)*100).toFixed(2),'98.61');
  const rules=wheel.rules({type:'roulette',variant:4});
  assert.ok(rules.includes('En prison')&&rules.includes('98.61'));
});

test('Chantier 6: honest names + disclaimers',()=>{
  assert.equal(byId('casino-poker').title,'Jacks or Better');
  assert.equal(byId('keno-lucky').title,'Keno 5/40');
  assert.equal(byId('pick-3').title,'Pick 3 · 960×');
  assert.equal(byId('lightning-roulette').title,'Volt Roulette');
  assert.equal(byId('live-roulette').title,'Studio Roulette');
  assert.ok(wheel.rules({type:'roulette',variant:2}).includes('not Lightning Roulette'));
  assert.ok(wheel.rules({type:'roulette',variant:0}).includes('no live dealer'));
  const instant=read('instant.js');
  for(const s of ['not 80/20','Banco','Quotidienne 3','450','no bonus/complementary ball','Gold Ball'])
    assert.ok(instant.includes(s),s);
  const bj=cards.cardRules({type:'blackjack',variant:2});
  assert.ok(bj.includes('not standard Speed Blackjack'));
});

test('Chantier 7/8: slots units, probability, local pot, feature default off',()=>{
  const slots=read('slots.js');
  assert.ok(slots.includes('1 in 1,048,576'));
  assert.ok(slots.includes('local to this browser'));
  assert.ok(slots.includes('per line bet'));
  assert.ok(slots.includes('on:false'));
  assert.ok(slots.includes('OFF by default'));
});

test('Chantier 8: disclosure, max win, mines closure, variable RTP, help',()=>{
  const arcade=read('arcade.js'),instant=read('instant.js');
  for(const s of ['maxWin','GRAND','tierRulesText','1 800 461-0140','bienjouer','loss limit','24 h'])
    assert.ok(arcade.includes(s),s);
  assert.ok(instant.includes('env.resolve(payout(gems)'));
  assert.ok(instant.includes('closing the page collects'));
  assert.ok(instant.includes('RTP varies'));
  assert.ok(instant.includes('Balance 100%'));
  // resolve may be updated before settle (Mines collect value survives closure)
  const w=wallet();const r=w.begin(games[1],10);
  assert.ok(r.resolve(5,'gems'));assert.ok(r.resolve(9,'more gems'));
  assert.ok(r.settle(9,'collected'));assert.equal(w.balance,999);
});

test('Chantier 7: Sakura/WAR/Golden Stream shown before redirect',()=>{
  const arcade=read('arcade.js');
  assert.ok(arcade.includes('Before you go'));
  assert.ok(arcade.includes('never replaced'));
  assert.ok(!arcade.includes("if(destination){location.replace(destination);return;}"));
});
