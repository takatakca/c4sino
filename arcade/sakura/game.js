'use strict';

// Both renderers use the original WAR symbol IDs, line definitions and cabinet hooks.
// Only the visual labels and sprites change in Fortune Sakura.
const WAR_SYMBOLS = [
  { id: 'mc', name: 'Sakura', cc: 'mc', w: 2,   pays: { 3: 290, 4: 1165, 5: 5200 } },
  { id: 'is', name: 'Éventail bleu', cc: 'is', w: 7,   pays: { 3: 195, 4: 875, 5: 3800 } },
  { id: 'ch', name: 'Lanterne', cc: 'ch', w: 5,   pays: { 3: 165, 4: 700, 5: 3000 } },
  { id: 'lu', name: 'Perle violette', cc: 'lu', w: 6,   pays: { 3: 140, 4: 585, 5: 2350 } },
  { id: 'sg', name: 'Dragon jade', cc: 'sg', w: 10,  pays: { 3: 105, 4: 410, 5: 1600 } },
  { id: 'kp', name: 'Couronne bleue', cc: 'kp', w: 9,   pays: { 3: 105, 4: 410, 5: 1600 } },
  { id: 'ua', name: 'Kitsune', cc: 'ua', w: 25,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'il', name: 'Épées', cc: 'il', w: 25,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'kr', name: 'Scarabée', cc: 'kr', w: 30,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'fi', name: 'Fusée', cc: 'fi', w: 19,  pays: { 3: 70, 4: 290, 5: 1165 } },
  { id: 'ie', name: 'Pirate', cc: 'ie', w: 15,  pays: { 3: 70, 4: 290, 5: 1165 } },
  { id: 'dk', name: 'Dés', cc: 'dk', w: 20,  pays: { 3: 70, 4: 290, 5: 1165 } },
  { id: 'no', name: 'Sucette', cc: 'no', w: 22,  pays: { 3: 70, 4: 290, 5: 1165 } },
  { id: 'se', name: 'Fer à cheval', cc: 'se', w: 22,  pays: { 3: 70, 4: 290, 5: 1165 } },
  { id: 'au', name: 'Masque', cc: 'au', w: 35,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'mx', name: 'Couronne rouge', cc: 'mx', w: 12,  pays: { 3: 140, 4: 585, 5: 2350 } },
  { id: 'br', name: 'Raisin', cc: 'br', w: 45,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'in', name: 'Orange', cc: 'in', w: 45,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'jp', name: 'Éventail or', cc: 'jp', w: 85,  pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'it', name: 'Éclair', cc: 'it', w: 40,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'es', name: 'Flocon', cc: 'es', w: 40,  pays: { 3: 60, 4: 235, 5: 935 } },
  { id: 'de', name: 'Trèfle', cc: 'de', w: 90,  pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'fr', name: 'Cloche', cc: 'fr', w: 90,  pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'gb', name: 'Saphir', cc: 'gb', w: 90,  pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'ca', name: 'Sept', cc: 'ca', w: 95,  pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'us', name: 'Cerises', cc: 'us', w: 110, pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'ru', name: 'Dragon rouge', cc: 'ru', w: 105, pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'cn', name: 'Perle blanche', cc: 'cn', w: 105, pays: { 3: 45, 4: 150, 5: 540 } },
  { id: 'un', name: 'Étoile — Joker', cc: null, w: 26,  pays: { 3: 115, 4: 585, 5: 3500 }, wild: true },
  { id: 'tank', name: 'Roue — Bonus', cc: null, w: 24, scatter: true },
];
const SYM = Object.fromEntries(WAR_SYMBOLS.map(s => [s.id, s]));
const BAG = [];
for (const s of WAR_SYMBOLS) for (let i = 0; i < s.w; i++) BAG.push(s.id);

