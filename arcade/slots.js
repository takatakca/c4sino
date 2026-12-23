/* Five independent reels. Rows are sampled independently; only the final
   grid scores. Visual motion and audio never decide a return. */
(() => {
  'use strict';
  const A=window.Arcade, WILD=7, BONUS=8;
  const lang = () => (typeof window !== 'undefined' && window.C4LANG) || 'en';
  const pick = (en, fr, es) => lang() === 'fr' ? fr : lang() === 'es' ? es : en;
  const labels=['Cherries','Bell','Sapphire','Crown','Seven','Blossom','Fan','Thunderbolt','Dragon','Pearl','Swords','Scarab','Rocket','Skull','Dice','Candy','Grapes','Orange','Frost','Lantern','Clover','Mask','Horseshoe','Wild star','Bonus compass'];
  const pay=[[5,15,50],[7,20,65],[9,30,90],[12,40,120],[14,50,180],[18,65,210],[25,100,350]];
  const weights=[15,14,12,10,9,8,5,4,3];
  const paths=['11111','00000','22222','01210','21012','00122','22100','10001','12221','01110','21112','10121','12101','01010','21212','00100','22122','02220','20002','12021','10201','00200','22022','02020','20202'];
  // Each dial has 44 units over eight sectors. Moving value between a
  // frequent award and the peak changes variance but leaves the mean at 5.5.
  // First seven awards are specified in physical order. The last is the peak.
  const dials=[
    [3,6,4,8,2,4,5],   // Sakura
    [1,4,2,8,2,6,4],   // Jungle
    [1,2,3,10,1,3,4],  // Storm
    [2,7,1,9,2,4,6],   // Jester
    [1,5,2,7,1,5,2],   // Vegas
    [3,7,2,7,3,4,7],   // Sevens
    [2,5,3,10,2,3,4],  // WAR
    [1,4,2,6,3,7,2],   // Pharaoh
    [1,3,2,8,1,3,1],   // Pirate
    [1,3,2,10,2,4,1],  // Dragon
    [4,6,3,7,4,6,3],   // Ocean
    [1,3,1,5,2,3,1],   // Space
    [1,4,2,6,1,8,2],   // Wild West
    [4,7,4,6,3,5,5],   // Carnival
    [1,3,1,4,1,8,2],   // Diamond
    [4,6,4,6,4,6,5],   // Fiesta
    [2,8,2,8,1,8,2],   // Lantern
    [1,5,1,10,1,4,2],  // Thunder
    [2,6,2,7,3,5,1],   // Ice
    [1,3,2,8,1,7,3],   // Samurai
    [3,6,2,8,3,6,2],   // Mermaid
    [2,3,1,4,2,8,1],   // Buffalo
    [2,6,1,9,2,3,3],   // Tokyo
    [1,5,1,7,1,3,2],   // Aztec
    [2,6,3,8,2,5,2],   // Crown
    [2,5,1,8,2,5,3],   // Astral
    [3,5,2,9,1,5,3],   // Victory
    [1,2,1,6,1,4,1],   // Lab
    [1,2,1,4,1,3,2],   // Obsidian
    [3,5,1,6,3,4,2],   // Mind
    [2,4,1,7,2,5,2],   // After Hours
    [1,6,2,9,1,6,2],   // Organ
    [1,3,1,5,1,6,2],   // Titan
    [1,2,1,5,2,4,2],   // Ruby
    [2,4,2,8,1,6,2],   // Lion
    [1,2,1,3,1,3,1],   // Vault
    [3,6,2,7,3,4,3]    // Atlantis
  ].map(a=>Object.freeze([...a,44-a.reduce((sum,x)=>sum+x,0)]));
  const legends=[
    [5,6,19,9,8,3],[20,17,16,2,11,3],[1,4,18,7,2,3],[1,0,14,21,4,3],[0,1,14,4,22,2],
    [15,0,16,17,4,2],[10,22,3,8,7,2],[11,1,2,3,8,10],[13,9,22,10,3,2],[19,8,7,6,10,3],
    [9,5,18,11,2,3],[12,2,7,18,4,3],[22,0,14,1,7,4],[15,17,16,5,0,4],[2,18,1,3,14,4],
    [17,16,0,15,20,4],[19,6,5,1,8,3],[7,10,3,18,2,4],[18,9,5,2,21,3],[10,19,6,5,8,3],
    [9,2,5,11,19,3],[22,17,16,1,7,3],[12,19,14,21,5,7],[11,8,10,7,20,2],[3,9,2,10,21,4],
    [18,1,12,9,2,3],[3,20,22,1,14,4],[7,15,17,12,13,2],[13,7,8,10,21,2],[12,18,7,21,15,2],
    [14,16,21,1,4,2],[21,13,9,1,18,3],[10,7,22,3,11,2],[0,2,20,14,22,4],[3,22,11,20,7,4],
    [14,1,22,4,3,2],[9,18,11,8,3,2]
  ];
  const counts=[15,20,10,9,5,10,25,15,20,25,9,10,5,15,25,5,9,20,15,10,20,9,25,15,25,10,20,9,5,15,10,20,25,9,25,25,25];
  const modes=[
    ['Classic','Read lines from the left.'],
    ['Twin paths','Each line splits its stake between the two directions. Both ends can pay.'],
    ['Star charge','A winning run that includes a wild pays 10% extra.'],
    ['Royal pair','A four-symbol run pays 20% extra.'],
    ['Mirror','Read lines from the right.'],
    ['Fifth light','A five-symbol run pays 25% extra.']
  ];
  const modeFor=v=>[0,2,1,3,4,5,0,4,3,2,1,5,0,2,1,3,5,4,1,2,0,5,3,0,4,2,5,4,1,3,0,1,4,2,3,5,2][v];
  const titles=[
    'Petal storm','Temple drums','Storm surge','Fool’s ransom','Midnight lights','Sugar rush',
    'Siege of the citadel','Sun chamber','Captain’s cache','Dragon flight','Pearl dive','Orbital burn',
    'High noon','Candy parade','Diamond seam','Orchard harvest','Lantern festival','Olympus rising',
    'Winter palace','Dawn duel','Coral kingdom','Prairie stampede','Shibuya crossing','Solar eclipse',
    'Royal procession','Star chart','Championship final','Chain reaction','Black moon','Pulse field',
    'Last call','Cathedral bells','Summit climb','Ruby vault','Pride lands','Gold reserve','City of tides'
  ];
  const crests=['Crossed blades','Sun shield','Amphora','Imperial eagle','Sapphire','War elephant','Legion helmet','Wild star','Scatter compass'];
  const rescue=[1,1,12,6,1,5];
  // Each entry is a weighted expectation for a single line, in units of
  // its stake, over 80^5 equiprobable stop combinations. Linearity applies
  // to overlapping lines and to the two equally funded directions.
  const lineEV=[.7291148330688476,.7291148330688476,.7784113516235351,.7721524261474609,.7291148330688476,.7706614669799805];
  function gift(k){return k>=5?12:k===4?8:k===3?5:0;}
  function scatterChance(k){
    let odds=1;
    for(let n=1;n<=k;n++)odds*=((16-n)/n);
    return odds*(3/80)**k*(77/80)**(15-k);
  }
  function theoretical(v){
    const m=modeFor(v);
    let extra=scatterChance(2)/rescue[m],wheel=0;
    for(let n=3;n<=15;n++){
      const chance=scatterChance(n);
      extra+=gift(n)*chance;
      wheel+=chance*dials[v].reduce((a,b)=>a+b)/dials[v].length;
    }
    return lineEV[m]*(1+extra)+wheel+.01+1000*(5/80)**5;
  }
  A.slotRTP=game=>(theoretical(game.variant)*100).toFixed(2)+'%';
  // Stochastic rounding preserves the exact expected award for fractional
  // line bets. One draw only, after adding all returns for the whole round.
  function cents(numerator,denominator,rand){
    return Math.floor(numerator/denominator)+(numerator%denominator&&rand(denominator)<numerator%denominator?1:0);
  }
  function sample(rand){
    let n=rand(80);
    for(let i=0;i<weights.length;i++){n-=weights[i];if(n<0)return i;}
    throw Error('Draw out of range');
  }
  // The variant number comes from the game catalogue. All choices are
  // committed before a paid spin, and all free grids inherit that choice.
  const gamespec=[
    ['ways','Petal paths',5],['spire','Jade totems',2],['stream','Twin currents',3],
    ['mask','Court of masks',2],['trace','Neon boulevard',1],['pair','Jelly twins',3],
    ['siege','Citadel',0],['spire','Sun pillars',3],['trace','Treasure map',2],
    ['spire','Breath of fire',1],['ways','Pearl trails',4],['stream','Orbit shift',5],
    ['trace','Dust trail',2],['ways','Candy links',5],['mask','Hidden facets',3],
    ['pair','Orchard basket',2],['stream','Festival lights',2],['spire','Thunder columns',2],
    ['pair','Ice reflections',3],['trace','Blade cut',1],['ways','Coral lanes',3],
    ['spire','Stampede',3],['stream','Metro loop',4],['mask','Sun glyphs',1],
    ['pair','Twin crowns',2],['ways','Star routes',4],['trace','Cup run',3],
    ['mask','Unstable elements',3],['spire','Claw marks',1],['stream','Synapse',5],
    ['trace','Night route',1],['pair','Echo chords',3],['stream','Climb',3],
    ['mask','Vault tumblers',2],['spire','Royal guards',2],['trace','Safe code',2],
    ['ways','Lost channels',5]
  ];
  const specText={
    ways:pick('Choose how many reels to open. Open reels use all three rows. Other reels use the middle row. Each complete five-cell route receives an equal slice of the stake. A short run can pay on several routes that share the same start.',
      'Choisissez combien de rouleaux ouvrir. Les rouleaux ouverts utilisent les trois rangées. Les autres utilisent la rangée du milieu. Chaque route complète de cinq cases reçoit une part égale de la mise. Une courte série peut payer sur plusieurs routes partageant le même départ.',
      'Elige cuántos carretes abrir. Los carretes abiertos usan las tres filas. Los demás usan la fila central. Cada ruta completa de cinco casillas recibe una parte igual de la apuesta. Una serie corta puede pagar en varias rutas con el mismo inicio.'),
    spire:pick('Choose the first linked reel. The highlighted columns wrap around the grid. All regular symbols on a linked reel share one draw, including wilds. Scatters remain separate. A complete stack can win on several lines.',
      'Choisissez le premier rouleau lié. Les colonnes surlignées bouclent autour de la grille. Tous les symboles réguliers d’un rouleau lié partagent un tirage, wilds inclus. Les scatters restent séparés. Une pile complète peut gagner sur plusieurs lignes.',
      'Elige el primer carrete vinculado. Las columnas resaltadas rodean la cuadrícula. Todos los símbolos regulares de un carrete vinculado comparten un sorteo, incluidos los wild. Los scatter quedan separados. Una pila completa puede ganar en varias líneas.'),
    trace:pick('Choose one row on each reel to draw your own payline. The highlighted path and any offset copies shown share your line stake equally. Row offsets wrap at the bottom. Five natural heroes across the middle can still win the pot.',
      'Choisissez une rangée par rouleau pour tracer votre ligne de paiement. Le chemin surligné et ses copies décalées affichées partagent votre mise de ligne à parts égales. Les décalages bouclent en bas. Cinq héros naturels au milieu peuvent encore gagner le pot.',
      'Elige una fila por carrete para trazar tu línea de pago. El camino resaltado y sus copias desplazadas mostradas comparten tu apuesta de línea en partes iguales. Los desplazamientos rodean por abajo. Cinco héroes naturales en el centro aún pueden ganar el bote.'),
    stream:pick('Choose the shift. Each new grid moves the active paths up or down one row, wrapping at the edge. Hold keeps the current set. The next spin starts where the previous one ended.',
      'Choisissez le décalage. Chaque nouvelle grille déplace les chemins actifs d’une rangée vers le haut ou le bas, en bouclant au bord. Hold garde l’ensemble actuel. Le prochain spin part où le précédent s’est arrêté.',
      'Elige el desplazamiento. Cada nueva cuadrícula mueve los caminos activos una fila arriba o abajo, rodeando el borde. Hold conserva el conjunto actual. El siguiente giro empieza donde terminó el anterior.'),
    pair:pick('Select two rows to pair on the highlighted reels. A linked pair shares a regular symbol or wild. The remaining row stays independent, and scatter positions never move.',
      'Sélectionnez deux rangées à jumeler sur les rouleaux surlignés. Une paire liée partage un symbole régulier ou un wild. La rangée restante reste indépendante et les scatters ne bougent jamais.',
      'Selecciona dos filas para emparejar en los carretes resaltados. Un par vinculado comparte un símbolo regular o un wild. La fila restante queda independiente y los scatter nunca se mueven.'),
    mask:pick('Select a seal. On a sealed reel, two or three concealed positions share one regular symbol or wild. Scatters are never concealed. The other cells draw separately.',
      'Sélectionnez un sceau. Sur un rouleau scellé, deux ou trois positions cachées partagent un symbole régulier ou un wild. Les scatters ne sont jamais cachés. Les autres cases tirent séparément.',
      'Selecciona un sello. En un carrete sellado, dos o tres posiciones ocultas comparten un símbolo regular o un wild. Los scatter nunca se ocultan. Las demás casillas se sortean por separado.')
  };
  const modeText=[
    pick('Read lines from the left.','Lisez les lignes depuis la gauche.','Lee las líneas desde la izquierda.'),
    pick('Each line splits its stake between the two directions. Both ends can pay.','Chaque ligne divise sa mise entre les deux directions. Les deux bouts peuvent payer.','Cada línea divide su apuesta entre las dos direcciones. Ambos extremos pueden pagar.'),
    pick('A winning run that includes a wild pays 10% extra.','Une série gagnante incluant un wild paie 10 % de plus.','Una serie ganadora con un wild paga 10 % extra.'),
    pick('A four-symbol run pays 20% extra.','Une série de quatre symboles paie 20 % de plus.','Una serie de cuatro símbolos paga 20 % extra.'),
    pick('Read lines from the right.','Lisez les lignes depuis la droite.','Lee las líneas desde la derecha.'),
    pick('A five-symbol run pays 25% extra.','Une série de cinq symboles paie 25 % de plus.','Una serie de cinco símbolos paga 25 % extra.')
  ];
  const fullPaths=Array.from({length:6},(_,n)=>Array.from({length:3**n},(_,i)=>i.toString(3).padStart(n,'0').padEnd(5,'1')));
  const movePath=(path,n)=>[...path].map(x=>(Number(x)+n+3)%3).join('');
  function optionsFor(v){
    const [kind,name,size]=gamespec[v];
    return {kind,name,size,on:false,offset:0,step:1,open:size,route:[1,1,1,1,1],pair:0}; // default OFF: standard layout = displayed paytable
  }
  function playLines(v,f){
    const standard=paths.slice(0,counts[v]);
    if(!f?.on)return standard;
    switch(f.kind){
      case 'trace':return Array.from({length:f.size},(_,i)=>movePath(f.route.join(''),i));
      case 'ways':return fullPaths[f.open];
      case 'stream':return standard.map(p=>movePath(p,f.offset));
      default:return standard;
    }
  }
  function connected(f,i){
    if(!f?.on||!['spire','mask','pair'].includes(f.kind))return [];
    if((5+i-f.offset)%5>=f.size)return [];
    return f.kind==='pair'||(f.kind==='mask'&&f.pair!==2)?[[0,1],[1,2],[0,2]][f.pair]:[0,1,2];
  }
  function regular(rand){
    let needle=rand(77);
    for(let i=0;i<BONUS;i++){needle-=weights[i];if(needle<0)return i;}
    throw Error('Regular stop is outside the strip.');
  }
  function pattern(v,f,rand){
    const board=[],seals=[];
    for(let x=0;x<5;x++){
      const rows=connected(f,x),shared=rows.length?regular(rand):null;
      const strip=[];
      for(let y=0;y<3;y++){
        if(!rows.includes(y)){strip.push(sample(rand));continue;}
        // The scatter is sampled separately in every cell. Each line uses
        // exactly one cell per column, so its five stops remain independent.
        const code=rand(80)<3?BONUS:shared;
        strip.push(code);
        if(code!==BONUS)seals.push(3*x+y);
      }
      board.push(strip);
    }
    const routes=playLines(v,f);
    const r={board,seals,lines:routes.length,shift:f?.offset||0,...score(board,v,routes)};
    if(f?.on&&f.kind==='stream')f.offset=(3+f.offset+f.step)%3;
    return r;
  }
  function controlPanel(ctx,f,reels,updateTitle){
    const {game,button,sound}=ctx;
    const v=game.variant,box=elem('feature-panel'),menu=elem('feature-menu'),custom=elem('feature-control'),caption=elem('feature-brief');
    const radios=[];
    const toggle=button('',()=>{f.on=!f.on;refresh();sound('click');});
    const options=elem('feature-picks');
    function pick(host,title,key,value,label){
      const b=button(title,()=>{f[key]=value;sound('tick');refresh();});
      if(label)b.setAttribute('aria-label',label);
      radios.push([b,()=>f[key]===value]);host.append(b);return b;
    }
    menu.append(toggle,options);
    box.append(menu,custom,caption);
    if(f.kind==='ways'){
      for(let n=2;n<=5;n++)pick(options,String(3**n),'open',n,3**n+' routes');
    }else if(f.kind==='trace'){
      const chart=elem('route-chart'),stops=[];
      function mark(x,y){f.route[x]=y;sound('pin',x+y);refresh();}
      for(let y=0;y<3;y++)for(let x=0;x<5;x++){
        const b=button('',()=>mark(x,y));
        b.setAttribute('aria-label','Reel '+(x+1)+' row '+(y+1));b.dataset.col=x;b.dataset.row=y;
        radios.push([b,()=>f.route[x]===y]);stops.push([b,x,y]);chart.append(b);
      }
      let dragging=false;
      function touch(e){
        const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-col]');
        if(!b||!chart.contains(b))return;
        const x=Number(b.dataset.col),y=Number(b.dataset.row);
        if(f.route[x]!==y)mark(x,y);
      }
      chart.onpointerdown=e=>{dragging=true;chart.setPointerCapture(e.pointerId);touch(e);};
      chart.onpointermove=e=>{if(dragging)touch(e);};
      chart.onpointerup=chart.onpointercancel=chart.onlostpointercapture=()=>dragging=false;
      const clear=button('Centre',()=>{f.route.fill(1);refresh();});
      const swap=button('Flip',()=>{f.route=f.route.map(x=>2-x);refresh();});
      options.append(clear,swap);custom.append(chart);
      f.redraw=()=>{for(const [b,x,y] of stops)b.classList.toggle('extra',playLines(v,f).slice(1).some(p=>+p[x]===y));};
    }else if(f.kind==='spire'){
      for(let i=0;i<5;i++)pick(options,String(i+1),'offset',i,'Stack from reel '+(i+1));
    }else if(f.kind==='stream'){
      for(const [name,n] of [['Up',-1],['Hold',0],['Down',1]])pick(options,name,'step',n);
    }else{
      (f.kind==='mask'?['High','Low','Full']:['High','Low','Outer']).forEach((name,i)=>pick(options,name,'pair',i));
      options.append(button('Shift',()=>{f.offset=(f.offset+1)%5;refresh();sound('tick');}));
    }
    function refresh(){
      toggle.textContent=f.name+(f.on?' ✓':' +');
      toggle.setAttribute('aria-pressed',String(f.on));
      for(const [b,chosen] of radios)b.setAttribute('aria-pressed',String(chosen()));
      options.hidden=custom.hidden=!f.on;
      f.redraw?.();
      const lines=playLines(v,f).length;
      const unit=(ctx.stake()/lines).toLocaleString('en-CA',{maximumFractionDigits:4});
      updateTitle(lines);
      const spans=[];
      reels.forEach((el,x)=>{
        const rows=connected(f,x);
        el.classList.toggle('feature-band',rows.length>0);
        if(rows.length)spans.push(x+1);
        el.classList.toggle('feature-open',f.on&&f.kind==='ways'&&x<f.open);
        el.dataset.linked=rows.join('');
      });
      let detail={
        ways:f.open+' open reels · '+lines+' paths',
        trace:'Draw a row on each reel · '+lines+(lines===1?' path':' paths'),
        spire:'Full stacks · Reels '+spans.join(' · '),
        stream:'Next row shift '+['0','+1','−1'][f.offset]+' · '+lines+' paths',
        pair:'Linked rows · Reels '+spans.join(' · '),
        mask:'Sealed symbols · Reels '+spans.join(' · ')
      }[f.kind];
      if(!f.on)detail='Standard · '+lines+' fixed paths';
      caption.textContent=detail+' · '+unit+' per path';
    }
    refresh();
    return {box,refresh,lock(value){box.inert=value;box.classList.toggle('frozen',value);}};
  }
  function score(grid,v,routes=paths.slice(0,counts[v])){
    const lines=routes.length,mode=modeFor(v),wins=[];
    let payUnits=0;
    routes.forEach((path,index)=>{
      for(const reverse of mode===1?[false,true]:[mode===4]){
        let symbol=null,wild=false;
        const cells=[];
        for(let i=0;i<5;i++){
          const col=reverse?4-i:i,row=Number(path[col]),code=grid[col][row];
          if(code===BONUS)break;
          if(code===WILD)wild=true;
          else if(symbol===null)symbol=code;
          else if(code!==symbol)break;
          cells.push(col*3+row);
        }
        if(cells.length<3)continue;
        const run=cells.length;
        const boost=mode===2&&wild?1.1:mode===3&&run===4?1.2:mode===5&&run===5?1.25:1;
        const units=pay[symbol??6][run-3]*boost/(mode===1?2:1);
        wins.push({cells,index,units,reverse});payUnits+=units;
      }
    });
    const scatters=grid.flat().filter(x=>x===BONUS).length;
    return {wins,multiplier:payUnits/lines,units:Math.round(payUnits*20),scatters,bonus:scatters>=3,
      jackpot:grid.every(col=>col[1]===6)};
  }
  function elem(cls,txt,tag='div'){
    const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e;
  }
  function picture(code,game){
    const e=elem('relic');
    if(game.variant===0){
      const name=['Sakura','Silk fan','Lantern','Pearl','Jade dragon','Crown','Fox mask','Wild star','Scatter compass'][code];
      e.classList.add('sakura-gem');e.style.backgroundPosition=(code%3)*50+'% '+Math.floor(code/3)*50+'%';
      e.setAttribute('role','img');e.setAttribute('aria-label',name);e.title=name;return e;
    }
    if(game.variant===6){
      e.classList.add('legion');
      e.style.backgroundPosition=(code%3)*50+'% '+Math.floor(code/3)*50+'%';
      e.setAttribute('role','img');e.setAttribute('aria-label',crests[code]);e.title=crests[code];return e;
    }
    if(code===6){A.art(e,game);e.classList.add('portrait');}
    else{
      const i=code<6?legends[game.variant][code]:code===WILD?23:24;
      e.style.backgroundPosition=(i%5)*25+'% '+Math.floor(i/5)*25+'%';
    }
    const name=code===6?'Hero':code===WILD?'Wild star':code===BONUS?'Bonus compass':labels[legends[game.variant][code]];
    e.setAttribute('role','img');e.setAttribute('aria-label',name);e.title=name;
    return e;
  }
  function drawRound(v,stake,previous,fast,rand,tactic=0,feature=null){
    const detail=()=>pattern(v,feature,rand);
    const base=detail(),m=modeFor(v);
    const prizes=dials[v],bonus=base.bonus?rand(prizes.length):-1;
    const rescueSpin=base.scatters===2&&(rescue[m]===1||rand(rescue[m])===0);
    // Guard has one respin, Flank attacks two gates, Siege attacks one.
    // All three formations average exactly one extra grid on two compasses.
    const assault=v===6&&rescueSpin ? {tactic,open:rand(6)} : null;
    if(assault){
      assault.targets=[6,3,1][tactic];
      assault.turns=assault.open<assault.targets ? 6/assault.targets : 0;
    }
    const entitlement=assault?assault.turns:rescueSpin?1:gift(base.scatters);
    const n=fast&&base.bonus?Math.floor(entitlement/2):entitlement;
    const free=Array.from({length:n},detail);
    const pot=previous+1; // hundredths of one full stake, one pot per title and stake
    const divisor=20*base.lines*Math.max(n,1);
    const units=base.units*Math.max(n,1)+free.reduce((sum,r)=>sum+r.units,0)*entitlement;
    const lineCents=cents(stake*100*units,divisor,rand);
    const gross=lineCents+stake*((base.jackpot?pot:0)+100*(prizes[bonus]||0));
    const paying=base.wins.length+free.reduce((sum,r)=>sum+r.wins.length,0);
    const summary=[paying?paying+' paying '+(paying===1?'path':'paths'):'No line match'];
    if(assault)summary.push(['Guard','Flank','Siege'][tactic]+' · '+(assault.turns?'breach':'repelled'));
    if(base.bonus)summary.push('Wheel '+prizes[bonus]+'×');
    if(n)summary.push(n===1?'Respin':n+' free spins at '+entitlement/n+'×');
    if(base.jackpot)summary.push('Progressive '+(stake*pot/100).toLocaleString('en-CA'));
    return {base,bonus,free,entitlement,assault,stake,paid:gross/100,pot:base.jackpot?100000:pot,summary:summary.join(' · ')};
  }
  A.slotRules=({variant:v})=>{
    const L=counts[v], rescueN=rescue[modeFor(v)], dial=dials[v].map(n=>n+'×').join(', '),
      buyRtp=((5.5+10*lineEV[modeFor(v)])*100/14).toFixed(2), hero=v===6;
    const head=v===6?'':gamespec[v][1]+' · '+specText[gamespec[v][0]]+pick(' This feature is OFF by default: standard play matches the paytable below. Switch it on only if you want it. Each setting has the same theoretical return.',
      ' Cette fonction est DÉSACTIVÉE par défaut : le jeu standard correspond à la paytable ci-dessous. Activez-la seulement si vous la voulez. Chaque réglage a le même retour théorique.',
      ' Esta función está DESACTIVADA por defecto: el juego estándar coincide con la tabla de pagos de abajo. Actívala solo si la quieres. Cada ajuste tiene el mismo retorno teórico.')+'\n\n';
    return head+
    pick('Standard play divides the stake equally over '+L+' lines. '+modeText[modeFor(v)]+' The longest run of three or more matching symbols at the start of a line pays. The wild star stands for any regular symbol. All-star runs use the highest row by value. Line wins add together.',
      'Le jeu standard divise la mise également sur '+L+' lignes. '+modeText[modeFor(v)]+' La plus longue série de trois symboles identiques ou plus au début d’une ligne paie. L’étoile wild remplace tout symbole régulier. Les séries tout-étoile utilisent la rangée de plus grande valeur. Les gains de ligne s’additionnent.',
      'El juego estándar divide la apuesta en partes iguales entre '+L+' líneas. '+modeText[modeFor(v)]+' La serie más larga de tres o más símbolos iguales al inicio de una línea paga. La estrella wild sustituye cualquier símbolo regular. Las series todo-estrella usan la fila de mayor valor. Las ganancias de línea se suman.')+'\n\n'+
    pick('Exactly two scatter compasses '+(hero?'launch a raid. Choose a formation before spinning. One of six gates opens uniformly. Guard covers all six for one respin. Flank covers I–III for two respins. Siege covers I for six respins. A missed gate gives no respins. Each formation has the same average return.':rescueN===1?'give one free respin.':'give a 1 in '+rescueN+' chance of one free respin.')+' Three, four or five or more compasses give 5, 8 or 12 free spins and one bonus wheel. The eight equally likely '+titles[v]+' sectors pay '+dial+' the full stake.',
      'Exactement deux boussoles scatter '+(hero?'lancent un raid. Choisissez une formation avant de spinner. Une des six portes s’ouvre uniformément. Garde couvre les six pour un respin. Flanc couvre I–III pour deux respins. Siège couvre I pour six respins. Une porte manquée ne donne aucun respin. Chaque formation a le même retour moyen.':rescueN===1?'donnent un respin gratuit.':'donnent une chance sur '+rescueN+' d’un respin gratuit.')+' Trois, quatre ou cinq boussoles ou plus donnent 5, 8 ou 12 parties gratuites et une roue bonus. Les huit secteurs équiprobables '+titles[v]+' paient '+dial+' la mise complète.',
      'Exactamente dos brújulas scatter '+(hero?'lanzan una incursión. Elige una formación antes de girar. Una de seis puertas se abre uniformemente. Guardia cubre las seis por un respin. Flanco cubre I–III por dos respins. Asedio cubre I por seis respins. Una puerta fallada no da respins. Cada formación tiene el mismo retorno medio.':rescueN===1?'dan un respin gratis.':'dan una probabilidad de 1 en '+rescueN+' de un respin gratis.')+' Tres, cuatro o cinco o más brújulas dan 5, 8 o 12 giros gratis y una rueda bonus. Los ocho sectores equiprobables '+titles[v]+' pagan '+dial+' la apuesta completa.')+'\n\n'+
    pick('Choose Classic for standard free spins, or Power before spinning for 2 at 2.5×, 4 at 2× or 6 at 2×. The two modes have equal theoretical return. Free spins and respins use the original stake, cost nothing and pay lines only. No retriggers.',
      'Choisissez Classic pour les parties gratuites standard, ou Power avant de spinner pour 2 à 2,5×, 4 à 2× ou 6 à 2×. Les deux modes ont un retour théorique égal. Parties gratuites et respins utilisent la mise originale, ne coûtent rien et paient les lignes seulement. Aucun redéclenchement.',
      'Elige Classic para giros gratis estándar, o Power antes de girar para 2 a 2,5×, 4 a 2× o 6 a 2×. Ambos modos tienen igual retorno teórico. Giros gratis y respins usan la apuesta original, no cuestan nada y pagan solo líneas. Sin reactivaciones.')+'\n\n'+
    pick('On a paid spin five natural '+(hero?'legion helmets':'hero portraits')+' on the middle row also win the progressive. Each title and stake has its own pot. It starts at 1,000 times the stake and grows by 1% of each paid stake before settlement. Long-run RTP includes growth and the starting award. Probability on a paid spin: (5/80)^5 = 1 in 1,048,576. This pot is local to this browser and this title/stake; it is not shared with other players. There is no cap on this pot. Free spins and respins neither contribute nor win it. Buy bonus excludes it.',
      'Sur un spin payé, cinq '+(hero?'casques de légion':'portraits de héros')+' naturels sur la rangée du milieu gagnent aussi le progressif. Chaque titre et mise a son propre pot. Il commence à 1 000 fois la mise et grandit de 1 % de chaque mise payée avant règlement. Le RTP à long terme inclut la croissance et le prix de départ. Probabilité par spin payé : (5/80)^5 = 1 sur 1 048 576. Ce pot est local à ce navigateur et à ce titre/mise; il n’est pas partagé avec d’autres joueurs. Aucun plafond sur ce pot. Parties gratuites et respins n’y contribuent pas et ne le gagnent pas. Acheter le bonus l’exclut.',
      'En un giro pagado, cinco '+(hero?'cascos de legión':'retratos de héroe')+' naturales en la fila central también ganan el progresivo. Cada título y apuesta tiene su propio bote. Empieza en 1.000 veces la apuesta y crece 1 % de cada apuesta pagada antes de liquidar. El RTP a largo plazo incluye el crecimiento y el premio inicial. Probabilidad por giro pagado: (5/80)^5 = 1 en 1.048.576. Este bote es local a este navegador y a este título/apuesta; no se comparte con otros jugadores. Sin tope. Giros gratis y respins no contribuyen ni lo ganan. Comprar el bonus lo excluye.')+'\n\n'+
    pick('Each cell has the same chances as a draw from 80 stops. Linked cells can share a regular symbol. Different reels always draw separately. Four are wild stars and three are scatter compasses. The table shows regular stops and base line multipliers. Double chance buys two regular spins at two stakes. Both are credited. Buy bonus spends 14 stakes in free credits to play the wheel and ten free spins, or five at 2× in Power mode. Its RTP is '+buyRtp+'%. This option excludes the progressive.',
      'Chaque case a les mêmes chances qu’un tirage parmi 80 arrêts. Les cases liées peuvent partager un symbole régulier. Les rouleaux différents tirent toujours séparément. Quatre sont des étoiles wild et trois des boussoles scatter. Le tableau montre les arrêts réguliers et les multiplicateurs de ligne de base. Double chance achète deux spins réguliers à deux mises. Les deux sont crédités. Acheter le bonus dépense 14 mises en crédits gratuits pour jouer la roue et dix parties gratuites, ou cinq à 2× en mode Power. Son RTP est de '+buyRtp+' %. Cette option exclut le progressif.',
      'Cada casilla tiene las mismas probabilidades que un sorteo de 80 paradas. Las casillas vinculadas pueden compartir un símbolo regular. Los carretes distintos siempre se sortean por separado. Cuatro son estrellas wild y tres brújulas scatter. La tabla muestra paradas regulares y multiplicadores de línea base. Doble oportunidad compra dos giros regulares por dos apuestas. Ambos se acreditan. Comprar el bonus gasta 14 apuestas en créditos gratis para jugar la rueda y diez giros gratis, o cinco a 2× en modo Power. Su RTP es '+buyRtp+' %. Esta opción excluye el progresivo.')+'\n\n'+
    pick('Paytable units: line multipliers (×3/×4/×5) are per line bet, and the line bet is your total stake divided by the number of active lines/paths shown in the cabinet. Example: stake 10 on 20 lines = 0.50 per line, so a 350× line pays 175 credits, not 3,500. Bonus wheel sectors and the progressive are per total stake.',
      'Unités de la paytable : les multiplicateurs de ligne (×3/×4/×5) sont par mise de ligne, et la mise de ligne est votre mise totale divisée par le nombre de lignes/chemins actifs affichés dans le cabinet. Exemple : mise 10 sur 20 lignes = 0,50 par ligne, donc une ligne 350× paie 175 crédits, pas 3 500. Les secteurs de la roue bonus et le progressif sont par mise totale.',
      'Unidades de la tabla: los multiplicadores de línea (×3/×4/×5) son por apuesta de línea, y la apuesta de línea es tu apuesta total dividida entre el número de líneas/caminos activos mostrados en el gabinete. Ejemplo: apuesta 10 en 20 líneas = 0,50 por línea, así una línea 350× paga 175 créditos, no 3.500. Los sectores de la rueda bonus y el progresivo son por apuesta total.')+'\n\n'+
    pick('A fractional hundredth is rounded up with probability equal to the remaining fraction. The round is resolved once, before animation.',
      'Un centième fractionnaire est arrondi vers le haut avec une probabilité égale à la fraction restante. La manche est résolue une fois, avant l’animation.',
      'Una centésima fraccionaria se redondea hacia arriba con probabilidad igual a la fracción restante. La ronda se resuelve una vez, antes de la animación.')+'\n\n'+
    pick('Essential rules: 3+ scatters give free spins and the bonus wheel; 2 scatters may give a respin. Wild substitutes for regular symbols. Max win: no cap (progressive pot uncapped). No active bonus: wagering none, expiry none, cap none. Virtual credits only, 18+ Québec.',
      'Règles essentielles : 3+ scatters donnent parties gratuites et roue bonus; 2 scatters peuvent donner un respin. Le wild remplace les symboles réguliers. Gain max : aucun plafond (pot progressif sans plafond). Probabilité du pot : 1 sur 1 048 576 par spin payé, pot local à ce navigateur, non partagé. Aucun bonus actif : exigence de mise aucune, expiration aucune, plafond aucun. Crédits virtuels seulement, 18 ans et plus au Québec.',
      'Reglas esenciales: 3+ scatters dan giros gratis y rueda bonus; 2 scatters pueden dar un respin. El wild sustituye símbolos regulares. Premio máx.: sin tope (bote progresivo sin tope). Probabilidad del bote: 1 en 1.048.576 por giro pagado, bote local en este navegador, no compartido. Sin bono activo: requisito de apuesta ninguno, caducidad ninguna, tope ninguno. Solo créditos virtuales, 18 años o más en Quebec.');
  };
  A.paytable=game=>{
    const box=elem('slot-info'),grid=elem('slot-pays');
    box.append(elem('path-key',pick('Line pays are per line bet (total stake ÷ lines). Wheel pays are per total stake.',
      'Les gains de ligne sont par mise de ligne (mise totale ÷ lignes). La roue paie par mise totale.',
      'Los premios de línea son por apuesta de línea (apuesta total ÷ líneas). La rueda paga por apuesta total.'),'p'));
    [pick('Symbol','Symbole','Símbolo'),pick('Stops','Arrêts','Paradas'),'×3 / '+pick('line','ligne','línea'),'×4 / '+pick('line','ligne','línea'),'×5 / '+pick('line','ligne','línea')].forEach(s=>grid.append(elem('',s)));
    pay.forEach((row,i)=>{
      grid.append(picture(i,game),elem('',weights[i]));
      row.forEach(n=>grid.append(elem('',n+'×')));
    });
    const specials=elem('special-key');
    specials.append(picture(WILD,game),elem('','Wild · 4 '+pick('stops','arrêts','paradas')),picture(BONUS,game),elem('','Scatter · 3 '+pick('stops','arrêts','paradas')));
    const dial=elem('cab-prizes');
    const values=dials[game.variant];
    values.forEach((n,i)=>dial.append(elem(i===7?'peak':'',n+'×')));
    box.append(grid,specials,elem('path-key',titles[game.variant]+' · '+pick('Wheel (× total stake)','Roue (× mise totale)','Rueda (× apuesta total)'),'h3'),dial,elem('path-key',pick('Standard winning paths','Chemins gagnants standard','Caminos ganadores estándar'),'h3'));
    const key=elem('path-mini');
    paths.slice(0,counts[game.variant]).forEach((path,i)=>{
      const tile=elem('path-sample');tile.title='Line '+(i+1);
      for(let r=0;r<3;r++)for(let c=0;c<5;c++)tile.append(elem(+path[c]===r?'used':''));
      key.append(tile);
    });
    box.append(key);return box;
  };
  // Scenery uses a separate deterministic stream. Only the ledger RNG can
  // influence a spin. One canvas per open title, stopped when off screen.
  const weather=[
    'sakura','forest','lightning','confetti','strip','candy','embers','dust','galleon','fire','reef','warp',
    'desert','confetti','prism','leaves','lantern','lightning','snow','sakura','reef','dust','strip','solar',
    'prism','stars','confetti','plasma','fire','plasma','strip','stars','snow','prism','desert','solar','reef'
  ];
  function atmosphere(scene,g,motion){
    const v=g.variant,sky=weather[v],accent=g.accent;
    const canvas=elem('slot-atmosphere',null,'canvas');
    const backdrop=scene.firstElementChild;
    scene.dataset.sky=sky;
    if(v!==6&&v!==0){
      const portrait=backdrop.cloneNode(false);
      portrait.classList.add('wing');scene.append(portrait);
    }
    scene.append(canvas);
    const ctx=canvas.getContext('2d',{alpha:true});
    let seed=(v+103)*98563;
    function noise(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;}
    const is=(...names)=>names.includes(sky);
    const falls=is('sakura','snow','forest','leaves','confetti','candy','strip','lightning');
    const glow=is('fire','embers','desert','dust','solar','lantern');
    const stars=is('stars','warp','prism');
    const specks=Array.from({length:75},()=>({x:noise(),y:noise(),r:noise(),phase:noise()*6.283,speed:.45+noise()*.8}));
    const paths=Array.from({length:4},()=>Array.from({length:18},()=>noise()-.5));
    const sparks=[];
    let w,h,animation,last=0,running=true,time=0,observer;
    function dot(x,y,r,color,alpha){
      ctx.fillStyle=color;ctx.globalAlpha=alpha;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    function beam(x,y,size,color,opacity){
      const light=ctx.createRadialGradient(x,y,0,x,y,size);
      light.addColorStop(0,color);light.addColorStop(1,color+'00');
      ctx.fillStyle=light;ctx.globalAlpha=opacity;
      ctx.fillRect(x-size,y-size,2*size,2*size);
    }
    function render(t){
      ctx.clearRect(0,0,w,h);ctx.globalCompositeOperation='lighter';
      const hue=glow?'#ff9c37':accent;
      const swell=.85+.15*Math.sin(t*.84);
      beam(w*.15,h*.73,w*.26,hue,.14*swell);
      beam(w*.87,h*.22,w*.27,accent,.17*(2-swell));
      if(is('reef','galleon','forest','plasma','solar')){
        for(let i=0;i<8;i++){
          const x=.06+.12*i+.035*Math.sin(t*.35+i);
          ctx.beginPath();ctx.moveTo(w*x,-2);ctx.lineTo(w*(x+.072),-2);
          ctx.lineTo(w*(x-.112),h);ctx.lineTo(w*(x-.32),h);ctx.closePath();
          const gradient=ctx.createLinearGradient(w*x,0,w*(x-.12),h);
          gradient.addColorStop(0,accent);gradient.addColorStop(1,accent+'00');
          ctx.globalAlpha=.07+.025*Math.sin(i+t);ctx.fillStyle=gradient;ctx.fill();
        }
      }
      if(is('lightning','plasma')&&t%7<.42){
        const n=Math.floor(t/7)%paths.length;
        ctx.save();ctx.globalAlpha=.55*(1-t%7/.42);ctx.strokeStyle='#e4fdff';ctx.shadowColor=accent;
        ctx.shadowBlur=16;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo((n%2?.86:.14)*w,0);
        paths[n].forEach((d,i)=>ctx.lineTo((n%2?.86:.14)*w+d*85,h*(i+1)/20));ctx.stroke();ctx.restore();
      }
      for(const s of specks){
        const size=1+3.8*s.r;
        const a=t*s.speed+s.phase;
        let x=w*s.x+Math.sin(a*.72)*22;
        let y=(s.y+t*s.speed*(falls?.093:-.072))%1;
        y=(y<0?1+y:y)*h;
        const opacity=(.25+.48*s.r)*(.74+.26*Math.sin(a*1.7));
        if(stars){
          const z=sky==='warp'?(.05+((t*.125+s.y)%1)**2)*1.3:1;
          y=h*(.44+(s.y-.44)*z);x=w*(.5+(s.x-.5)*z);
          ctx.save();ctx.translate(x,y);ctx.rotate(sky==='prism'?a:0);
          ctx.strokeStyle=accent;ctx.lineWidth=1;ctx.globalAlpha=opacity;
          ctx.beginPath();ctx.moveTo(-size,0);ctx.lineTo(size,0);ctx.moveTo(0,-size);ctx.lineTo(0,size);ctx.stroke();ctx.restore();
          dot(x,y,.85,'#fff8ec',opacity);continue;
        }
        if(is('sakura','leaves','forest','confetti','candy')){
          ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1,.6+.35*Math.cos(a*2));
          ctx.globalAlpha=opacity;ctx.fillStyle=s.r<.27?'#ffe697':accent;
          if(is('confetti','candy'))ctx.fillRect(-size,-.55*size,size*2,size*1.1);
          else{
            ctx.beginPath();ctx.moveTo(-size,0);ctx.bezierCurveTo(-size,-size*1.6,size*.82,-size,size*1.6,0);
            ctx.bezierCurveTo(.5*size,1.2*size,-size,size,-size,0);ctx.fill();
          }
          ctx.restore();continue;
        }
        if(is('reef','galleon')){
          ctx.strokeStyle='#c5fcff';ctx.globalAlpha=.48*opacity;ctx.lineWidth=.8;
          ctx.beginPath();ctx.arc(x,y,size*1.5,0,Math.PI*2);ctx.stroke();dot(x-size*.75,y-size*.8,.8,'#f1ffff',opacity);
        }else if(is('strip','lightning')){
          ctx.globalAlpha=opacity*.55;ctx.fillStyle=s.r>.4?accent:'#fb84ff';ctx.fillRect(x,y,1.1,2+size*5);
        }else if(sky==='lantern'&&s.r>.69){
          beam(x,y,size*4,'#ff7133',opacity*.48);
          ctx.fillStyle='#ffb04c';ctx.globalAlpha=opacity;ctx.fillRect(x-size*.72,y-size,size*1.44,size*2);
          ctx.fillStyle='#fff3c9';ctx.fillRect(x-size*.38,y+size*.72,size*.76,size*.28);
        }else{
          const col=glow?'#ff9333':'#e5fbff';
          if(s.r>.72)beam(x,y,size*2.4,col,.24*opacity);
          dot(x,y,size*.39,col,opacity);
        }
      }
      for(let k=sparks.length-1;k>=0;k--){
        const s=sparks[k],u=t-s.t;
        if(u>1.5){sparks.splice(k,1);continue;}
        const x=s.x+s.vx*u,y=s.y+s.vy*u+320*u*u;
        beam(x,y,8,'#ffb83d',.6*(1-u/1.5));dot(x,y,1.8,'#fff7aa',1-u/1.5);
      }
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    }
    function resize(){
      w=scene.clientWidth;h=scene.clientHeight;
      const d=Math.min(devicePixelRatio||1,1.5,1500/Math.max(1,w));
      canvas.width=Math.max(1,Math.round(w*d));canvas.height=Math.max(1,Math.round(h*d));
      ctx.setTransform(d,0,0,d,0,0);if(w&&h)render(time);
    }
    function tick(now){
      if(!running)return;
      if(now-last>=32){time+=Math.min(.065,(now-last)/1000);last=now;render(time);}
      animation=requestAnimationFrame(tick);
    }
    resize();
    const ro=new ResizeObserver(resize);ro.observe(scene);
    if(motion){
      observer=new IntersectionObserver(([entry])=>{
        running=entry.isIntersecting;
        cancelAnimationFrame(animation);if(running)animation=requestAnimationFrame(tick);
      });
      observer.observe(scene);
    }
    return {
      burst(count){
        if(!motion)return;
        for(let k=0;k<count;k++)sparks.push({t:time,x:w*(k%2?.81:.19),y:h*.7,vx:(noise()-.5)*w*.45,vy:-(130+noise()*h*.59)});
      },
      close(){running=false;ro.disconnect();observer?.disconnect();cancelAnimationFrame(animation);delete scene.dataset.sky;}
    };
  }
  A.slots=ctx=>{
    const {game,root,rand,button,sound,motion}=ctx,v=game.variant,prizes=dials[v];
    let busy=false,closed=false,power=false,quick=false,skip=false;
    const scenery=ctx.scene?atmosphere(ctx.scene,game,motion):{close(){},burst(){}};
    const fmt=x=>x.toLocaleString('en-CA',{maximumFractionDigits:2});
    const sleepers=new Map();
    const wait=ms=>motion&&!skip?new Promise(done=>{
      const timer=setTimeout(()=>{sleepers.delete(timer);done();},ms);sleepers.set(timer,done);
    }):Promise.resolve();
    const cabinet=elem('cabinet'),top=elem('slot-top'),pot=elem('slot-pot'),total=elem('slot-digits'),banner=elem('slot-tag',modes[modeFor(v)][0]);
    const frame=elem('reel-frame'),grid=elem('reel-grid'),lineLayer=document.createElementNS('http://www.w3.org/2000/svg','svg');
    lineLayer.setAttribute('viewBox','0 0 500 300');lineLayer.setAttribute('preserveAspectRatio','none');lineLayer.setAttribute('aria-hidden','true');
    const bottom=elem('slot-bottom'),hint=elem('slot-hint'),spin=button('Spin',play,true);
    spin.classList.add('slot-spin');
    spin.addEventListener('keydown',e=>{if(e.repeat&&['Enter',' '].includes(e.key))e.preventDefault();});
    const reels=Array.from({length:5},()=>elem('reel-col'));
    const potFor=()=>ctx.pot?.()??100000;
    const update=(hundredths=potFor())=>{total.textContent=(hundredths*ctx.stake()/100).toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});};
    const refresh=()=>{update();panel?.refresh();};
    root.addEventListener('stakechange',refresh);
    pot.append(elem('','Progressive · credits · 1 in 1,048,576 · local pot, no cap'),total);update();
    top.append(elem('slot-tag',counts[v]+' lines'),pot,banner);
    grid.append(...reels);frame.append(grid,lineLayer);
    hint.textContent='3+ compasses · Wheel & free spins';
    const strip=elem('cab-options'),options=elem('cab-choices');
    const classic=button('Classic',()=>change(false)),boost=button('Power',()=>change(true));
    const speed=button('Turbo',()=>{quick=!quick;speed.setAttribute('aria-pressed',String(quick));sound('click');});
    const skipButton=button('Reveal',()=>{
      if(!busy)return;
      skip=true;revealNow?.();
      for(const [id,res] of sleepers){clearTimeout(id);res();}sleepers.clear();
      skipButton.hidden=true;
    });
    skipButton.hidden=true;skipButton.classList.add('cab-skip');
    options.append(classic,boost);
    const tip=elem('cab-benefit');
    function change(mode){
      if(busy)return;
      power=mode;
      classic.setAttribute('aria-pressed',String(!power));boost.setAttribute('aria-pressed',String(power));
      tip.textContent=power?'2 at 2.5× · 4 or 6 at 2×':'5, 8 or 12 at 1×';
    }
    change(false);
    strip.append(elem('cab-label','Free spins'),options,tip,speed);
    bottom.append(picture(BONUS,game),hint,spin,skipButton);
    const label=elem('cab-event',titles[v]);
    const report=elem('cab-report','', 'details'),summary=elem('', 'Last spin','summary'),list=elem('cab-list');
    report.append(summary,list);report.hidden=true;
    cabinet.append(label,top,frame,bottom,strip,report);root.append(cabinet);
    cabinet.dataset.mode=modeFor(v);
    const feature=optionsFor(v);
    const lineLabel=top.firstElementChild;
    const panel=v===6?null:controlPanel(ctx,feature,reels,n=>lineLabel.textContent=n+(n===1?' line':' lines'));
    if(panel)cabinet.insertBefore(panel.box,report);
    let tactic=0;
    const formations=[];
    if(v===6){
      const orders=elem('war-orders'),group=elem('war-formation'),readout=elem('war-signal');
      group.setAttribute('role','group');group.setAttribute('aria-label','Choose the two-compass raid');
      const names=['Guard','Flank','Siege'];
      const pick=i=>{
        if(busy)return;
        tactic=i;
        formations.forEach((b,j)=>b.setAttribute('aria-pressed',String(j===i)));
        readout.textContent=['2 compasses · 1 guaranteed respin','2 compasses · 1 in 2 for 2 respins','2 compasses · 1 in 6 for 6 respins'][i];
      };
      names.forEach((name,i)=>{
        const b=button('',()=>{pick(i);sound('reel',i);});
        b.append(picture([1,0,5][i],game),elem('',name,'strong'));
        formations.push(b);group.append(b);
      });
      readout.setAttribute('aria-live','polite');
      orders.append(group,readout);cabinet.insertBefore(orders,report);pick(0);
      hint.textContent='2 compasses · Raid   /   3+ · Bonus wheel';
    }
    async function raid({open,targets,turns,tactic}){
      const layer=elem('war-raid'),gates=elem('war-gates'),title=elem('war-title',['Guard','Flank','Siege'][tactic]+' · Citadel gates');
      const status=elem('war-caption','One of six gates opens');
      const numerals=['I','II','III','IV','V','VI'];
      const doors=numerals.map((n,i)=>{
        const gate=elem('war-gate'+(i<targets?' armed':''));
        gate.append(elem('war-mark',n),elem('war-panel'),elem('war-panel east'));
        gates.append(gate);return gate;
      });
      layer.append(title,gates,status);frame.append(layer);
      try{
        if(!skip)sound('spin');
        await wait(quick?140:600);
        if(closed)return;
        doors[open].classList.add('breach');
        layer.classList.add(turns?'war-open':'war-closed');
        status.textContent='Gate '+numerals[open]+' · '+(turns?turns+(turns===1?' respin':' respins'):'Repelled');
        if(!skip){sound(turns?'bonus':'stop');if(turns)scenery.burst(26);}
        await wait(quick?460:1240);
      }finally{layer.remove();}
    }
    function cell(code){
      const tile=elem('reel-cell');tile.dataset.code=code;tile.append(picture(code,game));
      if(code>=WILD)tile.append(elem('relic-name',code===WILD?'Wild':'Bonus'));
      return tile;
    }
    function show(col,i){reels[i].replaceChildren(...col.map(cell));}
    [[0,5,1],[3,2,4],[7,6,8],[2,1,0],[4,3,5]].forEach(show);
    function highlight(result,d,scatter){
      const cells=[...grid.querySelectorAll('.reel-cell')];
      const painted=new Set();
      result.wins.forEach(win=>{
        const key=win.cells.join('.');
        if(painted.has(key))return;
        const i=painted.size;
        painted.add(key);
        win.cells.forEach(k=>cells[k].classList.add('paying'));
        if(i>=6)return;
        const line=document.createElementNS(lineLayer.namespaceURI,'polyline');
        line.setAttribute('points',win.cells.map(k=>(Math.floor(k/3)*100+50)+','+(k%3*100+50)).join(' '));
        line.setAttribute('stroke',i%2?'#82fff2':'#ffe087');lineLayer.append(line);
      });
      if(scatter)d.flat().forEach((code,i)=>{if(code===BONUS)cells[i].classList.add('paying');});
    }
    let revealNow=null;
    function motionTrack(duration,paint){
      if(skip||!motion||closed){if(!closed)paint(1);return Promise.resolve();}
      return new Promise(done=>{
        let raf=0,finished=false,start=performance.now(),backup;
        function end(){
          if(finished)return;
          finished=true;clearTimeout(backup);cancelAnimationFrame(raf);revealNow=null;
          try{if(!closed)paint(1);}finally{done();}
        }
        function step(now){
          if(closed||skip||now-start>=duration){end();return;}
          paint(Math.max(0,(now-start)/duration));raf=requestAnimationFrame(step);
        }
        revealNow=end;backup=setTimeout(end,duration+450);raf=requestAnimationFrame(step);
      });
    }
    async function wheel(prize){
      const layer=elem('slot-bonus'),disc=elem('slot-disc'),box=elem('slot-wheel'),label=elem('slot-wheel-label',titles[v]);
      prizes.forEach((n,i)=>{
        const spoke=elem('spoke',n+'×');spoke.style.transform='rotate('+(i*45)+'deg)';disc.append(spoke);
      });
      box.append(disc);layer.append(box,label);frame.append(layer);
      let tick=-1;
      if(!skip)sound('bonus');
      try{
        await motionTrack(quick?1360:5100,t=>{
          const angle=(2880-prize*45)*(1-(1-t)**3.5);
          disc.style.transform='rotate('+angle+'deg)';
          const now=Math.floor((angle+22.5)/45);
          if(now!==tick&&!skip&&motion){tick=now;sound('tick',now);}
        });
        if(closed)return;
        disc.children[prize].classList.add('prize-chosen');
        label.textContent='Bonus · '+prizes[prize]+'×';
        if(!skip)sound('chime',prize);await wait(quick?290:1100);
      }finally{layer.remove();}
    }
    // Integrate a smooth ramp, constant speed and a longer braking curve.
    // The drum travels an integral number of pitches and the physical stop
    // is defined by the previously committed board. No substitution at rest.
    function drumDistance(p){
      const a=.11,b=.54,z=1-b;
      const integral=1-a/2-z/2;
      if(p<a)return (p**3/a**2-.5*p**4/a**3)/integral;
      if(p<b)return (p-a/2)/integral;
      const u=(p-b)/z;
      return (b-a/2+z*(u-u**3+.5*u**4))/integral;
    }
    function drum(reel,i,target,end,delay){
      const initial=[...reel.children].map(t=>Number(t.dataset.code));
      const distance=Math.round((end-delay)*.0125)+8;
      // Filler comes from the ordinary strip, independent of the winning grid.
      const tape=Array.from({length:distance+7},()=>sample(rand));
      tape.splice(2,3,...initial);tape.splice(distance+2,3,...target);
      const nodes=Array.from({length:7},()=>({id:-1,node:elem('drum-face')}));
      const height=reel.clientHeight/3;
      reel.classList.add('rolling');reel.replaceChildren(...nodes.map(s=>s.node));
      let stopped=false;
      function paint(ms){
        if(stopped)return;
        if(ms>=end){
          stopped=true;reel.classList.remove('rolling','taking-time');
          show(target,i);
          if(motion&&!skip){
            sound('reel',i);
            const has=target.filter(c=>c===BONUS).length;
            if(has)sound('chime',i);
            reel.animate([{transform:'translateY(0)'},{transform:'translateY(1.8%)',offset:.3},{transform:'translateY(-.65%)',offset:.65},{transform:'none'}],{duration:290});
          }
          return true;
        }
        const p=Math.max(0,(ms-delay)/(end-delay));
        const pos=distance*drumDistance(p),focus=3+pos,center=Math.floor(focus);
        for(let j=center-3;j<=center+3;j++){
          const face=nodes[j%7],y=j-focus,angle=.205*y;
          const code=tape[j];
          if(face.id!==code){face.node.replaceChildren(cell(code));face.id=code;}
          const depth=height*4.91*(Math.cos(angle)-1);
          const lift=4.91*Math.sin(angle)-.5;
          face.node.style.transform='translate3d(0,'+(100*lift).toFixed(2)+'%,'+depth.toFixed(1)+'px) rotateX('+(-angle).toFixed(4)+'rad)';
        }
      }
      return {paint,end};
    }
    async function reelSequence(matrix,index){
      if(skip||!motion){matrix.forEach(show);return;}
      const pace=quick?.29:index?.59:1;
      const order=modeFor(v)===4?[4,3,2,1,0]:modeFor(v)===1?[0,4,1,3,2]:[0,1,2,3,4];
      const stops=[2230,3030,3890,4860,6040];
      const drums=order.map((i,k)=>drum(reels[i],i,matrix[i],stops[k]*pace,83*k*pace));
      drums.forEach(d=>d.paint(0));
      let visible=0,beat=-1,next=0;
      frame.classList.add('in-motion');
      try{
        await motionTrack(6040*pace,p=>{
          const ms=p*6040*pace;
          const pulse=Math.floor(ms/(p>.74?210:118));
          if(pulse>beat&&p<.93&&!skip){beat=pulse;sound('roll',Math.min(11,Math.floor(p*12)));}
          for(let k=next;k<5;k++){
            if(!drums[k].paint(p===1?Infinity:ms))continue;
            next=k+1;
            visible+=matrix[order[k]].filter(x=>x===BONUS).length;
            if(!index&&next<5&&visible>=2&&!skip){
              if(visible===2)hint.textContent='2 scatters · 1 more unlocks the wheel';
              else hint.textContent=visible+' scatters · Wheel unlocked';
              reels[order[next]].classList.add('taking-time');
              sound('lift',next);
            }
          }
        });
      }finally{
        frame.classList.remove('in-motion');
        reels.forEach((reel,i)=>{if(reel.classList.contains('rolling')){reel.classList.remove('rolling','taking-time');show(matrix[i],i);}});
      }
    }
    async function reveal(r,index,n){
      const matrix=r.board;
      lineLayer.replaceChildren();
      if(index){
        hint.textContent=(n===1?'Free respin':'Free spin '+index+' / '+n);
        cabinet.classList.add('in-feature');
      }
      if(!skip)sound(index?'bell':'spin');
      await reelSequence(matrix,index);
      if(closed)return;
      if(feature.on&&r.seals.length){
        const tiles=[...grid.querySelectorAll('.reel-cell')];
        if(feature.kind==='mask'&&motion&&!skip){
          const covers=r.seals.map(k=>{
            const mask=elem('feature-seal');mask.append(picture(6,game));tiles[k].append(mask);return mask;
          });
          await wait(quick?125:450);
          covers.forEach(m=>m.remove());
        }
        r.seals.forEach(k=>tiles[k].classList.add('feature-hit'));
        if(!skip)sound('bell');
      }
      highlight(r,matrix,!index&&(n>0||v===6&&r.scatters===2));
      if(r.wins.length&&!skip)scenery.burst(r.wins.length>2?18:8);
    }
    let touring=null;
    function stopTour(){
      if(touring!==null)clearInterval(touring);
      touring=null;
    }
    function focusWins(r){
      if(!motion||closed||skip||document.hidden||r.wins.length<2)return;
      const groups=new Map();
      for(const win of r.wins)groups.set(win.cells.join('.'),win);
      const runs=[...groups.values()];
      if(runs.length<2)return;
      let next=0;
      touring=setInterval(()=>{
        if(closed||busy||document.hidden){stopTour();return;}
        lineLayer.replaceChildren();
        grid.querySelectorAll('.paying').forEach(tile=>tile.classList.remove('paying'));
        if(next>=Math.min(5,runs.length)){
          highlight(r,r.board,false);label.textContent=titles[v];stopTour();return;
        }
        const win=runs[next++];
        label.textContent='Line '+(win.index+1)+' · '+win.cells.length+' symbols';
        highlight({wins:[win]},r.board,false);
      },1330);
    }
    function inspect(r,win,tag){
      if(busy||closed)return;
      stopTour();lineLayer.replaceChildren();r.board.forEach(show);
      highlight({...r,wins:win?[win]:r.wins},r.board,r.bonus);
      label.textContent=tag;frame.scrollIntoView({block:'nearest',behavior:motion?'smooth':'auto'});
    }
    function breakdown(round){
      const rows=[round.base,...round.free],n=round.free.length;
      list.replaceChildren();report.hidden=false;report.open=false;
      const feature=round.bonus>=0?' · Wheel '+prizes[round.bonus]+'×':'';
      summary.textContent='Last spin · '+fmt(round.paid)+' returned'+feature;
      for(const [index,result] of rows.entries()){
        if(!result)continue;
        const weight=index?round.entitlement/n:1;
        const desc=elem('cab-row');
        const name=index?'Free '+index+' · '+weight+'×':'Paid spin';
        const history=button(name+' · '+result.scatters+' scatter'+(result.scatters===1?'':'s')+' · View',()=>inspect(result,null,name+' · Replay'));
        history.classList.add('inspect-frame');desc.append(history);
        if(!result.wins.length)desc.append(elem('','No line match'));
        const groups=new Map();
        for(const win of result.wins){
          const key=win.cells.join('.');
          if(!groups.has(key))groups.set(key,{win,count:0});
          groups.get(key).count++;
        }
        for(const {win,count} of groups.values()){
          const amount=win.units*count*round.stake*weight/result.lines;
          const path=(count>1?count+' paths':'Line '+(win.index+1))+(win.reverse?' ← ':' → ')+win.cells.length+' symbols';
          const item=button('',()=>inspect(result,win,name+' · '+path));item.classList.add('cab-line');
          item.append(elem('',path),elem('',amount.toLocaleString('en-CA',{maximumFractionDigits:4})));
          desc.append(item);
        }
        list.append(desc);
      }
      if(round.assault){
        const a=round.assault;
        list.prepend(elem('cab-row',['Guard','Flank','Siege'][a.tactic]+' · Gate '+['I','II','III','IV','V','VI'][a.open]+' · '+a.turns+' additional spins'));
      }
      if(round.base?.jackpot)list.append(elem('','Progressive awarded','strong'));
      list.append(elem('','Line amounts before final rounding. The total is recorded once.','small'));
    }
    // An explicit feature entry plays only the wheel and ten line-equivalent
    // grids. A double ticket carries two complete independent paid rounds.
    const buyRate=()=>((5.5+10*lineEV[modeFor(v)])*100/14).toFixed(2)+'%';
    function purchased(stake,previous){
      const bonus=rand(8),n=power?5:10;
      const free=Array.from({length:n},()=>pattern(v,feature,rand));
      const units=free.reduce((sum,r)=>sum+r.units,0)*(power?2:1);
      const paid=stake*prizes[bonus]+cents(units*stake*100,20*free[0].lines,rand)/100;
      return {purchase:true,stake,free,entitlement:10,bonus,paid,pot:previous,
        summary:'Feature · Wheel '+prizes[bonus]+'× · '+n+' free spins at '+(power?2:1)+'×'};
    }
    const shop=elem('sakura-choices'),pair=button('Double chance · 2 spins · 2 stakes',()=>offer('double')),buy=button('Buy bonus',()=>offer('bonus'));
    const speedName=elem('speed-name','Cinema · 6 s');
    shop.append(pair,speedName,buy);cabinet.insertBefore(shop,strip);
    const orderSheet=elem('spin-choice',null,'dialog'),orderBox=elem('spin-choice-box');
    orderSheet.append(orderBox);cabinet.append(orderSheet);
    function offer(mode){
      if(busy||closed)return;
      const bonus=mode==='bonus',cost=ctx.stake()*(bonus?14:2);
      const order=button('Play for '+fmt(cost)+' free credits',()=>{orderSheet.close();play(null,mode);},true);
      const cancel=button('Cancel',()=>orderSheet.close());
      orderBox.replaceChildren(elem('',bonus?'Wheel & free spins':'Double chance','h2'),
        elem('',bonus?'One wheel plus '+(power?'five spins at 2×':'ten spins at 1×')+'. No pot contribution or progressive prize. RTP '+buyRate()+'.':
        'Play two independent spins. Both results count, including bonuses and progressive awards. Each spin costs '+ctx.stake()+' credits. The odds per spin stay the same. RTP '+A.slotRTP(game)+'.','p'),
        elem('spin-quote',fmt(cost)+' credits total · No cash value','b'),cancel,order);
      orderSheet.showModal();cancel.focus();
    }
    speed.addEventListener('click',()=>{speedName.textContent=quick?'Turbo · 1.8 s':'Cinema · 6 s';});
    const slotMeter=elem('slot-meter'),slotFill=elem('slot-meter-fill');
    slotMeter.append(slotFill);pot.append(slotMeter);
    function meter(from,to){
      const born=performance.now(),span=quick?1170:4270;
      function move(){
        if(closed||!busy||skip)return;
        const t=Math.min(1,(performance.now()-born)/span);
        total.textContent=((from+(to-from)*t)*ctx.stake()/100).toLocaleString('en-CA',{minimumFractionDigits:3,maximumFractionDigits:3});
        slotFill.style.transform='scaleX('+t+')';
        if(t<1)meterRAF=requestAnimationFrame(move);
      }
      if(motion)move();
    }
    let meterRAF=0;
    async function play(e,mode='single'){
      const cost=mode==='bonus'?14:mode==='double'?2:1;
      if(e?.detail>1||busy||closed||!ctx.begin(cost))return;
      stopTour();busy=true;skip=false;label.textContent=titles[v];
      const controls=[spin,classic,boost,speed,buy,pair,...formations];
      controls.forEach(b=>b.disabled=true);
      spin.hidden=motion;skipButton.hidden=!motion;
      report.open=false;report.hidden=true;panel?.lock(true);
      const stake=ctx.stake(),before=potFor(),rounds=[];
      let potValue=before;
      if(mode==='bonus')rounds.push(purchased(stake,before));
      else for(let i=0;i<cost;i++){
        const r=drawRound(v,stake,potValue,power,rand,tactic,feature);
        rounds.push(r);potValue=r.pot;
      }
      const paid=rounds.reduce((sum,r)=>sum+Math.round(r.paid*100),0)/100;
      const result=rounds.map((r,i)=>(rounds.length===2?'Spin '+(i+1)+' · ':'')+r.summary+' · '+fmt(r.paid)).join(' / ');
      const receipt=[paid,(feature.on?feature.name+' · ':'')+result+' returned',stake*cost,potValue];
      ctx.resolve?.(...receipt);
      try{
        for(const [j,round] of rounds.entries()){
          if(closed)return;
          const n=round.free.length;
          if(round.base){
            const prior=j?rounds[j-1].pot:before;
            cancelAnimationFrame(meterRAF);meter(prior,prior+1);
            hint.textContent=rounds.length===2?'Spin '+(j+1)+' of 2':'Spinning…';
            await reveal(round.base,0,n);if(closed)return;
            cancelAnimationFrame(meterRAF);update(round.pot);
            if(round.assault&&!skip){await raid(round.assault);if(closed)return;}
          }
          if(round.bonus>=0&&!skip){
            label.textContent=titles[v]+' · '+n+' free spins';
            scenery.burst(35);sound('bonus');await wait(780);
            await wheel(round.bonus);if(closed)return;
          }
          for(const [k,r] of round.free.entries()){
            if(closed)return;
            if(skip&&k<n-1)continue;
            banner.textContent=(k+1)+' / '+n;
            label.textContent=n===1?'Compass respin':titles[v]+' · '+round.entitlement/n+'×';
            await wait(quick?140:510);await reveal(r,k+1,n);
            if(r.wins.length)await wait(quick?100:415);
          }
          if(rounds.length===2&&j===0){hint.textContent='Spin 1 · Returned '+fmt(round.paid);await wait(950);}
        }
        if(!closed){
          const history=rounds.map(round=>{breakdown(round);return [...list.children];});
          list.replaceChildren();
          history.forEach((items,i)=>{if(rounds.length>1)list.append(elem('cab-row','Spin '+(i+1)+' · '+fmt(rounds[i].paid)+' returned','strong'));list.append(...items);});
          summary.textContent='Last play · '+fmt(paid)+' returned · View results';
        }
      }finally{
        cancelAnimationFrame(meterRAF);
        if(!closed){
          const last=rounds.at(-1),profit=paid-stake*cost,major=rounds.some(r=>r.base?.jackpot);
          hint.textContent=major?'Progressive jackpot':rounds.length===2?'Two spins · '+fmt(paid)+' returned':last.summary;
          ctx.finish(...receipt);update(potValue);panel?.lock(false);panel?.refresh();
          banner.textContent=modes[modeFor(v)][0];label.textContent=titles[v];
          cabinet.classList.remove('in-feature');slotFill.style.transform='scaleX(1)';
          if(profit>0)scenery.burst(paid>=10*stake*cost?55:18);
          if(major)sound('jackpot');else if(profit<=0)sound(profit===0?'tick':'stop');
          busy=false;spin.hidden=false;skipButton.hidden=true;
          focusWins(last.free.at(-1)||last.base);
          controls.forEach(b=>b.disabled=false);
        }
      }
    }
    return ()=>{
      closed=true;revealNow?.();cancelAnimationFrame(meterRAF);orderSheet.close();stopTour();scenery.close();root.removeEventListener('stakechange',refresh);
      sleepers.forEach((resolve,t)=>{clearTimeout(t);resolve();});cabinet.remove();
    };
  };
  if(typeof module!=='undefined'&&module.exports)module.exports={sample,score,weights,counts,paths,pay,legends,modeFor,dials,drawRound,theoretical};
})();
