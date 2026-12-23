// node --test arcade/tests/wheel.cjs
// Add C4_CHROMIUM=/path/to/chromium with Playwright installed for isolated DOM checks.
const test=require('node:test'), assert=require('node:assert/strict');
const {EU,US,color,bets,pays,bonusNumbers,position,limit,odds,rise,phase,credits,rules,tracks}=require('../wheel.js');

test('Each real pocket occurs exactly once and settles under the ball',()=>{
  for(const p of [EU,US]){
    assert.equal(new Set(p).size,p.length);
    assert.equal(p.filter(n=>color(n)==='red').length,18);
    assert.equal(p.filter(n=>color(n)==='black').length,18);
    for(const [i,n] of p.entries()){
      const {angle,ball,r}=position(p,n,1);
      assert.ok(Math.cos(angle+2*Math.PI*i/p.length-ball)>1-1e-12);
      assert.equal(r,188);
    }
  }
});

test('Coverage and return totals for every available bet on all five wheels',()=>{
  for(let v=0;v<5;v++){
    const p=v===0?US:EU, book=bets(v);
    assert.ok(rules({type:'roulette',variant:v}).includes(String(p.length)));
    assert.equal(book.filter(b=>b.type==='Straight').length,p.length);
    assert.equal(book.filter(b=>b.type==='Split').length,v===0?62:60);
    assert.equal(book.filter(b=>b.type==='Corner').length,22);
    assert.equal(book.filter(b=>b.type==='Street').length,12);
    assert.equal(book.filter(b=>b.type==='Six line').length,11);
    for(const b of book){
      assert.equal(b.numbers.length,new Set(b.numbers).size);
      assert.ok(b.numbers.every(n=>p.includes(n)));
      const total=p.reduce((sum,n)=>sum+pays(v,b,n,[]),0);
      if(v===2 && b.type==='Straight'){
        assert.equal(total,30);
        assert.equal(pays(v,b,b.numbers[0],b.numbers),104);
        assert.equal((total*34+104*3)/37,36);
      } else if(v===4 && b.type==='Outside') assert.equal(total,36.5);
      else assert.equal(total,b.type==='Top five'?35:36);
    }
  }
  assert.deepEqual(bonusNumbers(()=>0),[0,1,2]);
  assert.deepEqual(bonusNumbers(n=>n-1),[36,35,34]);
});

test('Every scheduled target is reachable, monotonic and follows the advertised probability',()=>{
  for(const [v,track] of tracks.entries()){
    assert.ok(rules({type:'crash',variant:v}).includes('49%'));
    let previous=100;
    for(let n=0;n<=2100;n++){
      const x=rise(v,n/100);
      assert.ok(x>=previous);
      previous=x;
    }
    for(const target of track.goals){
      const lastWinning=Math.floor(98000000/target);
      assert.equal(odds(target),lastWinning/10000);
      assert.ok(limit(lastWinning)>target);
      assert.equal(phase(v,21,target,limit(lastWinning),false,false).gross,target/100);
      assert.equal(phase(v,21,target,limit(lastWinning+1),false,false).gross,0);
    }
  }
  let successes=0;
  for(let i=1;i<=1000000;i++) if(limit(i)>200) successes++;
  assert.equal(successes,490000);
});

test('Late clicks cannot reverse a stop. Split protects only the banked half',()=>{
  assert.equal(phase(0,0,200,limit(1000000),false,true).gross,0);
  assert.equal(phase(0,20,200,190,false,true).gross,0);
  assert.equal(phase(0,1,300,200,true,true).gross,1.22);
  assert.equal(phase(0,21,300,150,true,true).gross,0);
  assert.equal(phase(0,21,300,151,true,true).gross,.75);
  assert.equal(phase(0,21,300,300,true,false).gross,.75);
  assert.equal(phase(0,21,300,301,true,false).gross,2.25);
  assert.equal(credits(1.505,1),1.51);
  assert.equal(credits(1.505,3),4.52);
  assert.equal(phase(3,1.5,200,201,false,true).gross,1.5);
  assert.equal(phase(4,.73,200,201,false,true).gross,1.1);
});

const browserPath=process.env.C4_CHROMIUM;
test('At mobile and desktop widths every variant renders and settles once', {skip:!browserPath},async()=>{
  const browser=await require('playwright').chromium.launch({executablePath:browserPath,headless:true});
  try{
    const page=await browser.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.setContent('<main class="wrap"><div class="theatre"><div id="table"></div></div></main>');
    await page.addStyleTag({path:require.resolve('../arcade.css')});
    await page.addStyleTag({path:require.resolve('../wheel.css')});
    await page.addScriptTag({path:require.resolve('../wheel.js')});
    for(const width of [320,390,960]){
      await page.setViewportSize({width,height:840});
      for(const type of ['roulette','crash']) for(let variant=0;variant<5;variant++){
        const result=await page.evaluate(async({type,variant,width})=>{
          const root=document.querySelector('#table'), ledger=[];
          let allow=false, immediate=false;
          performance.now=()=>0;
          const clean=window.Arcade.wheel({root,game:{type,variant},stake:()=>10,
            begin(){if(!allow)return false;ledger.push(-10);return true},finish(amount){ledger.push(amount)},motion:width!==320,
            sound(){},rand:n=>immediate?n-1:variant===0?2:1,button(label,handler){
              const b=document.createElement('button');b.className='action primary';b.textContent=label;b.onclick=handler;return b;
            }});
          const b=root.querySelector('.rw-launch,.rw-spin');
          // Collapsed <details> panels (racetrack, saved layouts) legitimately
          // hold zero-size controls; only visible elements can overflow.
          const defects=Array.from(root.querySelectorAll('button, select, canvas, .rw-number, .rw-hud, .rw-call')).filter(el=>{
            if(!el.checkVisibility())return false;
            const box=el.getBoundingClientRect();
            return box.width<1 || box.left<0 || box.right>innerWidth || el.scrollWidth>el.clientWidth+1;
          }).map(el=>el.className+' '+el.textContent+' '+el.scrollWidth+' > '+el.clientWidth);
          if(type==='roulette'){ // Spin stays disabled until a chip is staged
            const cell=[...root.querySelectorAll('button')].find(x=>x.textContent.trim()==='Red');
            cell.click();
          }
          b.click();allow=true;b.click();b.click();
          performance.now=()=>25000;
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          if(type==='crash') {
            const collect=root.querySelector('.rw-collect');
            collect.click();
            immediate=true;
            b.click();b.click();collect.click();
          }
          clean();return {ledger,defects};
        },{type,variant,width});
        assert.deepEqual(result.defects,[],type+' '+variant+' at '+width+'px '+JSON.stringify(result.defects));
        assert.deepEqual(result.ledger,type==='crash'?[-10,20,-10,0]:[-10,20]);
      }
    }
    assert.deepEqual(errors,[]);
  } finally {await browser.close();}
});
