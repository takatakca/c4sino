/* A throwaway wallet in memory, denominated in hundredths of a virtual
   credit. No balance import, account, cross-tab transfers, or payout API. */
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
  A.wallet = () => {
    let balance=100000, sequence=0, active, rounds=0, net=0;
    const history=[];
    function record(entry){
      history.unshift(Object.freeze({...entry,time:Date.now(),balance:balance/100}));
      if(history.length>100) history.pop();
    }
    return Object.freeze({
      get balance(){return balance/100;},
      get history(){return history.slice();},
      get active(){return !!active;},
      get rounds(){return rounds;},
      get net(){return net/100;},
      refill(){
        if(active || !Number.isSafeInteger(balance+100000))return false;
        balance+=100000;
        record({label:'Free refill',delta:1000});
        return true;
      },
      begin(game,stake,factor=1){
        if(active || ![1,2,5,10,20,50,100].includes(stake) || !Number.isInteger(factor) || factor<1 || factor>100) return false;
        const cost=stake*factor*100;
        if(cost>balance)return false;
        const round=active=Object.freeze({id:++sequence,game,cost});
        balance-=cost;
        return Object.freeze({
          cost:cost/100,
          settle(gross,message){
            if(active!==round)return false;
            const paid=Math.round(gross*100);
            if(!Number.isFinite(gross) || gross<0 || !Number.isSafeInteger(balance+paid))return false;
            balance+=paid;
            active=null;
            rounds++;
            net+=paid-cost;
            record({id:round.id,label:game.title,cost:cost/100,paid:paid/100,delta:(paid-cost)/100,message:String(message).slice(0,500)});
            return true;
          }
        });
      }
    });
  };
})();
