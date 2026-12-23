// node --test arcade/tests/instant.cjs
// Drive the public mount with known draws. No application randomness is patched.
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

const noop = () => {};
const fakeGradient = () => ({addColorStop:noop});
const context = new Proxy({createLinearGradient:fakeGradient,createRadialGradient:fakeGradient},
  {get:(target,key) => target[key] || noop});
class Element {
  constructor(type) {
    this.typeName = type;
    this.style = {setProperty:noop,removeProperty:noop};
    this.dataset = {};
    this.children = [];
    this.handlers = {};
    this.attrs = {};
    this.className = '';
    this.classList = {
      add: c => { this.className += ' '+c; },
      remove: c => { this.className = this.className.split(' ').filter(x=>x!==c).join(' '); },
      toggle: (c,f) => { if(f) this.classList.add(c); else this.classList.remove(c); },
      contains: c => this.className.split(' ').includes(c)
    };
  }
  setAttribute(key,value) { this.attrs[key] = String(value); }
  addEventListener(name,fn) { this.handlers[name] = fn; }
  getContext() { return Object.assign(Object.create(context), {canvas:this}); }
  append(...ns) { ns.forEach(n=>{n.parent=this;this.children.push(n);}); }
  prepend(...ns) { ns.forEach(n=>{n.parent=this;}); this.children.unshift(...ns); }
  insertBefore(n,ref) { n.parent=this; const i=this.children.indexOf(ref); this.children.splice(i<0?this.children.length:i,0,n); }
  replaceChildren(...ns) { this.children=[]; this.append(...ns); }
  removeAttribute(k) { delete this.attrs[k]; }
  focus() {}
  getBoundingClientRect() { return {width:100,height:100,left:0,top:0}; }
  remove() { this.parent.children = this.parent.children.filter(n=>n!==this); }
  set textContent(value) { this.content = String(value); this.children = []; }
  get textContent() { return this.content || ''; }
  click() { if(!this.disabled) this.handlers.click(); }
  all() { return this.children.flatMap(c => [c, ...c.all()]); }
  querySelectorAll(s) { return this.all().filter(c => s.split(',').includes(c.typeName) || s.startsWith('.') && c.className.split(' ').includes(s.slice(1))); }
  querySelector(s) { return this.querySelectorAll(s)[0] || null; }
}
const A = {};
let frame;
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../instant.js'),'utf8'), {
  window:{Arcade:A}, document:{createElement:tag=>new Element(tag)}, performance:{now:()=>0},
  requestAnimationFrame:fn=>{frame=fn;return 1;},cancelAnimationFrame:()=>{frame=null;},AbortController,
});
function fixture(i, opts={}) {
  const root = new Element('div');
  const ledger = {started:0, paid:[], messages:[], upcoming:[]};
  const game = i < 5 ? {type:'instant',variant:i} : {type:'lottery',variant:i-5};
  const find = cl => root.all().filter(n=>n.className.split(' ').includes(cl));
  const click = name => {
    const b = root.querySelectorAll('button').find(n=>n.textContent===name);
    assert.ok(b,'Missing action '+name);
    assert.ok(!b.disabled,'Inactive action '+name);
    b.click();
  };
  const remove = A.instant({
    game, root, motion:opts.motion || false,
    begin: () => {
      if (opts.blocked) return false;
      assert.equal(ledger.started,ledger.paid.length,'concurrent reservations');
      ledger.started++; return true;
    },
    finish: (amount, message) => {
      assert.equal(ledger.paid.length+1, ledger.started,'extra return');
      assert.ok(Number.isFinite(amount) && amount>=0);
      ledger.paid.push(amount); ledger.messages.push(message);
    },
    rand: n => {
      assert.ok(Number.isInteger(n) && n>0);
      const value = ledger.upcoming.shift() ?? 0;
      assert.ok(value>=0 && value<n,'value '+value+' out of range '+n);
      return value;
    },
    stake: () => opts.stake || 1, sound: noop,
    button: (name, handler) => {
      const b = new Element('button');
      b.className = 'action'; b.textContent = name; b.addEventListener('click',handler);
      return b;
    }
  });
  return {root, game, find, click, remove, ledger};
}
test('Every variant mounts, has rules, and cancels cleanly',()=>{
  for(let i=0;i<8;i++) {
    const {game,root,remove} = fixture(i);
    assert.match(A.instantRules(game),/no cash value/);
    remove(); assert.equal(root.children.length,0);
  }
  assert.throws(()=>fixture(8),/Invalid game/);
});
test('All 512 paths on both pegboards match their exact multiplier and bin',()=>{
  const {click,ledger} = fixture(0);
  for(const [level,pays] of [['Balance',[8,3,1.25,.75,.5,.75,1.25,3,8]],['Peak',[28,6,1,.25,0,.25,1,6,28]]]) {
    click(level);
    const bins = Array(9).fill(0);
    for(let k=0;k<256;k++) {
      const bits = k.toString(2).padStart(8,'0').split('').map(Number);
      const bin = bits.reduce((a,b)=>a+b);
      bins[bin]++;
      ledger.upcoming = bits;
      click('Drop ball');
      assert.equal(ledger.paid.at(-1),pays[bin]);
      assert.ok(ledger.messages.at(-1).startsWith('Bin '+(bin+1)+' '));
    }
    assert.deepEqual(bins,[1,8,28,56,70,56,28,8,1]);
  }
});
test('Mines refuses early collection, enforces unique picks, and covers bust / collect / clear',()=>{
  const {click,find,ledger} = fixture(1,{stake:10});
  click('Explore');
  const tiles = find('ci-mine');
  assert.ok(find('action')[0].disabled);
  tiles[0].click(); assert.equal(ledger.paid[0],0);
  click('Explore'); tiles[4].click(); tiles[4].click();
  click('Collect 1.1×'); assert.equal(ledger.paid[1],11);
  click('5 mines'); click('Explore');
  for(let k=5;k<25;k++) tiles[k].click();
  assert.equal(ledger.paid[2],515361);
  assert.equal(ledger.started,3);
});
test('All dice pairs with every call settle, including ties',()=>{
  const {click,ledger} = fixture(2);
  for(const call of ['Higher','Lower','Tie']) {
    click(call);
    for(let a=0;a<6;a++) for(let b=0;b<6;b++) {
      ledger.upcoming = [a,b]; click('Roll');
      const expected = call==='Tie' ? a===b ? 5.8 : 0 :
        a===b ? 1 : (a>b)===(call==='Higher') ? 2 : 0;
      assert.equal(ledger.paid.at(-1),expected);
    }
  }
});
test('All 24 wheel sectors agree with the printed ranges',()=>{
  const {click,ledger} = fixture(3);
  for(const [level,pays] of [['Balance',[4,0,1,.5,2,0,1,.5,1.5,0,1,.5]],['Peak',[8,0,0,.5,0,0,2,0,0,.5,0,0]]]) {
    click(level);
    pays.forEach((pay,i)=>{
      ledger.upcoming=[i]; click('Spin wheel');
      assert.equal(ledger.paid.at(-1),pay);
    });
  }
});
test('Both draw games support manual selection, quick picks, no duplicates and every hit tier',()=>{
  for(const [variant,ticket,draw,pays] of [[4,5,10,[0,0,1,4,20,500]],[5,6,6,[0,0,1,20,200,12500,1000000]]]) {
    const {click,find,ledger}=fixture(variant);
    assert.ok(find('action')[2].disabled);
    find('ci-number').slice(0,ticket).forEach(b=>b.click());
    assert.ok(find('ci-number')[ticket].disabled);
    click('Clear'); click('Quick pick');
    for(let hits=0;hits<=ticket;hits++) {
      ledger.upcoming = Array.from({length:draw},(_,k)=>k<hits?0:ticket-hits);
      click('Draw '+draw);
      assert.equal(new Set(find('ci-ball').map(b=>b.textContent)).size,draw);
      assert.equal(find('ci-hit').length,hits);
      assert.equal(ledger.paid.at(-1),pays[hits]);
    }
  }
  assert.match(A.instantRules({type:'lottery',variant:0}),/13,983,816/);
});
test('Every scratch outcome yields the stated frequencies and only a real triple pays',()=>{
  const {click,find,ledger}=fixture(6);
  const counts={};
  for(let n=0;n<1000;n++) {
    ledger.upcoming = [n];
    click('Open ticket');
    assert.equal(find('ci-jewel-pay').filter(v=>v.textContent).length,0);
    const first = find('ci-seal')[0]; first.click(); first.click();
    click('Reveal all');
    const pay = ledger.paid.at(-1);
    counts[pay]=(counts[pay]||0)+1;
    const tiles = find('ci-jewel-pay').map(el=>el.textContent);
    const triple = tiles.find(v=>tiles.filter(x=>x===v).length===3);
    assert.equal(triple, pay?pay+'×':undefined);
  }
  assert.deepEqual(counts,{0:560,1:250,2:136,5:40,10:10,25:3,100:1});
});
test('Animated lottery extraction cannot change awarded numbers or cause a second charge',()=>{
  const {click,find,ledger}=fixture(5,{motion:true});
  click('Quick pick'); click('Draw 6');
  // Aurora extraction runs 15.25 s; nothing is paid before it finishes.
  for(const t of [100,3000,7000,11000,15000]) {
    frame(t);
    assert.equal(ledger.paid.length,0);
  }
  frame(15250);
  assert.equal(find('ci-hit').length,6);
  assert.deepEqual(ledger.paid,[1000000]);
  find('action')[2].handlers.click({detail:2});
  assert.equal(ledger.started,1);
});
test('Pick 3 accepts leading zeros and accounts for repeated digits in every permutation',()=>{
  const {click,find,ledger}=fixture(7);
  for (const [pick,ways] of [['013',6],['110',3],['000',1]]) {
    find('ci-digit').forEach((el,i)=>{el.value=pick[i];});
    for(const call of ['Exact','Any order']) {
      click(call);
      const start = ledger.paid.length;
      for(let n=0;n<1000;n++) {
        ledger.upcoming=String(n).padStart(3,'0').split('').map(Number);
        click('Draw 3');
      }
      const wins=ledger.paid.slice(start).filter(x=>x>0);
      assert.equal(wins.length,call==='Exact'?1:ways);
      assert.equal(wins.reduce((a,b)=>a+b),960);
    }
  }
});
test('Reservation refusal generates no draw. Double input and stale frames cannot duplicate returns',()=>{
  const blocked=fixture(0,{blocked:true});
  blocked.ledger.upcoming=[1]; blocked.click('Drop ball');
  assert.equal(blocked.ledger.upcoming.length,1);
  assert.equal(blocked.ledger.started,0);
  const motion=fixture(3,{motion:true});
  motion.click('Spin wheel'); motion.find('action')[0].handlers.click();
  assert.equal(motion.ledger.started,1);
  frame(700); frame(7000); // wheel spin is 6.78 s
  assert.deepEqual(motion.ledger.paid,[4]);
  motion.click('Spin wheel'); const delayed=frame;
  motion.remove(); delayed(14000);
  assert.deepEqual(motion.ledger.paid,[4]);
});
