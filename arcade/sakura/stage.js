// Fortune Sakura · Présentation WebGL de la borne WAR · Taktak
(function () {
  'use strict';
  if (!window.PIXI || !window.SAKURA_TEXTURES || !window.WAR_FLAGS) return;

  const FL = window.WAR_FLAGS;
  const GOLD = 0xf7d774, GOLD_DEEP = 0xc9a227;
  const fmt = n => n.toLocaleString('fr-CA', { maximumFractionDigits: 2 });
  const stage = { ready: false };
  window.WAR_STAGE = stage;

  /* ---------------- mini-moteur de tweens ---------------- */
  const tweens = new Set();
  const easeOutCubic = k => 1 - Math.pow(1 - k, 3);
  const easeInOut = k => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
  function cubicBezier(x1, y1, x2, y2) {
    const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
    const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
    const sx = t => ((ax * t + bx) * t + cx) * t, sy = t => ((ay * t + by) * t + cy) * t;
    return x => {
      let t = x;
      for (let i = 0; i < 5; i++) { const e = sx(t) - x; if (Math.abs(e) < 1e-4) break; t -= e / ((3 * ax * t + 2 * bx) * t + cx || 1); }
      return sy(t);
    };
  }
  function tween(durMs, update, opts) {
    opts = opts || {};
    return new Promise(res => {
      const tw = { t0: performance.now(), dur: durMs, update, ease: opts.ease || easeOutCubic, tag: opts.tag || null, dead: false,
        done() { tweens.delete(tw); if (opts.onDone) opts.onDone(); res(); } };
      tweens.add(tw);
    });
  }
  function killTweens(tag) { for (const tw of [...tweens]) if (tw.tag === tag) { tw.dead = true; tweens.delete(tw); } }
  function stepTweens(now) {
    for (const tw of [...tweens]) {
      let k = (now - tw.t0) / tw.dur; if (k >= 1) k = 1; if (k < 0) k = 0;
      tw.update(tw.ease(k));
      if (k === 1) tw.done();
    }
  }

  /* ---------------- état ---------------- */
  let app = null, W = 0, H = 0;
  let cabEl, holderEl;
  let bgLayer, upperLayer, reelsClip, reelsLayer, winLayer, fxLayer, sceneLayer;
  const tex = {}, flagTex = {};
  let tileBackTex, coinTex, targetTex, beamTex, hubTex, glowTex;
  let rects = { cab: null, upper: null, reels: null, main: null };
  let colW = 0, cellH = 0;
  let curGrid = null;
  const reelViews = [];
  let spinningGL = false;
  let completePending = null;
  function returnToDOM() {
    // Le tirage est déjà fait. Une perte du GPU ne doit ni le rejouer ni le perdre.
    if (!stage.ready) return;
    stage.ready = false;
    document.body.classList.remove('gl');
    holderEl.classList.remove('bonus');
    holderEl.hidden = true;
    app.stop();
    stopWhir();
    if (cineView?._dustIv) clearInterval(cineView._dustIv);
    const finish = completePending;
    completePending = null;
    finish?.();
    window.WAR_DOM_SYNC?.();
  }
  const particles = [];
  const winPulses = [];
  let audioCtx = null, whirNodes = null;

  function relRect(el) {
    const c = cabEl.getBoundingClientRect(), r = el.getBoundingClientRect();
    return { x: r.left - c.left, y: r.top - c.top, w: r.width, h: r.height };
  }
  function computeRects() {
    rects.cab = { x: 0, y: 0, w: cabEl.clientWidth, h: cabEl.clientHeight };
    rects.upper = relRect(document.querySelector('.upper-screen'));
    rects.reels = relRect(document.getElementById('reels'));
    rects.main = relRect(document.querySelector('.main-screen'));
    W = rects.cab.w; H = rects.cab.h;
    colW = rects.reels.w / 5; cellH = rects.reels.h / 3;
  }

  /* ---------------- textures procédurales (canvas 2D) ---------------- */
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    return PIXI.Texture.from(c);
  }
  function buildProcedural() {
    tileBackTex = canvasTex(200, 190, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#2b3768'); grad.addColorStop(0.5, '#141c44'); grad.addColorStop(1, '#0a0f2a');
      g.fillStyle = grad;
      g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fill();
      g.strokeStyle = 'rgba(247,215,116,0.55)'; g.lineWidth = 3;
      g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 15); g.stroke();
      const sheen = g.createLinearGradient(0, 0, w, h);
      sheen.addColorStop(0, 'rgba(255,255,255,0.20)'); sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
      g.fillStyle = sheen; g.beginPath(); g.roundRect(2, 2, w - 4, h - 4, 18); g.fill();
    });
    glowTex = canvasTex(120, 114, (g, w, h) => {
      g.fillStyle = '#ffffff';
      g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 14); g.fill();
    });
    coinTex = canvasTex(96, 96, (g, w, h) => {
      const grad = g.createRadialGradient(34, 30, 6, 48, 48, 46);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.55, '#f7d774'); grad.addColorStop(1, '#b8860b');
      g.fillStyle = grad; g.beginPath(); g.arc(48, 48, 44, 0, 7); g.fill();
      g.strokeStyle = '#8a6508'; g.lineWidth = 4; g.beginPath(); g.arc(48, 48, 40, 0, 7); g.stroke();
      g.fillStyle = '#a87c0a';
      g.beginPath();
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + i * (Math.PI * 4 / 5);
        const x = 48 + Math.cos(a) * 24, y = 48 + Math.sin(a) * 24;
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath(); g.fill();
    });
    targetTex = canvasTex(160, 160, (g) => {
      const rings = ['#e8e8f0', '#c22418', '#e8e8f0', '#c22418', '#f7d774'];
      rings.forEach((col, i) => { g.fillStyle = col; g.beginPath(); g.arc(80, 80, 78 - i * 15, 0, 7); g.fill(); });
      g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(80, 80, 77, 0, 7); g.stroke();
    });
    beamTex = canvasTex(128, 256, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, 'rgba(255,244,200,0.85)'); grad.addColorStop(1, 'rgba(255,244,200,0)');
      g.fillStyle = grad;
      g.beginPath(); g.moveTo(w * 0.42, 0); g.lineTo(w * 0.58, 0); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    });
    hubTex = canvasTex(160, 160, (g) => {
      const grad = g.createRadialGradient(60, 55, 8, 80, 80, 78);
      grad.addColorStop(0, '#fff3b0'); grad.addColorStop(0.6, '#e8b93c'); grad.addColorStop(1, '#8a6508');
      g.fillStyle = grad; g.beginPath(); g.arc(80, 80, 78, 0, 7); g.fill();
      g.strokeStyle = '#5e4506'; g.lineWidth = 5; g.beginPath(); g.arc(80, 80, 74, 0, 7); g.stroke();
    });
  }

  /* ---------------- fond de scène animé ---------------- */
  let bgSprite, fleetA, fleetB, beams = [], embers = [], smokes = [];
  function buildBackground() {
    bgLayer.removeChildren().forEach(sprite => sprite.destroy()); beams = []; embers = []; smokes = [];
    bgSprite = new PIXI.Sprite(tex.bg);
    bgLayer.addChild(bgSprite);
    fleetA = new PIXI.Sprite(tex.fleet); fleetB = new PIXI.Sprite(tex.fleet);
    for (const f of [fleetA, fleetB]) { f.blendMode = PIXI.BLEND_MODES.ADD; f.alpha = 0.5; bgLayer.addChild(f); }
    for (let i = 0; i < 2; i++) {
      const b = new PIXI.Sprite(beamTex);
      b.anchor.set(0.5, 0); b.blendMode = PIXI.BLEND_MODES.ADD; b.alpha = 0.30;
      b._phase = i * 2.4; bgLayer.addChild(b); beams.push(b);
    }
    for (let i = 0; i < 5; i++) {
      const s = new PIXI.Sprite(tex.smoke);
      s.anchor.set(0.5); s.alpha = 0.10 + Math.random() * 0.07;
      s._spd = 4 + Math.random() * 7; s._x0 = Math.random();
      bgLayer.addChild(s); smokes.push(s);
    }
    for (let i = 0; i < 22; i++) {
      const e = new PIXI.Sprite(coinTex);
      e.anchor.set(0.5); const sc = 0.03 + Math.random() * 0.05; e.scale.set(sc);
      e.tint = 0xffb84d; e.alpha = 0.35 + Math.random() * 0.4;
      e._x0 = Math.random(); e._y0 = Math.random(); e._spd = 0.008 + Math.random() * 0.02; e._sway = Math.random() * 7;
      bgLayer.addChild(e); embers.push(e);
    }
    layoutBackground(0);
  }
  function layoutBackground(t) {
    if (!bgSprite) return;
    const s = Math.max(W / tex.bg.width, H / tex.bg.height) * 1.04;
    bgSprite.scale.set(s);
    bgSprite.x = (W - tex.bg.width * s) / 2 + Math.sin(t * 0.11) * 5;
    bgSprite.y = (H - tex.bg.height * s) / 2 + Math.cos(t * 0.09) * 3;
    const fw = W * 1.02, fh = fw * (tex.fleet.height / tex.fleet.width);
    for (const f of [fleetA, fleetB]) { f.width = fw; f.height = fh; f.y = H * 0.60; }
    if (fleetA) { const off = (t * 6) % fw; fleetA.x = -off; fleetB.x = fw - off; }
    beams.forEach((b, i) => {
      b.x = W * (i ? 0.84 : 0.16); b.y = H * 0.30;
      b.height = H * 0.52; b.width = H * 0.16;
      b.rotation = Math.sin(t * 0.35 + b._phase) * 0.38;
    });
    smokes.forEach((s, i) => {
      const w = W * (0.35 + (i % 3) * 0.16); s.width = w; s.height = w * 0.9;
      s.x = ((s._x0 + t * s._spd / W) % 1.25 - 0.12) * W;
      s.y = H * (0.16 + (i % 4) * 0.13);
    });
    embers.forEach(e => {
      const y = 1 - ((e._y0 + t * e._spd) % 1);
      e.x = e._x0 * W + Math.sin(t * 0.8 + e._sway) * 9;
      e.y = y * H;
    });
  }

  /* ---------------- odomètres de jackpots ---------------- */
  const jpViews = {};
  // Un ruban par couleur, partagé entre les rouleaux du compteur.
  const digitTextures = new Map();
  function makeDigitRoll(size, color) {
    if (!digitTextures.has(color)) {
      digitTextures.set(color, canvasTex(64, 11 * 134, g => {
        g.font = '900 100px Arial, sans-serif';
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = color;
        for (let d = 0; d <= 10; d++) g.fillText(String(d % 10), 32, d * 134 + 70);
      }));
    }
    const c = new PIXI.Container();
    const strip = new PIXI.Sprite(digitTextures.get(color));
    const dh = size * 1.34, dw = size * 0.64;
    strip.scale.set(size / 100);
    const mask = new PIXI.Graphics();
    mask.beginFill(0xffffff);
    mask.drawRect(0, 0, dw, dh);
    mask.endFill();
    c.addChild(strip, mask);
    strip.mask = mask;
    let value = null, generation = 0;
    c.setDigit = (d, animate) => {
      if (value === d) return;
      const turn = ++generation;
      const wrap = value === 9 && d === 0;
      const from = strip.y, to = -(wrap ? 10 : d) * dh;
      value = d;
      if (!animate) { strip.y = -d * dh; return; }
      tween(440, k => {
        if (turn !== generation || strip.destroyed) return;
        strip.y = k === 1 ? -d * dh : from + (to - from) * k;
      }, { ease: easeOutCubic, tag: 'jp' });
    };
    return c;
  }
  function buildJackpots() {
    for (const k in jpViews) { jpViews[k].row.destroy({ children: true }); }
    for (const k in jpViews) delete jpViews[k];
    const keys = [
      ['grand', 'GRAND', '#ff9a8a', 0xff5a3c], ['major', 'MAJOR', '#cda6ff', 0xb45cff],
      ['minor', 'MINOR', '#8ab8ff', 0x3f8cff], ['mini', 'MINI', '#8aff9e', 0x2ee06f],
    ];
    const wr = wheelGeom();
    const x0 = wr.cx + wr.R + W * 0.045;
    const x1 = rects.upper.x + rects.upper.w - 8;
    const rowH = rects.upper.h / 4;
    keys.forEach(([key, name, color, glowColor], i) => {
      const row = new PIXI.Container();
      row.position.set(x0, rects.upper.y + i * rowH + rowH * 0.10);
      upperLayer.addChild(row);
      const boxW = x1 - x0, ledH = rowH * 0.64;
      const glow = new PIXI.Sprite(glowTex);
      glow.tint = glowColor; glow.alpha = 0.10; glow.anchor.set(0.5);
      glow.position.set(boxW / 2, ledH / 2); glow.width = boxW + 16; glow.height = ledH + 16;
      row.addChild(glow);
      const led = new PIXI.Graphics();
      led.beginFill(0x02030a, 0.94); led.lineStyle(2, 0x8a7433, 0.9);
      led.drawRoundedRect(0, 0, boxW, ledH, 8); led.endFill();
      row.addChild(led);
      const nameT = new PIXI.Text(name, new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: Math.min(15, rowH * 0.36), fill: color, letterSpacing: 1 }));
      nameT.anchor.set(0, 0.5); nameT.position.set(11, ledH / 2);
      row.addChild(nameT);
      if (nameT.width > boxW * 0.52) nameT.scale.set((boxW * 0.52) / nameT.width, 1);
      const digits = new PIXI.Container(); digits.position.set(0, ledH * 0.085);
      row.addChild(digits);
      jpViews[key] = { row, digits, glow, boxW, nameT, size: ledH * 0.60, color, shown: null, phase: i * 1.35, flash: 0 };
    });
  }
  function setJackpotValue(key, value, animate) {
    const v = jpViews[key]; if (!v) return;
    const cents = Math.round(value * 100);
    if (v.shown === cents) return;
    if (v.shown != null && cents > v.shown) v.flash = 1;
    v.shown = cents;
    const whole = String(Math.floor(cents / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
    const fraction = String(cents % 100).padStart(2, '0');
    const str = whole + ',' + fraction;
    if (v.layout !== str.length) {
      v.layout = str.length;
      v.digits.removeChildren().forEach(c => c.destroy({ children: true }));
      v.rolls = [];
      const units = Array.from(str, ch => ch === ' ' || ch === ',' ? 0.34 : 0.64);
      const width = units.reduce((a, b) => a + b, 0);
      const available = Math.max(12, v.boxW - 11 - v.nameT.width - 16);
      const size = Math.min(v.size, available / width);
      v.digits.y = (v.size / 0.6 - size * 1.34) / 2;
      let x = v.boxW - size * width - 9;
      for (let i = 0; i < str.length; i++) {
        if (str[i] === ',') {
          const comma = new PIXI.Text(',', { fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: size, fill: v.color });
          comma.position.set(x, size * 0.07);
          v.digits.addChild(comma);
        } else if (str[i] !== ' ') {
          const roll = makeDigitRoll(size, v.color);
          roll.x = x;
          v.digits.addChild(roll);
          v.rolls.push(roll);
        }
        x += size * units[i];
      }
    }
    const digits = str.replace(/\D/g, '');
    v.rolls.forEach((roll, i) => roll.setDigit(Number(digits[i]), animate));
  }
  stage.setJackpots = (values, animate) => {
    if (!stage.ready) return;
    for (const k of ['grand', 'major', 'minor', 'mini']) if (values[k] != null) setJackpotValue(k, values[k], animate !== false);
  };

  /* ---------------- roue bonus ---------------- */
  let wheelRotor = null, wheelHolder = null, wheelSegs = [], wheelFlashes = [], wheelSpinning = false, wheelBuilt = false, holdWinnerUntil = 0;
  let wheelLabels = []; // { text, am } — étiquettes contre-rotées à chaque image (jamais à l'envers)
  function wheelGeom() {
    const R = Math.min(rects.upper.h * 0.46, rects.upper.w * 0.205);
    return { cx: rects.upper.x + R + W * 0.035, cy: rects.upper.y + rects.upper.h * 0.54, R };
  }
  function uprightAngle(a) {
    const P = Math.PI;
    a = ((a % (2 * P)) + 2 * P) % (2 * P);
    if (a > P / 2 && a < 3 * P / 2) a -= P;
    if (a > P) a -= 2 * P;
    return a;
  }
  function refreshWheelLabels() {
    if (!wheelRotor || !wheelLabels.length) return;
    const rr = wheelRotor.rotation;
    for (const L of wheelLabels) L.text.rotation = uprightAngle(L.am + rr) - rr;
  }
  function buildWheel() {
    const previousAngle = wheelRotor?.rotation || 0;
    if (wheelHolder) { wheelHolder.destroy({ children: true }); wheelHolder = null; wheelRotor = null; }
    wheelSegs = []; wheelFlashes = []; wheelLabels = []; wheelBuilt = true;
    const { cx, cy, R } = wheelGeom();
    const holder = new PIXI.Container(); holder.position.set(cx, cy);
    wheelHolder = holder;
    upperLayer.addChild(holder);
    const rotor = new PIXI.Container(); holder.addChild(rotor);
    wheelRotor = rotor;
    rotor.rotation = previousAngle;
    WAR_ENGINE.wheel.forEach((seg, i) => {
      const a0 = (i * 30 - 90) * Math.PI / 180, a1 = a0 + Math.PI / 6;
      const g = new PIXI.Graphics();
      g.beginFill(new PIXI.Color(seg.color).toNumber());
      g.lineStyle(2, GOLD);
      g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.endFill();
      rotor.addChild(g); wheelSegs.push(g);
      const flash = new PIXI.Graphics();
      flash.beginFill(0xffffff); flash.moveTo(0, 0); flash.arc(0, 0, R, a0, a1); flash.closePath(); flash.endFill();
      flash.alpha = 0; rotor.addChild(flash); wheelFlashes.push(flash);
      const am = a0 + Math.PI / 12;
      const label = new PIXI.Text(seg.label, new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: Math.max(9.5, R * 0.150), fill: '#ffffff', stroke: '#000000', strokeThickness: 3 }));
      label.anchor.set(0.5);
      label.position.set(Math.cos(am) * R * 0.64, Math.sin(am) * R * 0.64);
      if (label.width > R * 0.86) label.scale.set((R * 0.86) / label.width, 1);
      rotor.addChild(label);
      wheelLabels.push({ text: label, am });
    });
    const rim = new PIXI.Graphics();
    rim.lineStyle(5, GOLD_DEEP); rim.drawCircle(0, 0, R + 3);
    rim.lineStyle(2, GOLD); rim.drawCircle(0, 0, R + 8);
    holder.addChild(rim);
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2;
      const bulb = new PIXI.Sprite(glowTex);
      bulb.anchor.set(0.5); bulb.width = bulb.height = R * 0.10;
      bulb.position.set(Math.cos(a) * (R + 8), Math.sin(a) * (R + 8));
      bulb.tint = i % 2 ? 0xffd94d : 0xffeeb0; bulb._chase = i;
      holder.addChild(bulb); (holder._bulbs = holder._bulbs || []).push(bulb);
    }
    wheelRotor._holder = holder;
    const hub = new PIXI.Sprite(hubTex); hub.anchor.set(0.5);
    hub.width = hub.height = R * 0.52; holder.addChild(hub);
    const hubT = new PIXI.Text('✿', new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: R * 0.34, fill: '#3a2a00' }));
    hubT.anchor.set(0.5); holder.addChild(hubT);
    const pointer = new PIXI.Graphics();
    pointer.beginFill(0xe02418); pointer.lineStyle(2, 0xffd94d);
    pointer.moveTo(-R * 0.13, -R - 16); pointer.lineTo(R * 0.13, -R - 16); pointer.lineTo(0, -R + 4); pointer.closePath(); pointer.endFill();
    holder.addChild(pointer);
    refreshWheelLabels();
  }
  stage.lightWheel = () => {
    if (!stage.ready) return;
    wheelFlashes.forEach((f, i) => {
      setTimeout(() => tween(320, k => { f.alpha = Math.sin(k * Math.PI) * 0.75; }), i * 85);
    });
  };
  stage.spinWheel = (idx, onDone) => {
    if (!stage.ready || !wheelRotor) { onDone && onDone(); return; }
    wheelSpinning = true;
    completePending = onDone;
    const center = idx * 30 + 15;
    const jitter = (Math.random() * 16 - 8);
    const startDeg = wheelRotor.rotation * 180 / Math.PI;
    const delta = ((360 - center + jitter - (startDeg % 360)) % 360 + 360) % 360;
    const targetDeg = startDeg + 360 * 6 + delta;
    const ease = cubicBezier(0.1, 0.8, 0.08, 1);
    let lastBoundary = Math.floor(startDeg / 30);
    tween(5400, k => {
      const deg = startDeg + (targetDeg - startDeg) * k;
      wheelRotor.rotation = deg * Math.PI / 180;
      const b = Math.floor(deg / 30);
      if (b !== lastBoundary) { lastBoundary = b; if (window.WAR_AUDIO) WAR_AUDIO.sTick(); }
    }, { ease, onDone: () => {
      completePending = null;
      wheelSpinning = false;
      holdWinnerUntil = performance.now() + 2750;
      const f = wheelFlashes[idx];
      if (f) { let n = 0; const iv = setInterval(() => { f.alpha = f.alpha > 0.1 ? 0 : 0.8; if (++n > 9) { clearInterval(iv); f.alpha = 0; } }, 260); }
      if (onDone) onDone();
    } });
  };

  /* ---------------- tuiles et rouleaux ---------------- */
  const FRAME_HOLE = { x0: 0.177, x1: 0.821, y0: 0.175, y1: 0.825 };
  function fitText(t, maxW) {
    if (t.width <= maxW) return;
    const s = maxW / t.width; t.scale.set(Math.max(0.45, s));
  }
  function makeTile(id) {
    const tw = colW - 6, th = cellH - 6;
    const tile = new PIXI.Container();
    const inner = new PIXI.Container();
    inner.position.set(tw / 2, th / 2);
    tile.addChild(inner); tile._inner = inner;
    const glow = new PIXI.Sprite(glowTex);
    glow.anchor.set(0.5); glow.width = tw + 7; glow.height = th + 7; glow.alpha = 0; glow.tint = GOLD;
    inner.addChild(glow); tile._glow = glow;
    const back = new PIXI.Sprite(tileBackTex);
    back.anchor.set(0.5); back.width = tw; back.height = th;
    inner.addChild(back);
    const sym = WAR_ENGINE.byId[id];
    const holeW = tw * (FRAME_HOLE.x1 - FRAME_HOLE.x0), holeH = th * (FRAME_HOLE.y1 - FRAME_HOLE.y0);
    if (id === 'tank' || id === 'un') {
      const art = new PIXI.Sprite(id === 'tank' ? tex.tankArt : tex.wildArt);
      art.anchor.set(0.5); art.scale.set(Math.min(holeW / art.texture.width, holeH * 0.9 / art.texture.height));
      art.y = -th * 0.06;
      inner.addChild(art);
      const tag = new PIXI.Graphics();
      const tagW = tw * 0.62, tagH = th * 0.21;
      tag.beginFill(id === 'tank' ? 0xb8860b : 0x7b2ff7);
      tag.lineStyle(1.5, GOLD);
      tag.drawRoundedRect(-tagW / 2, th * 0.20, tagW, tagH, 6); tag.endFill();
      inner.addChild(tag);
      const tt = new PIXI.Text(id === 'tank' ? 'BONUS' : 'JOKER', new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: th * 0.155, fill: '#ffffff' }));
      tt.anchor.set(0.5); tt.y = th * 0.20 + tagH / 2;
      inner.addChild(tt);
    } else {
      const flag = new PIXI.Sprite(flagTex[sym.cc]);
      flag.anchor.set(0.5);
      const fw = holeW, fh = fw * (flag.texture.height / flag.texture.width);
      flag.width = fw; flag.height = Math.min(fh, holeH * 0.82);
      if (flag.height >= holeH * 0.82) flag.width = flag.height * (flag.texture.width / flag.texture.height);
      flag.y = -th * 0.071;
      inner.addChild(flag);
      const name = new PIXI.Text(sym.name.toUpperCase(), new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: tw * 0.115, fill: '#ffe9a8', stroke: '#000000', strokeThickness: 2 }));
      name.anchor.set(0.5); name.y = th * 0.25;
      fitText(name, holeW * 0.98);
      inner.addChild(name);
    }
    const frame = new PIXI.Sprite(tex.frame);
    frame.anchor.set(0.5); frame.width = tw; frame.height = th;
    inner.addChild(frame);
    tile._id = id;
    return tile;
  }
  function buildStaticReel(r, grid) {
    const strip = new PIXI.Container();
    strip.position.set(rects.reels.x + r * colW + 3, rects.reels.y);
    const tiles = [];
    for (let row = 0; row < 3; row++) {
      const t = makeTile(grid[r][row]);
      t.position.set(0, row * cellH + 3);
      strip.addChild(t); tiles.push(t);
    }
    reelsLayer.addChild(strip);
    return { strip, tiles, spinning: false, lastY: 0, blur: null };
  }
  function setGrid(grid) {
    if (winPulses.length) stage.clearWin();
    curGrid = grid;
    for (const rv of reelViews) if (rv.strip) { rv.strip.destroy({ children: true }); }
    reelViews.length = 0;
    for (let r = 0; r < 5; r++) reelViews.push(buildStaticReel(r, grid));
  }
  stage.setGrid = grid => { if (stage.ready) setGrid(grid); };

  /* ---------------- animation de tour ---------------- */
  function startWhir() {
    try {
      if (!window.WAR_AUDIO || !WAR_AUDIO.isOn()) return;
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      const o = audioCtx.createOscillator(), o2 = audioCtx.createOscillator(), g = audioCtx.createGain();
      o.type = 'sawtooth'; o.frequency.value = 52;
      o2.type = 'sawtooth'; o2.frequency.value = 78.5;
      g.gain.value = 0.0;
      g.gain.linearRampToValueAtTime(0.016, audioCtx.currentTime + 0.15);
      o.connect(g); o2.connect(g); g.connect(audioCtx.destination);
      o.start(); o2.start();
      whirNodes = { o, o2, g };
    } catch (e) {}
  }
  function stopWhir() {
    if (!whirNodes) return;
    try {
      const { o, o2, g } = whirNodes;
      g.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.12);
      setTimeout(() => { try { o.stop(); o2.stop(); } catch (e) {} }, 200);
    } catch (e) {}
    whirNodes = null;
  }
  stage.animateSpin = (fromGrid, toGrid, onDone) => {
    if (!stage.ready) { onDone && onDone(); return; }
    stage.clearWin();
    spinningGL = true;
    startWhir();
    // Seuls les rouleaux déjà arrêtés peuvent déclencher une anticipation.
    // La grille tirée par le moteur est toujours la destination de la bande.
    let bonus = 0, wild = 0;
    const prospects = toGrid.map(column => {
      const marker = bonus === 2 ? GOLD : wild === 2 ? 0xc995ff : null;
      for (const id of column) {
        if (id === 'tank') bonus++;
        else if (id === 'un') wild++;
      }
      return marker;
    });
    const first = prospects.findIndex(Boolean);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ease = cubicBezier(.29, .02, .38, 1);
    const halo = new PIXI.Graphics();
    halo._tease = true;
    fxLayer.addChild(halo);
    let ticks = null, stoppedCount = 0;
    completePending = () => {
      clearInterval(ticks);
      spinningGL = false;
      if (onDone) onDone();
    };
    function anticipate(r) {
      halo.clear();
      clearInterval(ticks);
      if (!prospects[r] || reduced) return;
      const box = rects.reels;
      halo.lineStyle(3, prospects[r], .9);
      halo.drawRoundedRect(box.x + r * colW + 1.5, box.y + 1.5, colW - 3, box.h - 3, 8);
      ticks = setInterval(() => {
        if (window.WAR_AUDIO && document.visibilityState === 'visible') WAR_AUDIO.sTick();
      }, 190);
    }
    for (let r = 0; r < 5; r++) {
      const rv = reelViews[r];
      if (rv.strip) rv.strip.destroy({ children: true });
      const delayed = first !== -1 && r >= first;
      const fillerN = reduced ? 0 : 19 + r * 5 + (delayed ? 7 : 0);
      const ids = [WAR_ENGINE.draw(Math.random), ...toGrid[r]];
      for (let i = 0; i < fillerN; i++) ids.push(WAR_ENGINE.draw(Math.random));
      ids.push(...fromGrid[r]);
      const strip = new PIXI.Container();
      const base = rects.reels.y, rowHeight = cellH;
      strip.position.set(rects.reels.x + r * colW + 3, base);
      const Blur = PIXI.BlurFilter || PIXI.filters?.BlurFilter;
      const blur = reduced || !Blur ? null : new Blur();
      if (blur) {
        blur.blurX = 0;
        blur.blurY = 0;
        blur.quality = 2;
        strip.filters = [blur];
        strip.filterArea = new PIXI.Rectangle(strip.x - 3, base, colW, rects.reels.h);
      }
      const tiles = new Map();
      // Le coût GPU ne dépend pas de la longueur des bandes.
      function move(y) {
        strip.y = base + y;
        const start = Math.max(0, Math.floor(-y / rowHeight) - 1);
        const end = Math.min(ids.length, start + 6);
        for (const [i, tile] of tiles) {
          if (i >= start && i < end) continue;
          tile.destroy({ children: true });
          tiles.delete(i);
        }
        for (let i = start; i < end; i++) {
          if (tiles.has(i)) continue;
          const tile = makeTile(ids[i]);
          tile.position.set(0, i * rowHeight + 3);
          strip.addChild(tile);
          tiles.set(i, tile);
        }
      }
      reelsLayer.addChild(strip);
      const startY = -(ids.length - 3) * rowHeight;
      const endY = -rowHeight;
      const bounce = reduced ? 0 : Math.min(11, rowHeight * 0.16);
      move(startY);
      const dur = reduced ? 220 + 40 * r : 2100 + r * 490 + (delayed ? 850 : 0);
      const view = { strip, spinning: true, lastY: strip.y, blur };
      reelViews[r] = view;
      tween(dur, k => move(startY + (endY + bounce - startY) * k), { ease, tag: 'spin' })
        .then(() => tween(reduced ? 1 : 150, k => move(endY + bounce * (1 - k)), { tag: 'spin' }))
        .then(() => {
          view.spinning = false;
          strip.filters = null;
          blur?.destroy?.();
          if (!stage.ready) return;
          if (window.WAR_AUDIO) WAR_AUDIO.sStop(r);
          anticipate(++stoppedCount);
          if (stoppedCount === 5) {
            spinningGL = false;
            completePending = null;
            stopWhir();
            halo.destroy();
            setGrid(toGrid);
            if (onDone) onDone();
          }
        });
    }
  };

  /* ---------------- gains : lignes, halos, pulsations ---------------- */
  stage.clearWin = () => {
    if (!stage.ready) return;
    winLayer.removeChildren().forEach(c => c.destroy({ children: true }));
    winPulses.length = 0;
    for (const rv of reelViews) if (rv.tiles) for (const t of rv.tiles) {
      if (t._inner) t._inner.scale.set(1);
      if (t._glow) t._glow.alpha = 0;
    }
  };
  function cellCenter(reel, row) {
    return { x: rects.reels.x + reel * colW + colW / 2, y: rects.reels.y + row * cellH + cellH / 2 };
  }
  function pulseCell(reel, row, tint, big) {
    const rv = reelViews[reel]; if (!rv || !rv.tiles) return;
    const tile = rv.tiles[row]; if (!tile) return;
    tile._glow.tint = tint; tile._glow.alpha = 0.55;
    winPulses.push({ tile, t0: performance.now(), big: !!big });
  }
  stage.showWin = (ev, grid) => {
    if (!stage.ready) return;
    stage.clearWin();
    let ordinal = 0;
    for (const w of ev.lineWins) {
      const color = new PIXI.Color(WAR_ENGINE.lineColors[w.line % WAR_ENGINE.lineColors.length]).toNumber();
      const pts = w.cells.map(([reel, row]) => cellCenter(reel, row));
      const gfx = new PIXI.Graphics();
      winLayer.addChild(gfx);
      const t0 = performance.now() + Math.min(480, ordinal++ * 85);
      winPulses.push({ lineGfx: gfx, pts, color, t0 });
      for (const [reel, row] of w.cells) pulseCell(reel, row, 0xffd94d, false);
    }
    const mark = (pred, tint) => {
      for (let r = 0; r < 5; r++) for (let row = 0; row < 3; row++) if (pred(grid[r][row])) pulseCell(r, row, tint, false);
    };
    for (const a of ev.allianceWins) {
      const def = WAR_ENGINE.alliances.find(x => x.name === a.name);
      if (def) mark(id => def.members.includes(id), 0x4dc3ff);
    }
    if (ev.freeSpinsWon) mark(id => id === 'un', 0xb45cff);
    if (ev.wheelTriggered) mark(id => id === 'tank', 0xffd94d);
  };
  function stepWinPulses(now) {
    for (const p of winPulses) {
      if (p.tile) {
        const k = (Math.sin((now - p.t0) / 210) + 1) / 2;
        const s = 1 + (p.big ? 0.16 : 0.10) * k;
        p.tile._inner.scale.set(s);
        p.tile._glow.alpha = 0.35 + 0.45 * k;
      } else if (p.lineGfx) {
        if (now < p.t0) continue;
        const prog = Math.min(1, (now - p.t0) / 420);
        const g = p.lineGfx; g.clear();
        const n = p.pts.length;
        const upto = (n - 1) * prog;
        const drawPath = (style) => {
          g.lineStyle(...style);
          const full = Math.floor(upto);
          for (let i = 0; i < full && i < n - 1; i++) { g.moveTo(p.pts[i].x, p.pts[i].y); g.lineTo(p.pts[i + 1].x, p.pts[i + 1].y); }
          const f = upto - full;
          if (prog < 1 && f > 0 && p.pts[full + 1]) {
            const a = p.pts[full], b = p.pts[full + 1];
            g.moveTo(a.x, a.y); g.lineTo(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f);
          }
        };
        drawPath([8, p.color, 0.22]);
        drawPath([3, p.color, 0.75 + 0.25 * Math.sin(now / 160)]);
      }
    }
    for (const g of fxLayer.children) if (g._tease) g.alpha = 0.55 + 0.4 * Math.sin(now / 130);
  }

  /* ---------------- particules ---------------- */
  function spawnParticle(spr, opts) {
    spr.anchor && spr.anchor.set(0.5);
    fxLayer.addChild(spr);
    particles.push(Object.assign({ spr, t: 0, life: 1.5, vx: 0, vy: 0, g: 0, vr: 0, fade: 0.4 }, opts));
  }
  stage.coins = n => {
    if (!stage.ready) return;
    for (let i = 0; i < n; i++) {
      const s = new PIXI.Sprite(coinTex);
      const sc = 0.16 + Math.random() * 0.16; s.scale.set(sc);
      s.position.set(rects.reels.x + rects.reels.w / 2 + (Math.random() - 0.5) * rects.reels.w * 0.6, rects.reels.y - 6);
      spawnParticle(s, { vx: (Math.random() - 0.5) * 300, vy: -(240 + Math.random() * 260), g: 640, vr: (Math.random() - 0.5) * 9, life: 1.4 + Math.random() * 0.5 });
    }
  };
  stage.confetti = n => {
    if (!stage.ready) return;
    const colors = [0xf7d774, 0xff5a4d, 0x4dc3ff, 0x7dff6b, 0xff8ae0, 0xffffff];
    for (let i = 0; i < n; i++) {
      const s = new PIXI.Sprite(glowTex);
      s.width = 7 + Math.random() * 5; s.height = 10 + Math.random() * 7;
      s.tint = colors[i % colors.length];
      s.position.set(Math.random() * W, -20 - Math.random() * H * 0.25);
      spawnParticle(s, { vx: (Math.random() - 0.5) * 60, vy: 70 + Math.random() * 110, vr: (Math.random() - 0.5) * 12, life: 2.6 + Math.random() * 1.2, sway: Math.random() * 7 });
    }
  };
  function explosionAt(x, y, scale) {
    scale = scale || 1;
    const b = new PIXI.Sprite(tex.boom);
    b.anchor.set(0.5); b.position.set(x, y); b.blendMode = PIXI.BLEND_MODES.ADD;
    fxLayer.addChild(b);
    tween(520, k => { const s = (0.25 + k * 1.5) * scale; b.scale.set(s * 0.9); b.alpha = 1 - k; }, { onDone: () => b.destroy() });
    for (let i = 0; i < 5; i++) {
      const sm = new PIXI.Sprite(tex.smoke);
      const sc = 0.25 + Math.random() * 0.3; sm.scale.set(sc); sm.alpha = 0.5;
      sm.position.set(x + (Math.random() - 0.5) * 40, y + (Math.random() - 0.5) * 26);
      spawnParticle(sm, { vx: (Math.random() - 0.5) * 60, vy: -(24 + Math.random() * 40), life: 1.1 + Math.random() * 0.5, fade: 0.9 });
    }
  }
  stage.explosionAt = (x, y, s) => { if (stage.ready) explosionAt(x, y, s); };
  function stepParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.t += dt;
      if (p.t >= p.life) { p.spr.destroy(); particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.spr.x += p.vx * dt + (p.sway ? Math.sin(p.t * 5 + p.sway) * 22 * dt : 0);
      p.spr.y += p.vy * dt;
      p.spr.rotation += p.vr * dt;
      const remain = p.life - p.t;
      if (remain < p.fade) p.spr.alpha = Math.max(0, remain / p.fade) * (p._a0 != null ? p._a0 : 1);
    }
  }

  /* ---------------- cinématique bonus + cadre parties gratuites ---------------- */
  let cineView = null, fsFrame = null, fsBadge = null;
  stage.playCinematic = label => {
    if (!stage.ready) return;
    stage.endCinematic();
    const c = new PIXI.Container(); cineView = c; fxLayer.addChild(c);
    const R = rects.main;
    const dark = new PIXI.Graphics();
    dark.beginFill(0x000000, 0.62); dark.drawRect(R.x, R.y, R.w, R.h); dark.endFill();
    c.addChild(dark);
    const barH = R.h * 0.13;
    const barT = new PIXI.Graphics(); barT.beginFill(0x000000); barT.drawRect(R.x, R.y, R.w, barH); barT.endFill();
    const barB = new PIXI.Graphics(); barB.beginFill(0x000000); barB.drawRect(R.x, R.y + R.h - barH, R.w, barH); barB.endFill();
    barT.scale.y = 0; barB.scale.y = 0;
    barB.pivot.y = R.y + R.h; barB.position.y = R.y + R.h;
    c.addChild(barT); c.addChild(barB);
    tween(300, k => { barT.scale.y = k; barB.scale.y = k; });
    const tank = new PIXI.Sprite(tex.tank);
    tank.anchor.set(0.5, 0.72);
    const tw2 = R.w * 0.52; tank.width = tw2; tank.height = tw2 * (tex.tank.height / tex.tank.width);
    tank.position.set(R.x - tw2 * 0.4, R.y + R.h * 0.86);
    c.addChild(tank);
    const title = new PIXI.Text(label || 'BONUS !', new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: R.w * 0.105, fill: '#f7d774', stroke: '#5e3200', strokeThickness: 5, align: 'center' }));
    title.anchor.set(0.5); title.position.set(R.x + R.w / 2, R.y + R.h * 0.30); title.alpha = 0; title.scale.set(0.55);
    c.addChild(title);
    tween(260, k => { title.alpha = k; const s = 0.55 + 0.45 * (1 - Math.pow(1 - k, 3)); title.scale.set(s * (1 + 0.05 * Math.sin(k * Math.PI))); });
    const dustIv = setInterval(() => {
      if (!cineView) { clearInterval(dustIv); return; }
      const sm = new PIXI.Sprite(tex.smoke);
      const sc = 0.16 + Math.random() * 0.14; sm.scale.set(sc); sm.alpha = 0.45;
      sm.position.set(tank.x - tw2 * 0.42, tank.y + 6);
      spawnParticle(sm, { vx: -(30 + Math.random() * 30), vy: -(16 + Math.random() * 22), life: 0.8 });
      sm.parent === null && fxLayer.addChild(sm);
    }, 110);
    c._dustIv = dustIv;
    tween(1750, k => { tank.x = R.x - tw2 * 0.4 + (R.w * 0.5 + tw2 * 0.4) * (k * k * (3 - 2 * k)); }, { ease: k => k });
  };
  stage.endCinematic = () => {
    if (!cineView) return;
    const c = cineView; cineView = null;
    if (c._dustIv) clearInterval(c._dustIv);
    tween(220, k => { c.alpha = 1 - k; }, { onDone: () => c.destroy({ children: true }) });
  };
  function buildFsFrame() {
    if (fsFrame) { fsFrame.destroy({ children: true }); fsFrame = null; }
    if (fsBadge) { fsBadge.destroy({ children: true }); fsBadge = null; }
    fsFrame = new PIXI.Graphics();
    fsFrame.lineStyle(3.5, 0xb45cff, 0.95);
    fsFrame.drawRoundedRect(rects.reels.x - 3, rects.reels.y - 3, rects.reels.w + 6, rects.reels.h + 6, 10);
    fsFrame.visible = false;
    fxLayer.addChild(fsFrame);
    fsBadge = new PIXI.Container();
    const bg = new PIXI.Graphics();
    bg.beginFill(0x7b2ff7); bg.lineStyle(2, GOLD);
    bg.drawRoundedRect(-52, -17, 104, 34, 9); bg.endFill();
    fsBadge.addChild(bg);
    const t = new PIXI.Text('PARTIES ×2', new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: '900', fontSize: 16, fill: '#ffffff' }));
    t.anchor.set(0.5); fsBadge.addChild(t);
    fsBadge.position.set(rects.reels.x + rects.reels.w / 2, rects.reels.y - 20);
    fsBadge.visible = false;
    fxLayer.addChild(fsBadge);
  }
  stage.setFreeSpins = active => {
    if (!stage.ready || !fsFrame) return;
    fsFrame.visible = !!active; fsBadge.visible = !!active;
  };

  /* ---------------- scènes bonus plein écran ---------------- */
  let scene = null; // { kind, views }
  function sceneText(str, size, fill, weight, noWrap) {
    return new PIXI.Text(str, new PIXI.TextStyle({ fontFamily: 'Arial, sans-serif', fontWeight: weight || '900', fontSize: size, fill, align: 'center', wordWrap: !noWrap, wordWrapWidth: W * 0.92 }));
  }
  function sceneHeader(title, sub) {
    const c = new PIXI.Container();
    const bg = new PIXI.Sprite(tex.bg);
    const s = Math.max(W / tex.bg.width, H / tex.bg.height);
    bg.scale.set(s); bg.x = (W - tex.bg.width * s) / 2; bg.y = (H - tex.bg.height * s) / 2;
    c.addChild(bg);
    const veil = new PIXI.Graphics();
    veil.beginFill(0x04060f, 0.55); veil.drawRect(0, 0, W, H); veil.endFill();
    c.addChild(veil);
    const t = sceneText(title, Math.min(27, W * 0.066), '#f7d774', '900', true);
    t.anchor.set(0.5, 0); t.position.set(W / 2, H * 0.022);
    fitText(t, W * 0.96);
    c.addChild(t);
    const st = sceneText('', Math.min(16, W * 0.042), '#ffffff');
    st.anchor.set(0.5, 0); st.position.set(W / 2, H * 0.070);
    c.addChild(st);
    const msg = sceneText('', Math.min(14.5, W * 0.037), '#ffe9a8');
    msg.anchor.set(0.5, 0); msg.position.set(W / 2, H * 0.104);
    c.addChild(msg);
    c._sub = st; c._msg = msg;
    if (sub) st.text = sub;
    return c;
  }
  function sceneButton(label, w2) {
    const c = new PIXI.Container();
    const g = new PIXI.Graphics();
    g.beginFill(0x8f6a00); g.lineStyle(2, GOLD);
    g.drawRoundedRect(-w2 / 2, -24, w2, 48, 12); g.endFill();
    g.beginFill(0xf7d774); g.drawRoundedRect(-w2 / 2 + 3, -21, w2 - 6, 24, 9); g.endFill();
    c.addChild(g);
    const t = sceneText(label, 19, '#231a00');
    t.anchor.set(0.5); c.addChild(t);
    c.eventMode = 'static'; c.cursor = 'pointer';
    return c;
  }
  function msgOf(sel) { const el = document.querySelector(sel); return el ? el.textContent : ''; }
  stage.openScene = (kind, state) => {
    if (!stage.ready) return;
    stage.closeScene(true);
    holderEl.classList.add('bonus');
    sceneLayer.removeChildren().forEach(c => c.destroy({ children: true }));
    scene = { kind, views: {}, state, width: W, height: H };
    sceneLayer.alpha = 1; sceneLayer.visible = true;
    sceneLayer.scale.set(1.06);
    sceneLayer.pivot.set(W / 2, H / 2); sceneLayer.position.set(W / 2, H / 2);
    tween(380, k => { const s = 1.06 - 0.06 * k; sceneLayer.scale.set(s); });
    if (kind === 'conquest') { buildConquest(); stage.renderConquest(state); }
    else if (kind === 'escadrille') { buildEscadrille(); stage.renderEscadrille(state); }
    else if (kind === 'canon') { buildCanon(); stage.renderCanon(state); }
  };
  stage.closeScene = immediate => {
    if (!scene && !sceneLayer.children.length) { holderEl && holderEl.classList.remove('bonus'); return; }
    scene = null;
    holderEl.classList.remove('bonus');
    if (immediate) { sceneLayer.removeChildren().forEach(c => c.destroy({ children: true })); return; }
    const kids = [...sceneLayer.children];
    tween(200, k => { sceneLayer.alpha = 1 - k; }, { onDone: () => { kids.forEach(c => c.destroy({ children: true })); sceneLayer.alpha = 1; } });
  };

  /* ----- JARDINS ----- */
  function buildConquest() {
    const root = sceneHeader('✿ JARDINS');
    sceneLayer.addChild(root);
    const v = scene.views; v.root = root;
    const targets = scene.state.targets;
    v.marks = new PIXI.Container(); root.addChild(v.marks);
    const cx = W / 2, cy = H * 0.405, rad = Math.min(W * 0.315, H * 0.148);
    v.rad = rad;
    v.nodes = [];
    for (let i = 0; i < targets.length; i++) {
      const a = -Math.PI / 2 + i * (Math.PI * 2 / targets.length);
      const nx = cx + Math.cos(a) * rad, ny = cy + Math.sin(a) * rad;
      const node = new PIXI.Container(); node.position.set(nx, ny);
      const disc = new PIXI.Graphics();
      disc.beginFill(0x101736, 0.95); disc.lineStyle(2.5, GOLD);
      disc.drawCircle(0, 0, rad * 0.30); disc.endFill();
      node.addChild(disc);
      const flag = new PIXI.Sprite(flagTex[WAR_ENGINE.byId[targets[i].id].cc]);
      flag.anchor.set(0.5);
      const fw = rad * 0.38; flag.width = fw; flag.height = fw * (flag.texture.height / flag.texture.width);
      node.addChild(flag);
      const fr = new PIXI.Sprite(tex.frame);
      fr.anchor.set(0.5); fr.width = rad * 0.60; fr.height = rad * 0.60;
      node.addChild(fr);
      const check = sceneText('✔', rad * 0.34, '#7dff6b');
      check.anchor.set(0.5); check.position.set(rad * 0.24, -rad * 0.24); check.visible = false;
      node.addChild(check);
      root.addChild(node);
      v.nodes.push({ node, check, x: nx, y: ny });
    }
    const token = new PIXI.Sprite(tex.tank);
    token.anchor.set(0.5, 0.6);
    const tw3 = rad * 0.74; token.width = tw3; token.height = tw3 * (tex.tank.height / tex.tank.width);
    token.position.set(v.nodes[0].x, v.nodes[0].y + rad * 0.38);
    root.addChild(token); v.token = token; v.tankIdx = -1;
    v.cards = [];
    const cardW = (W * 0.94) / 4 - 6, cardH = Math.min(cardW * 1.06, H * 0.113 - 5);
    for (let i = 0; i < targets.length; i++) {
      const col = i % 4, row = Math.floor(i / 4);
      const card = new PIXI.Container();
      card.position.set(W * 0.03 + col * (cardW + 6) + cardW / 2, H * 0.585 + row * (cardH + 8) + cardH / 2);
      const back = new PIXI.Sprite(tileBackTex); back.anchor.set(0.5); back.width = cardW; back.height = cardH;
      card.addChild(back);
      const flag = new PIXI.Sprite(flagTex[WAR_ENGINE.byId[targets[i].id].cc]);
      flag.anchor.set(0.5); const fw = Math.min(cardW * 0.58, cardH * 0.53); flag.width = fw; flag.height = fw * (flag.texture.height / flag.texture.width);
      flag.y = -cardH * 0.14; card.addChild(flag);
      const nm = sceneText(targets[i].name.toUpperCase(), Math.max(10, cardW * 0.125), '#ffe9a8');
      nm.anchor.set(0.5); nm.y = cardH * 0.16; fitText(nm, cardW * 0.9); card.addChild(nm);
      const st = sceneText('', Math.max(11, cardW * 0.145), '#ffffff');
      st.anchor.set(0.5); st.y = cardH * 0.36; card.addChild(st);
      card.eventMode = 'static'; card.cursor = 'pointer';
      const idx = i;
      card.on('pointertap', () => { if (window.WAR_HOOKS) WAR_HOOKS.attack(idx); });
      root.addChild(card);
      v.cards.push({ card, st, maxWidth: cardW * 0.92, state: '' });
    }
    const pot = sceneText('', Math.min(19, W * 0.05), '#f7d774');
    pot.anchor.set(0.5, 0); pot.position.set(W / 2, H * 0.83);
    root.addChild(pot); v.pot = pot;
    const btn = sceneButton('RÉCOLTER', W * 0.52);
    btn.position.set(W / 2, H * 0.885);
    btn.on('pointertap', () => { if (window.WAR_HOOKS) WAR_HOOKS.cash(); });
    root.addChild(btn); v.cashBtn = btn;
  }
  stage.renderConquest = st => {
    if (!scene || scene.kind !== 'conquest') return;
    const v = scene.views;
    v.root._sub.text = `Jardins visités : ${st.conquered} / ${st.targets.length}`;
    v.root._msg.text = msgOf('#cq-msg');
    v.pot.text = `Gains : ${fmt(st.pot)} crédits`;
    const tankPos = Math.min(st.conquered, st.targets.length - 1);
    const tankTarget = { x: v.nodes[tankPos].x, y: v.nodes[tankPos].y + v.rad * 0.38 };
    if (v.tankIdx === -1) { v.tankIdx = tankPos; v.token.position.set(tankTarget.x, tankTarget.y); }
    else if (tankPos !== v.tankIdx) {
      const from = { x: v.token.x, y: v.token.y };
      const to = tankTarget;
      v.tankIdx = tankPos;
      const steps = 7;
      for (let i = 1; i < steps; i++) {
        const mx = from.x + (to.x - from.x) * i / steps, my = from.y + (to.y - from.y) * i / steps;
        const mk = new PIXI.Graphics();
        mk.beginFill(0x000000, 0.4); mk.drawRoundedRect(-7, -3, 14, 6, 3); mk.endFill();
        mk.position.set(mx, my + v.token.height * 0.34);
        mk.rotation = Math.atan2(to.y - from.y, to.x - from.x);
        v.marks.addChild(mk);
      }
      tween(750, k => { v.token.x = from.x + (to.x - from.x) * k; v.token.y = from.y + (to.y - from.y) * k; }, { ease: easeInOut });
    }
    st.targets.forEach((t, i) => {
      const cv = v.cards[i], node = v.nodes[i];
      if (t.done) {
        cv.st.text = `+${fmt(t.prize)} ✔`; cv.st.style.fill = '#7dff6b';
        node.check.visible = true;
        if (cv.state !== 'done') {
          cv.state = 'done';
          const pos = cv.card.getGlobalPosition();
          explosionAt(pos.x, pos.y, 0.7);
          if (window.WAR_AUDIO) WAR_AUDIO.sBoom();
        }
      } else if (t.failed) {
        cv.st.text = '✖ FERMÉ'; cv.st.style.fill = '#ff8a7a';
        if (cv.state !== 'failed') {
          cv.state = 'failed';
          const pos = cv.card.getGlobalPosition();
          explosionAt(pos.x, pos.y, 1.0);
          if (window.WAR_AUDIO) WAR_AUDIO.sBoom();
          const x0 = cv.card.x;
          tween(420, k => { cv.card.x = x0 + Math.sin(k * Math.PI * 5) * 6 * (1 - k); });
          flyPlaneAcross();
        }
      } else {
        cv.st.text = `${fmt(t.prize)} — ${Math.round(WAR_ENGINE.conquestChance(t, st.conquered) * 100)} %`;
        cv.st.style.fill = '#ffffff';
      }
      cv.st.scale.set(1); fitText(cv.st, cv.maxWidth);
      cv.card.eventMode = (st.over || t.done || t.failed) ? 'none' : 'static';
      cv.card.alpha = (t.done || t.failed) ? 0.82 : 1;
    });
    v.cashBtn.alpha = st.conquered > 0 && !st.over ? 1 : 0.55;
  };
  function flyPlaneAcross() {
    const p = new PIXI.Sprite(tex.plane);
    p.anchor.set(0.5); const pw = W * 0.30; p.width = pw; p.height = pw * (tex.plane.height / tex.plane.width);
    p.scale.x = -p.scale.x;
    p.position.set(-pw, H * 0.16); p.rotation = 0.06;
    fxLayer.addChild(p);
    tween(950, k => { p.x = -pw + (W + pw * 2) * k; p.y = H * 0.16 + Math.sin(k * Math.PI) * H * 0.03; }, { ease: k => k, onDone: () => p.destroy() });
  }

  /* ----- ENVOL ----- */
  function buildEscadrille() {
    const root = sceneHeader('✿ ENVOL');
    sceneLayer.addChild(root);
    const v = scene.views; v.root = root;
    v.planes = [];
    const lanes = 5;
    for (let i = 0; i < 12; i++) {
      const box = new PIXI.Container();
      const spr = new PIXI.Sprite(tex.plane);
      spr.anchor.set(0.5);
      const pw = Math.min(W * 0.185, H * 0.093 * tex.plane.width / tex.plane.height); spr.width = pw; spr.height = pw * (tex.plane.height / tex.plane.width);
      spr.scale.x = -spr.scale.x;
      box.addChild(spr);
      const badge = new PIXI.Container();
      const bg = new PIXI.Graphics();
      bg.beginFill(0x0a0f2a, 0.92); bg.lineStyle(2, GOLD);
      bg.drawRoundedRect(-pw * 0.44, -13, pw * 0.88, 26, 7); bg.endFill();
      badge.addChild(bg);
      const bt = sceneText('', Math.max(11, pw * 0.115), '#f7d774');
      bt.anchor.set(0.5); badge.addChild(bt);
      badge.position.y = pw * 0.30; badge.visible = false;
      box.addChild(badge);
      const lane = i % lanes;
      box.position.set((i * 137) % (W + 160) - 80, H * (0.24 + lane * 0.105));
      box._lane = { baseY: box.y, spd: 26 + (i % 4) * 9, phase: i * 1.37, revealed: false };
      box.eventMode = 'static'; box.cursor = 'pointer';
      const idx = i;
      box.on('pointertap', () => { if (window.WAR_HOOKS) WAR_HOOKS.pick(idx); });
      root.addChild(box);
      v.planes.push({ box, spr, badge, bt });
    }
    const picks = sceneText('', Math.min(18, W * 0.047), '#ffffff');
    picks.anchor.set(0.5, 0); picks.position.set(W / 2, H * 0.80);
    root.addChild(picks); v.picks = picks;
  }
  stage.renderEscadrille = st => {
    if (!scene || scene.kind !== 'escadrille') return;
    const v = scene.views;
    v.root._sub.text = `Choisis ${WAR_ENGINE.escadrillePicks} fleurs — la fleur dorée = MINI JACKPOT`;
    v.root._msg.text = msgOf('#esc-msg');
    v.picks.text = `Choix restants : ${st.picksLeft} — Gains : ${fmt(st.pot)} crédits`;
    st.field.forEach((f, i) => {
      const pv = v.planes[i]; if (!pv) return;
      if (f.revealed && !pv.box._lane.revealed) {
        pv.box._lane.revealed = true;
        pv.badge.visible = true;
        if (f.gold) { pv.bt.text = 'MINI ★'; pv.bt.style.fill = '#ffd94d'; pv.spr.tint = 0xffd94d; }
        else if (f.mult > 0) { pv.bt.text = `+${fmt(f.mult * st.bet)}`; pv.bt.style.fill = '#7dff6b'; }
        else { pv.bt.text = 'VIDE'; pv.bt.style.fill = '#9aa3c7'; pv.spr.alpha = 0.55; }
        const s0 = pv.box.scale.x || 1;
        tween(300, k => { const s = s0 * (1 + 0.25 * Math.sin(k * Math.PI)); pv.box.scale.set(s); });
        if (f.gold || f.mult > 0) stage.coins(10);
      }
      pv.box.eventMode = (st.over || f.revealed) ? 'none' : 'static';
    });
  };

  /* ----- CIBLES ----- */
  function buildCanon() {
    const root = sceneHeader('◎ CIBLES');
    sceneLayer.addChild(root);
    const v = scene.views; v.root = root;
    v.targets = [];
    const cell = Math.min(W * 0.27, H * 0.145);
    const gx = W / 2 - cell * 1.5, gy = H * 0.235;
    for (let i = 0; i < 9; i++) {
      const col = i % 3, row = Math.floor(i / 3);
      const box = new PIXI.Container();
      box.position.set(gx + col * cell + cell / 2, gy + row * cell + cell / 2);
      const spr = new PIXI.Sprite(targetTex);
      spr.anchor.set(0.5); spr.width = spr.height = cell * 0.86;
      box.addChild(spr);
      const badge = new PIXI.Container();
      const bg = new PIXI.Graphics();
      bg.beginFill(0x0a0f2a, 0.92); bg.lineStyle(2, GOLD);
      bg.drawRoundedRect(-cell * 0.40, -13, cell * 0.80, 26, 7); bg.endFill();
      badge.addChild(bg);
      const bt = sceneText('', Math.max(11, cell * 0.14), '#7dff6b');
      bt.anchor.set(0.5); badge.addChild(bt);
      badge.position.y = cell * 0.30; badge.visible = false;
      box.addChild(badge);
      box.eventMode = 'static'; box.cursor = 'pointer';
      const idx = i;
      box.on('pointertap', () => { if (window.WAR_HOOKS) WAR_HOOKS.fire(idx); });
      root.addChild(box);
      v.targets.push({ box, spr, badge, bt, revealed: false });
    }
    const cannon = new PIXI.Sprite(tex.cannon);
    cannon.anchor.set(0.5, 0.75);
    const cw = Math.min(W * 0.46, H * 0.15 * tex.cannon.width / tex.cannon.height); cannon.width = cw; cannon.height = cw * (tex.cannon.height / tex.cannon.width);
    cannon.position.set(W * 0.28, H * 0.885);
    root.addChild(cannon); v.cannon = cannon;
    const ball = new PIXI.Sprite(coinTex);
    ball.tint = 0x2b2b33; ball.anchor.set(0.5); ball.scale.set(0.30); ball.visible = false;
    root.addChild(ball); v.ball = ball;
    const ground = new PIXI.Graphics();
    ground.beginFill(0x0a0f2a, 0.7); ground.drawRect(0, H * 0.865, W, H * 0.135); ground.endFill();
    root.addChildAt(ground, 2);
    const shots = sceneText('', Math.min(18, W * 0.047), '#ffffff');
    shots.anchor.set(0.5, 0); shots.position.set(W / 2, H * 0.745);
    root.addChild(shots); v.shots = shots;
  }
  stage.renderCanon = st => {
    if (!scene || scene.kind !== 'canon') return;
    const v = scene.views;
    v.root._sub.text = `Tirs restants : ${st.shotsLeft} — 3 cibles = MINOR JACKPOT`;
    v.root._msg.text = msgOf('#canon-msg');
    v.shots.text = `Cibles : ${st.hits} / 3 — Gains : ${fmt(st.pot)} crédits`;
    st.range.forEach((t, i) => {
      const tv = v.targets[i]; if (!tv) return;
      if (t.revealed && !tv.revealed) {
        tv.revealed = true; tv.box.eventMode = 'none';
        fireAtTarget(v, tv, t, st.bet);
      }
      tv.box.eventMode = t.revealed ? 'none' : (st.over ? 'none' : 'static');
    });
  };
  function fireAtTarget(v, tv, t, bet) {
    const from = { x: v.cannon.x + v.cannon.width * 0.30, y: v.cannon.y - v.cannon.height * 0.52 };
    const to = { x: tv.box.x, y: tv.box.y };
    if (window.WAR_AUDIO) WAR_AUDIO.sBoom();
    const cx0 = v.cannon.x;
    tween(200, k => { v.cannon.x = cx0 - Math.sin(k * Math.PI) * 12; });
    v.ball.visible = true;
    tween(390, k => {
      v.ball.x = from.x + (to.x - from.x) * k;
      v.ball.y = from.y + (to.y - from.y) * k - Math.sin(k * Math.PI) * H * 0.055;
    }, { ease: k => k, onDone: () => {
      v.ball.visible = false;
      if (t.hit) {
        explosionAt(to.x, to.y, 1.15);
        if (window.WAR_AUDIO) WAR_AUDIO.sBoom();
        tv.bt.text = `+${fmt(t.mult * (bet || 0))}`;
        tv.bt.style.fill = '#7dff6b';
        tween(380, k => { tv.box.x = to.x + Math.sin(k * Math.PI * 6) * 4 * (1 - k); });
      } else {
        tv.bt.text = 'MANQUÉ';
        tv.bt.style.fill = '#9aa3c7';
        const sm = new PIXI.Sprite(tex.smoke);
        sm.anchor.set(0.5); sm.scale.set(0.3); sm.position.set(to.x, to.y);
        spawnParticle(sm, { vx: 14, vy: -30, life: 0.9 });
      }
      tv.badge.visible = true;
    } });
  }

  /* ---------------- boucle de rendu ---------------- */
  function stepBlur() {
    for (const rv of reelViews) {
      if (!rv.spinning || !rv.blur) continue;
      const vy = Math.abs(rv.strip.y - rv.lastY);
      rv.lastY = rv.strip.y;
      rv.blur.blurY = Math.max(0, Math.min(7.5, vy * 0.16));
    }
  }
  function stepAmbient(t, dt) {
    if (whirNodes && !WAR_AUDIO.isOn()) stopWhir();
    layoutBackground(t);
    if (wheelRotor && !wheelSpinning && performance.now() > holdWinnerUntil) wheelRotor.rotation += dt * 0.12;
    refreshWheelLabels();
    if (wheelRotor && wheelRotor._holder && wheelRotor._holder._bulbs) {
      const chase = Math.floor(t * 7);
      wheelRotor._holder._bulbs.forEach((b, i) => { b.alpha = (i + chase) % 2 ? 1 : 0.35; });
    }
    if (fsFrame && fsFrame.visible) fsFrame.alpha = 0.65 + 0.35 * Math.sin(t * 3.2);
    if (scene && scene.kind === 'escadrille') {
      for (const pv of scene.views.planes) {
        const L = pv.box._lane; if (L.revealed) continue;
        pv.box.x += L.spd * dt;
        if (pv.box.x > W + 90) pv.box.x = -90;
        pv.box.y = L.baseY + Math.sin(t * 1.4 + L.phase) * 7;
        pv.box.rotation = Math.sin(t * 0.9 + L.phase) * 0.09;
      }
    }
    for (const k in jpViews) {
      const v = jpViews[k];
      if (!v.glow) continue;
      v.flash = Math.max(0, (v.flash || 0) - dt * 1.5);
      v.glow.alpha = 0.10 + 0.06 * (0.5 + 0.5 * Math.sin(t * 2.3 + v.phase)) + v.flash * 0.38;
    }
  }

  /* Intégrité de la roue et des compteurs */
  function watchdog() {
    if (!upperLayer) return;
    if (!wheelHolder || wheelHolder.destroyed || wheelHolder.parent !== upperLayer || !wheelRotor || wheelRotor.parent !== wheelHolder) buildWheel();
    if (!Object.keys(jpViews).length) { buildJackpots(); if (window.WAR_GL_RESIZED) WAR_GL_RESIZED(); }
  }
  /* ---------------- initialisation ---------------- */
  async function init() {
    cabEl = document.getElementById('cabinet');
    holderEl = document.getElementById('gl-stage');
    if (!cabEl || !holderEl) return;
    app = new PIXI.Application({ backgroundAlpha: 0, antialias: true, resolution: Math.min(window.devicePixelRatio || 1, 2), autoDensity: true });
    holderEl.appendChild(app.view);
    for (const [k, image] of Object.entries(window.SAKURA_TEXTURES)) {
      tex[k] = PIXI.Texture.from(image);
    }
    for (const cc of Object.keys(FL.map)) {
      const [x, y, w, h] = FL.map[cc];
      flagTex[cc] = new PIXI.Texture(tex.atlas.baseTexture, new PIXI.Rectangle(x, y, w, h));
    }
    buildProcedural();
    bgLayer = new PIXI.Container(); app.stage.addChild(bgLayer);
    upperLayer = new PIXI.Container(); app.stage.addChild(upperLayer);
    reelsClip = new PIXI.Container(); app.stage.addChild(reelsClip);
    reelsLayer = new PIXI.Container(); reelsClip.addChild(reelsLayer);
    winLayer = new PIXI.Container(); reelsClip.addChild(winLayer);
    fxLayer = new PIXI.Container(); app.stage.addChild(fxLayer);
    sceneLayer = new PIXI.Container(); app.stage.addChild(sceneLayer);
    computeRects();
    const mask = new PIXI.Graphics();
    mask.beginFill(0xffffff);
    mask.drawRect(rects.reels.x, rects.reels.y, rects.reels.w, rects.reels.h);
    mask.endFill();
    reelsClip.mask = mask; reelsClip._maskGfx = mask; app.stage.addChild(mask);
    app.renderer.resize(W, H);
    buildBackground();
    buildWheel();
    buildJackpots();
    buildFsFrame();
    let watchN = 0;
    app.ticker.add(() => {
      const dt = Math.min(app.ticker.deltaMS / 1000, 0.05);
      const now = performance.now();
      stepTweens(now);
      stepParticles(dt);
      stepAmbient(now / 1000, dt);
      stepWinPulses(now);
      stepBlur();
      if ((watchN = (watchN + 1) % 50) === 0) watchdog();
    });
    app.view.addEventListener('webglcontextlost', returnToDOM, { once: true });
    let resizeTimer = null;
    const scheduleRebuild = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!stage.ready) return;
        computeRects();
        app.renderer.resize(W, H);
        const m = reelsClip._maskGfx;
        m.clear(); m.beginFill(0xffffff); m.drawRect(rects.reels.x, rects.reels.y, rects.reels.w, rects.reels.h); m.endFill();
        buildWheel(); buildJackpots(); buildFsFrame();
        if (curGrid && !spinningGL) setGrid(curGrid);
        if (scene) {
          sceneLayer.position.set(W / 2, H / 2);
          sceneLayer.scale.set(W / scene.width, H / scene.height);
        }
        if (window.WAR_GL_RESIZED) WAR_GL_RESIZED();
      }, 160);
    };
    window.addEventListener('resize', scheduleRebuild);
    if (window.ResizeObserver) {
      const ro = new ResizeObserver(scheduleRebuild);
      for (const sel of ['.cabinet', '.upper-screen', '.main-screen', '#reels']) {
        const el = document.querySelector(sel);
        if (el) ro.observe(el);
      }
    }
    stage.ready = true;
    document.body.classList.add('gl');
    if (window.WAR_GL_ONREADY) window.WAR_GL_ONREADY();
    app.render();
  }
  function start() {
    init().catch(() => {
      // Retrouver la borne DOM si le contexte ou les filtres sont indisponibles.
      stage.ready = false;
      document.body.classList.remove('gl');
      if (holderEl) holderEl.hidden = true;
      if (app) app.destroy(true, { children: true });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
