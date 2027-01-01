// Exercise the landing scripts without a server, dependencies or real user data.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const home = read('index.html');
const scripts = ['js/main.js', 'js/landing-v10.js'];
const languages = ['fr', 'en', 'es'];

test('the landing page offers guest access without sign-up controls', () => {
  assert.doesNotMatch(home, /<(?:form|input|textarea)\b|href=["']signup\.html|landing-v12\.js/i);
  const showcase = home.match(/<section\b[^>]*id="showcase"[^>]*>([\s\S]*?)<\/section>/)[1];
  assert.doesNotMatch(showcase, /inscris-toi|subscribe|suscríbete/i);
  assert.match(showcase, /class="v12-sub"[^>]*>\s*<a\b[^>]*href="arcade\/"/);
  assert.match(showcase, /data-fr="Mode invité" data-en="Guest mode" data-es="Modo invitado"/);
  assert.ok(home.includes('src="js/main.js') && home.includes('src="js/landing-v10.js'));
  assert.ok(home.indexOf('src="js/main.js') < home.indexOf('src="js/landing-v10.js'));
  for (const file of [...scripts, 'js/landing-v12.js']) {
    assert.doesNotMatch(read(file), /notifyEmail|<(?:form|input|textarea)\b/i, file);
  }
});

function button(dataset) {
  const clicks = [];
  return {
    dataset, classList: { toggle() {} },
    addEventListener(type, fn) { if (type === 'click') clicks.push(fn); },
    click() { clicks.forEach(fn => fn()); },
  };
}

function start(language, saved, blocked = false) {
  const pageButtons = languages.map(lang => button({ lang }));
  const popupButtons = languages.map(l => button({ l }));
  const notice = home.match(/<p class="v12-fine"([^>]*)>/)[1];
  const attrs = Object.fromEntries([...notice.matchAll(/(data-\w+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
  const fine = { getAttribute: key => attrs[key] };
  const calls = [];
  function storage(key) {
    calls.push(key);
    if (blocked) throw Error('Storage unavailable');
    return key === 'c4.lang' ? saved : null;
  }
  const fields = {};
  const popup = {
    setAttribute() {}, addEventListener() {}, classList: { add() {} },
    querySelector(selector) {
      return fields[selector] ??= { style: {}, append() {}, addEventListener() {} };
    },
    querySelectorAll: selector => selector === '.v10-langs button' ? popupButtons : [],
  };
  const document = {
    documentElement: { lang: 'en' }, body: { append() {} }, addEventListener() {},
    createElement: tag => tag === 'div' ? popup : { setAttribute() {}, querySelector: () => ({ style: {} }) },
    querySelector: selector => pageButtons.find(b => selector === '.langs button[data-lang="' + b.dataset.lang + '"]'),
    querySelectorAll: selector => selector === '.langs button' ? pageButtons : selector === '[data-fr]' ? [fine] : [],
  };
  const context = {
    document, window: {}, navigator: { language }, IntersectionObserver: class {},
    setTimeout: fn => fn(), localStorage: { getItem: storage, setItem: storage },
    sessionStorage: { getItem: storage, setItem: storage },
  };
  for (const filename of scripts) runInNewContext(read(filename), context, { filename });
  for (const code of languages) {
    assert.ok(home.includes('data-lang="' + code + '"'));
    assert.ok(popup.innerHTML.includes('data-l="' + code + '"'));
  }
  assert.doesNotMatch(popup.innerHTML, /<(?:input|form|textarea)\b/i);
  assert.match(popup.innerHTML, /class="guest" href="arcade\/"/);
  assert.deepEqual([...new Set(calls)].sort(), ['c4.lang', 'c4.v10pop']);
  return { pageButtons, popupButtons, fine, fields };
}

const checks = [
  [/Aucun courriel collecté/, /inscription en pause/, /invité/],
  [/No email collected/, /registration paused/, /guest/],
  [/No se recopila el correo/, /registro en pausa/, /invitado/],
];
function checkLanguage(state, i) {
  const [notice, paused, guest] = checks[i];
  assert.match(state.fine.textContent, notice);
  assert.match(state.fine.textContent, /18\+/);
  assert.match(state.fields['.fine'].textContent, paused);
  assert.match(state.fields['.fine'].textContent, /18\+/);
  assert.match(state.fields['.guest'].textContent, guest);
}

test('guest notices follow both language selectors with storage blocked', () => {
  const state = start('es-MX', null, true);
  checkLanguage(state, 2);
  for (const buttons of [state.pageButtons, state.popupButtons]) {
    buttons.forEach((b, i) => { b.click(); checkLanguage(state, i); });
  }
});

test('saved language is used and an unknown value falls back to French', () => {
  checkLanguage(start('fr-CA', 'en'), 1);
  checkLanguage(start('en', 'unknown'), 0);
});
