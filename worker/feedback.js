// theaotp.com check-in: one email a week after somebody buys, with five stars to press in it, and what they answer. Part of the theaotp-gate
// worker: worker.js runs hourly() on a timer and hands every /feedback/ path to handleFeedback() below.
//
// Rich, 2026-12-27: a follow-up email 7 days later, to find out if they got set up all right and if there's anything he can help with, to hear
// how it goes if they post the videos anywhere, and "1-5 star rating + reason, better if they can click button in email". Replies go to him.
//
// Who gets one: a sale in real money, of something in PRODUCTS, that wasn't refunded, between WHEN.askDays and WHEN.tooLateDays ago. Once for each
// product somebody buys, and days apart when they bought two. Nobody gets one until kit_feedback_switch is on: launch-feedback.sh asks Rich first.
//
// A star in the email opens theaotp.com/feedback/, and that page tells us which one it was. Mail scanners open links too, and some run the
// page, so two different stars on one email within WHEN.robotMinutes count for nothing. A star pressed on the page always wins.
//
// Endpoints, for our own pages only:
//   POST /feedback/say {r, stars, from?, reason?} -> {ok, name, stars}: r is the code in the email's links. from: 'email' is the star the link was
//                                                   for, and anything else was pressed or sent on the page. stars is what's on record now, or null.
//   POST /feedback/sample {code}                  -> {sent}: one sample of each email, to Rich and nobody else. The code has to be in the database
//                                                   already, put there in the last ten minutes by somebody who can write to it, and works once.
// Codes are stored only as hashes. Nothing here logs one, or anyone's address, and no address is ever in a link.
// Rich's own address is the secret he set for the Work with me notes, NOTIFY_TO. It's never in this repo, and without it nothing is sent.
// Switches and what to run: CHECK-IN.md.

const RESEND_API = 'https://api.resend.com';
const SITE = 'https://theaotp.com';

// What's sold, by the id it's sold under. Something new gets its check-in from one more line here.
export const PRODUCTS = {
  'aotp-motion-kit': { name: 'motion kit', title: 'AOTP Motion Kit' },
  'aotp-content-system': { name: 'content system', title: 'AOTP Content System' },
};

export const WHEN = {
  askDays: 7, tooLateDays: 14, apartDays: 3,
  perHour: 20, perDay: 40,      // Resend's free plan sends 100 a day, and the 6-digit codes need the rest
  tellMinutes: 30,              // how long a star waits for a reason before Rich hears about it on its own
  robotMinutes: 2, notes: 3,    // notes: the most emails one buyer's answers can send him
};
const MAX_BODY = 12000, MAX_REASON = 2000;
const KEY_RE = /^[A-Za-z0-9_-]{43}$/;       // 32 bytes: a code, or the hash of one

const testMode = (env) => /^[a-z]+(_[a-z]+)*_test_/.test(env.STRIPE_SECRET_KEY || '');
const ready = (env) => Boolean(env.DB && env.RESEND_API_KEY && env.KIT_MAIL_FROM && env.NOTIFY_TO);
const now = () => new Date().toISOString();
const ago = (minutes) => new Date(Date.now() - minutes * 60e3).toISOString();
const DAY = 1440;                           // minutes
const text8 = (text) => new TextEncoder().encode(text);
const url64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const hash = async (text) => url64(await crypto.subtle.digest('SHA-256', text8(text)));

