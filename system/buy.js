/* Shared by /system/ and /system/unlocked/: the worker's address, this browser's own secret, and the buy button. The kit has one of its own
   (kit/unlocked/buy.js), and the two keep separate secrets, so owning one never opens the other.
   AOTPKit.buy(button) asks the worker for a Stripe Checkout page and goes there. page.js calls it by that name. While it waits the button says
   so, and anything that goes wrong is said in plain words in the [data-buynote] beside it. The price isn't here: the worker sets it,
   whatever a page sends.
   The secret is what opens the system in this browser and no other. It stays in localStorage and goes only to the worker, never in an address.
   On this computer only, localStorage.aotp_local_api = '8787' points it all at `wrangler dev`. */
(() => {
  const LIVE = 'https://theaotp-gate.theaotp.workers.dev', HOME = '/system/unlocked/';
  let port = '';
  try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) port = localStorage.getItem('aotp_local_api') || ''; } catch (e) {}
  const API = /^\d{2,5}$/.test(port) ? 'http://localhost:' + port : LIVE;

  const KEY = 'aotp_system_browser';
  const url64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const kept = () => { try { return (localStorage.getItem(KEY) || '').match(/^[A-Za-z0-9_-]{43}$/) ? localStorage.getItem(KEY) : ''; } catch (e) { return ''; } };
  let mine = '';
  function secret() {
    mine = kept() || mine || url64(crypto.getRandomValues(new Uint8Array(32)));
    try { localStorage.setItem(KEY, mine); } catch (e) {}
    return mine;
  }
  // What goes to the checkout: the secret's hash, so the page can open in this browser when Stripe sends the buyer back.
  // Nothing when the browser can't keep a secret. The worker then lets in the first browser that comes back.
  async function seal() {
    try {
      const text = secret();
      return kept() ? url64(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))) : undefined;
    } catch (e) { return undefined; }
  }

  // The Reel that sent them, from the link they came in on: /f.js keeps its code. Nothing else that script knows goes along.
  function reel() {
    try {
      const { src } = window.aotpCtx();
      return typeof src === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(src) ? src : undefined;
    } catch (e) { return undefined; }
  }

  const SOON = "The checkout isn't open yet. Please check back soon.";
  const NOTES = {
    503: SOON, 400: SOON, 404: SOON,  // 400 and 404 are what a worker without the system in it answers
    429: "That's a lot of tries in a row. Wait a minute, then press it again.",
    0: "The checkout didn't open, and you haven't been charged. Please try again in a minute.",
  };
  // An answer that takes too long is given up on. AbortSignal.timeout would say it shorter, but Safari before 16 and Chrome before 103 don't have it.
  const within = (ms) => { const stop = new AbortController(); setTimeout(() => stop.abort(), ms); return stop.signal; };
  // What became of the press, kept beside the press itself in the site's own count (/f.js): the checkout opened, it didn't and why, or they came back
  // without paying. The tab remembers when they left. The unlocked page counts nobody, so for someone who paid it's only forgotten.
  const AWAY = 'aotp_system_away';
  const count = (what) => { try { window.aotpEvent('click', 'checkout:' + what); } catch (e) {} };
  addEventListener('pageshow', () => {
    let left = 0;
    try { left = Number(sessionStorage.getItem(AWAY)); sessionStorage.removeItem(AWAY); } catch (e) {}
    if (left) count('back after ' + Math.round((Date.now() - left) / 1000) + ' s');
  });
  let busy = false;

  async function buy(button) {
    if (busy) return;
    busy = true;
    const near = (button && button.closest('[data-buybox]')) || document, note = near.querySelector('[data-buynote]');
    // The page's own line goes back whenever there's nothing to say, and so does being hidden, if that's how it was.
    if (note && !('was' in note.dataset)) { note.dataset.was = note.textContent; if (note.hidden) note.dataset.off = ''; }
    const say = (text) => { if (note) { note.hidden = !text && 'off' in note.dataset; note.textContent = text || note.dataset.was; } };
    const label = button && button.innerHTML, wide = button && button.style.minWidth;
    if (button) {
      button.style.minWidth = button.offsetWidth + 'px';  // the button keeps its size while its words change
      button.setAttribute('aria-busy', 'true');
      button.textContent = 'Opening the checkout';
    }
    say('');
    const back = () => {
      busy = false;
      if (!button) return;
      button.innerHTML = label;
      button.style.minWidth = wide;
      button.removeAttribute('aria-busy');
    };
    // Coming back with the browser's back button shows this page as it was left, so put the button right again.
    addEventListener('pageshow', (event) => { if (event.persisted) back(); }, { once: true });
    try {
      const body = JSON.stringify({ browser: await seal(), src: reel() });
      const res = await fetch(API + '/system/checkout', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body, signal: within(15000) });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        try { sessionStorage.setItem(AWAY, Date.now()); } catch (e) {}
        count('opened'); location.assign(data.url); return;
      }
      count('failed ' + res.status); say(NOTES[res.status] || NOTES[0]);
    } catch (e) {
      count('failed ' + (e && e.name === 'AbortError' ? 'too slow' : 'no answer')); say(NOTES[0]);
    }
    back();
  }

  // The way back in for someone who has already paid, under the price. Left out when the page has a link of its own to it.
  function bought() {
    const box = document.querySelector('[data-buybox]');
    if (!box || [...document.links].some((a) => a.pathname === HOME)) return;
    const line = document.createElement('p'), link = document.createElement('a');
    line.className = 'fine had'; line.style.cssText = 'margin:30px auto 0;text-align:center';
    link.href = HOME; link.textContent = 'Open your system'; link.style.cssText = 'display:inline-block;padding:9px 0;color:var(--deep);text-underline-offset:4px';
    line.append('Already bought it? ', link); box.append(line);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bought); else bought();

  window.AOTPKit = { API, buy, secret, been: () => Boolean(kept()) };
})();
