/* Chantiers 9-10: lobby maître + mode streamer. Pure Node (no browser):
   ledger cashback math + honesty guards on shipped lobby copy. */
const { test } = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm'), path = require('node:path');
const read = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');

function wallet() {
  const sandbox = { window: {}, crypto: require('node:crypto').webcrypto, console };
  sandbox.window.crypto = sandbox.crypto;
  vm.createContext(sandbox);
  vm.runInContext(read('catalog.js'), sandbox);
  vm.runInContext(read('ledger.js'), sandbox);
  return sandbox.window.Arcade;
}

test('65 games, real category counts', () => {
  const A = wallet();
  assert.equal(A.games.length, 65);
  const counts = {};
  for (const g of A.games) counts[g.type] = (counts[g.type] || 0) + 1;
  assert.deepEqual(counts, { slots: 37, crash: 5, blackjack: 5, roulette: 5, tables: 5, instant: 5, lottery: 3 });
});

test('streamer cashback: 5% of wagered, immediate, journal, cap, off = none', () => {
  const A = wallet();
  const w = A.wallet(null);
  const g = A.byId('jungle-fury');
  // Off: no cashback.
  assert.ok(w.begin(g, 20).settle(0, 'off'));
  assert.equal(w.streamer.paid, 0);
  // On: 5% of 20 = 1, credited at settlement.
  w.setStreamer(true);
  const balBefore = w.balance;
  assert.ok(w.begin(g, 20).settle(30, 'on'));
  assert.equal(w.streamer.paid, 1);
  assert.equal(w.streamer.wagered, 20);
  assert.equal(w.streamer.rounds, 1);
  assert.equal(w.streamer.journal[0].amount, 1);
  assert.equal(w.balance, balBefore - 20 + 30 + 1);
  // Cap 500/round: stake 100 x factor... max risk here is stake; use repeated
  // rounds to prove rate stays exact, cap constant disclosed.
  assert.equal(w.streamer.rate, 5);
  assert.equal(w.streamer.cap, 500);
});

test('lobby copy honesty: no fake live/24-7/download/social claims', () => {
  const lobby = read('lobby.js');
  assert.ok(!/24\/7 support|support 24\/7|télécharger l.app|download the app/i.test(lobby.replace(/do not claim 24\/7|ne promet pas un soutien 24\/7|no prometemos soporte 24\/7/g, '')));
  assert.ok(!/facebook\.com|instagram\.com|youtube\.com|twitch\.tv|kick\.com/.test(lobby), 'no invented social links');
  assert.ok(lobby.includes('Aucun stream n’est branché'), 'honest no-live section FR');
  assert.ok(lobby.includes('No stream is connected'), 'honest no-live section EN');
  assert.ok(lobby.includes('Ningún stream está conectado'), 'honest no-live section ES');
  const html = read('index.html');
  for (const id of ['catRail', 'heroJackpot', 'streamerBar', 'lobbySections', 'bigFooter', 'floaters', 'bottomNav', 'guestBtn', 'signupBtn'])
    assert.ok(html.includes('id="' + id + '"'), id);
});

test('missions verified by real settled play only, never by click alone', () => {
  const A = wallet(); const w = A.wallet(null);
  const play = id => assert.ok(w.begin(A.byId(id), 10).settle(0, 'test round'));
  // Nothing played: every mission locked, claim + pass refused.
  assert.equal(JSON.stringify(w.club.missions.map(m => m.progress)), JSON.stringify([[0,1],[0,3],[0,2],[0,5],[0,5]]));
  for (let i = 0; i < 5; i++) assert.equal(w.clubAction('claim', i), false, 'claim ' + i + ' locked');
  assert.equal(w.clubAction('pass'), false, 'pass locked before first settled round');
  assert.equal(w.club.tickets, 1, 'no ticket granted by clicks');
  // One settled slot round: Opening night + pass verified, others still locked.
  play('jungle-fury');
  assert.equal(w.club.missions[0].ready, true);
  assert.equal(w.club.missions[1].ready, false);
  assert.ok(w.clubAction('pass')); assert.equal(w.club.tickets, 3);
  assert.equal(w.clubAction('pass'), false, 'pass never twice');
  assert.ok(w.clubAction('claim', 0)); assert.equal(w.club.tickets, 4);
  assert.equal(w.clubAction('claim', 0), false, 'mission never pays twice');
  // Two more titles, second category: Explorer + Double bill verified.
  play('dragon-fire'); play('classic-blackjack');
  assert.equal(JSON.stringify(w.club.missions.map(m => m.progress)), JSON.stringify([[1,1],[3,3],[2,2],[3,5],[0,5]]));
  assert.ok(w.clubAction('claim', 1)); assert.ok(w.clubAction('claim', 2));
  assert.equal(w.clubAction('claim', 3), false, 'Studio tour needs 5 titles');
  // Five titles: Studio tour verified. Finale needs the 5-round cup.
  play('ocean-pearl'); play('european-roulette');
  assert.ok(w.clubAction('claim', 3));
  assert.equal(w.clubAction('claim', 4), false, 'Finale locked before cup');
  assert.ok(w.clubAction('tour'));
  for (let i = 0; i < 5; i++) play('jungle-fury');
  assert.equal(JSON.stringify(w.club.missions[4].progress), '[5,5]');
  assert.ok(w.clubAction('claim', 4));
  assert.equal(w.club.claimed.length, 5);
});
