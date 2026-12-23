(() => {
  'use strict';
  const A=window.Arcade, $=id=>document.getElementById(id);
  let wallet,persistent=false;
  function locked(text){
    const msg=document.createElement('p'),reload=document.createElement('button');
    msg.textContent=text;reload.className='action primary';reload.textContent='Retry';
    reload.onclick=()=>location.reload();
    $('heading').textContent='Free credits';$('copy').replaceChildren(msg,reload);
    $('dismiss').hidden=true;$('details').oncancel=e=>e.preventDefault();$('details').showModal();
  }
  function open(){
    let storage=null;
    try{storage=window.localStorage;storage.getItem('c4free.rounds.v3');}catch{storage=null;}
    try{wallet=A.wallet(storage);persistent=!!storage;}
    catch{return locked('Local credits could not be read safely. No credits have been overwritten.');}
    run();
  }
  if(navigator.locks){
    navigator.locks.request('c4free.rounds.v3',{ifAvailable:true},lock=>{
      if(!lock){locked('A game is already open in another tab. Finish there first, then retry here.');return;}
      return new Promise(release=>{
        addEventListener('pagehide',()=>release(),{once:true});
        addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
        open();
      });
    });
  }else open();
  function run(){
  const fmt=n=>n.toLocaleString(window.C4LANG==='fr'?'fr-CA':window.C4LANG==='es'?'es':'en-CA',{maximumFractionDigits:2});
  const signed=n=>(n>0?'+':'')+fmt(n);
  const gameTypes={slots:['slots','slotRules'],crash:['wheel','wheelRules'],roulette:['wheel','wheelRules'],blackjack:['cards','cardRules'],tables:['cards','cardRules'],instant:['instant','instantRules'],lottery:['instant','instantRules']};
  const icons={
    expand:'M8 3H3v5m13-5h5v5m0 8v5h-5M3 16v5h5',
    shrink:'M3 8h5V3m8 0v5h5m0 8h-5v5m-8 0v-5H3',
    history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l3 2',
    info:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5m0-9v.3',
    shield:'M12 2 4 5v6q0 7 8 11 8-4 8-11V5zM8.5 12l2.3 2.4 4.9-5',
    muted:'M11 4 5 9H2v6h3l6 5zM16 9l6 6m0-6-6 6',
    audio:'M11 4 5 9H2v6h3l6 5zM15 8q4 4 0 8m3-11q7 7 0 14',
    plus:'M5 12h14M12 5v14',minus:'M5 12h14',back:'M20 12H4m7 7-7-7 7-7',close:'M5 5l14 14M19 5 5 19',
    heart:'M20.2 5.6a5.45 5.45 0 0 0-7.7 0l-.5.5-.5-.5a5.45 5.45 0 1 0-7.7 7.7l8.2 8.1 8.2-8.1a5.45 5.45 0 0 0 0-7.7Z',
    search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',play:'M6 4l13 8L6 20z',
    all:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    lottery:'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4ZM15 5v3m0 3v2m0 3v3m-8-7h4M9 10v4',
    slots:'M2 5h20v14H2zM9 5v14m6-14v14M4 10h3l-2 4m6-4h2l-2 4m6-4h3l-2 4',
    crash:'M3 20l6-7 3 2L21 4m-6 0h6v6M4 8V4m-2 2h4',
    blackjack:'M5 17l-3-12 12-3 1 3M11 6l11 3-4 13-11-3ZM14 11l2 3-3 2-1-3Z',
    roulette:'M22 12A10 10 0 1 1 2 12a10 10 0 0 1 20 0M18 12A6 6 0 1 1 6 12a6 6 0 0 1 12 0M12 2v4m0 12v4m6-10h4M2 12h4m4-2 4 4m0-4-4 4',
    tables:'M12 2C9 6 3 9 3 13a5 5 0 0 0 8 4l-2 5h6l-2-5a5 5 0 0 0 8-4c0-4-6-7-9-11Z',
    instant:'M14 2 4 14h7l-1 8 10-12h-7z'
  };
  function icon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    for(const [k,v] of Object.entries({width:18,height:18,viewBox:'0 0 24 24',fill:name==='play'?'currentColor':'none',stroke:'currentColor','stroke-width':1.85,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(k,v);
    const path=document.createElementNS(svg.namespaceURI,'path');
    path.setAttribute('d',icons[name]);svg.append(path);return svg;
  }
  function el(tag,cls,txt){const e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=txt;return e;}
  function button(label,fn,primary=false){const e=el('button','action'+(primary?' primary':''),label);e.type='button';e.addEventListener('click',fn);return e;}
  document.querySelectorAll('[data-icon]').forEach(x=>x.prepend(icon(x.dataset.icon)));
  function read(key,store='localStorage'){try{return window[store].getItem('c4free.'+key);}catch{return null;}}
  function write(key,v,store='localStorage'){try{window[store].setItem('c4free.'+key,v);}catch{/* Private mode keeps only this page's state. */}}
  const likes=new Set((read('favourites')||'').split(',').filter(A.byId));
  let adult=read('adult','sessionStorage')==='yes',pausedUntil=Number(read('until'))||0;
  let filter='all', game=null, dispose, activeRound=null, stakeIndex=3, soundOn=false,ac,noticeTimer,saveY=0,lastFocus,epoch=0;
  const start=Date.now(),stakes=[1,2,5,10,20,50,100],stake=()=>stakes[stakeIndex];
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  const soundBank=new Map();
  let mix,limiter;
  function channel(){
    if(!mix){
      limiter=ac.createDynamicsCompressor();
      limiter.threshold.value=-18;limiter.ratio.value=5;limiter.attack.value=.005;limiter.release.value=.25;
      mix=ac.createGain();mix.gain.value=.76;mix.connect(limiter).connect(ac.destination);
    }
    return mix;
  }
  function sound(name,step=0){
    if(!soundOn)return;
    try{
      ac ||= new AudioContext();
      if(ac.state==='suspended')void ac.resume();
      const output=channel();
      const octave=2**(((game?.art??0)%5)/12);
      const tone=Number.isFinite(step)?Math.min(24,Math.abs(Math.floor(step))):0;
      const notes={
        drum:[86,114],lift:[293.66,369.99,440,587.33],roll:[82+tone*4,164+tone*8],
        slide:[330+tone*8,265],drop:[157,91],chime:[587.33*2**((tone%6)/12),880,1174.66],
        big:[146.83,293.66,369.99,440,587.33,739.99,880,1174.66,1479.98,1760],
        click:[470],deal:[310,417],tick:[896],pin:[523*2**([0,2,4,7,9,12,14,16,19,21,24,26,28][step%13]/12)],
        win:[392,493.88,587.33,784],stop:[233,185],spin:[146.83,220,293.66],bell:[659,988,1318],
        reel:[176+step*23,352+step*46],bonus:[293.66,370,440,587.33,740,880],jackpot:[196,294,392,494,587,784,988,1174]};
      const flourish=['win','bonus','jackpot','bell','lift','chime','big'].includes(name);
      const bass=['drum','roll','drop','reel'].includes(name);
      if(['spin','deal','reel'].includes(name)){
        const len=name==='spin'?.34:.075;
        let buf=soundBank.get(name);
        if(!buf){
          buf=ac.createBuffer(1,Math.ceil(ac.sampleRate*len),ac.sampleRate);
          const samples=buf.getChannelData(0);
          let noise=279173;
          for(let k=0;k<samples.length;k++){
            noise=(Math.imul(noise,1664525)+1013904223)>>>0;
            samples[k]=(noise/2147483648-1)*Math.sin(Math.PI*k/samples.length)**2;
          }
          soundBank.set(name,buf);
        }
        const src=ac.createBufferSource(),filter=ac.createBiquadFilter(),amp=ac.createGain();
        src.buffer=buf;filter.type='bandpass';filter.frequency.value=name==='deal'?3200:800;
        filter.frequency.exponentialRampToValueAtTime(name==='spin'?2600:250,ac.currentTime+len);
        amp.gain.value=.12;src.connect(filter).connect(amp);
        if(name==='reel'&&ac.createStereoPanner){
          const pan=ac.createStereoPanner();pan.pan.value=Math.max(-1,Math.min(1,(step-2)*.32));
          amp.connect(pan).connect(output);
        }else amp.connect(output);
        src.start();
      }
      (notes[name]||notes.click).forEach((hz,i)=>{
        const at=ac.currentTime+i*(name==='big'?.118:flourish?.094:.042),o=ac.createOscillator(),g=ac.createGain();
        o.frequency.value=hz*octave;o.type=bass||['deal','stop','slide'].includes(name)?'triangle':'sine';
        if(bass||name==='slide')o.frequency.exponentialRampToValueAtTime(hz*(name==='roll'?.74:.39),at+.082);
        if(name==='lift')o.frequency.exponentialRampToValueAtTime(hz*1.55,at+.29);
        const duration=name==='big'?.91:name==='roll'?.105:name==='drum'?.28:flourish?.57:['tick','pin','reel'].includes(name)?.082:.14;
        g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(name==='roll'?.026:name==='tick'?.038:.065,at+.005);g.gain.exponentialRampToValueAtTime(.001,at+duration);
        o.connect(g);
        if(name==='reel'&&ac.createStereoPanner){
          const voice=ac.createStereoPanner();voice.pan.value=Math.max(-1,Math.min(1,(tone-2)*.34));g.connect(voice).connect(output);
        }else g.connect(output);
        o.start(at);o.stop(at+duration+.01);
      });
    }catch{soundOn=false;}
  }
  $('sound').onclick=()=>{
    soundOn=!soundOn;
    if(mix)mix.gain.setTargetAtTime(soundOn?.76:0,ac.currentTime,.012);
    sound('click');$('sound').replaceChildren(icon(soundOn?'audio':'muted'));
    $('sound').setAttribute('aria-pressed',String(soundOn));
    $('sound').setAttribute('aria-label',$('sound').title=soundOn?'Mute sound':'Enable sound');
  };
  function toast(message){clearTimeout(noticeTimer);$('notice').textContent=message;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3100);}
  const dialog=$('details'),copy=$('copy');
  function present(heading,...children){
    $('heading').textContent=heading;copy.replaceChildren(...children);dialog.showModal();dialog.scrollTop=0;
  }
  const para=text=>el('p','',text),sub=text=>el('h3','',text);
  $('dismiss').onclick=()=>dialog.close();
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const timer=()=>Math.max(0,Math.ceil((pausedUntil-Date.now())/60000));
  function clock(){
    const minutes=Math.floor((Date.now()-start)/60000);
    $('clock').textContent=timer()?'Break · '+timer()+' min left':minutes+' min · '+wallet.rounds+(wallet.rounds===1?' round':' rounds')+' · Free play';
  }
  setInterval(clock,15000);
  addEventListener('storage',e=>{if(e.key==='c4free.until'){pausedUntil=Math.max(pausedUntil,Number(e.newValue)||0);clock();}});
  function protection(){
    const pause=button('Take a 15-minute break',()=>{
      pausedUntil=Date.now()+900000;write('until',String(pausedUntil));dialog.close();clock();
      if(!wallet.active)goHome();toast('Break started. New rounds are paused for 15 minutes.');
    });
    pause.disabled=!!timer();
    present('Safe play',sub('Adults only · 18+'),para('Everything here is a simulation. Credits are free, cannot be transferred and never become money. Your balance and last 100 entries are stored on this device when browser storage is available. Finish a round before closing the page. Finished draws are saved. Leaving an unresolved game forfeits the committed stake. Unused reserves are released.'),
      sub('Recognize a scam'),para('Never pay to refill or release a prize. We do not ask for a card, bank details, a password or a verification code in a game. Ignore anyone offering guaranteed wins, and leave any copy of the game that asks you to pay.'),
      sub('This browser'),para('Completed rounds · '+wallet.rounds+'. Time here · '+Math.floor((Date.now()-start)/60000)+' minutes. Net change from play · '+signed(wallet.net)+' credits.'),
      para(timer()?'New rounds are paused for '+timer()+' minutes.':'A break blocks new rounds on this browser. Finish any round already in progress. Stop whenever play feels uncomfortable.'),para('18+ Québec · No active bonus · Virtual credits only. Terms: ../terms.html · Fair Play: ../fair-play.html · Help: Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com'),pause);
  }
  $('safe').onclick=$('pause').onclick=$('safety').onclick=protection;
  function log(){
    const rows=wallet.history.map(x=>{
      const row=el('div','historyItem'),details=el('div');
      details.append(el('b','',(x.id?'#'+x.id+'  ':'')+x.label),el('small','',new Date(x.time).toLocaleString('en-CA',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+(x.id?'Staked '+fmt(x.cost)+' · Returned '+fmt(x.paid)+' · ':'')+'Balance '+fmt(x.balance)));
      if(x.message)details.append(el('small','',x.message));
      row.append(details,el('strong',x.delta>0?'positive':'',signed(x.delta)));return row;
    });
    present('Round history',para(rows.length?'Last '+rows.length+' entries on this device. Net from play · '+signed(wallet.net)+' credits.':'Your completed rounds and free refills will appear here.'),...rows);
  }
  $('history').onclick=$('recent').onclick=log;
  function rate(g){
    const source={slots:A.slotRTP,wheel:A.wheelRTP,cards:A.cardRTP,instant:A.instantRTP};
    return source[gameTypes[g.type][0]](g);
  }
  function gameStats(g){
    const result=wallet.stats(g);
    return result ? result.n+' rounds · '+fmt(result.cost)+' staked · '+fmt(result.paid)+' returned · '+fmt(result.returnPct)+'% observed' : 'No settled rounds yet';
  }
  function rules(g){
    const content=[para(A[gameTypes[g.type][1]](g))];
    if(g.type==='slots')content.push(A.paytable(g));
    content.push(sub('RTP · '+rate(g)),para('Return to player is an average over many plays. Different strategies, stakes and choices can affect the return. Your next result is never adjusted to match this percentage.'),
      sub('Your play on this device'),para(gameStats(g)));
    present(g.title+' · Rules',...content,sub('Free credits'),para('All returns include the original stake when applicable. The net result subtracts your cost. Each outcome is drawn on your device. No money or real prizes are involved.'));
  }
  $('drawRules').onclick=()=>rules(A.byId('aurora-6-49'));
  $('rules').onclick=()=>rules(game);
  const focusMode=el('button','round');focusMode.id='focusMode';
  $('rules').after(focusMode);
  const player=$('player');
  function focusToggle(on){
    const name=on?'Exit theatre':'Theatre mode';
    document.body.classList.toggle('game-theatre',on);
    focusMode.setAttribute('aria-pressed',String(on));focusMode.setAttribute('aria-label',name);
    focusMode.title=name;focusMode.replaceChildren(icon(on?'shrink':'expand'));
    if(on)scrollTo(0,0);
  }
  focusToggle(false);
  focusMode.onclick=()=>{
    const on=!document.body.classList.contains('game-theatre');
    focusToggle(on);
    if(on&&document.fullscreenEnabled&&document.documentElement.requestFullscreen)
      document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{});
    else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  };
  document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement)focusToggle(false);});
  const chipMenu=el('div','playing-chips');
  const chipLabel=el('button','chip-label');
  $('amount').before(chipLabel);chipLabel.append($('amount'));chipLabel.title='Choose stake';
  chipLabel.setAttribute('aria-label','Choose stake');chipLabel.setAttribute('aria-expanded','false');
  chipLabel.setAttribute('aria-controls','playingChips');chipMenu.id='playingChips';
  chipMenu.hidden=true;chipMenu.setAttribute('role','group');chipMenu.setAttribute('aria-label','Stake in credits');
  $('table').after(chipMenu);
  function hideChips(){chipMenu.hidden=true;chipLabel.setAttribute('aria-expanded','false');}
  stakes.forEach((n,i)=>{
    const chip=button(String(n),()=>{
      if(wallet.active)return;
      hideChips();adjust(i-stakeIndex);chipLabel.focus({preventScroll:true});
    });
    chip.setAttribute('aria-label',n+(n===1?' credit':' credits'));chipMenu.append(chip);
  });
  chipLabel.onclick=()=>{
    if(wallet.active)return;
    chipMenu.hidden=!chipMenu.hidden;chipLabel.setAttribute('aria-expanded',String(!chipMenu.hidden));
    if(!chipMenu.hidden)chipMenu.children[stakeIndex].focus({preventScroll:true});
  };
  document.addEventListener('pointerdown',e=>{
    if(!chipMenu.hidden&&!chipLabel.contains(e.target)&&!chipMenu.contains(e.target))hideChips();
  });
  function updateHUD(){
    syncClub();chipLabel.disabled=wallet.active;
    [...chipMenu.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stakeIndex)));
    if(wallet.active)hideChips();
    $('credits').textContent=fmt(wallet.balance);
    if(game)$('rtp').textContent='RTP '+rate(game);
    $('amount').textContent=stake();
    $('refill').disabled=wallet.active;
    $('up').disabled=wallet.active||stakeIndex===stakes.length-1;
    $('down').disabled=wallet.active||stakeIndex===0;
    $('table').dataset.active=String(wallet.active);clock();
  }
  function adjust(n){
    if(wallet.active)return;
    stakeIndex=Math.max(0,Math.min(stakes.length-1,stakeIndex+n));updateHUD();sound('click');
    $('table').dispatchEvent(new Event('stakechange'));
  }
  $('up').onclick=()=>adjust(1);$('down').onclick=()=>adjust(-1);
  $('refill').onclick=()=>{if(wallet.refill()){sound('deal');updateHUD();toast('1,000 free credits added · '+fmt(wallet.balance)+' available');}else if(wallet.fault)toast(wallet.fault);};
  function begin(factor=1){
    if(!adult||wallet.active||!game||wheelOn||clubDialog.open)return false;
    if(timer()){toast('On a break · '+timer()+' minutes left');return false;}
    const round=wallet.begin(game,stake(),factor);
    if(!round){toast(wallet.fault||'Use + for 1,000 free credits or lower your stake.');return false;}
    activeRound=round;player.querySelector('.game-salute')?.remove();
    $('status').textContent='Round in progress · '+fmt(round.cost)+' credits in play';
    $('net').textContent='—';$('net').className='';updateHUD();return true;
  }
  function finish(gross,message,actual,pot){
    if(!activeRound?.settle(gross,message,actual,pot)){
      if(wallet.fault)present('Storage problem',para(wallet.fault));
      return;
    }
    activeRound=null;
    const entry=wallet.history[0];celebration(entry);
    $('status').textContent=entry.message;
    $('net').textContent=signed(entry.delta);$('net').className=entry.delta>0?'positive':'';
    updateHUD();
    if(motion){
      $('net').animate([{opacity:.15,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:300,easing:'ease-out'});
      if(entry.delta>0)$('credits').animate([{color:'#ffefa9'},{color:'#70f4c3'},{color:'inherit'}],{duration:740});
    }
  }
  function mark(b,g){
    const on=likes.has(g.id);
    b.setAttribute('aria-pressed',String(on));b.setAttribute('aria-label',(on?'Remove from favourites: ':'Add to favourites: ')+g.title);
    b.title=on?'Remove from favourites':'Add to favourites';
  }
  function like(b,g){
    if(likes.has(g.id))likes.delete(g.id);else likes.add(g.id);
    write('favourites',[...likes].join(','));mark(b,g);sound('click');
    if(!game&&filter==='favourites')render();
  }
  const marquee=el('div','club-bar');
  const clubButton=button('',()=>clubMain()),prizeButton=button('',()=>showWheel('ticket')),cupButton=button('',()=>clubMain());
  const jackpot=el('strong','club-pool'),clubTitle=el('small','','Club progressive · ticket wheel only'),track=el('div','prize-track'),fill=el('i');
  const spinning=el('i','club-symbol'),tickets=el('span'),level=el('span');
  prizeButton.append(spinning,tickets);track.append(fill);clubButton.append(clubTitle,jackpot,track);cupButton.append(level);
  clubButton.className='club-bank';cupButton.className='club-trophy';prizeButton.className='club-tickets';
  marquee.append(cupButton,clubButton,prizeButton);document.querySelector('.theatre').before(marquee);
  let wheelOn=false,clubSnapshot='',lastPool='',flashTimer;
  const clubDialog=el('dialog','club-dialog'),closeClub=button('',()=>clubDialog.close()),clubBody=el('div','club-body');
  closeClub.className='round';closeClub.append(icon('close'));closeClub.setAttribute('aria-label','Close club');
  clubDialog.append(closeClub,clubBody);document.body.append(clubDialog);
  clubDialog.oncancel=e=>{if(wheelOn)e.preventDefault();};
  function syncClub(){
    if(!game||document.hidden)return;
    const c=wallet.club;
    const amount=c.jackpot.toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});
    if(amount!==lastPool){
      jackpot.textContent=amount;lastPool=amount;fill.style.width=Math.min(100,c.jackpot/12.5)+'%';
    }
    const snapshot=JSON.stringify([c.tickets,c.level,c.tour?.length,c.missions.filter(m=>m.ready&&!m.taken).length]);
    if(snapshot!==clubSnapshot){
      tickets.textContent='Wheel · '+c.tickets;
      level.textContent=c.tour?'Cup · '+c.tour.length+'/5':'VIP · '+c.level;
      cupButton.classList.toggle('available',c.missions.some(m=>m.ready&&!m.taken));
      clubSnapshot=snapshot;
    }
    for(const b of [clubButton,prizeButton,cupButton])b.disabled=wallet.active||wheelOn;
  }
  setInterval(syncClub,1000);
  function clubOpen(){
    if(wallet.active||wheelOn||!game)return false;
    if(!adult){guard();return false;}
    if(timer()){toast('Break in progress');return false;}
    if(!clubDialog.open)clubDialog.showModal();
    clubDialog.scrollTop=0;return true;
  }
  function clubMain(){
    if(!clubOpen())return;
    const c=wallet.club;
    const action=(label,fn,primary=false)=>button(label,()=>{if(fn()){sound('chime',3);syncClub();clubMain();}else toast(wallet.fault||'Unavailable');},primary);
    const title=el('h2','','Festival club');
    const children=[title,para('VIP '+c.level+' · '+c.tickets+' tickets · '+c.claimed.length+' of 5 missions claimed'),
      button('Open bonus wheel',()=>showWheel('ticket'),true),
      para('Local jackpot · '+fmt(c.jackpot)+' credits. Starts at 250, grows by 0.01 every 3 seconds and 0.25 per game round, up to 1,250. Ticket spins alone can win this pot.')];
    if(!c.pass)children.push(action('Activate free pass · 2 tickets',()=>wallet.clubAction('pass')),
      para('One free festival pass on this browser. No payment, account or renewal.'));
    else children.push(sub('Free festival pass active'));
    children.push(sub('Missions'),para('Claim one ticket per mission. Gold, Ruby and Diamond unlock at 1, 3 and 5 claimed missions. VIP status never changes the odds.'));
    c.missions.forEach(({title,desc,ready,taken},i)=>{
      const row=el('div','club-goal'),left=el('div');left.append(el('strong','',title),el('small','',desc));
      const collect=action(taken?'Done':ready?'Claim':'Locked',()=>wallet.clubAction('claim',i));collect.disabled=!ready||taken;
      row.append(left,collect);children.push(row);
    });
    children.push(sub('Five-round cup'),para('A local tournament against your own scores. Earn 100 points per 1× returned, up to 500 per round. No entry fee. Only games you start count. Wheel spins are excluded.'));
    if(c.tour)children.push(para(c.tour.length+' / 5 rounds · '+c.tour.reduce((a,b)=>a+b,0)+' points'));
    else children.push(action('Enter local cup',()=>wallet.clubAction('tour')));
    c.scores.forEach((entry,i)=>children.push(para((i+1)+' · '+entry.score+' pts · '+new Date(entry.time).toLocaleDateString())));
    children.push(para('Net from the club wheel · '+signedClub(c.net/100)+' credits. Game RTP excludes club rewards.'));
    clubBody.replaceChildren(...children);
  }
  function signedClub(n){return (n>0?'+':'')+fmt(n);}
  function showWheel(mode){
    if(!clubOpen())return;
    const free=mode==='ticket',c=wallet.club;
    const choices=el('div','club-choices'),box=el('div','club-rim'),wheel=el('div','club-disc'),tip=el('p','club-tip');
    const heading=el('h2','','Festival wheel');
    let rotation=0;
    for(const [id,text] of [['ticket','Ticket'],['single','20 credits'],['double','2 for 40']]){
      const b=button(text,()=>showWheel(id));b.setAttribute('aria-pressed',String(id===mode));choices.append(b);
    }
    const dial=free?[5,20,10,50,15,25,10,'POT']:[4,24,6,64,10,22,8,14];
    dial.forEach((value,i)=>{
      const d=el('span','',value);d.style.transform='rotate('+45*i+'deg)';wheel.append(d);
    });
    box.append(wheel);tip.setAttribute('role','status');
    const cost=mode==='double'?40:free?0:20;
    const go=button(free?'Use 1 ticket · '+c.tickets+' left':'Spin for '+cost+' free credits',async()=>{
      if(wheelOn||wallet.active||timer())return;
      const r=wallet.wheel(mode);
      if(!r){tip.textContent=wallet.fault||'No tickets or too few credits.';return;}
      wheelOn=true;closeClub.disabled=true;go.disabled=true;choices.inert=true;toClub.disabled=true;syncClub();
      try{
        for(const [i,index] of r.picks.entries()){
          tip.textContent='Spin '+(i+1)+' of '+r.picks.length;
          const end=(i+1)*2880-index*45,from=rotation;rotation=end;
          sound('spin');
          if(motion){
            await new Promise(resolve=>{
              const start=performance.now();let last=-1,done=false,raf;
              const finish=()=>{if(done)return;done=true;clearTimeout(timeout);cancelAnimationFrame(raf);resolve();};
              const timeout=setTimeout(finish,5500);
              function render(t){
                const p=Math.min(1,Math.max(0,(t-start)/5100)),a=from+(end-from)*(1-(1-p)**3.8);
                wheel.style.transform='rotate('+a+'deg)';
                const pos=Math.floor((a+22.5)/45);if(pos!==last)sound('tick');last=pos;
                if(p<1)raf=requestAnimationFrame(render);else finish();
              }
              raf=requestAnimationFrame(render);
            });
          }
          wheel.style.transform='rotate('+end+'deg)';
          tip.textContent=fmt(r.dial[index])+' credits';
          if(i<r.picks.length-1&&motion)await new Promise(resolve=>setTimeout(resolve,850));
        }
        tip.textContent=r.label+' · '+r.picks.map(j=>fmt(r.dial[j])).join(' + ')+' returned · Net '+signedClub(r.net);
        sound(r.net>0?(r.paid>=100?'big':'win'):'stop');
      }finally{
        wheelOn=false;choices.inert=false;closeClub.disabled=false;toClub.disabled=false;
        go.textContent=free?'Use 1 ticket · '+wallet.club.tickets+' left':'Spin for '+cost+' free credits';
        go.disabled=free?!wallet.club.tickets:wallet.balance<cost;
        updateHUD();syncClub();
      }
    },true);
    go.disabled=free?!c.tickets:wallet.balance<cost;
    const toClub=button('Missions & free pass',clubMain);
    tip.textContent=free?'1 in 8 for the local jackpot · '+fmt(c.jackpot)+' credits':'Credit wheel · RTP 95% · '+(cost===40?'Two independent spins':'One spin');
    clubBody.replaceChildren(heading,choices,box,tip,go,toClub,para('Eight equally likely sectors. All amounts are free credits with no cash value.'));
  }
  function celebration(entry){
    const old=player.querySelector('.game-salute');if(old)old.remove();clearTimeout(flashTimer);
    if(!(entry.delta>0))return;
    const big=entry.paid>=10*entry.cost;
    sound(big?'big':'win');
    if(!motion)return;
    const overlay=el('div','game-salute'+(big?' elite':'')),num=el('strong','',signedClub(entry.delta));
    overlay.setAttribute('aria-hidden','true');
    overlay.append(el('span','',big?'Big win':'Net win'),num,el('small','','Free credits'));
    if(big)for(let k=0;k<36;k++){
      const spark=el('i');spark.style.cssText='--a:'+k*137+'deg;--s:'+(55+k*47%157)+'px;--d:'+(k*7%19)*18+'ms';overlay.append(spark);
    }
    document.querySelector('.theatre').append(overlay);
    const begin=performance.now(),duration=big?1650:610;
    function count(t){
      if(!overlay.isConnected)return;
      const p=Math.min(1,Math.max(0,t-begin)/duration);
      num.textContent=signedClub(Math.round(entry.delta*100*(1-(1-p)**3))/100);
      if(p<1)requestAnimationFrame(count);
    }
    requestAnimationFrame(count);flashTimer=setTimeout(()=>overlay.remove(),big?2750:1350);
  }
  const category={all:'All games',lottery:'Lottery',slots:'Slots',blackjack:'Blackjack',roulette:'Roulette',crash:'Crash',tables:'Tables',instant:'Instant',favourites:'Favourites'};
  const picks=[0,1,9,42,47,37,64,62,63,6,33,57,24,18,61,51,11,2,49,53,60,7,20,59,36,32,38,43];
  const order=[...new Set([...picks,...A.games.map(g=>g.art)])].map(i=>A.games[i]);
  function render(){
    const q=$('search').value.toLowerCase().trim();
    const list=order.filter(g=>(filter==='all'||g.type===filter||filter==='favourites'&&likes.has(g.id))&&[g.title,g.original,g.id,A.types[g.type]].some(x=>x.toLowerCase().includes(q)));
    $('collection').textContent=q?'Results':category[filter];$('count').textContent=list.length;
    $('home').classList.toggle('selected',filter!=='favourites');$('saved').classList.toggle('selected',filter==='favourites');
    for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.dataset.type===filter));
    $('cards').replaceChildren(...list.map(g=>{
      const card=el('article','poster'),a=el('a'),art=el('span'),launch=el('span','launch'),fav=el('button','favorite');
      a.href='#'+g.id;a.setAttribute('aria-label','Play '+g.title);A.art(art,g);
      launch.append(icon('play'));a.append(art,launch,el('h3','',g.title),el('small','',A.types[g.type]));
      a.addEventListener('click',()=>lastFocus=g.id);
      fav.append(icon('heart'));mark(fav,g);fav.onclick=()=>like(fav,g);
      card.append(a,fav);return card;
    }));
    $('empty').hidden=list.length!==0;
    $('empty').querySelector('p').textContent=q?'No games match that search.':'Select a heart to save a favourite.';
  }
  function select(key){
    filter=key;$('search').value='';render();
    if(key==='all')$('filters').scrollLeft=0;
  }
  for(const [key,label] of Object.entries(category)){
    const b=el('button');b.dataset.type=key;b.append(icon(key==='favourites'?'heart':key),label);
    b.onclick=()=>select(key);$('filters').append(b);
  }
  $('search').oninput=render;
  $('empty').querySelector('button').onclick=()=>select('all');
  function goHome(){
    if(wallet.active){toast('Finish the round before switching games.');return false;}
    if(location.hash)location.hash='';
    return true;
  }
  $('back').onclick=goHome;
  $('back').setAttribute('aria-label','Back to games');$('rules').setAttribute('aria-label','Game rules');
  $('home').onclick=()=>{if(goHome()){select('all');saveY=0;scrollTo(0,0);}};
  $('saved').onclick=()=>{if(goHome()){select('favourites');saveY=0;$('collection').scrollIntoView({block:'center'});}};
  document.querySelector('.brand').onclick=e=>{e.preventDefault();$('home').click();};
  $('love').onclick=()=>like($('love'),game);
  function guard(){
    const confirm=button('I am 18 or older',()=>{
      adult=true;write('adult','yes','sessionStorage');dialog.close();
    },true);confirm.id='adult';
    present('Free play · 18+',para('These simulated games are for adults only. Virtual credits cannot be bought, sold or exchanged for prizes.'),para('Never pay anyone to collect a win or refill your credits.'),confirm,button('18+ · Play with sound',()=>{
      if(!soundOn)$('sound').click();confirm.click();
    }),button('Return to games',()=>dialog.close()));
    dialog.addEventListener('close',()=>{if(!adult)goHome();},{once:true});
  }
  function route(){
    const next=A.byId(location.hash.slice(1));
    if(wallet.active){
      history.replaceState(null,'','#'+game.id);toast('Finish the round before switching games.');return;
    }
    const destination={
      'fortune-sakura':'./sakura/',
      'golden-stream-crash':'https://goldstream.c4sino.ca/',
      'war-battle-slot':'https://war.c4sino.ca/'
    }[next?.id];
    if(destination){location.replace(destination);return;}
    if(dialog.open)dialog.close();if(clubDialog.open)clubDialog.close();player.querySelector('.game-salute')?.remove();hideChips();
    if(!next&&document.body.classList.contains('game-theatre'))focusMode.click();
    if(!game&&next)saveY=scrollY;
    if(dispose)dispose();dispose=null;epoch++;game=next;
    $('table').replaceChildren();$('scene').replaceChildren();
    $('lobby').hidden=!!game;$('player').hidden=!game;
    if(!game){
      document.title='C4SINO | Free arcade';render();scrollTo(0,saveY);
      if(lastFocus)$('cards').querySelector('a[href="#'+lastFocus+'"]')?.focus({preventScroll:true});
      return;
    }
    document.title=game.title+' | C4SINO free play';scrollTo(0,0);
    $('category').textContent=A.types[game.type]+' · Free play';$('title').textContent=game.title;
    $('title').focus({preventScroll:true});mark($('love'),game);
    $('player').style.setProperty('--accent',game.accent);
    syncClub();$('player').dataset.game=game.id;
    $('player').dataset.kind=game.type;
    $('rtp').textContent='RTP '+rate(game);
    const bg=el('div');
    if(game.id==='fortune-sakura')bg.className='sakura-view';else if(game.id==='war-battle-slot')bg.className='war-theatre';
    else A.art(bg,game);
    $('scene').append(bg);
    $('status').textContent='Virtual credits only · No cash value';$('net').textContent='—';$('net').className='';
    const mount=epoch;
    dispose=A[gameTypes[game.type][0]]({root:$('table'),game,stake,rand:A.rand,sound,button,motion,
      scene:$('scene'),pot:()=>wallet.pot(game,stake()),resolve:(...args)=>mount===epoch&&activeRound?.resolve(...args),risk:n=>mount===epoch&&activeRound?.risk(n),
      begin:n=>mount===epoch&&begin(n),finish:(...args)=>{if(mount===epoch)finish(...args);}});
    if(!adult)guard();
  }
  document.querySelector('.dust').append(...Array.from({length:32},(_,i)=>{
    const star=el('i');star.style.cssText='--l:'+(34+i*31%65)+'%;--t:'+(i*13%100)+'%;--delay:-'+(i*.3)+'s';return star;
  }));
  if(!window.crypto?.getRandomValues){present('Browser unavailable',para('This browser cannot generate game draws. Use a current browser with secure randomness enabled.'));return;}
  addEventListener('hashchange',route);
  addEventListener('keydown',e=>{
    if(e.key!=='Escape'||dialog.open||document.querySelector('dialog[open]')||!game)return;
    if(!chipMenu.hidden){hideChips();chipLabel.focus();return;}
    if(document.body.classList.contains('game-theatre')){focusMode.click();return;}
    goHome();
  });
  setInterval(()=>{if(!wallet.active&&!dialog.open&&game)protection();},1800000);
  addEventListener('beforeunload',e=>{if(wallet.active){e.preventDefault();e.returnValue='';}});
  updateHUD();route();
  if(!persistent)toast('Browser storage unavailable · Credits last for this visit only');
  else if(wallet.interrupted)toast('Previous round recorded · See Round history for the result.');
  }
})();