// The code in one email's links. Made from the sale, so an email that has to be sent again is the same email.
async function codeFor(env, what) {
  const key = await crypto.subtle.importKey('raw', text8(env.RESEND_API_KEY), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return url64(await crypto.subtle.sign('HMAC', key, text8(`feedback:${what}`)));
}

// ---- the email ----------------------------------------------------------------------------------------------------------------

const FONT = "font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const html8 = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function checkIn(product, ref, code) {
  const { name, title } = PRODUCTS[product];
  const link = (stars) => `${SITE}/feedback/?r=${code}&s=${stars}`;
  const before = ['Hi,', `You bought the ${name} about a week ago. How's it going?`];
  const questions = ['Did you get set up all right?', 'How are your videos looking?'];
  const rate = 'Would love your feedback, just reply to this email or give a rating and your thoughts by clicking below. I read every one.';
  const after = ["If you've posted any videos online, I'd love to see them!", 'Rich'];
  const small = `You're getting this because you bought the ${title}, order ${ref}. It's the only check-in I'll send about it.`;

  const p = (text, style = '') => `<p style="margin:0 0 18px;${style}">${html8(text)}</p>`;
  const star = (n) => `<td style="padding:0 6px 0 0"><a href="${html8(link(n))}" aria-label="${n} ${n === 1 ? 'star' : 'stars'} out of 5" style="display:block;width:48px;padding:9px 0 8px;border-radius:12px;background-color:#026AA1;color:#ffffff;text-align:center;text-decoration:none"><span style="display:block;font-size:24px;line-height:26px">&#9733;</span><span style="display:block;font-size:13px;line-height:16px;font-weight:600">${n}</span></a></td>`;
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${html8(`How's the ${name} going?`)}</title></head>
<body style="margin:0;padding:24px 16px;background-color:#ffffff"><div style="max-width:540px;${FONT};font-size:16px;line-height:1.55;color:#1d1c20">
${before.map((line) => p(line)).join('\n')}
<ul style="margin:0 0 18px;padding:0 0 0 22px">${questions.map((line) => `<li style="margin:0 0 4px">${html8(line)}</li>`).join('')}</ul>
${p(rate, 'margin-bottom:14px')}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate"><tr>${[1, 2, 3, 4, 5].map(star).join('')}</tr>
<tr><td colspan="2" style="padding-top:6px;${FONT};font-size:13px;color:#66656b">Not for me</td><td></td><td colspan="2" align="right" style="padding:6px 6px 0 0;${FONT};font-size:13px;color:#66656b">Love it</td></tr></table>
<div style="height:22px;line-height:22px">&nbsp;</div>
${after.map((line) => p(line)).join('\n')}
<p style="margin:28px 0 0;font-size:13px;line-height:1.5;color:#66656b">${html8(small)}</p>
</div></body></html>
`;
  const text = [...before, questions.map((line) => `* ${line}`).join('\n'), rate, [5, 4, 3, 2, 1].map((n) => `${n} ${n === 1 ? 'star' : 'stars'}: ${link(n)}`).join('\n'), ...after, small].join('\n\n') + '\n';
  return { subject: `How's the ${name} going?`, text, html };
}

