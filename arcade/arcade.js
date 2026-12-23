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
  const pick=(en,fr,es)=>window.C4LANG==='fr'?fr:window.C4LANG==='es'?es:en;
  // Statuts + historique FR/EN/ES : les moteurs écrivent leurs résumés en EN
  // dans le ledger; l'affichage (statut, historique) les traduit ici, y
  // compris les entrées déjà stockées. L'EN reste inchangé.
  const SUMMARY_FR=[[/paying paths?/g,'lignes payantes'],[/No line match/g,'Aucune ligne gagnante'],[/\bGuard\b/g,'Garde'],[/\bFlank\b/g,'Flanc'],[/\bSiege\b/g,'Siège'],[/\bbreach\b/g,'brèche'],[/\brepelled\b/g,'repoussé'],[/\bWheel\b/g,'Roue'],[/\bRespin\b/g,'Respin'],[/free spins at/g,'parties gratuites à'],[/\bProgressive\b/g,'Progressif'],[/\bFeature\b/g,'Bonus'],[/Last spin/g,'Dernier spin'],[/Last play/g,'Dernière manche'],[/credits returned/g,'crédits retournés'],[/credits banked/g,'crédits encaissés'],[/\breturned\b/g,'retournés'],[/\bstaked\b/g,'misés'],[/\bSector\b/g,'Secteur'],[/Mine uncovered/g,'Mine découverte'],[/gems collected/g,'gemmes encaissées'],[/gem collected/g,'gemme encaissée'],[/after (\d+) safe picks/g,'après $1 choix sûrs'],[/Three matching jewels/g,'Trois joyaux identiques'],[/No matching trio/g,'Aucun trio'],[/Even money/g,'Argent égal'],[/Insurance pays/g,'Assurance paie'],[/Insurance lost/g,'Assurance perdue'],[/Pair pays/g,'Paire paie'],[/No pair/g,'Aucune paire'],[/Dealer blackjack/g,'Blackjack croupier'],[/Dealer bust/g,'Croupier dépasse'],[/Dealer wins/g,'Croupier gagne'],[/Five-card Charlie/g,'Charlie cinq cartes'],[/\bSurrender\b/g,'Abandon'],[/\bBust\b/g,'Dépassé'],[/\bPush\b/g,'Égalité'],[/\bWin\b/g,'Gain'],[/Interrupted · half banked at/g,'Interrompu · moitié encaissée à'],[/half banked at/g,'moitié encaissée à'],[/\bCollected\b/g,'Encaissé'],[/\bStopped\b/g,'Arrêté'],[/At target/g,'Cible atteinte'],[/No return/g,'Aucun retour'],[/Free refill/g,'Recharge gratuite'],[/Streamer cashback/g,'Cashback streamer'],[/\(5% wagered\)/g,'(5 % des mises)'],[/\bCost\b/g,'Coût'],[/\bReturned\b/g,'Retourné'],[/\bcredits\b/g,'crédits'],[/\bmines\b/g,'mines'],[/\bBalance\b/g,'Équilibre'],[/\bPeak\b/g,'Pic'],[/Boost hit/g,'Boost touché'],[/\bBoost\b/g,'Boost'],[/\bred\b/g,'rouge'],[/\bblack\b/g,'noir'],[/\bgreen\b/g,'vert']];
  const SUMMARY_ES=[[/paying paths?/g,'líneas pagadoras'],[/No line match/g,'Sin línea ganadora'],[/\bGuard\b/g,'Guardia'],[/\bFlank\b/g,'Flanco'],[/\bSiege\b/g,'Asedio'],[/\bbreach\b/g,'brecha'],[/\brepelled\b/g,'rechazado'],[/\bWheel\b/g,'Rueda'],[/free spins at/g,'giros gratis a'],[/\bProgressive\b/g,'Progresivo'],[/\bFeature\b/g,'Bonus'],[/Last spin/g,'Último giro'],[/Last play/g,'Última ronda'],[/credits returned/g,'créditos devueltos'],[/credits banked/g,'créditos cobrados'],[/\breturned\b/g,'devueltos'],[/\bstaked\b/g,'apostados'],[/\bSector\b/g,'Sector'],[/Mine uncovered/g,'Mina descubierta'],[/gems collected/g,'gemas cobradas'],[/gem collected/g,'gema cobrada'],[/after (\d+) safe picks/g,'tras $1 elecciones seguras'],[/Three matching jewels/g,'Tres joyas iguales'],[/No matching trio/g,'Sin trío'],[/Even money/g,'Dinero parejo'],[/Insurance pays/g,'Seguro paga'],[/Insurance lost/g,'Seguro perdido'],[/Pair pays/g,'Par paga'],[/No pair/g,'Sin par'],[/Dealer blackjack/g,'Blackjack crupier'],[/Dealer bust/g,'Crupier se pasa'],[/Dealer wins/g,'Crupier gana'],[/Five-card Charlie/g,'Charlie cinco cartas'],[/\bSurrender\b/g,'Rendirse'],[/\bBust\b/g,'Pasado'],[/\bPush\b/g,'Empate'],[/\bWin\b/g,'Ganancia'],[/Interrupted · half banked at/g,'Interrumpido · mitad cobrada a'],[/half banked at/g,'mitad cobrada a'],[/\bCollected\b/g,'Cobrado'],[/\bStopped\b/g,'Detenido'],[/At target/g,'Objetivo alcanzado'],[/No return/g,'Sin retorno'],[/Free refill/g,'Recarga gratis'],[/Streamer cashback/g,'Cashback streamer'],[/\(5% wagered\)/g,'(5 % de lo apostado)'],[/\bCost\b/g,'Costo'],[/\bReturned\b/g,'Devuelto'],[/\bcredits\b/g,'créditos'],[/\bBalance\b/g,'Equilibrio'],[/\bPeak\b/g,'Pico'],[/Boost hit/g,'Boost acertado'],[/\bred\b/g,'rojo'],[/\bblack\b/g,'negro'],[/\bgreen\b/g,'verde']];
  const trSummary=msg=>{if(!msg||window.C4LANG==='en')return msg;let out=String(msg);for(const [re,to] of (window.C4LANG==='fr'?SUMMARY_FR:SUMMARY_ES))out=out.replace(re,to);return out;};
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
  function toast(message){if(window.C4StreamerOn)return;clearTimeout(noticeTimer);$('notice').textContent=message;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,3100);}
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
  function lossLimit(){
    try{return JSON.parse(read('limit')||'null');}catch{return null;}
  }
  function protection(){
    const pauses=[[15,'15 min'],[60,'1 h'],[1440,'24 h']].map(([minutes,label])=>{
      const b=button(pick('Take a break','Faire une pause','Tomar una pausa')+' · '+label,()=>{
        pausedUntil=Date.now()+minutes*60000;write('until',String(pausedUntil));dialog.close();clock();
        if(!wallet.active)goHome();
        toast(pick('Break started. New rounds are paused.','Pause commencée. Nouvelles manches bloquées.','Pausa iniciada. Nuevas rondas bloqueadas.'));
      });
      b.disabled=!!timer();return b;
    });
    const limit=lossLimit();
    const limitButtons=[500,1000,5000].map(amount=>{
      const b=button(pick('Session loss limit','Limite de perte de session','Límite de pérdida de sesión')+' · '+fmt(amount),()=>{
        write('limit',JSON.stringify({amount,baseline:wallet.net}));
        toast(pick('Loss limit set: ','Limite fixée : ','Límite fijado: ')+fmt(amount));
        protection();
      });
      b.setAttribute('aria-pressed',String(limit?.amount===amount));return b;
    });
    const clearLimit=button(pick('No loss limit','Aucune limite de perte','Sin límite de pérdida'),()=>{
      write('limit','null');protection();
    });
    clearLimit.setAttribute('aria-pressed',String(!limit));
    const help=el('p');
    const helpLink=el('a','',pick('Help: Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
      'Aide : Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
      'Ayuda: Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com'));
    helpLink.href='https://www.bienjouer.lotoquebec.com/';
    helpLink.target='_blank';helpLink.rel='noopener';
    help.append(helpLink);
    const pause=pauses[0];
    present(pick('Safe play','Jeu responsable','Juego responsable'),sub(pick('Adults only · 18+','Adultes seulement · 18+','Solo adultos · 18+')),para(pick('Everything here is a simulation. Credits are free, cannot be transferred and never become money. Your balance and last 100 entries are stored on this device when browser storage is available. Finish a round before closing the page. Finished draws are saved. Leaving an unresolved game forfeits the committed stake. Unused reserves are released.',
        'Tout ici est une simulation. Les crédits sont gratuits, non transférables et ne deviennent jamais de l’argent. Votre solde et vos 100 dernières entrées sont stockés sur cet appareil quand le stockage du navigateur est disponible. Terminez une manche avant de fermer la page. Les tirages terminés sont enregistrés. Quitter un jeu non résolu perd la mise engagée. Les réserves inutilisées sont libérées.',
        'Todo aquí es una simulación. Los créditos son gratis, no transferibles y nunca se convierten en dinero. Tu saldo y tus últimas 100 entradas se guardan en este dispositivo cuando hay almacenamiento del navegador. Termina una ronda antes de cerrar la página. Los sorteos terminados se guardan. Salir de un juego sin resolver pierde la apuesta comprometida. Las reservas no usadas se liberan.')),
      sub(pick('Recognize a scam','Reconnaître une arnaque','Reconocer una estafa')),para(pick('Never pay to refill or release a prize. We do not ask for a card, bank details, a password or a verification code in a game. Ignore anyone offering guaranteed wins, and leave any copy of the game that asks you to pay.',
        'Ne payez jamais pour recharger ou débloquer un prix. On ne demande ni carte, ni coordonnées bancaires, ni mot de passe, ni code de vérification dans un jeu. Ignorez les gains garantis et quittez toute copie du jeu qui demande de payer.',
        'Nunca pagues por recargar o liberar un premio. No pedimos tarjeta, datos bancarios, contraseña ni código de verificación en un juego. Ignora las ganancias garantizadas y sal de cualquier copia del juego que pida pagar.')),
      sub(pick('This browser','Ce navigateur','Este navegador')),para(pick('Completed rounds · ','Manches terminées · ','Rondas terminadas · ')+wallet.rounds+pick('. Time here · ','. Temps ici · ','. Tiempo aquí · ')+Math.floor((Date.now()-start)/60000)+pick(' minutes. Net change from play · ',' minutes. Changement net du jeu · ',' minutos. Cambio neto del juego · ')+signed(wallet.net)+pick(' credits.',' crédits.',' créditos.')),
      para(timer()?pick('New rounds are paused for ','Nouvelles manches en pause pour ','Nuevas rondas en pausa por ')+timer()+pick(' minutes.',' minutes.',' minutos.'):pick('A break blocks new rounds on this browser. Finish any round already in progress. Stop whenever play feels uncomfortable.','Une pause bloque les nouvelles manches sur ce navigateur. Terminez la manche en cours. Arrêtez dès que le jeu devient inconfortable.','Una pausa bloquea las nuevas rondas en este navegador. Termina la ronda en curso. Detente cuando el juego se sienta incómodo.')),
      para(pick('Refills of 1,000 credits are free and unlimited. Credits never expire and have no cash value. No active bonus: wagering none, expiry none, cap none.',
        'Les recharges de 1 000 crédits sont gratuites et illimitées. Les crédits n’expirent jamais et n’ont aucune valeur monétaire. Aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun.',
        'Las recargas de 1.000 créditos son gratis e ilimitadas. Los créditos nunca caducan y no tienen valor monetario. Sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno.')),
      para(pick('18+ Québec · No active bonus · Virtual credits only. Terms: ../terms.html · Fair Play: ../fair-play.html','18+ Québec · Aucun bonus actif · Crédits virtuels seulement. Conditions : ../terms.html · Jeu équitable : ../fair-play.html','18+ Quebec · Sin bono activo · Solo créditos virtuales. Términos: ../terms.html · Juego limpio: ../fair-play.html')),
      help,sub(pick('Pause','Pause','Pausa')),...pauses,
      sub(pick('Session loss limit','Limite de perte de session','Límite de pérdida de sesión')),
      para(limit?pick('Current limit: ','Limite actuelle : ','Límite actual: ')+fmt(limit.amount)+' · net '+signed(wallet.net-limit.baseline)
        :pick('No loss limit is set.','Aucune limite de perte fixée.','Sin límite de pérdida fijado.')),
      ...limitButtons,clearLimit);
  }
  $('safe').onclick=$('pause').onclick=$('safety').onclick=protection;
  function log(){
    const rows=wallet.history.map(x=>{
      const row=el('div','historyItem'),details=el('div');
      details.append(el('b','',(x.id?'#'+x.id+'  ':'')+trSummary(x.label)),el('small','',new Date(x.time).toLocaleString(pick('en-CA','fr-CA','es'),{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+(x.id?pick('Staked ','Misé ','Apostado ')+fmt(x.cost)+' · '+pick('Returned ','Retourné ','Devuelto ')+fmt(x.paid)+' · ':'')+pick('Balance ','Solde ','Saldo ')+fmt(x.balance)));
      if(x.message)details.append(el('small','',trSummary(x.message)));
      row.append(details,el('strong',x.delta>0?'positive':'',signed(x.delta)));return row;
    });
    present(pick('Round history','Historique des manches','Historial de rondas'),para(rows.length?pick('Entries on this device: ','Entrées sur cet appareil : ','Entradas en este dispositivo: ')+rows.length+pick('. Net from play · ','. Net du jeu · ','. Neto del juego · ')+signed(wallet.net)+pick(' credits.',' crédits.',' créditos.'):pick('Your completed rounds and free refills will appear here.','Vos manches terminées et recharges gratuites apparaîtront ici.','Tus rondas terminadas y recargas gratis aparecerán aquí.')),...rows);
  }
  $('history').onclick=$('recent').onclick=log;
  function rate(g){
    const source={slots:A.slotRTP,wheel:A.wheelRTP,cards:A.cardRTP,instant:A.instantRTP};
    return source[gameTypes[g.type][0]](g);
  }
  function gameStats(g){
    const result=wallet.stats(g);
    return result ? result.n+pick(' rounds · ',' manches · ',' rondas · ')+fmt(result.cost)+pick(' staked · ',' misés · ',' apostados · ')+fmt(result.paid)+pick(' returned · ',' retournés · ',' devueltos · ')+fmt(result.returnPct)+pick('% observed',' % observé',' % observado') : pick('No settled rounds yet','Aucune manche réglée encore','Aún sin rondas liquidadas');
  }
  function maxWin(g){
    const v=g.variant;
    const perStake=pick('× stake','× la mise','× la apuesta');
    if(g.type==='slots')return pick('no cap (progressive pot uncapped)','aucun plafond (pot progressif sans plafond)','sin tope (bote progresivo sin tope)');
    if(g.type==='crash')return [25,50,5,10,10][v]+perStake;
    if(g.type==='roulette')return (v===2?'104':'36')+pick('× per chip','× par jeton','× por ficha');
    if(g.type==='blackjack')return ['4','4 '+pick('per seat','par siège','por asiento'),'2.5','4','30'][v]+perStake;
    if(g.type==='tables')return ['9','51','800','50','204'][v]+perStake;
    return ['240','51,536.10','34.92','8','500','1,000,000','100','960'][g.type==='lottery'?v+5:v]+perStake;
  }
  function tierRulesText(){
    return pick('GRAND / MAJOR / MINOR / MINI bar (top of every game, permanent wheel): local virtual-credit pots in this browser only, not shared with other players and with no cash value. Seeds: MINI 100, MINOR 500, MAJOR 2,500, GRAND 10,000 credits. After each settled round, contributions of 0.8% (MINI), 0.6% (MINOR), 0.4% (MAJOR) and 0.2% (GRAND) of the amount actually wagered are added to the pots; nothing extra is deducted from your stake. Each tier drops in full to the player whose round pushes the pot to its secret must-drop threshold, drawn between 25% and 100% of the way from seed to cap (caps: MINI 500, MINOR 2,500, MAJOR 10,000, GRAND 50,000), then resets to its seed. The permanent wheel spins to the tier won. Game RTP excludes this bar and club rewards. No active bonus: wagering none, expiry none, cap none.',
      'Barre GRAND / MAJOR / MINOR / MINI (en haut de chaque jeu, roue permanente) : pots locaux en crédits virtuels dans ce navigateur seulement, non partagés avec d’autres joueurs, sans valeur monétaire. Seeds : MINI 100, MINOR 500, MAJOR 2 500, GRAND 10 000 crédits. Après chaque manche réglée, des contributions de 0,8 % (MINI), 0,6 % (MINOR), 0,4 % (MAJOR) et 0,2 % (GRAND) du montant réellement misé s’ajoutent aux pots; rien de plus n’est déduit de votre mise. Chaque palier tombe au complet au joueur dont la manche pousse le pot à son seuil secret must-drop, tiré entre 25 % et 100 % du chemin seed→plafond (plafonds : MINI 500, MINOR 2 500, MAJOR 10 000, GRAND 50 000), puis repart au seed. La roue permanente tourne jusqu’au palier gagné. Le RTP du jeu exclut cette barre et les récompenses du club. Aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun.',
      'Barra GRAND / MAJOR / MINOR / MINI (arriba de cada juego, rueda permanente): botes locales en créditos virtuales solo en este navegador, no compartidos con otros jugadores y sin valor monetario. Seeds: MINI 100, MINOR 500, MAJOR 2.500, GRAND 10.000 créditos. Tras cada ronda liquidada se añaden contribuciones de 0,8 % (MINI), 0,6 % (MINOR), 0,4 % (MAJOR) y 0,2 % (GRAND) del importe realmente apostado; no se descuenta nada extra de tu apuesta. Cada nivel cae completo al jugador cuya ronda empuja el bote a su umbral secreto must-drop, sorteado entre el 25 % y el 100 % del camino seed→tope (topes: MINI 500, MINOR 2.500, MAJOR 10.000, GRAND 50.000), y luego vuelve al seed. La rueda permanente gira hasta el nivel ganado. El RTP del juego excluye esta barra y las recompensas del club. Sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno.');
  }
  function howToWin(g){
    const map={
      slots:['Match symbols on a payline. Wilds substitute, scatters can trigger bonus features shown in the paytable. Bigger line wins pay more; the GRAND/MAJOR/MINOR/MINI pots can drop on any settled round.',
        'Aligne des symboles sur une ligne de paiement. Les wilds remplacent, les scatters peuvent déclencher les bonus de la paytable. Plus le gain de ligne est gros, plus ça paie; les pots GRAND/MAJOR/MINOR/MINI peuvent tomber à chaque manche réglée.',
        'Combina símbolos en una línea de pago. Los wild sustituyen, los scatter pueden activar bonus de la tabla. Los botes GRAND/MAJOR/MINOR/MINI pueden caer en cualquier ronda liquidada.'],
      blackjack:['Beat the dealer without going over 21. Blackjack pays 3:2 unless the table says otherwise; split pairs (including two 10-value cards), double down and insurance follow the rules below.',
        'Bats le croupier sans dépasser 21. Blackjack paie 3:2 sauf indication contraire; split des paires (incluant deux cartes de valeur 10), double et assurance selon les règles ci-dessous.',
        'Gana al crupier sin pasar de 21. Blackjack paga 3:2 salvo indicación; divide pares (incluidas dos cartas de valor 10), dobla y seguro según las reglas.'],
      roulette:['Bet on numbers, colours or groups, then the ball decides. A single number pays 35:1; red/black and even/odd pay 1:1. French rules (en prison) apply where shown.',
        'Mise sur des numéros, couleurs ou groupes, puis la bille décide. Un plein paie 35:1; rouge/noir et pair/impair paient 1:1. Règles françaises (en prison) où indiqué.',
        'Apuesta a números, colores o grupos y la bola decide. Pleno paga 35:1; rojo/negro y par/impar pagan 1:1. Reglas francesas (en prison) donde se indique.'],
      crash:['Watch the multiplier climb and cash out before it crashes. The longer you wait, the bigger the win — and the bigger the risk of losing the stake.',
        'Regarde le multiplicateur grimper et encaisse avant le crash. Plus tu attends, plus le gain est gros — et plus le risque de perdre la mise augmente.',
        'Mira subir el multiplicador y cobra antes del crash. Cuanto más esperas, mayor la ganancia y el riesgo.'],
      tables:['Follow the table rules below: each hand is settled against the stated paytable. Side bets pay separately and have their own RTP.',
        'Suis les règles de table ci-dessous : chaque main est réglée selon la paytable affichée. Les paris annexes paient séparément avec leur propre RTP.',
        'Sigue las reglas de la mesa: cada mano se liquida según la tabla mostrada. Las apuestas laterales pagan aparte con su RTP.'],
      instant:['Instant result, instant payout at the multiplier shown before you play. Check the exact RTP of the mode you selected inside the game.',
        'Résultat instantané, paiement instantané au multiplicateur affiché avant de jouer. Vérifie le RTP exact du mode choisi dans le jeu.',
        'Resultado instantáneo, pago instantáneo al multiplicador mostrado antes de jugar. Revisa el RTP exacto del modo elegido.'],
      lottery:['Pick your numbers or scratch the ticket: matching the draw pays at the prize table shown in the game, up to the stated max win.',
        'Choisis tes numéros ou gratte le billet : correspondre au tirage paie selon la table des prix du jeu, jusqu’au gain max affiché.',
        'Elige tus números o rasca el boleto: acertar el sorteo paga según la tabla de premios, hasta el premio máximo.']
    };
    const t=map[g.type];return pick(t[0],t[1],t[2]);
  }
  function rules(g){
    const banner=el('div','rules-banner'),art=el('span');A.art(art,g);
    const chips=el('div','rules-chips');
    chips.append(el('span','',A.types[g.type]),
      el('span','',pick('Max win','Gain max','Premio máx.')+' '+maxWin(g)));
    banner.append(art,el('strong','',g.title),chips);
    const content=[banner,sub(pick('How to win','Comment gagner','Cómo ganar')),para(howToWin(g)),para(A[gameTypes[g.type][1]](g))];
    if(g.type==='slots')content.push(A.paytable(g));
    content.push(sub('RTP · '+rate(g)),para(pick('Return to player is an average over many plays. Different strategies, stakes and choices can affect the return. Your next result is never adjusted to match this percentage.',
        'Le retour au joueur est une moyenne sur beaucoup de manches. Stratégies, mises et choix peuvent changer le retour. Votre prochain résultat n’est jamais ajusté pour coller à ce pourcentage.',
        'El retorno al jugador es un promedio de muchas rondas. Estrategias, apuestas y elecciones pueden cambiar el retorno. Tu próximo resultado nunca se ajusta a este porcentaje.')),
      sub(pick('Your play on this device','Votre jeu sur cet appareil','Tu juego en este dispositivo')),para(gameStats(g)));
    content.push(sub(pick('Max win','Gain max','Premio máx.')+' · '+maxWin(g)),
      para(pick('RTP of the selected mode: the header shows the game range; the exact RTP for the mode, bet or target you selected is shown inside the game (badge, ticket readout or rules table) before you stake. Where RTP varies by mode, the rules warn about it. Side bets have their own RTP in the rules and are not in the header.',
        'RTP du mode choisi : l’en-tête montre la fourchette du jeu; le RTP exact du mode, pari ou cible choisi est affiché dans le jeu (badge, ticket ou tableau des règles) avant la mise. Quand le RTP varie selon le mode, les règles avertissent. Les paris annexes ont leur propre RTP dans les règles, hors en-tête.',
        'RTP del modo elegido: el encabezado muestra el rango del juego; el RTP exacto del modo, apuesta u objetivo elegido se muestra dentro del juego (insignia, ticket o tabla de reglas) antes de apostar. Cuando el RTP varía por modo, las reglas avisan. Las apuestas laterales tienen su propio RTP en las reglas, fuera del encabezado.')),
      sub('GRAND · MAJOR · MINOR · MINI'),para(tierRulesText()),
      sub(pick('Responsible play','Jeu responsable','Juego responsable')),
      para(pick('18+ Québec. Free virtual credits only; refills are unlimited and free. Pause 15 min / 1 h / 24 h and an optional session loss limit are in Safe play. Help: Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
        '18 ans et plus au Québec. Crédits virtuels gratuits seulement; recharges illimitées et gratuites. Pause 15 min / 1 h / 24 h et limite de perte de session facultative dans Jeu responsable. Aide : Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com',
        '18 años o más en Quebec. Solo créditos virtuales gratis; recargas ilimitadas y gratis. Pausa 15 min / 1 h / 24 h y límite opcional de pérdida de sesión en Juego responsable. Ayuda: Jeu, aide et référence 1 800 461-0140 · bienjouer.lotoquebec.com')));
    present(g.title+' · '+pick('Rules','Règles','Reglas'),...content,sub(pick('Free credits','Crédits gratuits','Créditos gratis')),para(pick('All returns include the original stake when applicable. The net result subtracts your cost. Each outcome is drawn on your device. No money or real prizes are involved.',
      'Tous les retours incluent la mise originale quand applicable. Le résultat net soustrait votre coût. Chaque résultat est tiré sur votre appareil. Aucun argent ni prix réel.',
      'Todos los retornos incluyen la apuesta original cuando aplica. El resultado neto resta tu costo. Cada resultado se sortea en tu dispositivo. Sin dinero ni premios reales.')));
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
    syncClub();syncTiers();chipLabel.disabled=wallet.active;
    [...chipMenu.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===stakeIndex)));
    if(wallet.active)hideChips();
    $('credits').textContent=window.C4HideBalance?'•••':fmt(wallet.balance);document.dispatchEvent(new CustomEvent('c4:hud'));
    if(game)$('rtp').textContent=pick('Max win','Gain max','Premio máx.')+' '+maxWin(game);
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
  $('refill').onclick=()=>{if(wallet.refill()){sound('deal');updateHUD();toast(pick('1,000 free credits added · ','1 000 crédits gratuits ajoutés · ','1.000 créditos gratis añadidos · ')+fmt(wallet.balance)+pick(' available',' disponibles',' disponibles'));}else if(wallet.fault)toast(wallet.fault);};
  function begin(factor=1){
    if(!adult||wallet.active||!game||wheelOn||clubDialog.open)return false;
    if(timer()){toast(pick('On a break · ','En pause · ','En pausa · ')+timer()+pick(' minutes left',' minutes restantes',' minutos restantes'));return false;}
    const limit=lossLimit();
    if(limit&&wallet.net-limit.baseline<=-limit.amount){
      toast(pick('Session loss limit reached. Change it in Safe play or take a break.',
        'Limite de perte de session atteinte. Changez-la dans Jeu responsable ou faites une pause.',
        'Límite de pérdida de sesión alcanzado. Cámbialo en Juego responsable o toma una pausa.'));
      return false;
    }
    const round=wallet.begin(game,stake(),factor);
    if(!round){toast(wallet.fault||pick('Use + for 1,000 free credits or lower your stake.','Utilisez + pour 1 000 crédits gratuits ou baissez votre mise.','Usa + para 1.000 créditos gratis o baja tu apuesta.'));return false;}
    activeRound=round;player.querySelector('.game-salute')?.remove();
    $('status').textContent=pick('Round in progress · ','Manche en cours · ','Ronda en curso · ')+fmt(round.cost)+pick(' credits in play',' crédits en jeu',' créditos en juego');
    $('net').textContent='—';$('net').className='';updateHUD();return true;
  }
  function finish(gross,message,actual,pot){
    const awardsBefore=wallet.tiers.awards;
    if(!activeRound?.settle(gross,message,actual,pot)){
      if(wallet.fault)present('Storage problem',para(wallet.fault));
      return;
    }
    activeRound=null;
    if(wallet.tiers.awards>awardsBefore&&wallet.tiers.last){
      const last=wallet.tiers.last;
      spinTierWheel(last.names[0].split(' ')[0]);
      toast('Progressive '+last.names.join(' + ')+' credits · '+pick('local virtual pot','pot local virtuel','bote local virtual'));
      sound('jackpot');
    }
    syncTiers();
    const entry=wallet.history[0];celebration(entry);
    $('status').textContent=trSummary(entry.message);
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
  // Permanent GRAND/MAJOR/MINOR/MINI bar + wheel at the top of every game.
  const tierBar=el('div','tier-bar');
  tierBar.setAttribute('role','group');
  tierBar.setAttribute('aria-label','GRAND MAJOR MINOR MINI progressive bar · local virtual credits');
  const tierWheel=el('div','tier-wheel');
  tierWheel.setAttribute('aria-hidden','true');
  ['GRAND','MINI','MAJOR','MINOR','GRAND','MINI','MAJOR','MINOR'].forEach((name,i)=>{
    const seg=el('span','tier-seg',name);
    seg.style.transform='rotate('+(i*45+22.5)+'deg) translateY(-34px)';
    tierWheel.append(seg);
  });
  const tierHub=el('i','tier-hub');tierWheel.append(tierHub);
  const tierCells=[];
  // Display order GRAND / MAJOR / MINOR / MINI, WAR model.
  [...A.tierSpec].reverse().forEach(spec=>{
    const cell=button('',()=>present('GRAND · MAJOR · MINOR · MINI',para(tierRulesText())));
    cell.className='tier-cell tier-'+spec.name.toLowerCase();
    const amount=el('strong','tier-amount','—');
    cell.append(el('small','',spec.name+' · '+spec.rate+'%'),amount,
      el('span','tier-seed','seed '+fmt(spec.seed)+' · cap '+fmt(spec.cap)));
    tierBar.append(cell);
    tierCells[A.tierSpec.indexOf(spec)]=amount;
  });
  tierBar.prepend(tierWheel);
  const tierNote=el('div','tier-note',pick('Local pots · virtual credits · not shared','Pots locaux · crédits virtuels · non partagés','Botes locales · créditos virtuales · no compartidos'));
  tierBar.append(tierNote);
  document.querySelector('.theatre').before(tierBar);
  let tierSnapshot='',tierRotation=0;
  function syncTiers(){
    if(!game||document.hidden)return;
    const pots=wallet.tiers.pots;
    const snapshot=pots.join(',');
    if(snapshot===tierSnapshot)return;
    tierSnapshot=snapshot;
    pots.forEach((pot,i)=>{tierCells[i].textContent=fmt(Math.round(pot*100)/100);});
  }
  function spinTierWheel(name){
    const order=['GRAND','MINI','MAJOR','MINOR'];
    const index=order.indexOf(name);
    if(index<0)return;
    const target=tierRotation+1440+((360-(index*45+22.5))-(tierRotation%360)+360)%360;
    tierRotation=target;
    if(motion)tierWheel.animate([{transform:'rotate('+(target-1440)+'deg)'},{transform:'rotate('+target+'deg)'}],
      {duration:3200,easing:'cubic-bezier(.12,.8,.16,1)',fill:'forwards'});
    else tierWheel.style.transform='rotate('+target+'deg)';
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
  setInterval(()=>{syncClub();syncTiers();},1000);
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
    if(!c.pass){
      const passBtn=action(pick('Activate free pass · 2 tickets','Activer le pass gratuit · 2 tickets','Activar pase gratis · 2 tickets'),()=>wallet.clubAction('pass'),wallet.rounds>=1);
      passBtn.disabled=wallet.rounds<1;
      children.push(passBtn,para(wallet.rounds>=1
        ?pick('Verified: you have finished a round on this device. One free festival pass per browser storage. No payment, account or renewal.',
          'Vérifié : tu as terminé une manche sur cet appareil. Un pass gratuit par stockage de navigateur. Aucun paiement, compte ou renouvellement.',
          'Verificado: terminaste una ronda en este dispositivo. Un pase gratis por almacenamiento. Sin pago, cuenta ni renovación.')
        :pick('Locked: finish one settled round first — the pass is verified against real play, never granted by a click alone.',
          'Verrouillé : termine d’abord une manche réglée — le pass est vérifié sur le jeu réel, jamais accordé par un simple clic.',
          'Bloqueado: termina primero una ronda liquidada; el pase se verifica con juego real, nunca solo con un clic.')));
    }
    else children.push(sub('Free festival pass active'));
    children.push(sub('Missions · '+pick('verified by real play','vérifiées par le jeu réel','verificadas por juego real')),
      para(pick('One ticket per mission, only after the condition is really met in settled rounds on this device. Progress below is counted from your actual play; a click alone never completes a mission, and a claimed mission never pays twice on this storage. Gold, Ruby and Diamond unlock at 1, 3 and 5 claimed missions. VIP never changes the odds.',
        'Un ticket par mission, seulement quand la condition est vraiment remplie dans des manches réglées sur cet appareil. La progression ci-dessous compte ton jeu réel; un clic seul ne complète jamais une mission, et une mission réclamée ne paie jamais deux fois sur ce stockage. Gold, Ruby et Diamond débloquent à 1, 3 et 5 missions réclamées. Le VIP ne change jamais les probabilités.',
        'Un ticket por misión, solo cuando la condición se cumple de verdad en rondas liquidadas en este dispositivo. El progreso cuenta tu juego real; un clic solo nunca completa una misión y una misión reclamada nunca paga dos veces en este almacenamiento. Gold, Ruby y Diamond se desbloquean con 1, 3 y 5 misiones. El VIP nunca cambia las probabilidades.')));
    const missionNames={
      'Opening night':pick('Opening night','Première soirée','Noche de apertura'),
      'Explorer':pick('Explorer','Explorateur','Explorador'),
      'Double bill':pick('Double bill','Double programme','Doble función'),
      'Studio tour':pick('Studio tour','Tour du studio','Tour del estudio'),
      'Finale':pick('Finale','Finale','Final')};
    const missionDesc={
      'Finish one game':pick('Finish one game','Termine une partie','Termina una partida'),
      'Complete rounds in three titles':pick('Complete rounds in three titles','Termine des manches dans trois titres','Completa rondas en tres títulos'),
      'Try two game categories':pick('Try two game categories','Essaie deux catégories de jeux','Prueba dos categorías'),
      'Discover five different titles':pick('Discover five different titles','Découvre cinq titres différents','Descubre cinco títulos'),
      'Finish a five-round local cup':pick('Finish a five-round local cup','Termine une coupe locale de cinq rondes','Termina una copa local de cinco rondas')};
    c.missions.forEach(({title,desc,ready,taken,progress},i)=>{
      const row=el('div','club-goal mission-row'+(taken?' done':ready?' ready':'')),left=el('div','mission-left');
      const bar=el('div','mission-bar'),fillBar=el('i');
      fillBar.style.width=Math.round(100*progress[0]/progress[1])+'%';bar.append(fillBar);
      left.append(el('strong','',missionNames[title]||title),
        el('small','',(missionDesc[desc]||desc)+' · '+progress[0]+'/'+progress[1]+
          (taken?' · '+pick('ticket received','ticket reçu','ticket recibido')
            :ready?' · '+pick('condition verified — claim your ticket','condition vérifiée — réclame ton ticket','condición verificada — reclama tu ticket')
            :' · '+pick('locked until the condition is met','verrouillée jusqu’à la condition remplie','bloqueada hasta cumplir la condición'))),bar);
      const label=taken?pick('Done ✓','Fait ✓','Hecho ✓'):ready?pick('Claim ticket','Réclamer le ticket','Reclamar ticket'):pick('Locked','Verrouillée','Bloqueada');
      const collect=action(label,()=>wallet.clubAction('claim',i),ready&&!taken);
      collect.disabled=!ready||taken;collect.className+=' mission-btn';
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
      const d=el('span','wheel-label',value);d.style.transform='rotate('+45*i+'deg)';wheel.append(d);
    });
    for(let k=0;k<24;k++){const bulb=el('i','wheel-bulb');bulb.style.transform='rotate('+(k*15)+'deg) translateY(calc(var(--wheel-r) * -1))';box.append(bulb);}
    const hub=el('div','wheel-hub','C4');box.append(hub);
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
                const p=Math.min(1,Math.max(0,(t-start)/5600)),a=from+(end-from)*(p<.12?2.2*p*p:1-(1-p)**4.2);
                wheel.style.transform='rotate('+a+'deg)';
                const pos=Math.floor((a+22.5)/45);if(pos!==last)sound('tick');last=pos;
                if(p<1)raf=requestAnimationFrame(render);else finish();
              }
              raf=requestAnimationFrame(render);
            });
          }
          wheel.style.transform='rotate('+end+'deg)';
          tip.textContent=fmt(r.dial[index])+' credits';
          box.classList.remove('wheel-landed');void box.offsetWidth;box.classList.add('wheel-landed');
          if(r.dial[index]>=20||free&&index===7)confettiBurst(clubDialog,120);
          if(i<r.picks.length-1&&motion)await new Promise(resolve=>setTimeout(resolve,850));
        }
        tip.textContent=r.label+' · '+r.picks.map(j=>fmt(r.dial[j])).join(' + ')+' returned · Net '+signedClub(r.net);
        if(r.paid>0){const pop=el('div','wheel-win-pop');pop.append(el('span','',pick('YOU WIN','TU GAGNES','GANAS')),el('strong','','+'+fmt(r.paid)),el('small','',pick('virtual credits','crédits virtuels','créditos virtuales')));clubDialog.append(pop);confettiBurst(clubDialog,140);setTimeout(()=>pop.remove(),3200);}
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
    tip.textContent=free?pick('Local jackpot','Jackpot local','Jackpot local')+' · '+fmt(c.jackpot)+' '+pick('credits','crédits','créditos'):pick('Credit wheel','Roue à crédits','Rueda de créditos')+' · '+(cost===40?pick('Two independent spins','Deux tours indépendants','Dos giros independientes'):pick('One spin','Un tour','Un giro'));
    clubBody.replaceChildren(heading,choices,box,tip,go,toClub,para(pick('All amounts are free credits with no cash value.','Tous les montants sont des crédits gratuits sans valeur monétaire.','Todos los importes son créditos gratis sin valor monetario.')));
  }
  function confettiBurst(host,count=90){
    if(!motion)return;
    const layer=el('div','confetti-layer');layer.setAttribute('aria-hidden','true');
    const colors=['#ff4d8d','#ffd166','#62efc3','#7ddffc','#caacff','#ff8a5c','#fff3d6'];
    for(let k=0;k<count;k++){
      const piece=el('i','confetti-piece');
      piece.style.cssText='--x:'+(Math.random()*100)+'%;--d:'+(Math.random()*450)+'ms;--r:'+(Math.random()*720-360)+'deg;--s:'+(6+Math.random()*8)+'px;background:'+colors[k%colors.length];
      layer.append(piece);
    }
    host.append(layer);setTimeout(()=>layer.remove(),3400);
  }
  function celebration(entry){
    const old=player.querySelector('.game-salute');if(old)old.remove();clearTimeout(flashTimer);
    if(!(entry.delta>0))return;
    const big=entry.paid>=10*entry.cost;
    sound(big?'big':'win');
    if(!motion)return;
    const overlay=el('div','game-salute'+(big?' elite':'')+(window.C4StreamerOn?' streamer-salute':'')),num=el('strong','',signedClub(entry.delta));
    overlay.setAttribute('aria-hidden','true');
    overlay.append(el('span','',big?'Big win':'Net win'),num,el('small','','Free credits'));
    if(big)for(let k=0;k<36;k++){
      const spark=el('i');spark.style.cssText='--a:'+k*137+'deg;--s:'+(55+k*47%157)+'px;--d:'+(k*7%19)*18+'ms';overlay.append(spark);
    }
    document.querySelector('.theatre').append(overlay);if(big)confettiBurst(document.querySelector('.theatre'),110);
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
  const EXCLUSIVE=['war-battle-slot','golden-stream-crash','fortune-sakura'];
  function badgeFor(g){
    if(EXCLUSIVE.includes(g.id))return pick('Exclusive','Exclusif','Exclusivo');
    if(g.id==='wheel-of-fortune-c4')return 'Bonus';
    if(g.type==='slots')return 'Jackpot';
    return '';
  }
  function tile(g){
    const card=el('article','poster'),a=el('a'),art=el('span'),launch=el('span','launch'),fav=el('button','favorite');
    a.href='#'+g.id;a.setAttribute('aria-label',pick('Play ','Jouer à ','Jugar a ')+g.title);A.art(art,g);
    launch.append(icon('play'));
    const badge=badgeFor(g);
    a.append(art,launch);
    if(badge)a.append(el('span','tile-badge badge-'+badge.toLowerCase(),badge));
    a.append(el('h3','',g.title),el('small','',A.types[g.type]));
    a.addEventListener('click',()=>lastFocus=g.id);
    fav.append(icon('heart'));mark(fav,g);fav.onclick=()=>like(fav,g);
    card.append(a,fav);return card;
  }
  function rail(title,games,key){
    const sec=el('section','rail');sec.dataset.rail=key||title;
    const head=el('div','rail-head');head.append(el('h2','',title));
    const all=button(pick('See all','Voir tout','Ver todo'),()=>{if(key&&category[key])select(key);$('collection').scrollIntoView({behavior:motion?'smooth':'auto'});});
    all.className='rail-all';head.append(all);
    const track=el('div','rail-track');track.append(...games.map(tile));
    sec.append(head,track);return sec;
  }
  function render(){
    const q=$('search').value.toLowerCase().trim();
    const list=order.filter(g=>(filter==='all'||g.type===filter||filter==='favourites'&&likes.has(g.id))&&[g.title,g.original,g.id,A.types[g.type]].some(x=>x.toLowerCase().includes(q)));
    $('collection').textContent=q?pick('Results','Résultats','Resultados'):category[filter];$('count').textContent=list.length;
    $('home').classList.toggle('selected',filter!=='favourites');$('saved').classList.toggle('selected',filter==='favourites');
    for(const b of $('filters').children)b.setAttribute('aria-pressed',String(b.dataset.type===filter));
    const cards=$('cards');
    if(filter==='all'&&!q){
      cards.className='rails';
      const byType=t=>order.filter(g=>g.type===t);
      cards.replaceChildren(
        rail(pick('Most popular','Les plus populaires','Los más populares'),order.slice(0,14),'all'),
        rail(pick('C4SINO exclusives','Exclusifs C4SINO','Exclusivos C4SINO'),EXCLUSIVE.map(id=>A.byId(id)).concat([A.byId('aurora-6-49')]),'all'),
        rail(pick('Slots','Machines à sous','Tragamonedas')+' · 37',byType('slots'),'slots'),
        rail('Blackjack · 5',byType('blackjack'),'blackjack'),
        rail('Roulette · 5',byType('roulette'),'roulette'),
        rail(pick('Crash & arcade','Crash et arcade','Crash y arcade')+' · 5',byType('crash'),'crash'),
        rail(pick('Tables','Tables','Mesas')+' · 5',byType('tables'),'tables'),
        rail('Insta Play · 5',byType('instant'),'instant'),
        rail(pick('Lottery','Loterie','Lotería')+' · 3',byType('lottery'),'lottery')
      );
    }else{
      cards.className='grid';
      cards.replaceChildren(...list.map(tile));
    }
    $('empty').hidden=list.length!==0;
    $('empty').querySelector('p').textContent=q?pick('No games match that search.','Aucun jeu ne correspond à cette recherche.','Ningún juego coincide con esa búsqueda.'):pick('Select a heart to save a favourite.','Touche un cœur pour enregistrer un favori.','Toca un corazón para guardar un favorito.');
    document.dispatchEvent(new CustomEvent('c4:render',{detail:{filter,q,count:list.length}}));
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
    if(wallet.active){toast(pick('Finish the round before switching games.','Terminez la manche avant de changer de jeu.','Termina la ronda antes de cambiar de juego.'));return false;}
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
    const confirm=button(pick('I am 18 or older','J’ai 18 ans ou plus','Tengo 18 años o más'),()=>{
      adult=true;write('adult','yes','sessionStorage');dialog.close();
    },true);confirm.id='adult';
    present(pick('Free play · 18+','Jeu gratuit · 18+','Juego gratis · 18+'),para(pick('These simulated games are for adults only. Virtual credits cannot be bought, sold or exchanged for prizes.','Ces jeux simulés sont pour adultes seulement. Les crédits virtuels ne s’achètent, ne se vendent et ne s’échangent pas contre des prix.','Estos juegos simulados son solo para adultos. Los créditos virtuales no se compran, venden ni cambian por premios.')),para(pick('Never pay anyone to collect a win or refill your credits.','Ne payez jamais personne pour encaisser un gain ou recharger vos crédits.','Nunca pagues a nadie por cobrar una ganancia o recargar tus créditos.')),confirm,button(pick('18+ · Play with sound','18+ · Jouer avec le son','18+ · Jugar con sonido'),()=>{
      if(!soundOn)$('sound').click();confirm.click();
    }),button(pick('Return to games','Retour aux jeux','Volver a los juegos'),()=>dialog.close()));
    dialog.addEventListener('close',()=>{if(!adult)goHome();},{once:true});
  }
  function route(){
    const next=A.byId(location.hash.slice(1));
    if(wallet.active){
      history.replaceState(null,'','#'+game.id);toast(pick('Finish the round before switching games.','Terminez la manche avant de changer de jeu.','Termina la ronda antes de cambiar de juego.'));return;
    }
    const destination={
      'fortune-sakura':'./sakura/',
      'golden-stream-crash':'https://goldstream.c4sino.ca/',
      'war-battle-slot':'https://war.c4sino.ca/'
    }[next?.id];
    if(destination){
      const info={
        'fortune-sakura':pick('Fortune Sakura opens its own original cabinet in this site. Its rules, paytable and theoretical return are shown inside that cabinet (returns model in the game); the GRAND/MAJOR/MINOR/MINI bar and club do not apply there. Virtual credits only, 18+ Québec, no active bonus: wagering none, expiry none, cap none.',
          'Fortune Sakura ouvre son propre cabinet original sur ce site. Ses règles, sa paytable et son retour théorique sont affichés dans ce cabinet (modèle de retours du jeu); la barre GRAND/MAJOR/MINOR/MINI et le club ne s’y appliquent pas. Crédits virtuels seulement, 18 ans et plus au Québec, aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun.',
          'Fortune Sakura abre su propio gabinete original en este sitio. Sus reglas, tabla de pagos y retorno teórico se muestran dentro de ese gabinete (modelo de retornos del juego); la barra GRAND/MAJOR/MINOR/MINI y el club no aplican allí. Solo créditos virtuales, 18 años o más en Quebec, sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno.'),
        'golden-stream-crash':pick('Golden Stream is the original external game (goldstream.c4sino.ca), kept as-is and never replaced. Its rules and RTP are those shown on that site and are not verified in this arcade; the GRAND/MAJOR/MINOR/MINI bar and club do not apply there. Check its rules before staking. Virtual credits only, 18+ Québec.',
          'Golden Stream est le jeu externe original (goldstream.c4sino.ca), gardé tel quel et jamais remplacé. Ses règles et son RTP sont ceux affichés sur ce site et ne sont pas vérifiés dans cette arcade; la barre GRAND/MAJOR/MINOR/MINI et le club ne s’y appliquent pas. Lisez ses règles avant de miser. Crédits virtuels seulement, 18 ans et plus au Québec.',
          'Golden Stream es el juego externo original (goldstream.c4sino.ca), conservado tal cual y nunca reemplazado. Sus reglas y RTP son los mostrados en ese sitio y no están verificados en esta arcade; la barra GRAND/MAJOR/MINOR/MINI y el club no aplican allí. Lee sus reglas antes de apostar. Solo créditos virtuales, 18 años o más en Quebec.'),
        'war-battle-slot':pick('WAR is the original external game (war.c4sino.ca), kept as-is and never replaced, with its own GRAND/MAJOR/MINOR/MINI bar and permanent wheel. Its rules and RTP are those shown on that site and are not verified in this arcade. Check its rules before staking. Virtual credits only, 18+ Québec.',
          'WAR est le jeu externe original (war.c4sino.ca), gardé tel quel et jamais remplacé, avec sa propre barre GRAND/MAJOR/MINOR/MINI et sa roue permanente. Ses règles et son RTP sont ceux affichés sur ce site et ne sont pas vérifiés dans cette arcade. Lisez ses règles avant de miser. Crédits virtuels seulement, 18 ans et plus au Québec.',
          'WAR es el juego externo original (war.c4sino.ca), conservado tal cual y nunca reemplazado, con su propia barra GRAND/MAJOR/MINOR/MINI y rueda permanente. Sus reglas y RTP son los mostrados en ese sitio y no están verificados en esta arcade. Lee sus reglas antes de apostar. Solo créditos virtuales, 18 años o más en Quebec.')
      }[next.id];
      const go=button(pick('Continue to ','Continuer vers ','Continuar a ')+next.title,()=>location.replace(destination),true);
      present(next.title+' · '+pick('Before you go','Avant de partir','Antes de salir'),
        para(info),sub(pick('Max win','Gain max','Premio máx.')+' · '+maxWin(next)),go,
        button(pick('Back to games','Retour aux jeux','Volver a los juegos'),()=>{dialog.close();goHome();}));
      dialog.addEventListener('close',()=>{if(location.hash.slice(1)===next.id)goHome();},{once:true});
      return;
    }
    if(dialog.open)dialog.close();if(clubDialog.open)clubDialog.close();player.querySelector('.game-salute')?.remove();hideChips();
    if(!next&&document.body.classList.contains('game-theatre'))focusMode.click();
    if(!game&&next)saveY=scrollY;
    if(dispose)dispose();dispose=null;epoch++;game=next;
    $('table').replaceChildren();$('scene').replaceChildren();
    $('lobby').hidden=!!game;$('player').hidden=!game;document.body.classList.toggle('in-game',!!game);document.dispatchEvent(new CustomEvent('c4:route',{detail:{game:game?game.id:null}}));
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
    $('rtp').textContent=pick('Max win','Gain max','Premio máx.')+' '+maxWin(game);
    const bg=el('div');
    if(game.id==='fortune-sakura')bg.className='sakura-view';else if(game.id==='war-battle-slot')bg.className='war-theatre';
    else A.art(bg,game);
    $('scene').append(bg);
    $('status').textContent=pick('Virtual credits only · No cash value','Crédits virtuels seulement · Aucune valeur monétaire','Solo créditos virtuales · Sin valor monetario');$('net').textContent='—';$('net').className='';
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
  window.C4LobbyAPI={wallet,fmt,pick,signed,select,render,rate,goHome,present,para,sub,button,toast,icon,el,likes,protection,log,rules,game:()=>game,filter:()=>filter};
  updateHUD();route();
  if(!persistent)toast(pick('Browser storage unavailable · Credits last for this visit only','Stockage du navigateur indisponible · Crédits pour cette visite seulement','Almacenamiento del navegador no disponible · Créditos solo para esta visita'));
  else if(wallet.interrupted)toast(pick('Previous round recorded · See Round history for the result.','Manche précédente enregistrée · Voir l’historique des manches pour le résultat.','Ronda anterior registrada · Ver historial de rondas para el resultado.'));
  }
})();
