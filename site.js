/* Shared by every page: copy the email address, and tell iPhones that taps should look pressed. */
(function () {
  document.addEventListener('touchstart', function () {}, { passive: true });
  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var mail = b.getAttribute('data-copy');
      function said(t) { b.textContent = t; setTimeout(function () { b.textContent = 'Copy address'; }, 2000); }
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mail).then(function () { said('Copied'); }, function () { said('Press and hold the address'); });
      else said('Press and hold the address');
    });
  });
})();
