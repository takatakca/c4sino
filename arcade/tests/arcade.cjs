// Run with Node and Playwright installed: node --test arcade/tests/arcade.cjs
// C4_CHROMIUM selects a local binary. C4_SHOTS opts into JPEG evidence in a scratch directory.
// Everything is loaded from disk in a new, offline browser profile. No live service is tested.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {join} = require('node:path');
const {mkdir} = require('node:fs/promises');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright');

const entry = pathToFileURL(join(__dirname,'..','index.html')).href;
const shots = process.env.C4_SHOTS;
const order = {slots:37, crash:5, blackjack:5, roulette:5, tables:5, instant:5, lottery:3};
const cents = text => {
  const display = text.replace(/[\s,]/g,'').replace(/−/g,'-');
  assert.match(display,/^[+-]?\d+(?:\.\d{1,2})?$/,'Expected numeric virtual credits, got '+text);
  return Math.round(Number(display)*100);
};
const paint = p => p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done(performance.now())))));
const value = (p,id) => p.locator('#'+id).textContent().then(s=>s.trim());
const button = (p,name) => p.locator('#table').getByRole('button',{name,exact:typeof name==='string'});

async function layout(p) {
  const issues = await p.evaluate(()=>{
    const bad = [], width = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > width + 1) bad.push('page wider than viewport');
    const table = document.querySelector('.theatre').getBoundingClientRect();
    for (const el of document.querySelectorAll('#player button, #player select, #title, #net, #status, #refill')) {
      const r=el.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const inner=el.closest('.theatre');
      if (r.left<(inner?table.left:0)-1 || r.right>(inner?table.right:width)+1) {
        bad.push((el.id||el.className||el.tagName)+' extends beyond '+(inner?'game':'page'));
      }
    }
    return bad;
  });
  assert.deepEqual(issues,[]);
}

async function lobby(p) {
  await p.locator('#cards .poster>a').first().waitFor();
  const result = await p.evaluate(async()=>{
    // Chantier 9 rails: a game may appear in several rails; check each once.
    // Peek tiles legitimately sit partly offscreen inside their rail track.
    const seen=new Set(), links=[...document.querySelectorAll('#cards .poster>a')].filter(a=>!seen.has(a.hash)&&seen.add(a.hash));
    const urls=new Set(), keys=new Set(), errors=[];
    if(document.documentElement.scrollWidth>innerWidth+1) errors.push('lobby horizontal overflow');
    for(const a of links) {
      const art=a.closest('.poster').querySelector('.artwork'), text=a.querySelector('h3');
      const id=a.hash.slice(1), r=a.getBoundingClientRect(), t=text?.getBoundingClientRect();
      if(!text || !art || !t.width || t.left<r.left-1 || t.right>r.right+1 || t.bottom>r.bottom+1 ||
        r.width<90 || r.height<100) errors.push('poster '+id);
      if(!art) continue;
      const style=getComputedStyle(art);
      const url=style.backgroundImage.match(/^url\("(.+)"\)$/)?.[1];
      if(!url || !url.startsWith('file:') || art.clientHeight<80) errors.push('art '+id);
      else urls.add(url);
      keys.add(url+' '+style.backgroundPosition);
    }
    await Promise.all([...urls].map(async url=>{
      const img=new Image(); img.src=url;
      await img.decode();
      if(img.naturalWidth<256 || img.naturalHeight<256) errors.push('art too small');
    }));
    return {games:window.Arcade.games, ids:links.map(a=>a.hash.slice(1)), errors, art:keys.size};
  });
  assert.deepEqual(result.errors,[]);
  assert.equal(result.games.length,65);
  assert.equal(result.art,65,'Each launch card needs its own atlas position or artwork');
  assert.deepEqual(result.ids.sort(),result.games.map(g=>g.id).sort());
  assert.equal(new Set(result.ids).size,65);
  assert.ok(result.ids.every(id=>/^[a-z0-9-]+$/.test(id)));
  for(const [type,n] of Object.entries(order)) assert.equal(result.games.filter(g=>g.type===type).length,n,type);
  return result.games;
}

