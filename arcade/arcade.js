(() => {
  'use strict';
  const A=window.Arcade, $=id=>document.getElementById(id), wallet=A.wallet();
  const fmt=n=>n.toLocaleString('en-CA',{maximumFractionDigits:2});
  const signed=n=>(n>0?'+':'')+fmt(n);
  const gameTypes={slots:['slots','slotRules'],crash:['wheel','wheelRules'],roulette:['wheel','wheelRules'],blackjack:['cards','cardRules'],tables:['cards','cardRules'],instant:['instant','instantRules'],lottery:['instant','instantRules']};
  const icons={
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
  function sound(name){
    if(!soundOn)return;
    try{
      ac ||= new AudioContext();
      if(ac.state==='suspended')void ac.resume();
      const notes={click:[470],deal:[320,410],tick:[880],win:[440,554,659,880],stop:[230,180],spin:[220,330,440]};
      (notes[name]||notes.click).forEach((hz,i)=>{
        const at=ac.currentTime+i*(name==='win'?.098:.046),o=ac.createOscillator(),g=ac.createGain();
        o.frequency.value=hz;o.type=name==='deal'||name==='stop'?'triangle':'sine';
        const duration=name==='win'?.48:name==='tick'?.038:.12;
        g.gain.setValueAtTime(.001,at);g.gain.exponentialRampToValueAtTime(.065,at+.005);g.gain.exponentialRampToValueAtTime(.001,at+duration);
        o.connect(g).connect(ac.destination);o.start(at);o.stop(at+duration+.01);
      });
    }catch{soundOn=false;}
  }
  $('sound').onclick=()=>{
    soundOn=!soundOn;sound('click');$('sound').replaceChildren(icon(soundOn?'audio':'muted'));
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
    present('Safe play',sub('Adults only · 18+'),para('Everything here is a simulation. Credits are free, cannot be transferred and never become money. Reloading this page starts a new wallet.'),
      sub('Recognize a scam'),para('Never pay to refill or release a prize. We do not ask for a card, bank details, a password or a verification code in a game. Ignore anyone offering guaranteed wins, and leave any copy of the game that asks you to pay.'),
      sub('Your session'),para('You have played '+wallet.rounds+(wallet.rounds===1?' round':' rounds')+' in '+Math.floor((Date.now()-start)/60000)+' minutes. Net change from play: '+signed(wallet.net)+' credits.'),
      para(timer()?'New rounds are paused for '+timer()+' minutes.':'A break blocks new rounds on this browser. Finish any round already in progress. Stop whenever play feels uncomfortable.'),pause);
  }
  $('safe').onclick=$('pause').onclick=$('safety').onclick=protection;
  function log(){
    const rows=wallet.history.map(x=>{
      const row=el('div','historyItem'),details=el('div');
      details.append(el('b','',(x.id?'#'+x.id+'  ':'')+x.label),el('small','',new Date(x.time).toLocaleTimeString()+' · '+(x.id?'Staked '+fmt(x.cost)+' · Returned '+fmt(x.paid)+' · ':'')+'Balance '+fmt(x.balance)));
      if(x.message)details.append(el('small','',x.message));
      row.append(details,el('strong',x.delta>0?'positive':'',signed(x.delta)));return row;
    });
    present('Round history',para(rows.length?'Last '+rows.length+' entries this session. Net from play: '+signed(wallet.net)+' credits.':'Your completed rounds and free refills will appear here.'),...rows);
  }
  $('history').onclick=$('recent').onclick=log;
  function rules(g){
    const content=[para(A[gameTypes[g.type][1]](g))];
    if(g.type==='slots')content.push(A.paytable(g));
    present(g.title+' · Rules',...content,sub('Free simulation'),para('All returns include the original stake when applicable. The net result subtracts your cost. Each outcome is drawn on your device. No money or real prizes are involved.'));
  }
  $('drawRules').onclick=()=>rules(A.byId('aurora-6-49'));
  $('rules').onclick=()=>rules(game);
  function updateHUD(){
    $('credits').textContent=fmt(wallet.balance);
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
  $('refill').onclick=()=>{if(wallet.refill()){sound('deal');updateHUD();toast('1,000 free credits added · '+fmt(wallet.balance)+' available');}};
  function begin(factor=1){
    if(!adult||wallet.active||!game)return false;
    if(timer()){toast('On a break · '+timer()+' minutes left');return false;}
    const round=wallet.begin(game,stake(),factor);
    if(!round){toast('Use + for 1,000 free credits or lower your stake.');return false;}
    activeRound=round;
    $('status').textContent='Round in progress · '+fmt(round.cost)+' credits in play';
    $('net').textContent='—';$('net').className='';updateHUD();return true;
  }
  function finish(gross,message){
    if(!activeRound?.settle(gross,message))return;
    activeRound=null;
    const entry=wallet.history[0];
    $('status').textContent=entry.message;
    $('net').textContent=signed(entry.delta);$('net').className=entry.delta>0?'positive':'';
    updateHUD();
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
    present('Free play · 18+',para('These simulated games are for adults only. Virtual credits cannot be bought, sold or exchanged for prizes.'),para('Never pay anyone to collect a win or refill your credits.'),confirm,button('Return to games',()=>dialog.close()));
    dialog.addEventListener('close',()=>{if(!adult)goHome();},{once:true});
  }
  function route(){
    const next=A.byId(location.hash.slice(1));
    if(wallet.active){
      history.replaceState(null,'','#'+game.id);toast('Finish the round before switching games.');return;
    }
    if(dialog.open)dialog.close();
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
    const bg=el('div');A.art(bg,game);$('scene').append(bg);
    $('status').textContent='Virtual credits only · No cash value';$('net').textContent='—';$('net').className='';
    const mount=epoch;
    dispose=A[gameTypes[game.type][0]]({root:$('table'),game,stake,rand:A.rand,sound,button,motion,
      begin:n=>mount===epoch&&begin(n),finish:(p,m)=>{if(mount===epoch)finish(p,m);}});
    if(!adult)guard();
  }
  document.querySelector('.dust').append(...Array.from({length:32},(_,i)=>{
    const star=el('i');star.style.cssText='--l:'+(34+i*31%65)+'%;--t:'+(i*13%100)+'%;--delay:-'+(i*.3)+'s';return star;
  }));
  if(!window.crypto?.getRandomValues){present('Browser unavailable',para('This browser cannot generate game draws. Use a current browser with secure randomness enabled.'));return;}
  addEventListener('hashchange',route);
  addEventListener('keydown',e=>{if(e.key==='Escape'&&!dialog.open&&game)goHome();});
  setInterval(()=>{if(!wallet.active&&!dialog.open&&game)protection();},1800000);
  updateHUD();route();
})();