const WAR_LINES = [
  [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
  [0,0,1,0,0],[2,2,1,2,2],[1,0,1,0,1],[1,2,1,2,1],[1,0,0,0,1],
  [1,2,2,2,1],[0,1,1,1,0],[2,1,1,1,2],[1,1,0,1,1],[1,1,2,1,1],
  [0,2,0,2,0],[2,0,2,0,2],[0,0,2,0,0],[2,2,0,2,2],[1,0,2,0,1],
  [1,2,0,2,1],[0,2,1,2,0],[2,0,1,0,2],[0,2,2,2,0],[2,0,0,0,2],
];
const LINE_COLORS = ['#ffd94d','#ff5a4d','#4dc3ff','#7dff6b','#ff8ae0','#ffa94d','#b28aff','#4dffd2','#fff44d','#ff6b9d','#6bffb8','#6b8aff','#ffd24d','#a0ff4d','#ff4d6b','#4dfff1','#c44dff','#ff914d','#4dff88','#884dff','#ffe74d','#4da6ff','#ff4da6','#a6ff4d','#ff7043'];

const WAR_ALLIANCES = [
  { name: "Cour impériale", members: ['cn','ru','kp'],            mult: 15,  unit: 'line' },
  { name: "Cinq talismans", members: ['us','ca','gb','fr','de'],  mult: 20,  unit: 'line' },
  { name: "Éclat du soir", members: ['us','ca','mx'],            mult: 3,   unit: 'line' },
  { name: "Fête des masques", members: ['se','no','dk','fi','is'],  mult: 150, unit: 'total' },
  { name: "Richesses du temple", members: ['jp','au','kr'],            mult: 10,  unit: 'line' },
  { name: "Jardin de jade", members: ['mc','lu','sg'],            mult: 250, unit: 'total' },
];

const SCATTER_PAYS = { 3: 2, 4: 10, 5: 50 };

const WAR_WHEEL = [
  { label: 'MINI',     kind: 'jackpot', key: 'mini',  color: '#1e9e4a', w: 10 },
  { label: '×5',       kind: 'mult',    value: 5,     color: '#1450b4', w: 16 },
  { label: 'MAJOR',    kind: 'jackpot', key: 'major', color: '#7b2ff7', w: 1 },
  { label: '×10',      kind: 'mult',    value: 10,    color: '#c21807', w: 13 },
  { label: 'GRATUIT',  kind: 'freespins', value: 10, color: '#0e8c9c', w: 9 },
  { label: 'ENVOL', kind: 'escadrille',          color: '#0e8c9c', w: 7 },
  { label: 'MINOR',    kind: 'jackpot', key: 'minor', color: '#2850c8', w: 6 },
  { label: 'JARDINS', kind: 'conquest',              color: '#b8860b', w: 7 },
  { label: '×25',      kind: 'mult',    value: 25,    color: '#c21807', w: 5 },
  { label: 'GRAND',    kind: 'jackpot', key: 'grand', color: '#e0a800', w: 1 },
  { label: 'CIBLES',    kind: 'canon',                 color: '#d2691e', w: 7 },
  { label: '×50',      kind: 'mult',    value: 50,    color: '#7b2ff7', w: 2 },
];
const JACKPOT_SEEDS = { grand: 50000, major: 2500, minor: 250, mini: 50 };
const JACKPOT_GROWTH = { grand: 0.004, major: 0.003, minor: 0.002, mini: 0.001 };

const CONQUEST_TIERS = [
  { tier: 'petit', ids: ['mc','is','ch','lu','sg'],        prize: [12, 30], chance: 0.90 },
  { tier: 'moyen', ids: ['kp','ua','il','kr','fi','ie','dk','no','se'], prize: [6, 14], chance: 0.80 },
  { tier: 'grand', ids: ['au','mx','br','in','jp','it','es','de','fr','gb','ca','us','ru','cn'], prize: [3, 8], chance: 0.70 },
];

function randomFraction() { return Arcade.rand(0x100000000) / 0x100000000; }
function pickInt(rng, n) { return rng === randomFraction ? Arcade.rand(n) : Math.floor(rng()*n); }
function drawSymbol(rng) { return BAG[pickInt(rng, BAG.length)]; }

function spinGrid(rng) {
  const grid = [];
  for (let r = 0; r < 5; r++) grid.push([drawSymbol(rng), drawSymbol(rng), drawSymbol(rng)]);
  return grid;
}

function evalLine(lineSymbols, betPerLine) {

  let best = null;
  for (const s of WAR_SYMBOLS) {
    if (s.scatter) continue;
    let count = 0;
    for (const cell of lineSymbols) {
      if (cell === s.id || cell === 'un') count++; else break;
    }
    if (count >= 3) {
      const pay = s.pays[Math.min(count, 5)] * betPerLine;
      if (!best || pay > best.pay) best = { symbol: s.id, count, pay };
    }
  }
  return best;
}

function evaluateGrid(grid, opts) {
  const { lines, betPerLine, freeSpin } = opts;
  const totalBet = lines * betPerLine;
  const mult = freeSpin ? 2 : 1;
  const lineWins = [];
  let lineTotal = 0;
  for (let li = 0; li < lines; li++) {
    const line = WAR_LINES[li];
    const cells = line.map((row, reel) => grid[reel][row]);
    const win = evalLine(cells, betPerLine);
    if (win) {
      const pay = win.pay * mult;
      lineWins.push({ line: li, symbol: win.symbol, count: win.count, pay, cells: line.slice(0, win.count).map((row, reel) => [reel, row]) });
      lineTotal += pay;
    }
  }

  const present = new Set();
  for (const col of grid) for (const id of col) if (SYM[id] && !SYM[id].wild && !SYM[id].scatter) present.add(id);
  const allianceWins = [];
  let allianceTotal = 0;
  for (const a of WAR_ALLIANCES) {
    if (a.members.every(m => present.has(m))) {
      const pay = a.mult * (a.unit === 'line' ? totalBet / 25 : totalBet) * mult;
      allianceWins.push({ name: a.name, mult: a.mult, unit: a.unit, pay });
      allianceTotal += pay;
    }
  }

  let tanks = 0, uns = 0;
  for (const col of grid) for (const id of col) { if (id === 'tank') tanks++; if (id === 'un') uns++; }
  const scatterPay = tanks >= 3 ? SCATTER_PAYS[Math.min(tanks, 5)] * totalBet * mult : 0;
  return {
    totalBet, lineWins, lineTotal, allianceWins, allianceTotal,
    scatterPay, tanks, uns,
    freeSpinsWon: uns >= 3 ? 10 : 0,
    wheelTriggered: tanks >= 3,
    total: lineTotal + allianceTotal + scatterPay,
  };
}

function pickWheelSegment(rng) {
  const total = WAR_WHEEL.reduce((a, s) => a + s.w, 0);
  let x = pickInt(rng, total);
  for (let i = 0; i < WAR_WHEEL.length; i++) { x -= WAR_WHEEL[i].w; if (x < 0) return i; }
  return WAR_WHEEL.length - 1;
}

function buildConquestTargets(rng, totalBet) {
  const pick = (arr, n) => {
    const copy = arr.slice();
    const out = [];
    while (out.length < n && copy.length) out.push(copy.splice(pickInt(rng, copy.length), 1)[0]);
    return out;
  };
  const targets = [];
  const plan = [ [CONQUEST_TIERS[0], 3], [CONQUEST_TIERS[1], 3], [CONQUEST_TIERS[2], 2] ];
  for (const [tier, n] of plan) {
    for (const id of pick(tier.ids, n)) {
      const prizeMult = tier.prize[0] + rng() * (tier.prize[1] - tier.prize[0]);
      targets.push({ id, name: SYM[id].name, tier: tier.tier, prize: Math.round(prizeMult * totalBet), baseChance: tier.chance, done: false });
    }
  }

  for (let i = targets.length - 1; i > 0; i--) { const j = pickInt(rng, (i + 1)); [targets[i], targets[j]] = [targets[j], targets[i]]; }
  return targets;
}

function conquestChance(target, conqueredCount) {
  return Math.max(0.45, target.baseChance - 0.04 * conqueredCount);
}

const ESCADRILLE_CONTENTS = [2, 2, 3, 3, 4, 5, 5, 6, 8, 10, 0, 'gold'];
function buildEscadrilleField(rng) {
  const field = ESCADRILLE_CONTENTS.map(v => v === 'gold'
    ? { gold: true, mult: 0, revealed: false }
    : { gold: false, mult: v, revealed: false });
  for (let i = field.length - 1; i > 0; i--) { const j = pickInt(rng, (i + 1)); [field[i], field[j]] = [field[j], field[i]]; }
  return field;
}

const CANON_HIT_MULTS = [5, 8, 12];
const CANON_SHOTS = 4, ESCADRILLE_PICKS = 5;
function buildCanonRange(rng) {
  const range = [];
  for (let i = 0; i < 9; i++) range.push({ hit: false, mult: 0, revealed: false });
  const spots = new Set();
  while (spots.size < CANON_HIT_MULTS.length) spots.add(pickInt(rng, 9));
  [...spots].forEach((s, k) => { range[s] = { hit: true, mult: CANON_HIT_MULTS[k], revealed: false }; });
  return range;
}

const WAR_ENGINE = {
  gardens: CONQUEST_TIERS, flowers: ESCADRILLE_CONTENTS, targets: CANON_HIT_MULTS,
  symbols: WAR_SYMBOLS, byId: SYM, lines: WAR_LINES, lineColors: LINE_COLORS,
  alliances: WAR_ALLIANCES, wheel: WAR_WHEEL,
  jackpotSeeds: JACKPOT_SEEDS, jackpotGrowth: JACKPOT_GROWTH, scatterPays: SCATTER_PAYS,
  escadrillePicks: ESCADRILLE_PICKS, canonShots: CANON_SHOTS,
  draw: drawSymbol, spin: spinGrid, evaluate: evaluateGrid,
  pickWheel: pickWheelSegment,
  conquestTargets: buildConquestTargets, conquestChance,
  escadrilleField: buildEscadrilleField, canonRange: buildCanonRange,
};

if (typeof module !== 'undefined' && module.exports) module.exports = WAR_ENGINE;

if (typeof document !== 'undefined') {
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
// One reservation per paid spin. Free spins and wheel prizes settle on the
// originating stake. A bought wheel is always based on 25 virtual credits.
const {wallet, storage, blocked, allowed} = window.sakuraSession;
const game = Arcade.byId('fortune-sakura');
const fmt = n => Number(n).toLocaleString('fr-CA', {maximumFractionDigits:2});
const precise = n => Math.round(n * 100) / 100;
const funds = n => precise(n).toLocaleString('fr-CA', {minimumFractionDigits:2,maximumFractionDigits:2});
const percent = n => (100*n).toLocaleString('fr-CA',{minimumFractionDigits:2,maximumFractionDigits:2}) + ' %';
const LINE_OPTS = [10, 15, 20, 25], BET_OPTS = [1, 2, 5, 10, 25];
function saved(key, def) {
  try {
    const value = storage?.getItem('c4free.sakura.' + key);
    return value == null ? def : JSON.parse(value);
  } catch { return def; }
}
function save(key, value) {
  try { storage?.setItem('c4free.sakura.' + key, JSON.stringify(value)); } catch {}
}
const prefs = saved('config', {}) || {};
let linesIdx = LINE_OPTS[savedIndex(prefs.lines, 3)] ? prefs.lines : 3;
let betIdx = BET_OPTS[savedIndex(prefs.stake, 4)] ? prefs.stake : 0;
function savedIndex(n, max) { return Number.isInteger(n) && n >= 0 && n <= max ? n : -1; }
let soundOn = prefs.sound !== false;
let balance = wallet.balance;
const totalBet = () => LINE_OPTS[linesIdx] * BET_OPTS[betIdx];
const rates = sakuraReturns(WAR_ENGINE);
const baseWheel = 25, expectedWheel = rates(baseWheel).wheel;
const wheelCost = 10 * Math.ceil(expectedWheel / 9.5);
let freeSpins = 0, spinning = false, auto = false, inFeature = false;
let fsTotal = 0, fsPlayed = 0, fsWinTotal = 0, pendingFsSummary = null;
let currentGrid = null, lastTotalBet = 25;
let ticket = null, paid = 0, drawn = 0, descriptor = '', doubleLeft = 0, ticketBet = 0;
let steps = [], nextSpin, pausedTo = 0, broken = false;
const pools = Object.keys(JACKPOT_SEEDS);
const jackpots = {...JACKPOT_SEEDS}, elapsed = {};
const savedPots = saved('pots', {}) || {};
for (const k of pools) {
  const value = savedPots.values?.[k], time = savedPots.elapsed?.[k];
  if (Number.isFinite(value) && value >= jackpots[k] && value <= 1e9) jackpots[k] = value;
  elapsed[k] = Number.isFinite(time) && time >= 0 ? Math.min(time, JACKPOT_SEEDS[k] / 10) : 0;
}
function savePots() { save('pots', {values:jackpots, elapsed}); }
function persist() {
  save('config', {lines:linesIdx,stake:betIdx,sound:soundOn});
  savePots();
}
function paintPots() {
  for (const k of pools) {
    const e = $('#jp-' + k);
    const text = funds(jackpots[k]);
    if (e.textContent !== text) e.textContent = text;
  }
  if (window.WAR_STAGE?.ready) WAR_STAGE.setJackpots(jackpots, true);
}
function takePool(key) {
  const prize = precise(jackpots[key]);
  jackpots[key] = JACKPOT_SEEDS[key];
  elapsed[key] = 0;
  savePots();
  return prize;
}
let seconds = 0;
setInterval(() => {
  if (document.hidden || !allowed() || broken) return;
  seconds++;
  pools.forEach((k,i) => {
    if (seconds % (i+1) || elapsed[k] >= JACKPOT_SEEDS[k] / 10) return;
    elapsed[k] = precise(elapsed[k] + .01);
    jackpots[k] = Math.round((jackpots[k] + .01) * 1000)/1000;
  });
  paintPots();
  if (seconds % 10 === 0) savePots();
},1000);

function halt() {
  broken = true;
  stopAuto();
  blocked('La sauvegarde des crédits est indisponible. Vérifie les autres onglets et réessaie.');
  return false;
}
function breakTime() {
  try { pausedTo = Math.max(pausedTo, Number(storage?.getItem('c4free.until')) || 0); } catch {}
  return Math.max(0, Math.ceil((pausedTo - Date.now()) / 60000));
}
function stopAuto() {
  auto = false;
  doubleLeft = 0;
  $('#btn-auto').classList.remove('on');
}
function book(cost, label, bet) {
  if (broken || !allowed() || ticket || wallet.active || document.hidden) return false;
  if (breakTime() || wallet.balance < cost) {
    stopAuto();
    setMessage(breakTime() ? 'PAUSE · ' + breakTime() + ' MIN' : 'CRÉDITS INSUFFISANTS', 'GAINS · Options de jeu');
    refreshDisplays(); return false;
  }
  const stake = [100,50,20,10,5,2,1].find(n => n <= cost && cost <= n*100 && (cost*2)%n === 0);
  ticket = wallet.begin(game, stake, cost/stake);
  if (!ticket) return halt();
  ticketBet = bet;
  balance = wallet.balance; paid = 0; drawn = 0; descriptor = label; steps = [];
  return true;
}
function award(amount, extra = false) {
  paid = precise(paid + amount);
  balance = precise(wallet.balance + paid);
  if (extra && fsTotal > 0) {
    if (pendingFsSummary) pendingFsSummary.total += amount;
    else fsWinTotal += amount;
  }
}
function closeTicket(interrupted = false) {
  if (!ticket) return;
  const note = [descriptor, ...steps, interrupted ? 'Partie interrompue' : ''].filter(Boolean).join(' · ');
  const final = Math.max(paid, drawn);
  if (!ticket.settle(final, note)) { halt(); return; }
  balance = wallet.balance;
  ticket = null;
  paid = drawn = 0;
}
addEventListener('pagehide', () => {
  stopAuto();
  const earned = conquest?.pot ?? escadrille?.pot ?? canon?.pot ?? 0;
  if (ticket && earned) award(earned);
  closeTicket(true);
  savePots();
});
addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stopAuto();
    if (!ticket && !broken) setControlsEnabled(true);
  }
  else if (freeSpins > 0 && !spinning && !inFeature) planNext(250);
});
function planNext(delay) {
  clearTimeout(nextSpin);
  nextSpin = setTimeout(() => {
    if (!document.hidden && !spinning && !inFeature && (freeSpins > 0 || doubleLeft || auto)) doSpin();
  }, delay);
}

