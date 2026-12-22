/* Publications: search, filter and copy a citation. Everything stays visible if this doesn't run. */
(function () {
  var items = [].slice.call(document.querySelectorAll('#list .papers > li')), years = [].slice.call(document.querySelectorAll('.year'));
  var box = document.getElementById('find'), found = document.getElementById('found'), none = document.getElementById('nothing');
  var chips = [].slice.call(document.querySelectorAll('.filters button')), kind = 'all';
  function run() {
    var words = box.value.toLowerCase().trim().split(/\s+/).filter(Boolean), n = 0;
    items.forEach(function (li) {
      var text = li.textContent.toLowerCase() + ' ' + (li.getAttribute('data-words') || '');
      var ok = (kind === 'all' || li.getAttribute('data-kind').split(' ').indexOf(kind) > -1) && words.every(function (w) { return text.indexOf(w) > -1; });
      li.hidden = !ok; if (ok) n++;
    });
    years.forEach(function (y) { y.hidden = !y.querySelector('.papers > li:not([hidden])'); });
    none.hidden = n > 0;
    found.textContent = n === items.length ? 'Showing all ' + n : 'Showing ' + n + ' of ' + items.length;
  }
  chips.forEach(function (b) { b.addEventListener('click', function () { kind = b.getAttribute('data-kind'); chips.forEach(function (o) { o.setAttribute('aria-pressed', o === b); }); run(); }); });
  box.addEventListener('input', run);
  document.getElementById('clear').addEventListener('click', function () { box.value = ''; chips[0].click(); box.focus(); });
  document.querySelector('.finder').hidden = false; run();

  var bibs = null;
  function load() {
    return bibs ? Promise.resolve(bibs) : fetch('publications.bib').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      bibs = {}; t.split(/\n(?=@)/).forEach(function (e) { var m = /^@\w+\{([^,]+),/.exec(e.trim()); if (m) bibs[m[1]] = e.trim(); }); return bibs;
    });
  }
  document.querySelectorAll('[data-cite]').forEach(function (b) {
    b.addEventListener('pointerenter', function () { load().catch(function () {}); }, { once: true });
    b.addEventListener('click', function () {
      load().then(function (all) {
        var text = all[b.getAttribute('data-cite')];
        function shown() { var box = b.parentNode.nextElementSibling; if (!box) { box = document.createElement('pre'); box.className = 'bib'; box.textContent = text; b.parentNode.after(box); } b.textContent = 'Copy it from below'; }
        if (!navigator.clipboard) return shown();
        return navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied'; b.classList.add('done'); setTimeout(function () { b.textContent = 'Copy citation'; b.classList.remove('done'); }, 1800); }, shown);
      }).catch(function () { location.href = 'publications.bib'; });
    });
  });
})();
