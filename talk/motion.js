/* One timeline per slide. Each slide plays once when it opens, then holds. Timelines animate TOWARDS the state
   already in the HTML/CSS, so reduced motion (or ?still) simply shows the finished slide. */
window.MOTION = (() => {
  const G = window.gsap;
  const STILL = !G || matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]still/.test(location.search);
  const AZ = '#1199D7', DEEP = '#034C7C', INK = '#08070B', GR = '#39383D', ICE = '#BEC4D2';
  let K, uid = 0;
  const live = new Map();                       // slide -> gsap context
  const api = { tl: null, stepTl: null, still: STILL };
  const M = {}, STEP = {};

  /* ---------- helpers ---------- */
  const $ = (r, q) => r.querySelector(q), $$ = (r, q) => [...r.querySelectorAll(q)];
  const fmt = n => Math.round(n).toLocaleString('en-AU');
  const EASE = 'power3.out';
  function count(tl, node, from, to, dur, at, f = fmt) {
    const o = { v: from }, end = node.textContent;
    node.textContent = f(from);
    tl.to(o, { v: to, duration: dur, ease: 'power2.out', onUpdate: () => { node.textContent = f(o.v); }, onComplete: () => { node.textContent = end; } }, at);
    cleanup.push(() => { node.textContent = end; });
  }
  function typed(tl, node, str, dur, at) {
    const o = { v: 0 }; const end = node.textContent; node.textContent = '';
    tl.fromTo(o, { v: 0 }, { v: str.length, duration: dur, ease: 'none', immediateRender: false, onUpdate: () => { node.textContent = str.slice(0, Math.round(o.v)); } }, at);
    cleanup.push(() => { node.textContent = end; });
  }
  let cleanup = [];
  function rise(tl, els, at = 0, stagger = 0.09) { if (els.length) tl.from(els, { opacity: 0, y: 28, duration: .7, ease: EASE, stagger }, at); }
  // lines draw themselves; the arrowhead waits for the line to arrive
  function draw(tl, path, dur, at, ease = 'power2.inOut') {
    const m = path.getAttribute('marker-end'), o = { v: 1 }; path.style.strokeDashoffset = 1; path.style.opacity = 0; if (m) path.removeAttribute('marker-end');
    const done = () => { if (m) path.setAttribute('marker-end', m); };
    tl.to(o, { v: 0, duration: dur, ease, onStart: () => { path.style.opacity = 1; }, onUpdate: () => { path.style.strokeDashoffset = o.v; if (o.v < .04) done(); } }, at);
    cleanup.push(() => { path.style.strokeDashoffset = path.style.opacity = ''; done(); });
  }
  const place = (g, x, y, s = 1, r = 0) => g.setAttribute('transform', `translate(${x} ${y}) rotate(${r}) scale(${s})`);
  // move an SVG group along a path (or between points) by setting its transform attribute
  function along(tl, g, path, dur, at, o = {}) {
    const L = path.getTotalLength(), p = { t: o.from ?? 0 };
    tl.fromTo(p, { t: o.from ?? 0 }, { t: o.to ?? 1, duration: dur, ease: o.ease || 'power1.inOut', immediateRender: false,
      onUpdate: () => { const q = path.getPointAtLength(L * p.t); place(g, q.x, q.y, o.scale ? o.scale(p.t) : 1); } }, at);
  }
  function mover(g, x, y, s = 1) { const p = { x, y, s }; g._p = p; place(g, x, y, s); return p; }
  function go(tl, g, to, dur, at, ease = 'power2.inOut') { tl.to(g._p, { ...to, duration: dur, ease, onUpdate: () => place(g, g._p.x, g._p.y, g._p.s) }, at); }
  // a Reel thumbnail centred on 0,0 with rounded corners
  function thumb(parent, href, w, h, r = 8, stroke = '#FFFFFF') {
    const id = 'cp' + (++uid), g = K.el('g', { class: 'thumb' }, parent);
    const cp = K.el('clipPath', { id }, g); K.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: r }, cp);
    K.el('image', { href, x: -w / 2, y: -h / 2, width: w, height: h, preserveAspectRatio: 'xMidYMid slice', 'clip-path': `url(#${id})` }, g);
    K.el('rect', { x: -w / 2, y: -h / 2, width: w, height: h, rx: r, fill: 'none', stroke, 'stroke-width': 3 }, g);
    return g;
  }
  function tick(parent, x, y, r = 13) {
    const g = K.el('g', { class: 'tk', transform: `translate(${x} ${y})` }, parent);
    K.el('circle', { r, fill: AZ, stroke: '#FFFFFF', 'stroke-width': 2.5 }, g);
    K.el('path', { d: `M${-r * .42} 0 L${-r * .08} ${r * .36} L${r * .46} ${-r * .34}`, fill: 'none', stroke: '#FFFFFF', 'stroke-width': 2.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    return g;
  }
  function at(elm, slide) { let x = 0, y = 0, e = elm; while (e && e !== slide) { x += e.offsetLeft; y += e.offsetTop; e = e.offsetParent; } return { x, y, w: elm.offsetWidth, h: elm.offsetHeight }; }

  // a film that starts on its moment: the timeline sets it going, from `off` seconds in
  function cue(tl, v, t, off = 0) {
    v.dataset.cue = t; v.dataset.off = off; v.pause();
    const here = () => v.closest('.slide').classList.contains('is-active');
    tl.add(() => { if (!here()) return; try { v.currentTime = off; } catch (e) {} v.play().catch(() => {}); }, t);
    cleanup.push(() => { delete v.dataset.cue; delete v.dataset.off; if (!here()) v.pause(); });
  }
  const pop = (tl, e, t, o = {}) => tl.from(e, { opacity: 0, scale: .9, y: 24, duration: .6, ease: 'back.out(1.4)', ...o }, t);
  // light the stage that is on screen: the loop film holds two seconds for each of the eight
  function follow(film, nodes, also) {
    let k = -1; const f = () => { const t = film.currentTime; if (also) also(t); const n = film.readyState && !film.dataset.wait ? Math.floor(((t + .04) % 16) / 2) : -1; if (n === k) return; nodes.forEach((g, i) => g.classList.toggle('lit', i === n)); k = n; };
    G.ticker.add(f); cleanup.push(() => { G.ticker.remove(f); nodes.forEach(g => g.classList.remove('lit')); });
  }

  /* ---------- new or extended diagrams ---------- */
  function build(D, kit) {
    K = kit; const { el, node, text, tt, rr, FT, FM, logoImg, STAGES } = K;

    // why: a head on each line and a ring where they cross
    const com = D.commodity;
    D.commodity = svg => { com(svg); ['#39383D', AZ].forEach((c, k) => el('circle', { class: 'head', r: 11, fill: c, cx: 1240, cy: k ? 70 : 500 }, svg)); el('circle', { class: 'cross', r: 10, fill: 'none', stroke: AZ, 'stroke-width': 4, opacity: 0 }, svg); };

    // the loop, with a Reel that travels an inner track
    D.loop = svg => {
      const cx = 864, cy = 300, rx = 650, ry = 232;
      el('ellipse', { cx, cy, rx, ry, class: 'e ring', pathLength: 1 }, svg);
      STAGES.forEach(([t, s, hu], k) => {
        const a = -Math.PI / 2 + k * Math.PI / 4, am = a + Math.PI / 8;
        const ang = Math.atan2(ry * Math.cos(am), -rx * Math.sin(am)) * 180 / Math.PI;
        el('path', { d: 'M-9 -9 L5 0 L-9 9', fill: 'none', stroke: GR, 'stroke-width': 2.5, transform: `translate(${cx + rx * Math.cos(am)} ${cy + ry * Math.sin(am)}) rotate(${ang})`, class: 'chev' }, svg);
      });
      STAGES.forEach(([t, s, hu], k) => {
        const a = -Math.PI / 2 + k * Math.PI / 4;
        const g = node(svg, { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), w: 300, h: 104, t, s, human: !!hu }, k + 1); g.dataset.k = k;
      });
      text(svg, cx, 424, 'Claude Code + Cowork', 'disp ctr').style.fontSize = '38px';
      text(svg, cx, 456, '56 skills · 1,053 lessons', 'mono ctr');
      [[0, 'Demo 1 · Cowork'], [4, 'Demo 2 · Claude Code']].forEach(([k, t]) => { const y = k ? cy + ry + 92 : cy - ry - 74; const g = el('text', { x: cx, y, 'text-anchor': 'middle', class: 'mono lg demo-tag', opacity: 0, style: `fill:${DEEP}` }, svg); g.textContent = t; });
    };

    const po = D.post;
    D.post = svg => {
      po(svg);
      for (let k = 0; k < 6; k++) { thumb(el('g', { class: 'mini', opacity: 0 }, svg), 'media/d_1800.jpg', 34, 60, 6, AZ); tick(svg, 1732, 40 + k * 96 - 36, 15).classList.add('ptick'); }
    };

    const re = D.research;
    D.research = svg => {
      re(svg);
      const C = ['w_harshil', 'w_yc', 's_px', 'w_cu', 'w_friedman', 's_vx', 'w_weekend', 's_blender', 'w_jcode', 'w_found'];
      C.forEach(f => { const g = el('g', { class: 'in', opacity: 0 }); svg.insertBefore(g, svg.firstChild); thumb(g, `media/${f}.jpg`, 50, 89, 7, '#FFFFFF'); });
      const p = el('g', { class: 'pick', opacity: 0 }, svg); rr(p, -72, -22, 144, 44, `fill:${AZ};stroke:none`, 22); tt(p, 0, 8, 'This one', 'font:500 21px var(--f-text);fill:#FFFFFF', 'middle');
    };

    const lc = D.loopClose;
    D.loopClose = svg => { lc(svg); svg.querySelectorAll('.n').forEach((g, k) => { g.dataset.k = k; }); const d = el('circle', { class: 'orb', r: 13, fill: '#FFFFFF', opacity: 0 }); svg.insertBefore(d, svg.querySelector('.n')); };

    // rented compute
    D.compute = svg => {
      const F = ['w_found', 'w_repos', 's_blender', 'w_jcode', 'w_weekend', 's_vx', 'w_pstack', 's_px'];
      const wire = (d, c) => el('path', { d, class: 'e blue wire ' + c, pathLength: 1 }, svg);
      wire('M436 205 L566 205', 'w0'); wire('M704 180 C800 150 800 140 888 140', 'w1'); wire('M704 230 C810 270 780 480 888 480', 'w2');
      // my Mac
      const mac = el('g', { class: 'mac' }, svg);
      rr(mac, 0, 10, 430, 390, 'fill:#FFFFFF;stroke:#BEC4D2;stroke-width:1.5', 20);
      tt(mac, 30, 66, 'My Mac', FT(44)); tt(mac, 30, 98, 'Two renders at once', FM(18));
      [0, 1].forEach(k => {
        const y = 126 + k * 128; const g = el('g', { class: 'slot', 'data-k': k }, mac);
        rr(g, 26, y, 378, 112, 'fill:#F3F4F6;stroke:#E2E4EC;stroke-width:1.5', 14);
        rr(g, 112, y + 62, 268, 14, 'fill:#DBDCD7;stroke:none', 7); const b = rr(g, 112, y + 62, 268, 14, `fill:${DEEP};stroke:none`, 7); b.setAttribute('class', 'fill');
        tt(g, 112, y + 44, k ? 'Edit' : 'Render', FT(24));
      });
      const full = el('g', { class: 'full' }, svg); rr(full, 300, 32, 104, 44, `fill:${INK};stroke:none`, 22); tt(full, 352, 61, 'Full', 'font:500 22px var(--f-text);fill:#FFFFFF', 'middle');
      const q1 = tt(svg, 0, 462, 'Waiting', FM(18)); q1.setAttribute('class', 'q-wait'); const q2 = tt(svg, 0, 462, 'Done', FM(18, DEEP)); q2.setAttribute('class', 'q-done');
      // Claude
      const cl = el('g', { class: 'cl' }, svg);
      el('circle', { cx: 636, cy: 205, r: 66, fill: '#FFFFFF', stroke: AZ, 'stroke-width': 3 }, cl); logoImg(cl, 'assets/logos/claude.png', 636, 205, 72);
      tt(cl, 636, 312, 'Claude picks', FT(28), 'middle'); tt(cl, 636, 344, 'the machine', FT(28), 'middle');
      // RunPod
      const rp = el('g', { class: 'rp' }, svg);
      rr(rp, 900, 10, 828, 300, 'fill:#FFFFFF;stroke:#BEC4D2;stroke-width:1.5', 20);
      rr(rp, 930, 30, 226, 58, `fill:${INK};stroke:none`, 12); el('image', { href: 'assets/logos/runpod-logo.svg', x: 950, y: 39, width: 186, height: 40, preserveAspectRatio: 'xMidYMid meet' }, rp);
      tt(rp, 1698, 65, 'One big machine, with a GPU', FT(26, GR), 'end');
      [['A whole edit', '$1.19', 130], ['A 3D explainer', '$0.38', 212]].forEach(([t, c, y]) => { const g = el('g', { class: 'job' }, rp); tt(g, 1330, y + 22, t, FT(30)); tt(g, 1698, y + 22, c, FT(34, DEEP), 'end'); rr(g, 1330, y + 40, 368, 12, 'fill:#E2E4EC;stroke:none', 6); rr(g, 1330, y + 40, 368, 12, `fill:${AZ};stroke:none`, 6).setAttribute('class', 'fill'); });
      // Vercel
      const vc = el('g', { class: 'vc' }, svg);
      rr(vc, 900, 340, 828, 300, 'fill:#FFFFFF;stroke:#BEC4D2;stroke-width:1.5', 20);
      el('image', { href: 'assets/logos/vercel-mark.svg', x: 930, y: 368, width: 38, height: 33 }, vc); tt(vc, 982, 398, 'Vercel', 'font:600 34px var(--f-display);letter-spacing:-0.03em;fill:#08070B');
      tt(vc, 1698, 395, 'Ten small machines, all at once', FT(26, GR), 'end');
      const vt = el('g', { class: 'vt' }, vc); tt(vt, 1330, 468, '60 s of graphics', FT(30)); tt(vt, 1330, 506, 'back in about 80 s', FT(30)); tt(vt, 1330, 590, '$0', FT(52, DEEP)); tt(vt, 1404, 589, 'on the free plan', FT(26, GR));
      // the bill
      const bill = el('g', { class: 'bill' }, svg);
      const n = tt(bill, 640, 540, '$6.64', 'font:400 120px var(--f-display);letter-spacing:-0.06em;fill:#08070B', 'middle'); n.id = 'bill-n';
      tt(bill, 640, 586, 'Total GPU rent', FM(20), 'middle'); tt(bill, 640, 614, 'since 22 November', FM(20), 'middle');
      // the jobs: two in the Mac, six that wait
      F.forEach((f, k) => {
        const c = el('g', { class: 'chipj', 'data-k': k }, svg); thumb(c, `media/${f}.jpg`, 52, 92, 8, '#FFFFFF');
        const t = tick(c, 22, -42, 13);
        if (k < 2) { place(c, 69, 182 + k * 128, .96); t.remove(); } else place(c, 28 + (k - 2) * 70, 530);
      });
    };

    buildStrip(); buildDial();
  }

  // trio: the real take as a timeline
  let strip;
  function buildStrip() {
    const svg = document.getElementById('strip'), T = window.RAW_TIMELINE; if (!svg || !T) return;
    const W = 1728, S = W / T.raw_duration, env = T.envelope, dt = T.raw_duration / env.length, H = 84, y0 = 8;
    const ghost = K.el('g', { class: 'ghost' }, svg), keep = K.el('g', { class: 'keep' }, svg);
    const bars = (g, a, b, off, col) => { let d = ''; for (let i = Math.floor(a / dt); i < b / dt; i += 2) { const h = Math.max(3, Math.min(1, (env[i] || 0)) * (H - 22)), x = i * dt * S - off; d += `M${x.toFixed(1)} ${(y0 + H / 2 - h / 2).toFixed(1)}v${h.toFixed(1)}`; } K.el('path', { d, stroke: col, 'stroke-width': 2.2, fill: 'none', 'stroke-linecap': 'round' }, g); };
    K.rr(ghost, 0, y0, W, H, 'fill:#DBDCD7;stroke:none', 12); bars(ghost, 0, T.raw_duration, 0, '#909092');
    let acc = 0; strip = { segs: [], S, W, T };
    T.keep_segments.forEach(([a, b]) => { const g = K.el('g', {}, keep), w = (b - a) * S; K.rr(g, 0, y0, w, H, `fill:${DEEP};stroke:#EFEBE7;stroke-width:2`, 8); bars(g, a, b, a * S, '#FFFFFF'); strip.segs.push({ g, x: a * S, pack: acc }); acc += w; mover(g, strip.segs.at(-1).pack, 0); });
    strip.packed = acc;
    const t = K.tt(svg, W, -26, '0:57', 'font:400 92px var(--f-display);letter-spacing:-0.05em;fill:#034C7C;font-variant-numeric:tabular-nums', 'end'); strip.time = t;
    const l = K.tt(svg, acc + 30, y0 + 52, 'Dead space and retakes out', 'font:400 26px var(--f-text);fill:#39383D'); strip.lab = l;
    K.el('rect', { x: 0, y: y0, width: W, height: H, rx: 12, fill: 'none', stroke: ICE, 'stroke-width': 1.5, 'stroke-dasharray': '5 7', class: 'outline' }, svg);
    ghost.setAttribute('opacity', 0);
  }

  // clock: 24 hours round a dial
  const hrs = h => { const [a, b] = h.split(':').map(Number); return a + b / 60; };
  function buildDial() {
    const svg = document.getElementById('dial'); if (!svg) return; const c = 360, R = 296;
    const pt = (h, r) => { const a = h / 24 * 2 * Math.PI - Math.PI / 2; return [c + r * Math.cos(a), c + r * Math.sin(a)]; };
    K.el('circle', { cx: c, cy: c, r: R, fill: '#F3F4F6', stroke: ICE, 'stroke-width': 2 }, svg);
    for (let h = 0; h < 24; h++) { const [x1, y1] = pt(h, R - (h % 6 ? 12 : 22)), [x2, y2] = pt(h, R - 2); K.el('line', { x1, y1, x2, y2, stroke: h % 6 ? ICE : GR, 'stroke-width': h % 6 ? 2 : 3 }, svg); }
    [[0, 'Midnight', 0, 46], [6, '6am', -46, 8], [12, 'Noon', 0, -32], [18, '6pm', 46, 8]].forEach(([h, t, dx, dy]) => { const [x, y] = pt(h, R - 24); K.tt(svg, x + dx, y + dy, t, 'font:400 22px var(--f-mono);letter-spacing:.06em;fill:#39383D', 'middle'); });
    K.el('path', { id: 'sweep', d: '', fill: 'none', stroke: '#A5D4F2', 'stroke-width': 18 }, svg);
    const hand = K.el('g', { id: 'hand' }, svg); K.el('line', { x1: 0, y1: -126, x2: 0, y2: -196, stroke: INK, 'stroke-width': 7, 'stroke-linecap': 'round' }, hand);
    const num = K.tt(svg, c, c + 30, '24:00', 'font:400 86px var(--f-display);letter-spacing:-0.045em;fill:#08070B;font-variant-numeric:tabular-nums', 'middle'); num.id = 'dial-n';
    document.querySelectorAll('#log .lg-r').forEach(r => { const [x, y] = pt(hrs(r.dataset.h), R); const g = K.el('g', { class: 'ev', 'data-h': r.dataset.h, transform: `translate(${x} ${y})` }, svg); K.el('circle', { r: 17, fill: r.classList.contains('post') ? DEEP : AZ, stroke: '#EFEBE7', 'stroke-width': 5 }, g); });
    dialTo(24);
  }
  function dialTo(h) {
    const c = 360, R = 296, a = h / 24 * 2 * Math.PI - Math.PI / 2, n = document.getElementById('dial-n');
    document.getElementById('hand').setAttribute('transform', `translate(${c} ${c}) rotate(${h * 15})`);
    document.getElementById('sweep').setAttribute('d', h >= 23.99 ? `M${c} ${c - R} A${R} ${R} 0 1 1 ${c - .1} ${c - R}` : `M${c} ${c - R} A${R} ${R} 0 ${h > 12 ? 1 : 0} 1 ${c + R * Math.cos(a)} ${c + R * Math.sin(a)}`);
    const m = Math.floor(h * 60 + .01), q = h >= 23.99 ? m : Math.floor(m / 5) * 5; n.textContent = String(Math.floor(q / 60)).padStart(2, '0') + ':' + String(q % 60).padStart(2, '0');
  }

  /* ---------- timelines ---------- */
  M.title = (s, tl) => {
    tl.fromTo($(s, '.dawn'), { yPercent: 0, y: 0 }, { yPercent: -101, duration: 3.2, ease: 'power2.inOut' }, 0);
    tl.from($(s, '.lockup'), { opacity: 0, duration: 1 }, .5).from($(s, '.sky-mono'), { opacity: 0, duration: .8 }, .9);
    tl.from($$(s, '.ln > span'), { yPercent: 112, duration: 1.15, ease: 'power4.out', stagger: .22 }, 1.0);
    tl.from($(s, '.sky-sub'), { opacity: 0, y: 20, duration: .9, ease: EASE }, 2.0);
    tl.from($(s, '.skyfilm'), { opacity: 0, duration: 2.4, ease: 'power1.inOut' }, 1.4).from($(s, '.sun'), { y: 420, opacity: 0, duration: 3.4, ease: 'power2.out' }, .6);
    G.to($(s, '.sun'), { x: 460, duration: 26, ease: 'sine.inOut', yoyo: true, repeat: -1 });
  };

  M.about = (s, tl) => {
    rise(tl, [$(s, '.title')]);
    tl.fromTo($(s, '.me img'), { clipPath: 'inset(100% 0% 0% 0% round 20px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', duration: 1.1, ease: 'power3.inOut' }, .2);
    tl.from($(s, '.me figcaption'), { opacity: 0, duration: .5 }, 1.2).from($(s, '.role-k'), { opacity: 0, duration: .5 }, .7);
    tl.from($(s, '.role-line'), { scaleX: 0, duration: 2.1, ease: 'power1.inOut' }, .9);
    $$(s, '.role').forEach((r, k) => { const t = 1.15 + k * .65; tl.from(r, { opacity: 0, y: 46, duration: .7, ease: EASE }, t).from($(r, '.logo'), { opacity: 0, scale: .86, transformOrigin: 'left center', duration: .6, ease: 'back.out(1.6)' }, t + .22).from($(r, '.d'), { opacity: 0, duration: .4 }, t + .45); });
  };

  M.why = (s, tl) => {
    rise(tl, [$(s, '.title')]);
    const [a, b] = $$(s, 'path.e'), [ha, hb] = $$(s, '.head'), fades = $$(s, '.fade'), La = a.getTotalLength(), Lb = b.getTotalLength(), p = { t: 0 };
    // both heads share one x, so the race is fair
    const yAt = (path, L, x) => { let lo = 0, hi = L; for (let i = 0; i < 22; i++) { const m = (lo + hi) / 2; path.getPointAtLength(m).x < x ? lo = m : hi = m; } return { l: lo / L, y: path.getPointAtLength(lo).y }; };
    const X0 = 120, X1 = 1240; let cross = 0; for (let x = X0; x < X1; x += 2) if (yAt(a, La, x).y > yAt(b, Lb, x).y) { cross = x; break; }
    const set = () => { const x = X0 + (X1 - X0) * p.t, A = yAt(a, La, x), B = yAt(b, Lb, x); a.style.strokeDashoffset = 1 - A.l; b.style.strokeDashoffset = 1 - B.l; ha.setAttribute('cx', x); ha.setAttribute('cy', A.y); hb.setAttribute('cx', x); hb.setAttribute('cy', B.y); };
    cleanup.push(() => { a.style.strokeDashoffset = b.style.strokeDashoffset = ''; p.t = 1; ha.setAttribute('cx', X1); ha.setAttribute('cy', 500); hb.setAttribute('cx', X1); hb.setAttribute('cy', 70); });
    set(); tl.from($$(s, '.grid-line'), { opacity: 0, duration: .5 }, .3).from([ha, hb], { opacity: 0, duration: .3 }, .6);
    const xc = (cross - X0) / (X1 - X0), c = $(s, '.cross'); c.setAttribute('cx', cross); c.setAttribute('cy', yAt(a, La, cross).y);
    tl.to(p, { t: xc, duration: 1.9, ease: 'power1.in', onUpdate: set }, .8).to(p, { t: 1, duration: 1.7, ease: 'power2.out', onUpdate: set }, 2.95);
    tl.fromTo(c, { attr: { r: 8 }, opacity: 1 }, { attr: { r: 70 }, opacity: 0, duration: 1.1, ease: 'power2.out', immediateRender: false }, 2.7);
    const T = q => fades.filter(f => f.textContent === q);
    tl.from(T('Then'), { opacity: 0, duration: .4 }, .7).from(T('Now'), { opacity: 0, duration: .4 }, 4.2).from(T('Cost to execute'), { opacity: 0, x: -24, duration: .6 }, 4.1).from(T('Attention + trust'), { opacity: 0, x: -24, duration: .6 }, 4.5).from(T('Scarce · where the edge is'), { opacity: 0, duration: .6 }, 4.9);
    tl.to(hb, { attr: { r: 18 }, duration: .35, yoyo: true, repeat: 1, ease: 'power2.out' }, 4.6);
  };

  M.gtm = (s, tl) => {
    rise(tl, [$(s, '.title')]); const st = $$(s, '.stat');
    st.forEach((d, k) => {
      const v = $(d, '.v'), n = +v.dataset.n, post = v.dataset.post || ''; tl.from(d, { opacity: 0, y: 30, duration: .6, ease: EASE }, .4 + k * .28);
      count(tl, v, 0, n, k === 3 ? 2.2 : 1.1, .45 + k * .28, v.dataset.fmt === 'm' ? x => Math.round(x) + 'K' : x => Math.round(x) + post);
    });
    tl.from($(s, '.wall2'), { opacity: 0, duration: .9 }, .2);
    $$(s, '.wcol').forEach((c, k) => {
      const w = $$(c, '.w'), P = 413, N = w.length * P, dir = +c.dataset.dir, o = { v: 0 };
      const set = () => w.forEach((t, i) => { t.style.transform = `translateY(${((i * P + 130 + k * 40 + dir * o.v + N * 10) % N) - P}px)`; });
      set(); G.to(o, { v: N, duration: 58 + k * 6, ease: 'none', repeat: -1, onUpdate: set });
      cleanup.push(() => w.forEach(t => { t.style.transform = ''; }));
    });
  };

  M.proof = (s, tl) => {
    const F = window.FOLL, clip = $(s, '#foll-clip-r'), head = $(s, '#foll-head'), num = $(s, '#foll-now'), notes = $$(s, '.note');
    rise(tl, [$(s, '.title'), $(s, '.chart-num')]);
    const end = F.pts.at(-1), p = { x: F.pts[0][0] }, final = num.textContent;
    const set = () => {
      let i = F.pts.findIndex(q => q[0] >= p.x); if (i < 1) i = 1; const a = F.pts[i - 1], b = F.pts[i], f = Math.min(1, Math.max(0, (p.x - a[0]) / (b[0] - a[0])));
      const y = a[1] + (b[1] - a[1]) * f, v = F.vals[i - 1] + (F.vals[i] - F.vals[i - 1]) * f;
      clip.setAttribute('width', p.x - F.L + 10); head.setAttribute('cx', p.x); head.setAttribute('cy', y); num.textContent = fmt(Math.max(300, v));
    };
    set(); cleanup.push(() => { p.x = end[0]; set(); clip.setAttribute('width', F.R - F.L + 40); num.textContent = final; });
    let t = .5, x = p.x; const span = end[0] - x;
    [...notes.map(n => +n.dataset.x), end[0]].forEach((nx, k) => {
      const d = Math.max(.2, 2.7 * (nx - x) / span); tl.to(p, { x: nx, duration: d, ease: k === 0 ? 'power1.out' : 'power1.inOut', onUpdate: set }, t); t += d; x = nx;
      if (notes[k]) { tl.fromTo(head, { attr: { r: 24 } }, { attr: { r: 11 }, duration: .4, ease: 'power2.out', immediateRender: false }, t); tl.from(notes[k], { opacity: 0, y: 14, duration: .35, ease: EASE }, t); const P = $$(s, `.pop[data-note="${k}"]`); if (P.length) { tl.from(P, { opacity: 0, scale: .3, transformOrigin: k < 3 ? '50% 120%' : '130% 50%', duration: .4, ease: 'back.out(1.5)', stagger: .1 }, t + .05); P.forEach(e => cue(tl, $(e, 'video'), t + .05)); t += .15; } t += .25; }
    });
    tl.from($(s, '.chart-side'), { opacity: 0, y: 30, duration: .7, ease: EASE }, t - .2);
  };

  M.loop = (s, tl) => {
    const nodes = $$(s, '.n'), box = $(s, '.loopfilm'), film = $(box, 'video');
    rise(tl, [$(s, '.title')]); draw(tl, $(s, '.ring'), 1.5, .3);
    tl.from(nodes, { opacity: 0, scale: .86, transformOrigin: '50% 50%', duration: .5, ease: 'back.out(1.5)', stagger: .12 }, .5).from($$(s, '.chev'), { opacity: 0, duration: .3, stagger: .12 }, .7).from($$(s, '.ctr'), { opacity: 0, duration: .6, stagger: .15 }, 1.3).from($(s, '.legend'), { opacity: 0, duration: .5 }, 1.6);
    pop(tl, box, 1.5); film.dataset.wait = 1; cue(tl, film, 2.0); tl.add(() => { delete film.dataset.wait; }, 2.02); cleanup.push(() => { delete film.dataset.wait; });
    // after the second press only the two demo stages play
    follow(film, nodes, t => { if (s.dataset.stepped !== '1' || film.seeking) return; if (t >= 2 && t < 7.9) film.currentTime = 8; else if (t >= 9.95) film.currentTime = 0; });
  };
  function pulse(tl, r, t) { const c = getComputedStyle(r); tl.fromTo(r, { stroke: AZ, strokeWidth: 9 }, { stroke: c.stroke, strokeWidth: parseFloat(c.strokeWidth), duration: .9, ease: 'power2.out', immediateRender: false }, t); }
  STEP.loop = (s, tl) => {
    const nodes = $$(s, '.n');
    const film = $(s, '.loopfilm video'); try { film.currentTime = 0; } catch (e) {} film.play().catch(() => {});
    tl.to($(s, '.swap.a'), { opacity: 0, y: -30, duration: .4, ease: 'power2.in' }, 0).fromTo($(s, '.swap.b'), { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .6, ease: EASE }, .35);
    nodes.forEach((n, k) => {
      const on = k === 0 || k === 4, r = $(n, 'rect');
      if (on) tl.to(r, { fill: '#FFFFFF', stroke: AZ, strokeWidth: 5, duration: .5 }, .3).to(n, { scale: 1.12, transformOrigin: '50% 50%', duration: .7, ease: 'back.out(1.6)' }, .3);
      else tl.to(r, { fill: n.classList.contains('human') ? '#A9BCC9' : '#EEECE9', stroke: '#DBDCD7', duration: .5 }, .2).to($$(n, 'text'), { opacity: n.classList.contains('human') ? .75 : .4, duration: .5 }, .2);
    });
    tl.to([$(s, '.ring'), ...$$(s, '.chev')], { opacity: .35, duration: .5 }, .2).to($$(s, '.demo-tag'), { opacity: 1, duration: .5, stagger: .25 }, .8);
  };

  M.folder = (s, tl) => {
    rise(tl, [$(s, '.title')]); tl.from($$(s, '.tr'), { opacity: 0, x: -24, duration: .4, ease: EASE, stagger: .045 }, .3);
    tl.from($(s, '.toolbox'), { opacity: 0, x: 40, duration: .6, ease: EASE }, .8).from($$(s, '.tl'), { opacity: 0, y: 12, duration: .35, stagger: .035 }, 1.0).from($(s, '.ask'), { opacity: 0, scale: .94, duration: .5, ease: 'back.out(1.5)' }, 1.5);
    const got = $(s, '.got'), films = $$(got, 'video'), Q = at(got, s); tl.from(got, { opacity: 0, y: 30, duration: .5, ease: EASE }, 3.9); G.set(films, { opacity: 0 });
    const W = $(s, '#wires'), ask = $(s, '.ask'), A = at(ask, s), box = at($(s, '.toolbox'), s), word = $(s, '#ask-t'); W.innerHTML = '';
    const RUN = [['Find me ideas.', ['ig-refresh/'], ['slack', 'apify', 'ytdlp']], ['Edit this take.', ['CLAUDE.md', 'ig-ui-story/'], ['whisper', 'ffmpeg', 'hf', 'runpod', 'vercel']], ['Post it tonight.', ['queue-post/'], ['zernio']]];
    [RUN[0], RUN[2], RUN[1]].forEach(([say, files, tools], n) => {
      const last = n === 2, t = 2.1 + n * 4.1, rows = files.map(f => $(s, `[data-f="${f}"] b`)), R = at(rows.at(-1), s), ry = R.y + R.h / 2, rx = R.x + R.w;
      typed(tl, word, say, .6, t);
      const p1 = K.el('path', { d: `M${A.x} ${A.y + A.h / 2} C${A.x - 60} ${A.y + A.h / 2} ${rx + 90} ${ry} ${rx + 12} ${ry}`, class: 'e blue', pathLength: 1 }, W);
      const p2 = K.el('path', { d: `M${rx + 12} ${ry} C${rx + 250} ${ry} ${rx + 200} ${box.y + box.h * .55} ${box.x - 6} ${box.y + box.h * .55}`, class: 'e blue', pathLength: 1 }, W);
      draw(tl, p1, .45, t + .65);
      rows.forEach((r, i) => tl.to(r, { backgroundColor: AZ, color: '#FFFFFF', duration: .25 }, t + .95 + i * .25));
      const t2 = t + 1.0 + rows.length * .25; draw(tl, p2, .5, t2);
      tools.forEach((k, i) => tl.to($(s, `[data-t="${k}"]`), { borderColor: AZ, backgroundColor: '#E7F4FB', duration: .25 }, t2 + .45 + i * .13));
      // and what comes back
      const p3 = K.el('path', { d: `M${box.x - 6} ${Q.y + Q.h / 2} L${Q.x + Q.w + 12} ${Q.y + Q.h / 2}`, class: 'e blue', pathLength: 1, 'marker-end': 'url(#arr-blue)' }, W), t3 = t2 + .6 + tools.length * .13;
      draw(tl, p3, .25, t3); cue(tl, films[n], t3 + .2, n === 1 ? 1.5 : 0); tl.set(films, { opacity: i => i === n ? 1 : 0 }, t3 + .22).fromTo(got, { scale: 1.04 }, { scale: 1, duration: .5, ease: 'power2.out', immediateRender: false }, t3 + .22);
      if (!last) { const e = t + 3.85; tl.to([p1, p2, p3], { opacity: 0, duration: .2 }, e).to(rows, { backgroundColor: 'rgba(17,153,215,0)', color: DEEP, duration: .2 }, e).to(tools.map(k => $(s, `[data-t="${k}"]`)), { borderColor: '#E2E4EC', backgroundColor: '#FFFFFF', duration: .2 }, e); }
    });
    cleanup.push(() => { W.innerHTML = ''; });
  };

  M.research = (s, tl) => {
    const svg = $(s, '.diagram'), rows = [104, 210, 316, 422, 528], chips = $$(svg, '.in'), steps = $$(svg, '[data-step]'), rep = $(s, '.rep'), edges = $$(svg, 'path.e'), me = $$(svg, '.n').at(-1), pick = $(svg, '.pick');
    rise(tl, [$(s, '.title')]);
    const heads = $$(svg, '.n').slice(0, 4), inputs = $$(svg, '[data-in]');
    tl.from(heads[0], { opacity: 0, duration: .4 }, .3).from(inputs, { opacity: 0, x: -40, duration: .5, ease: EASE, stagger: .1 }, .4).from([heads[1], $(svg, '[data-skill]')], { opacity: 0, duration: .5 }, .9);
    edges.slice(0, 5).forEach((e, k) => draw(tl, e, .4, 1.1 + k * .06));
    chips.forEach((c, k) => { const y = rows[k % 5]; mover(c, 262, y, .94); const t = 1.5 + k * .22; tl.to(c, { opacity: 1, duration: .12 }, t); go(tl, c, { x: 450 }, .9, t, 'power1.inOut'); tl.to(c, { opacity: 0, duration: .05 }, t + .9); });
    steps.forEach((r, k) => tl.fromTo(r, { fill: '#F3F4F6' }, { fill: '#CDE9F8', stroke: AZ, duration: .25, immediateRender: false }, 1.9 + k * .5).to(r, { fill: '#F3F4F6', stroke: '#E2E4EC', duration: .5 }, 2.5 + k * .5));
    draw(tl, edges[5], .4, 4.5); tl.from(heads[2], { opacity: 0, duration: .4 }, 4.6); pop(tl, rep, 4.7);
    // the real report scrolls to its five ideas, and one gets picked 11.3 s into the film
    const PK = 4.9 + 5.6; cue(tl, $(rep, 'video'), 4.9, 5.7);
    draw(tl, edges[6], .5, 8.2); tl.from([heads[3], me], { opacity: 0, duration: .4 }, 8.2);
    mover(pick, 1250, 320, .6); tl.to(pick, { opacity: 1, duration: .2 }, PK + .5); go(tl, pick, { x: 1352, s: .94 }, .6, PK + .5); go(tl, pick, { x: 1500, s: .7 }, .45, PK + 1.5, 'power2.in'); tl.to(pick, { opacity: 0, duration: .12 }, PK + 1.82);
    tl.fromTo(me, { scale: 1.1, transformOrigin: '50% 50%' }, { scale: 1, duration: .7, ease: 'elastic.out(1,.6)', immediateRender: false }, PK + 1.85);
    const cap = $$(svg, '.fade'); tl.from(cap, { opacity: 0, duration: .4 }, 5.2);
  };

  M.edit = (s, tl) => {
    const svg = $(s, '.diagram'), C = $$(s, '.ec'), cap = $$(svg, '.ecap'), tag = $$(svg, '.etag'), hop = $$(svg, '.hop'), said = $$(svg, '.said'), V = C.map(c => $(c, 'video'));
    rise(tl, [$(s, '.title')]); tl.from($(s, '.legend'), { opacity: 0, duration: .5 }, .6);
    // each step arrives with its film already doing the job
    [.4, 1.7, 3.6, 6.2, 7.6].forEach((t, k) => { if (k) draw(tl, hop[k - 1], .3, t - .15); pop(tl, C[k], t); tl.from(cap[k], { opacity: 0, duration: .4 }, t + .25); if (k === 1 || k === 2) tl.from(tag[k - 1], { opacity: 0, duration: .3 }, t + .2); if (k < 4) cue(tl, V[k], t + .1, k === 2 ? .8 : 0); });
    draw(tl, $(svg, '.brk'), .6, 4.2); tl.from($(svg, '.one'), { opacity: 0, duration: .4 }, 4.5);
    // the note I type, what it changed, then the same note going back into the skill
    typed(tl, $(s, '#fb-t'), 'The diagram is tiny. Zoom right in on it.', 1.5, 8.1); tl.from($(C[4], '.clip'), { opacity: 0, duration: .4 }, 9.8); cue(tl, V[4], 9.8);
    draw(tl, $(svg, '.back'), 1.3, 12.6, 'power1.inOut'); tl.fromTo(C[2], { boxShadow: '0 0 0 0px rgba(17,153,215,0)' }, { boxShadow: '0 0 0 8px rgba(17,153,215,1)', duration: .35, yoyo: true, repeat: 1, repeatDelay: .7, ease: 'power2.out' }, 13.85).from(said, { opacity: 0, y: 14, duration: .5, stagger: .15 }, 13.9);
  };

  M.trio = (s, tl) => {
    rise(tl, [$(s, '.title')]); tl.from($$(s, '.phone'), { opacity: 0, y: 70, duration: .8, ease: EASE, stagger: .18 }, .3);
    if (!strip) return; const g = $(s, '.ghost'), o = { v: strip.T.raw_duration }, mm = v => Math.floor(Math.round(v) / 60) + ':' + String(Math.round(v) % 60).padStart(2, '0');
    const end = strip.time.textContent, p = { x: strip.W - 10 }; strip.time.textContent = mm(o.v);
    strip.segs.forEach(q => { q.g._p.x = q.x; place(q.g, q.x, 0); });
    tl.fromTo(g, { opacity: 0 }, { opacity: 1, duration: .5 }, .5).from($(s, '.keep'), { opacity: 0, duration: .5 }, 1.2).from(strip.time, { opacity: 0, duration: .4 }, .7).from($(s, '.outline'), { opacity: 0, duration: .3 }, 2.2).from(strip.lab, { opacity: 0, duration: .5 }, 4.0);
    tl.to(g, { opacity: 0, duration: .7 }, 2.2); strip.segs.forEach((q, k) => go(tl, q.g, { x: q.pack }, 1.1, 2.35 + k * .06, 'power3.inOut'));
    tl.to(o, { v: strip.T.basic_duration, duration: 1.5, ease: 'power2.inOut', onUpdate: () => { strip.time.textContent = mm(o.v); } }, 2.4);
    cleanup.push(() => { strip.time.textContent = end; strip.segs.forEach(q => { q.g._p.x = q.pack; place(q.g, q.pack, 0); }); });
  };

  M.compute = (s, tl) => {
    const svg = $(s, '.diagram'), C = $$(svg, '.chipj'), ticks = C.map(c => $(c, '.tk')).filter(Boolean), slot = $$(svg, '.slot .fill'), job = $$(svg, '.job .fill'), ten = $(s, '.ten video'), gpu = $(s, '.gpu'), bill = $(svg, '#bill-n');
    rise(tl, [$(s, '.title')]);
    const bar = (r, a, b, d, t, e = 'none') => tl.fromTo(r, { attr: { width: 268 * 0 + a } }, { attr: { width: b }, duration: d, ease: e }, t);
    tl.from($(svg, '.mac'), { opacity: 0, y: 30, duration: .6, ease: EASE }, .3);
    // two jobs take the two slots, the rest pile up
    C.forEach((c, k) => { const home = k < 2 ? [69, 182 + k * 128, .96] : [28 + (k - 2) * 70, 530, 1]; mover(c, home[0] - (k < 2 ? 200 : 0), home[1] + (k < 2 ? 0 : 150), home[2]); G.set(c, { opacity: 0 }); const t = k < 2 ? .9 + k * .25 : 1.5 + (k - 2) * .16; tl.to(c, { opacity: 1, duration: .2 }, t); go(tl, c, { x: home[0], y: home[1] }, .5, t, 'power3.out'); });
    bar(slot[0], 0, 70, 3.2, 1.3); bar(slot[1], 0, 46, 3.0, 1.5);
    tl.from($(svg, '.full'), { opacity: 0, scale: .4, transformOrigin: '50% 50%', duration: .4, ease: 'back.out(2)' }, 2.1).from($(svg, '.q-wait'), { opacity: 0, duration: .3 }, 1.5);
    G.set(ticks, { opacity: 0 }); G.set($(svg, '.q-done'), { opacity: 0 });
    // Claude steps in and the rented machines appear
    tl.from($(svg, '.cl'), { opacity: 0, scale: .6, transformOrigin: '50% 34%', duration: .55, ease: 'back.out(1.7)' }, 3.0);
    draw(tl, $(svg, '.w0'), .4, 3.1); draw(tl, $(svg, '.w1'), .5, 3.5); draw(tl, $(svg, '.w2'), .5, 3.9);
    tl.from($(svg, '.rp'), { opacity: 0, x: 60, duration: .6, ease: EASE }, 3.6).from(gpu, { opacity: 0, x: 60, duration: .6, ease: EASE }, 3.6).from([$(svg, '.vc'), $(s, '.ten')], { opacity: 0, x: 60, duration: .6, ease: EASE }, 4.0).from($(svg, '.bill'), { opacity: 0, duration: .4 }, 3.8);
    G.set(ten, { clipPath: 'inset(0% 0% 100% 0%)' }); cue(tl, $(gpu, 'video'), 5.5);
    // the bill runs while the GPU runs
    const b = { v: 0 }, endB = bill.textContent; bill.textContent = '$0.00'; tl.to(b, { v: 6.64, duration: 5, ease: 'power1.inOut', onUpdate: () => { bill.textContent = '$' + b.v.toFixed(2); } }, 4.9); cleanup.push(() => { bill.textContent = endB; });
    // two jobs to the GPU, two to Vercel (each one split across ten machines), two into the freed slots
    const fly = (c, t, gx, gy) => { go(tl, c, { x: 636, y: 205, s: .8 }, .55, t, 'power2.inOut'); go(tl, c, { x: gx, y: gy, s: .9 }, .55, t + .6, 'power2.inOut'); };
    fly(C[2], 4.4, 1113, 200); fly(C[3], 4.75, 1113, 200); tl.to([C[2], C[3]], { opacity: 0, duration: .2 }, 5.95);
    bar(job[0], 0, 368, 2.6, 5.9, 'power1.inOut'); bar(job[1], 0, 368, 3.1, 6.1, 'power1.inOut');
    [4, 5].forEach((i, n) => {
      const t = 5.1 + n * 1.9; fly(C[i], t, 1113, 522); tl.to(C[i], { opacity: 0, duration: .12 }, t + 1.15);
      tl.fromTo(ten, { clipPath: 'inset(0% 0% 100% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: .9, ease: 'power1.inOut', immediateRender: false }, t + 1.15);
    });
    tl.from($(svg, '.vt'), { opacity: 0, duration: .5 }, 7.2);
    // everything comes home finished
    tl.to($(svg, '.q-wait'), { opacity: 0, duration: .3 }, 8.4).to($(svg, '.q-done'), { opacity: 1, duration: .3 }, 8.5);
    [2, 3, 4, 5].forEach((i, n) => { const t = 8.3 + n * .28, c = C[i], from = i < 4 ? [1113, 200] : [1113, 522]; tl.add(() => { c._p.x = from[0]; c._p.y = from[1]; }, t); tl.to(c, { opacity: 1, duration: .15 }, t + .02); tl.fromTo(c._p, { x: from[0], y: from[1], s: .9 }, { x: 28 + (i - 2) * 70, y: 530, s: 1, duration: .8, ease: 'power2.inOut', immediateRender: false, onUpdate: () => place(c, c._p.x, c._p.y, c._p.s) }, t + .02); });
    bar2(tl, slot[0], 70, 268, 3.6, 4.6); bar2(tl, slot[1], 46, 268, 4.2, 4.6);
    tl.to(ticks, { opacity: 1, duration: .25, stagger: .12 }, 9.9).to($(svg, '.full'), { opacity: 0, duration: .3 }, 8.9);
  };
  const bar2 = (tl, r, a, b, d, t) => tl.fromTo(r, { attr: { width: a } }, { attr: { width: b }, duration: d, ease: 'power1.inOut', immediateRender: false }, t);

  M.styles = (s, tl) => {
    const f = $$(s, '.fcard'); rise(tl, [$(s, '.title')]); $$(s, '.sync3').forEach(v => { try { v.currentTime = 0; } catch (e) {} });
    tl.from(f[0], { opacity: 0, y: 60, duration: .7, ease: EASE }, .3);
    // one take, then two more versions slide out from behind it
    tl.from(f[1], { x: -310, duration: .9, ease: 'power3.inOut' }, 1.4).from(f[2], { x: -620, duration: 1.1, ease: 'power3.inOut' }, 1.4).from([f[1], f[2]], { opacity: 0, duration: .01 }, 1.4);
    f.forEach((c, k) => { const b = $(c, '.cap b'); tl.from($(c, '.cap'), { opacity: 0, duration: .4 }, k ? 2.3 : 1.0); count(tl, b, 0, +b.dataset.n, 1.1, (k ? 2.3 : 1.0), x => Math.round(x) + 'K'); });
    tl.from($(s, '.more-k'), { opacity: 0, y: 24, duration: .6, ease: EASE }, 3.3).from($$(s, '.mcard'), { opacity: 0, y: 50, duration: .6, ease: EASE, stagger: .14 }, 3.5);
  };

  M.post = (s, tl) => {
    const svg = $(s, '.diagram'), mini = $$(svg, '.mini'), pt = $$(svg, '.ptick'), plat = $$(svg, '[data-plat]'), E = $$(svg, 'path.e'), hop = $$(svg, '.hop'), out = E.filter(e => e.dataset.pe !== undefined), cap = $$(svg, '.pcap'), ap = $(svg, '.appr'), z = $(svg, '.zer');
    rise(tl, [$(s, '.title')]); pop(tl, $(s, '.pp'), .3); tl.from(cap[0], { opacity: 0, duration: .4 }, .5); draw(tl, hop[0], .25, .8); pop(tl, $(s, '.pq'), .9); tl.from(cap[1], { opacity: 0, duration: .4 }, 1.1);
    tl.from(ap, { opacity: 0, y: 26, duration: .5, ease: EASE }, 1.3); draw(tl, hop[1], .5, 1.6); tl.from(z, { opacity: 0, y: 26, duration: .5, ease: EASE }, 1.7).from(plat, { opacity: 0, x: 40, duration: .45, ease: EASE, stagger: .07 }, 1.9).from($$(svg, '.fade'), { opacity: 0, duration: .4 }, 2.2);
    // each Schedule click in the film sends one platform on its way
    const C0 = 2.0, hit = k => C0 + 2.02 + k * .92; cue(tl, $(s, '.pq video'), C0); G.set(pt, { scale: 0, transformOrigin: '50% 50%' });
    [0, 1, 3, 2, 4, 5].forEach((p, k) => { const t = hit(k), q = t + .62; tl.fromTo(ap, { scale: 1.035, transformOrigin: '50% 50%' }, { scale: 1, duration: .45, ease: 'power2.out', immediateRender: false }, t); tl.set(mini[p], { opacity: 1 }, t + .06); along(tl, mini[p], hop[1], .5, t + .05); draw(tl, out[p], .7, q, 'power1.inOut'); along(tl, mini[p], out[p], .7, q); tl.to(mini[p], { opacity: 0, duration: .15 }, q + .68).to(pt[p], { scale: 1, duration: .35, ease: 'back.out(2.2)' }, q + .74); });
  };

  M.leads = (s, tl) => {
    const L = $$(s, '.lf'), ui = L.map(l => $(l, '.ui')); rise(tl, [$(s, '.title')]);
    tl.from(L, { opacity: 0, y: 40, duration: .55, ease: EASE, stagger: .09 }, .3).from($$(s, '.bt'), { opacity: 0, y: 18, duration: .5, ease: EASE, stagger: .12 }, .9);
    const on = (k, t) => { tl.to(ui[k], { borderColor: AZ, boxShadow: '0 0 0 5px rgba(17,153,215,.9)', y: -10, duration: .3, ease: EASE }, t); if (k < 4) return d => tl.to(ui[k], { borderColor: ICE, boxShadow: '0 0 0 0px rgba(17,153,215,0)', y: 0, duration: .3 }, d); return () => {}; };
    const pop = (q, t) => tl.from($(s, q), { opacity: 0, y: 14, scale: .92, transformOrigin: 'left bottom', duration: .4, ease: 'back.out(1.6)' }, t);
    cue(tl, $(s, '.reel video'), 1.55); let t = 1.7, off = on(0, t); typed(tl, $(s, '.cm.kw .typed'), 'Steve', .6, t + .35); pop('.cm.reply', t + 1.3); t += 2.0; off(t);
    off = on(1, t); pop('.dm .bub', t + .25); pop('.dm .dm-btn', t + .8); tl.to($(s, '.dm-btn'), { scale: .9, backgroundColor: INK, color: '#FFFFFF', transformOrigin: 'center', duration: .16, yoyo: true, repeat: 1 }, t + 1.35); pop('.dm .bub.link', t + 1.75); t += 2.4; off(t);
    off = on(2, t); typed(tl, $(s, '.gate .typed'), 'you@somewhere.com', .9, t + .3); tl.to($(s, '.gate .go'), { scale: .94, duration: .14, yoyo: true, repeat: 1 }, t + 1.4); t += 1.8; off(t);
    off = on(3, t); const gv = $(s, '.guide video'); tl.fromTo(gv, { opacity: .12, scale: 1.12, filter: 'blur(9px)' }, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: .8, ease: EASE }, t + .15); cue(tl, gv, t + .2); t += 2.4; off(t);
    on(4, t); const env = $(s, '.env'); tl.from([$(env, 'rect'), $(env, '.flap')], { x: -90, y: 50, opacity: 0, duration: .7, ease: EASE }, t + .15).from($(env, '.trail'), { opacity: 0, duration: .3 }, t + .5).from([$(env, '.ok'), $(env, '.tick')], { opacity: 0, scale: 0, transformOrigin: '50% 50%', duration: .4, ease: 'back.out(2)' }, t + .8).from($(s, '.mail .mrow'), { opacity: 0, duration: .35 }, t + .9);
    const n = $(s, '#list-n'); n.textContent = '4,025'; tl.add(() => { n.textContent = '4,026'; }, t + 1.4).fromTo(n, { color: AZ, scale: 1.25, transformOrigin: 'left bottom' }, { color: INK, scale: 1, duration: .7, ease: EASE, immediateRender: false }, t + 1.4); cleanup.push(() => { n.textContent = '4,026'; });
    tl.to(ui[4], { borderColor: ICE, boxShadow: '0 0 0 0px rgba(17,153,215,0)', y: 0, duration: .5 }, t + 2.3);
  };

  M.clock = (s, tl) => {
    const rows = $$(s, '.lg-r'), ev = $$(s, '.ev'), o = { h: 0 }; rise(tl, [$(s, '.title')]); tl.from($(s, '.dial'), { opacity: 0, scale: .94, transformOrigin: '50% 50%', duration: .7, ease: EASE }, .2).from($(s, '.legend'), { opacity: 0, duration: .5 }, .8);
    dialTo(0); cleanup.push(() => dialTo(24)); const T0 = .8, H0 = hrs(rows[0].dataset.h), QUICK = 1.5, HOUR = .625, when = h => T0 + QUICK + (h - H0) * HOUR, END = when(24);
    // quick through the night, slowing to the steady pace just as the first job lands
    const m = QUICK / HOUR / H0, slow = u => (2 - m) * u + (m - 1) * u * u, turn = () => dialTo(o.h);
    tl.to(o, { h: H0, duration: QUICK, ease: slow, onUpdate: turn }, T0).to(o, { h: 24, duration: END - when(H0), ease: 'none', onUpdate: turn }, when(H0));
    rows.forEach((r, k) => { const t = when(hrs(r.dataset.h)); tl.from(r, { opacity: 0, x: 40, duration: .45, ease: EASE }, t); G.set(ev[k].firstChild, { attr: { r: 0 } }); tl.to(ev[k].firstChild, { attr: { r: 17 }, duration: .5, ease: 'back.out(3)' }, t); });
    // the phone plays whatever has just gone out
    const day = $(s, '.day'), F = $$(day, 'video'); G.set(F, { opacity: 0 });
    F.forEach((v, i) => { const t = when(hrs(v.dataset.h)); cue(tl, v, t); tl.set(F, { opacity: j => j === i ? 1 : 0 }, t + .04); if (i) tl.fromTo(day, { scale: 1.05 }, { scale: 1, duration: .45, ease: 'power2.out', immediateRender: false }, t + .04); if (F[i - 1]) tl.add(() => F[i - 1].pause(), t + .3); });
    pop(tl, day, when(hrs(F[0].dataset.h)));
    tl.from($(s, '.log-n'), { opacity: 0, y: 16, duration: .6, ease: EASE }, END + .1);
  };

  M.dash = (s, tl) => {
    rise(tl, [$(s, '.title')]); $$(s, '.tile').forEach((d, k) => { tl.from(d, { opacity: 0, y: 30, duration: .55, ease: EASE }, .3 + k * .12); const v = $(d, '.v'); count(tl, v, 0, +v.dataset.n, 1.9, .4 + k * .12); });
    $$(s, '.panel').forEach((p, k) => {
      const t = 1.1 + k * .5; tl.from(p, { opacity: 0, y: 30, duration: .55, ease: EASE }, t);
      $$(p, '.tp').forEach((c, i) => { const n = $(c, 'b'), q = t + .25 + i * .16; tl.from(c, { opacity: 0, y: 34, duration: .55, ease: EASE }, q); count(tl, n, 0, +n.dataset.v, 1.4, q + .1, v => Math.round(v / 1000) + 'K'); });
      const b = $$(p, '.bar'), v = $$(p, '.val'); if (!b.length) return; const x = +b[0].getAttribute('x'); b.forEach((r, i) => { const w = +r.getAttribute('width'), q = t + .35 + i * .12; tl.from(r, { attr: { width: 0 }, duration: 1.2, ease: 'power3.out' }, q); tl.from(v[i], { attr: { x: x + 12 }, opacity: 0, duration: 1.2, ease: 'power3.out' }, q); count(tl, v[i], 0, +v[i].dataset.v, 1.2, q); });
    });
  };

  M.close = (s, tl) => {
    tl.from($(s, '.lockup'), { opacity: 0, duration: .7 }, .2).from($(s, '.close-mono'), { opacity: 0, duration: .5 }, .4).from($(s, '.close-title'), { opacity: 0, y: 50, duration: .9, ease: EASE }, .5).from([$(s, '.close-handle'), $(s, '.repo-cta'), $(s, '.repo-url')], { opacity: 0, y: 20, duration: .6, ease: EASE, stagger: .15 }, 1.1);
    const svg = $(s, '.diagram'), N = $$(svg, '.n'), orb = $(svg, '.orb'), ring = $(svg, 'ellipse'); draw(tl, ring, 1.4, .4); tl.from(N, { opacity: 0, scale: .8, transformOrigin: '50% 50%', duration: .45, ease: 'back.out(1.6)', stagger: .1 }, .6).from($$(svg, '.fade'), { opacity: 0, duration: .5 }, 1.3);
    // the loop never stops: the light keeps time with the film, two seconds a stage
    const film = $(s, '.closefilm video'); pop(tl, $(s, '.closefilm'), 1.2); orb.setAttribute('opacity', 1); cleanup.push(() => orb.setAttribute('opacity', 0)); tl.from(orb, { opacity: 0, duration: .4 }, 1.6);
    follow(film, N, t => { const a = t / 16 * 2 * Math.PI - Math.PI / 2; orb.setAttribute('cx', 500 + 380 * Math.cos(a)); orb.setAttribute('cy', 330 + 262 * Math.sin(a)); });
  };

  /* ---------- engine ---------- */
  function drop(slide) { const c = live.get(slide); if (!c) return; live.delete(slide); clearTimeout(c.t); c.ctx.revert(); c.clean.forEach(f => f()); if (c.step) slide.dataset.stepped = ''; }
  function enter(slide) {
    [...live.keys()].forEach(s => { if (s === slide) drop(s); else { const c = live.get(s); clearTimeout(c.t); c.t = setTimeout(() => drop(s), 480); } });
    slide.dataset.stepped = ''; api.tl = null; api.stepTl = null;
    const id = slide.dataset.m; if (!G || !id || !M[id] || (STILL && id !== 'folder' && id !== 'compute')) return;   // those two only reach their finished state through the timeline
    cleanup = []; let tl; const ctx = G.context(() => { tl = G.timeline(); M[id](slide, tl); });
    live.set(slide, { ctx, clean: cleanup }); api.tl = tl; if (STILL) tl.progress(1);
  }
  function step(slide) {               // true = the press was used up inside this slide
    const id = slide.dataset.m; if (!STEP[id] || slide.dataset.stepped === '1') return false;
    slide.dataset.stepped = '1'; let c = live.get(slide);
    if (!c) { if (!G) return false; c = { ctx: G.context(() => {}), clean: [] }; live.set(slide, c); }
    if (api.tl) api.tl.progress(1);
    c.step = true; c.ctx.add(() => { const t = G.timeline(); STEP[id](slide, t); if (STILL) t.progress(1); api.stepTl = t; });
    return true;
  }
  return Object.assign(api, { build, enter, step });
})();
