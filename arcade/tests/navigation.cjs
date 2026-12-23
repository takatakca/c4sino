// Navigation réalignée 2026-12-22 : le lobby arcade (65 jeux, rails) est la
// surface de navigation; WAR/Golden Stream/Sakura ouvrent un interstitiel
// véridique (cabinet externe), pas une manche dans l'arcade. La façade
// homepage héritée n'est pas la cible de ce test.
// Run: NODE_PATH=<playwright> C4_CHROMIUM=<chromium> node --test arcade/tests/navigation.cjs
const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{join}=require('node:path'),{pathToFileURL}=require('node:url');
const file=target=>pathToFileURL(join(__dirname,'..',target)).href;
const run=async fn=>{
  const b=await chromium.launch({executablePath:process.env.C4_CHROMIUM || undefined});
  try{const page=await b.newPage({offline:true,viewport:{width:390,height:844},locale:'en-CA'});
    page.setDefaultTimeout(10000);await fn(page);
  }finally{await b.close();}
};
test('Lobby poster targets resolve to the 65 registered titles; search empty state',()=>run(async p=>{
  await p.goto(file('index.html'));
  await p.locator('#cards .poster>a').first().waitFor();
  const {ids,hashes}=await p.evaluate(()=>({
    ids:window.Arcade.games.map(g=>g.id),
    hashes:[...new Set([...document.querySelectorAll('#cards .poster>a')].map(a=>a.hash.slice(1)))]
  }));
  assert.equal(ids.length,65);
  assert.deepEqual(hashes.sort(),[...ids].sort());
  await p.locator('#search').fill('No game <test> & text');
  await p.locator('#empty').waitFor({state:'visible'});
  assert.match(await p.locator('#empty p').textContent(),/No games match/);
  await p.locator('#empty button').click();
  await p.locator('#cards .poster>a').first().waitFor();
}));
test('External cabinets show a truthful interstitial, never an arcade round',()=>run(async p=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  for(const id of ['war-battle-slot','golden-stream-crash','fortune-sakura']){
    await p.goto(file('index.html')+'#'+id);
    await p.waitForFunction(id=>document.querySelector('#details[open]')&&
      document.querySelector('#heading').textContent.toLowerCase().includes(id.split('-')[0]),id);
    assert.ok((await p.locator('#copy').textContent()).length>80,id+' disclosure');
    assert.ok(await p.locator('#copy .action.primary').isVisible(),id+' continue');
    const backBtn=p.locator('#copy .action:not(.primary)');
    await backBtn.scrollIntoViewIfNeeded();await backBtn.click();
    await p.locator('#lobby').waitFor();
    assert.equal(new URL(p.url()).hash,'');
  }
  assert.deepEqual(errors,[]);
}));
test('Normal motion, round lock, sound and free play. No lost or duplicate rounds.',()=>run(async p=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(file('index.html')+'#jungle-fury');
  await p.locator('#adult').click();
  await p.evaluate(()=>document.querySelector('#sound').click()); // #sound hidden ≤420px by design
  await p.locator('.slot-spin').click();
  assert.ok(await p.locator('#refill').isDisabled());
  assert.ok(await p.locator('#down').isDisabled());
  await p.locator('#back').click();
  assert.match(await p.locator('#notice').textContent(),/Finish the round|Terminez la manche|Termina la ronda/);
  await p.locator('#table[data-active="false"]').waitFor();
  await p.locator('#recent').click();assert.equal(await p.locator('.historyItem').count(),1);
  await p.locator('#dismiss').click();await p.locator('#back').click();
  await p.locator('.playNow').click();
  await p.getByRole('button',{name:'Quick pick'}).click();
  await p.getByRole('button',{name:'Draw 6'}).click();
  await p.waitForFunction(()=>document.querySelector('#table').dataset.active==='false',null,{timeout:40000});
  await p.locator('#recent').click();assert.equal(await p.locator('.historyItem').count(),2);
  assert.deepEqual(errors,[]);
}));
