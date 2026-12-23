/* theaotp.com/kit/unlocked, where a buyer gets the kit. The address is the same for everyone and opens nothing by itself. What opens it is this
   browser's own secret (buy.js), once the worker has let the browser in:
     - it's the browser that paid, and Stripe has just sent it back here with ?s=<checkout session>. That works once
     - or someone typed the email they paid with, and then the 6-digit code that was sent to it
   Download links are made when Copy or Download is pressed, and last an hour. Nothing on this page is logged, or sent anywhere but the kit's worker. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const { API, secret, been } = window.AOTPKit;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches, phone = matchMedia('(max-width: 860px)'), touch = matchMedia('(pointer: coarse)').matches;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t, out = (x) => 1 - Math.pow(1 - clamp(x), 4);
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const film = (name, cls = '') => `<video class="${cls}" src="media/${name}.mp4" poster="media/${name}.webp" muted playsinline loop preload="none" tabindex="-1" aria-hidden="true"></video>`;
  // Films play only while they can be seen.
  const seen = new IntersectionObserver((list) => list.forEach(({ target, isIntersecting }) => { if (isIntersecting) target.play().catch(() => {}); else target.pause(); }), { rootMargin: '80px' });
  const play = (root) => { if (!still) $$('video', root).forEach((v) => seen.observe(v)); };

  /* ---------- what each state says ---------- */
  const PAGE = 'https://theaotp.com/kit/unlocked/', INSTAGRAM = '@artofthepossible.ai';
  const BUY = '<a class="btn" href="/kit/#price">Back to the kit</a>', AGAIN = '<button class="btn" type="button" data-again>Try again</button>';
  const OPEN = ['Open', 'your kit.'];
  const SAY = {
    open: touch
      ? [["It's yours."], 'The kit runs on a computer. On yours, go to theaotp.com/kit/unlocked and type the email you paid with, and I\'ll send you a code to open it there.', '<button class="btn" type="button" data-send>Send it to my computer</button>']
      : [["It's yours."], 'The library, my editing skill and the brand reader are all on this page.', '<button class="btn" type="button" data-down>Set it up</button>'],
    email: [OPEN, "Type the email you paid with and I'll send a 6-digit code to it."],
    elsewhere: [OPEN, "It only opens by itself in the browser you paid in. Here, type the email you paid with and I'll send a 6-digit code to it."],
    closed: [OPEN, "It has closed in this browser, because it's open in three others or it's been a month. Type the email you paid with and I'll send a 6-digit code to it."],
    code: [['Check', 'your email.'], () => `If ${asked().email} bought the kit, I've just sent a code to it. Type it here in the next 10 minutes.`],
    pending: [['Almost', 'there.'], "Your bank hasn't finished sending the payment, and some take a few days. Come back to this page in this browser and it opens as soon as the money lands.", AGAIN],
    unpaid: [['Not paid yet.'], "Stripe says this checkout wasn't finished, so the kit is still locked and you haven't been charged.", BUY],
    refunded: [['Refunded.'], 'This purchase was refunded, so its page and downloads are closed. If you want the kit back, you can buy it again.', BUY],
    offline: [['No', 'connection.'], "You're offline, so I can't open your kit. It tries again by itself when you're back.", AGAIN],
    busy: [['Try that', 'again.'], "The server didn't answer. If you've paid, your purchase is safe, so give it a minute and press the button.", AGAIN],
  };
  const h1 = $('#h1'), lede = $('#lede'), acts = $('#acts'), hero = $('#hero'), ask = $('#ask'), enter = $('#enter');
  const lines = (list) => list.map((l) => `<span class="ln"><i>${l}</i></span>`).join(' ');
  async function show(state, soon = still) {
    const [head, text, buttons = ''] = SAY[state];
    if (document.body.dataset.state === state) return;
    const at = document.activeElement, focused = [ask, enter, acts].some((el) => el.contains(at));  // the part they were in is about to go
    if (!soon) { h1.classList.add('out'); hero.classList.add('swap'); await wait(340); }
    document.body.dataset.state = state;
    h1.innerHTML = lines(head);
    lede.textContent = (typeof text === 'function' ? text() : text).replace('6-digit', '6-\u2060digit');  // a word joiner, so a line never ends on the 6-
    acts.innerHTML = buttons;
    ask.hidden = !['email', 'elsewhere', 'closed'].includes(state); enter.hidden = state !== 'code';
    $('#paste').hidden = $('#rest').hidden = state !== 'open';
    if (focused) h1.focus({ preventScroll: true });
    if (!still) { h1.classList.add('wait'); h1.classList.remove('out'); void h1.offsetWidth; h1.classList.remove('wait'); }
    hero.classList.remove('swap');
  }

  /* ---------- the sky's floor: dots that ripple ---------- */
  function dotFloor(canvas, { colour, gap, horizon, top = 1.4 }) {
    const g = canvas.getContext('2d'); let ripples = [], W = 0, H = 0, d = 1;
    const size = () => { d = Math.min(devicePixelRatio || 1, 1.5); W = canvas.width = canvas.offsetWidth * d; H = canvas.height = canvas.offsetHeight * d; };
    size(); addEventListener('resize', size);
    return {
      drop(x, y, t, force = 1) { const Y = clamp(y * d, H * horizon + 8, H), z = (H * (1 - horizon) * 1.05) / (Y - H * horizon); ripples.push({ t, x: (x * d - W / 2) * z, z, force }); if (ripples.length > 5) ripples.shift(); },
      draw(t) {
        g.clearRect(0, 0, W, H); g.fillStyle = colour; const sp = gap * d, cols = Math.ceil(W / sp) * 3; ripples = ripples.filter((r) => t - r.t < 3.4);
        for (let r = 0; r < 20; r++) {
          const z = 1 + r * .34, y0 = H * horizon + H * (1 - horizon) * 1.05 / z; g.globalAlpha = clamp(top / z) * clamp((20 - r) / 9); g.beginPath();
          for (let c = -cols; c <= cols; c++) {
            const wx = c * sp, x = W / 2 + wx / z; if (x < -9 || x > W + 9) continue; let v = 0;
            for (const q of ripples) { const k = t - q.t; if (k < 0) continue; const far = Math.hypot(wx - q.x, (z - q.z) * sp * 3.2) / sp; v += q.force * Math.sin(far * 1.15 - k * 8) * Math.exp(-Math.abs(far - k * 6.5) * .42) * (1 - k / 3.4); }
            const s = Math.max(.9, 3.2 * d / z) * (1 + Math.min(1.2, Math.abs(v) * .6)); g.rect(x - s / 2, y0 - v * 17 * d / z - s / 2, s, s);
          }
          g.fill();
        }
        g.globalAlpha = 1;
      },
    };
  }
  const floorEl = $('#floor'), floor = dotFloor(floorEl, { colour: '#fff', gap: 74, horizon: .42 });

  /* ---------- the ring: ten moving parts going round the words ---------- */
  const PARTS = ['dial', 'blocks', 'seal', 'bridge', 'keys', 'vault', 'domino', 'extrude', 'steps', 'lever'], BLUE = ['blocks', 'keys', 'extrude'];
  const ring = $('#ring'), block = $('#block'); let cards = [], born = 0, G = {};
  // The far parts pass above the words and the near ones below them, so nothing ever crosses the letters.
  const FAR = .46, TALL = 466 / 640;
  const measure = () => {
    const v = document.documentElement.clientWidth, small = phone.matches, h = Math.max(innerHeight, small ? 720 : 620);
    const nav = small ? 66 : 74, gap = small ? 20 : 16, under = lede.offsetHeight + acts.offsetHeight + (small ? 74 : 80);
    const words = 1.09;                                                                 // how tall the words are, in type sizes
    const type = Math.min(...(small ? [v * .2, h * .12] : [v * .088, h * .155]), (h - nav - under - gap * 3 - 130 * TALL * (1 + FAR)) / words);
    const w = clamp((h - nav - under - type * words - gap * 3) / (TALL * (1 + FAR)), 130, small ? v * .5 : v * .2);
    const spare = Math.max(0, h - nav - under - type * words - gap * 3 - w * TALL * (1 + FAR));
    const top = nav + spare * .4 + w * TALL * FAR / 2, words0 = top + w * TALL * FAR / 2 + gap, low = words0 + type * words + gap + w * TALL / 2;
    G = { v, h, w, rx: small ? v * .66 : Math.min(v * .435, 860), top, low, mid: words0 + type * .49 };
    hero.style.setProperty('--cy', G.mid.toFixed(1)); hero.style.setProperty('--type', type.toFixed(1) + 'px'); ring.style.setProperty('--w', w.toFixed(1) + 'px');
    G.to = block.offsetParent ? block.getBoundingClientRect().top + scrollY + 60 : h * 1.4;
    const paste = $('#paste'); if (!paste.hidden) paste.style.setProperty('--hold', Math.round(block.offsetTop + 70) + 'px');
  };
  function drawRing(t) {
    const age = still ? 9 : t - born, p = clamp((scrollY - G.h * .12) / (G.h * .72)), gather = still ? 0 : p * p * (3 - 2 * p), middleY = (G.top + G.low) / 2, half = (G.low - G.top) / 2;
    cards.forEach((card, i) => {
      const u = out((age - .12 - i * .045) / 1.5), a = (i / cards.length) * Math.PI * 2 + (still ? 0 : age * .16 + (1 - out(age / 2.6)) * -2.2) + p * 1.2;
      const x = Math.sin(a), z = Math.cos(a), near = (z + 1) / 2, k = u * (1 - gather * .94), y = Math.sign(z) * (1 - Math.pow(1 - Math.abs(z), 2.2));
      const s = lerp(FAR, 1, near) * lerp(.2, 1, u) * lerp(1, .55, gather);
      card.style.transform = `translate3d(${(x * G.rx * k).toFixed(1)}px,${lerp(middleY + y * half * k, G.to, gather).toFixed(1)}px,0) rotateY(${(-x * 26).toFixed(1)}deg) rotateZ(${(-x * 4 * (1 - gather)).toFixed(1)}deg) scale(${s.toFixed(3)})`;
      card.style.zIndex = z > 0 ? 60 + Math.round(z * 40) : 10 + Math.round(near * 30);
      card.style.opacity = (clamp(u * 2.4) * clamp((1 - gather) * 6)).toFixed(3);
      card.lastChild.style.opacity = (.62 * Math.pow(1 - near, 1.2)).toFixed(3);         // far parts sit in the sky's shade
    });
  }

  /* ---------- one loop for the sky, asleep when it's off screen ---------- */
  let up = true, last = -9, dots = null, dotsOn = false;
  const now = () => performance.now() / 1000;
  const middle = () => (document.body.dataset.state === 'open' ? [G.v / 2, G.low] : [innerWidth * .3, innerHeight * .9]);
  function frame() {
    const t = now();
    if (!document.hidden) {
      if (up) { const checking = document.body.dataset.state === 'checking'; if (t - last > (checking ? 1.3 : 3.6)) { last = t; const [x, y] = middle(); floor.drop(x + (checking ? 0 : Math.sin(t) * innerWidth * .25), y, t, checking ? 1 : .6); } floor.draw(t); if (cards.length) drawRing(t); }
      if (dots && dotsOn) dots.draw(t);
    }
    requestAnimationFrame(frame);
  }
  new IntersectionObserver(([e]) => { up = e.isIntersecting; }, { rootMargin: '200px' }).observe(hero);
  hero.addEventListener('pointermove', (e) => { const t = now(); if (t - last > .5) { last = t; floor.drop(e.clientX, e.clientY + scrollY, t, .7); } }, { passive: true });
  addEventListener('resize', () => { measure(); if (still) { floor.draw(9); if (cards.length) drawRing(0); } });
  measure();
  if (still) floor.draw(9); else requestAnimationFrame(frame);

  /* ---------- the kit itself ---------- */
  let kit = null;                                                                       // {version, ref, email, files}
  const size = (bytes) => (bytes >= 1e6 ? `${bytes >= 1e7 ? Math.round(bytes / 1e6) : (bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`);
  const FILES = {
    'aotp-motion-kit.zip': ['Everything in one zip: the library, the editing skill and the brand reader.', () => film('unbox')],
    'motion-library.zip': ['All the moving parts, with a page that plays every one.', () => `<div class="four">${['dial', 'vault', 'blocks', 'domino'].map((n) => film(n)).join('')}</div>`],
    'signature-edit-skill.zip': ['How I edit, written down for your agent. A clip of you talking goes in and a finished Reel comes out. The library comes with it.', () => `<div class="reels">${['reel-skills-b', 'reel-tools', 'reel-orca'].map((n) => film(n)).join('')}</div>`],
    'brand-from-website-skill.zip': ["Give it a website, a photo or a document and every part takes on its colours, type and corners. The library comes with it.", () => ['brand-duolingo', 'brand-stripe', 'brand-zapier'].map((n, i) => film(n, i ? '' : 'on')).join('')],
  };
  const text = $('#text'), TOKEN = '{{DOWNLOAD_URL}}', CHIP = 'your own download link';
  let words = '';

  // The website they type in here, kept in this browser. It ends up in text an agent will act on, so only plain address characters get
  // through. What was kept is checked again on the way in, because anything could have been left in the browser.
  const SITE = 'aotp_kit_site', box = $('#mysite'), mynote = $('#mysitenote');
  const tidy = (t) => {
    const s = String(t || '').trim().replace(/^https?:\/*/i, '').replace(/[?#].*$/, ''), c = s.indexOf('/'), path = (c < 0 ? '' : s.slice(c)).replace(/\/+$/, '');
    let host = (c < 0 ? s : s.slice(0, c)).toLowerCase().replace(/^www\./, '').replace(/\.+$/, '');
    if (!host || /[\s@]/.test(host)) return '';
    if (!/^[a-z0-9.-]+$/.test(host)) try { host = new URL('https://' + host).hostname; } catch (e) { return ''; }
    if (host.length > 253 || !/^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+([a-z]{2,63}|xn--[a-z0-9-]{2,59})$/.test(host)) return '';
    return host + (/^(\/[A-Za-z0-9._~@-]{1,64}){1,4}$/.test(path) ? path : '');
  };
  let site = ''; try { site = tidy(localStorage.getItem(SITE)); } catch (e) {}
  const filled = () => words.replace(/\{\{#SITE\}\}([\s\S]*?)\{\{\/SITE\}\}/g, site ? '$1' : '').replace(/\{\{\^SITE\}\}([\s\S]*?)\{\{\/SITE\}\}/g, site ? '' : '$1').split('{{SITE}}').join(site);
  box.value = site;
  box.addEventListener('input', () => {
    const was = site; site = tidy(box.value); mynote.textContent = '';
    if (site === was) return;
    try { if (site) localStorage.setItem(SITE, site); else localStorage.removeItem(SITE); } catch (e) {}
    if (words) fillPaste(true);
  });
  box.addEventListener('change', () => {
    if (site) box.value = site;
    else if (box.value.trim()) mynote.textContent = "That doesn't look like a website, so I've left it out. It should be something like yourwebsite.com.";
  });

  function fillPaste(again) {
    text.textContent = '';
    for (const part of filled().split(/\n{2,}/)) {
      const p = document.createElement('p');
      part.split(TOKEN).forEach((bit, i) => {
        if (i) { const chip = document.createElement('span'); chip.className = 'key'; chip.textContent = CHIP; p.append(chip); }
        const at = site ? bit.indexOf(site) : -1;
        if (at < 0) { p.append(bit); return; }
        const mark = document.createElement('b'); mark.className = 'mine'; mark.textContent = site; p.append(bit.slice(0, at), mark, bit.slice(at + site.length));
      });
      text.append(p);
    }
    if (!still && !again) rise($$('p', text), 60);
  }
  // A new link for one file. When there isn't one, the error says why: {state} this browser has been closed, {limit} the downloads are used up.
  async function link(file) {
    const res = await post('/kit/link', { file: file.name }), data = await res.json().catch(() => ({}));
    if (!res.ok || !data.path) throw Object.assign(new Error('no link'), data, { status: res.status });
    return { url: API + data.path, until: new Date(data.until).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }) };
  }
  function why(err) {
    if (err.state) { close(err.state); return ''; }
    if (err.limit === 'day') return "That's 10 downloads today, which is the most in a day. It opens again tomorrow.";
    if (err.limit) return `That's all 20 downloads of version ${kit.version}. Message me on Instagram, ${INSTAGRAM}, with your order number, ${kit.ref}.`;
    if (err.status === 429) return "That's a lot of presses in a row. Wait a minute, then try again.";
    return navigator.onLine === false ? "You're offline. Try again when you're back." : "The server didn't answer. Try again in a minute.";
  }

  async function copy(value) {
    try { await navigator.clipboard.writeText(value); return true; } catch (e) {}
    const box = document.createElement('textarea');                                      // older in-app browsers
    box.value = value; box.readOnly = true; box.className = 'vh'; document.body.append(box); box.select();
    let ok = false; try { ok = document.execCommand('copy'); } catch (e) {}
    box.remove(); return ok;
  }
  // The link is made while the button is still being pressed. Safari only lets a page copy during the press, so it's handed a promise of the text.
  const copyBtn = $('#copy'), word = $('#copyword'), until = $('#until'); let reset, taking = false;
  async function take(template) {
    if (taking) return;
    taking = true; clearTimeout(reset); copyBtn.classList.remove('did'); word.textContent = 'Copying'; copyBtn.setAttribute('aria-busy', 'true');
    const making = link({ name: 'aotp-motion-kit.zip' }), whole = making.then((l) => template.split(TOKEN).join(l.url));
    whole.catch(() => {});
    let ok = false;
    try { await navigator.clipboard.write([new ClipboardItem({ 'text/plain': whole.then((s) => new Blob([s], { type: 'text/plain' })) })]); ok = true; } catch (e) {}
    try {
      const made = await making;
      if (!ok) ok = await copy(await whole);
      if (!ok) { const chip = $('.key', text); if (chip) chip.textContent = made.url; getSelection().selectAllChildren(text); }  // the real link, to copy by hand
      until.textContent = ok ? `The link in it works until ${made.until}. After that, press Copy again.` : `Your browser wouldn't copy it, so I've selected the text. Copy it by hand: its link works until ${made.until}.`;
    } catch (err) { ok = false; until.textContent = why(err); }
    copyBtn.classList.toggle('did', ok); word.textContent = ok ? 'Copied' : 'Copy'; copyBtn.removeAttribute('aria-busy'); taking = false;
    if (ok && dots && !still) { const b = $('#dots').getBoundingClientRect(), c = copyBtn.getBoundingClientRect(); dots.drop(c.left - b.left + c.width / 2, c.bottom - b.top + 30, now(), 1.8); }
    if (ok) reset = setTimeout(() => { copyBtn.classList.remove('did'); word.textContent = 'Copy'; }, 3200);
  }
  copyBtn.onclick = () => take(filled());
  // Someone who selects the text and copies it by hand gets a real link too, not the words on the pill.
  text.addEventListener('copy', (e) => {
    const picked = String(getSelection());
    if (!picked.includes(CHIP)) return;
    e.preventDefault(); take(picked.split(CHIP).join(TOKEN));
  });

  function fillFiles() {
    $('#version').textContent = `Version ${kit.version}. When I update the kit, the new files turn up here.`;
    const grid = $('#grid'); grid.textContent = '';
    kit.files.forEach((file, i) => {
      const [what, picture] = FILES[file.name] || ['', () => film('unbox')], el = document.createElement('article');
      el.className = i ? 'f' : 'f main';
      el.innerHTML = `<div class="film${file.name.startsWith('brand') ? ' brands' : ''}">${picture()}</div><div class="t"><h3></h3><p></p><div class="row"><span class="num size"></span><button class="btn" type="button">Download</button></div><p class="said" role="status"></p></div>`;
      $('h3', el).textContent = file.title; $('.t p', el).textContent = what; $('.size', el).textContent = size(file.bytes);
      const b = $('button', el), said = $('.said', el), name = `Download ${file.title.toLowerCase()}, ${size(file.bytes)}`; b.setAttribute('aria-label', name);
      b.onclick = async () => {
        if (b.getAttribute('aria-busy')) return;
        b.setAttribute('aria-busy', 'true'); said.textContent = '';
        try { location.assign((await link(file)).url); said.textContent = 'Your download has started.'; } catch (err) { said.textContent = why(err); }
        b.removeAttribute('aria-busy');
      };
      grid.append(el);
    });
    if (!kit.files.length) grid.innerHTML = '<p>The files are being replaced right now. Load this page again in a few minutes.</p>';
    const brands = $$('.brands video', grid); let n = 0;
    clearInterval(turning); if (brands.length && !still) turning = setInterval(() => { brands[n].classList.remove('on'); n = (n + 1) % brands.length; brands[n].classList.add('on'); }, 2600);
    play(grid); if (!still) rise([...grid.children], 90);
  }
  const riser = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); riser.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
  const rise = (els, gap) => els.forEach((el, i) => { el.classList.add('up'); el.style.transitionDelay = (i % 3) * gap + 'ms'; riser.observe(el); });

  let turning;
  async function open(data) {
    if (!words) words = await fetch('paste.txt').then((r) => { if (!r.ok) throw new Error(); return r.text(); }).then((s) => s.trim());
    kit = data; asked(null);
    history.replaceState(null, '', location.pathname);                                    // the address Stripe sent them to has done its job
    $$('[data-ref]').forEach((el) => { el.textContent = kit.ref; }); $$('[data-mail]').forEach((el) => { el.textContent = kit.email; });
    ring.innerHTML = PARTS.map((n) => `<figure class="${BLUE.includes(n) ? 'b' : ''}">${film(n)}<i></i></figure>`).join(''); cards = $$('figure', ring); born = 1e9;
    until.textContent = '';
    const shown = show('open'); if (!still) await wait(345);
    fillPaste(); fillFiles(); play(ring);
    if (!dots) {
      dots = dotFloor($('#dots'), { colour: '#1199D7', gap: 46, horizon: .3, top: 1.1 });
      new IntersectionObserver(([e]) => { dotsOn = e.isIntersecting; if (dotsOn) dots.drop($('#dots').offsetWidth / 2, $('#dots').offsetHeight * .8, now(), .8); }, { threshold: .2 }).observe($('#dots'));
      if (still) dots.draw(9); else rise($$('.next li'), 0);
    }
    scrollTo(0, 0); born = now(); measure(); last = born; floor.drop(G.v / 2, G.low, born, 2.2); if (still) drawRing(0);
    await shown; measure(); document.fonts.ready.then(measure);
  }
  // This browser isn't let in any more: another one took its place, it's been a month, or the purchase was refunded.
  function close(state) {
    kit = null; cards = []; ring.textContent = ''; clearInterval(turning);
    scrollTo(0, 0); show(state === 'refunded' ? 'refunded' : 'closed');
  }

  /* ---------- asking the worker ---------- */
  const post = (path, body) => fetch(API + path, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ browser: secret(), ...body }), signal: AbortSignal.timeout(20000) });
  // The email a code was asked for, for as long as the code works. Phones drop a page while someone looks in their mail app, so it has to survive that.
  let askedNow = null;
  function asked(email) {
    const KEY = 'aotp_kit_asked';
    if (email !== undefined) { askedNow = email && { email, at: Date.now() }; try { if (email) sessionStorage.setItem(KEY, JSON.stringify(askedNow)); else sessionStorage.removeItem(KEY); } catch (e) {} }
    if (!askedNow) try { askedNow = JSON.parse(sessionStorage.getItem(KEY)); } catch (e) {}
    if (askedNow && !(Date.now() - askedNow.at < 600e3)) askedNow = null;
    return askedNow;
  }
  let going = false, timer, tries = 0;
  async function check() {
    if (going || kit) return;
    clearTimeout(timer);
    const s = new URLSearchParams(location.search).get('s') || undefined;
    if (!s && !been()) return show('email', true);                                      // a browser that has never been here has nothing to ask about
    going = true;
    const least = still ? 0 : wait(700);                                                // long enough to read, so the words don't flash
    let state = 'busy';
    try {
      const data = await (await post('/kit/unlock', { s })).json();
      state = data.state || 'busy'; await least;
      if (state === 'open') await open(data);
      else if (state === 'email') { history.replaceState(null, '', location.pathname); await show(asked() ? 'code' : s ? 'elsewhere' : 'email'); if (asked()) count(); }
      else await show(SAY[state] ? state : 'busy');
    } catch (e) {
      kit = null; state = navigator.onLine === false ? 'offline' : 'busy'; await least; await show(state);
    }
    going = false;
    // A slow bank payment, or a server that blinked: look again without being asked, less and less often.
    if (state === 'pending' || (state === 'busy' && tries < 3)) timer = setTimeout(check, Math.min(60000, 8000 * 2 ** tries++));
  }
  acts.addEventListener('click', async (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('again' in b.dataset) { b.textContent = 'Checking'; await check(); const same = $('[data-again]', acts); if (same) same.textContent = 'Try again'; }
    if ('down' in b.dataset) $('#paste').scrollIntoView({ behavior: still ? 'auto' : 'smooth' });
    if ('send' in b.dataset) {                                                          // AirDrop, Messages, Notes: whatever their phone offers
      if (navigator.share) { navigator.share({ title: 'My motion kit', url: PAGE }).catch(() => {}); return; }
      b.textContent = await copy(PAGE) ? 'Address copied' : 'theaotp.com/kit/unlocked'; setTimeout(() => { b.textContent = 'Send it to my computer'; }, 4000);
    }
  });
  addEventListener('online', () => { if (['offline', 'busy'].includes(document.body.dataset.state)) check(); });

  /* ---------- the email, then the code ---------- */
  const email = $('#email'), code = $('#code'), resend = $('#resend'), askNote = $('#asknote'), enterNote = $('#enternote');
  const SLOW = "The server didn't answer. Try again in a minute.";
  // Runs one press: the button says what's happening, and ends as it was.
  async function press(button, doing, work) {
    if (button.disabled) return;
    const words0 = button.textContent; button.style.minWidth = button.offsetWidth + 'px'; button.disabled = true; button.textContent = doing;
    try { await work(); } finally { button.disabled = false; button.textContent = words0; button.style.minWidth = ''; }
  }
  // Answers what went wrong, or nothing when a code has been asked for.
  async function sendTo(address) {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) return "That doesn't look like an email address. Check it and send it again.";
    try {
      const res = await post('/kit/code', { email: address });
      if (res.ok) { asked(address); return ''; }
      if (res.status === 429) return "That's a few tries close together. Look in your spam folder, then try again in a minute. If that doesn't work, leave it an hour.";
      if (res.status === 503) return `I can't send codes at the moment. Try again later, or message me on Instagram, ${INSTAGRAM}.`;
    } catch (e) {}
    return navigator.onLine === false ? "You're offline. Try again when you're back." : SLOW;
  }
  let ticking;
  // One code a minute goes to an address, so the button counts down instead of letting someone press it for nothing.
  function count() {
    clearInterval(ticking);
    const tick = () => { const left = asked() ? Math.ceil((asked().at + 61e3 - Date.now()) / 1000) : 0; resend.disabled = left > 0; resend.textContent = left > 0 ? `Send a new code in ${left}` : 'Send a new code'; if (left <= 0) clearInterval(ticking); };
    ticking = setInterval(tick, 1000); tick();
  }
  ask.onsubmit = (e) => {
    e.preventDefault(); askNote.textContent = '';
    press($('button', ask), 'Sending', async () => {
      const wrong = await sendTo(email.value.trim());
      if (wrong) { askNote.textContent = wrong; email.focus(); return; }
      code.value = ''; enterNote.textContent = ''; count(); await show('code'); code.focus();
    });
  };
  resend.onclick = async () => {
    const { email: address } = asked() || {};
    if (!address) { await show('email'); return; }
    resend.disabled = true; resend.textContent = 'Sending'; const wrong = await sendTo(address);
    enterNote.textContent = wrong || 'If that address bought the kit, a new code is on its way. The old one has stopped working.'; code.value = ''; code.focus(); count();
  };
  $('#other').onclick = async () => { asked(null); askNote.textContent = ''; await show('email'); email.focus(); };
  code.oninput = () => {
    const digits = code.value.replace(/\D/g, '').slice(0, 6); if (code.value !== digits) code.value = digits;
    code.classList.remove('no');
    if (!still) { const r = code.getBoundingClientRect(); floor.drop(r.left + r.width * (digits.length - .5) / 6, r.bottom + scrollY + 20, now(), .55); }
    if (digits.length === 6) enter.requestSubmit();
  };
  enter.onsubmit = (e) => {
    e.preventDefault();
    if (code.value.length !== 6) { enterNote.textContent = 'The code has six digits.'; code.focus(); return; }
    enterNote.textContent = '';
    press($('.btn', enter), 'Opening', async () => {
      try {
        const data = await (await post('/kit/enter', { code: code.value })).json();
        if (data.state === 'open') { await open(data); return; }
        if (data.state) { await show(SAY[data.state] ? data.state : 'busy'); return; }
        enterNote.textContent = data.problem === 'wrong' ? `That isn't the code. You have ${data.left} more ${data.left === 1 ? 'try' : 'tries'}.` : data.problem === 'over' ? 'That code has run out. Send a new one.' : SLOW;
        if (data.problem) { code.value = ''; void code.offsetWidth; code.classList.add('no'); }
      } catch (err) { enterNote.textContent = navigator.onLine === false ? "You're offline. Try again when you're back." : SLOW; }
      code.focus();
    });
  };
  check();
})();
