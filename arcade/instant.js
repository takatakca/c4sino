// C4SINO • Original free-play instant and draw games. All amounts are virtual.
// Outcomes are sampled once with ctx.rand. Animation never supplies entropy.
// ctx.begin and ctx.finish own the ledger. A mount owns one round at a time.
(() => {
  'use strict';
  const A = window.Arcade;
  const rows = [
    [8, 3, 1.25, .75, .5, .75, 1.25, 3, 8],
    [28, 6, 1, .25, 0, .25, 1, 6, 28]
  ];
  const wedges = [
    [4, 0, 1, .5, 2, 0, 1, .5, 1.5, 0, 1, .5],
    [8, 0, 0, .5, 0, 0, 2, 0, 0, .5, 0, 0]
  ];
  const tickets = [
    {size: 40, count: 5, draw: 10, pays: [0, 0, 1, 4, 20, 500]},
    {size: 49, count: 6, draw: 6, pays: [0, 0, 1, 20, 200, 12500, 1000000]}
  ];
  const foils = [0, 1, 2, 5, 10, 25, 100];
  const weights = [560, 250, 136, 40, 10, 3, 1];
  const fmt = n => n.toLocaleString('en-US', {maximumFractionDigits: 2});
  const mult = n => fmt(n) + '×';
  const range = count => Array.from({length: count}, (_, i) => i);
  function choose(n, k) {
    let result = 1;
    for (let i = 1; i <= k; i++) result = result * (n + 1 - i) / i;
    return result;
  }
  function drawRules({size, count, draw, pays}) {
    const returns = pays.map((pay, k) => {
      const chances = choose(count, k) * choose(size - count, draw - k);
      return k + ' hits → ' + mult(pay) + ' (' + fmt(chances) + ' ways)';
    });
    return 'Select ' + count + ' numbers from 1–' + size + '. Quick pick chooses a fresh ticket. ' +
      draw + ' different balls are drawn without replacement. Order does not matter. ' +
      'There are ' + fmt(choose(size, draw)) + ' equally likely sets. ' + returns.join(' · ') + '.';
  }
  function levels(sets) {
    return ['Balance', 'Peak'].map((label, i) => label + ' — ' + sets[i].map(mult).join(', ')).join('. ') + '.';
  }
  function key(game) {
    const {variant, type} = game;
    if (!Number.isInteger(variant) || variant < 0 ||
        !(type === 'instant' && variant < 5 || type === 'lottery' && variant < 3)) {
      throw new RangeError('Invalid game variant');
    }
    return type === 'lottery' ? variant + 5 : variant;
  }
  A.instantRules = game => [
    () => 'Choose a board and drop one ball. Each of 8 pins sends it left or right with equal probability. Bin chances from left to right are 1, 8, 28, 56, 70, 56, 28, 8, 1 out of 256. ' + levels(rows),
    () => 'Uncover gems in a field of 25 tiles. Choose 3 or 5 hidden mines. Hit one and the round returns zero. Collect after any gem. Uncover every gem to collect automatically. With k gems exposed and m mines, the next tile is safe with chance (25 − m − k)/(25 − k). The return is 0.97 divided by the probability of surviving all your picks, rounded down to hundredths.',
    () => 'Predict whether your ivory die will roll higher or lower than the red die, or call a tie. Each die is independent. Higher and lower each occur 15 times in 36 and pay 2×, with stake returned on ties. Calling a tie pays 5.8× if equal (6 in 36). A wrong call returns zero.',
    () => 'Choose a wheel. All 12 sectors have equal chances. The stationary pointer at the top marks your return. Sector values, clockwise from the first gold sector, are listed below. ' + levels(wedges),
    () => drawRules(tickets[0]),
    () => drawRules(tickets[1]),
    () => 'Scratch, tap or use Reveal all to uncover all nine tiles. Find three identical jewels to receive their printed multiplier once. Results are fixed when you open the ticket. Frequencies per 1,000 tickets on average — ' + weights.map((w, i) => mult(foils[i]) + ' (' + w + ')').join(', ') + '. No triple returns zero.',
    () => 'Choose three digits including repeats and leading zeros. Balls are drawn independently from 0 to 9. Exact order pays 960× (1 in 1,000). Any order pays 160× with all distinct digits (6 in 1,000), 320× for one pair (3 in 1,000), or 960× for three identical digits (1 in 1,000). Otherwise the return is zero.'
  ][key(game)]() + ' Multipliers include your stake. Free credits have no cash value.';

  function node(parent, type, cls, text) {
    const n = document.createElement(type);
    n.className = cls;
    if (text !== undefined) n.textContent = text;
    parent.append(n);
    return n;
  }
  const panel = (p, cls) => node(p, 'div', cls);
  function press(parent, cls, text, handler) {
    const b = node(parent, 'button', cls, text);
    b.type = 'button';
    b.addEventListener('click', handler);
    return b;
  }
  const label = (n, text) => n.setAttribute('aria-label', text);
  const selected = (n, yes) => n.setAttribute('aria-pressed', String(yes));
  function sample(rand, n, count = n) {
    const set = range(n);
    for (let i = 0; i < count; i++) {
      const k = i + rand(n - i);
      [set[k], set[i]] = [set[i], set[k]];
    }
    return set.slice(0, count);
  }
  function options(env, parent, labels, change) {
    const group = panel(parent, 'ci-options');
    const choices = labels.map((name, i) => press(group, 'ci-option', name, () => {
      if (env.busy()) return;
      choices.forEach((b, k) => selected(b, k === i));
      change(i);
    }));
    selected(choices[0], true);
    return choices;
  }
  function mount(ctx) {
    const {game, root, sound, motion, rand} = ctx;
    const index = key(game);
    const stage = panel(root, 'ci-stage ci-stage-' + index);
    const body = panel(stage, 'ci-scene');
    const note = node(stage, 'div', 'ci-note');
    note.setAttribute('role', 'status');
    const controls = panel(stage, 'ci-controls');
    let working = false, closed = false, wager = 0, frame = 0;
    const busy = () => working || closed;
    function action(name, handler, primary = false) {
      const b = ctx.button(name, e => {
        // On a double click, do not start a second round after an instant reveal.
        if (!closed && !(primary && !working && e && e.detail > 1)) handler();
      }, primary);
      b.addEventListener('keydown', e => {
        if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
      });
      controls.append(b);
      return b;
    }
    function begin() {
      if (busy()) return false;
      wager = ctx.stake();
      if (!ctx.begin()) return false;
      working = true;
      stage.querySelectorAll('button,select').forEach(b => { b.disabled = true; });
      return true;
    }
    function settle(multiplier, description) {
      if (!working || closed) return;
      working = false;
      stage.querySelectorAll('button,select').forEach(b => { b.disabled = false; });
      ctx.finish(Math.round(wager * multiplier * 100) / 100, description + ' · ' + mult(multiplier));
      sound(multiplier > 1 ? 'win' : multiplier === 1 ? 'click' : 'stop');
    }
    function animate(duration, paint, done) {
      if (closed) return;
      const start = performance.now();
      function update(time) {
        if (closed) return;
        const progress = motion ? Math.min(1, Math.max(0, (time - start) / duration)) : 1;
        paint(progress);
        if (progress === 1) done();
        else frame = requestAnimationFrame(update);
      }
      update(start);
    }
    const env = {body, note, controls, action, busy, begin, settle, animate, rand, sound, motion};
    [plinko, mines, dice, wheel, e => ticket(e, tickets[0]), e => ticket(e, tickets[1]), scratch, pickThree][index](env);
    return () => {
      closed = true;
      if (frame) cancelAnimationFrame(frame);
      stage.remove();
    };
  }
  A.instant = mount;

  // Shared high-density brass, glass and gemstone drawing tools.
  const TAU = Math.PI * 2;
  function canvas(parent, width, height, cls, title) {
    const c = node(parent, 'canvas', cls);
    c.width = width * 2;
    c.height = height * 2;
    c.setAttribute('role', 'img');
    label(c, title);
    const g = c.getContext('2d');
    g.scale(2, 2);
    return g;
  }
  function gradient(g, x, y, dx, dy, colors) {
    const fill = g.createLinearGradient(x, y, dx, dy);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    return fill;
  }
  function path(g, points, color, width = 1) {
    g.beginPath();
    points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
    g.strokeStyle = color;
    g.lineWidth = width;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.stroke();
  }
  function circle(g, x, y, radius, fill) {
    g.beginPath();
    g.arc(x, y, radius, 0, TAU);
    g.fillStyle = fill;
    g.fill();
  }
  const brass = ['#634325','#f6d688','#fff7ce','#ae6520','#642c13','#ebb654','#fff3bc','#ac6a28'];
  const gold = ['#fffff2', '#fff7a5', '#e19823', '#713003', '#ffcc75'];
  const steel = ['#ffffff', '#dce9fc', '#879ab9', '#435269', '#bdd8f3'];
  function bead(g, x, y, r, colors) {
    const fill = g.createRadialGradient(x - r * .32, y - r * .4, r * .05, x, y, r);
    colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color));
    circle(g, x, y, r, fill);
  }
  function legend(g, text, x, y, size, color, maxWidth) {
    g.fillStyle = color;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = '800 ' + size + 'px system-ui,sans-serif';
    g.fillText(text, x, y, maxWidth);
  }

  function plinko(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const g = canvas(body, 468, 316, 'ci-plinko', 'Eight levels and nine scoring bins');
    let mode = 0;
    function draw(route, p = 0) {
      g.clearRect(0, 0, 468, 316);
      const bin = route && route[8];
      const clock = p * 9;
      const bounce = Math.floor(clock) - 1;
      const shine = gradient(g, 0, 0, 0, 275, brass);
      for (const sign of [-1, 1]) {
        const rail = [[234 + sign * 16, 12], [234 + sign * 222, 259]];
        path(g, rail, '#030811', 11);
        path(g, rail, shine, 6);
        path(g, rail, '#ffe6bc', 1);
      }
      for (let i = 0; i < 8; i++) {
        for (let j = 0; j <= i; j++) {
          const x = 234 + (j * 2 - i) * 25, y = 49 + i * 29;
          const active = route && i <= bounce && route[i] === j;
          if (active) {
            g.shadowBlur = 18; g.shadowColor = '#ffdd68';
            circle(g, x, y, 7, '#f4bf6b');
            g.shadowBlur = 0;
          }
          bead(g, x, y, 5.3, active ? gold : steel);
        }
      }
      rows[mode].forEach((pay, i) => {
        const x = 34 + i * 50;
        const win = p === 1 && i === bin;
        const colors = pay > 3 ? ['#fff1a4','#df8f20'] : pay > 1 ? ['#f68a7a','#961d46'] :
          pay === 1 ? ['#5ce5c7','#08766a'] : ['#43516e','#131f3a'];
        g.beginPath();
        g.roundRect(x - 23.5, 273, 47, 35, 7);
        g.fillStyle = gradient(g, x, 273, x, 308, colors); g.fill();
        g.lineWidth = win ? 3 : 1;
        g.strokeStyle = win ? '#fff' : '#ffe6b45e'; g.stroke();
        legend(g, mult(pay), x, 291, 16, pay > 3 ? '#352003' : '#fff', 43);
      });
      if (!route) bead(g, 234, 15, 10, gold);
      else {
        const track = [[234, 15], ...route.map((j, i) => [234 + (j * 2 - i) * 25, i === 8 ? 260 : 34 + i * 29])];
        const pos = t => {
          const k = Math.min(8, Math.floor(t)), f = t - k;
          const [a, b] = track[k], [c, d] = track[k + 1];
          // Piecewise ballistic motion, with velocity changing at each pin.
          return [a + (c - a) * f, b + (d - b) * f - (k ? 61 : 19) * f * (1 - f)];
        };
        for (let n = 7; n > 0 && p < 1; n--) {
          const [x, y] = pos(Math.max(0, clock - n / 16));
          circle(g, x, y, 8 - n, '#ffbb5166');
        }
        const [x, y] = pos(clock);
        g.shadowColor = '#ffd05a'; g.shadowBlur = 24;
        bead(g, x, y, 10, gold);
        g.shadowBlur = 0;
      }
    }
    function ready() {
      draw();
      note.textContent = '8 deflections · Left or right at each pin · Up to ' + mult(rows[mode][0]);
    }
    options(env, controls, ['Balance','Peak'], i => { mode = i; ready(); });
    action('Drop ball', () => {
      if (!begin()) return;
      const route = [0];
      for (let i = 0; i < 8; i++) route.push(route[i] + rand(2));
      const result = rows[mode][route[8]];
      let previous = 0;
      note.textContent = 'Ball in play';
      animate(1770, p => {
        const n = Math.floor(p * 9);
        if (n > previous && n < 9) sound('tick');
        previous = n;
        draw(route, p);
      }, () => {
        note.textContent = 'Bin ' + (route[8] + 1) + ' of 9 · ' + mult(result);
        settle(result, 'Bin ' + (route[8] + 1) + ' · ' + (mode ? 'Peak' : 'Balance'));
      });
    }, true);
    ready();
  }

  function wheel(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const g = canvas(body, 320, 320, 'ci-wheel', 'Twelve-sector wheel with top pointer');
    const delta = TAU / 12;
    let mode = 0, position = 0;
    // Cache the engraved disk between frames. Rotate the art itself for each spin.
    const disk = document.createElement('canvas');
    disk.width = disk.height = 640;
    const d = disk.getContext('2d');
    d.scale(2, 2);
    d.translate(160, 160);
    function engrave() {
      d.clearRect(-160, -160, 320, 320);
      const rim = gradient(d, -140, -120, 140, 120, brass);
      circle(d, 0, 0, 153, rim);
      circle(d, 0, 0, 148, '#271823');
      circle(d, 0, 0, 135, rim);
      wedges[mode].forEach((pay, i) => {
        d.save(); d.rotate(i * delta);
        const colors = pay >= 4 ? ['#804117','#ffd77a','#cf7623'] : pay >= 2 ?
          ['#610d32','#ce2958','#821735'] : pay === 0 ? ['#080f26','#18284b','#0d182c'] :
          pay === 1 ? ['#06405a','#16a9a1','#036076'] : ['#332064','#724eaa','#39275f'];
        d.fillStyle = gradient(d, 0, -20, 0, -132, colors);
        d.beginPath(); d.moveTo(0, 0);
        d.arc(0, 0, 132, -TAU/4 - delta/2, -TAU/4 + delta/2);
        d.closePath(); d.fill(); d.lineWidth = 1; d.strokeStyle = '#ffe8a8'; d.stroke();
        const ink = pay >= 4 ? '#462508' : '#fff6e8';
        legend(d, mult(pay), 0, -103, 18, ink, 44);
        path(d, [[0,-62],[4,-70],[0,-78],[-4,-70],[0,-62]], ink);
        for (const a of [-delta/4, delta/4]) {
          bead(d, 141 * Math.sin(a), -141 * Math.cos(a), 4.3, gold);
        }
        d.restore();
      });
    }
    function draw(turn, prize) {
      g.clearRect(0, 0, 320, 320);
      g.save(); g.translate(160, 164); g.rotate(turn);
      g.drawImage(disk, -160, -160, 320, 320);
      g.restore();
      circle(g, 160, 164, 42, gradient(g, 122, 120, 194, 190, brass));
      circle(g, 160, 164, 35, '#111728');
      circle(g, 160, 164, 32, gradient(g, 160, 128, 160, 192, ['#60412f','#191d2a','#060b18']));
      legend(g, prize === undefined ? 'C4' : mult(prize), 160, 165, 25, '#ffe497', 54);
      g.beginPath();
      g.moveTo(146, 3); g.lineTo(174, 3); g.lineTo(160, 45); g.closePath();
      g.fillStyle = gradient(g, 146, 0, 174, 0, brass); g.fill();
      g.strokeStyle = '#fce2a4'; g.lineWidth = 1.5; g.stroke();
      bead(g, 160, 13, 6, ['#fff4ec','#fb6369','#8c0d29','#c03747']);
    }
    function ready() {
      engrave(); draw(position);
      note.textContent = '12 equal sectors · ' + (mode ? 'Peak 8× · 4 returning sectors' : 'Balance 4× · 9 returning sectors');
    }
    options(env, controls, ['Balance','Peak'], i => { mode = i; ready(); });
    action('Spin wheel', () => {
      if (!begin()) return;
      const chosen = rand(12), prize = wedges[mode][chosen];
      const target = -chosen * delta;
      const distance = TAU * 4 + (target - position + TAU) % TAU;
      let prior = Math.round(position / delta);
      note.textContent = 'Spinning';
      animate(2880, p => {
        const angle = position + distance * (1 - (1 - p) ** 3);
        const sector = Math.round(angle / delta);
        if (sector !== prior && p < 1) sound('tick');
        prior = sector;
        draw(angle, p === 1 ? prize : undefined);
      }, () => {
        position = target;
        note.textContent = 'Sector ' + (chosen + 1) + ' · ' + mult(prize);
        settle(prize, 'Sector ' + (chosen + 1) + ' · ' + (mode ? 'Peak' : 'Balance'));
      });
    }, true);
    ready();
  }

  // Jewels are cut polygons, with fixed palettes and facets shared only by
  // the treasure tiles and scratch tickets. No image or font requests.
  const hues = [173, 218, 282, 332, 8, 44];
  function jewel(g, hue) {
    const p = [[3,22],[16,8],[48,8],[61,22],[32,55],[22,22],[42,22],[32,8]];
    const faces = [[0,1,5],[5,1,7],[7,5,6],[6,7,2],[6,2,3],[0,5,4],[5,6,4],[6,3,4]];
    const light = [61,84,57,96,67,38,69,47];
    g.save();
    faces.forEach((face, i) => {
      g.beginPath();
      face.forEach((j,k) => k ? g.lineTo(...p[j]) : g.moveTo(...p[j]));
      g.closePath();
      const tint = 'hsl(' + hue + ' 96% ' + light[i] + '%)';
      g.fillStyle = gradient(g, 0, i < 5 ? 5 : 22, 10, i < 5 ? 28 : 55,
        [tint, 'hsl(' + (hue+16) + ' 94% ' + (light[i] - 19) + '%)']);
      g.fill(); g.lineWidth = .8; g.strokeStyle = '#ffffff96'; g.stroke();
    });
    path(g, [[5,22],[17,9],[47,9]], '#fff9eb', 1.8);
    path(g, [[12,14],[22,14]], '#fff', 1.6);
    path(g, [[17,8],[17,19]], '#fff', 1.6);
    g.restore();
  }
  function bomb(g) {
    g.save();
    g.translate(32, 32);
    for (let i = 0; i < 8; i++) {
      path(g, [[0,-27],[0,-18]], '#ff9a7f', 5);
      g.rotate(TAU/8);
    }
    bead(g, 0, 0, 21, ['#ffc9be', '#f83356', '#75001b', '#e45b5b']);
    circle(g, 0, 0, 12, '#49091b');
    path(g, [[-5,-5],[5,5]], '#ffdad0', 3);
    path(g, [[5,-5],[-5,5]], '#ffdad0', 3);
    g.restore();
  }
  function mines(env) {
    const {body, controls, note, rand, action, begin, settle, busy, sound} = env;
    const board = panel(body, 'ci-mines');
    let count = 3, traps = new Set(), active = false, gems = 0;
    const tiles = range(25).map(i => press(board, 'ci-mine', '', () => open(i)));
    options(env, controls, ['3 mines','5 mines'], i => { count = i ? 5 : 3; ready(); });
    const play = action('Explore', () => {
      if (active) {
        if (gems > 0) end(false);
        return;
      }
      if (!begin()) return;
      clear(); active = true;
      traps = new Set(sample(rand, 25, count));
      tiles.forEach(b => { b.disabled = false; });
      update();
    }, true);
    function clear() {
      gems = 0;
      tiles.forEach((b,i) => {
        b.className = 'ci-mine'; b.textContent = ''; b.disabled = true;
        label(b, 'Covered tile ' + (i + 1));
      });
    }
    function ready() {
      clear();
      note.textContent = (25-count) + ' gems · Collect after any safe pick';
    }
    function payout(k) {
      return Math.floor(97 * choose(25, k) / choose(25 - count, k)) / 100;
    }
    function update() {
      play.disabled = !gems;
      play.textContent = gems ? 'Collect ' + mult(payout(gems)) : 'Pick a tile';
      note.textContent = (25-count-gems) + ' safe of ' + (25-gems) + ' · Next ' + mult(payout(gems+1));
    }
    function show(i, faded) {
      const b = tiles[i], hit = traps.has(i);
      b.className = 'ci-mine ' + (hit ? 'ci-trap' : 'ci-found') + (faded ? ' ci-faded' : '');
      b.disabled = true;
      const name = (hit ? 'Mine ' : 'Gem ') + (i+1);
      label(b, name);
      const graphic = canvas(b, 64, 64, 'ci-gem', name);
      if (hit) bomb(graphic);
      else jewel(graphic, 170);
    }
    function end(lost) {
      active = false;
      tiles.forEach((b,i) => { if (!b.disabled) show(i, true); });
      const result = lost ? 0 : payout(gems);
      const message = lost ? 'Mine uncovered' : gems + (gems === 1 ? ' gem' : ' gems') + ' collected';
      note.textContent = message + ' · ' + mult(result);
      play.textContent = 'Explore';
      settle(result, count + ' mines · ' + message);
      tiles.forEach(b => { b.disabled = true; });
    }
    function open(i) {
      if (!busy() || !active || tiles[i].disabled) return;
      show(i, false);
      if (traps.has(i)) return end(true);
      sound('deal');
      if (++gems === 25-count) end(false);
      else update();
    }
    ready();
  }

  function dice(env) {
    const {body, controls, note, rand, action, begin, settle, animate, sound} = env;
    const table = panel(body, 'ci-dice');
    const pips = [[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
    const rotations = [[0,0], [0,90], [90,0], [-90,0], [0,-90], [0,180]];
    function makeDie(name, tint, first) {
      const side = panel(table, 'ci-side ' + tint);
      const arena = panel(side, 'ci-die-space');
      const cube = panel(arena, 'ci-cube');
      cube.setAttribute('role', 'img');
      rotations.forEach(([x,y],i) => {
        const face = panel(cube, 'ci-face');
        face.style.transform = 'rotateX(' + x + 'deg) rotateY(' + y + 'deg) translateZ(calc(var(--edge) / 2))';
        for (const cell of pips[i]) {
          const pip = node(face, 'i', 'ci-pip');
          pip.style.gridArea = (Math.floor(cell/3)+1) + ' / ' + (cell%3+1);
        }
      });
      node(side, 'div', 'ci-die-name', name);
      let last = first;
      function roll(to, p) {
        const travel = 1 - (1 - p) ** 2;
        const [x0,y0] = rotations[last], [x1,y1] = rotations[to];
        const x = -x0 + (x0 - x1 + 720) * travel;
        const y = -y0 + (y0 - y1 + (first ? 720 : -720)) * travel;
        const height = 64 * Math.abs(Math.sin(3 * Math.PI * p)) * (1-p);
        cube.style.transform = 'translateY(' + (-height) + 'px) rotateX(-15deg) rotateY(' +
          (first ? -17 : 17) + 'deg) rotateX(' + x + 'deg) rotateY(' + y + 'deg)';
        if (p === 1) {
          last = to;
          label(cube, name + ' ' + (to + 1));
        }
      }
      roll(first, 1);
      return roll;
    }
    const left = makeDie('You', 'ci-ivory', 4);
    node(table, 'div', 'ci-versus', 'VS');
    const right = makeDie('House', 'ci-ruby', 1);
    let call = 0;
    const calls = ['Higher','Lower','Tie'];
    function ready() {
      note.textContent = call === 2 ? 'Call equal dice · 5.8×' : 'Your ivory die ' + calls[call].toLowerCase() + ' · 2× · Tie returns stake';
    }
    options(env, controls, calls, i => { call = i; ready(); });
    action('Roll', () => {
      if (!begin()) return;
      const a = rand(6), b = rand(6);
      const winner = a > b ? 0 : a < b ? 1 : 2;
      const result = call === winner ? (winner === 2 ? 5.8 : 2) : winner === 2 ? 1 : 0;
      note.textContent = 'Rolling';
      let beat = 0;
      animate(1020, p => {
        left(a, p); right(b, Math.max(0, (p - .12)/.88));
        if (p < 1 && p * 3 >= beat) { sound('deal'); beat++; }
      }, () => {
        const description = 'You ' + (a+1) + ' · House ' + (b+1) + ' · ' + calls[winner];
        note.textContent = description;
        settle(result, description + ' · Called ' + calls[call]);
      });
    }, true);
    ready();
  }

  // The selected numbers are already fixed by sample(). The air jet and
  // equal-mass sphere simulation only illustrate the independent draw.
  function aurora(parent) {
    const g = canvas(parent, 334, 356, 'ci-globe', 'Aurora draw machine');
    g.canvas.setAttribute('aria-hidden', 'true');
    g.translate(167, 148);
    const rim = gradient(g, -147, -110, 149, 126, brass);
    const hues = [156, 353, 41, 195, 263, 39];
    const set = range(49).map(i => {
      const a = i * 2.39996, r = 91 * Math.sqrt((i+.5)/49);
      const art = document.createElement('canvas');
      art.width = art.height = 84;
      const c = art.getContext('2d'), hue = hues[i % hues.length];
      bead(c, 42, 42, 40, ['#fffffa','hsl('+hue+' 98% 55%)','hsl('+hue+' 96% 27%)',
        'hsl('+hue+' 98% 11%)','hsl('+hue+' 93% 53%)']);
      circle(c,42,42,26,'#fce6a8');
      circle(c,42,42,24,gradient(c,30,12,46,81,['#ffffff','#f6f2e9','#9f9cac']));
      legend(c,String(i+1),42,43,30,'#0d1521',40);
      circle(c,21,15,5,'#ffffffb3');
      return {i, art, x:r*Math.cos(a), y:r*Math.sin(a), z:(i*31%93)-46,
        dx:Math.cos(i)*125, dy:Math.sin(i)*125, dz:Math.cos(a)*110};
    });
    const start = set.map(({x,y,z,dx,dy,dz}) => ({x,y,z,dx,dy,dz}));
    let t = 0;
    function step(balls, mixing) {
      // 90 Hz bounded timesteps keep collision response stable on slower phones.
      for (const b of balls) {
        const jet = mixing && b.y>32 && Math.hypot(b.x,b.z)<82;
        b.dy += ((jet ? -2200 : 495) - b.dy*.53)/90;
        b.dx += ((mixing ? b.z*5 : 0) - b.dx*.49)/90;
        b.dz += ((mixing ? -b.x*5 : 0) - b.dz*.49)/90;
        b.x += b.dx/90; b.y += b.dy/90; b.z += b.dz/90;
      }
      for (let i=0; i<balls.length; i++) {
        const b = balls[i];
        for (let j=i+1; j<balls.length; j++) {
          const c=balls[j], x=b.x-c.x, y=b.y-c.y, z=b.z-c.z;
          const r2=x*x+y*y+z*z;
          if (r2>=34*34 || !r2) continue;
          const overlap=(34/Math.sqrt(r2)-1)*.5;
          b.x+=x*overlap; b.y+=y*overlap; b.z+=z*overlap;
          c.x-=x*overlap; c.y-=y*overlap; c.z-=z*overlap;
          const impulse=Math.min(0,((b.dx-c.dx)*x+(b.dy-c.dy)*y+(b.dz-c.dz)*z)/r2)*.9;
          b.dx-=x*impulse; b.dy-=y*impulse; b.dz-=z*impulse;
          c.dx+=x*impulse; c.dy+=y*impulse; c.dz+=z*impulse;
        }
        const radius=Math.hypot(b.x,b.y,b.z);
        if(radius<=113) continue;
        const outward=Math.max(0,b.x*b.dx+b.y*b.dy+b.z*b.dz)*1.8/(radius*radius);
        b.dx-=b.x*outward; b.dy-=b.y*outward; b.dz-=b.z*outward;
        b.x*=113/radius; b.y*=113/radius; b.z*=113/radius;
      }
    }
    function arc(radius, from, to, color, width) {
      g.beginPath(); g.arc(0,0,radius,from,to); g.strokeStyle=color; g.lineWidth=width; g.stroke();
    }
    function plinth(x,y,w,h,r,fill) {
      g.fillStyle=fill; g.beginPath(); g.roundRect(x,y,w,h,r); g.fill();
    }
    function paint(balls, selected, lift) {
      g.clearRect(-167,-148,334,356);
      for (const dir of [-1,1]) {
        path(g,[[dir*119,-4],[dir*148,-4],[dir*107,161]],'#061428',21);
        path(g,[[dir*119,-4],[dir*148,-4],[dir*107,161]],rim,14);
        bead(g,dir*148,-4,14,gold);
        bead(g,dir*148,-4,8,steel);
      }
      arc(137,0,TAU,rim,7);
      const glass=g.createRadialGradient(-36,-49,8,0,0,133);
      glass.addColorStop(0,'#07475ab0'); glass.addColorStop(.72,'#001d30df');
      glass.addColorStop(.89,'#023544'); glass.addColorStop(1,'#8cfbddbc');
      circle(g,0,0,133,glass);
      const depth = b => b.z + (b.i === selected ? lift * 260 : 0);
      for (const b of balls.slice().sort((a,b)=>depth(a)-depth(b))) {
        const big=b.i===selected ? lift : 0;
        const scale=1+b.z/750;
        const x=b.x*scale*(1-big), y=b.y*scale*(1-big)-99*big, r=17.5*scale+10*big;
        g.drawImage(b.art,x-r,y-r,2*r,2*r);
      }
      g.lineCap='round';
      arc(130,0,TAU,'#ddfcff91',1.5);
      arc(117,3.63,4.71,'#edffff30',14);
      arc(120,3.4,4.51,'#e5fffeab',3);
      arc(114,5.56,6.06,'#ffffffab',4);
      arc(124,.3,1.02,'#f5fcfe91',3);
      const metal=gradient(g,-142,0,144,0,brass);
      plinth(-97,116,194,47,16,metal);
      plinth(-137,147,274,35,15,metal);
      plinth(-151,179,302,16,7,metal);
      plinth(-131,151,262,26,12,'#051d26');
      plinth(-95,126,190,20,8,'#051d26');
      path(g,[[-81,135],[81,135]],'#09e9d5',2);
      for(const side of [-1,1]) for(let k=0;k<4;k++) bead(g,side*(73+k*15),164,4.7,gold);
      legend(g,'6 / 49',0,165,21,'#ffedb7',104);
      plinth(-34,-145,68,13,6,metal);
    }
    function reset() {
      set.forEach((b,i)=>Object.assign(b,start[i]));
      t=0;
      for(let k=0;k<18;k++) step(set,false);
      paint(set,-1,0);
    }
    function update(drawn, p) {
      const clock=p*6, n=Math.floor(clock);
      const extracted=drawn.slice(0,n);
      const remaining=set.filter(b=>!extracted.includes(b.i));
      const target=Math.floor(p*252);
      for(let i=t;i<Math.min(t+12,target);i++) step(remaining,true);
      t=target;
      const u=Math.max(0,(clock-n-.43)/.57);
      paint(remaining,drawn[n],u*u*(3-2*u));
    }
    reset();
    return {reset,update};
  }

  function ticket(env, spec) {
    const {body, note, action, begin, busy, settle, animate, rand, sound} = env;
    const {size, count, draw, pays} = spec;
    const wrap = panel(body, 'ci-draw-wrap');
    const globe = size === 49 ? aurora(wrap) : null;
    const area = panel(wrap, 'ci-draw ci-draw-' + size);
    const tray = panel(area, 'ci-tray');
    const balls = range(draw).map(() => node(tray, 'span', 'ci-ball'));
    const grid = panel(area, 'ci-numbers');
    const picks = new Set();
    const numbers = set => set.map(i => i+1).join(' ');
    const ticketNumbers = () => numbers([...picks].sort((a,b) => a-b));
    const buttons = range(size).map(i => press(grid, 'ci-number', i+1, () => {
      if (busy()) return;
      if (picks.has(i)) picks.delete(i);
      else if (picks.size < count) picks.add(i);
      else return;
      refresh();
    }));
    const payoutRow = panel(area, 'ci-payouts');
    pays.forEach((pay,i) => {
      if (!pay) return;
      const tier = node(payoutRow,'div','ci-tier',i + ' hits');
      node(tier,'b','',mult(pay));
    });
    const quick = action('Quick pick', () => {
      if (busy()) return;
      picks.clear();
      sample(rand, size, count).forEach(i => picks.add(i));
      refresh();
    });
    const clear = action('Clear', () => { if (!busy()) { picks.clear(); refresh(); } });
    const play = action('Draw ' + draw, () => {
      if (picks.size !== count || !begin()) return;
      refresh();
      if (globe && env.motion) wrap.classList.add('ci-running');
      const drawn = sample(rand, size, draw);
      let shown = 0, hits = 0;
      function place(i) {
        const n = drawn[i], match = picks.has(n);
        if (match) hits++;
        buttons[n].classList.add(match ? 'ci-hit' : 'ci-out');
        label(buttons[n], 'Number ' + (n + 1) + (match ? ', matched' : ', drawn'));
        balls[i].className = 'ci-ball ci-drawn' + (match ? ' ci-match' : '');
        balls[i].textContent = n + 1;
      }
      animate(globe ? 2800 : draw * 220, p => {
        const target = Math.min(draw, (globe ? 0 : 1) + Math.floor(p * draw));
        if (globe) globe.update(drawn,p);
        if (shown < target && p < 1) sound('tick');
        while (shown < target) place(shown++);
      }, () => {
        wrap.classList.remove('ci-running');
        const message = hits + ' of ' + count + ' matched';
        note.textContent = message + ' · ' + mult(pays[hits]);
        settle(pays[hits],message + ' · Ticket ' + ticketNumbers() + ' · Draw ' + numbers(drawn));
        update();
      });
    }, true);
    function update() {
      quick.disabled = busy();
      clear.disabled = busy() || !picks.size;
      play.disabled = busy() || picks.size !== count;
      buttons.forEach((b,i) => {
        b.disabled = busy() || picks.size === count && !picks.has(i);
        selected(b, picks.has(i));
      });
    }
    function refresh() {
      if (busy() && globe) globe.reset();
      balls.forEach(b => { b.className = 'ci-ball'; b.textContent = ''; });
      buttons.forEach((b,i) => { b.className = 'ci-number'; label(b, 'Number ' + (i+1)); });
      note.textContent = busy() ? 'Drawing ' + draw + ' balls' : picks.size === count ?
        'Ticket ready · ' + ticketNumbers() :
        'Pick ' + count + ' numbers · ' + picks.size + ' selected';
      update();
    }
    refresh();
  }

  function scratch(env) {
    const {body, note, action, begin, settle, rand, sound} = env;
    const table = panel(body, 'ci-ticket');
    const board = panel(table, 'ci-scratch');
    const cells = range(9).map(i => {
      const button = press(board, 'ci-seal', '', () => reveal(i));
      const art = canvas(button, 64, 64, 'ci-gem', 'Jewel');
      const value = node(button, 'span', 'ci-jewel-pay');
      const foil = canvas(button, 108, 86, 'ci-foil', 'Foil');
      foil.canvas.setAttribute('aria-hidden', 'true');
      return {button, art, value, foil};
    });
    let active = false, symbols = [], award = 0, exposed = 0, stroke = null;
    function cover({button, art, value, foil:g}, i) {
      button.disabled = !active;
      button.className = 'ci-seal';
      label(button, 'Reveal square ' + (i + 1));
      value.textContent = '';
      art.clearRect(0,0,64,64);
      g.globalCompositeOperation = 'source-over';
      g.fillStyle = gradient(g, -6, 86, 114, 0, ['#9a572a','#fff3bf','#e8ad5d','#f7d277','#fff7c3','#d4863a']);
      g.fillRect(0,0,108,86);
      for (let x = -84; x < 190; x += 6) {
        path(g, [[x,0],[x+86,86]], '#ffffff4c', 1);
        path(g, [[x,0],[x-86,86]], '#844d2021', 1);
      }
      g.strokeStyle = '#79451b6e';
      g.strokeRect(4,4,100,78);
      g.strokeRect(7,7,94,72);
      for (const r of [26,23]) {
        g.beginPath(); g.arc(54,43,r,0,TAU); g.stroke();
      }
      const star = range(17).map(j => {
        const r = j % 2 ? 6 : (j % 4 ? 13 : 20);
        return [54 + Math.cos(j*TAU/16)*r, 43 + Math.sin(j*TAU/16)*r];
      });
      path(g,star,'#7e4a1aa3',1);
      g.fillStyle = '#a45c2080'; g.fill();
      circle(g,54,43,4,'#fff5bd');
    }
    function print(i) {
      // Draw only a touched square. Unopened prizes have no text in the DOM.
      const {art,value} = cells[i];
      if (value.textContent) return;
      jewel(art, hues[symbols[i]-1]);
      value.textContent = mult(foils[symbols[i]]);
      value.setAttribute('aria-hidden','true');
    }
    function reveal(i, audible = true) {
      const cell = cells[i];
      if (!active || cell.button.disabled) return;
      print(i);
      cell.button.disabled = true;
      cell.button.classList.add('ci-unsealed');
      cell.foil.clearRect(0,0,108,86);
      const amount = mult(foils[symbols[i]]);
      label(cell.button, 'Square ' + (i+1) + ' · ' + amount);
      if (audible) sound('tick');
      note.textContent = ++exposed + ' of 9 uncovered';
      if (exposed !== 9) return;
      stroke = null;
      active = false;
      board.classList.remove('ci-open');
      const result = foils[award];
      if (award) {
        cells.forEach(({button},j) => {
          if (symbols[j] === award) button.classList.add('ci-triple');
        });
      }
      const message = award ? 'Three matching jewels' : 'No matching trio';
      note.textContent = message + ' · ' + mult(result);
      play.textContent = 'Open ticket';
      settle(result, message);
      cells.forEach(({button}) => { button.disabled = true; });
    }
    function start() {
      if (active) {
        cells.forEach((_,i) => reveal(i, false));
        return;
      }
      if (!begin()) return;
      active = true; exposed = 0;
      board.classList.add('ci-open');
      let ticket = rand(1000);
      award = weights.findIndex(weight => (ticket -= weight) < 0);
      // Fill with pairs and (on a losing ticket) one singleton. No accidental triples.
      const other = sample(rand,6).map(i => i+1).filter(i => i !== award);
      const set = award ? [award,award,award] : [other.pop()];
      while (set.length < 9) {
        const item = other.pop();
        set.push(item,item);
      }
      symbols = sample(rand,9).map(i => set[i]);
      cells.forEach(cover);
      play.textContent = 'Reveal all';
      play.disabled = false;
      note.textContent = 'Scratch or tap · Match 3 identical jewels';
    }
    // Pointer rubbing, single taps and keyboard buttons reveal the same result.
    function rub(e) {
      if (!active || !stroke || stroke.id !== e.pointerId) return;
      for (const [i,cell] of cells.entries()) {
        if (cell.button.disabled) continue;
        const r = cell.foil.canvas.getBoundingClientRect();
        const x = (e.clientX-r.left)/r.width, y = (e.clientY-r.top)/r.height;
        if (x < 0 || x > 1 || y < 0 || y > 1) continue;
        print(i);
        const g = cell.foil;
        g.globalCompositeOperation = 'destination-out';
        circle(g,108*x,86*y,18,'#000');
        const zone = Math.floor(x*5) + Math.floor(y*4)*5;
        stroke.areas[i].add(zone);
        stroke.last = i;
        if (stroke.areas[i].size >= 4) reveal(i);
        return;
      }
    }
    board.addEventListener('pointerdown', e => {
      if (!active || !e.isPrimary || e.button !== 0) return;
      stroke = {id:e.pointerId, areas:cells.map(() => new Set()), last:null};
      board.setPointerCapture(e.pointerId); rub(e);
    });
    board.addEventListener('pointermove', rub);
    board.addEventListener('pointerup', e => {
      if (!stroke || e.pointerId !== stroke.id) return;
      if (stroke.last !== null) reveal(stroke.last);
      stroke = null;
    });
    board.addEventListener('pointercancel', () => { stroke = null; });
    cells.forEach(cover);
    const play = action('Open ticket', start, true);
    note.textContent = 'Match 3 identical jewels · Up to 100×';
  }

  function pickThree(env) {
    const {body, controls, note, action, begin, busy, settle, rand, animate, sound} = env;
    const machine = panel(body, 'ci-pick3');
    let mode = 0;
    const drums = range(3).map(i => {
      const drum = panel(machine, 'ci-drum');
      const well = panel(drum, 'ci-well');
      const ball = node(well, 'span', 'ci-ball', '?');
      const slot = panel(drum, 'ci-slot');
      const select = node(slot, 'select', 'ci-digit');
      label(select, 'Your digit ' + (i+1));
      for (const k of range(10)) {
        const item = node(select, 'option', '', k);
        item.value = String(k);
      }
      select.value = String([2,7,4][i]);
      select.addEventListener('change', () => { if (!busy()) ready(); });
      return {ball, select};
    });
    const digits = () => drums.map(({select}) => Number(select.value));
    const permutations = set => [0,1,3,6][new Set(set).size];
    const payout = set => 960 / (mode ? permutations(set) : 1);
    function ready() {
      drums.forEach(({ball}) => {
        ball.className = 'ci-ball'; ball.textContent = '?'; ball.style.transform = '';
      });
      note.textContent = 'Choose 3 digits · ' + (mode ? 'Any order' : 'Exact order') + ' pays ' + mult(payout(digits()));
    }
    options(env, controls, ['Exact','Any order'], i => { mode = i; ready(); });
    action('Quick pick', () => {
      if (busy()) return;
      drums.forEach(({select}) => { select.value = String(rand(10)); });
      ready();
    });
    action('Draw 3', () => {
      if (!begin()) return;
      const pick = digits(), result = range(3).map(() => rand(10));
      const sorted = set => mode ? [...set].sort().join('') : set.join('');
      const match = sorted(pick) === sorted(result);
      const prize = match ? payout(pick) : 0;
      ready();
      note.textContent = 'Drawing · Your ticket ' + pick.join('');
      let landed = 0;
      animate(1630, p => {
        drums.forEach(({ball}, i) => {
          const t = Math.min(1, Math.max(0, p*2 - i*.5));
          const ramp = Math.min(1, t * 1.4);
          const lift = 61 * (1-ramp*ramp) + 11 * Math.abs(Math.sin(Math.PI * t*4)) * (1-t);
          ball.style.transform = 'translateY(-' + lift + '%) rotate(' + ((1-t) * 540) + 'deg)';
          if (t === 1 && i === landed) {
            if (p < 1) sound('deal');
            ball.textContent = result[i];
            ball.classList.add('ci-rolled');
            landed++;
          }
        });
      }, () => {
        if (match) drums.forEach(({ball}) => ball.classList.add('ci-match'));
        const message = 'Draw ' + result.join('') + ' · Ticket ' + pick.join('');
        note.textContent = message + ' · ' + mult(prize);
        settle(prize, message + (mode ? ' · Any order' : ' · Exact order'));
      });
    }, true);
    ready();
  }
})();