// true when Resend took the email. Its rules (resend.com/docs, checked 2026-12-22) are the ones kit.js keeps to, but a refusal here never closes the checkout.
async function mail(env, { to, subject, text, html, id, reply = env.NOTIFY_TO }, retry = true) {
  let answer = {}, status = 0;
  try {
    const res = await fetch(`${testMode(env) && env.RESEND_API ? env.RESEND_API : RESEND_API}/emails`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'check-in', ...(id ? { 'Idempotency-Key': id } : {}) },
      body: JSON.stringify({ from: `Rich at Art of the Possible <${env.KIT_MAIL_FROM}>`, to: [to], reply_to: reply, subject, text, ...(html ? { html } : {}) }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return true;
    status = res.status;
    answer = await res.json().catch(() => ({}));
  } catch {}
  const problem = `${status || 'no answer'} ${answer.name || ''}`.trim();  // never Resend's message, which can quote the address
  if (retry && !/quota/.test(problem) && (!status || status === 429 || status >= 500)) {
    await new Promise((done) => setTimeout(done, 1100));
    return mail(env, { to, subject, text, html, id, reply }, false);
  }
  console.log('check-in email refused', problem);
  return false;
}

// ---- every hour ---------------------------------------------------------------------------------------------------------------

export async function hourly(env) {
  if (!ready(env)) return;
  const at = await env.DB.prepare('SELECT on_at FROM kit_feedback_switch WHERE id = ?1').bind(1).first();
  if (at && at.on_at) for (const sale of await due(env)) await ask(env, sale);
  const { results } = await env.DB.prepare(`SELECT * FROM kit_feedback WHERE stars IS NOT NULL AND told < ?2
    AND ((told_at IS NULL AND stars_at < ?1) OR reason_at > told_at) ORDER BY stars_at LIMIT ?3`).bind(ago(WHEN.tellMinutes), WHEN.notes, WHEN.perHour).all();
  for (const row of results) await tell(env, row);
}

// The sales to ask about now: the oldest for each address, and none for an address that's been asked about that product, or about anything in the last few days.
async function due(env) {
  const { results } = await env.DB.prepare(`SELECT p.session, p.product, p.ref, p.email, MIN(p.paid_at) AS paid_at FROM kit_purchases p
    WHERE p.live = ?1 AND p.refunded_at IS NULL AND p.email IS NOT NULL AND p.product IN (${Object.keys(PRODUCTS).map((id) => `'${id}'`).join(', ')})
      AND p.paid_at <= ?2 AND p.paid_at > ?3
      AND NOT EXISTS (SELECT 1 FROM kit_feedback f JOIN kit_purchases q ON q.session = f.session WHERE q.email = p.email AND (q.product = p.product OR f.asked_at > ?4))
    GROUP BY p.email ORDER BY 5 LIMIT MAX(0, MIN(?5, ?6 - (SELECT COUNT(*) FROM kit_feedback WHERE asked_at > ?7)))`)
    .bind(testMode(env) ? 0 : 1, ago(WHEN.askDays * DAY), ago(WHEN.tooLateDays * DAY), ago(WHEN.apartDays * DAY), WHEN.perHour, WHEN.perDay, ago(DAY)).all();
  return results;
}

// The row goes in before the email goes out, so two timers at once can't both send it. It comes out again if the email was refused.
async function ask(env, sale) {
  const code = await codeFor(env, sale.session);
  const mine = await env.DB.prepare('INSERT INTO kit_feedback (session, product, link, asked_at) VALUES (?1, ?2, ?3, ?4) ON CONFLICT DO NOTHING RETURNING session')
    .bind(sale.session, sale.product, await hash(code), now()).first();
  if (!mine) return;
  const sent = await mail(env, { id: `feedback-${sale.ref}`, to: sale.email, ...checkIn(sale.product, sale.ref, code) });
  if (!sent) await env.DB.prepare('DELETE FROM kit_feedback WHERE session = ?1 AND stars IS NULL').bind(sale.session).run();
}

// ---- what comes back ----------------------------------------------------------------------------------------------------------

const DATE = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', day: 'numeric', month: 'long' });

// One email to Rich with the stars, and the reason if there is one. His reply goes to the buyer.
async function tell(env, row) {
  const mine = await env.DB.prepare('UPDATE kit_feedback SET told = told + 1, told_at = ?3 WHERE session = ?1 AND told = ?2 AND told < ?4 RETURNING session')
    .bind(row.session, row.told, now(), WHEN.notes).first();
  if (!mine) return;
  const sale = await env.DB.prepare('SELECT ref, email, paid_at FROM kit_purchases WHERE session = ?1').bind(row.session).first();
  const { name } = PRODUCTS[row.product];
  const who = sale ? `somebody who bought it on ${DATE.format(new Date(sale.paid_at))}` : 'your own sample';
  const sent = await mail(env, {
    to: env.NOTIFY_TO, reply: sale ? sale.email : env.NOTIFY_TO,
    subject: `${sale ? '' : 'Sample: '}${'★'.repeat(row.stars)}${'☆'.repeat(5 - row.stars)} for the ${name}`,
    text: [
      `${row.stars} out of 5 for the ${name}, from ${who}.`,
      row.reason ? `They said:\n\n${row.reason}` : "They didn't leave a reason.",
      sale ? `Order ${sale.ref}. Reply to this email and it goes straight to them.` : 'With a real one, your reply goes straight to the buyer.',
    ].join('\n\n') + '\n',
  });
  if (!sent) await env.DB.prepare('UPDATE kit_feedback SET told = told - 1, told_at = ?2 WHERE session = ?1').bind(row.session, row.told_at).run();
}

// The star in the email's link. Two different ones close together came from a scanner, so neither counts, nor does anything else until it stops.
const pressedInEmail = (env, link, stars) => env.DB.prepare(`UPDATE kit_feedback SET
    stars    = CASE WHEN how = 'page' THEN stars    WHEN stars_at > ?3 AND (how = 'robot' OR stars != ?2) THEN NULL    ELSE ?2 END,
    how      = CASE WHEN how = 'page' THEN how      WHEN stars_at > ?3 AND (how = 'robot' OR stars != ?2) THEN 'robot' ELSE 'email' END,
    stars_at = CASE WHEN how = 'page' THEN stars_at ELSE ?4 END
  WHERE link = ?1 RETURNING *`).bind(link, stars, ago(WHEN.robotMinutes), now()).first();

const pressedOnPage = (env, link, stars, reason) => env.DB.prepare(`UPDATE kit_feedback SET stars = ?2, how = 'page', stars_at = ?3,
    reason = COALESCE(?4, reason), reason_at = CASE WHEN ?4 IS NULL THEN reason_at ELSE ?3 END WHERE link = ?1 RETURNING *`).bind(link, stars, now(), reason || null).first();

const typed = (reason) => (typeof reason !== 'string' ? '' : [...reason.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim()].slice(0, MAX_REASON).join('').trim());

// Both emails, to Rich, so he sees them before anybody else does. They use rows of their own, so pressing the stars does what it would for a buyer.
async function sample(env, word) {
  if (!ready(env) || typeof word !== 'string' || !KEY_RE.test(word)) return 0;
  const mine = await env.DB.prepare('UPDATE kit_feedback_switch SET sample = NULL WHERE id = 1 AND sample = ?1 AND sample_at > ?2 RETURNING id').bind(await hash(word), ago(10)).first();
  let sent = 0;
  if (mine) for (const product of Object.keys(PRODUCTS)) {
    const code = await codeFor(env, `sample:${product}:${word}`);
    await env.DB.prepare('INSERT OR REPLACE INTO kit_feedback (session, product, link, asked_at) VALUES (?1, ?2, ?3, ?4)').bind(`sample-${product}`, product, await hash(code), now()).run();
    const email = checkIn(product, 'AOTP-SAMPLE', code);
    if (await mail(env, { to: env.NOTIFY_TO, ...email, subject: `Sample: ${email.subject}` })) sent++;
  }
  return sent;
}

export async function handleFeedback(request, env, { url, headers, known, ip, allowed, later }) {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Cache-Control': 'no-store' } });
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405);
  if (!known) return json({ error: 'forbidden' }, 403);
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too large' }, 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);
  if (!(await allowed(env.KIT_PER_IP, ip))) return json({ error: 'too many requests' }, 429);
  let body = {};
  try { body = JSON.parse(text) || {}; } catch {}

  try {
    if (url.pathname === '/feedback/sample') return json({ sent: await sample(env, body.code) });
    if (url.pathname !== '/feedback/say') return json({ error: 'not found' }, 404);
    const link = typeof body.r === 'string' && KEY_RE.test(body.r) ? await hash(body.r) : '';
    if (!link || !(await env.DB.prepare('SELECT 1 FROM kit_feedback WHERE link = ?1').bind(link).first())) return json({ error: 'unknown link' }, 404);
    if (!Number.isInteger(body.stars) || body.stars < 1 || body.stars > 5) return json({ error: 'stars is 1 to 5' }, 400);
    const reason = typed(body.reason);
    const row = await (body.from === 'email' ? pressedInEmail(env, link, body.stars) : pressedOnPage(env, link, body.stars, reason));
    if (reason && body.from !== 'email') later(tell(env, row));
    return json({ ok: true, name: PRODUCTS[row.product].name, stars: row.stars });
  } catch (err) {
    console.log('check-in failed', String(err));
    return json({ error: 'try again' }, 500);
  }
}