async function play(p,{type,variant:v}) {
  const click = async name => { // scroll clear of the bottom nav, then force:
    const b=button(p,name);     // animated tables never report 'stable'
    await b.scrollIntoViewIfNeeded().catch(()=>{});
    await b.click({force:true});
  };
  switch(type) {
    case 'slots': return p.locator('.slot-spin').click();
    case 'crash':
      // Let auto-collect play out. A stop on the first frame is also a valid settlement.
      return p.locator('.rw-launch').click();
    case 'blackjack': {
      await click('Deal');
      // Insurance / even-money prompts can precede the Stand decision.
      for(let i=0;i<60;i++){
        if(/\d/.test(await value(p,'net')))return;
        let acted=false;
        for(const name of ['No insurance','Stand']){
          const b=button(p,name);
          if(await b.isVisible().catch(()=>false)){await b.click();acted=true;break;}
        }
        if(!acted)await p.waitForTimeout(250);
      }
      return;
    }
    case 'roulette':
      // Spin stays disabled until a chip is staged; place one on Red.
      await p.locator('#table button.rw-key',{hasText:/^Red$/}).click();
      return p.locator('.rw-spin').click();
    case 'tables':
      await click('Deal');
      if(v===2) {
        await p.locator('.ct-choice .ct-card').first().click();
        return click('Draw');
      }
      if(v===3) return click('Play');
      if(v===4) return click('Raise');
      return;
    case 'instant':
      if(v===1) {
        await click('Explore');
        await p.locator('.ci-mine').first().click();
        if(await button(p,/^Collect /).isVisible()) await click(/^Collect /);
        return;
      }
      if(v===4) await click('Quick pick');
      return click(['Drop ball',null,'Roll','Spin wheel','Draw 10'][v]);
    case 'lottery':
      if(v===1) {
        await click('Open ticket');
        return click('Reveal all');
      }
      await click('Quick pick');
      return click(v===2 ? 'Draw 3' : 'Draw 6');
    default: throw Error('Unhandled title type '+type);
  }
}

// Fortune Sakura / Golden Stream / WAR keep their own cabinets: the arcade
// shows a truthful interstitial (rules/RTP location, max win) and a Continue
// button instead of mounting a round. Verify that, then go back.
const EXTERNAL=new Set(['fortune-sakura','golden-stream-crash','war-battle-slot']);
// The lobby re-renders on route changes; a poster can detach mid-scroll.
async function launchGame(p,id){
  for(let attempt=0;;attempt++){
    const launch=p.locator('#cards .poster>a[href="#'+id+'"]').first();
    try{ await launch.scrollIntoViewIfNeeded(); await launch.click(); return; }
    catch(e){ if(attempt>=4||!/not attached|detached/i.test(e.message))throw e; await p.waitForTimeout(250); }
  }
}
async function external(p,game) {
  await launchGame(p,game.id);
  await p.locator('#details[open]').waitFor();
  assert.ok((await value(p,'heading')).includes(game.title),'Interstitial heading for '+game.id);
  assert.ok((await value(p,'copy')).length>80,'Interstitial disclosure for '+game.id);
  assert.ok(await p.locator('#copy .action.primary').isVisible(),'Continue button for '+game.id);
  const backBtn=p.locator('#copy .action:not(.primary)');
  await backBtn.scrollIntoViewIfNeeded();await backBtn.click();
  await p.locator('#lobby').waitFor();
  assert.equal(new URL(p.url()).hash,'');
  return 0;
}

async function round(p,game,first,width) {
  const start=await p.evaluate(()=>performance.now());
  await launchGame(p,game.id);
  if(first) {
    await p.locator('#adult').waitFor();
    assert.match(await value(p,'copy'),/never pay/i);
    await p.locator('#adult').click();
  }
  await p.locator('#table button').first().waitFor({state:'visible'});
  const time=Math.round(await paint(p)-start);
  assert.equal(new URL(p.url()).hash,'#'+game.id);
  assert.equal(await value(p,'title'),game.title);
  assert.equal(await value(p,'net'),'—');
  assert.equal(await p.locator('#details').isVisible(),false);
  await layout(p);

  // Check the actual rules dialog and displayed ledger, without setting any outcome.
  if(width===390) {
    await p.locator('#rules').click();
    await p.locator('#details[open]').waitFor();
    assert.ok((await p.locator('#copy p').first().textContent()).length>55,'Missing game rules');
    assert.ok((await value(p,'heading')).includes(game.title));
    await p.locator('#dismiss').click();
  }
  if(first) {
    const initialStake=await value(p,'amount');
    await p.locator('#down').click();
    assert.ok(Number(await value(p,'amount'))<Number(initialStake));
    await p.locator('#up').click();
    assert.equal(await value(p,'amount'),initialStake);
  }
  // A long losing run can leave less than a table reserve; refill first
  // (free, unlimited) so the round can actually start.
  if(cents(await value(p,'credits'))<50000)await p.locator('#refill').click();
  const before=cents(await value(p,'credits')), initial=await value(p,'status');
  await play(p,game);
  await p.waitForFunction(()=>/\d/.test(document.querySelector('#net').textContent),null,{timeout:25000});
  await paint(p);
  const delta=cents(await value(p,'net')), after=cents(await value(p,'credits'));
  assert.equal(after-before,delta,'Displayed credit change does not match the net result');
  assert.ok(after>=0);
  const status=await value(p,'status');
  assert.ok(status && status!==initial && !/NaN|undefined|Infinity/.test(status),'Missing or invalid result: '+status);
  await layout(p);
  if(shots && width===390) {
    await p.screenshot({path:join(shots,game.id+'.jpg'),quality:87,fullPage:true,animations:'disabled'});
  }
  if(first || game.id==='aurora-6-49') {
    await p.locator('#recent').click();
    const latest=p.locator('.historyItem').first();
    assert.ok((await latest.textContent()).includes(game.title));
    assert.equal(cents(await latest.locator('strong').textContent()),delta);
    await p.locator('#dismiss').click();
  }
  await p.locator('#back').click();
  await p.locator('#lobby').waitFor();
  assert.equal(cents(await value(p,'credits')),after,'Balance changed while returning to lobby');
  return time;
}

