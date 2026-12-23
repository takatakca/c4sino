/* Stable deep links from the December game brief. Artwork numbers address the
   four original 4x4 atlases. The panoramic draw uses a separate image. */
(() => {
  'use strict';
  const A = window.Arcade = {};
  A.types = {lottery:'Lottery', slots:'Slots', crash:'Crash', blackjack:'Blackjack', roulette:'Roulette', tables:'Tables', instant:'Instant'};
  A.games = [];
  const groups = {
    slots: [
      'Fortune Sakura','Jungle Fury','Win Storm 10','Jester Powers','Vegas Nights','Jelly Sevens',
      'WAR Battle Slot','Golden Pharaoh','Pirate Treasure','Dragon Fire','Ocean Pearl','Space Rockets',
      'Wild West Gold','Candy Carnival','Diamond Rush','Fruit Fiesta','Lucky Lantern','Thunder Zeus',
      'Ice Queen','Samurai Honor','Mermaid Gold','Buffalo Plains','Neon Tokyo','Aztec Temple','Royal Crown',
      'Astral Globe','Victory Cup','Lab Accident','Obsidian Claw','Mind Current','After Hours',
      'Midnight Organ','Titan Lift','Ruby Heist','Lion’s Reserve','Vault Millionaire','Atlantean Treasures'
    ],
    crash:['Golden Stream Crash','Rocket Crash','Meteor Crash','Turbo Crash','Avalanche Crash'],
    blackjack:['VIP Blackjack','Classic Blackjack','Speed Blackjack','Double Exposure BJ','Perfect Pairs BJ'],
    roulette:['Live Roulette','European Roulette','Lightning Roulette','Speed Roulette','French Roulette'],
    tables:['Baccarat Royal','Dragon Tiger','Casino Poker','Three Card Poker','Caribbean Stud'],
    instant:['Plinko Gold','Mines Treasure','Dice Duel','Wheel of Fortune C4','Keno Lucky'],
    lottery:['Gilded Scratch','Pick 3','Aurora 6/49']
  };
  const accents = ['ffbbda','88f5b9','7ddffc','caacff','ffb990','ff9adc','ffad82','ffdd92','ffda95','ff997a','69f1e9','c6b5ff','ffc289','ffb0e0','82cfff','ffdb72','ffae79','85ddff','9bdfff','ff937f','4ff2c7','ffd180','ff94df','88f9ab','d3affa','8ddfff','ffcc73','86f9ff','ff8860','fc8bff','ffe591','cdabff','ffc095','ff8587','fcd56c','84c9ff','56ffeb','ffda71','84e5ff','ff8756','c7ff68','aff1ff','ffd88e','78f2b9','ff9974','91dbff','ffa2d6','ffd08c','8df9bb','d29aff','ff9563','ffafd3','9abcff','ffac59','6deab6','dcb2ff','ffd586','ebc2ff','64ffd6','ff9e92','ffc775','83efe5','f7ce77','f1adff','66f6d0'];
  for (const [type, group] of Object.entries(groups)) {
    group.forEach((original,i) => {
      const art=A.games.length, variant=type==='lottery'?[1,2,0][i]:i;
      const id=original.toLowerCase().replace(/’/g,'').replace(/[^a-z0-9]+/g,'-');
      const title=({'live-roulette':'Studio Roulette','wheel-of-fortune-c4':'C4 Prize Wheel',
        'double-exposure-bj':'Double Exposure','perfect-pairs-bj':'Perfect Pairs',
        'lightning-roulette':'Volt Roulette','casino-poker':'Jacks or Better','keno-lucky':'Keno 5/40','pick-3':'Pick 3 · 960×','win-storm-10':'Storm Ten','jester-powers':'Jester’s Court',
        'jungle-fury':'Jade Jungle','jelly-sevens':'Crystal Sevens','war-battle-slot':'WAR',
        'golden-stream-crash':'Golden Stream','mines-treasure':'Emerald Mines'})[id] || original;
      A.games.push(Object.freeze({id,title,type,variant,art,accent:'#'+accents[art],original}));
    });
  }
  Object.freeze(A.games);
  A.byId = id => A.games.find(g=>g.id===id);
  A.art = (el,g) => {
    el.classList.add('artwork', g.art===64?'northern':'sheet'+(1+Math.floor(g.art/16)));
    el.style.setProperty('--x', (g.art%4 * 100/3)+'%');
    el.style.setProperty('--y', (Math.floor(g.art/4)%4 * 100/3)+'%');
  };
})();