let AC = null;
function beep(freq, dur, type, vol, delay) {
  if (!soundOn) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume().catch(() => {});
    const t = AC.currentTime + (delay || 0);
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.04, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(AC.destination);
    o.start(t); o.stop(t + dur + 0.03);
  } catch (e) {}
}
const sClick = () => beep(660, 0.05, 'square', 0.03);
const sStop = i => beep(180 + i * 30, 0.09, 'triangle', 0.09);
const sTick = () => beep(1200, 0.02, 'square', 0.02);
const sCoin = () => { [880, 1108, 1318, 1760].forEach((f, i) => beep(f, 0.12, 'triangle', 0.05, i * 0.07)); };
const sFanfare = () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => beep(f, 0.22, 'sawtooth', 0.045, i * 0.13)); };
const sBoom = () => { beep(90, 0.5, 'sawtooth', 0.12); beep(55, 0.7, 'square', 0.08, 0.05); };
const sWin = () => { [392, 523, 659, 784].forEach((f, i) => beep(f, 0.15, 'triangle', 0.05, i * 0.08)); };

window.WAR_AUDIO = { beep, sTick, sStop, sCoin, sFanfare, sBoom, sWin, isOn: () => soundOn };

function cellHTML(id) {
  const s = WAR_ENGINE.byId[id];
  if (id === 'tank') return `<div class="cell sym-art"><img src="${(window.WAR_ART || {}).tank || ''}" alt="Roue bonus"><span class="sym-tag tag-bonus">BONUS</span></div>`;
  if (id === 'un') return `<div class="cell sym-art"><img src="${(window.WAR_ART || {}).wild || ''}" alt="Joker étoile"><span class="sym-tag tag-wild">JOKER</span></div>`;
  return `<div class="cell sym-flag"><img src="${SAKURA_ICONS[s.cc]}" alt="${s.name}"><span class="sym-name">${s.name}</span></div>`;
}

function buildReels() {
  const wrap = $('#reels');
  wrap.innerHTML = '';
  for (let r = 0; r < 5; r++) {
    const reel = document.createElement('div');
    reel.className = 'reel';
    reel.innerHTML = `<div class="strip" id="strip-${r}"></div>`;
    wrap.appendChild(reel);
  }
  currentGrid = WAR_ENGINE.spin(randomFraction);
  renderGrid(currentGrid);
}
function renderGrid(grid) {
  for (let r = 0; r < 5; r++) {
    const strip = $(`#strip-${r}`);
    strip.style.transition = 'none';
    strip.style.transform = 'translateY(0)';
    strip.innerHTML = [0, 1, 2].map(row => cellHTML(grid[r][row])).join('');
  }
  fitNames();
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.setGrid(grid);
}

function fitNames() {
  document.querySelectorAll('#reels .sym-name').forEach(el => {
    el.style.fontSize = '';
    const cell = el.closest('.cell');
    const img = cell ? cell.querySelector('img') : null;
    if (!cell || !img) return;
    const availW = cell.clientWidth - 6;
    const availH = cell.clientHeight - img.offsetHeight - 6;
    let size = parseFloat(getComputedStyle(el).fontSize);
    let guard = 0;
    while ((el.scrollWidth > availW || el.scrollHeight > availH) && size > 5 && guard++ < 24) {
      size -= 0.5;
      el.style.fontSize = size.toFixed(1) + 'px';
    }
  });
}
let fitNamesTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(fitNamesTimer);
  fitNamesTimer = setTimeout(() => { layoutCells(); fitNames(); }, 120);
});

function layoutCells() {
  const reelsEl = document.querySelector('#reels');
  if (!reelsEl) return 0;
  const h = reelsEl.clientHeight / 3;
  if (h > 10) document.documentElement.style.setProperty('--cellh', h.toFixed(2) + 'px');
  return h;
}

let fxGen = 0;
function tweenNum(el, from, to, ms) {
  const gen = fxGen;
  const t0 = performance.now();
  (function step(t) {
    if (gen !== fxGen) return;
    const k = Math.min(1, (t - t0) / ms);
    el.textContent = fmt(k === 1 ? to : Math.floor(from + (to - from) * k));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}
function refreshDisplays(gainTo) {
  if (gainTo !== undefined) $('#d-gain').dataset.target = fmt(gainTo);
  $('#d-bet').textContent = fmt(ticket ? ticketBet : totalBet());
  $('#d-lines').textContent = ticket && descriptor === 'Roue directe' ? 25 : LINE_OPTS[linesIdx];
  $('#d-betline').textContent = ticket && descriptor === 'Roue directe' ? 1 : BET_OPTS[betIdx];

  paintPots();
  const fsActive = freeSpins > 0 || fsTotal > 0;
  $('#fs-badge').style.display = fsActive ? 'block' : 'none';
  $('#fs-count').textContent = freeSpins;
  const fp = $('#fs-played'); if (fp) fp.textContent = Math.min(fsPlayed, fsTotal);
  const ft = $('#fs-total'); if (ft) ft.textContent = fsTotal;
  const fw = $('#fs-win'); if (fw) fw.textContent = fmt(fsWinTotal);
  document.body.classList.toggle('fs-mode', fsActive);
  $('#btn-reload').style.display = (isIdle() && balance < totalBet()) ? 'inline-block' : 'none';
  if (gainTo !== undefined && gainTo > 0) {

    const ratio = gainTo / Math.max(1, lastTotalBet);
    const dur = ratio >= 100 ? 2800 : ratio >= 25 ? 1800 : Math.min(1200, 300 + gainTo / 2);
    tweenNum($('#d-gain'), 0, gainTo, dur);
    tweenNum($('#d-credits'), balance - gainTo, balance, dur);
  } else {
    $('#d-credits').textContent = fmt(balance);
    if (gainTo !== undefined) $('#d-gain').textContent = fmt(gainTo);
  }
  if (window.WAR_STAGE && WAR_STAGE.ready) { WAR_STAGE.setFreeSpins(freeSpins > 0 || fsTotal > 0); }
  persist();
}

let msgFadeRaf = null, msgToken = 0;
function setMessage(main, sub) {
  const wrap = document.querySelector('.msg-display');
  const mEl = $('#msg-main'), sEl = $('#msg-sub');
  if (!wrap || !mEl) { if (mEl) { mEl.textContent = main; sEl.textContent = sub || ''; } return; }
  const token = ++msgToken;
  if (msgFadeRaf) cancelAnimationFrame(msgFadeRaf);
  const HALF = 120;
  const from = Math.max(0, Math.min(1, parseFloat(wrap.style.opacity || '1')));
  const t0 = performance.now();
  (function fadeOut(t) {
    if (token !== msgToken) return;
    const k = Math.min(1, ((t || performance.now()) - t0) / (HALF * Math.max(from, 0.15)));
    wrap.style.opacity = String(from * (1 - k));
    if (k < 1) { msgFadeRaf = requestAnimationFrame(fadeOut); return; }
    mEl.textContent = main;
    sEl.textContent = sub || '';
    const t1 = performance.now();
    (function fadeIn(u) {
      if (token !== msgToken) return;
      const k2 = Math.min(1, ((u || performance.now()) - t1) / HALF);
      wrap.style.opacity = String(k2);
      if (k2 < 1) { msgFadeRaf = requestAnimationFrame(fadeIn); return; }
      wrap.style.opacity = '';
      msgFadeRaf = null;
    })(t1);
  })(t0);
}

let bannerBusy = false, bannerPending = null, bannerTimer = null;
function showBanner(title, sub, ms) {
  const req = { title, sub: sub || '', ms: ms || 2400 };
  if (bannerBusy) { bannerPending = req; return; }
  displayBanner(req);
}
function displayBanner(req) {
  bannerBusy = true;
  const b = $('#win-banner');
  $('#win-banner-title').textContent = req.title;
  $('#win-banner-sub').textContent = req.sub;
  b.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => {
    b.classList.remove('show');
    bannerBusy = false;
    if (bannerPending) { const p = bannerPending; bannerPending = null; setTimeout(() => displayBanner(p), 190); }
  }, req.ms);
}
function hideBannerNow() {
  clearTimeout(bannerTimer);
  bannerPending = null;
  bannerBusy = false;
  $('#win-banner').classList.remove('show');
}
function coinFountain(n) {
  if (window.WAR_STAGE && WAR_STAGE.ready) { WAR_STAGE.coins(n || 24); return; }
  const layer = $('#coin-layer');
  for (let i = 0; i < (n || 24); i++) {
    const c = document.createElement('div');
    c.className = 'coin';
    c.style.left = (15 + Math.random() * 70) + '%';
    layer.appendChild(c);
    const dx = (Math.random() - 0.5) * 260, dy = 260 + Math.random() * 320, rot = Math.random() * 720 - 360;
    c.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.4}px, ${-120 - Math.random() * 90}px) rotate(${rot * 0.5}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, opacity: 0.4 },
    ], { duration: 1300 + Math.random() * 700, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => c.remove();
  }
}