async function protections(p,rounds) {
  const before=cents(await value(p,'credits'));
  await p.locator('#refill').click();
  assert.equal(cents(await value(p,'credits')),before+100000);
  await p.locator('#search').fill('Classic Blackjack');
  const launch=p.locator('#cards .poster>a[href="#classic-blackjack"]');
  assert.equal(await p.locator('#cards .poster').count(),1);
  await launch.click();
  await p.locator('#recent').click();
  const rows=p.locator('.historyItem');
  // One entry per settled round (labelled #id) plus free refills.
  const rowTexts=await rows.allTextContents();
  assert.equal(rowTexts.filter(t=>/#\d+/.test(t)).length,rounds,'One entry per round');
  assert.ok(rowTexts.length>rounds,'At least one free refill entry');
  assert.match(await rows.first().textContent(),/free refill/i);
  await p.locator('#dismiss').click();
  await p.locator('#pause').click(); // #safe is hidden ≤780px; in-game pause opens the same protection dialog
  assert.match(await value(p,'copy'),/never pay/i);
  await p.getByRole('button',{name:/take a break · 15 min/i}).click();
  await p.locator('#lobby').waitFor();
  await launch.click();
  await button(p,'Deal').click();
  assert.match(await value(p,'notice'),/on a break|en pause|en pausa/i);
  assert.equal(await value(p,'net'),'—');
  assert.equal(cents(await value(p,'credits')),before+100000,'Break allowed a debit');
}

async function viewport(browser,width,height) {
  const context=await browser.newContext({viewport:{width,height},isMobile:width<768,hasTouch:width<768,
    reducedMotion:'reduce',offline:true,locale:'en-CA',deviceScaleFactor:1});
  const p=await context.newPage(), errors=[];
  p.setDefaultTimeout(5000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});
  p.on('requestfailed',r=>errors.push('Failed '+r.url().split('/').pop()));
  p.on('request',r=>{if(!/^(file|data|blob):/.test(r.url())) errors.push('Unexpected network request');});
  let title='lobby';
  try {
    await p.goto(entry);
    const games=await lobby(p);
    const loaded=Math.round(await paint(p));
    const nav=await p.evaluate(()=>Math.round(performance.getEntriesByType('navigation')[0].loadEventEnd));
    assert.deepEqual(errors,[]);
    if(shots) await p.screenshot({path:join(shots,'lobby-'+width+'.jpg'),quality:87});
    // All distinct control layouts on narrow and wide screens, every game on mobile.
    const list=width===390 ? games : games.filter(g=>g.variant===0 || ['tables','instant','lottery'].includes(g.type));
    const times=[];let settled=0;
    for(const game of list) {
      title=game.id;
      if(EXTERNAL.has(game.id)) { await external(p,game); assert.deepEqual(errors,[]); continue; }
      const time=await round(p,game,settled===0,width);
      settled++;times.push(time);
      assert.deepEqual(errors,[]);
      if(width===390) console.log(game.id+' · '+time+' ms · settled');
    }
    title='protections';
    await protections(p,settled);
    assert.deepEqual(errors,[]);
    times.sort((a,b)=>a-b);
    const percentile=n=>times[Math.ceil(times.length*n)-1];
    console.log(width+'px · '+times.length+' settled · file load '+nav+' ms · lobby + decoded art '+loaded+
      ' ms · warm launch to two frames p50 '+percentile(.50)+' ms / p95 '+percentile(.95)+' ms / max '+times.at(-1)+' ms');
  } catch(err) {
    const status=await p.locator('#status').textContent({timeout:400}).catch(()=>'');
    throw Error([width+'px '+title,err.message,status,...errors].filter(Boolean).join(' | '),{cause:err});
  } finally {
    await context.close();
  }
}

test('C4SINO offline catalog, layouts, age gate, play, settlement and wallet', {timeout:300000}, async()=>{
  if(shots) await mkdir(shots,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.C4_CHROMIUM || undefined});
  try {
    for(const [w,h] of [[390,844],[320,700],[1440,960]]) await viewport(browser,w,h);
  } finally { await browser.close(); }
});
