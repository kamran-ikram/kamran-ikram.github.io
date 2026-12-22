/* The street on the home page.
   A small, honest model: 12 homes on one line, one transformer, 7 kW chargers.
   It works out the load and the voltage every 15 minutes from noon to noon. */
(function () {
  'use strict';
  var root = document.getElementById('street');
  if (!root) return;

  /* ---------- the model ---------- */
  var T = 96, HOMES = 12, LIMIT = 50, VLOW = 216, V0 = 240, K = 0.64;
  var FULL = 7, GIVE = 5, CAP = 40, READY = 0.9, DEPART = 76;       // DEPART = 7 am
  var YMAX = 118;

  // evening-heavy household load for the whole street, in kW (hour, kW)
  var SHAPE = [[12, 9.5], [14, 9], [16, 12], [17.5, 21], [18.5, 26], [19.5, 27], [21, 22], [22.5, 15], [24, 10], [26, 7], [28, 6.5], [29.5, 8], [31, 15], [32, 17], [33.5, 13], [36, 9.5]];
  function shape(h) {
    for (var i = 1; i < SHAPE.length; i++) if (h <= SHAPE[i][0]) {
      var a = SHAPE[i - 1], b = SHAPE[i], f = (h - a[0]) / (b[0] - a[0]);
      f = (1 - Math.cos(Math.PI * f)) / 2;
      return a[1] + (b[1] - a[1]) * f;
    }
    return SHAPE[0][1];
  }
  var WEIGHT = [1.1, .8, 1.2, .9, 1, 1.25, .75, 1.05, .95, 1.15, .85, 1];
  var base = [], t, i;
  for (t = 0; t < T; t++) base.push(shape(12 + t / 4));

  // who owns a car, in the order the slider adds them, and what each car needs
  var ORDER = [10, 3, 7, 1, 9, 5, 11, 0, 6, 2, 8, 4];
  var ARRIVE = [17.75, 17.25, 18, 18.25, 17.5, 18.5, 17.5, 18, 19, 17.75, 18.25, 18.75];
  var START = [.42, .68, .30, .72, .55, .35, .75, .48, .26, .60, .38, .52];

  function level(lo, hi, ok) {                    // smallest level that still works
    if (!ok(hi)) return hi;
    for (var n = 0; n < 22; n++) { var m = (lo + hi) / 2; if (ok(m)) hi = m; else lo = m; }
    return hi;
  }
  function share(want, cap, total) {              // split a total by weight, nobody over their cap
    var out = want.map(function () { return 0; }), open = want.map(function (w) { return w > 0; });
    for (var pass = 0; pass < 5 && total > 1e-6; pass++) {
      var sum = 0, used = 0;
      want.forEach(function (w, k) { if (open[k]) sum += w; });
      if (sum <= 0) break;
      want.forEach(function (w, k) {
        if (!open[k]) return;
        var add = Math.min(cap[k] - out[k], total * w / sum);
        out[k] += add; used += add;
        if (out[k] >= cap[k] - 1e-6) open[k] = false;
      });
      total -= used;
    }
    return out;
  }

  function charge(cars, mode, L, dis) {
    // returns kW for each car at each step; dis = power already given back
    var soc = cars.map(function (c) { return c.start; });
    var p = cars.map(function () { return new Float64Array(T); });
    for (var t = 0; t < T; t++) {
      var giving = dis ? dis.sum[t] > 0.05 : false;
      if (dis) cars.forEach(function (c, k) { soc[k] -= dis.p[k][t] * .25 / .95 / CAP; });
      var here = cars.map(function (c, k) { return t >= c.at && t < DEPART && soc[k] < READY - 1e-4; });
      var cap = cars.map(function (c, k) { return here[k] ? Math.min(FULL, (READY - soc[k]) * CAP / .25) : 0; });
      var got;
      if (mode === 0) got = cap;
      else if (giving) got = cap.map(function () { return 0; });
      else {
        var room = Math.max(0, L - base[t]);
        got = share(cars.map(function (c, k) { return here[k] ? Math.pow(READY - soc[k], 1.6) + 1e-4 : 0; }), cap, room);
      }
      got.forEach(function (g, k) { p[k][t] = g; soc[k] += g * .25 / CAP; });
    }
    return { p: p, ready: soc.every(function (s) { return s > READY - .012; }) };
  }

  function giveBack(cars, C) {
    var left = cars.map(function (c) { return Math.max(0, Math.min(8, (c.start - .35) * CAP)); });
    var p = cars.map(function () { return new Float64Array(T); }), sum = new Float64Array(T), ok = true;
    for (var t = 0; t < 40; t++) {
      var need = Math.max(0, base[t] - C);
      if (need < .02) continue;
      var got = share(left.map(function (l, k) { return t >= cars[k].at ? l : 0; }), left.map(function (l) { return Math.min(GIVE, l / .25); }), need);
      got.forEach(function (g, k) { p[k][t] = g; left[k] -= g * .25; sum[t] += g; });
      if (sum[t] < need - .05) ok = false;
    }
    return { p: p, sum: sum, ok: ok };
  }

  function solve(n, mode) {
    var cars = ORDER.slice(0, n).map(function (h) { return { home: h, at: Math.round((ARRIVE[h] - 12) * 4), start: START[h] }; });
    var dis = null, L = 0, run;
    if (mode === 2 && n) {
      // lean on the cars as hard as possible from 6 to 10 pm, without letting the overnight refill climb much past the usual peak
      var best = 1e9, top = Math.max.apply(null, base);
      var roof = Math.max(top, level(0, 140, function (L) { return charge(cars, 1, L).ready; })) + 3;
      for (var C = 8; C <= top + .5; C += .5) {
        var d = giveBack(cars, C), l = level(0, 140, function (L) { return charge(cars, 1, L, d).ready; });
        var eve = 0; for (var t = 24; t < 40; t++) eve = Math.max(eve, base[t] - d.sum[t]);
        if (l <= roof && eve < best - .05) { best = eve; dis = d; L = l; }
      }
      run = charge(cars, 1, L, dis);
    } else if (mode === 1 && n) {
      L = level(0, 140, function (L) { return charge(cars, 1, L).ready; });
      run = charge(cars, 1, L);
    } else run = charge(cars, 0, 0);

    var r = { n: n, mode: mode, cars: cars, home: new Float64Array(T), back: new Float64Array(T), car: new Float64Array(T), p: [], soc: [] };
    for (var t = 0; t < T; t++) { r.home[t] = base[t]; if (dis) { r.back[t] = dis.sum[t]; r.home[t] -= dis.sum[t]; } }
    cars.forEach(function (c, k) {
      var pk = new Float64Array(T), sk = new Float64Array(T + 1), s = c.start;
      for (var t = 0; t < T; t++) {
        sk[t] = s;
        var g = dis ? dis.p[k][t] : 0;
        pk[t] = run.p[k][t] - g; r.car[t] += run.p[k][t];
        s += run.p[k][t] * .25 / CAP - g * .25 / .95 / CAP;
      }
      sk[T] = s; r.p.push(pk); r.soc.push(sk);
    });
    r.dinner = r.home[30] + r.car[30];                                  // 7:30 pm
    r.peak = 0; r.over = 0; r.vmin = 999;
    for (t = 0; t < T; t++) {
      var tot = r.home[t] + r.car[t];
      if (tot > r.peak) { r.peak = tot; r.at = t; }
      if (tot > LIMIT + .01) r.over += .25;
      r.vmin = Math.min(r.vmin, volts(r, t)[HOMES - 1]);
    }
    r.ready = cars.filter(function (c, k) { return r.soc[k][DEPART] > READY - .02; }).length;
    return r;
  }

  function volts(r, t) {
    // every home pulls the voltage down along the shared part of the line
    var P = [], j, h, out = [];
    for (h = 0; h < HOMES; h++) P.push(base[t] * WEIGHT[h] / HOMES);
    r.cars.forEach(function (c, k) { P[c.home] += r.p[k][t]; });
    for (j = 0; j < HOMES; j++) {
      var drop = 0;
      for (h = 0; h < HOMES; h++) drop += P[h] * Math.min(h + 1, j + 1) / HOMES;
      out.push(V0 - K * drop);
    }
    return out;
  }

  /* ---------- the drawing ---------- */
  var NS = 'http://www.w3.org/2000/svg';
  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function $(id) { return document.getElementById(id); }

  var sky = $('sky'), row = $('row'), range = $('cars'), clock = $('clock'), playBtn = $('play');
  var tabs = [].slice.call(root.querySelectorAll('[data-mode]'));
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, RW = 0, RH = 0, now = 29, mode = 0, cars = 10;   // 29 = 7:15 pm
  var shown = null, goal = null, from = null, anim = 0, playing = 0;

  var g = {};
  (function build() {
    var defs = el('defs', {}, sky);
    var grad = el('linearGradient', { id: 'dusk', x1: 0, x2: 1, y1: 0, y2: 0 }, defs);
    [[0, '#D9ECF2'], [.17, '#E7EBE4'], [.235, '#F6CF9B'], [.275, '#E58F6B'], [.325, '#7A5A7C'], [.39, '#283A5C'], [.5, '#14233A'], [.66, '#182A45'], [.735, '#5C5679'], [.775, '#E09A7C'], [.815, '#F7D9AE'], [.88, '#E9EEEA'], [1, '#D9ECF2']]
      .forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, grad); });
    var lim = el('linearGradient', { id: 'limline', gradientUnits: 'userSpaceOnUse', x1: 0, y1: 0, y2: 0 }, defs);
    [[0, '#12202B'], [.27, '#12202B'], [.33, '#fff'], [.74, '#fff'], [.79, '#12202B'], [1, '#12202B']].forEach(function (s) { el('stop', { offset: s[0], 'stop-color': s[1] }, lim); });
    g.lim = lim;
    var clip = el('clipPath', { id: 'above' }, defs); g.above = el('rect', { x: 0, y: 0 }, clip);
    var hatch = el('pattern', { id: 'lent', width: 7, height: 7, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('rect', { width: 7, height: 7, fill: '#F9D48C' }, hatch); el('rect', { width: 2.5, height: 7, fill: '#F0A92B' }, hatch);
    g.bg = el('rect', { fill: 'url(#dusk)' }, sky);
    g.stars = el('g', { fill: '#fff' }, sky);
    g.home = el('path', { 'class': 'a-home' }, sky);
    g.car = el('path', { 'class': 'a-car' }, sky);
    g.back = el('path', { fill: 'url(#lent)' }, sky);
    g.hot = el('path', { 'class': 'a-hot', 'clip-path': 'url(#above)' }, sky);
    g.line = el('line', { 'class': 'a-limit', stroke: 'url(#limline)' }, sky);
    g.lineText = el('text', { 'class': 'on-day' }, sky); g.lineText.textContent = 'Transformer limit, 50 kW';
    g.homeText = el('text', { 'class': 'on-area' }, sky); g.homeText.textContent = 'Homes';
    g.carText = el('text', { 'class': 'on-car', 'text-anchor': 'middle' }, sky);
    g.lentText = el('text', { 'class': 'on-car', 'text-anchor': 'middle' }, sky); g.lentText.textContent = 'From cars';
    g.ph = el('g', { 'class': 'playhead' }, sky);
    g.phl = el('line', { y1: 0 }, g.ph); g.phk = el('circle', { r: 9 }, g.ph);
  })();

  function X(t) { return t / T * W; }
  function Y(kw) { return H - kw / YMAX * (H - 14); }
  function area(lo, hi) {
    var d = 'M0 ' + Y(hi[0]).toFixed(1), t;
    for (t = 1; t <= T; t++) d += 'L' + X(t).toFixed(1) + ' ' + Y(hi[t % T]).toFixed(1);
    for (t = T; t >= 0; t--) d += 'L' + X(t).toFixed(1) + ' ' + Y(lo[t % T]).toFixed(1);
    return d + 'Z';
  }
  function add(a, b) { var o = new Float64Array(T); for (var t = 0; t < T; t++) o[t] = a[t] + b[t]; return o; }
  var ZERO = new Float64Array(T);

  function size() {
    W = sky.clientWidth; H = sky.clientHeight; RW = row.clientWidth; RH = row.clientHeight;
    sky.setAttribute('viewBox', '0 0 ' + W + ' ' + H); row.setAttribute('viewBox', '0 0 ' + RW + ' ' + RH);
    g.bg.setAttribute('width', W); g.bg.setAttribute('height', H);
    g.lim.setAttribute('x2', W);
    g.above.setAttribute('width', W); g.above.setAttribute('height', Y(LIMIT));
    ['y1', 'y2'].forEach(function (k) { g.line.setAttribute(k, Y(LIMIT)); });
    g.line.setAttribute('x1', 0); g.line.setAttribute('x2', W);
    var pad = Math.max(16, (W - RW) / 2), narrow = W < 700;
    g.lineText.textContent = narrow ? '50 kW limit' : 'Transformer limit, 50 kW';
    g.lineText.setAttribute('x', narrow ? W - 16 : pad); g.lineText.setAttribute('text-anchor', narrow ? 'end' : 'start'); g.lineText.setAttribute('y', Y(LIMIT) - 9);
    g.homeAt = narrow ? 37 : 34; g.homeText.setAttribute('x', X(g.homeAt)); g.homeText.setAttribute('text-anchor', 'middle');
    g.phl.setAttribute('y2', H);
    g.stars.textContent = '';
    for (var s = 0; s < Math.min(46, W / 14); s++) {
      var a = (s * 0.61803) % 1, b = (s * 0.41421) % 1;
      el('circle', { cx: (W * (.39 + a * .32)).toFixed(1), cy: (6 + b * H * .52).toFixed(1), r: (0.6 + (s % 3) * .35), opacity: (.35 + (s % 4) * .15) }, g.stars);
    }
    buildRow();
  }

  function drawSky(f) {
    var top = add(f.home, f.car);
    g.home.setAttribute('d', area(ZERO, f.home));
    g.car.setAttribute('d', area(f.home, top));
    g.back.setAttribute('d', area(f.home, add(f.home, f.back)));
    g.hot.setAttribute('d', area(ZERO, top));
    g.homeText.setAttribute('y', Y(Math.min(9, f.home[g.homeAt] / 2)) + 5);
    // name the cars where there is room: under the limit in the evening, or in the night valley
    var at = goal.mode ? 58 : 25, low = f.home[at], high = Math.min(low + f.car[at], LIMIT);
    g.lentText.style.opacity = W > 900 && f.back[33] / YMAX * H > 20 ? 1 : 0;
    g.lentText.setAttribute('x', X(33.2)); g.lentText.setAttribute('y', Y(f.home[33] + f.back[33] / 2) + 5);
    g.carText.style.opacity = (high - low) / YMAX * H > 22 ? 1 : 0;
    g.carText.textContent = 'Cars';
    g.carText.setAttribute('x', X(at)); g.carText.setAttribute('y', Y((low + high) / 2) + 5);
  }

  /* the street itself: homes hang off one line, and the line sags as the voltage drops */
  var slots = [], wire, wireLow, poleTop, vtext;
  function buildRow() {
    row.textContent = ''; slots = [];
    var small = RW < 620, x0 = small ? 26 : 62, sw = (RW - x0) / HOMES, ground = RH - (small ? 30 : 38);
    var hs = Math.min(sw * .74, 54), cw = Math.min(sw * .92, 58);
    var y = function (v) { return 12 + (V0 - v) / (V0 - 203) * (ground - hs - 26); };
    row.yv = y;
    el('line', { 'class': 'r-low', x1: x0, x2: RW, y1: y(VLOW), y2: y(VLOW) }, row);
    
    el('line', { 'class': 'r-ground', x1: 0, x2: RW, y1: ground, y2: ground }, row);
    // the pole and its transformer
    var px = small ? 10 : 22;
    el('line', { 'class': 'r-pole', x1: px, x2: px, y1: 6, y2: ground }, row);
    g.tx = el('rect', { 'class': 'r-tx', x: px - (small ? 7 : 11), y: 16, width: small ? 14 : 22, height: small ? 22 : 30, rx: 3 }, row);
    for (var h = 0; h < HOMES; h++) {
      var cx = x0 + sw * (h + .5), s = { cx: cx };
      s.drop = el('line', { 'class': 'r-drop', x1: cx, x2: cx, y2: ground - hs * .8 }, row);
      var hg = el('g', { transform: 'translate(' + cx + ' ' + ground + ') scale(' + hs / 50 + ')' }, row);
      s.house = el('path', { 'class': 'r-house', d: 'M-25 -24 L0 -44 L25 -24 V0 H-25 Z' }, hg);
      s.win = el('path', { 'class': 'r-win', d: 'M-14 -20 H-3 V-9 H-14 Z M3 -20 H14 V-9 H3 Z' }, hg);
      var cg = el('g', { transform: 'translate(' + (cx - cw / 2) + ' ' + (ground + 7) + ') scale(' + cw / 58 + ')' }, row);
      var body = 'M3 15 Q3 9 10 8.5 L16 2.5 Q18 1 21 1 H35 Q38 1 40 3 L46 8.5 L52 10 Q56 11 56 15 V17 Q56 19 54 19 H5 Q3 19 3 17 Z';
      var id = 'c' + h, cp = el('clipPath', { id: id }, row); el('path', { d: body }, cp);
      el('path', { 'class': 'r-car', d: body }, cg);
      s.fill = el('rect', { 'class': 'r-soc', x: 0, y: 0, height: 22, 'clip-path': 'url(#' + id + ')' }, cg);
      el('circle', { 'class': 'r-wheel', cx: 15, cy: 19, r: 4.5 }, cg); el('circle', { 'class': 'r-wheel', cx: 44, cy: 19, r: 4.5 }, cg);
      s.car = cg; slots.push(s);
    }
    wire = el('path', { 'class': 'r-wire' }, row);
    wireLow = el('path', { 'class': 'r-wire low' }, row);
    var tx = el('text', { 'class': 'r-lowtext', x: x0 + 2, y: y(VLOW) + 17 }, row); tx.textContent = small ? '216 V, lowest allowed' : '216 V, the lowest voltage allowed';
    row.x0 = px;
  }

  function drawRow(t) {
    var r = goal, v = volts(r, t), y = row.yv, d = 'M' + row.x0 + ' ' + y(V0), low = '', hour = 12 + t / 4;
    var evening = hour > 17.25 && hour < 23.25 || hour > 29.75 && hour < 31.5;
    slots.forEach(function (s, h) {
      var yy = y(v[h]).toFixed(1); d += 'L' + s.cx.toFixed(1) + ' ' + yy;
      s.drop.setAttribute('y1', yy);
      var bad = v[h] < VLOW;
      if (bad) low += (low ? 'L' : 'M' + (h ? slots[h - 1].cx + ' ' + y(v[h - 1]).toFixed(1) + 'L' : '')) + s.cx.toFixed(1) + ' ' + yy;
      s.win.setAttribute('class', 'r-win' + (bad ? ' bad' : evening ? ' lit' : ''));
      var k = -1; for (var c = 0; c < r.cars.length; c++) if (r.cars[c].home === h) k = c;
      var here = k >= 0 && t >= r.cars[k].at && t < DEPART;
      s.car.style.opacity = here ? 1 : 0;
      if (here) {
        var p = r.p[k][t], full = r.soc[k][t] > READY - .02;
        s.fill.setAttribute('width', (3 + 53 * r.soc[k][t]).toFixed(1));
        s.fill.setAttribute('class', 'r-soc ' + (p < -.05 ? 'give' : full ? 'full' : p > .05 ? 'on' : 'wait'));
      }
    });
    wire.setAttribute('d', d); wireLow.setAttribute('d', low || 'M0 0');
    var tot = r.home[t] + r.car[t];
    g.tx.setAttribute('class', 'r-tx' + (tot > LIMIT ? ' hot' : ''));
    var x = X(t + .5);
    g.phl.setAttribute('x1', x); g.phl.setAttribute('x2', x); g.phk.setAttribute('cx', x); g.phk.setAttribute('cy', Y(tot));
    $('at-time').textContent = clockText(t);
    $('at-load').textContent = Math.round(tot) + ' kW';
    $('at-load').className = tot > LIMIT ? 'bad' : '';
    $('at-volt').textContent = Math.round(v[HOMES - 1]) + ' V';
    $('at-volt').className = v[HOMES - 1] < VLOW ? 'bad' : '';
    clock.value = t; clock.setAttribute('aria-valuetext', clockText(t));
    paint(clock);
  }
  function clockText(t) {
    var m = (12 * 60 + t * 15) % 1440, h = Math.floor(m / 60), mm = m % 60;
    return ((h + 11) % 12 + 1) + ':' + (mm < 10 ? '0' : '') + mm + (h < 12 ? ' am' : ' pm');
  }
  function paint(inp) { inp.style.setProperty('--p', ((inp.value - inp.min) / (inp.max - inp.min) * 100) + '%'); }

  function hours(h) {
    var w = Math.floor(h), m = Math.round((h - w) * 60), s = [];
    if (w) s.push(w + (w === 1 ? ' hour' : ' hours')); if (m) s.push(m + ' minutes');
    return s.join(' ');
  }
  var alone = Math.round(Math.max.apply(null, base));
  function words() {
    var r = goal, peak = Math.round(r.peak), v = Math.round(r.vmin), s;
    if (!cars) s = 'With no electric cars, this street peaks at ' + alone + ' kW around dinner time. Add some cars and see what changes.';
    else if (mode === 0) {
      if (r.over) s = 'The transformer runs over its limit for ' + hours(r.over) + (v < VLOW ? ', and the voltage at the last house falls to ' + v + ' V. The lowest allowed is 216 V.' : '. The voltage at the last house drops to ' + v + ' V.');
      else s = 'This street can handle ' + (cars === 1 ? 'one car' : cars + ' cars') + ' charging at the same time. Add more and watch what happens.';
    } else if (mode === 1) s = 'Same cars, same street. The emptiest batteries charge first and the rest wait for the quiet hours. ' + (peak <= alone ? (cars === 1 ? 'The car adds' : 'All ' + cars + ' cars together add') + ' nothing to the street’s usual peak of ' + alone + ' kW. ' : 'The load never goes above ' + peak + ' kW. ') + (cars === 1 ? 'It is' : 'Every car is') + ' still ready by 7 am.';
    else s = 'Cars with charge to spare power the homes at dinner time, then refill overnight. At 7:30 pm the street needs only ' + Math.round(r.dinner) + ' kW from the grid. With no electric cars at all, it would need ' + alone + ' kW.';
    $('verdict').textContent = s;
    $('verdict').className = 'verdict' + (mode === 0 && r.over ? ' bad' : '');
    $('cars-out').textContent = cars === 1 ? '1 car' : cars + ' cars';
    sky.setAttribute('aria-label', 'Chart of the street\'s electricity use from noon to noon. ' + s);
  }

  function update(quick) {
    from = shown; goal = solve(cars, mode); words(); drawRow(now);
    cancelAnimationFrame(anim);
    if (!from || quick || still) { shown = goal; drawSky(goal); return; }
    var start = performance.now(), dur = 850;
    (function tick(tm) {
      var f = Math.min(1, Math.max(0, (tm - start) / dur)); f = 1 - Math.pow(1 - f, 4);
      var mix = {}; ['home', 'back', 'car'].forEach(function (k) {
        var o = new Float64Array(T); for (var t = 0; t < T; t++) o[t] = from[k][t] + (goal[k][t] - from[k][t]) * f; mix[k] = o;
      });
      shown = f < 1 ? mix : goal; drawSky(shown);
      if (f < 1) anim = requestAnimationFrame(tick);
    })(start);
  }

  function setMode(m, focus) {
    mode = m;
    tabs.forEach(function (b, k) { var on = k === m; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; if (on && focus) b.focus(); });
    update();
  }

  /* ---------- hands on ---------- */
  var touched = false;
  function hand() { touched = true; }
  tabs.forEach(function (b, k) {
    b.addEventListener('click', function () { hand(); setMode(k); });
    b.addEventListener('keydown', function (e) {
      var d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (d) { e.preventDefault(); hand(); setMode((k + d + 3) % 3, true); }
    });
  });
  range.addEventListener('input', function () { hand(); cars = +range.value; paint(range); update(true); });
  clock.addEventListener('input', function () { hand(); stop(); now = +clock.value; drawRow(now); });

  function seek(e) { var b = sky.getBoundingClientRect(); now = Math.max(0, Math.min(T - 1, Math.floor((e.clientX - b.left) / b.width * T))); drawRow(now); }
  sky.addEventListener('pointerdown', function (e) { hand(); stop(); seek(e); try { sky.setPointerCapture(e.pointerId); } catch (x) {} sky.drag = true; });
  sky.addEventListener('pointermove', function (e) { if (sky.drag) seek(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { sky.addEventListener(n, function () { sky.drag = false; }); });

  function stop() { cancelAnimationFrame(playing); playing = 0; playBtn.textContent = 'Play the night'; }
  playBtn.addEventListener('click', function () {
    hand();
    if (playing) { stop(); return; }
    var a = now >= 75 || now < 16 ? 18 : now, b = 77, t0 = null, per = 130;
    playBtn.textContent = 'Pause';
    playing = requestAnimationFrame(function run(tm) {
      if (t0 === null) t0 = tm;
      var t = Math.min(b, a + Math.floor((tm - t0) / per));
      if (t !== now) { now = t; drawRow(now); }
      if (t >= b) { stop(); return; }
      playing = requestAnimationFrame(run);
    });
  });

  /* ---------- go ---------- */
  range.value = cars; paint(range);
  goal = solve(cars, mode); shown = goal;
  size(); update(true);
  var last = W;
  if ('ResizeObserver' in window) new ResizeObserver(function () { if (sky.clientWidth !== last || row.clientWidth !== RW) { last = sky.clientWidth; size(); drawSky(shown); drawRow(now); } }).observe(root);
  root.classList.add('ready');

  // The story in two beats, once: first the problem, then the fix. Any touch cancels it.
  if (!still && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      io.disconnect();
      setTimeout(function () { if (!touched && mode === 0) setMode(1); }, 4200);
    }, { threshold: .7 });
    io.observe(sky);
  }
  window.__street = { solve: solve };
})();
