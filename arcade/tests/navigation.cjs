const {test}=require('node:test'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{join}=require('node:path'),{pathToFileURL}=require('node:url');
const file=target=>pathToFileURL(join(__dirname,'..',target)).href;
const run=async fn=>{
  const b=await chromium.launch({executablePath:process.env.C4_CHROMIUM || undefined});
  try{const page=await b.newPage({offline:true,viewport:{width:390,height:844}});
    page.setDefaultTimeout(8000);await fn(page);
  }finally{await b.close();}
};
test('Existing homepage card targets resolve to registered titles',()=>run(async p=>{
  await p.goto(file('index.html'));const ids=await p.evaluate(()=>window.Arcade.games.map(g=>g.id));
  await p.goto(file('../index.html'));
  await p.locator('#gamesGrid a').first().waitFor({state:'attached'});
  const links=await p.locator('#popularCarousel a,#gamesGrid a,.jtile,.c4-game').evaluateAll(as=>as.map(a=>a.getAttribute('href')));
  assert.equal(links.length,36);assert.equal(new Set(links).size,19);
  links.forEach(link=>assert.ok(link.startsWith('arcade/#')&&ids.includes(link.slice(8)),link));
  await p.locator('#gameSearch').fill('No game <test> & text');
  assert.match(await p.locator('.grid-empty').textContent(),/<test> & text/);
}));
test('Normal motion, round lock, sound and free play. No lost or duplicate rounds.',()=>run(async p=>{
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(file('index.html')+'#war-battle-slot');
  await p.locator('#adult').click();await p.locator('#sound').click();
  await p.locator('.slot-spin').click();
  assert.ok(await p.locator('#refill').isDisabled());
  assert.ok(await p.locator('#down').isDisabled());
  await p.locator('#back').click();
  assert.match(await p.locator('#notice').textContent(),/Finish the round/);
  await p.locator('#table[data-active="false"]').waitFor();
  await p.locator('#recent').click();assert.equal(await p.locator('.historyItem').count(),1);
  await p.locator('#dismiss').click();await p.locator('#back').click();
  await p.locator('.playNow').click();
  await p.getByRole('button',{name:'Quick pick'}).click();
  await p.getByRole('button',{name:'Draw 6'}).click();
  await p.locator('#table[data-active="false"]').waitFor();
  await p.locator('#recent').click();assert.equal(await p.locator('.historyItem').count(),2);
  assert.deepEqual(errors,[]);
}));
