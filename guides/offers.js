/* theaotp.com/guides/offers.js: what the offers on a guide need. Made from products/in-guides/site/offers.js in content-intelligence.
   1. Tell the site's own counter (/f.js) when an offer has really been on screen, so a press can be measured against people who saw it.
   2. Play the small silent films while they're on screen. The stills are there from the start, and they stay with reduced motion, data saving or a weak signal. */
(function () {
  if (window.aotpOffers || !window.IntersectionObserver) return;
  window.aotpOffers = 1;
  function start() {
    var seen = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        if (!e.isIntersecting) return;
        seen.unobserve(e.target);
        if (window.aotpEvent) window.aotpEvent('scroll', '#' + e.target.id);
      });
    }, { threshold: .6 });
    [].forEach.call(document.querySelectorAll('[data-offer]'), function (el) { seen.observe(el); });

    var net = navigator.connection || {}, films = [];
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || net.saveData || /2g/.test(net.effectiveType || '')) return;
    // They play by themselves, so /f.js must not count them as presses.
    addEventListener('play', function (e) { if (e.target.closest && e.target.closest('.gi-film')) e.stopPropagation(); }, true);
    function sync(tap) {
      films.forEach(function (f) {
        if (!f.on || document.hidden) { f.v.pause(); return; }
        if (f.v.paused || tap) { var p = f.v.play(); if (p) p.catch(function () {}); }
      });
    }
    function film(box) {
      var v = document.createElement('video');
      v.muted = v.defaultMuted = v.loop = v.playsInline = true;
      v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true');
      v.tabIndex = -1; v.disablePictureInPicture = true; v.style.opacity = 0;
      v.addEventListener('playing', function () { v.style.opacity = 1; });
      v.src = box.getAttribute('data-film');
      box.appendChild(v);
      var f = { v: v, on: true }; films.push(f);
      return f;
    }
    var near = new IntersectionObserver(function (list) {
      list.forEach(function (e) {
        var f = e.target.aotpFilm;
        if (!f && e.isIntersecting) f = e.target.aotpFilm = film(e.target);
        if (f) f.on = e.isIntersecting;
      });
      sync();
    }, { threshold: .25 });
    [].forEach.call(document.querySelectorAll('[data-film]'), function (el) { near.observe(el); });
    document.addEventListener('visibilitychange', function () { sync(); });
    // An iPhone in Low Power Mode starts no film by itself. The first tap anywhere starts them.
    ['touchend', 'click'].forEach(function (n) { addEventListener(n, function () { if (films.some(function (f) { return f.on && f.v.paused; })) sync(true); }, { capture: true, passive: true }); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
