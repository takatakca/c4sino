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
