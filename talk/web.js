/* The bar under the public deck: back, next, full screen, and the way to the website. */
(() => {
  const press = key => window.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
  const $ = s => document.querySelector(s);
  const slides = [...document.querySelectorAll('.slide')];
  const back = $('.webbar .back'), next = $('.webbar .next'), at = $('.webbar .at'), full = $('.webbar .full');
  const sync = () => {
    const k = slides.findIndex(s => s.classList.contains('is-active'));
    at.textContent = (k + 1) + ' / ' + slides.length;
    back.disabled = k <= 0; next.disabled = k === slides.length - 1;
  };
  new MutationObserver(sync).observe($('#stage'), { subtree: true, attributes: true, attributeFilter: ['class'] });
  sync();
  back.addEventListener('click', () => press('ArrowLeft'));
  next.addEventListener('click', () => press('ArrowRight'));
  if (document.documentElement.requestFullscreen) full.addEventListener('click', () => press('f')); else full.remove();

  let x = null, y = null;
  addEventListener('touchstart', e => { const one = e.touches.length === 1; x = one ? e.touches[0].clientX : null; y = one ? e.touches[0].clientY : null; }, { passive: true });
  addEventListener('touchend', e => {
    if (x === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
    const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; x = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) press(dx < 0 ? 'ArrowRight' : 'ArrowLeft');
  }, { passive: true });

  // clips start by themselves here, so their play events say nothing about the visitor: keep them out of /f.js
  addEventListener('play', e => e.stopPropagation(), true);
})();
