// Base return, calculated from the same reel, collection and wheel weights
// used by the game. No sampled outcomes or player history enter this model.
window.sakuraReturns = engine => {
  const {symbols, alliances, scatterPays, wheel, jackpotSeeds} = engine;
  const weight = symbols.reduce((n, s) => n + s.w, 0);
  const p = id => engine.byId[id].w / weight;
  const joker = p('un');
  const bestWild = count => Math.max(0, ...symbols.map(s => s.pays?.[count] || 0));
  // Branch on the first non-wild. A prefix of wilds may itself beat
  // a longer combination with a common symbol.
  let lines = joker ** 5 * bestWild(5);
  for (let prefix = 0; prefix < 5; prefix++) {
    for (const s of symbols) {
      if (s.wild) continue;
      const first = joker ** prefix * p(s.id);
      const wildPay = bestWild(prefix);
      if (s.scatter) { lines += first * wildPay; continue; }
      const match = joker + p(s.id);
      for (let n = prefix + 1; n <= 5; n++) {
        const run = match ** (n - prefix - 1) * (n === 5 ? 1 : 1 - match);
        lines += first * run * Math.max(wildPay, s.pays[n] || 0);
      }
    }
  }

  function allVisible(ids, absent = 0) {
    if (!ids.length) return (1 - absent) ** 15;
    const [a, ...rest] = ids;
    return allVisible(rest, absent) - allVisible(rest, absent + p(a));
  }
  const collections = alliances.reduce((sum, a) =>
    sum + allVisible(a.members) * a.mult / (a.unit === 'line' ? 25 : 1), 0);
  let scatter = 0, trigger = 0, free = 0;
  for (let n = 0, comb = 1; n <= 15; n++) {
    if (n >= 3) {
      const hit = q => comb * q ** n * (1 - q) ** (15 - n);
      trigger += hit(p('tank'));
      scatter += hit(p('tank')) * scatterPays[Math.min(n, 5)];
      free += hit(joker) * 10;
    }
    comb *= (15 - n) / (n + 1);
  }
  const grid = lines + collections + scatter;
  const total = wheel.reduce((n, s) => n + s.w, 0);
  const extra = wheel.find(s => s.kind === 'freespins');
  const wheelFree = extra.w * extra.value / total;
  const repeat = free + trigger * wheelFree;

  // Draw the next garden uniformly among those left, with no early cash-out.
  const tiers = engine.gardens;
  function gardens(counts, depth, grand) {
    if (depth === 8) return grand;
    return counts.reduce((ev, n, i) => {
      if (!n) return ev;
      const tier = tiers[i];
      const left = [...counts]; left[i]--;
      const prize = (tier.prize[0] + tier.prize[1]) / 2;
      const q = engine.conquestChance({baseChance:tier.chance}, depth);
      return ev + n / (8-depth) * q * (prize + gardens(left, depth+1, grand));
    }, 0);
  }
  const gardenBase = gardens([3, 3, 2], 0, 0);
  const grandChance = gardens([3, 3, 2], 0, 1) - gardenBase;
  const flowers = engine.flowers.reduce((sum, v) => sum + (Number(v) || 0), 0);
  const targets = engine.targets.reduce((sum, v) => sum + v, 0);
  return bet => {
    const jp = key => jackpotSeeds[key] / bet;
    const prizes = {
      conquest: gardenBase + grandChance * jp('grand'),
      escadrille: (flowers + jp('mini')) * engine.escadrillePicks / engine.flowers.length,
      canon: targets * engine.canonShots / 9 + jp('minor') * (4 * 3 * 2) / (9 * 8 * 7),
      freespins: 0
    };
    const feature = wheel.reduce((sum, s) => {
      const val = s.kind === 'jackpot' ? jp(s.key) : s.kind === 'mult' ? s.value : prizes[s.kind];
      return sum + s.w * val / total;
    }, 0);
    const freeRound = (2 * grid + trigger * feature) / (1 - repeat);
    return {rtp:grid + trigger * feature + repeat * freeRound, wheel:(feature + wheelFree * freeRound) * bet};
  };
};
