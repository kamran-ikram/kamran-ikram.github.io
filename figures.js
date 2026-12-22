/* The four "try it" figures on the Research page. Simple teaching models, not results. */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, a, p, txt) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; }
  function $(id) { return document.getElementById(id); }
  function paint(i) { i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); }
  function set(e, a) { for (var k in a) e.setAttribute(k, a[k]); }
  var TEAL = '#1B8792', DEEP = '#0B6470', AMBER = '#F0A92B', RED = '#D8432B', GREY = '#CBD6D7', INK = '#12202B', LINE = '#9FAFB2';

  /* 1. Who charges first ------------------------------------------------ */
  (function () {
    var svg = $('fig-ev'); if (!svg) return;
    var soc = [18, 72, 41, 86, 29], FULL = 7, inp = $('ev-power'), say = $('ev-say'), cars = [];
    soc.forEach(function (s, i) {
      var y = 10 + i * 52;
      el('text', { x: 0, y: y + 21 }, svg, 'Car ' + (i + 1));
      el('rect', { x: 62, y: y + 4, width: 150, height: 26, rx: 5, fill: GREY }, svg);
      el('rect', { x: 62, y: y + 4, width: 1.5 * s, height: 26, rx: 5, fill: '#7F9398' }, svg);
      el('rect', { x: 213, y: y + 12, width: 4, height: 10, rx: 1.5, fill: GREY }, svg);
      el('text', { x: 72, y: y + 22, style: 'fill:' + (s > 25 ? '#fff' : INK) + (s > 25 ? '' : ';transform:translateX(' + (1.5 * s) + 'px)') }, svg, s + '%');
      el('rect', { x: 240, y: y + 4, width: 210, height: 26, rx: 5, fill: '#DFE7E6' }, svg);
      cars.push({ bar: el('rect', { x: 240, y: y + 4, width: 0, height: 26, rx: 5, fill: AMBER }, svg), kw: el('text', { x: 462, y: y + 22 }, svg, '') });
    });
    function draw() {
      var left = +inp.value, order = soc.map(function (s, i) { return i; }).sort(function (a, b) { return soc[a] - soc[b]; }), got = [], n = 0;
      order.forEach(function (i) { got[i] = Math.min(FULL, left); left -= got[i]; if (got[i] > 0) n++; });
      cars.forEach(function (c, i) { c.bar.setAttribute('width', 30 * got[i]); c.kw.textContent = got[i] ? got[i] + ' kW' : 'Waits'; c.kw.setAttribute('class', got[i] ? '' : 'dim'); });
      $('ev-out').textContent = inp.value + ' kW'; paint(inp);
      say.textContent = +inp.value === 0 ? 'Nothing to spare right now, so every car waits.' :
        n === 5 && got[3] === FULL ? 'Enough for everyone, so all five cars charge at full speed.' :
        'There is room for ' + inp.value + ' kW without overloading the street. Car ' + (order[0] + 1) + ' has the emptiest battery, so it goes first. ' + (n < 5 ? 'Car ' + (order[4] + 1) + ' is nearly full and can wait.' : 'Car ' + (order[4] + 1) + ' gets what is left.');
    }
    inp.addEventListener('input', draw); draw();
  })();

  /* 2. Neighbours sharing ------------------------------------------------ */
  (function () {
    var svg = $('fig-p2p'); if (!svg) return;
    var inp = $('p2p-time'), say = $('p2p-say'), tabs = [].slice.call(document.querySelectorAll('[data-share]')), on = true;
    var A = { x: 92, y: 206 }, B = { x: 260, y: 206 }, C = { x: 428, y: 206 };
    el('text', { x: 260, y: 20, 'text-anchor': 'middle' }, svg, 'The main grid');
    el('path', { d: 'M20 34 H500', stroke: INK, 'stroke-width': 3, fill: 'none' }, svg);
    function flow(d, tx, ty, anchor) {
      var g = el('g', {}, svg);
      return { g: g, p: el('path', { d: d, fill: 'none', 'stroke-linecap': 'round' }, g), h: el('path', { d: 'M-7 -8 L7 0 L-7 8 Z' }, g), t: el('text', { x: tx, y: ty, 'text-anchor': anchor || 'start' }, g), d: d };
    }
    var fA = flow('M92 42 V136', 104, 92), fB = flow('M260 42 V136', 272, 92), fC = flow('M428 42 V136', 440, 92);
    var ab = flow('M134 204 H218', 176, 190, 'middle'), ac = flow('M92 268 V288 H428 V268', 260, 311, 'middle'), cb = flow('M386 204 H302', 344, 190, 'middle');
    function house(o, name) {
      var g = el('g', { transform: 'translate(' + o.x + ' ' + o.y + ')' }, svg);
      el('path', { d: 'M-34 -18 L0 -52 L34 -18 V30 H-34 Z', fill: '#fff', stroke: '#5E7078', 'stroke-width': 2, 'stroke-linejoin': 'round' }, g);
      o.w = el('path', { d: 'M-20 -10 H-4 V6 H-20 Z M4 -10 H20 V6 H4 Z', fill: '#D5DEDF' }, g);
      el('text', { x: 0, y: 52, 'text-anchor': 'middle' }, g, name);
      return g;
    }
    var ga = house(A, 'You'), gc;
    el('path', { d: 'M4 -52 L38 -18 L31 -14 L-3 -48 Z', fill: DEEP }, ga);
    house(B, 'Next door'); gc = house(C, 'Has a car');
    var car = el('g', { transform: 'translate(12 10)' }, gc);
    el('path', { d: 'M3 15 Q3 9 10 8.5 L16 2.5 Q18 1 21 1 H35 Q38 1 40 3 L46 8.5 L52 10 Q56 11 56 15 V17 Q56 19 54 19 H5 Q3 19 3 17 Z', fill: AMBER, stroke: INK, 'stroke-width': 1.5 }, car);
    el('circle', { cx: 15, cy: 19, r: 4.5, fill: INK }, car); el('circle', { cx: 44, cy: 19, r: 4.5, fill: INK }, car);

    function clock(h) { h = h % 24; var m = Math.round((h % 1) * 60), k = Math.floor(h); return ((k + 11) % 12 + 1) + (m ? ':' + (m < 10 ? '0' : '') + m : '') + (k < 12 ? ' am' : ' pm'); }
    function show(f, kw, color, rev) {
      var v = kw > .05; f.g.style.display = v ? '' : 'none'; if (!v) return;
      f.p.setAttribute('stroke', color); f.p.setAttribute('stroke-width', 2.5 + kw * 1.9); f.h.setAttribute('fill', color);
      var len = f.p.getTotalLength(), at = rev ? .1 : .9, a = f.p.getPointAtLength(len * at), b = f.p.getPointAtLength(len * (at + (rev ? -.02 : .02)));
      if (f === ac) { a = f.p.getPointAtLength(len - 6); b = f.p.getPointAtLength(len); }
      f.h.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ') rotate(' + Math.atan2(b.y - a.y, b.x - a.x) * 180 / Math.PI + ') scale(' + (1 + kw * .09) + ')');
      f.t.textContent = kw.toFixed(1) + ' kW';
    }
    function draw() {
      var h = +inp.value, sun = Math.max(0, Math.sin(Math.PI * (h - 6.5) / 12)) * 5; if (h < 6.5 || h > 18.5) sun = 0;
      var eve = Math.exp(-Math.pow((h - 19) / 2.1, 2)), morn = Math.exp(-Math.pow((h - 7.5) / 1.2, 2));
      var la = .5 + 1.5 * eve + .7 * morn, lb = .7 + 1.7 * eve + .8 * morn, lc = .4 + 1.3 * eve + .5 * morn;
      var spare = Math.max(0, sun - la), needA = Math.max(0, la - sun), needB = lb, needC = lc, toB = 0, toC = 0, back = 0, carKw = 0;
      if (on) {
        if (spare > 0) { toB = Math.min(spare, lb); spare -= toB; needB -= toB; toC = Math.min(spare, lc + 2.3); spare -= toC; needC = Math.max(0, lc - toC); carKw = Math.max(0, toC - lc); }
        if (sun === 0 && h >= 17.5 && h <= 22) { needC = 0; back = Math.min(3, lb); needB = Math.max(0, lb - back); }
      }
      show(ab, toB, TEAL); show(ac, toC, TEAL); show(cb, back, AMBER);
      show(fA, spare > .05 ? spare : needA, spare > .05 ? TEAL : '#7F9398', spare > .05); show(fB, needB, '#7F9398'); show(fC, needC, '#7F9398');
      var lit = h > 17.5 || h < 7; [A, B, C].forEach(function (o) { o.w.setAttribute('fill', lit ? '#F6BE55' : '#D5DEDF'); });
      $('p2p-out').textContent = clock(h); paint(inp); inp.setAttribute('aria-valuetext', clock(h));
      say.textContent = !on ? (spare > .05 ? 'You send ' + spare.toFixed(1) + ' kW back to the main grid for very little money, while your neighbours buy power from that same grid.' : 'The sun is down or weak, so all three homes buy everything from the main grid, just when it is busiest.') :
        toB > .05 ? 'You sell your spare solar straight next door' + (toC > .05 ? (carKw > .3 ? ' and into your other neighbour’s car' : ' and to your other neighbour') : '') + '. ' + (spare > .05 ? 'Only ' + spare.toFixed(1) + ' kW is left over for the main grid.' : 'Nothing is wasted on a long trip.') :
        back > .05 ? 'The sun is gone, so the car filled with midday solar now powers its own home and next door. The main grid gets a quieter evening.' :
        'Not enough sun to share yet, so everyone uses the main grid.';
    }
    tabs.forEach(function (b, i) {
      function pick() { on = b.getAttribute('data-share') === '1'; tabs.forEach(function (o) { var s = o === b; o.setAttribute('aria-checked', s); o.tabIndex = s ? 0 : -1; }); draw(); }
      b.addEventListener('click', pick);
      b.addEventListener('keydown', function (e) { if (/^Arrow/.test(e.key)) { e.preventDefault(); tabs[1 - i].focus(); tabs[1 - i].click(); } });
    });
    inp.addEventListener('input', draw); draw();
  })();

  /* 3. Restart the grid -------------------------------------------------- */
  (function () {
    var svg = $('fig-restart'); if (!svg) return;
    var say = $('restart-say'), box = $('restart-pieces'), on = {};
    var wires = {
      battery: el('path', { d: 'M86 96 V150 H150' }, svg), line: el('path', { d: 'M150 150 H370' }, svg),
      hospital: el('path', { d: 'M200 150 V214' }, svg), solar: el('path', { d: 'M300 150 V96' }, svg), town: el('path', { d: 'M370 150 H430 V204' }, svg)
    };
    Object.keys(wires).forEach(function (k) { set(wires[k], { fill: 'none', 'stroke-width': 5, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }); });
    var parts = {}, names = { battery: [86, 24, 'Big battery'], solar: [300, 24, 'Solar farm'], hospital: [200, 284, 'Hospital'], town: [430, 284, 'Town'] };
    function part(k, x, y, d, extra) { var g = el('g', { transform: 'translate(' + x + ' ' + y + ')' }, svg); parts[k] = { body: el('path', { d: d, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }, g), more: extra ? el('path', { d: extra, fill: 'none', stroke: INK, 'stroke-width': 2 }, g) : null }; }
    part('battery', 86, 66, 'M-42 -28 H34 V-12 H42 V12 H34 V28 H-42 Z', 'M-22 -28 V28 M-2 -28 V28 M17 -28 V28');
    part('solar', 300, 66, 'M-36 -26 H36 L46 26 H-46 Z', 'M-41 0 H41 M-13 -26 L-16 26 M13 -26 L16 26');
    part('hospital', 200, 240, 'M-30 -26 H30 V26 H-30 Z', 'M0 -16 V8 M-12 -4 H12');
    part('town', 430, 238, 'M-54 28 V-2 L-36 -18 L-18 -2 V-30 H14 V4 L32 -12 L52 4 V28 Z', 'M-10 -20 h6 M2 -20 h6 M-10 -8 h6 M2 -8 h6 M-10 4 h6 M2 4 h6 M-36 28 V12 M32 28 V14');
    for (var k in names) el('text', { x: names[k][0], y: names[k][1], 'text-anchor': 'middle' }, svg, names[k][2]);
    el('text', { x: 312, y: 140, 'class': 'dim' }, svg, 'Power line');

    var rules = {
      battery: { ok: 'The battery wakes up on its own. Its electronics create a steady 50 Hz rhythm that everything else can follow. Engineers call this grid-forming.' },
      line: { need: ['battery'], no: 'There is nothing to send down the line yet. Something has to start on its own first.', ok: 'The line is live. Now there is a path, but the battery can only carry a small load by itself.' },
      hospital: { need: ['line'], no: 'The hospital has no live line to connect to yet.', ok: 'The hospital has power. It is small enough for the battery to carry, and it gives the next generator somewhere to send power.' },
      solar: { need: ['line', 'hospital'], no: function () { return !on.line ? 'The solar farm can’t start. Its electronics only follow a rhythm that already exists, and the grid is silent. Engineers call this grid-following.' : 'Almost. If solar starts now, there is nobody to use its power. Connect something small first.'; }, ok: 'The solar farm hears the battery’s rhythm and joins in. Now there is enough power for something bigger.' },
      town: { need: ['solar'], no: function () { return !on.line ? 'The town has no live line to connect to yet.' : 'Too big, too soon. The battery alone would be dragged down and everything would go dark again. Find more power first.'; }, ok: 'The grid is back, and no coal or gas generator was needed. Whether this works on a real network, and where it breaks, is what I studied.' }
    };
    var btns = {};
    function draw() {
      for (var k in wires) wires[k].setAttribute('stroke', on[k] ? TEAL : LINE);
      ['battery', 'solar'].forEach(function (k) { parts[k].body.setAttribute('fill', on[k] ? '#8FCBCF' : '#E3E9E9'); });
      ['hospital', 'town'].forEach(function (k) { parts[k].body.setAttribute('fill', on[k] ? '#F9C966' : '#C2CDCF'); });
      for (k in btns) btns[k].setAttribute('aria-pressed', !!on[k]);
    }
    box.querySelectorAll('[data-piece]').forEach(function (b) {
      var k = b.getAttribute('data-piece'); btns[k] = b;
      b.addEventListener('click', function () {
        if (on[k]) return;
        var r = rules[k], miss = (r.need || []).some(function (n) { return !on[n]; });
        b.classList.remove('no');
        if (miss) { say.textContent = typeof r.no === 'function' ? r.no() : r.no; say.className = 'say bad'; void b.offsetWidth; b.classList.add('no'); setTimeout(function () { b.classList.remove('no'); }, 900); return; }
        on[k] = true; say.textContent = r.ok; say.className = 'say'; draw();
      });
    });
    $('restart-again').addEventListener('click', function () { on = {}; say.className = 'say'; say.textContent = 'Everything is dark. You are the operator. Which piece do you switch on first?'; draw(); });
    draw();
  })();

  /* 4. Useful power and power that just sloshes ------------------------------ */
  (function () {
    var svg = $('fig-power'); if (!svg) return;
    var inp = $('phase'), say = $('phase-say'), W = 520, MID = 78, PM = 214;
    el('path', { d: 'M0 ' + MID + ' H' + W, stroke: LINE }, svg);
    var up = el('path', { fill: TEAL, 'fill-opacity': .85 }, svg), dn = el('path', { fill: RED, 'fill-opacity': .85 }, svg);
    el('path', { d: 'M0 ' + PM + ' H' + W, stroke: INK, 'stroke-width': 1.5 }, svg);
    var v = el('path', { fill: 'none', stroke: INK, 'stroke-width': 3 }, svg), i = el('path', { fill: 'none', stroke: AMBER, 'stroke-width': 3 }, svg);
    el('text', { x: 0, y: 10 }, svg, 'Voltage'); el('text', { x: 98, y: 10, style: 'fill:#8A5A00' }, svg, 'Current');
    el('text', { x: 0, y: 160 }, svg, 'Power');
    function wave(f, amp, mid) { var d = ''; for (var x = 0; x <= W; x += 4) d += (x ? 'L' : 'M') + x + ' ' + (mid - amp * f(x / W * 4 * Math.PI)).toFixed(1); return d; }
    v.setAttribute('d', wave(Math.sin, 50, MID));
    function draw() {
      var deg = +inp.value, a = deg * Math.PI / 180;
      i.setAttribute('d', wave(function (x) { return Math.sin(x - a); }, 36, MID));
      var pos = 'M0 ' + PM, neg = pos;
      for (var x = 0; x <= W; x += 4) { var p = Math.sin(x / W * 4 * Math.PI) * Math.sin(x / W * 4 * Math.PI - a) * 46; pos += 'L' + x + ' ' + (PM - Math.max(0, p)).toFixed(1); neg += 'L' + x + ' ' + (PM - Math.min(0, p)).toFixed(1); }
      up.setAttribute('d', pos + 'L' + W + ' ' + PM + 'Z'); dn.setAttribute('d', neg + 'L' + W + ' ' + PM + 'Z');
      var real = Math.round(Math.cos(a) * 100), re = Math.round(Math.sin(a) * 100);
      $('phase-out').textContent = deg + '°'; paint(inp);
      say.textContent = deg === 0 ? 'Voltage and current rise and fall together. All of the power does useful work.' :
        deg === 90 ? 'Fully out of step. The wires are busy, but no useful work gets done at all.' :
        'The current lags behind. Useful power falls to ' + real + '%, while reactive power, which only sloshes back and forth (red), climbs to ' + re + '%. The wires carry both, so you need to measure both.';
    }
    inp.addEventListener('input', draw); draw();
  })();
})();
