/* Publications: the BibTeX links copy a citation. */
(function () {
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
        var text = all[b.getAttribute('data-cite')], home = b.closest('div');
        function show() { if (!home.querySelector('.bib')) { var box = document.createElement('pre'); box.className = 'bib'; box.textContent = text; home.appendChild(box); } }
        if (!navigator.clipboard) return show();
        return navigator.clipboard.writeText(text).then(function () { b.textContent = 'Copied'; setTimeout(function () { b.textContent = 'BibTeX'; }, 1800); }, show);
      }).catch(function () { location.href = 'publications.bib'; });
    });
  });
})();
