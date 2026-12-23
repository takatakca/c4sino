// Local regression tests for the two phones, wheel and streamer controls.
'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {join} = require('node:path');
const {pathToFileURL} = require('node:url');
const entry = file => pathToFileURL(join(__dirname, '..', file)).href;

async function offline(fn) {
  const browser = await chromium.launch({executablePath:process.env.C4_CHROMIUM || undefined});
  try {
    const page = await browser.newPage({offline:true, locale:'fr-CA', viewport:{width:390,height:844}});
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.setDefaultTimeout(12000);
    await fn(page);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}

test('The free wheel accepts a single spin and settles once, including with reduced motion', () => offline(async page => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(entry('../index.html'));
  await page.evaluate(() => {
    window.spins = [];
    for (const event of ['c4:spinstart','c4:spin']) document.addEventListener(event, () => window.spins.push(event));
    document.getElementById('wheelBtn').click();
    document.querySelector('.wheel-box').click();
  });
  await page.waitForFunction(() => window.spins.includes('c4:spin'));
  // Wait past the fallback timer so that a double settlement is observable.
  await page.waitForTimeout(720);
  assert.deepEqual(await page.evaluate(() => window.spins), ['c4:spinstart','c4:spin']);
  assert.ok(await page.locator('#wheelBtn').isEnabled());
  assert.ok((await page.locator('#spinResult').textContent()).length > 0);
  assert.equal(await page.locator('#spinResult a').getAttribute('href'), 'signup.html');
}));

test('WAR uses the same complete local video and poster on both pages', () => offline(async page => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(entry('../index.html'));
  const source = await page.locator('.screen-vid source').evaluate(e => e.src);
  const poster = await page.locator('.screen-vid').evaluate(e => e.poster);
  assert.equal(source, entry('../assets/video/slot-phone.mp4'));
  await page.goto(entry('index.html'));
  const phone = page.locator('.cine-phone');
  const movie = phone.locator('video');
  await phone.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  assert.equal(await movie.evaluate(e => e.src), source);
  assert.equal(await movie.evaluate(e => e.poster), poster);
  assert.ok(await movie.evaluate(e => e.paused && e.playsInline && e.loop && e.muted));
  assert.equal(await movie.evaluate(e => getComputedStyle(e).objectFit), 'contain');
  const frame = await movie.boundingBox();
  assert.ok(Math.abs(frame.width / frame.height - 9/16) < .005);
  assert.ok((await phone.locator('button').boundingBox()).y >= frame.y + frame.height - 1);
  // Some open-source Chromium distributions don't ship H.264.
  if (await movie.evaluate(e => !!e.canPlayType('video/mp4; codecs="avc1.64001f"'))) {
    await phone.locator('button').click();
    await page.waitForFunction(() => document.querySelector('.cine-phone video').currentTime > .05);
    assert.deepEqual(await movie.evaluate(e => [e.videoWidth,e.videoHeight]), [720,1280]);
    await phone.locator('button').click();
    assert.ok(await movie.evaluate(e => e.paused));
    const alternate = page.locator('.war-film-switch');
    await alternate.click();
    await page.waitForFunction(() => document.querySelector('.cine-phone video').currentTime > .05);
    assert.equal(await movie.evaluate(e => e.src), entry('war-video/war.mp4'));
    await alternate.click();
    assert.equal(await movie.evaluate(e => e.src), source);
  }
}));

test('Mobile streamer settings stay readable and agree with the masked credit counter', () => offline(async page => {
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(entry('index.html'));
  await page.locator('.streamer-hero-body').waitFor();
  for (const width of [320,390,768,1366]) {
    await page.setViewportSize({width,height:844});
    const violations = await page.evaluate(() => {
      const cards = [...document.querySelectorAll('.streamer-hero-body, .content-box, .gg-box, .streamer-panel-btn')];
      return cards.filter(e => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth + 1)
        .map(e => e.className);
    });
    assert.deepEqual(violations, [], String(width));
  }
  await page.setViewportSize({width:390,height:844});
  await page.locator('.streamer-hero-body .streamer-cta').click();
  await page.locator('#copy .action.primary').last().click();
  assert.equal(await page.locator('#credits').textContent(), '•••');
  const privacy = page.locator('#copy .streamer-privacy').first();
  await privacy.click();
  assert.equal(await privacy.getAttribute('aria-pressed'), 'false');
  assert.notEqual(await page.locator('#credits').textContent(), '•••');
  assert.match(await page.locator('#streamerBar .streamer-note').textContent(), /Solde visible/);
  await page.locator('#copy button').first().click();
  await page.locator('.clip-replay').waitFor();
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.keyboard.press('Escape');
  await page.locator('.clip-replay').waitFor({state:'detached'});
}));

test('The optional WAR trailer preserves all 28 original pieces byte for byte', () => {
  const {readFileSync} = require('node:fs');
  const from = name => readFileSync(join(__dirname,'..','war-video', name));
  const parts = Array.from({length:28}, (_,i) => from(String(i+1).padStart(3,'0') + '.b64').toString());
  assert.ok(from('war.mp4').equals(Buffer.from(parts.join(''), 'base64')));
});
