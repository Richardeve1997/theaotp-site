/* The page the stars in a buyer's check-in email open: /feedback/?r=<the email's code>&s=<1 to 5>. worker/feedback.js is the other half.
   The star that was pressed in the email is saved as soon as the page opens, so somebody who closes it straight away has still rated it. Pressing
   another star saves that one instead. Send adds the reason, and it's emailed to Rich there and then.
   On this computer only, localStorage.aotp_local_api = '8395' points it at worker/feedback-local.mjs. */
(() => {
  const LIVE = 'https://theaotp-gate.theaotp.workers.dev';
  let port = '';
  try { if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) port = localStorage.getItem('aotp_local_api') || ''; } catch (e) {}
  const API = /^\d{2,5}$/.test(port) ? 'http://localhost:' + port : LIVE;

  const $ = (id) => document.getElementById(id);
  const link = new URLSearchParams(location.search), r = link.get('r') || '';
  const inputs = [...document.querySelectorAll('.stars input')];
  const THANKS = ['', 'Thanks for telling me.', 'Thanks for telling me.', 'Thanks, that helps.', 'Thanks, that helps.', "Thanks, I'm glad you like it."];
  const ASK = ['', 'What went wrong?', 'What went wrong?', 'What would make it a 5?', 'What would make it a 5?', 'What do you like most?'];
  const count = (n) => n + (n === 1 ? ' star' : ' stars');
  let stars = 0, name = '', latest = 0, retry = 0;

  async function say(body) {
    const res = await fetch(API + '/feedback/say', { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ r, ...body }), signal: AbortSignal.timeout ? AbortSignal.timeout(15000) : undefined });
    if (!res.ok) throw Object.assign(new Error('refused'), { status: res.status });
    const answer = await res.json();
    name = answer.name;
    return answer;
  }

  function show(n, lede) {
    stars = n;
    inputs.forEach((input, i) => { input.checked = i + 1 === n; input.parentNode.classList.toggle('on', i < n); });
    $('stars').classList.remove('go'); void $('stars').offsetWidth; $('stars').classList.add('go');
    $('h1').textContent = n ? THANKS[n] : "How's it going?";
    $('ask').textContent = ASK[n] || ASK[4];
    $('why').hidden = !n;
    $('lede').textContent = lede || (n ? `That's ${count(n)}${name ? ` for the ${name}` : ''}. Press another one to change it.` : 'Press a star, from 1 to 5.');
  }

  function broken() {
    document.body.dataset.state = 'broken';
    $('stars').hidden = $('why').hidden = $('done').hidden = true;
    $('h1').textContent = "This link isn't working";
    $('lede').textContent = 'Reply to the email instead and tell me there. It comes straight to me.';
  }

  // Saves the star. Pressing three in a row only cares about the last one's answer.
  async function save(n, from) {
    const turn = ++latest;
    retry = 0;
    show(n);
    document.body.classList.add('wait');
    try {
      const now = await say(from ? { stars: n, from } : { stars: n });
      if (turn !== latest) return;
      if (now.stars === null) show(0, 'Press the star you meant.');
      else show(now.stars, now.stars === n ? '' : `You gave the ${name} ${count(now.stars)} here before. Press another one to change it.`);
    } catch (err) {
      if (turn !== latest) return;
      if (err.status === 404) return broken();
      retry = n;
      $('lede').textContent = "That didn't save. Check you're online, then press it again.";
    } finally {
      if (turn === latest) document.body.classList.remove('wait');
    }
  }

  inputs.forEach((input) => {
    const rating = Number(input.value);
    const choose = () => { $('note').textContent = ''; save(rating); };
    input.addEventListener('change', choose);
    // A checked radio gets another click, but no change event. Only retry a failed save.
    input.addEventListener('click', () => { if (retry === rating) choose(); });
    // Space on an already selected radio can be silent, even when it has focus.
    input.addEventListener('keydown', (event) => {
      if (event.key !== ' ' || !input.checked || retry !== rating) return;
      event.preventDefault();
      if (!event.repeat) choose();
    });
  });

  $('form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = $('send');
    if (!stars || button.disabled) return;
    latest++;
    retry = 0;
    button.disabled = true; button.textContent = 'Sending'; $('note').textContent = '';
    try {
      const reason = $('reason').value.trim();
      await say({ stars, reason });
      document.body.dataset.state = 'sent';
      document.body.classList.remove('wait');
      $('why').hidden = true; $('done').hidden = false;
      $('h1').textContent = reason ? "Thanks, I've got it." : 'Thanks, your stars are saved.';
      $('lede').textContent = reason ? "It's in my inbox. If you asked for a hand, I'll email you back." : 'You can close this page now.';
      $('stars').disabled = true;
      $('h1').focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      if (err.status === 404) return broken();
      $('note').textContent = err.status === 429 ? 'Too many at once. Wait a minute, then press Send again.' : "That didn't send. Check you're online, then press Send again.";
    } finally {
      button.disabled = false; button.textContent = 'Send';
    }
  });

  const first = Number(link.get('s'));
  if (!/^[A-Za-z0-9_-]{43}$/.test(r)) broken();
  else if (Number.isInteger(first) && first >= 1 && first <= 5) save(first, 'email');
})();