function confettiRain(n) {
  if (window.WAR_STAGE && WAR_STAGE.ready) { WAR_STAGE.confetti(n || 60); return; }
  const layer = $('#confetti-layer');
  if (!layer) return;
  const colors = ['#f7d774', '#ff5a4d', '#4dc3ff', '#7dff6b', '#ff8ae0', '#ffffff'];
  for (let i = 0; i < (n || 60); i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = (Math.random() * 100) + '%';
    c.style.background = colors[i % colors.length];
    layer.appendChild(c);
    const dx = (Math.random() - 0.5) * 180, rot = Math.random() * 900 - 450;
    c.animate([
      { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
      { transform: `translate(${dx * 0.5}px, 55vh) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${dx}px, 108vh) rotate(${rot}deg)`, opacity: 0.7 },
    ], { duration: 2300 + Math.random() * 1400, easing: 'cubic-bezier(.2,.7,.3,1)' }).onfinish = () => c.remove();
  }
}

let partyTimers = [];
function celebrate(tier, amount, titleOverride) {
  const mega = tier === 'mega';
  endParty();
  document.body.classList.add(mega ? 'party-mega' : 'party-big');
  $('#win-banner').classList.add(mega ? 'banner-mega' : 'banner-big');
  hideBannerNow();
  showBanner(titleOverride || (mega ? '★ JACKPOT ★' : 'FÉLICITATIONS !'), `${fmt(amount)} crédits`, mega ? 4000 : 2600);
  if (mega) {
    sFanfare(); setTimeout(sFanfare, 650);
    coinFountain(60); confettiRain(80);
    partyTimers.push(setTimeout(() => coinFountain(40), 700));
  } else {
    sFanfare(); coinFountain(42);
  }
  partyTimers.push(setTimeout(endParty, mega ? 4200 : 2800));
}
function endParty() {
  partyTimers.forEach(clearTimeout); partyTimers = [];
  document.body.classList.remove('party-mega', 'party-big');
  $('#win-banner').classList.remove('banner-mega', 'banner-big');
}
function skipFx() {
  if (document.body.classList.contains('party-mega') || document.body.classList.contains('party-big')) {
    fxGen++;
    $('#d-credits').textContent = fmt(balance);
    $('#d-gain').textContent = $('#d-gain').dataset.target || '0';
    endParty();
    hideBannerNow();
    $$('#confetti-layer .confetti').forEach(c => c.remove());
  }
  if (cineActive && Date.now() - cineStart > 1000) { endCine(); spinWheel(cineBet); }
}
document.addEventListener('pointerdown', skipFx);

function clearWinFx() {
  $$('.cell.win').forEach(c => c.classList.remove('win'));
  $$('.cell.ally').forEach(c => c.classList.remove('ally'));
  $$('.cell.fs-glow').forEach(c => c.classList.remove('fs-glow'));
  $$('.rail-num.lit').forEach(c => c.classList.remove('lit'));
  $('#line-svg').innerHTML = '';
}
function drawWinFx(ev, cellH) {
  const svg = $('#line-svg');
  const reelsEl = $('#reels');
  const rect = reelsEl.getBoundingClientRect();
  const colW = rect.width / 5;
  svg.setAttribute('viewBox', `0 0 ${rect.width} ${rect.height}`);
  for (const w of ev.lineWins) {
    const pts = w.cells.map(([reel, row]) => `${(reel + 0.5) * colW},${(row + 0.5) * cellH}`).join(' ');
    const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
    pl.setAttribute('points', pts);
    pl.setAttribute('class', 'win-line');
    pl.setAttribute('stroke', WAR_ENGINE.lineColors[w.line % WAR_ENGINE.lineColors.length]);
    svg.appendChild(pl);
    const pill = $(`#rail-${w.line + 1}`);
    if (pill) pill.classList.add('lit');
  }
  for (const w of ev.lineWins) for (const [reel, row] of w.cells) {
    const strip = $(`#strip-${reel}`);
    if (strip && strip.children[row]) strip.children[row].classList.add('win');
  }
}

function highlightFeatures(ev, grid) {
  const mark = (pred, cls) => {
    for (let r = 0; r < 5; r++) for (let row = 0; row < 3; row++) {
      if (!pred(grid[r][row])) continue;
      const strip = $(`#strip-${r}`);
      if (strip && strip.children[row]) strip.children[row].classList.add(cls);
    }
  };
  for (const a of ev.allianceWins) {
    const def = WAR_ENGINE.alliances.find(x => x.name === a.name);
    if (def) mark(id => def.members.includes(id), 'ally');
  }
  if (ev.freeSpinsWon) mark(id => id === 'un', 'fs-glow');
  if (ev.wheelTriggered) mark(id => id === 'tank', 'win');
}

function setControlsEnabled(on) {
  $$('.deck button, .ctl-btn').forEach(b => { if (b.id !== 'btn-auto' && b.id !== 'btn-sound') b.disabled = !on; });
  $('#btn-spin').disabled = !on;
}
function currentOptions(freeSpin) {
  const direct = descriptor === 'Roue directe';
  return {lines:direct ? 25 : LINE_OPTS[linesIdx], betPerLine:direct ? 1 : BET_OPTS[betIdx], freeSpin};
}
function doSpin() {
  if (!allowed() || broken || spinning || inFeature || panel.classList.contains('open')) return;
  clearTimeout(nextSpin);
  const isFree = freeSpins > 0;
  const bet = isFree ? ticketBet : totalBet();
  if (!isFree) {
    const name = doubleLeft ? 'Double chance ' + (3 - doubleLeft) + '/2' : LINE_OPTS[linesIdx] + ' × ' + BET_OPTS[betIdx];
    if (!book(bet, name, bet)) return;
    if (doubleLeft) doubleLeft--;
    for (const k of pools) jackpots[k] = Math.round((jackpots[k] + bet * JACKPOT_GROWTH[k]) * 1000) / 1000;
  } else {
    freeSpins--;
    fsPlayed++;
  }
  lastTotalBet = bet;
  spinning = true;
  fxGen++;
  setControlsEnabled(false);
  clearWinFx();
  hideBannerNow();
  endParty();
  setMessage(isFree ? 'PARTIE GRATUITE · ' + (fsPlayed) + '/' + fsTotal : 'BONNE CHANCE !', isFree ? 'Gains de grille ×2' : descriptor);
  refreshDisplays(0);
  const grid = WAR_ENGINE.spin(randomFraction);
  const outcome = WAR_ENGINE.evaluate(grid, currentOptions(isFree));
  drawn = precise(paid + outcome.total);
  if (!isFree && !ticket.resolve(drawn,descriptor + ' · Grille tirée')) return halt();
  const cellH = layoutCells();
  if (window.WAR_STAGE?.ready) {
    WAR_STAGE.animateSpin(currentGrid, grid, () => {
      currentGrid = grid;
      settle(grid,bet,isFree,cellH);
    });
  } else spinDOM(grid,bet,isFree,cellH);
}
// Same acceleration and stop intervals as the WebGL strips. Delay only
// those reels for which two specials are already in view.
function spinDOM(grid, bet, isFree, cellH) {
  let stopped = 0, bonus = 0, wild = 0, delayed = false, ticking;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const anticipate = grid.map(column => {
    const wait = bonus === 2 || wild === 2;
    for (const id of column) {
      if (id === 'tank') bonus++;
      if (id === 'un') wild++;
    }
    return wait;
  });
  const hum = setInterval(() => {
    if (!document.hidden) beep(52 + stopped * 4, .19, 'sawtooth', .012);
  }, 140);
  grid.forEach((column, r) => {
    delayed ||= anticipate[r];
    const strip = $('#strip-' + r);
    const filler = Array.from({length:reduced ? 0 : 19 + 5 * r + (delayed ? 7 : 0)}, drawSymbolPublic);
    const seq = [...column, ...filler, ...currentGrid[r]];
    strip.innerHTML = seq.map(cellHTML).join('');
    const dist = (seq.length - 3) * cellH;
    const duration = reduced ? 150 + r * 45 : 2100 + r * 490 + (delayed ? 850 : 0);
    const ride = strip.animate([
      {transform:'translateY(-' + dist + 'px)', filter:'blur(0px)', easing:'cubic-bezier(.29,.02,.38,1)',offset:0},
      {transform:'translateY(' + (reduced ? 0 : cellH*.065) + 'px)',offset:reduced ? .95 : duration/(duration+150)},
      {transform:'translateY(0px)',offset:1}
    ], {duration:duration+(reduced ? 0 : 150), fill:'both'});
    if (!reduced) strip.animate([{filter:'blur(0)'},{filter:'blur(3px)',offset:.22},{filter:'blur(2px)',offset:.71},{filter:'blur(0)'}],duration);
    let done = false;
    function stop() {
      if (done) return;
      done = true;
      strip.innerHTML = column.map(cellHTML).join('');
      ride.cancel();
      strip.parentElement.classList.remove('anticipate');
      clearInterval(ticking);
      sStop(r);
      if (anticipate[r + 1] && !reduced) {
        $('#strip-' + (r + 1)).parentElement.classList.add('anticipate');
        ticking = setInterval(sTick, 190);
      }
      if (++stopped === 5) {
        clearInterval(hum); clearInterval(ticking);
        currentGrid = grid;
        renderGrid(grid);
        settle(grid, bet, isFree, layoutCells());
      }
    }
    ride.onfinish = stop;
    setTimeout(stop,duration + 350);
  });
}

function drawSymbolPublic() { return WAR_ENGINE.draw(Math.random); }

function settle(grid, bet, wasFree, cellH) {
  const ev = WAR_ENGINE.evaluate(grid, currentOptions(wasFree));
  if (!wasFree || ev.wheelTriggered || ev.freeSpinsWon) {
    if (ev.lineWins.length) steps.push('Lignes ' + ev.lineWins.map(w=>w.line+1).join(', '));
    if (ev.allianceWins.length) steps.push(ev.allianceWins.map(a=>a.name).join(' + '));
    if (ev.freeSpinsWon) steps.push('+10 tours gratuits');
    if (ev.wheelTriggered) steps.push(ev.tanks + ' bonus');
  }
  spinning = false;
  if (wasFree) fsWinTotal += ev.total;
  if (ev.freeSpinsWon) { freeSpins += ev.freeSpinsWon; fsTotal += ev.freeSpinsWon; }
  if (wasFree && freeSpins === 0 && !ev.freeSpinsWon) { pendingFsSummary = { total: fsWinTotal, bet }; fsWinTotal = 0; }
  const winRatio = (ev.total > 0 && bet > 0) ? ev.total / bet : 0;
  if (!ev.total && ev.freeSpinsWon) {
    if (window.WAR_STAGE?.ready) WAR_STAGE.showWin(ev, grid);
    else highlightFeatures(ev, grid);
    sFanfare();
  }
  if (ev.total > 0) {
    award(ev.total);
    refreshDisplays(ev.total);
    if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.showWin(ev, grid);
    else drawWinFx(ev, cellH || $('#reels').getBoundingClientRect().height / 3);
    const parts = [];
    if (ev.lineWins.length) parts.push(`${ev.lineWins.length} ligne${ev.lineWins.length > 1 ? 's' : ''} gagnante${ev.lineWins.length > 1 ? 's' : ''}`);
    if (ev.scatterPay) parts.push(`bonus dispersés +${fmt(ev.scatterPay)}`);
    if (ev.total < bet && !wasFree) setMessage('RETOUR · ' + fmt(ev.total) + ' CRÉDITS', 'Bilan de la grille · −' + fmt(bet - ev.total));
    else setMessage('GAIN · ' + fmt(ev.total) + ' CRÉDITS', parts.join(' • '));
    if (winRatio >= 100) celebrate('mega', ev.total, 'GAIN EXCEPTIONNEL');
    else if (winRatio >= 25) celebrate('big', ev.total);
    else if (ev.total >= bet || wasFree) { sWin(); coinFountain(12); }
    if (!(window.WAR_STAGE && WAR_STAGE.ready)) highlightFeatures(ev, grid);
  } else {
    refreshDisplays(0);
    setMessage(ev.freeSpinsWon ? '10 PARTIES GRATUITES' : wasFree ? 'Partie gratuite — aucun gain' : 'Aucun gain', '');
  }
  const spinToken = fxGen;
  if (ev.allianceWins.length) {
    ev.allianceWins.forEach((a, i) => setTimeout(() => {
      if (spinToken !== fxGen) return;
      showBanner('COLLECTION !', `${a.name} — +${fmt(a.pay)} crédits`, 2100);
      if (wasFree || ev.total >= bet) { sFanfare(); coinFountain(20); }
    }, (winRatio >= 25 ? 3000 : 500) + i * 2300));
  }
  if (ev.freeSpinsWon) setTimeout(() => spinToken === fxGen && showBanner('PARTIES GRATUITES !', `${ev.freeSpinsWon} parties — gains ×2`), ev.allianceWins.length ? 2900 : (winRatio >= 25 ? 4400 : 600));

  const presentDelay = (ev.total > 0 ? 900 : 250) + ev.allianceWins.length * 2300 + (ev.freeSpinsWon ? 1600 : 0);
  if (ev.wheelTriggered) {
    inFeature = true;
    setTimeout(() => tankCinematic(bet), presentDelay);
    return;
  }
  endTurn();
}
function endTurn() {
  inFeature = false;
  if (pendingFsSummary && freeSpins > 0) {
    fsWinTotal += pendingFsSummary.total;
    pendingFsSummary = null;
  }
  if (pendingFsSummary && freeSpins === 0) {

    const s = pendingFsSummary; pendingFsSummary = null;
    const r = s.bet > 0 ? s.total / s.bet : 0;
    if (r >= 100) celebrate('mega', s.total, 'BONUS TERMINÉ');
    else if (r >= 25) celebrate('big', s.total, 'BONUS TERMINÉ');
    else { showBanner('BONUS TERMINÉ', `GAIN TOTAL : ${fmt(s.total)} crédits`, 3000); sCoin(); }
    fsTotal = 0; fsPlayed = 0;
    refreshDisplays();
  }
  if (freeSpins > 0) {
    setControlsEnabled(false);
    planNext(fsPlayed === 0 ? 2450 : 1150);
    return;
  }
  const gross = paid;
  const summary = descriptor === 'Roue directe' || steps.some(s => s.startsWith('Roue ') || s.includes('tours gratuits'));
  closeTicket();
  if (broken) return;
  setControlsEnabled(!doubleLeft);
  if (summary) {
    fxGen++;
    refreshDisplays(gross);
  }
  if (balance < totalBet()) { stopAuto(); setControlsEnabled(true); refreshDisplays(); }
  else if (doubleLeft || auto) planNext(gross > 0 ? 1700 : 850);
}

let cineTimers = [], cineActive = false, cineBet = 0, cineStart = 0;
function tankCinematic(bet) {
  cineActive = true; cineBet = bet; cineStart = Date.now();
  if (window.WAR_STAGE && WAR_STAGE.ready) {
    setMessage('LE DRAGON S’ÉVEILLE…', 'Le bonus s\'en vient !');
    WAR_STAGE.playCinematic('BONUS !');
    cineTimers.push(setTimeout(() => WAR_STAGE.lightWheel(), 1150));
    cineTimers.push(setTimeout(() => { endCine(); spinWheel(cineBet); }, 2500));
    return;
  }
  document.body.classList.add('cine-mode');
  const cine = $('#cine');
  cine.classList.remove('show'); void cine.offsetWidth; cine.classList.add('show');
  setMessage('LE DRAGON S’ÉVEILLE…', 'Le bonus s\'en vient !');
  cineTimers.push(setTimeout(lightUpWheel, 1450));
  cineTimers.push(setTimeout(() => { endCine(); spinWheel(bet); }, 2500));
}
function lightUpWheel() {
  wheelSegPaths.forEach((p, i) => cineTimers.push(setTimeout(() => p.classList.add('seg-lit'), i * 85)));
  cineTimers.push(setTimeout(() => wheelSegPaths.forEach(p => p.classList.remove('seg-lit')), 1250));
}
function endCine() {
  cineTimers.forEach(clearTimeout); cineTimers = [];
  cineActive = false;
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.endCinematic();
  document.body.classList.remove('cine-mode');
  $('#cine').classList.remove('show');
}

let wheelRotation = 0;
const wheelSegPaths = [];

let wheelIdleOn = false, wheelIdleLast = 0;
function startWheelIdle() {
  if (wheelIdleOn) return;
  const rotor = $('#wheel-rotor');
  if (!rotor) return;
  wheelIdleOn = true;
  wheelIdleLast = 0;
  rotor.style.transition = 'none';
  requestAnimationFrame(wheelIdleStep);
}
function wheelIdleStep(t) {
  if (!wheelIdleOn) return;
  if (wheelIdleLast) wheelRotation += (t - wheelIdleLast) * 0.0075;
  wheelIdleLast = t;
  const rotor = $('#wheel-rotor');
  if (rotor) rotor.style.transform = `rotate(${wheelRotation}deg)`;
  requestAnimationFrame(wheelIdleStep);
}
function stopWheelIdle() { wheelIdleOn = false; }
function buildWheel() {
  const svg = $('#wheel-svg');
  const NS = 'http://www.w3.org/2000/svg';
  const cx = 160, cy = 160, R = 152;
  WAR_ENGINE.wheel.forEach((seg, i) => {
    const a0 = (i * 30 - 90) * Math.PI / 180, a1 = ((i + 1) * 30 - 90) * Math.PI / 180;
    const x0 = cx + R * Math.cos(a0), y0 = cy + R * Math.sin(a0);
    const x1 = cx + R * Math.cos(a1), y1 = cy + R * Math.sin(a1);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M ${cx} ${cy} L ${x0} ${y0} A ${R} ${R} 0 0 1 ${x1} ${y1} Z`);
    path.setAttribute('fill', seg.color);
    path.setAttribute('stroke', '#f7d774');
    path.setAttribute('stroke-width', '2');
    path.classList.add('wheel-seg');
    wheelSegPaths.push(path);
    svg.appendChild(path);
    const am = ((i * 30 + 15) - 90) * Math.PI / 180;
    const tx = cx + (R * 0.665) * Math.cos(am), ty = cy + (R * 0.665) * Math.sin(am);
    const text = document.createElementNS(NS, 'text');
    text.setAttribute('x', tx); text.setAttribute('y', ty);
    text.setAttribute('class', 'wheel-label');

    const deg = (i * 30 + 15 - 90) + (Math.cos(am) < 0 ? 180 : 0);
    text.setAttribute('transform', `rotate(${deg} ${tx} ${ty})`);
    if (seg.label.length > 6) { text.setAttribute('textLength', '88'); text.setAttribute('lengthAdjust', 'spacingAndGlyphs'); }
    text.textContent = seg.label;
    svg.appendChild(text);
  });
}
function spinWheel(bet) {
  setMessage('LA ROUE BONUS TOURNE…', descriptor);
  document.body.classList.add('wheel-mode');
  $('#wheel-spot').scrollIntoView({ block: 'center' });
const idx = WAR_ENGINE.pickWheel(randomFraction);
  steps.push('Roue ' + WAR_ENGINE.wheel[idx].label);

  const seg = WAR_ENGINE.wheel[idx];
  const center = idx * 30 + 15;
  const jitter = (Math.random() * 16 - 8);
  const startAngle = wheelRotation;
  const target = startAngle + 360 * 6 + ((360 - center + jitter - (startAngle % 360)) % 360 + 360) % 360;
  wheelRotation = target;
  if (window.WAR_STAGE && WAR_STAGE.ready) {
    stopWheelIdle();
    WAR_STAGE.spinWheel(idx, () => {
      document.body.classList.remove('wheel-mode');
      resolveWheel(seg, bet, idx);
    });
    return;
  }
  const rotor = $('#wheel-rotor');
  document.querySelector('.wheel-frame').classList.add('spinning');

  stopWheelIdle();
  rotor.style.transition = 'none';
  rotor.style.transform = `rotate(${startAngle}deg)`;
  void rotor.offsetWidth;
  rotor.style.transition = 'transform 5.4s cubic-bezier(.1,.8,.08,1)';
  rotor.style.transform = `rotate(${target}deg)`;
  let ticks = 0;
  const tickIv = setInterval(() => { sTick(); if (++ticks > 46) clearInterval(tickIv); }, 105);
  setTimeout(() => {
    clearInterval(tickIv);
    document.body.classList.remove('wheel-mode');
    document.querySelector('.wheel-frame').classList.remove('spinning');
    rotor.style.transition = 'none';
    startWheelIdle();
    resolveWheel(seg, bet, idx);
  }, 5650);
}
function resolveWheel(seg, bet, idx) {
  const segEl = wheelSegPaths[idx];
  if (segEl) { segEl.classList.add('seg-win'); setTimeout(() => segEl.classList.remove('seg-win'), 2800); }
  if (seg.kind === 'jackpot') {
    const amount = takePool(seg.key);
    award(amount,true);
    celebrate('mega', amount);
    setMessage(`ROUE BONUS — ${seg.label} : +${fmt(amount)} CRÉDITS`, '');
    refreshDisplays(amount);
    setTimeout(endTurn, 1800);
  } else if (seg.kind === 'mult') {
    const amount = seg.value * bet;
    award(amount,true);
    if (seg.value >= 25) celebrate('big', amount);
    else { showBanner(`×${seg.value}`, `+${fmt(amount)} crédits`, 2400); sCoin(); coinFountain(30); }
    setMessage(`ROUE BONUS — ×${seg.value} LA MISE : +${fmt(amount)} CRÉDITS`, '');
    refreshDisplays(amount);
    setTimeout(endTurn, 1200);
  } else if (seg.kind === 'freespins') {
    freeSpins += seg.value;
    fsTotal += seg.value;
    showBanner('PARTIES GRATUITES !', `${seg.value} parties — gains ×2`, 2600);
    sFanfare();
    setMessage('ROUE BONUS — PARTIES GRATUITES', '');
    refreshDisplays();
    setTimeout(endTurn, 1200);
  } else if (seg.kind === 'conquest') {
    showBanner('BONUS JARDINS !', 'Explore les huit jardins', 2400);
    sFanfare();
    setTimeout(() => openConquest(bet), 1300);
  } else if (seg.kind === 'escadrille') {
    showBanner('BONUS ENVOL !', 'Les fleurs dansent dans le ciel…', 2400);
    sFanfare();
    setTimeout(() => openEscadrille(bet), 1300);
  } else if (seg.kind === 'canon') {
    showBanner('BONUS CIBLES !', 'Quatre tirs pour trouver les trois primes…', 2400);
    sFanfare();
    setTimeout(() => openCanon(bet), 1300);
  }
}

let conquest = null;
function openConquest(bet) {
  conquest = { targets: WAR_ENGINE.conquestTargets(randomFraction, bet), pot: 0, conquered: 0, bet, over: false };
  $('#cq-pot').textContent = '0';
  $('#cq-count').textContent = '0 / 8';
  $('#cq-msg').textContent = 'Choisis un jardin. En cas d’échec, tu gardes les primes déjà récoltées.';
  renderConquest();
  buildCqMap();
  $('#conquest').classList.add('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.openScene('conquest', conquest);
}

function buildCqMap() {
  const nodes = $('#cq-nodes');
  if (!nodes || !conquest) return;
  nodes.innerHTML = '';
  conquest.targets.forEach((t, i) => {
    const n = document.createElement('div');
    n.className = 'cq-node';
    n.id = `cq-node-${i}`;
    n.style.left = ((i + 0.5) / conquest.targets.length * 92 + 4) + '%';
    n.innerHTML = `<img src="${SAKURA_ICONS[WAR_ENGINE.byId[t.id].cc]}" alt="">`;
    nodes.appendChild(n);
  });
  const tank = $('#cq-tank');
  if (tank && window.WAR_ART && WAR_ART.tank) tank.src = WAR_ART4.tank;
  updateCqMap();
}
function updateCqMap() {
  if (!conquest) return;
  conquest.targets.forEach((t, i) => {
    const n = $(`#cq-node-${i}`);
    if (n) n.classList.toggle('taken', !!t.done);
  });
  const tank = $('#cq-tank');
  if (tank) tank.style.left = conquest.conquered >= conquest.targets.length
    ? '96%'
    : ((conquest.conquered + 0.5) / conquest.targets.length * 92 + 4) + '%';
}
function renderConquest() {
  const grid = $('#cq-grid');
  grid.innerHTML = '';
  for (const t of conquest.targets) {
    const card = document.createElement('button');
    card.className = 'cq-card' + (t.done ? ' done' : '') + (t.failed ? ' failed' : '');
    card.disabled = conquest.over || t.done || t.failed;
    const chance = Math.round(WAR_ENGINE.conquestChance(t, conquest.conquered) * 100);
    card.innerHTML = `<img src="${SAKURA_ICONS[WAR_ENGINE.byId[t.id].cc]}" alt="${t.name}">
      <span class="cq-name">${t.name}</span>
      <span class="cq-prize">${fmt(t.prize)} crédits</span>
      <span class="cq-chance">Réussite ≈ ${chance} %</span>
      ${t.done ? '<span class="cq-stamp">VISITÉ</span>' : ''}${t.failed ? '<span class="cq-stamp fail">FERMÉ</span>' : ''}`;
    card.addEventListener('click', () => attack(t, card));
    grid.appendChild(card);
  }
  updateCqMap();
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.renderConquest(conquest);
}
function attack(t, card) {
  if (!conquest || conquest.over || t.done || t.failed) return;
  const chance = WAR_ENGINE.conquestChance(t, conquest.conquered);
  if (Arcade.rand(100) < Math.round(chance*100)) {
    t.done = true;
    conquest.pot += t.prize;
    conquest.conquered++;
    sWin();
    $('#cq-msg').textContent = `${t.name} visité ! +${fmt(t.prize)} crédits. Continue ou encaisse.`;
    if (conquest.conquered >= 8) {
      const grand = takePool('grand');
      conquest.pot += grand;
      conquest.over = true;
      $('#cq-msg').textContent = `HUIT JARDINS ! GRAND JACKPOT : +${fmt(grand)} crédits !`;
      document.querySelector('.cq-box').classList.add('grand');
      celebrate('mega', grand);
      setTimeout(() => closeConquest(`Jardins complétés ! Butin : ${fmt(conquest.pot)} crédits`), 2200);
    }
  } else {
    t.failed = true;
    conquest.over = true;
    sBoom();
    if (card) card.classList.add('shake');
    const pl = $('#cq-plane');
    if (pl) { pl.classList.remove('fly'); void pl.offsetWidth; pl.classList.add('fly'); }
    $('#cq-msg').textContent = `Jardin fermé · ${t.name} ! Le bonus se termine — tu gardes ${fmt(conquest.pot)} crédits.`;
    setTimeout(() => closeConquest(`Bonus jardins terminé — butin gardé : ${fmt(conquest.pot)} crédits`), 2000);
  }
  $('#cq-pot').textContent = fmt(conquest.pot);
  $('#cq-count').textContent = `${conquest.conquered} / 8`;
  renderConquest();
  refreshDisplays();
}
function closeConquest(summary) {
  if (!conquest) return;
  award(conquest.pot,true);
  const pot = conquest.pot;
  conquest = null;
  document.querySelector('.cq-box').classList.remove('grand');
  $('#conquest').classList.remove('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.closeScene();
  setMessage(summary.toUpperCase(), '');
  refreshDisplays(pot);
  if (pot > 0) { sCoin(); coinFountain(26); }
  endTurn();
}

let escadrille = null;
function openEscadrille(bet) {
  escadrille = { field: WAR_ENGINE.escadrilleField(randomFraction), picksLeft: WAR_ENGINE.escadrillePicks, pot: 0, bet, over: false };
  $('#esc-msg').textContent = 'Touche 5 fleurs pour révéler leurs primes. LA FLEUR DORÉE rapporte le jackpot MINI !';
  renderEscadrille();
  $('#escadrille').classList.add('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.openScene('escadrille', escadrille);
}
function renderEscadrille() {
  const sky = $('#esc-sky');
  sky.innerHTML = '';
  escadrille.field.forEach((c, i) => {
    const b = document.createElement('button');
    b.className = 'esc-plane' + (c.revealed ? ' revealed' : '') + (c.gold && c.revealed ? ' gold' : '');
    b.disabled = escadrille.over || c.revealed;
    b.setAttribute('aria-label', 'Fleur ' + (i + 1));
    b.innerHTML = c.revealed
      ? (c.gold ? '<span class="esc-amt">MINI ★</span>' : (c.mult > 0 ? `<span class="esc-amt">+${fmt(c.mult * escadrille.bet)}</span>` : '<span class="esc-amt miss">VIDE</span>'))
      : '<span class="esc-q">?</span>';
    b.addEventListener('click', () => pickPlane(i));
    sky.appendChild(b);
  });
  $('#esc-picks').textContent = escadrille.picksLeft;
  $('#esc-pot').textContent = fmt(escadrille.pot);
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.renderEscadrille(escadrille);
}
function pickPlane(i) {
  if (!escadrille || escadrille.over) return;
  const c = escadrille.field[i];
  if (c.revealed) return;
  c.revealed = true;
  escadrille.picksLeft--;
  if (c.gold) {
    const amount = takePool('mini');
    escadrille.pot += amount;
    sFanfare(); coinFountain(30);
    $('#esc-msg').textContent = `LA FLEUR DORÉE ! Jackpot MINI : +${fmt(amount)} crédits !`;
  } else if (c.mult > 0) {
    escadrille.pot += c.mult * escadrille.bet;
    sCoin();
    $('#esc-msg').textContent = escadrille.picksLeft > 0
      ? `Prime révélée : +${fmt(c.mult * escadrille.bet)} crédits. Encore ${escadrille.picksLeft} fleur${escadrille.picksLeft > 1 ? 's' : ''} à toucher.`
      : `Prime révélée : +${fmt(c.mult * escadrille.bet)} crédits.`;
  } else {
    sBoom();
    $('#esc-msg').textContent = escadrille.picksLeft > 0 ? `Fleur vide… Encore ${escadrille.picksLeft} fleur${escadrille.picksLeft > 1 ? 's' : ''}.` : 'Dernière fleur vide.';
  }
  renderEscadrille();
  refreshDisplays();
  if (escadrille.picksLeft <= 0) { escadrille.over = true; setTimeout(closeEscadrille, 1100); }
}
function closeEscadrille() {
  if (!escadrille) return;
  const pot = escadrille.pot, bet = escadrille.bet;
  escadrille = null;
  $('#escadrille').classList.remove('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.closeScene();
  setMessage(`ENVOL TERMINÉ — BUTIN : ${fmt(pot)} CRÉDITS`);
  award(pot,true);
  refreshDisplays(pot);
  if (pot > 0) { sCoin(); coinFountain(26); celebrate(pot >= bet * 100 ? 'mega' : 'big', pot, 'ENVOL'); }
  endTurn();
}

let canon = null;
function openCanon(bet) {
  canon = { range: WAR_ENGINE.canonRange(randomFraction), shotsLeft: WAR_ENGINE.canonShots, hits: 0, pot: 0, bet, over: false };
  $('#canon-msg').textContent = '4 tirs, 9 cibles. Les cibles touchées révèlent des primes — touche les 3 pour le GROS PRIX : le jackpot MINOR !';
  renderCanon();
  $('#canon').classList.add('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.openScene('canon', canon);
}
function renderCanon() {
  const rg = $('#canon-range');
  rg.innerHTML = '';
  canon.range.forEach((t, i) => {
    const b = document.createElement('button');
    b.className = 'canon-target' + (t.revealed ? (t.hit ? ' hit' : ' miss') : '');
    b.disabled = canon.over || t.revealed;
    b.setAttribute('aria-label', 'Cible ' + (i + 1));
    b.innerHTML = t.revealed
      ? (t.hit ? `<span class="canon-amt">+${fmt(t.mult * canon.bet)}</span>` : '<span class="canon-amt miss">MANQUÉ</span>')
      : '';
    b.addEventListener('click', () => fireCanon(i));
    rg.appendChild(b);
  });
  $('#canon-shots').textContent = canon.shotsLeft;
  $('#canon-hits').textContent = canon.hits;
  $('#canon-pot').textContent = fmt(canon.pot);
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.renderCanon(canon);
}
function fireCanon(i) {
  if (!canon || canon.over) return;
  const t = canon.range[i];
  if (t.revealed) return;
  t.revealed = true;
  canon.shotsLeft--;
  if (t.hit) {
    canon.hits++;
    canon.pot += t.mult * canon.bet;
    sBoom();
    if (canon.hits >= 3) {
      const amount = takePool('minor');
      canon.pot += amount;
      canon.over = true;
      sFanfare(); coinFountain(34);
      $('#canon-msg').textContent = `TRIPLÉ PARFAIT ! Le gros prix tombe : jackpot MINOR +${fmt(amount)} crédits !`;
    } else {
      $('#canon-msg').textContent = `TOUCHÉ ! +${fmt(t.mult * canon.bet)} crédits. ${canon.hits}/3 cibles — encore ${canon.shotsLeft} tir${canon.shotsLeft > 1 ? 's' : ''}.`;
    }
  } else {
    sClick();
    $('#canon-msg').textContent = canon.shotsLeft > 0 ? `Manqué ! Encore ${canon.shotsLeft} tir${canon.shotsLeft > 1 ? 's' : ''} — vise juste.` : 'Manqué sur le dernier tir.';
  }
  renderCanon();
  refreshDisplays();
  if (canon.over || canon.shotsLeft <= 0) { canon.over = true; setTimeout(closeCanon, 1200); }
}
function closeCanon() {
  if (!canon) return;
  const pot = canon.pot, bet = canon.bet;
  canon = null;
  $('#canon').classList.remove('open');
  if (window.WAR_STAGE && WAR_STAGE.ready) WAR_STAGE.closeScene();
  setMessage(`CIBLES TERMINÉES — BUTIN : ${fmt(pot)} CRÉDITS`);
  award(pot,true);
  refreshDisplays(pot);
  if (pot > 0) { sCoin(); coinFountain(26); celebrate(pot >= bet * 100 ? 'mega' : 'big', pot, 'CIBLES'); }
  endTurn();
}

function buildPaytable() {
  const rows = WAR_ENGINE.symbols.filter(s => !s.scatter).slice().sort((a, b) => b.pays[5] - a.pays[5]).map(s => {
    const icon = s.wild
      ? `<img class="pt-art" src="${(window.WAR_ART || {}).wild || ''}" alt="Joker">`
      : `<img class="pt-flag" src="${SAKURA_ICONS[s.cc]}" alt="">`;
    return `<tr><td>${icon} ${s.name}${s.wild ? ' (joker)' : ''}</td><td>${s.pays[3]}</td><td>${s.pays[4]}</td><td>${s.pays[5]}</td></tr>`;
  }).join('');
  $('#pt-symbols').innerHTML = rows;
  $('#pt-alliances').innerHTML = WAR_ENGINE.alliances.map(a => {
    const names = a.members.map(m => WAR_ENGINE.byId[m].name).join(' + ');
    const unit = a.unit === 'line' ? '× mise totale ÷ 25' : '× la mise totale';
    return `<tr><td>${a.name}<br><small>${names} — tous visibles à l'écran</small></td><td>${a.mult} ${unit}</td></tr>`;
  }).join('');
  $('#pt-wheel').innerHTML = WAR_ENGINE.wheel.map(s => `<span class="pt-chip" style="background:${s.color}">${s.label} · ${percent(s.w / WAR_WHEEL.reduce((v,x)=>v+x.w,0))}</span>`).join(' ');
}

// Original cabinet controls open a single panel. No extra persistent bars.
const panel = $('#paytable'), options = $('#options');
let focusBack;
function isIdle() { return !ticket && !spinning && !inFeature && freeSpins === 0 && !broken; }
function showPanel(tab) {
  if (!allowed() || !isIdle() || doubleLeft || panel.classList.contains('open')) return;
  stopAuto(); clearTimeout(nextSpin); sClick();
  focusBack = document.activeElement;
  $('#rate').textContent = 'RTP de base · ' + percent(rates(totalBet()).rtp) + ' · Mise de ' + fmt(totalBet()) + ' crédits';
  panel.classList.add('open');
  $('#cabinet').inert = true;
  $('#pt-close').focus();
  panel.querySelector('.pt-scroll').scrollTop = 0;
  $('#pause').disabled = !!breakTime();
  $('#pause').textContent = breakTime() ? 'PAUSE · ' + breakTime() + ' MIN' : 'PAUSE 15 MIN';
  $('#patterns').replaceChildren();
  WAR_LINES.forEach((line,i) => {
    const path = document.createElement('div');
    if (i >= LINE_OPTS[linesIdx]) path.dataset.off = '';
    const points = line.map((row,x) => [x*10+3,row*10+3].join(',')).join(' ');
    path.innerHTML = String(i+1) + '<svg viewBox="0 0 46 26" aria-hidden="true"><polyline stroke="' + LINE_COLORS[i] + '" points="' + points + '" fill="none" stroke-width="2" stroke-linejoin="round"/></svg>';
    $('#patterns').appendChild(path);
  });
  renderOptions(tab);
}
function closePanel() {
  panel.classList.remove('open');
  $('#cabinet').inert = false;
  if (focusBack?.isConnected) focusBack.focus({preventScroll:true});
}
const localMissions = [
  ['Première floraison','Terminer une partie'],
  ['Voyage','Jouer à trois jeux différents'],
  ['Deux univers','Essayer deux catégories'],
  ['Grande tournée','Découvrir cinq jeux'],
  ['Finale','Terminer une coupe locale de cinq manches']
];
function renderOptions(tab) {
  options.replaceChildren();
  options.hidden = !tab;
  panel.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', b.id === 'access-' + tab));
  const line = (text,tag='p') => {
    const e = document.createElement(tag); e.textContent = text; options.append(e); return e;
  };
  const action = (text,fn,disabled=false) => {
    const b = line(text,'button'); b.className = 'deck-btn'; b.disabled = disabled;
    b.onclick = () => { if (isIdle() && panel.classList.contains('open')) fn(); };
  };
  const priced = (cost,fn) => {
    line('Solde · ' + fmt(wallet.balance) + ' crédits virtuels');
    action('Confirmer · ' + fmt(cost) + ' crédits',fn,!!breakTime() || wallet.balance < cost);
    if (wallet.balance < cost) line('Recharge gratuite disponible ci-dessous.');
  };
  if (tab === 'wheel') {
    line('ACHAT DE BONUS · CRÉDITS FICTIFS','h3');
    line('Accès direct à la roue, sans gain de dispersion. Mise de référence fixe de 25 crédits pour les prix et les tours gratuits. RTP de base · ' + percent(expectedWheel / wheelCost) + '.');
    priced(wheelCost, () => {
      if (!book(wheelCost,'Roue directe',baseWheel)) return;
      closePanel();
      inFeature = true;
      fxGen++;
      lastTotalBet = baseWheel;
      setControlsEnabled(false);
      clearWinFx(); refreshDisplays(0);
      sFanfare();
      tankCinematic(baseWheel);
    });
  } else if (tab === 'double') {
    line('DOUBLE CHANCE','h3');
    line('Deux tours indépendants de ' + fmt(totalBet()) + ' crédits, débités au départ de chaque tour. Chaque tour peut déclencher ses propres bonus. Les probabilités par tour restent identiques.');
    priced(totalBet()*2, () => {closePanel(); doubleLeft = 2; doSpin();});
  } else if (tab === 'club') {
    const c = wallet.club;
    line('VIP ' + c.level.toUpperCase() + ' · ' + c.tickets + ' BILLET(S)','h3');
    line('Un billet de club par mission. Niveaux Or, Rubis et Diamant à 1, 3 et 5 missions validées. Aucun effet sur les tirages.');
    const claim = (kind, i) => {
      if (!wallet.clubAction(kind,i)) return halt();
      sCoin(); renderOptions('club');
    };
    if (!c.pass) action('Activer le pass gratuit · +2 billets', () => claim('pass'));
    else line('Pass gratuit actif');
    c.missions.forEach((m,i) => {
      const [title,desc] = localMissions[i];
      line((m.taken ? '✓ ' : '') + title + ' · ' + desc);
      if (m.ready && !m.taken) action('Obtenir un billet', () => claim('claim',i));
    });
    if (c.tour) line('Coupe locale · ' + c.tour.length + '/5 · ' + c.tour.reduce((a,b)=>a+b,0) + ' points');
    else action('Participer à la coupe locale', () => claim('tour'));
    line('La coupe additionne le rapport gain/mise × 100 des cinq prochaines parties, plafonné à 500 points par partie. Les billets sont utilisables à la roue du club dans l’arcade.');
    c.scores.slice(0,3).forEach((score,i) => line((i+1) + '. ' + score.score + ' points'));
  } else if (tab === 'log') {
    line('HISTORIQUE LOCAL','h3');
    const stats = wallet.stats(game);
    line(stats ? stats.n + ' parties · ' + fmt(stats.cost) + ' misés · ' + fmt(stats.paid) + ' reçus' : 'Aucune partie de Fortune Sakura terminée.');
    for (const h of wallet.history.filter(h=>h.label===game.title || h.label==='Free refill')) {
      const name = h.id ? '#' + h.id + ' · ' + h.message + ' · Mise ' + fmt(h.cost) + ' · Gain ' + fmt(h.paid) : 'Recharge gratuite de 1 000';
      line(new Date(h.time).toLocaleString('fr-CA') + ' · ' + name + ' · Solde ' + fmt(h.balance)).className = 'history-row';
    }
  }
}
function refill() {
  if (!isIdle() || !allowed()) return;
  stopAuto();
  if (!wallet.refill()) return halt();
  balance = wallet.balance;
  fxGen++;
  $('#d-gain').textContent = $('#d-gain').dataset.target || '0';
  if (panel.classList.contains('open')) closePanel();
  sCoin(); setMessage('1 000 CRÉDITS FICTIFS AJOUTÉS', 'Recharge gratuite');
  refreshDisplays();
}
function wireMenu() {
  $('#btn-spin').disabled = false;
  $('#btn-info').onclick = () => showPanel();
  $('.lcd').onclick = () => showPanel('club');
  $('.lcd').onkeydown = e => {
    if (['Enter','Space'].includes(e.code)) { e.preventDefault(); e.stopPropagation(); showPanel('club'); }
  };
  $('.wheel-frame').onclick = () => showPanel('wheel');
  $('#wheel-spot').onclick = e => {
    if (!document.body.classList.contains('gl')) return;
    const box = $('.wheel-frame').getBoundingClientRect();
    if (e.clientX >= box.left && e.clientX <= box.right && e.clientY >= box.top && e.clientY <= box.bottom) showPanel('wheel');
  };
  for (const tab of ['double','wheel','club','log']) $('#access-'+tab).onclick = () => renderOptions(tab);
  $('#pt-close').onclick = closePanel;
  $('#pause').onclick = () => {
    pausedTo = Date.now() + 900000;
    try { storage?.setItem('c4free.until', String(pausedTo)); } catch {}
    stopAuto(); closePanel(); setMessage('PAUSE DE 15 MINUTES','Les mises sont suspendues.');
  };
  $('#btn-reload').onclick = $('#refill').onclick = refill;
  document.addEventListener('keydown', e => {
    if (e.code === 'Escape' && panel.classList.contains('open')) closePanel();
    if (e.code !== 'Space' || e.repeat || doubleLeft || e.target.closest('button,a,[role=button]') || !allowed() || panel.classList.contains('open')) return;
    e.preventDefault();
    if (isIdle()) { stopAuto(); doSpin(); }
  });
}

function wireControls() {
  wireMenu();
  $('#btn-spin').addEventListener('click', () => { sClick(); stopAuto(); doSpin(); });
  $('#btn-lines-minus').addEventListener('click', () => { linesIdx = (linesIdx + LINE_OPTS.length - 1) % LINE_OPTS.length; sClick(); refreshDisplays(); });
  $('#btn-lines-plus').addEventListener('click', () => { linesIdx = (linesIdx + 1) % LINE_OPTS.length; sClick(); refreshDisplays(); });
  $('#btn-bet-minus').addEventListener('click', () => { betIdx = (betIdx + BET_OPTS.length - 1) % BET_OPTS.length; sClick(); refreshDisplays(); });
  $('#btn-bet-plus').addEventListener('click', () => { betIdx = (betIdx + 1) % BET_OPTS.length; sClick(); refreshDisplays(); });
  $('#btn-max').addEventListener('click', () => { linesIdx = LINE_OPTS.length - 1; betIdx = BET_OPTS.length - 1; sClick(); refreshDisplays(); });
  $('#btn-auto').addEventListener('click', function () { sClick();
    if (auto) { stopAuto(); return; }
    if (!isIdle() || doubleLeft) return;
    auto = true; this.classList.add('on'); doSpin(); });
  $('#btn-sound').addEventListener('click', function () { soundOn = !soundOn; this.textContent = soundOn ? 'SON : OUI' : 'SON : NON'; sClick(); refreshDisplays(); });

  $('#cq-cash').addEventListener('click', () => { if (conquest && !conquest.over) { conquest.over = true; closeConquest(`Butin encaissé : ${fmt(conquest.pot)} crédits`); } });
}

function buildRails() {
  const L = $('#rail-left'), R = $('#rail-right');
  for (let n = 1; n <= 25; n++) {
    const d = document.createElement('div');
    d.className = 'rail-num';
    d.id = `rail-${n}`;
    d.textContent = n;
    d.style.setProperty('--c', WAR_ENGINE.lineColors[(n - 1) % WAR_ENGINE.lineColors.length]);
    (n % 2 === 1 ? L : R).appendChild(d);
  }
}

function init() {
  if (window.WAR_ART) {
    if (WAR_ART.marquee) $('#marquee-art').src = WAR_ART.marquee;
    if (WAR_ART.belly) $('#belly-art').src = WAR_ART.belly;
    if (WAR_ART.tank) { const ct = $('#cine-tank'); if (ct) ct.src = WAR_ART4.tank; }
    if (WAR_ART.background) {
      $$('.art-bg').forEach(el => { el.style.backgroundImage = `url(${WAR_ART.background})`; });
    }
  }

  if (window.WAR_TOPPER && WAR_TOPPER.sky) {
    const ta = document.querySelector('.topper-art');
    if (ta) ta.style.backgroundImage = `url(${WAR_TOPPER.sky})`;
  }
  if (window.WAR_ART4 && WAR_ART4.plane) document.documentElement.style.setProperty('--plane-url', `url(${WAR_ART4.plane})`);
  if (window.WAR_ART && WAR_ART.marquee) {
    const lw = document.querySelector('.logo-wrap');
    if (lw) lw.style.setProperty('--logo-url', `url(${WAR_ART.marquee})`);
  }
  $$('img.art-img').forEach(img => img.addEventListener('error', () => { img.style.display = 'none'; }));
  $('#btn-sound').textContent = soundOn ? 'SON : OUI' : 'SON : NON';
  layoutCells();
  buildReels();
  if (window.ResizeObserver) {
    const reelsEl = $('#reels');
    if (reelsEl) new ResizeObserver(() => { layoutCells(); fitNames(); }).observe(reelsEl);
  }
  window.addEventListener('load', () => { layoutCells(); fitNames(); });
  buildWheel();
  startWheelIdle();
  buildRails();
  buildPaytable();
  wireControls();
  refreshDisplays();
  setMessage('FORTUNE SAKURA', '3 BONUS · Roue — GAINS · Double chance et VIP');
  if (!storage) setMessage('SESSION TEMPORAIRE', 'Stockage indisponible · crédits limités à cet onglet');
}

window.WAR_HOOKS = {
  attack: i => { if (conquest) attack(conquest.targets[i], null); },
  cash: () => { if (conquest && !conquest.over) { conquest.over = true; closeConquest(`Butin encaissé : ${fmt(conquest.pot)} crédits`); } },
  pick: i => pickPlane(i),
  fire: i => fireCanon(i),
};
window.WAR_DOM_SYNC = () => { if (currentGrid) renderGrid(currentGrid); startWheelIdle(); };
window.WAR_GL_ONREADY = function () {
  if (window.WAR_STAGE && WAR_STAGE.ready) {
    if (currentGrid) WAR_STAGE.setGrid(currentGrid);
    stopWheelIdle();
    WAR_STAGE.setJackpots(jackpots, false);
    WAR_STAGE.setFreeSpins(freeSpins > 0 || fsTotal > 0);
  }
};
window.WAR_GL_RESIZED = function () {
  if (window.WAR_STAGE && WAR_STAGE.ready) {
    WAR_STAGE.setJackpots(jackpots, false);
    WAR_STAGE.setFreeSpins(freeSpins > 0 || fsTotal > 0);
  }
};
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
}
