'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
global.window=global;
require('../catalog.js'); require('../ledger.js');
const {counts,paths,weights,score,sample,legends,pay}=require('../slots.js');
const {wallet,rand,games}=window.Arcade;
const game=games[1];

test('Only one round is debited. Old receipts cannot settle later rounds.',()=>{
  const w=wallet(),r=w.begin(game,10,2);
  assert.equal(w.balance,980);
  assert.equal(w.refill(),false);assert.equal(w.begin(game,10),false);
  for(const bad of [NaN,-1,Infinity,1e20,'5',null]) assert.equal(r.settle(bad,'invalid'),false);
  assert.ok(r.settle(25.17,'split'));assert.equal(w.balance,1005.17);
  assert.equal(r.settle(25.17,'replay'),false);
  const next=w.begin(game,5);
  assert.equal(r.settle(25.17,'stale'),false);
  assert.ok(next.settle(0,'loss'));
  assert.equal(w.history.length,2);assert.equal(w.balance,1000.17);assert.equal(w.net,0.17);
});
test('Wallet rejects invalid stakes and overdrafts and allows repeated free refills',()=>{
  const w=wallet();
  for(const bad of [-2,0,0.5,NaN,Infinity,1e9,'1']) {
    assert.equal(w.begin(game,bad),false);assert.equal(w.begin(game,5,bad),false);
  }
  for(let i=0;i<10;i++)w.begin(game,100).settle(0,'loss');
  assert.equal(w.balance,0);assert.equal(w.begin(game,1),false);
  for(let i=0;i<110;i++)assert.ok(w.refill());
  assert.equal(w.balance,110000);assert.equal(w.history.length,100);
  assert.equal(w.net,-1000);assert.equal(wallet().balance,1000);
});
test('Random bounds and all 80 symbol stops',()=>{
  for(const max of [0,1.1,-1,NaN,4294967297]) assert.throws(()=>rand(max),RangeError);
  for(let i=0;i<5000;i++){const n=rand(49);assert.ok(Number.isInteger(n)&&n>=0&&n<49);}
  const counts=Array(9).fill(0);
  for(let n=0;n<80;n++)counts[sample(max=>{assert.equal(max,80);return n;})]++;
  assert.deepEqual(counts,weights);
});
test('37 reel themes have unique symbol orders, defined paths and readable rules',()=>{
  assert.equal(new Set(legends.map(row=>row.join(','))).size,37);assert.equal(new Set(paths).size,25);
  for(const g of games.filter(g=>g.type==='slots')){
    assert.equal(new Set(legends[g.variant]).size,6);
    assert.ok(counts[g.variant]<=paths.length);
    assert.ok(Arcade.slotRules(g).includes(counts[g.variant]+' lines'));
  }
  for(const path of paths)assert.match(path,/^[012]{5}$/);
});
test('No scatter substitutes, wild direction, path count, hero and compass triggers',()=>{
  const matrix=s=>Array.from(s,(c,i)=>[i,+c,i+1]);
  let r=score(matrix('00000'),0);
  assert.equal(r.wins[0].units,pay[0][2]);
  assert.equal(score(matrix('67001'),0).wins.some(w=>w.index===0),false);
  assert.equal(score(matrix('77888'),0).wins.some(w=>w.index===0),false);
  assert.equal(score(matrix('77000'),0).wins[0].units,pay[0][2]);
  assert.equal(score(matrix('77777'),0).wins[0].units,pay[6][2]);
  assert.equal(score(matrix('66666'),0).jackpot,true);
  assert.equal(score(matrix('66766'),0).jackpot,false);
  assert.equal(score(matrix('80008'),0).bonus,false);
  assert.equal(score(matrix('88008'),0).bonus,true);
  assert.equal(score(matrix('44000'),4).wins[0].reverse,true);
  assert.equal(score(matrix('44000'),0).wins.some(w=>w.index===0),false);
  assert.equal(score(matrix('07700'),1).wins[0].units,pay[0][2]*1.1); // variant 1 = Star charge: wild run +10%
  for(const g of games.filter(g=>g.type==='slots')){
    const board=Array.from({length:5},()=>[6,6,6]),r=score(board,g.variant);
    assert.equal(new Set(r.wins.map(w=>w.index)).size,counts[g.variant]);assert.equal(r.jackpot,true);
  }
});
