/* Five independent reels. Rows are sampled independently; only the final
   grid scores. Visual motion and audio never decide a return. */
(() => {
  'use strict';
  const A=window.Arcade, WILD=7, BONUS=8;
  const labels=['Cherries','Bell','Sapphire','Crown','Seven','Blossom','Fan','Thunderbolt','Dragon','Pearl','Swords','Scarab','Rocket','Skull','Dice','Candy','Grapes','Orange','Frost','Lantern','Clover','Mask','Horseshoe','Wild star','Bonus compass'];
  const pay=[[5,15,50],[7,20,65],[9,30,90],[12,40,120],[14,50,180],[18,65,210],[25,100,350]];
  const weights=[15,14,12,10,9,8,5,4,3];
  const paths=['11111','00000','22222','01210','21012','00122','22100','10001','12221','01110','21112','10121','12101','01010','21212','00100','22122','02220','20002','12021','10201','00200','22022','02020','20202'];
  const prizes=[2,5,3,10,2,15,3,4];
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
    ['Star charge','A winning run that includes a wild pays 25% extra.'],
    ['Royal pair','A four-symbol run pays 50% extra.'],
    ['Mirror','Read lines from the right.'],
    ['Fifth light','A five-symbol run pays double.']
  ];
  const modeFor=v=>[0,2,1,3,4,5,0,4,3,2,1,5,0,2,1,3,5,4,1,2,0,5,3,0,4,2,5,4,1,3,0,1,4,2,3,5,2][v];
  const jackpots=new Map();
  function sample(rand){
    let n=rand(80);
    for(let i=0;i<weights.length;i++){n-=weights[i];if(n<0)return i;}
    throw Error('Draw out of range');
  }
  function score(grid,v){
    const lines=counts[v],mode=modeFor(v),wins=[];
    let payUnits=0;
    paths.slice(0,lines).forEach((path,index)=>{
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
        const boost=mode===2&&wild?1.25:mode===3&&run===4?1.5:mode===5&&run===5?2:1;
        const units=pay[symbol??6][run-3]*boost/(mode===1?2:1);
        wins.push({cells,index,units,reverse});payUnits+=units;
      }
    });
    return {wins,multiplier:payUnits/lines,bonus:grid.flat().filter(x=>x===BONUS).length>=3,
      jackpot:grid.every(col=>col[1]===6)};
  }
  function elem(cls,txt,tag='div'){
    const e=document.createElement(tag);e.className=cls;if(txt!=null)e.textContent=txt;return e;
  }
  function picture(code,game){
    const e=elem('relic');
    if(code===6){A.art(e,game);e.classList.add('portrait');}
    else{
      const i=code<6?legends[game.variant][code]:code===WILD?23:24;
      e.style.backgroundPosition=(i%5)*25+'% '+Math.floor(i/5)*25+'%';
    }
    const name=code===6?'Hero':code===WILD?'Wild star':code===BONUS?'Bonus compass':labels[legends[game.variant][code]];
    e.setAttribute('role','img');e.setAttribute('aria-label',name);e.title=name;
    return e;
  }
  A.slotRules=({variant:v})=>'The stake is divided equally over '+counts[v]+' lines. '+modes[modeFor(v)][1]+
    ' The longest run of at least three matching symbols at the start of a line pays. The star stands for any regular symbol. All-star runs use the hero row. Line returns add together.\n\n'+
    'Three or more compasses anywhere trigger one bonus wheel. Eight equal sectors award 2, 5, 3, 10, 2, 15, 3 or 4 times the full stake. Five actual hero portraits across the middle row also award the moving pot. It starts at 1,000 credits per title in this session and grows by 1% of every spin before settlement.\n\n'+
    'Each cell draws independently from 80 equally likely stops. The star occupies 4 and the compass 3. Regular stops and multipliers per line are below. Totals round once to the nearest hundredth.';
  A.paytable=game=>{
    const box=elem('slot-info'),grid=elem('slot-pays');
    ['Symbol','Stops','×3','×4','×5'].forEach(s=>grid.append(elem('',s)));
    pay.forEach((row,i)=>{
      grid.append(picture(i,game),elem('',weights[i]));
      row.forEach(n=>grid.append(elem('',n+'×')));
    });
    box.append(grid,elem('path-key','Winning paths','h3'));
    const key=elem('path-mini');
    paths.slice(0,counts[game.variant]).forEach((path,i)=>{
      const tile=elem('path-sample');tile.title='Line '+(i+1);
      for(let r=0;r<3;r++)for(let c=0;c<5;c++)tile.append(elem(+path[c]===r?'used':''));
      key.append(tile);
    });
    box.append(key);return box;
  };
  A.slots=ctx=>{
    const {game,root,rand,button,sound,motion}=ctx,v=game.variant;
    let busy=false,closed=false;
    const sleepers=new Map();
    const wait=ms=>motion?new Promise(done=>{
      const timer=setTimeout(()=>{sleepers.delete(timer);done();},ms);sleepers.set(timer,done);
    }):Promise.resolve();
    const cabinet=elem('cabinet'),top=elem('slot-top'),pot=elem('slot-pot'),total=elem('slot-digits'),banner=elem('slot-tag',modes[modeFor(v)][0]);
    const frame=elem('reel-frame'),grid=elem('reel-grid'),lineLayer=document.createElementNS('http://www.w3.org/2000/svg','svg');
    lineLayer.setAttribute('viewBox','0 0 500 300');lineLayer.setAttribute('preserveAspectRatio','none');lineLayer.setAttribute('aria-hidden','true');
    const bottom=elem('slot-bottom'),hint=elem('slot-hint'),spin=button('Spin',play,true);
    spin.classList.add('slot-spin');
    const reels=Array.from({length:5},()=>elem('reel-col'));
    const potFor=()=>jackpots.get(v)??100000;
    function update(){total.textContent=(potFor()/100).toLocaleString('en-CA',{minimumFractionDigits:2,maximumFractionDigits:2});}
    pot.append(elem('','Progressive · credits'),total);update();
    top.append(elem('slot-tag',counts[v]+' lines'),pot,banner);
    grid.append(...reels);frame.append(grid,lineLayer);
    hint.textContent='Collect 3 compasses for the bonus wheel';
    bottom.append(picture(BONUS,game),hint,spin);cabinet.append(top,frame,bottom);root.append(cabinet);
    function cell(code){
      const tile=elem('reel-cell');tile.append(picture(code,game));
      if(code>=WILD)tile.append(elem('relic-name',code===WILD?'Wild':'Bonus'));
      return tile;
    }
    function show(col,i){reels[i].replaceChildren(...col.map(cell));}
    [[0,5,1],[3,2,4],[7,6,8],[2,1,0],[4,3,5]].forEach(show);
    function highlight(result,d){
      const cells=[...grid.querySelectorAll('.reel-cell')];
      result.wins.forEach((win,i)=>{
        win.cells.forEach(k=>cells[k].classList.add('paying'));
        if(i>=6)return;
        const line=document.createElementNS(lineLayer.namespaceURI,'polyline');
        line.setAttribute('points',win.cells.map(k=>(Math.floor(k/3)*100+50)+','+(k%3*100+50)).join(' '));
        line.setAttribute('stroke',i%2?'#82fff2':'#ffe087');lineLayer.append(line);
      });
      if(result.bonus)d.flat().forEach((code,i)=>{if(code===BONUS)cells[i].classList.add('paying');});
    }
    async function wheel(prize){
      const layer=elem('slot-bonus'),disc=elem('slot-disc'),box=elem('slot-wheel'),label=elem('','Bonus wheel');
      prizes.forEach((n,i)=>{
        const spoke=elem('spoke',n+'×');spoke.style.transform='rotate('+(i*45)+'deg)';disc.append(spoke);
      });
      box.append(disc);layer.append(box,label);frame.append(layer);
      const end=(1440-prize*45)+'deg';
      disc.style.transform='rotate('+end+')';
      if(motion)disc.animate([{transform:'rotate(0deg)'},{transform:'rotate('+end+')'}],{duration:1850,easing:'cubic-bezier(.15,.7,.12,1)'});
      sound('spin');await wait(1860);if(closed)return;
      label.textContent='Bonus · '+prizes[prize]+'×';sound('win');await wait(850);layer.remove();
    }
    async function play(){
      if(busy||closed||!ctx.begin())return;
      busy=true;spin.disabled=true;
      const stake=ctx.stake(),matrix=Array.from({length:5},()=>Array.from({length:3},()=>sample(rand)));
      const result=score(matrix,v),prize=result.bonus?rand(8):-1;
      const pot=potFor()+stake;
      jackpots.set(v,pot);update();
      lineLayer.replaceChildren();hint.textContent='Spinning…';sound('spin');
      await Promise.all(reels.map(async(reel,i)=>{
        if(motion){
          const strip=elem('spin-strip');
          const filler=Array.from({length:7+i*2},(_,k)=>(k*5+i+v)%9);
          strip.append(...matrix[i].map(cell),...filler.map(cell),...reel.children);
          reel.append(strip);
          const start=-(filler.length+3)*100/3;
          const ms=620+i*155;
          strip.animate([{transform:'translateY('+start+'%)'},{transform:'translateY(2%)',offset:.94},{transform:'translateY(0)'}],{duration:ms,easing:'cubic-bezier(.42,.04,.26,.98)'});
          await wait(ms);if(closed)return;
        }
        show(matrix[i],i);sound('tick');
      }));
      if(closed)return;
      highlight(result,matrix);
      if(result.bonus){await wheel(prize);if(closed)return;}
      const paid=Math.round((stake*(result.multiplier+(prizes[prize]||0))+(result.jackpot?pot/100:0))*100)/100;
      if(result.jackpot){jackpots.set(v,100000);update();}
      const winText=result.wins.length?result.wins.length+' paying '+(result.wins.length===1?'path':'paths'):'No line match';
      hint.textContent=winText+(result.bonus?' · Bonus '+prizes[prize]+'×':'')+(result.jackpot?' · Progressive!':'');
      ctx.finish(paid,hint.textContent+' · Returned '+paid.toLocaleString('en-CA'));
      sound(paid>stake?'win':'stop');busy=false;spin.disabled=false;
    }
    return ()=>{closed=true;sleepers.forEach((resolve,t)=>{clearTimeout(t);resolve();});cabinet.remove();};
  };
  if(typeof module!=='undefined'&&module.exports)module.exports={sample,score,weights,counts,paths,pay,legends,modeFor,prizes};
})();
