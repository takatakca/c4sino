/* C4SINO · single-round roulette and multiplier games. Rendering has no say in outcomes. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, half = Math.PI / 2, clamp = (x, max=1) => Math.min(max, Math.max(0, x));
  const range = (size, start=0) => Array.from({length:size}, (_, i) => i + start);
  const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
  const EU = [0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
  const US = [0,28,9,26,30,11,7,20,32,17,5,22,34,15,3,24,36,13,'00',1,27,10,25,29,12,8,19,31,18,6,21,33,16,4,23,35,14,2];
  const color = n => !n || n==='00' ? 'green' : RED.has(n) ? 'red' : 'black';
  const dialNames = ['Double zero · simulated','Single zero','Electric draw','Quick spin','La partage'];
  function bets(v) {
    const book = [], add = (type,numbers,label) => book.push({
      type, numbers, label:label || numbers.join(' / '), gross:Math.floor(36/numbers.length)
    });
    const seq = range(36,1);
    add('Outside',seq.filter(n=>RED.has(n)),'Red');
    add('Outside',seq.filter(n=>!RED.has(n)),'Black');
    add('Outside',range(18,1),'1–18');
    add('Outside',seq.filter(n=>n%2===0),'Even');
    add('Outside',seq.filter(n=>n%2),'Odd');
    add('Outside',range(18,19),'19–36');
    for (let i=0; i<3; i++) add('Dozen',range(12,i*12+1),['1st 12','2nd 12','3rd 12'][i]);
    for (let i=0; i<3; i++) add('Column',seq.filter(n=>(n-1)%3===i),'Column '+(i+1));
    const slots=v===0 ? [0,'00',...seq] : [0,...seq];
    slots.forEach(n=>add('Straight',[n]));
    const zeros=v===0 ? [[0,'00'],[0,1],[0,2],['00',2],['00',3]] : [[0,1],[0,2],[0,3]];
    zeros.forEach(pair=>add('Split',pair));
    for (const n of seq) {
      if (n%3!==0) add('Split',[n,n+1]);
      if (n<=33) add('Split',[n,n+3]);
      if (n%3===1) {
        add('Street',range(3,n));
        if (n<=31) add('Six line',range(6,n));
      }
      if (n<=33 && n%3!==0) add('Corner',[n,n+1,n+3,n+4]);
    }
    add('Trio',[0,1,2]);
    if (v===0) {
      add('Trio',[0,'00',2]); add('Trio',['00',2,3]);
      add('Top five',[0,'00',1,2,3]);
    } else {
      add('Trio',[0,2,3]); add('First four',[0,1,2,3]);
    }
    return book;
  }
  function bonusNumbers(rand) {
    const left=range(37);
    return [37,36,35].map(length=>left.splice(rand(length),1)[0]);
  }
  function pays(v,bet,n,bonus) {
    if (bet.numbers.includes(n)) return v===2 && bet.type==='Straight' ? (bonus.includes(n) ? 104 : 30) : bet.gross;
    return v===4 && n===0 && bet.type==='Outside' ? .5 : 0;
  }

  const tracks = [
    {name:'Steady flow',goals:[125,150,200,300,500,1000,2500]},
    {name:'Two-stage ascent',goals:[125,150,200,300,500,1000,2500,5000]},
    {name:'Rapid descent',goals:[110,125,150,200,300,400,500]},
    {name:'Gear shifts',goals:[125,150,200,300,500,1000]},
    {name:'Snow steps',goals:[125,150,200,300,400,600,1000]}
  ];
  // First unreachable hundredth. Settlement uses integers so reaching a target
  // exactly always counts. Neither frame rate nor a delayed click changes the draw.
  const limit = roll => Math.max(100,Math.floor(98000000 / roll) + 1);
  const odds = target => Math.floor(98000000/target) / 10000;
  const credits = (ratio,stake) => Math.round(Math.round(ratio*200)*stake/2)/100;
  const snow = [100,110,125,135,150,175,200,250,300,350,400,500,600,800,1000];
  function rise(v,t) {
    t=Math.max(0,t);
    if (v===4) return snow[Math.min(snow.length-1,Math.floor(t/.72))];
    let x=.2*t;
    if (v===1) x=.125*t+.023*t*t;
    if (v===2) x=.39*t;
    if (v===3) {
      let from=100;
      for (const gear of [150,200,300,500,1000]) {
        if (t<1.12) return from + Math.floor((gear-from)*t/1.12);
        if (t<1.72) return gear;
        t-=1.72; from=gear;
      }
      return 1000;
    }
    return Math.min(tracks[v].goals.at(-1),Math.floor(100*Math.exp(x)));
  }
  function phase(v,t,target,bust,split,manual) {
    const value=Math.min(target,rise(v,t)), lost=value>=bust;
    const bank=split && value>=150 && bust>150 ? .75 : 0;
    return {
      done:lost || value===target || manual,
      shown:lost ? Math.max(100, bust-1) : value,
      lost, bank,
      gross:bank+(lost ? 0 : value/(bank ? 200 : 100))
    };
  }
  function rules(game) {
    const v=game.variant;
    if (game.type==='crash') {
      return [
        'Choose a target, then launch one round. Collect early or your selected target collects automatically. A stop before collection loses the uncollected stake. The clock runs even when the tab is hidden.',
        ['Steady climb. The optional split banks half your stake at 1.50× and sends the other half to 3×. Early collection before 1.50× takes all. After banking, the first half is protected and the second still runs.',
          'An accelerating ascent with a 50× ceiling. The target remains locked after launch.',
          'Fast descent with a 5× ceiling. Select a target before launch for hands-free collection.',
          'The multiplier pauses briefly at each gear change. You may collect during a pause. Maximum 10×.',
          'Every 0.72 seconds the multiplier steps up to a new ledge, stopping at 10×. You can collect on each reached ledge.'][v],
        'A uniform draw from 1 to 1,000,000 sets the stop. Chance of reaching a fixed multiplier m is floor(980,000 ÷ m) in 1,000,000. A 2× target succeeds 49% of the time. About 2% stop immediately. Returns include stake and round to the nearest 0.01 credit.'
      ].join('\n\n');
    }
    return [
      ['A simulated double-zero wheel with 38 equally likely pockets. No live dealer. The top five (0, 00, 1, 2, 3) return 7×.',
       'A single-zero wheel with 37 equally likely pockets.',
       'Single zero, 37 equally likely pockets. Every spin draws three distinct boost numbers independently of the result. A straight hit returns 104× on a boost, otherwise 30×. The chance of a boosted hit on a chosen number is 3 in 1,369.',
       'Quick single-zero spins with 37 equally likely pockets. Only the animation time changes.',
       'La partage on a single-zero wheel with 37 equally likely pockets. Zero returns half your stake on red, black, even, odd, low and high bets.'][v],
      'One bet per spin. Tap a number or outside bet, or choose a bet type and group from the menus. Win chance is covered pockets divided by total pockets. Zero and double zero are green, outside 1–36 and neither even nor odd.',
      'Gross returns include the stake. '+(v===2 ? '' : 'Straight 36×, ')+'split 18×, street or trio 12×, corner'+(v===0?'':' or first four')+' 9×, six line 6×, dozen or column 3×, outside 2×. Other results return zero.'
    ].join('\n\n');
  }

  function node(tag,cls,content) {
    const el=document.createElement(tag);
    if (cls) el.className=cls;
    if (content!=null) el.textContent=content;
    return el;
  }
  function picker(label,options) {
    const el=node('select','rw-menu');
    el.setAttribute('aria-label',label);
    el.replaceChildren(...options.map(([value,title])=>new Option(title,value)));
    return el;
  }
  function gradient(g,stops) {
    stops.forEach((stop,i)=>g.addColorStop(i/(stops.length-1),stop)); return g;
  }
  const radial=(c,x,y,r,...colors)=>gradient(c.createRadialGradient(x,y,0,x,y,r),colors);
  const linear=(c,x,y,w,h,...colors)=>gradient(c.createLinearGradient(x,y,w,h),colors);
  function circle(c,x,y,r,fill,stroke,width=1) {
    c.beginPath(); c.arc(x,y,r,0,TAU);
    if(fill){c.fillStyle=fill; c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  function path(c,arr,fill,stroke,width=1) {
    c.beginPath();
    for(let i=0;i<arr.length;i+=2) i===0?c.moveTo(arr[i],arr[i+1]):c.lineTo(arr[i],arr[i+1]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
  }
  const brass = ['#5c2b0c','#ffcc71','#fff3bc','#a8642d','#633109','#e7a646','#fff4c9','#aa6a2d'];
  const gilt=(c,r)=>linear(c,-r,-r,r,r,...brass);
  const colors={red:'#c62240',green:'#058367',black:'#111421'};
  // A 600-unit wheel cached per game. Only its orientation and the ivory
  // ball are updated during the spin. The ball settles inside the drawn pocket.
  function rotor(c,pockets,v) {
    const step=TAU/pockets.length;
    c.save(); c.translate(300,300);
    const metal=gilt(c,247);
    circle(c,0,0,247,'#170f13',metal,5);
    c.textAlign='center';c.textBaseline='middle';c.font='bold 23px Georgia, serif';
    for(const n of pockets) {
      const paint = colors[color(n)];
      c.beginPath();c.moveTo(0,0);c.arc(0,0,242,-half-step/2,-half+step/2);c.closePath();
      c.fillStyle=linear(c,0,-242,0,-170,paint,paint,'#211119',paint); c.fill();
      c.strokeStyle='#e9bf7d';c.lineWidth=1.4;c.stroke();
      c.fillStyle='#fff8dd';c.fillText(String(n),0,-222,33);
      c.save(); c.rotate(step/2);c.fillStyle='#ffdd98';c.fillRect(-1.7,-205,3.4,34);c.restore();
      c.rotate(step);
    }
    circle(c,0,0,204,null,metal,4);
    const shade = ['#134a3b','#532622','#503165','#302956','#163e52'][v];
    circle(c,0,0,171,radial(c,0,0,171,'#170f12',shade,'#160d14',shade,'#100d12'),metal,5);
    for (let j=0;j<16;j++) {
      path(c,[0,-157,-23,-111,0,-87,23,-111],j%2?'#ffffff08':'#09071330','#f6d78c55',1.3);
      path(c,[0,-146,-8,-110,0,-115,8,-110],'#e3b76077');
      circle(c,0,-161,3,metal);
      c.rotate(TAU/16);
    }
    for (const r of [165,157,99,91]) circle(c,0,0,r,null,metal,2);
    circle(c,0,0,84,radial(c,-22,-32,125,'#626271','#202032','#070812'),metal,6);
    for (let j=0;j<4;j++) {
      path(c,[-16,0,-6,-105,6,-105,16,0],linear(c,-12,0,12,0,...brass),'#321d12',2);
      circle(c,0,-107,14,radial(c,-5,-113,21,'#fffdd2','#ffbe5f','#683112'));
      c.rotate(half);
    }
    circle(c,0,0,45,metal,'#351909',3);
    circle(c,0,0,35,radial(c,-12,-15,48,'#fffce0','#ffdd7c','#a55d1e','#462504'));
    circle(c,-10,-14,8,'#fffbdc');
    c.restore();
  }
  function position(pockets,n,progress) {
    const tick=TAU/pockets.length, end=tick*pockets.indexOf(n);
    const spin=1-(1-progress)**3, drop=clamp((progress-.6)/.4);
    const angle=(TAU*2-end)*spin;
    return {angle,ball:-TAU*4*(1-(1-progress)**2)+Math.sin(drop*18)*(1-drop)*drop*.13,
      r:262-74*drop*drop*(3-2*drop)+Math.sin(drop*Math.PI*5)*drop*(1-drop)*17};
  }
  function wheelFace(c,layer,pos,n,lit,bonus,pockets) {
    c.clearRect(0,0,600,600);
    c.save(); c.translate(300,300);
    const outer=gilt(c,290);
    circle(c,0,0,294,outer,'#2e160e',2);
    circle(c,0,0,283,radial(c,0,0,283,'#2b1512','#431807','#150c09'),'#331813',3);
    circle(c,0,0,274,null,'#f4c777',2);
    circle(c,0,0,260,null,'#000000aa',15);
    for(let j=0;j<24;j++){
      circle(c,0,-287,3.6,'#fff2c8','#906436',.8);
      if(j%3===0) path(c,[0,-280,5,-274,0,-268,-5,-274],outer);
      c.rotate(TAU/24);
    }
    c.save();c.rotate(pos.angle);c.drawImage(layer,-300,-300,600,600);
    for(const id of bonus){
      c.save();c.rotate(TAU*pockets.indexOf(id)/pockets.length);
      path(c,[0,-201,11,-190,0,-175,-11,-190],'#ffde64','#fffce1',2);
      c.restore();
    }
    c.restore();
    circle(c,0,0,280,linear(c,-190,-192,192,190,'#fff6dd25','#00000000','#ffffff00','#10072018'));
    if(lit){
      c.save(); c.shadowColor='#cc8623';c.shadowBlur=18;
      circle(c,0,-219,24,colors[color(n)],'#fff8ad',4); c.restore();
      circle(c,0,0,76,colors[color(n)],outer,7);
      circle(c,0,0,66,null,'#fff6c26b',2);
      c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffaed';
      c.font='bold 84px Georgia,serif';c.fillText(String(n),0,0);
      c.font='bold 25px Georgia,serif';c.fillText(String(n),0,-219);
    }
    c.rotate(pos.ball);
    circle(c,3,-pos.r+5,14,'#08040ca0');
    circle(c,0,-pos.r,12,radial(c,-4,-pos.r-4,16,'white','#fffcdf','#bcaa87'));
    c.restore();
  }

  function roulette(ctx) {
    const {root,game,button,rand,sound}=ctx, v=game.variant, pockets=v===0?US:EU;
    const el=node('section','rw rw-roulette rw-v'+v), dial=node('div','rw-dial');
    const canvas=node('canvas','rw-wheel'), layer=node('canvas');
    canvas.width=canvas.height=layer.width=layer.height=600;
    canvas.setAttribute('aria-hidden','true');
    rotor(layer.getContext('2d'),pockets,v);
    const c=canvas.getContext('2d');
    const call=node('div','rw-call',dialNames[v]), list=node('div','rw-history');
    list.setAttribute('aria-label','Recent results');
    const badge=node('div','rw-caption',pockets.length+' pockets');
    const meta=node('div','rw-meta');meta.append(badge,call,list);dial.append(canvas,meta);
    const panel=node('div','rw-panel'), field=node('div','rw-felt');
    const book=bets(v), types=[...new Set(book.map(b=>b.type))];
    const menus=node('div','rw-menus');
    const kind=picker('Bet type',types.map(type=>[type,type])), group=picker('Bet selection',[]);
    const readout=node('div','rw-readout'); readout.setAttribute('aria-live','polite');
    const buttons=[];
    function key(i,label,where,cls) {
      const b=book[i], cell=node('button','rw-key '+cls,label || b.label);
      cell.type='button';cell.dataset.bet=i;cell.style.gridArea=where;
      cell.setAttribute('aria-label',b.type+' '+b.label);
      cell.addEventListener('click',()=>choose(i));
      buttons.push([cell,i]);field.append(cell);
    }
    const idx=n=>book.findIndex(b=>b.type==='Straight' && b.numbers[0]===n);
    key(idx(0),'',v===0?'3 / 1 / 5 / 2':'1 / 1 / 5 / 2','rw-green');
    if(v===0) key(idx('00'),'','1 / 1 / 3 / 2','rw-green');
    for (let n=1;n<=36;n++) {
      const row=[1,3,2][n%3];
      key(idx(n),'',row+' / '+(2+Math.floor((n-1)/3)),'rw-'+color(n));
    }
    for (let j=0;j<3;j++) {
      key(9+j,'2:1',(3-j)+' / 14','rw-out');
      key(6+j,'','4 / '+(2+4*j)+' / 5 / span 4','rw-out');
    }
    [2,3,0,1,4,5].forEach((i,j)=>key(i,'','5 / '+(2+j*2)+' / 6 / span 2',i<2?'rw-'+['red','black'][i]:'rw-out'));
    const spin=button('Spin',start,true);spin.classList.add('rw-spin');
    const footer=node('div','rw-footer');footer.append(readout,spin);
    menus.append(kind,group);panel.append(menus,field,footer);el.append(dial,panel);root.append(el);
    let current, busy=false, ended=false, raf, target=0, bonus=[];
    function choose(i,quiet=false) {
      if (busy || ended || !book[i]) return;
      const bet=book[i];
      if (!current || current.type!==bet.type) {
        kind.value=bet.type;
        group.replaceChildren(...book.flatMap((b,j)=>b.type===bet.type?[new Option(b.label,j)]:[]));
      }
      group.value=String(i);
      current=bet;
      for (const [b,j] of buttons) {
        const hit=book[j].type==='Straight' && bet.numbers.includes(book[j].numbers[0]);
        b.setAttribute('aria-pressed',String(i===j));
        b.classList.toggle('rw-hit',hit);
      }
      if(!quiet) sound('click');
      const multiple=v===2 && bet.type==='Straight'?'30× / 104':bet.gross;
      readout.replaceChildren(node('strong','',multiple+'× return'),node('small','',bet.numbers.length+' of '+pockets.length+' pockets'));
    }
    kind.onchange=()=>choose(book.findIndex(b=>b.type===kind.value));
    group.onchange=()=>choose(Number(group.value));
    function lock(state) {
      busy=spin.disabled=kind.disabled=group.disabled=state;
      spin.textContent=state?'Spinning…':'Spin';
      for(const [b] of buttons) b.disabled=state;
    }
    let lastPos=position(pockets,0,0);
    function start() {
      if (busy || ended) return;
      const stake=ctx.stake(), result=pockets[rand(pockets.length)], stars=v===2?bonusNumbers(rand):[];
      if (!ctx.begin()) return;
      lock(true);target=result;bonus=stars;
      call.textContent=bonus.length?'Boost '+bonus.join(' · '):'Ball in play';
      const startTime=performance.now(), duration=!ctx.motion?400:v===3?920:3100;
      let lastTick=0, lastIndex=-1;
      const from=lastPos.angle%TAU;
      function frame(){
        if(ended || !busy) return;
        const t=clamp((performance.now()-startTime)/duration);
        if(ctx.motion || t===1){
          lastPos=position(pockets,target,t);
          lastPos.angle+=from*(1-t)**3;
          wheelFace(c,layer,lastPos,target,t===1,bonus,pockets);
          const tick=Math.round((lastPos.angle-lastPos.ball)/1.6);
          if(t<1 && tick!==lastIndex && performance.now()-lastTick>85) {
            sound('tick');lastIndex=tick;lastTick=performance.now();
          }
        }
        if(t<1) {raf=requestAnimationFrame(frame);return;}
        const factor=pays(v,current,target,bonus);
        const text=target+' '+color(target);
        call.textContent=bonus.length?'Boost '+bonus.join(' · '):text;
        list.prepend(node('span','rw-'+color(target),String(target)));
        if(list.childElementCount>5) list.lastElementChild.remove();
        lock(false);
        ctx.finish(stake*factor,text+' · '+current.label+(factor===.5?' · half returned':factor?' · '+factor+'×':' · no match'));
      }
      raf=requestAnimationFrame(frame);
    }
    choose(0,true);
    wheelFace(c,layer,lastPos,0,false,[],pockets);
    return ()=>{ended=true;cancelAnimationFrame(raf);el.remove();};
  }

  // The illustration follows a tracking camera. Every layer moves at its own
  // speed. These repeatable coordinates are decoration and never supply a draw.
  const noise=i=>((Math.sin(i*7.591+1.73)*15489.131)%1+1)%1;
  const mod=(x,n)=>((x%n)+n)%n;
  const sky=[
    ['#100e30','#5d2739','#ec7729','#ffcb57','#3a1525'],
    ['#06091d','#162665','#5a47be','#ff70ab','#160d36'],
    ['#190c25','#4e1730','#ce2523','#ffac44','#360f25'],
    ['#070a22','#291567','#9b2689','#ff7277','#160935'],
    ['#071634','#105680','#40c9d6','#effdec','#1c3870']
  ];
  const sparks=['#ffda68','#82f6ff','#ff9044','#fd70dc','#a6fff4'];
  function glow(c,x,y,r,rgb) {
    circle(c,x,y,r,radial(c,x,y,r,rgb+'cd',rgb+'45',rgb+'00'));
  }
  function flare(c,x,y,r,ink) {
    glow(c,x,y,2*r,ink);
    path(c,[x-r,y,x-r*.13,y-r*.13,x,y-r*1.5,x+r*.13,y-r*.13,x+r,y,x+r*.13,y+r*.13,x,y+r*1.5,x-r*.13,y+r*.13],'#fffde2');
  }
  function ridge(c,w,y,t,seed,height,paint,snowy) {
    const step=125,off=mod(t,step),first=Math.floor(t/step);
    for (let i=-1;i<=w/step+1;i++) {
      const j=i+seed+first, x=i*step-off, high=y-height*(.38+.62*noise(j));
      const base=y+8*noise(j);
      path(c,[x-step,base,x-25,high+12,x,high,x+21,high+24,x+56,high+47,x+step,y,x+step,380,x-step,380],paint);
      path(c,[x-step,base,x-25,high+12,x,high,x-2,high+32,x-18,high+48,x-21,high+75,x-53,y+34,x-step,y+39],'#08102d66');
      if(snowy){
        path(c,[x-60,high+46,x-25,high+12,x,high,x+21,high+24,x+56,high+47,x+29,high+35,x+36,high+52,x+3,high+21,x-14,high+35,x-11,high+18,x-30,high+27],'#e6fbff');
        path(c,[x,high,x+21,high+24,x+65,high+54,x+86,y,x+63,y-24,x+36,high+56,x+16,high+38],'#78d4ff85');
      } else path(c,[x-30,high+16,x,high,x+21,high+24,x+65,high+56,x+17,high+28,x-3,high+7],'#ffa44177');
    }
  }
  function backdrop(c,v,w,t) {
    const colors=sky[v];
    c.fillStyle=linear(c,0,0,0,360,...colors);c.fillRect(0,0,w,360);
    const sunX=w*.72;
    glow(c,sunX,160,240,sparks[v]);
    for(let j=0;j<118;j++){
      const x=mod(noise(j)*w-t*3,w),y=noise(j+239)*207;
      c.globalAlpha=.6+Math.sin(j+t*1.2)*.24;
      if (j%19===0) flare(c,x,y,3+noise(j)*4,sparks[v]);
      else circle(c,x,y,noise(j+11)*1.4,'#fffde3');
    }
    c.globalAlpha=1;
    if(v===1) {
      const x=w*.45;
      glow(c,x,323,193,'#ffaacc');
      circle(c,x,323,129,radial(c,x+66,246,136,'#ffddc6','#9c5ece','#292355','#100e2c'),'#ffc9e1',3);
      c.save(); c.translate(x,323); c.rotate(-.3);
      for (let i=0;i<9;i++) {
        c.strokeStyle=i%2?'#ffb0e099':'#ffdbefbb'; c.lineWidth=i%3+1;
        c.beginPath(); c.ellipse(0,0,179+i*6,32+i*2,0,-.4,Math.PI+.4); c.stroke();
      }
      c.restore();
      circle(c,w*.86,76,34,radial(c,w*.89,66,50,'#ffdd95','#c166ab','#382c78'));
      return;
    }
    if(v===3) {
      const sx=w*.67;
      c.save();c.beginPath(); c.arc(sx,191,111,0,TAU); c.clip();
      c.fillStyle=linear(c,0,81,0,300,'#fff59c','#ff6e51','#fa147f');
      c.fillRect(sx-115,70,230,85);
      for(let i=0;i<14;i++) c.fillRect(sx-115,157+i*12,230,11-i*.6);
      c.restore();
      for(let i=0;i<=w/36+1;i++) {
        const j=i+Math.floor(t*56/36),x=i*36-mod(t*56,36),h=32+noise(j)*98;
        c.fillStyle=linear(c,0,220-h,0,220,'#271457','#080d2f');
        c.fillRect(x,220-h,35,h);c.fillRect(x+8,220-h-7,15,10);
        c.fillRect(x+13,220-h-19,1,21);
        for(let z=0;z<14;z++){
          if(noise(j*9+z)>.6) continue;
          c.fillStyle=(z+j)%2?'#44e5ff66':'#ff799a99';
          c.fillRect(x+4+(z%3)*10,228-h+Math.floor(z/3)*8,6,3);
        }
      }
      c.fillStyle=linear(c,0,219,0,360,'#0b0a1b','#291748','#092b57');c.fillRect(0,219,w,145);
      c.fillStyle='#7ce4fa'; c.fillRect(0,224,w,2);
      for(let i=0;i<9;i++) {
        const x=mod(i*152-530*t,1368)/1368*(w+190)-180;
        path(c,[x,314,x+126,314,x+107,321,x-19,321],'#73fbff88');
        path(c,[x+15,336,x+162,336],null,'#ff3dab77',3);
        path(c,[x-21,229,x+62,229],null,'#fba5fa',3);
      }
      return;
    }
    const snowy=v===4;
    if (snowy) {
      for(let j=0;j<3;j++){
        c.beginPath(); c.moveTo(0,0);
        for(let x=0;x<w+6;x+=5) {
          const amount=75-j*14+Math.sin(x*.014+j*.33+.55*t)*30+Math.sin(x*.031)*15;
          c.lineTo(x,amount);
        }
        c.lineTo(w,0);c.closePath();
        c.fillStyle=linear(c,0,0,0,109,'#30a8fa00','#64ffdd25','#bffcf317');c.fill();
      }
    }
    circle(c,sunX,170,80,linear(c,0,90,0,242,'#fffeea',snowy?'#89f6ff':'#ffb343'));
    ridge(c,w,270,t*14,9,157,snowy?'#5188b0':v===0?'#944230':'#a32f29',snowy);
    ridge(c,w,310,t*29,31,124,snowy?'#214773':'#40182c',snowy);
    if(snowy){
      for(let i=0;i<w/20+1;i++){
        const x=i*20-mod(t*43,20),h=26+noise(i+Math.floor(t*43/20))*48;
        for(let j=0;j<3;j++) path(c,[x,278-h+j*15,x-16,331-h+j*15,x+16,331-h+j*15],'#0c2952');
      }
      path(c,[0,263,w,316,w,370,0,370],linear(c,0,268,0,360,'#fff','#75c6ed'));
      for(let j=0;j<30;j++){
        const x=mod(noise(j)*w-t*213,w), y=280+54*x/w+noise(j+15)*35;
        path(c,[x,y,x+21,y+2],null,'#f4ffff',3);
      }
    } else if(v===0) {
      c.fillStyle=linear(c,0,270,0,365,'#ffc664','#b64025','#401527'); c.fillRect(0,270,w,95);
      for(let i=0;i<100;i++) {
        const x=mod(noise(i+11)*w-t*86,w),y=271+noise(i*7)*89;
        path(c,[x,y,x+5+41*noise(i),y],null,i%2?'#ffcc6299':'#fff2aa88',i%4+1);
      }
      for (const edge of [0,w]) {
        const d=edge===0?1:-1;
        const width=w*.19;
        c.save(); c.translate(edge,0); c.scale(d,1);
        path(c,[0,91,width*.61,161,width*.8,194,width*.87,278,width*.97,293,width*.66,314,0,344],'#31142a');
        for (let j=0;j<27;j++){
          const x=width*(.2+.02*j), base=163+Math.sin(j*.18)*10;
          const spread=8+width*.002*j,baseX=x+spread;
          c.beginPath();c.moveTo(x,base);
          c.bezierCurveTo(x+24,base+19,baseX-7,269,baseX+9,295);
          c.lineTo(baseX-4,295);c.bezierCurveTo(x-8,259,x+8,base+19,x-8,base);c.closePath();
          c.fillStyle=linear(c,0,base,0,297,'#ffed9d',j%3?'#d7652c':'#ffb32a','#ef7835','#ffebb1');c.fill();
          c.fillStyle='#fff0b5ac';
          c.fillRect(baseX-3,base+19+mod(j*37+t*89,84),.8,9+noise(j)*12);
        }
        for(let j=0;j<42;j++){
          const x=width*(.14+.83*noise(j)), y=291+noise(j+77)*12;
          circle(c,x,y,3+noise(j+82)*8,'#fff7b795');
          circle(c,x+4,y-mod(30*t+20*j,27),1+noise(j+77),'#fffac6b0');
        }
        glow(c,width*.61,293,61,'#ffcb30');
        path(c,[0,151,width*.3,185,width*.48,245,width*.46,281,width*.68,293,width*.61,306,width*.88,325,width*.35,341,0,355],linear(c,0,165,width*.64,307,'#4c1423','#2c0d18','#7e341e'));
        path(c,[0,244,width*.42,274,width*.32,294,width*.68,323,0,357],'#1a1020');
        path(c,[width*.3,185,width*.48,245,width*.46,281,width*.68,293,width*.49,291,width*.35,266],'#ff9c3877');
        c.restore();
      }
    } else {
      ridge(c,w,338,t*70,52,68,'#230f20',false);
      for(let i=0;i<8;i++){
        const x=mod(i*283+t*180,w+180)-94, y=mod(i*127+t*52,246);
        path(c,[x-82,y-24,x,y,x-30,y-7],linear(c,x-78,y,x,y,'#ed411500','#ffdd7c'));
        glow(c,x,y,9,'#ffcc43');
      }
    }
  }
  function coin(c,t) {
    c.save(); c.scale(.8+.17*Math.sin(t*1.9),1); c.rotate(.14*Math.sin(t*2.1));
    glow(c,0,0,125,'#ffab28');
    for (let i=13;i>0;i--) circle(c,-i,5,78,i%2?'#944212':'#d87910');
    circle(c,0,0,78,gilt(c,70),'#fff589',3);
    circle(c,0,0,63,radial(c,-26,-43,113,'#ffdd53','#ffa40c','#a94605'),'#803c0a',4);
    circle(c,0,0,58,null,'#fff8ac',2);
    for(let j=0;j<54;j++) {c.fillStyle='#773609';c.fillRect(-1,-75,2,7);c.rotate(TAU/54);}
    c.fillStyle='#9b4105';c.font='900 112px Georgia,serif';c.textAlign='center';c.textBaseline='middle';
    c.fillText('4',2,11); c.fillStyle=gilt(c,47); c.fillText('4',0,7);
    c.strokeStyle='#fff2a6';c.lineWidth=2;c.strokeText('4',0,7);
    flare(c,46,-58,18+Math.sin(t*4)*5,'#fff48b');
    c.restore();
  }
  function rocket(c,t) {
    c.save(); c.rotate(.68);
    glow(c,0,72,74,'#17cfff');
    for(let j=0;j<5;j++){
      const end=150-j*12+Math.sin(t*28+j)*15, radius=24-j*4;
      path(c,[-radius,65,0,end,radius,65],linear(c,0,65,0,end,'#f3ffff','#68f5ff','#4086ff00'));
    }
    const silver=linear(c,-26,0,27,0,'#a1c4ec','#fff','#dbf8ff','#576694','#344565');
    const blue=linear(c,-31,0,26,0,'#103274','#2e8dd9','#15236f','#022451');
    c.fillStyle=silver;c.fillRect(-17,49,34,20);
    for(let i=0;i<4;i++) {c.fillStyle=blue;c.fillRect(-18,52+i*4,36,2);}
    for(let d of [-1,1]){
      path(c,[d*14,2,d*40,29,d*43,66,d*17,49],blue,'#64ecff',2);
      path(c,[d*27,22,d*40,36,d*40,56,d*35,51],'#ff7169');
    }
    c.beginPath(); c.moveTo(0,-96);c.quadraticCurveTo(-43,-55,-20,49);c.lineTo(20,49);c.quadraticCurveTo(43,-55,0,-96);c.fillStyle=silver;c.fill();
    c.beginPath();c.moveTo(-22,-55);c.quadraticCurveTo(-16,-79,0,-96);c.quadraticCurveTo(16,-79,22,-55);
    c.quadraticCurveTo(0,-48,-22,-55);c.fillStyle=linear(c,-20,0,22,0,'#ff4b65','#ffc6b8','#f13b5e','#c6113c');c.fill();
    circle(c,0,-21,18,blue,'#113462',2);
    circle(c,0,-21,14,radial(c,-6,-28,25,'#f6ffff','#64f7ff','#0f427d','#19184b'),'#d1ffff',2);
    c.fillStyle=blue;c.fillRect(-22,35,44,9);c.fillStyle='#f74559';c.fillRect(-22,31,44,3);
    path(c,[-12,16,0,2,12,16,0,11],'#1352a8');
    flare(c,0,75,15,'#d8f8ff'); c.restore();
  }
  function meteor(c,t) {
    c.save(); c.rotate(.55);
    for (let j=0;j<30;j++){
      const y=55*Math.sin(j*6.1), length=110+noise(j)*247+Math.sin(t*17+j)*18;
      path(c,[-length,y*.75+Math.sin(j)*28,-7,y-13,18,y+10],linear(c,-length,y,-40,y,'#d6330300','#ff5a1e8f',j%2?'#fff391':'#ffa110'));
    }
    glow(c,0,0,125,'#ffb129');
    c.rotate(t*.63);const edges=[];
    for(let j=0;j<13;j++){
      const r=50+noise(j+49)*20;edges.push([Math.cos(j*TAU/13)*r,Math.sin(j*TAU/13)*r]);
    }
    path(c,edges.flat(),'#f6690f','#fff288',8);
    for(let j=0;j<13;j++){
      const a=edges[j],b=edges[(j+1)%13];
      const center=[a[0]*.49+noise(j)*12,a[1]*.65];
      path(c,[0,0,...a,...b],j%2?'#531321':'#832225');
      path(c,[0,0,...center,...b],j%2?'#24132a':'#37121c');
      if(j%3)path(c,[...a,...center,b[0]*.18,b[1]*.24],null,linear(c,...a,0,0,'#ffeb7d','#fc5a06','#9c2422'),2.5);
    }
    for (let j=0;j<12;j++){
      const x=66*noise(j+66)-33,y=66*noise(j+70)-33,r=3+8*noise(j);
      circle(c,x,y,r,radial(c,x-2,y-2,r,'#130e22','#261329','#682424'));
    }
    glow(c,-12,34,17,'#ff892a');
    c.restore();
  }
  function racer(c,t) {
    c.save(); c.translate(-10,6);c.scale(1.07,1.07);
    const metal=linear(c,0,-43,0,39,'#fff3df','#ff7793','#e62f8c','#591259','#200e4d','#0e082f');
    for(let j=0;j<5;j++) path(c,[-260,6+j*5,-72,3+j*5],null,linear(c,-260,0,-72,0,'#fa00ca00','#ff68b9'),3);
    glow(c,-73,31,66,'#ff29c0');glow(c,65,34,62,'#287bff');
    path(c,[-112,30,-112,-5,-98,-15,-62,-19,-24,-44,26,-45,69,-17,105,-9,115,5,115,27,76,32,-62,33],metal,'#ffcdd6',2);
    path(c,[-60,-15,-22,-40,22,-41,59,-17],linear(c,0,-42,0,-16,'#4f97ed','#0b1741','#1a0d32'),'#6ae7fc',2);
    path(c,[-23,-41,-13,-41,-20,-14,-33,-14],'#110923');
    path(c,[-114,-14,-119,-23,-88,-23,-80,-14],'#fa327d','#ffae99',2);
    path(c,[-68,3,82,-8,-19,6,-47,22],'#101a43');
    path(c,[-40,24,101,20,-6,31,-63,30],'#4de7ff');
    path(c,[81,-7,109,-2,114,4,92,3],'#fff9be');
    path(c,[-113,-5,-81,-3,-88,2,-112,2],'#ffda80');
    path(c,[106,-4,199,10,189,18,108,5],linear(c,106,0,195,0,'#cafaffba','#b5fcff00'));
    for(const x of [-72,73]) {
      circle(c,x,27,24,'#0d0a21','#271341',3);
      circle(c,x,27,17,'#203269','#80f8ff',2.5);
      c.save(); c.translate(x,27);c.rotate(t*9);
      for(let j=0;j<7;j++){path(c,[-2,0,4,-16,10,-11,4,0],'#a1d9ef');c.rotate(TAU/7);}
      circle(c,0,0,5,'#080923','#fc77ce',2);c.restore();
    }
    flare(c,107,-1,12,'#fff2a2');c.restore();
  }
  function rider(c,t) {
    c.save();c.rotate(-.19+Math.sin(t*1.8)*.14);
    for(let i=0;i<50;i++) {
      const dist=mod(211*t+i*53,207);
      circle(c,-65-dist,58+noise(i+7)*dist*.67-26,noise(2*i+1)*5,'#e6fbffcf');
    }
    path(c,[-100,54,-77,65,83,65,103,51,91,68,82,73,-80,73,-96,66],'#162d53','#60f6ff',3);
    path(c,[-50,63,-30,42,-46,12,-22,-2,18,0,45,24,42,46,64,55,62,64,21,63,17,36,-7,28,-10,52,-28,64],'#10243e','#92e5ec',2);
    path(c,[-44,5,-31,-42,-20,-56,4,-66,29,-48,12,-4,-2,7,-30,14],linear(c,-37,-42,14,4,'#fff08b','#ff9928','#f43120'),'#ffcf72',2);
    path(c,[-8,-57,6,-65,41,-41,84,-51,89,-40,40,-23,3,-36],'#ff8522');
    path(c,[-15,-51,-59,-28,-84,-43,-91,-32,-58,-9,-8,-32],'#ff952d');
    path(c,[-34,-30,-24,-37,-6,11,-16,14],'#e7ffed');
    circle(c,14,-76,21,'#132645','#ddfffa',3);
    path(c,[11,-83,37,-81,36,-69,22,-66,9,-73],linear(c,11,-73,36,-73,'#1ab5ed','#d7fffc','#20ccdf'));
    circle(c,87,-47,8,'#163449');circle(c,-89,-39,8,'#163449'); c.restore();
  }
  function scene(c,w,v,t,progress,ended) {
    backdrop(c,v,w,t);
    const x=w*(v===3 ? .68 : .71)+(progress-.4)*w*.09;
    const y=v===3 ? 247+Math.sin(t*9)*1.4 : 171+Math.sin(t*1.8)*9 + [0,-38,43,0,-28][v]*(progress-.4);
    for (let i=0;i<36;i++) {
      const d=mod(i*173+t*115,w), py=noise(i+71)*360;
      path(c,[w-d,py,w-d+2+noise(i)*19,py+(v===2?-8:v===4?5:0)],null,sparks[v]+'63',1.6);
    }
    c.save();c.translate(x,y);const zoom=clamp(w/610)*(.97+.06*progress); c.scale(zoom,zoom);
    [coin,rocket,meteor,racer,rider][v](c,t);
    c.restore();
    c.fillStyle=linear(c,0,0,w*.7,0,'#050a21e8','#050a2199','#050a2100'); c.fillRect(0,0,w,360);
    c.fillStyle=linear(c,0,265,0,360,'#03061600','#030616cc'); c.fillRect(0,264,w,96);
    if(ended){c.fillStyle='#0b0a2638'; c.fillRect(0,0,w,360);}
  }

  function crash(ctx) {
    const {root,game,button,sound}=ctx, v=game.variant, track=tracks[v];
    const el=node('section','rw rw-crash'), screen=node('div','rw-screen'), canvas=node('canvas','rw-canvas');
    el.style.setProperty('--rw-tone',sparks[v]);
    canvas.setAttribute('aria-hidden','true');
    const c=canvas.getContext('2d');
    const hud=node('div','rw-hud'), badge=node('div','rw-caption',track.name), number=node('strong','rw-number','1.00×');
    const caption=node('div','rw-note'), rail=node('div','rw-rail'), fill=node('div','rw-fill');
    const mark=node('span','rw-flag');
    hud.append(badge,number,caption);
    rail.append(fill,mark);screen.append(canvas,hud,rail);
    const controls=node('div','rw-controls'), field=node('label','rw-target');
    const choices=track.goals.map(n=>[n,(n/100).toFixed(2)+'×']);
    if(v===0) choices.push(['split','Split 1.5× / 3×']);
    const menu=picker('Auto-collect at',choices); menu.value='200';
    const probability=node('small','rw-probability');
    field.append(node('span','rw-label','Auto-collect'),menu);
    const launch=button('Launch',start,true), collect=button('Collect',take,true);
    launch.classList.add('rw-launch');collect.classList.add('rw-collect');collect.disabled=true;
    controls.append(field,probability,launch,collect);
    el.append(screen,controls);root.append(el);
    let frameId, clockId, unlockId, active=false, closed=false, bust=0, stake=0, born=0, target, split, bank=0;
    let lastValue=-1,lastPaint=0, artworkTime=0, progress=0, lost=false;
    function paint(){
      const ratio=Math.min(window.devicePixelRatio || 1,2);
      const w=screen.clientWidth||720,h=screen.clientHeight||275;
      const width=Math.round(w*ratio), height=Math.round(h*ratio);
      if(canvas.width!==width || canvas.height!==height){canvas.width=width;canvas.height=height;}
      const scale=height/360;
      c.setTransform(scale,0,0,scale,0,0);
      scene(c,width/scale,v,artworkTime,progress,lost);
    }
    const observer=typeof ResizeObserver==='function' ? new ResizeObserver(()=>{if(!closed)paint();}) : null;
    observer?.observe(screen);
    function setGoal(){
      if (active || closed) return;
      split=menu.value==='split'; target=split?300:Number(menu.value);
      if(!track.goals.includes(target)){target=200;menu.value='200';}
      mark.textContent=split?'½ at 1.50×  ·  ½ at 3×':(target/100).toFixed(2)+'×';
      probability.textContent=split?'65.33% / 32.67% reach each target':odds(target).toFixed(2)+'% reach target';
      caption.textContent=split?'Bank half, then keep climbing':'Collect early or at target';
      lost=false;progress=0;artworkTime=0;
      badge.textContent=track.name;number.textContent='1.00×';fill.style.width='0%';
      el.classList.remove('rw-lost','rw-taken');paint();
    }
    menu.onchange=setGoal;setGoal();
    function start(){
      if(active || closed || launch.disabled) return;
      setGoal();
      stake=ctx.stake();
      const draw=limit(ctx.rand(1000000)+1);
      if(!ctx.begin()) return;
      bust=draw;born=performance.now();bank=0;lastValue=-1;
      active=launch.disabled=menu.disabled=true;collect.disabled=false;
      lastPaint=0;
      badge.textContent=track.name;
      clockId=setTimeout(()=>advance(false),21000);
      sound('deal');
      advance(false);
    }
    function take(){advance(true);}
    function advance(manual) {
      if(!active || closed) return;
      const now=performance.now(),elapsed=(now-born)/1000;
      const r=phase(v,elapsed,target,bust,split,manual);
      if (r.bank && !bank) {
        bank=r.bank;
        if(!r.done)sound('deal');
      }
      if (r.done || lastValue!==r.shown) {
        if(!r.done && lastValue>0 && track.goals.some(n=>lastValue<n && r.shown>=n)) sound('tick');
        lastValue=r.shown;
        number.textContent=(r.shown/100).toFixed(2)+'×';
        progress=clamp(Math.log(r.shown/100)/Math.log(target/100));
        fill.style.width=(progress*100).toFixed(2)+'%';
        caption.textContent=bank?'Half banked at 1.50×':'Collect early or at target';
        collect.textContent='Collect '+credits(r.gross,stake).toFixed(2);
      }
      if (r.done || (ctx.motion && now-lastPaint>=32)) {
        lastPaint=now;artworkTime=ctx.motion?elapsed:0;lost=r.lost;paint();
      }
      if(!r.done){frameId=requestAnimationFrame(()=>advance(false));return;}
      active=false;cancelAnimationFrame(frameId);clearTimeout(clockId);
      menu.disabled=false;collect.disabled=true;collect.textContent='Collect';
      // Absorb a second tap even when the draw stopped on the opening frame.
      if(elapsed<.4) unlockId=setTimeout(()=>{launch.disabled=false;},400-elapsed*1000);
      else launch.disabled=false;
      const verdict=r.lost?'Stopped':r.shown===target?'At target':'Collected';
      el.classList.add(r.lost?'rw-lost':'rw-taken');
      badge.textContent=verdict;
      caption.textContent=r.lost?(bank?'Half protected at 1.50×':'No return'):r.gross.toFixed(3).replace(/0$/,'')+'× total return';
      ctx.finish(credits(r.gross,stake),verdict+' at '+number.textContent+(bank?' · half banked at 1.50×':''));
    }
    return ()=>{closed=true;observer?.disconnect();cancelAnimationFrame(frameId);clearTimeout(clockId);clearTimeout(unlockId);el.remove();};
  }
  if (typeof module!=='undefined' && module.exports) {
    module.exports={EU,US,color,bets,pays,bonusNumbers,position,limit,odds,rise,phase,credits,rules,tracks,rotor,wheelFace,scene,crash,roulette};
  }
  if (typeof window!=='undefined') {
    const app=window.Arcade=window.Arcade||{};
    app.wheel=ctx=>ctx.game.type==='roulette'?roulette(ctx):crash(ctx);
    app.wheelRules=rules;
  }
})();
