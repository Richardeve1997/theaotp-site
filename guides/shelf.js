/*! AOTP guide shelf · theaotp.com/guides/shelf.js
 *
 * Vanilla, no dependencies, no requests beyond the guide manifests, the covers and the shared unlock (unlock.js,
 * next to this file, when the page has not loaded it), plus Geist Mono from Google Fonts on a page that already
 * loads Google Fonts without it (the older kit pages). Load it once:
 *   <link rel="stylesheet" href="/guides/shelf.css">        (optional: the script adds it if missing)
 *   <script src="/guides/shelf.js" defer></script>
 * and drop a mount point anywhere, now or later (it watches the page, so React can render it):
 *   <div data-aotp-shelf="ring"></div>
 *       The homepage. The newest covers on a ring under a camera, after HyperFrames carousel-vision-2:
 *       each cover turned toward the centre, the front one full size. One step every 3.5 s on a 0.9 s
 *       ease while on screen; stops under the pointer, on focus, during a drag, when paused, and never
 *       moves on its own under prefers-reduced-motion. Drag, swipe, trackpad, arrows and arrow keys.
 *   <div data-aotp-shelf="featured" data-featured="levelup"></div>
 *       Every email gate. This guide's cover large in the middle under a "This guide" tag, the other
 *       guides smaller on both sides, turned toward it. Swipe or scroll (native, snaps to each cover),
 *       two round arrows (640 px and up), arrow keys, or drag with a mouse. Each other cover links to its own guide.
 * Options (attributes on the mount point):
 *   data-base="https://theaotp.com"  where the guides live, for pages on another host (default: the
 *                                     site this script came from). Links and covers become absolute.
 *   data-tone="sky" | "ink"          button style, sky by default in both modes (Rich, 2026-10-03: the
 *                                     two-tone gradient on every button).
 *   data-max="12"                    how many covers the ring holds (12), or how many others the gate shows
 *                                     (default: every other guide on the shelf).
 *   data-view-all="true|false"       the "View all guides" link (ring: on, featured: off, the gate's
 *                                     job is the email).
 *   data-featured-href="#gate-email" make this guide's cover a link (it is not one by default).
 *   data-title="The Agents Kit"      this guide's name, for a guide that is not on the shelf (its cover
 *                                     is still found at /guides/covers/<slug>.svg).
 *   data-manifest="/guides/guides.json"  the shelf manifest, newest first. Only this list is shown.
 *   data-count-manifest="/guides/guides-all.json"  gates only: the list the "Also unlocked · N guides" label
 *                                     counts (entries with duplicate_of counted once). Default: every gated guide,
 *                                     because one email opens all of them and the /guides/ grid lists all of them
 *                                     (since 2026-11-22); the strip still shows the newest.
 *   data-all-manifest="/guides/guides-all.json"  gates only: every gated guide. Read only when data-featured names
 *                                     a guide that is not on the shelf (an older kit such as /switch/ or /101/):
 *                                     that guide becomes the featured cover, with its own title, and the 15 newest
 *                                     sit either side of it (Rich, 2026-10-03: "just the last 15").
 *   data-label="Free guides"         the accessible name of the shelf.
 * window.AOTPShelf.mount(el) mounts one by hand; .mountAll(root) scans a subtree. Each mount point gets
 * data-aotp-shelf-state="loading|ready|failed" and, once ready, el.__aotpShelf.api (next, prev, goTo, state).
 * Subscribed visitors (window.AOTPUnlock.isSubscribed(), /guides/unlock.js, which the shelf loads by itself if the
 * page has not; a ring only on its own site, so the homepage keeps the shared unlock's keys in step): the mount
 * point gets data-aotp-subscribed="true", the shelf root the class is-subscribed, and a gate's label reads "Every
 * guide is open to you". Only while the page's own guide is open too (#kit shown, or no #kit at all): over a gate
 * that is still asking for the email, the shelf never says every guide is open. All of it follows the
 * "aotp:subscribed" and "aotp:forgotten" events and the #kit's hidden attribute, so nothing polls.
 * Spec: content-intelligence assets/brand/clear-sky/DESIGN.md 10.6 and 10.7.
 */
