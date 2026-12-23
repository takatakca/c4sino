/* Persistent virtual credits in hundredths. Past returns never affect game draws. */
(() => {
  'use strict';
  const A = window.Arcade;
  const word = new Uint32Array(1);
  A.rand = max => {
    if (!Number.isInteger(max) || max < 1 || max > 0x100000000) throw new RangeError('Random bound');
    const limit = 0x100000000 - (0x100000000 % max);
    do { crypto.getRandomValues(word); } while(word[0] >= limit);
    return word[0] % max;
  };
  const KEY='c4free.rounds.v3';
  const whole=n=>Number.isSafeInteger(n)&&n>=0;
  // Chantier 5 (Matt 2026-12-22): permanent GRAND/MAJOR/MINOR/MINI bar, WAR model.
  // Local virtual-credit pots only (this browser, not shared). Seeds are house-funded
  // free credits. Contribution is a % of the amount actually wagered each settled
  // round; it is not deducted on top of the stake. Each tier drops in full to the
  // player whose round pushes the pot to its secret must-drop threshold, drawn
  // uniformly between 25% and 100% of the seed-to-cap range, then resets to seed.
  const TIERS=[
    {name:'MINI',seed:10000,cap:50000,rate:8},
    {name:'MINOR',seed:50000,cap:250000,rate:6},
    {name:'MAJOR',seed:250000,cap:1000000,rate:4},
    {name:'GRAND',seed:1000000,cap:5000000,rate:2}
  ]; // seed/cap in hundredths; rate in per-mille of wagered amount (0.8/0.6/0.4/0.2%)
  A.tierSpec=TIERS.map(t=>({name:t.name,seed:t.seed/100,cap:t.cap/100,rate:t.rate/10}));
  const tierThreshold=t=>t.seed+Math.floor((t.cap-t.seed)/4)+A.rand(Math.floor((t.cap-t.seed)*3/4)+1);
  const initialTiers=()=>({net:0,pots:TIERS.map(t=>t.seed),thresholds:TIERS.map(tierThreshold),carry:[0,0,0,0],awards:0,last:null});
  const fresh=()=>({version:3,balance:100000,rounds:0,refills:0,net:0,pending:null,stats:{},history:[],pots:{},tiers:initialTiers(),streamer:initialStreamer()});
  // Chantier 10 streamer cashback (Matt 2026-12-22): 5% of the amount actually
  // wagered on rounds settled while Streamer Mode is ON, credited immediately at
  // settlement in virtual credits, cap 500 credits per round, no wagering, no
  // expiry, no cash value, no withdrawal. Journal kept for verification.
  const STREAMER_RATE=5,STREAMER_CAP=50000; // percent, cap in hundredths
  const initialStreamer=()=>({net:0,wagered:0,paid:0,rounds:0,journal:[]});
  const initialClub=()=>({net:0,tickets:1,since:Date.now(),bank:25000,claimed:[],pass:false,tour:null,scores:[],events:0});
  // Missions are verified against real settled play only (Matt 2026-12-22):
  // progress is derived from stats/cup scores, claim re-checks the condition
  // at claim time, one ticket per mission ever on this storage.
  const missions=[
    ['Opening night','Finish one game',s=>s.rounds>=1,s=>[Math.min(s.rounds,1),1]],
    ['Explorer','Complete rounds in three titles',s=>Object.keys(s.stats).length>=3,s=>[Math.min(Object.keys(s.stats).length,3),3]],
    ['Double bill','Try two game categories',s=>new Set(Object.keys(s.stats).map(id=>A.byId(id).type)).size>=2,
      s=>[Math.min(new Set(Object.keys(s.stats).map(id=>A.byId(id).type)).size,2),2]],
    ['Studio tour','Discover five different titles',s=>Object.keys(s.stats).length>=5,s=>[Math.min(Object.keys(s.stats).length,5),5]],
    ['Finale','Finish a five-round local cup',s=>s.club.scores.length>0,s=>[s.club.scores.length?5:(s.club.tour?s.club.tour.length:0),5]]
  ];
  function clubPot(c,now=Date.now()){
    // A browser-local award. Time adds one hundredth per three seconds.
    return Math.min(125000,c.bank+Math.max(0,Math.floor((now-c.since)/3000)));
  }
  function progress(state,stake,paid){
    const c=state.club;
    const next={...c,bank:Math.min(125000,c.bank+25)};
    if(c.tour){
      const points=Math.min(500,Math.floor(paid*100/stake));
      const scores=[...c.tour,points];
      if(scores.length===5){
        next.tour=null;
        next.scores=[{score:scores.reduce((x,y)=>x+y,0),time:Date.now()},...c.scores].sort((a,b)=>b.score-a.score).slice(0,8);
      }else next.tour=scores;
    }
    return next;
  }
  function valid(s){
    if(!s||s.version!==3||![s.balance,s.rounds,s.refills].every(whole)||!Number.isSafeInteger(s.net))return false;
    if(!s.stats||!s.pots||!Array.isArray(s.history)||s.history.length>100)return false;
    if(!s.history.every(e=>e&&typeof e.label==='string'&&Number.isFinite(e.balance)&&Number.isFinite(e.delta)
      &&whole(e.time)&&(!e.id||(whole(e.id)&&Number.isFinite(e.cost)&&Number.isFinite(e.paid)&&typeof e.message==='string'))))return false;
    const c=s.club;
    if(!c||!Number.isSafeInteger(c.net)||![c.tickets,c.since,c.bank,c.events].every(whole)||
      !Array.isArray(c.claimed)||!Array.isArray(c.scores)||c.scores.length>8||c.scores.some(x=>!whole(x?.time)||!whole(x?.score))||
      (c.tour!==null&&(!Array.isArray(c.tour)||c.tour.length>=5||!c.tour.every(whole))))return false;
    let diff=0,count=0;
    for(const [id,r] of Object.entries(s.stats)){
      if(!A.byId(id)||!r||![r.cost,r.paid,r.n].every(whole)||!r.cost||!r.n)return false;
      count+=r.n;diff+=r.paid-r.cost;
    }
    for(const [id,p] of Object.entries(s.pots))if(A.byId(id.split('/')[0])?.type!=='slots'||!/^.+\/(1|2|5|10|20|50|100)$/.test(id)||!whole(p)||p<100000)return false;
    const tr=s.tiers;
    if(!tr||!Number.isSafeInteger(tr.net)||!whole(tr.awards)||!Array.isArray(tr.pots)||!Array.isArray(tr.thresholds)||
      tr.pots.length!==4||tr.thresholds.length!==4||!Array.isArray(tr.carry)||tr.carry.length!==4||!tr.carry.every(x=>whole(x)&&x<1000)||
      !TIERS.every((t,i)=>whole(tr.pots[i])&&tr.pots[i]>=t.seed&&whole(tr.thresholds[i])&&
        tr.thresholds[i]>=t.seed+Math.floor((t.cap-t.seed)/4)&&tr.thresholds[i]<=t.cap&&tr.pots[i]<tr.thresholds[i]))return false;
    const a=s.pending;
    if(a&&(!A.byId(a.game)||a.id!==s.rounds+1||!whole(a.cost)||!whole(a.risk)||!a.risk||a.risk>a.cost))return false;
    const st=s.streamer;
    if(!st||!Number.isSafeInteger(st.net)||![st.wagered,st.paid,st.rounds].every(whole)||!Array.isArray(st.journal)||st.journal.length>50||
      !st.journal.every(e=>e&&whole(e.time)&&typeof e.game==='string'&&whole(e.wagered)&&whole(e.amount)))return false;
    return count===s.rounds&&diff===s.net&&s.balance===100000*(1+s.refills)+s.net+c.net+tr.net+st.net-(a?.cost||0);
  }
  // The browser holds an exclusive Web Lock while a writer is connected. The
  // snapshot guard also refuses edits from stale pages restored by back/forward.
  A.wallet = (storage=null) => {
    let raw=storage?.getItem(KEY)??null,streamerOn=false;
    let state=raw===null?fresh():JSON.parse(raw),fault='';
    if(state&&state.club===undefined)state.club=initialClub();
    if(state&&state.tiers===undefined)state.tiers=initialTiers();
    if(state&&state.streamer===undefined)state.streamer=initialStreamer();
    if(!valid(state))throw Error('The local credits file is inconsistent.');
    function commit(next){
      if(fault||!valid(next))return false;
      try{
        if(storage){
          if(storage.getItem(KEY)!==raw){
            fault='Credits changed in another tab. Reload this game.';return false;
          }
          const data=JSON.stringify(next);
          storage.setItem(KEY,data);raw=data;
        }
        state=next;return true;
      }catch{
        fault='Credits could not be saved. Free some browser storage and reload.';return false;
      }
    }
    const record=(s,row)=>[{...row,balance:s.balance/100,time:Date.now()},...s.history.slice(0,99)];
    function settle(id,gross,message,actual,pot){
      const a=state.pending;
      if(!a||a.id!==id||!Number.isFinite(gross)||gross<0)return false;
      const risk=actual===undefined?a.cost:actual*100;
      if(actual!==undefined&&!Number.isFinite(actual)||!whole(risk)||risk<=0||risk>a.cost)return false;
      const returned=Math.round(gross*100),paid=returned-(a.cost-risk);
      if(!whole(paid)||!whole(state.balance+returned))return false;
      const delta=paid-risk;
      const tiers={...state.tiers,pots:state.tiers.pots.slice(),thresholds:state.tiers.thresholds.slice(),carry:state.tiers.carry.slice()};
      let tierAward=0;const tierNames=[];
      TIERS.forEach((t,i)=>{
        const due=tiers.carry[i]+risk*t.rate;tiers.pots[i]+=Math.floor(due/1000);tiers.carry[i]=due%1000; // exact % even at stake 1
        if(tiers.pots[i]>=tiers.thresholds[i]){
          tierAward+=tiers.pots[i];tierNames.push(t.name+' '+(tiers.pots[i]/100));
          tiers.pots[i]=t.seed;tiers.thresholds[i]=tierThreshold(t);tiers.awards++;
        }
      });
      tiers.net+=tierAward;
      tiers.last=tierAward?{names:tierNames,amount:tierAward/100,round:id}:state.tiers.last;
      let cashback=0;const streamer={...state.streamer,journal:state.streamer.journal.slice()};
      if(streamerOn){cashback=Math.min(STREAMER_CAP,Math.floor(risk*STREAMER_RATE/100));
        streamer.net+=cashback;streamer.wagered+=risk;streamer.paid+=cashback;streamer.rounds++;
        streamer.journal=[{time:Date.now(),game:a.game,wagered:risk,amount:cashback},...streamer.journal].slice(0,50);}
      const next={...state,rounds:id,balance:state.balance+returned+tierAward+cashback,net:state.net+delta,pending:null,tiers,streamer};
      next.club=progress(state,risk,paid);
      const prev=state.stats[a.game]||{cost:0,paid:0,n:0};
      next.stats={...state.stats,[a.game]:{cost:prev.cost+risk,paid:prev.paid+paid,n:prev.n+1}};
      if(pot!=null)next.pots={...state.pots,[a.game+'/'+a.stake]:pot};
      next.history=record(next,{id,label:A.byId(a.game).title,cost:risk/100,paid:(paid+tierAward+cashback)/100,delta:(delta+tierAward+cashback)/100,message:(String(message)+(tierAward?' · Progressive '+tierNames.join(' + ')+' credits':'')+(cashback?' · Streamer cashback '+(cashback/100)+' credits (5% wagered)':'')).slice(0,600)});
      return commit(next);
    }
    // An interrupted game cannot replay a draw or forfeit unused reservations.
    const pending=state.pending;
    if(pending){
      const result=pending.resolved||[(pending.cost-pending.risk)/100,'Interrupted round · unused reserve released',pending.risk/100];
      if(!settle(pending.id,...result))throw Error(fault);
    }
    return Object.freeze({
      get club(){
        const c=state.club;
        return {...c,claimed:c.claimed.slice(),scores:c.scores.map(x=>({...x})),tour:c.tour?.slice()??null,
          jackpot:clubPot(c)/100,level:['Pearl','Gold','Ruby','Diamond'][[1,3,5].filter(n=>c.claimed.length>=n).length],
          missions:missions.map(([title,desc,ready,progress],i)=>({title,desc,ready:ready(state),taken:c.claimed.includes(i),progress:progress(state)}))};
      },
      clubAction(action,i){
        if(state.pending)return false;
        const c={...state.club};
        let label;
        if(action==='pass'&&!c.pass&&state.rounds>=1){c.pass=true;c.tickets+=2;label='Free festival pass · 2 wheel tickets · verified after first settled round';}
        else if(action==='tour'&&!c.tour){c.tour=[];label='Local cup · Entered';}
        else if(action==='claim'&&Number.isInteger(i)&&missions[i]?.[2](state)&&!c.claimed.includes(i)){
          c.claimed=[...c.claimed,i];c.tickets++;label=missions[i][0]+' · 1 wheel ticket';
        }else return false;
        return commit({...state,club:c,history:record(state,{label,delta:0})});
      },
      wheel(mode){
        if(state.pending||!['ticket','single','double'].includes(mode))return null;
        const free=mode==='ticket',n=mode==='double'?2:1,c={...state.club},fee=free?0:n*2000;
        if(state.balance<fee||free&&!c.tickets)return null;
        const bank=clubPot(c),dial=free?[5,20,10,50,15,25,10,bank/100]:[4,24,6,64,10,22,8,14];
        const picks=Array.from({length:n},()=>A.rand(8));
        const paid=picks.reduce((t,x)=>t+Math.round(dial[x]*100),0),delta=paid-fee;
        if(free){
          c.tickets--;
          if(picks[0]===7){c.bank=25000;c.since=Date.now();}
        }
        c.net+=delta;c.events++;
        const next={...state,club:c,balance:state.balance+delta};
        const label=free&&picks[0]===7?'Club jackpot':free?'Ticket wheel':'Credit wheel';
        next.history=record(next,{label,message:'Cost '+fee/100+' · Returned '+picks.map(i=>dial[i]).join(' + ')+' credits',delta:delta/100});
        return commit(next)?{dial,picks,label,paid:paid/100,net:delta/100}:null;
      },
      get streamer(){const st=state.streamer;return {net:st.net/100,wagered:st.wagered/100,paid:st.paid/100,rounds:st.rounds,rate:STREAMER_RATE,cap:STREAMER_CAP/100,journal:st.journal.map(e=>({...e,wagered:e.wagered/100,amount:e.amount/100}))};},
      setStreamer(on){streamerOn=!!on;return streamerOn;},
      get tiers(){const tr=state.tiers;return {pots:tr.pots.map(x=>x/100),awards:tr.awards,last:tr.last?{...tr.last}:null};},
      get fault(){return fault;},
      get interrupted(){return !!pending;},
      get balance(){return state.balance/100;},
      get history(){return state.history.map(r=>({...r}));},
      get rounds(){return state.rounds;},
      get active(){return !!state.pending;},
      get net(){return state.net/100;},
      stats(game){const s=state.stats[game.id];return s&&{n:s.n,cost:s.cost/100,paid:s.paid/100,returnPct:100*s.paid/s.cost};},
      pot(game,stake){return state.pots[game.id+'/'+stake]??100000;},
      refill(){
        if(state.pending||!whole(state.balance+100000))return false;
        const s={...state,balance:state.balance+100000,refills:state.refills+1};
        s.history=record(s,{label:'Free refill',delta:1000});return commit(s);
      },
      begin(game,stake,factor=1){
        if(state.pending||!A.byId(game?.id)||![1,2,5,10,20,50,100].includes(stake)
          ||!Number.isFinite(factor)||factor<1||factor>100||!Number.isInteger(factor*2))return false;
        const cost=stake*factor*100,id=state.rounds+1;
        if(cost>state.balance)return false;
        const risk=['blackjack','tables'].includes(game.type)?stake*100:cost;
        if(!commit({...state,balance:state.balance-cost,pending:{game:game.id,id,cost,risk,stake}}))return false;
        return Object.freeze({
          cost:cost/100,
          risk(amount){
            const a=state.pending,n=amount*100;
            if(!a||a.id!==id||!whole(n)||n<a.risk||n>cost)return false;
            return n===a.risk||commit({...state,pending:{...a,risk:n}});
          },
          resolve(gross,message,actual,pot){
            const a=state.pending;
            if(!a||a.id!==id||!Number.isFinite(gross)||gross<0||typeof message!=='string')return false; // resolve may be updated before settle (Mines collect value)
            return commit({...state,pending:{...a,resolved:[gross,message,actual??a.risk/100,pot??null]}});
          },
          settle:(gross,message,actual,pot)=>settle(id,gross,message,actual,pot)
        });
      }
    });
  };
})();