(function () {
  'use strict';
  if (window.AOTPShelf && window.AOTPShelf.version) {
    window.AOTPShelf.mountAll(document);
    return;
  }

  var doc = document;
  var SCRIPT = doc.currentScript;
  var SCRIPT_SRC = SCRIPT && SCRIPT.src ? SCRIPT.src : '';
  var DEFAULT_BASE = SCRIPT_SRC ? new URL('../', SCRIPT_SRC).href : location.origin + '/';
  var reduceMQ = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var SVGNS = 'http://www.w3.org/2000/svg';

  function reduced() { return !!(reduceMQ && reduceMQ.matches); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function easeInOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { return 1 - Math.pow(1 - t, 3); }
  function attr(el, name, fallback) {
    var v = el.getAttribute(name);
    return v === null || v === '' ? fallback : v;
  }
  function formatDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return (+m[3]) + ' ' + MONTHS[+m[2] - 1] + ' ' + m[1];
  }

  /* ---- Styles: add shelf.css next to this script if the page did not link it ---------------- */
  var cssPromise = null;
  function ensureCss() {
    if (cssPromise) return cssPromise;
    var have = doc.querySelector('link[data-aotp-shelf-css], link[rel="stylesheet"][href*="shelf.css"]');
    if (have || !SCRIPT_SRC) { cssPromise = Promise.resolve(); return cssPromise; }
    cssPromise = new Promise(function (resolve) {
      var link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = new URL('shelf.css', SCRIPT_SRC).href;
      link.setAttribute('data-aotp-shelf-css', '');
      link.onload = link.onerror = function () { resolve(); };
      (doc.head || doc.documentElement).appendChild(link);
      setTimeout(resolve, 2500);
    });
    return cssPromise;
  }

  /* ---- The shared unlock (unlock.js, next to this script): a gate shelf needs to know whether this visitor
     is already subscribed. Pages that load unlock.js themselves are used as they are; otherwise it is added once.
     If it never arrives the shelf shows the visitor as not subscribed, which is the gate's normal state. ------ */
  var unlockPromise = null;
  function ensureUnlock() {
    if (window.AOTPUnlock) return Promise.resolve(window.AOTPUnlock);
    if (unlockPromise) return unlockPromise;
    if (!SCRIPT_SRC) { unlockPromise = Promise.resolve(null); return unlockPromise; }
    unlockPromise = new Promise(function (resolve) {
      var done = function () { resolve(window.AOTPUnlock || null); };
      var have = doc.querySelector('script[src*="/guides/unlock.js"], script[data-aotp-unlock]');
      if (have) { have.addEventListener('load', done); have.addEventListener('error', done); setTimeout(done, 2500); return; }
      var s = doc.createElement('script');
      s.src = new URL('unlock.js', SCRIPT_SRC).href;
      s.async = true;
      s.setAttribute('data-aotp-unlock', '');
      s.onload = s.onerror = done;
      (doc.head || doc.documentElement).appendChild(s);
      setTimeout(done, 2500);
    });
    return unlockPromise;
  }
  function subscribedNow() {
    try { return !!(window.AOTPUnlock && window.AOTPUnlock.isSubscribed()); } catch (e) { return false; }
  }
  /* This page's own guide: open when its #kit shows, and a page with no #kit (the homepage, /guides/) has no gate. */
  function pageOpen() {
    var kit = doc.getElementById('kit');
    return !kit || !kit.hidden;
  }
  function sameSite() {
    try { return !!SCRIPT_SRC && new URL(SCRIPT_SRC).origin === location.origin; } catch (e) { return false; }
  }

  /* ---- Geist Mono for the labels: the older kit pages load Inter Tight and Inter from Google Fonts but not
     Geist Mono, so the "This guide" tag and the count fell back to a system mono there. When the page already
     uses Google Fonts and has no Geist Mono face, add that one family (display=swap, nothing waits on it).
     A page that uses no Google Fonts gets no new request. ---------------------------------------------------- */
  var monoChecked = false;
  function ensureMonoFont() {
    if (monoChecked) return;
    monoChecked = true;
    try {
      var links = doc.querySelectorAll('link[rel="stylesheet"][href*="fonts.googleapis.com"]');
      if (!links.length) return;
      for (var i = 0; i < links.length; i++) {
        if (/Geist(\+|%20| )Mono/i.test(links[i].getAttribute('href') || '')) return;
      }
      var found = false;
      if (doc.fonts && doc.fonts.forEach) {
        doc.fonts.forEach(function (f) { if (/^["']?Geist Mono["']?$/i.test(f.family)) found = true; });
      }
      if (found) return;
      var link = doc.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400&display=swap';
      link.setAttribute('data-aotp-shelf-font', '');
      (doc.head || doc.documentElement).appendChild(link);
    } catch (e) { /* a system mono is the fallback */ }
  }

  /* ---- Data ----------------------------------------------------------------------------------- */
  var jsonCache = {};
  function getJSON(url) {
    if (!jsonCache[url]) {
      jsonCache[url] = fetch(url, { credentials: 'omit' }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status + ' for ' + url);
        return r.json();
      });
    }
    return jsonCache[url];
  }
  function makeResolver(base) {
    var b;
    try { b = new URL(base, location.href); } catch (e) { b = new URL('/', location.href); }
    if (!/\/$/.test(b.pathname)) b = new URL(b.pathname + '/', b);
    return function (p) {
      if (!p) return '';
      var u;
      try { u = /^[a-z][a-z0-9+.-]*:/i.test(p) ? new URL(p) : new URL(String(p).replace(/^\/+/, ''), b); } catch (e) { return ''; }
      if (u.protocol !== 'https:' && u.protocol !== 'http:') return '';
      return u.origin === location.origin ? u.pathname + u.search + u.hash : u.href;
    };
  }
  function cleanGuides(json, resolve) {
    var list = json && Array.isArray(json.guides) ? json.guides : [];
    var out = [];
    list.forEach(function (g) {
      if (!g || typeof g.slug !== 'string' || typeof g.title !== 'string') return;
      var url = resolve(g.url || '/' + g.slug + '/');
      var cover = resolve(g.cover || '/guides/covers/' + g.slug + '.svg');
      if (!url || !cover) return;
      out.push({
        slug: g.slug,
        title: g.title,
        blurb: typeof g.blurb === 'string' ? g.blurb : '',
        topic: typeof g.topic === 'string' ? g.topic : '',
        date: typeof g.date === 'string' ? g.date : '',
        url: url,
        cover: cover
      });
    });
    return out;
  }
  /* The list of record (guides-all.json): every gated guide. An entry with duplicate_of is the same page under
     a second address (/review/ is /switch/), so it has a cover and a gate of its own but is never counted twice. */
  function recordOf(json, resolve) {
    var list = json && Array.isArray(json.guides) ? json.guides : [];
    if (!list.length) return null;
    var all = cleanGuides(json, resolve), bySlug = {}, dupOf = {};
    all.forEach(function (g) { bySlug[g.slug] = g; });
    list.forEach(function (g) {
      if (g && typeof g.slug === 'string' && typeof g.duplicate_of === 'string' && g.duplicate_of) dupOf[g.slug] = g.duplicate_of;
    });
    return { bySlug: bySlug, dupOf: dupOf };
  }
  /* Fold a guide found on the full list (guides-all.json) into the count list's record, so an older guide's cover
     carries its own title and a second address for it (duplicate_of) is still kept off the row. */
  function withGuide(record, all, slug) {
    var out = { bySlug: {}, dupOf: {}, extra: {} }, s;
    if (record) {
      for (s in record.bySlug) if (Object.prototype.hasOwnProperty.call(record.bySlug, s)) out.bySlug[s] = record.bySlug[s];
      for (s in record.dupOf) if (Object.prototype.hasOwnProperty.call(record.dupOf, s)) out.dupOf[s] = record.dupOf[s];
    }
    if (all) {
      for (s in all.dupOf) if (Object.prototype.hasOwnProperty.call(all.dupOf, s)) out.dupOf[s] = all.dupOf[s];
      if (all.bySlug[slug]) out.extra[slug] = all.bySlug[slug];
    }
    return out;
  }

  /* ---- Small DOM helpers ------------------------------------------------------------------------ */
  function el(tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function svg(paths, cls, viewBox) {
    var s = doc.createElementNS(SVGNS, 'svg');
    s.setAttribute('viewBox', viewBox || '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    s.setAttribute('focusable', 'false');
    s.setAttribute('class', cls || 'aotp-shelf-icon');
    paths.forEach(function (d) {
      var p = doc.createElementNS(SVGNS, 'path');
      p.setAttribute('d', d);
      s.appendChild(p);
    });
    return s;
  }
  var ICON = {
    prev: ['M15 5l-7 7 7 7'],
    next: ['M9 5l7 7-7 7'],
    arrow: ['M5 12h14', 'm12 5 7 7-7 7'],
    pause: ['M8 5v14', 'M16 5v14'],
    play: ['M7 4.5v15l12-7.5z']
  };
  function sparkle() {
    return svg(['M12 0C12.8 7.2 16.8 11.2 24 12C16.8 12.8 12.8 16.8 12 24C11.2 16.8 7.2 12.8 0 12C7.2 11.2 11.2 7.2 12 0Z'], 'aotp-shelf-sparkle');
  }
  function coverImg(g, eager) {
    var img = doc.createElement('img');
    img.className = 'aotp-shelf-img';
    img.src = g.cover;
    img.alt = '';
    img.width = 800;
    img.height = 1000;
    img.decoding = 'async';
    img.draggable = false;
    if (!eager) img.loading = 'lazy';
    return img;
  }
  function button(cls, label, icon) {
    var b = el('button', 'aotp-shelf-btn ' + cls);
    b.type = 'button';
    b.setAttribute('aria-label', label);
    b.appendChild(svg(icon));
    return b;
  }
  function viewAllLink(resolve, label) {
    var a = el('a', 'aotp-shelf-all');
    a.href = resolve('/guides/');
    a.appendChild(doc.createTextNode(label || 'View all guides'));
    a.appendChild(svg(ICON.arrow));
    return a;
  }
  function onScreen(node, cb) {
    if (!('IntersectionObserver' in window)) { cb(true); return null; }
    var io = new IntersectionObserver(function (entries) { cb(entries[entries.length - 1].isIntersecting); }, { threshold: 0.2 });
    io.observe(node);
    return io;
  }

  /* ---- Ring ------------------------------------------------------------------------------------ */
  /* Geometry after carousel-vision-2: the covers sit on a horizontal ring (x = R sin a, the back of the
     ring a little higher, as from a camera just above it), each turned toward the centre as it goes
     round, so the sides fold in like the inside of a drum. The front cover is drawn at its layout size
     (scale 1, no turn) so it is pixel sharp; the others are scaled down to 60% at 90 degrees, fade a
     little, and everything past about 104 degrees is hidden. */
  var STEP = 30;          /* degrees between covers */
  var SIDE_SCALE = 0.52;  /* a cover at 90 degrees, as a share of the front one */
  var SCALE_EXP = 0.8;    /* how early the covers shrink (below 1: sooner) */
  var TURN = 64;          /* degrees a cover at 90 degrees turns toward the centre */
  var GAMMA = 1.1;        /* how early the turn starts (above 1: later) */
  var RING_R = 1.5, RING_R_PHONE = 1.12;  /* ring radius, in front-cover widths */
  var RING_P = 3.2;       /* camera distance, in front-cover widths */
  var RING_WF = 0.21, RING_WMAX = 286;    /* front cover width: share of the shelf, and its cap */
  var LIMIT = 104;        /* covers past this angle are hidden */
  var AUTO_EVERY = 3500;  /* ms between steps */
  var AUTO_DUR = 900;     /* ms per step */

  function mountRing(host, root, guides, opt) {
    var n = guides.length;
    var pos = 0, from = 0, to = 0, t0 = 0, dur = 0, easeFn = easeInOut, raf = 0;
    var W = 236, H = 295, R = 413, TY = 14, PHONE = false;
    var front = -1, hover = false, focusIn = false, inView = true, userPaused = false, drag = null, suppressClick = false;
    var timer = 0, wheelAcc = 0, wheelLock = 0, alive = true;

    root.classList.add('aotp-shelf--ring');
    var region = el('div', 'aotp-shelf-region');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-roledescription', 'carousel');
    region.setAttribute('aria-label', opt.label || 'Free guides');

    var stage = el('div', 'aotp-shelf-stage');
    var list = el('ul', 'aotp-shelf-list');
    list.setAttribute('aria-label', 'Guides, newest first');
    var cards = guides.map(function (g, i) {
      var li = el('li', 'aotp-shelf-item aotp-shelf-card');
      var a = el('a', 'aotp-shelf-link');
      a.href = g.url;
      a.setAttribute('aria-label', g.title + ', free guide ' + (i + 1) + ' of ' + n);
      a.setAttribute('data-i', String(i));
      a.draggable = false;
      a.appendChild(coverImg(g, false));
      li.appendChild(a);
      list.appendChild(li);
      return { li: li, a: a, vis: null, tab: null };
    });
    stage.appendChild(list);

    var caption = el('div', 'aotp-shelf-caption');
    caption.setAttribute('aria-live', 'off');
    caption.setAttribute('aria-atomic', 'true');
    var kicker = el('p', 'aotp-shelf-kicker');
    var title = el('p', 'aotp-shelf-title');
    var blurb = el('p', 'aotp-shelf-blurb');
    caption.appendChild(kicker); caption.appendChild(title); caption.appendChild(blurb);

    var controls = el('div', 'aotp-shelf-controls');
    var prevBtn = button('aotp-shelf-prev', 'Previous guide', ICON.prev);
    var count = el('span', 'aotp-shelf-count');
    count.setAttribute('aria-hidden', 'true');
    var nextBtn = button('aotp-shelf-next', 'Next guide', ICON.next);
    var pauseBtn = button('aotp-shelf-pause', 'Pause the turning guides', ICON.pause);
    pauseBtn.setAttribute('aria-pressed', 'false');
    controls.appendChild(prevBtn); controls.appendChild(count); controls.appendChild(nextBtn); controls.appendChild(pauseBtn);
    if (opt.viewAll) {
      controls.appendChild(el('span', 'aotp-shelf-spacer'));
      controls.appendChild(viewAllLink(opt.resolve, 'View all guides'));
    }

    region.appendChild(stage);
    region.appendChild(caption);
    region.appendChild(controls);
    root.appendChild(region);

    function measure() {
      var cw = root.clientWidth || 360;
      PHONE = cw < 560;
      W = PHONE ? clamp(cw * 0.57, 204, 240) : clamp(cw * RING_WF, 214, RING_WMAX);
      W = Math.round(W);
      H = W * 1.25;
      R = W * (PHONE ? RING_R_PHONE : RING_R);
      TY = W * 0.055;
      root.style.setProperty('--aotp-ring-w', W + 'px');
      root.style.setProperty('--aotp-ring-h', Math.round(H + TY + (PHONE ? 36 : 48)) + 'px');
      root.style.setProperty('--aotp-ring-p', Math.round(W * RING_P) + 'px');
      sizeCaption(cw);
      render();
    }

    /* Hold the caption at the height of its longest guide, so nothing below it moves as the ring turns. */
    var captionW = -1;
    function sizeCaption(cw) {
      if (cw === captionW) return;
      captionW = cw;
      var probe = caption.cloneNode(true);
      probe.removeAttribute('aria-live');
      probe.setAttribute('aria-hidden', 'true');
      probe.style.cssText = 'position:absolute;left:0;right:0;top:0;visibility:hidden;pointer-events:none;min-height:0';
      region.appendChild(probe);
      var pt = probe.querySelector('.aotp-shelf-title'), pb = probe.querySelector('.aotp-shelf-blurb');
      var tallest = 0;
      for (var i = 0; i < n; i++) {
        pt.textContent = guides[i].title;
        pb.textContent = guides[i].blurb;
        tallest = Math.max(tallest, probe.offsetHeight);
      }
      region.removeChild(probe);
      caption.style.minHeight = Math.ceil(tallest) + 'px';
    }

    function stepPx() { return reduced() ? W * 0.81 + (PHONE ? 12 : 18) : R * Math.sin(STEP * Math.PI / 180); }
    function wrapD(d) { /* into [-n/2, n/2) */
      d = ((d % n) + n) % n;
      return d >= n / 2 ? d - n : d;
    }

    /* Reduced motion: no ring at all, a calm flat row. The front cover full size, the others at 62% side by
       side with a gap, all on one centre line, as many as fit. */
    function renderFlat() {
      var g = PHONE ? 12 : 18, side = 0.62, half = (root.clientWidth || 360) / 2;
      for (var i = 0; i < n; i++) {
        var c = cards[i];
        var d = wrapD(i - pos), ad = Math.abs(d), sg = d < 0 ? -1 : 1;
        var sc = 1 - (1 - side) * Math.min(1, ad);
        var x = sg * (Math.min(1, ad) * (W / 2 + g + side * W / 2) + Math.max(0, ad - 1) * (side * W + g));
        var edge = Math.abs(x) + sc * W / 2;
        var vis = ad < n / 2 - 0.35 && Math.abs(x) - sc * W / 2 < half;
        if (vis) {
          c.li.style.transform = 'translate3d(' + x.toFixed(2) + 'px,0,0) scale(' + sc.toFixed(4) + ')';
          c.li.style.opacity = edge > half + 1 && ad >= 1 ? '0.5' : '1';
          c.li.style.zIndex = String(200 - Math.round(ad * 10));
        }
        if (c.vis !== vis) { c.vis = vis; c.li.classList.toggle('is-hidden', !vis); }
      }
      var f = ((Math.round(pos) % n) + n) % n;
      if (f !== front) setFront(f);
    }

    function render() {
      var flat = reduced();
      if (flat) { renderFlat(); return; }
      for (var i = 0; i < n; i++) {
        var c = cards[i];
        var d = wrapD(i - pos);
        var ang = d * STEP;
        var abs = Math.abs(ang);
        var rad = ang * Math.PI / 180;
        var co = Math.cos(rad), si = Math.sin(rad);
        var vis = abs < LIMIT && Math.abs(d) < n / 2 - 0.35;
        if (vis) {
          var x = R * si;
          var y = -(1 - co) * TY;
          var sc = 1 - (1 - SIDE_SCALE) * Math.pow(Math.min(1, 1 - co), SCALE_EXP);
          var rot = -(si < 0 ? -1 : 1) * TURN * Math.pow(Math.abs(si), GAMMA);
          var op = abs <= 60 ? 1 : abs <= 90 ? 1 - 0.4 * (abs - 60) / 30 : 0.6 * clamp((LIMIT - abs) / (LIMIT - 90), 0, 1);
          /* Small rings: fade covers out as they near the seam at the back. */
          var seam = n / 2 - Math.abs(d);
          if (seam < 1.1 && Math.abs(d) > 0.5) op *= clamp((seam - 0.35) / 0.75, 0, 1);
          c.li.style.transform = 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotateY(' + rot.toFixed(2) + 'deg) scale(' + sc.toFixed(4) + ')';
          c.li.style.opacity = op.toFixed(3);
          c.li.style.zIndex = String(200 + Math.round(co * 100));
        }
        if (c.vis !== vis) { c.vis = vis; c.li.classList.toggle('is-hidden', !vis); }
      }
      var f = ((Math.round(pos) % n) + n) % n;
      if (f !== front) setFront(f);
    }

    function setFront(f) {
      front = f;
      for (var i = 0; i < n; i++) {
        var isF = i === f;
        cards[i].li.classList.toggle('is-front', isF);
        var tab = isF ? '0' : '-1';
        if (cards[i].tab !== tab) { cards[i].tab = tab; cards[i].a.tabIndex = +tab; }
      }
      var g = guides[f];
      kicker.textContent = [g.topic, formatDate(g.date)].filter(Boolean).join(' \u00b7 ');
      title.textContent = g.title;
      blurb.textContent = g.blurb;
      count.textContent = pad2(f + 1) + ' / ' + pad2(n);
    }

    function tick(now) {
      raf = 0;
      var k = dur > 0 ? Math.min(1, (now - t0) / dur) : 1;
      pos = from + (to - from) * easeFn(k);
      render();
      if (k < 1) raf = requestAnimationFrame(tick);
      else { pos = to; schedule(); }
    }
    function go(target, ms, fn) {
      from = pos; to = target; t0 = performance.now();
      dur = reduced() ? 0 : ms; easeFn = fn || easeInOut;
      if (!raf) raf = requestAnimationFrame(tick);
    }
    function stepBy(s, why) {
      caption.setAttribute('aria-live', why === 'auto' ? 'off' : 'polite');
      go(Math.round(to) + s, why === 'auto' ? AUTO_DUR : 650, why === 'auto' ? easeInOut : easeOut);
    }
    function bringToFront(i) {
      var d = wrapD(i - to);
      caption.setAttribute('aria-live', 'polite');
      go(Math.round(to + d), 650, easeOut);
    }

    /* Auto turn: one step every 3.5 s, only when nobody is using it and it is on screen. Nothing polls: while
       any of these holds no timer is armed at all, and whatever clears it (the pointer leaving, focus leaving,
       a drag ending, Play, the shelf coming back on screen, the tab coming back, motion allowed again, a turn
       finishing) calls schedule() to arm the next step. */
    function canAuto() {
      return alive && !userPaused && !hover && !focusIn && !drag && inView && !reduced() && !doc.hidden;
    }
    function schedule() {
      clearTimeout(timer);
      timer = 0;
      if (!canAuto()) return;
      timer = setTimeout(function () {
        timer = 0;
        if (!root.isConnected) { destroy(); return; }
        if (raf) return; /* a turn is running: its last frame calls schedule() */
        if (canAuto()) stepBy(1, 'auto');
      }, AUTO_EVERY);
    }
    function syncPauseButton() {
      var still = reduced();
      pauseBtn.hidden = still;
      root.classList.toggle('is-still', still);
      pauseBtn.setAttribute('aria-pressed', userPaused ? 'true' : 'false');
      pauseBtn.setAttribute('aria-label', userPaused ? 'Play the turning guides' : 'Pause the turning guides');
      pauseBtn.replaceChild(svg(userPaused ? ICON.play : ICON.pause), pauseBtn.firstChild);
    }

    prevBtn.addEventListener('click', function () { stepBy(-1, 'user'); });
    nextBtn.addEventListener('click', function () { stepBy(1, 'user'); });
    pauseBtn.addEventListener('click', function () { userPaused = !userPaused; syncPauseButton(); schedule(); });

    region.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { hover = true; schedule(); } });
    region.addEventListener('pointerleave', function () { if (hover) { hover = false; schedule(); } });
    /* Keyboard focus stops it; a mouse click on a cover does not (the pointer already does). */
    region.addEventListener('focusin', function (e) {
      var t = e.target, visible = true;
      try { visible = t.matches(':focus-visible'); } catch (err) { visible = true; }
      if (focusIn !== visible) { focusIn = visible; schedule(); }
    });
    region.addEventListener('focusout', function (e) { if (focusIn && !region.contains(e.relatedTarget)) { focusIn = false; schedule(); } });

    /* Drag or swipe: the ring follows the pointer, then settles on the nearest cover, carried on by a flick. */
    stage.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || !e.isPrimary) return;
      drag = { x: e.clientX, y: e.clientY, p: pos, id: e.pointerId, moved: false, lx: e.clientX, lt: e.timeStamp, v: 0 };
      schedule();
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        if (Math.abs(e.clientY - drag.y) > Math.abs(dx)) { drag = null; schedule(); return; }
        drag.moved = true;
        stage.classList.add('is-drag');
        try { stage.setPointerCapture(drag.id); } catch (err) { /* older browsers */ }
        if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      var per = stepPx(); /* pixels from the front cover to the next */
      pos = to = drag.p - dx / per;
      var dt = Math.max(1, e.timeStamp - drag.lt);
      drag.v = 0.8 * ((e.clientX - drag.lx) / dt) + 0.2 * drag.v;
      drag.lx = e.clientX; drag.lt = e.timeStamp;
      render();
    });
    function endDrag() {
      if (!drag) return;
      var d = drag;
      drag = null;
      stage.classList.remove('is-drag');
      if (d.moved) {
        suppressClick = true;
        setTimeout(function () { suppressClick = false; }, 0);
        var per = stepPx();
        var fling = clamp(-d.v * 160 / per, -2, 2);
        caption.setAttribute('aria-live', 'polite');
        go(Math.round(pos + fling), 520, easeOut);
      } else schedule();
    }
    stage.addEventListener('pointerup', endDrag);
    stage.addEventListener('pointercancel', endDrag);
    /* Only the stage's own capture counts. A finger gives the cover link it lands on an implicit capture;
       taking it over for the drag makes that link fire lostpointercapture, which bubbles up here and would
       end the swipe after its first few pixels. */
    stage.addEventListener('lostpointercapture', function (e) { if (e.target === stage) endDrag(); });
    stage.addEventListener('dragstart', function (e) { e.preventDefault(); });

    /* A sideways trackpad swipe turns it one cover per gesture; vertical scrolling is left alone. */
    stage.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      var now = performance.now();
      if (now < wheelLock) return;
      wheelAcc += e.deltaX;
      if (Math.abs(wheelAcc) > 40) {
        stepBy(wheelAcc > 0 ? 1 : -1, 'user');
        wheelAcc = 0;
        wheelLock = now + 450;
      }
    }, { passive: false });

    /* Click: the front cover opens its guide; a side cover comes to the front first. */
    stage.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('.aotp-shelf-link') : null;
      if (!a) return;
      if (suppressClick) { e.preventDefault(); return; }
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var i = +a.getAttribute('data-i');
      if (i !== front) { e.preventDefault(); bringToFront(i); }
    });

    region.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.target && e.target.closest && e.target.closest('.aotp-shelf-all')) return;
      e.preventDefault();
      var onCard = e.target && e.target.classList && e.target.classList.contains('aotp-shelf-link');
      stepBy(e.key === 'ArrowRight' ? 1 : -1, 'user');
      if (onCard) {
        var f = ((Math.round(to) % n) + n) % n;
        setFront(f);
        cards[f].a.focus({ preventScroll: true });
      }
    });

    var io = onScreen(root, function (v) {
      if (!root.isConnected) { destroy(); return; }
      if (inView !== v) { inView = v; schedule(); }
    });
    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () { measure(); }) : null;
    if (ro) ro.observe(root); else window.addEventListener('resize', measure);
    function onMotionChange() { syncPauseButton(); render(); schedule(); }
    if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', onMotionChange);
    function onVisibility() { schedule(); }
    doc.addEventListener('visibilitychange', onVisibility);

    function destroy() {
      alive = false;
      clearTimeout(timer);
      if (raf) cancelAnimationFrame(raf);
      if (io) io.disconnect();
      if (ro) ro.disconnect(); else window.removeEventListener('resize', measure);
      if (reduceMQ && reduceMQ.removeEventListener) reduceMQ.removeEventListener('change', onMotionChange);
      doc.removeEventListener('visibilitychange', onVisibility);
    }

    measure();
    /* Web fonts change line breaks: measure the caption again once they have arrived. */
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { captionW = -1; if (alive) measure(); });
    if (doc.fonts && doc.fonts.addEventListener) doc.fonts.addEventListener('loadingdone', function () { captionW = -1; if (alive) measure(); });
    syncPauseButton();
    schedule();
    return {
      next: function () { stepBy(1, 'user'); },
      prev: function () { stepBy(-1, 'user'); },
      goTo: function (i) { bringToFront(i); },
      pause: function (p) { userPaused = p !== false; syncPauseButton(); schedule(); },
      state: function () { return { pos: pos, front: front, n: n, W: W, R: R }; },
      destroy: destroy
    };
  }

  /* ---- Featured (the gates) ------------------------------------------------------------------- */
  /* A flat version of the ring for the email gates. Rich, 2026-10-02: "a version of the carousel that features
     the current guide as larger but the others are still there and visible with button click or swipe/scroll
     (whatever smoothest)". This guide's cover sits in the middle, about 1.8 times the width of the others,
     under a "This guide" tag. The other guides run out to both sides in the shelf's order, wrapping round as
     on the ring, so this guide starts in the middle wherever it sits on the shelf. The row is a native
     scroller that snaps to each cover, which is the smoothest swipe on a phone; two round arrows, the arrow
     keys and a mouse drag move it too. As it moves, each cover turns toward the centre, as on the ring, and
     on first sight the others slide out from behind this guide. Every other cover links to its own guide. */
  var F_TURN = 26;        /* degrees a cover two small slots from the centre turns toward it */
  var F_SCALE = 0.9;      /* a cover two slots out, as a share of its size in the middle */
  var F_PERSP = 3.4;      /* camera distance for each cover's turn, in this guide's cover widths */

  function mountFeatured(host, root, shelf, opt, record) {
    var slug = opt.featured;
    var ring = shelf.slice();
    var fi = -1, i, j;
    function keyOf(s) { return (record && record.dupOf[s]) || s; }
    for (i = 0; i < ring.length; i++) if (ring[i].slug === slug) { fi = i; break; }
    var pick = fi >= 0 ? ring[fi] : null;
    var onShelf = !!pick;
    if (!pick && slug && /^[a-z0-9][a-z0-9-]*$/i.test(slug)) {
      /* A guide that is not on the shelf, such as an older kit. The list of record names it (so its cover has
         alt text without data-title); failing that, its cover still follows the naming rule. */
      var known = record ? (record.bySlug[slug] || (record.extra && record.extra[slug]) || null) : null;
      pick = {
        slug: slug, title: opt.title || (known ? known.title : ''), blurb: '', topic: '', date: '', url: '',
        cover: known ? known.cover : opt.resolve('/guides/covers/' + slug + '.svg')
      };
      ring.unshift(pick);
      fi = 0;
    }
    var pickKey = pick ? keyOf(pick.slug) : '';
    var pickReal = !!(pick && (onShelf || (record && (record.bySlug[pickKey] || (record.extra && record.extra[pick.slug])))));
    if (pick) {
      /* A second address for this same guide (/review/ and /switch/) never sits beside it. */
      ring = ring.filter(function (g) { return g === pick || keyOf(g.slug) !== pickKey; });
      fi = ring.indexOf(pick);
    }

    /* The order on screen: this guide in the middle, every other guide on the shelf out to either side (or
       data-max of them), so an older guide's gate shows the whole shelf too. */
    var order = [];
    if (pick) {
      var m = ring.length;
      var k = opt.maxSet ? Math.min(m - 1, opt.max) : m - 1;
      var left = Math.floor(k / 2), right = k - left;
      for (j = left; j >= 1; j--) order.push(ring[(fi - j + m * 2) % m]);
      order.push(pick);
      for (j = 1; j <= right; j++) order.push(ring[(fi + j) % m]);
    } else {
      order = opt.maxSet ? ring.slice(0, opt.max + 1) : ring.slice();
    }
    var centre0 = pick ? order.indexOf(pick) : 0;
    var count = order.length;

    /* The label counts what the email opens: every guide on the list of record plus anything in this row
       (duplicates once), this guide aside. Without the list of record it counts the covers in the row. */
    var unlocked = {}, others = 0, s;
    if (record) for (s in record.bySlug) if (Object.prototype.hasOwnProperty.call(record.bySlug, s) && !record.dupOf[s]) unlocked[s] = true;
    order.forEach(function (g) { unlocked[keyOf(g.slug)] = true; });
    for (s in unlocked) if (Object.prototype.hasOwnProperty.call(unlocked, s) && s !== pickKey) others++;
    var allUnlocked = others + (pickReal ? 1 : 0);

    root.classList.add('aotp-shelf--featured');
    var region = el('div', 'aotp-shelf-region');
    region.setAttribute('role', 'region');
    region.setAttribute('aria-roledescription', 'carousel');
    region.setAttribute('aria-label', opt.label || (pick ? 'This guide and the other free guides' : 'Free guides'));

    var view = el('div', 'aotp-shelf-view');
    var track = el('ul', 'aotp-shelf-list aotp-shelf-track');
    track.setAttribute('aria-label', pick ? 'This guide, with the other guides on either side' : 'Free guides');
    /* Each cover is three boxes: the <li> is the snap target and is never transformed; the turn inside it
       carries the scroll-driven turn (and the tag rides on it); the face inside that carries the intro.
       A snap area is the snap target's TRANSFORMED box, so a turn written onto the <li> moved its own snap
       point every frame: with the middle cover's snap point on a half pixel, the row flipped between the two
       whole pixels either side of it, each flip turning the cover the other way, 60 scroll events a second
       for as long as the page was open. With the turn one level in, the snap points are fixed by layout,
       the row lands once and nothing runs until somebody moves it. */
    var items = order.map(function (g, idx) {
      var isF = g === pick;
      var li = el('li', 'aotp-shelf-item' + (isF ? ' is-feat' : ''));
      var turn = el('div', 'aotp-shelf-turn');
      var face = el('div', 'aotp-shelf-face');
      var link;
      if (isF) {
        var tag = el('span', 'aotp-shelf-tag');
        tag.appendChild(sparkle());
        tag.appendChild(doc.createTextNode('This guide'));
        turn.appendChild(tag);
        if (opt.featuredHref) { link = el('a', 'aotp-shelf-link'); link.href = opt.featuredHref; }
        else link = el('div', 'aotp-shelf-link');
      } else {
        link = el('a', 'aotp-shelf-link');
        link.href = g.url;
        link.setAttribute('aria-label', g.title + ', free guide');
        link.draggable = false;
      }
      var near = Math.abs(idx - centre0) <= 2;
      var img = coverImg(g, near);
      if (isF) {
        img.alt = g.title ? g.title + ', this guide\'s cover' : 'This guide\'s cover';
        img.setAttribute('fetchpriority', 'high');
        img.addEventListener('error', function () { dropFeatured(li); });
      }
      link.appendChild(img);
      face.appendChild(link);
      turn.appendChild(face);
      li.appendChild(turn);
      track.appendChild(li);
      return { li: li, turn: turn, face: face, link: link, c: 0, w: 0, t: '' };
    });
    view.appendChild(track);

    var controls = el('div', 'aotp-shelf-controls');
    var prev = button('aotp-shelf-prev', 'Earlier guides', ICON.prev);
    var next = button('aotp-shelf-next', 'More guides', ICON.next);
    var label = el('span', 'aotp-shelf-label');
    label.appendChild(sparkle());
    var dropped = false, subscribed = false;
    var labelText = doc.createTextNode('');
    label.appendChild(labelText);
    /* What the email opens, or, for a visitor who has already given it, that every guide is open. */
    function setLabel() {
      labelText.nodeValue = subscribed ? 'Every guide is open to you'
        : dropped || !pick ? 'Unlocked with your email \u00b7 ' + (dropped ? allUnlocked : others) + ' guides'
        : 'Also unlocked \u00b7 ' + others + ' guides';
    }
    setLabel();
    controls.appendChild(prev);
    controls.appendChild(label);
    controls.appendChild(next);
    if (opt.viewAll) controls.appendChild(viewAllLink(opt.resolve, 'View all guides'));

    region.appendChild(view);
    region.appendChild(controls);
    root.appendChild(region);

    var cw = 0, FW = 200, SW = 112, GAP = 12, P = 680, moved = false, alive = true, raf = 0;
    var drag = null, suppressClick = false, settleTimer = 0;

    function measure() {
      var keep = moved ? nearest() : centre0;
      cw = view.clientWidth || 320;
      FW = Math.round(clamp(150 + 0.15 * cw, 200, 300));
      if (cw < FW + 48) FW = Math.max(120, Math.round(cw - 48));
      SW = Math.round(FW * 0.56);
      GAP = cw < 560 ? 12 : 18;
      P = Math.round(FW * F_PERSP);
      root.style.setProperty('--aotp-feat-w', FW + 'px');
      root.style.setProperty('--aotp-card-w', SW + 'px');
      root.style.setProperty('--aotp-gap', GAP + 'px');
      root.style.setProperty('--aotp-edge', Math.max(0, Math.round((cw - SW) / 2)) + 'px');
      root.style.setProperty('--aotp-fade', Math.round(clamp(cw * 0.07, 18, 72)) + 'px');
      for (var i = 0; i < count; i++) {
        var it = items[i];
        it.w = it.li.offsetWidth;
        it.c = it.li.offsetLeft + it.w / 2;
      }
      keep = clamp(keep, 0, count - 1);
      track.scrollLeft = Math.round(items[keep].c - cw / 2);
      render();
    }
    /* If this guide's cover does not load (a slug with no cover yet), the gate shows the other guides alone
       rather than an empty frame under the tag. */
    function dropFeatured(li) {
      for (var i = 0; i < count; i++) {
        if (items[i].li !== li) continue;
        if (li.parentNode) li.parentNode.removeChild(li);
        items.splice(i, 1);
        count = items.length;
        centre0 = Math.min(i, count - 1);
        dropped = true;
        setLabel();
        root.classList.remove('is-intro');
        if (count) measure();
        return;
      }
    }
    function nearest() {
      var mid = track.scrollLeft + cw / 2, best = 0, bd = Infinity;
      for (var i = 0; i < count; i++) {
        var d = Math.abs(items[i].c - mid);
        if (d < bd) { bd = d; best = i; }
      }
      return best;
    }
    var rotA = [], scA = [], shA = [], xA = [];
    function render() {
      raf = 0;
      var flat = reduced();
      var mid = track.scrollLeft + cw / 2, unit = SW + GAP;
      var i, k, it;
      for (i = 0; i < count; i++) {
        it = items[i];
        var x = it.c - mid;
        var a = Math.min(1, Math.abs(x / unit) / 2);
        xA[i] = x;
        rotA[i] = flat ? 0 : (x < 0 ? 1 : -1) * F_TURN * Math.pow(a, 0.85);
        scA[i] = flat ? 1 : 1 - (1 - F_SCALE) * a;
        /* How much narrower the cover looks once it is turned and scaled. */
        shA[i] = it.w * (1 - scA[i] * Math.cos(rotA[i] * Math.PI / 180));
      }
      for (i = 0; i < count; i++) {
        it = items[i];
        var t = 'none';
        if (!flat) {
          /* Pull each cover toward the middle by the width the covers between lost, so the spacing stays
             even. Each cover counts by the share of it that lies between the middle and this one, so the
             pull changes smoothly as the row moves. */
          var xi = xA[i], lo = Math.min(0, xi), hi = Math.max(0, xi), pull = 0;
          for (k = 0; k < count; k++) {
            var hw = items[k].w / 2;
            var ov = Math.min(hi, xA[k] + hw) - Math.max(lo, xA[k] - hw);
            if (ov > 0) pull += shA[k] * ov / items[k].w;
          }
          var sh = xi < 0 ? pull : -pull;
          t = 'translateX(' + sh.toFixed(1) + 'px) perspective(' + P + 'px) rotateY(' + rotA[i].toFixed(2) + 'deg) scale(' + scA[i].toFixed(4) + ')';
        }
        if (t !== it.t) { it.t = t; it.turn.style.transform = t; }
      }
      var max = track.scrollWidth - track.clientWidth;
      setDisabled(prev, track.scrollLeft <= 2);
      setDisabled(next, track.scrollLeft >= max - 2);
    }
    function setDisabled(b, off) {
      var v = off ? 'true' : 'false';
      if (b.getAttribute('aria-disabled') !== v) b.setAttribute('aria-disabled', v);
    }
    function onScroll() { if (!raf) raf = requestAnimationFrame(render); }

    function scrollToItem(i, smooth) {
      i = clamp(i, 0, count - 1);
      var left = Math.round(items[i].c - cw / 2);
      if (smooth && !reduced() && 'scrollBehavior' in doc.documentElement.style) track.scrollTo({ left: left, behavior: 'smooth' });
      else track.scrollLeft = left;
      return i;
    }
    function step(dir) {
      moved = true;
      return scrollToItem(nearest() + dir, true);
    }
    prev.addEventListener('click', function () { if (prev.getAttribute('aria-disabled') !== 'true') step(-1); });
    next.addEventListener('click', function () { if (next.getAttribute('aria-disabled') !== 'true') step(1); });

    region.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea, select, .aotp-shelf-all')) return;
      e.preventDefault();
      var to = step(e.key === 'ArrowRight' ? 1 : -1);
      if (t && t.classList && t.classList.contains('aotp-shelf-link') && items[to].link.tagName === 'A') items[to].link.focus({ preventScroll: true });
    });

    /* Touch and trackpads scroll the row natively. A mouse drags it: snapping waits until the drag lets go,
       then the row glides to the nearest cover, carried on by a flick. */
    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, s: track.scrollLeft, id: e.pointerId, moved: false, lx: e.clientX, lt: e.timeStamp, v: 0 };
    });
    track.addEventListener('pointermove', function (e) {
      if (!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x;
      if (!drag.moved) {
        if (Math.abs(dx) < 6) return;
        drag.moved = true;
        moved = true;
        clearTimeout(settleTimer);
        track.classList.add('is-drag');
        try { track.setPointerCapture(drag.id); } catch (err) { /* older browsers */ }
      }
      track.scrollLeft = drag.s - dx;
      var dt = Math.max(1, e.timeStamp - drag.lt);
      drag.v = 0.8 * ((e.clientX - drag.lx) / dt) + 0.2 * drag.v;
      drag.lx = e.clientX; drag.lt = e.timeStamp;
    });
    function endDrag() {
      if (!drag) return;
      var d = drag;
      drag = null;
      if (!d.moved) return;
      suppressClick = true;
      setTimeout(function () { suppressClick = false; }, 0);
      var fling = clamp(-d.v * 180 / (SW + GAP), -2, 2);
      var mid = track.scrollLeft + cw / 2 + fling * (SW + GAP), best = 0, bd = Infinity;
      for (var i = 0; i < count; i++) { var dd = Math.abs(items[i].c - mid); if (dd < bd) { bd = dd; best = i; } }
      scrollToItem(best, true);
      /* Snapping comes back once the glide has landed on a cover, so it cannot jump. */
      var done = function () { clearTimeout(settleTimer); track.classList.remove('is-drag'); track.removeEventListener('scrollend', done); };
      if ('onscrollend' in window) track.addEventListener('scrollend', done);
      settleTimer = setTimeout(done, 700);
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);
    track.addEventListener('lostpointercapture', function (e) { if (e.target === track) endDrag(); });
    track.addEventListener('dragstart', function (e) { e.preventDefault(); });
    track.addEventListener('click', function (e) { if (suppressClick) { e.preventDefault(); e.stopPropagation(); } }, true);
    track.addEventListener('scroll', onScroll, { passive: true });
    track.addEventListener('touchstart', function () { moved = true; }, { passive: true });
    track.addEventListener('wheel', function (e) { if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) moved = true; }, { passive: true });

    /* The others slide out from behind this guide the first time the shelf comes into view. */
    var io = null;
    function intro() {
      for (var i = 0; i < count; i++) {
        var off = i - centre0;
        var dx = -(items[i].c - items[centre0].c) * 0.55;
        items[i].face.style.setProperty('--aotp-dx', dx.toFixed(1) + 'px');
        items[i].face.style.setProperty('--aotp-delay', (Math.min(Math.abs(off), 6) * 0.045).toFixed(3) + 's');
      }
      root.classList.remove('is-intro');
    }
    if (!reduced() && 'IntersectionObserver' in window && pick) {
      root.classList.add('is-intro');
      io = new IntersectionObserver(function (entries) {
        if (!entries[entries.length - 1].isIntersecting) return;
        io.disconnect(); io = null;
        requestAnimationFrame(function () { requestAnimationFrame(intro); });
      }, { threshold: 0.25 });
      io.observe(view);
    }

    var ro = 'ResizeObserver' in window ? new ResizeObserver(function () {
      if (view.clientWidth !== cw) measure();
    }) : null;
    if (ro) ro.observe(view); else window.addEventListener('resize', measure);
    function onMotionChange() { render(); }
    if (reduceMQ && reduceMQ.addEventListener) reduceMQ.addEventListener('change', onMotionChange);

    measure();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { if (alive) measure(); });
    if (!io) root.classList.remove('is-intro');

    return {
      setSubscribed: function (on) { if (subscribed !== !!on) { subscribed = !!on; setLabel(); } },
      next: function () { step(1); },
      prev: function () { step(-1); },
      goTo: function (i) { moved = true; scrollToItem(i, true); },
      state: function () { return { centre: nearest(), featured: centre0, n: count, FW: FW, SW: SW, scrollLeft: track.scrollLeft }; },
      destroy: function () {
        alive = false;
        if (io) io.disconnect();
        if (ro) ro.disconnect(); else window.removeEventListener('resize', measure);
        if (reduceMQ && reduceMQ.removeEventListener) reduceMQ.removeEventListener('change', onMotionChange);
      }
    };
  }

  /* ---- Mounting -------------------------------------------------------------------------------- */
  function mount(host) {
    if (!host || host.__aotpShelf) return host && host.__aotpShelf;
    var mode = attr(host, 'data-aotp-shelf', '');
    if (mode !== 'ring' && mode !== 'featured') return null;
    var resolve = makeResolver(attr(host, 'data-base', DEFAULT_BASE));
    var tone = attr(host, 'data-tone', 'sky');
    var opt = {
      resolve: resolve,
      max: parseInt(attr(host, 'data-max', mode === 'ring' ? '12' : '14'), 10) || 12,
      maxSet: !!parseInt(attr(host, 'data-max', ''), 10),
      viewAll: attr(host, 'data-view-all', mode === 'ring' ? 'true' : 'false') !== 'false',
      featured: attr(host, 'data-featured', ''),
      featuredHref: attr(host, 'data-featured-href', ''),
      title: attr(host, 'data-title', ''),
      label: attr(host, 'data-label', '')
    };
    var manifest = resolve(attr(host, 'data-manifest', '/guides/guides.json'));
    /* A gate counts the guides on its count list (by default every gated guide, all of which the same email
       opens) and uses it to name an older guide that is not on the shelf. If a separate count list does not
       load, the gate counts the covers it shows. */
    var countManifest = mode === 'featured' ? resolve(attr(host, 'data-count-manifest', '/guides/guides-all.json')) : '';
    var allManifest = mode === 'featured' ? resolve(attr(host, 'data-all-manifest', '/guides/guides-all.json')) : '';
    var handle = { host: host, mode: mode, ready: null, api: null };
    host.__aotpShelf = handle;
    host.setAttribute('data-aotp-shelf-state', 'loading');

    var root = el('div', 'aotp-shelf' + (tone === 'sky' ? ' is-sky' : ''));
    var countReq = countManifest && countManifest !== manifest
      ? getJSON(countManifest).catch(function (err) {
        if (window.console) console.warn('[aotp-shelf] count manifest:', err && err.message ? err.message : err);
        return null;
      })
      : null;
    ensureMonoFont();
    /* A gate waits for the shared unlock (its label depends on it). A ring does not wait, and loads it only on its
       own site: there it keeps the shared unlock's two keys in step, so a visitor who subscribes with the homepage
       form lands on an open guide. */
    var unlockReq = mode === 'featured' ? ensureUnlock() : Promise.resolve(window.AOTPUnlock || null);
    if (mode === 'ring' && sameSite()) ensureUnlock();
    /* The subscribed flag: on the mount point for the page's own CSS, on the root for the shelf's, and in a gate's
       label. True only for a subscriber whose guide on this page is open as well (see pageOpen). */
    function applySubscribed() {
      var on = subscribedNow() && pageOpen();
      host.setAttribute('data-aotp-subscribed', on ? 'true' : 'false');
      root.classList.toggle('is-subscribed', on);
      if (handle.api && handle.api.setSubscribed) handle.api.setSubscribed(on);
    }
    handle.ready = Promise.all([getJSON(manifest), ensureCss(), countReq, unlockReq]).then(function (res) {
      var shelf = cleanGuides(res[0], resolve);
      if (!shelf.length) throw new Error('The guide manifest is empty');
      var record = mode === 'featured' ? recordOf(countManifest === manifest ? res[0] : res[2], resolve) : null;
      var slug = opt.featured;
      var listed = !slug || shelf.some(function (g) { return g.slug === slug; }) || !!(record && record.bySlug[slug]);
      /* An older guide's gate: find it on the full list before drawing, so its cover is named and placed. */
      var allReq = mode === 'featured' && !listed && allManifest && /^[a-z0-9][a-z0-9-]*$/i.test(slug)
        ? getJSON(allManifest).then(function (json) { return recordOf(json, resolve); }).catch(function (err) {
          if (window.console) console.warn('[aotp-shelf] full manifest:', err && err.message ? err.message : err);
          return null;
        })
        : Promise.resolve(null);
      return allReq.then(function (all) {
        while (host.firstChild) host.removeChild(host.firstChild);
        host.appendChild(root);
        if (mode === 'ring') handle.api = mountRing(host, root, shelf.slice(0, opt.max), opt);
        else handle.api = mountFeatured(host, root, shelf, opt, all ? withGuide(record, all, slug) : record);
        host.setAttribute('data-aotp-shelf-state', 'ready');
        applySubscribed();
        doc.addEventListener('aotp:subscribed', function () { if (root.isConnected) applySubscribed(); });
        doc.addEventListener('aotp:forgotten', function () { if (root.isConnected) applySubscribed(); });
        /* The gate opening (or coming back) changes what the label may claim. Fires only on that change. */
        var kit = doc.getElementById('kit');
        if (kit && window.MutationObserver) {
          new MutationObserver(function () { if (root.isConnected) applySubscribed(); })
            .observe(kit, { attributes: true, attributeFilter: ['hidden'] });
        }
        return handle.api;
      });
    }).catch(function (err) {
      host.setAttribute('data-aotp-shelf-state', 'failed');
      if (window.console) console.warn('[aotp-shelf]', err && err.message ? err.message : err);
      /* Leave one plain link, so the shelf still leads somewhere. */
      if (!host.firstChild || host.firstChild === root) {
        while (host.firstChild) host.removeChild(host.firstChild);
        var fallback = el('a', 'aotp-shelf-fallback', 'Browse the free guides');
        fallback.href = resolve('/guides/');
        host.appendChild(fallback);
      }
    });
    return handle;
  }
  function mountAll(scope) {
    var list = [];
    if (!scope) scope = doc;
    if (scope.nodeType === 1 && scope.hasAttribute('data-aotp-shelf')) list.push(scope);
    if (scope.querySelectorAll) list = list.concat([].slice.call(scope.querySelectorAll('[data-aotp-shelf]')));
    return list.map(mount);
  }

  window.AOTPShelf = { version: '1.3.1', mount: mount, mountAll: mountAll };

  function start() {
    mountAll(doc);
    if ('MutationObserver' in window) {
      new MutationObserver(function (records) {
        for (var r = 0; r < records.length; r++) {
          var added = records[r].addedNodes;
          for (var k = 0; k < added.length; k++) if (added[k].nodeType === 1) mountAll(added[k]);
        }
      }).observe(doc.documentElement, { childList: true, subtree: true });
    }
  }
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', start);
  else start();
})();
