// theaotp.com email gate + funnel tracking — Cloudflare Worker
// Endpoints:
//   POST /subscribe  {email, ctx?}  -> saves the email to OUR OWN list (D1 `subscribers`, plus a
//                                      consent record per signup) and answers {ok, new, member}.
//                                      Typing the email into a kit form is the opt-in. Nothing is
//                                      emailed from here: sending will go through Resend, reading
//                                      this list (Flywheel ADR 0008).
//   POST /e          {vid, type, page, src?, t?, label?, meta?}  -> records one page event
//   POST /known      {t}            -> {member}: true when a subscribed person once signed up through a
//                                      DM link carrying this token, so a kit opens for them in a fresh
//                                      in-app browser without the email again. Never answers the email.
//   POST /enquire    {email, business?, ideas?, ctx?} -> {ok}: a "Work with me" note from the homepage form, kept in D1
//                                      `enquiries` for Rich to answer (since 2026-12-09, Rich: "just capture email in data
//                                      base"). It never puts the person on the list: asking about work is not signing up.
//                                      Anything but ok makes the page fall back to copying the note for Instagram.
//                                      Each saved note is also emailed to Rich (since 2026-12-09, Rich: "send me an email to my
//                                      personal address when we get inbound"), after the answer, so a slow or failed send never
//                                      changes it. Goes through Resend from NOTE_MAIL_FROM on mail.theaotp.com, the kit's sender
//                                      (since 2026-12-25: the first alert landed in spam, because theaotp.com itself has no SPF or
//                                      DKIM record and its DMARC policy is quarantine). If Resend won't take it, the [[send_email]]
//                                      binding NOTIFY sends it from notes@theaotp.com as before. His address is only in the secret
//                                      NOTIFY_TO, never in this repo.
//                                      Without them the note is still saved and nothing is sent. At most NOTIFY_PER_HOUR a hour.
//                                      `draft` is the form's id on /draft: the finished note settles its unfinished copy.
//   POST /draft      {id, email?, business?, ideas?, pressed?, ctx?} -> 204: what somebody has typed into that form so far, kept in
//                                      D1 `enquiry_drafts` (since 2026-12-31, Rich: "can we just in future record whatever is
//                                      fillled in so far?"). One row per form, the newest words, and a line on the form says so.
//                                      Never emailed, never on the list, and clearing the form deletes it.
//   /kit/...                       -> the motion kit's checkout, unlocked page and downloads (kit.js, since 2026-12-22)
//   /system/...                    -> the same for the content system (system.js, since 2026-12-23)
//   /feedback/...                  -> the stars and the reason from the email buyers get a week later, which an hourly timer sends (feedback.js,
//                                     since 2026-12-27)
// Until 2026-10-10 signups went to Buttondown, whose API takes at most 100 new subscribers a day;
// past that every reader was refused and the guide stayed locked. Rich, that day: "switch to
// collecting the emails ourselves and using resend to eventually send emails".
// Binding: DB -> D1 database `aotp-funnel` (schema.sql) holds the list and the funnel events.
// Funnel tracking is best-effort: a failed event write NEVER changes the /subscribe response.
// A failed list write still opens the guide, and answers member:false so the next visit asks again.
// Rate limit bindings (optional, wrangler.toml [[ratelimits]]): BEACON_PER_IP and SUBSCRIBE_PER_IP
// count per visitor IP; D1_WRITE_BUDGET is one global key that caps tracking writes, so a flood
// can't fill the database or run up the bill. Bodies over MAX_BODY are refused before parsing.

import { handleKit } from './kit.js';
import { handleSystem } from './system.js';
import { handleFeedback, hourly } from './feedback.js';

const ALLOWED_ORIGINS = [
  'https://theaotp.com',
  'https://www.theaotp.com',
  'https://richardeve1997.github.io',
  'http://localhost:8000',
  'http://localhost:5173',
  'http://localhost:5200',
];

function cors(origin) {
  const allow = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Content-Type': 'application/json',
  };
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EVENT_TYPES = ['visit', 'unlock', 'click', 'scroll', 'time'];
const BOT_RE = /bot|crawl|spider|preview|facebookexternalhit|slurp|whatsapp|headless|lighthouse/i;
// Real bodies are well under 1 KB (an event with a full label and meta is about 1.5 KB).
const MAX_BODY = 2048;
// A Work with me note can run to 720 typed characters (120 + 600) plus the email, at up to 4 bytes a character.
const MAX_ENQUIRY = 4096;

// The words the visitor pressed, kept as the consent record. Taken from the live pages, never from
// the request: every kit gate's button (all 40 pages, 2026-10-10) and the homepage form's.
const KIT_WORDING = 'Unlock the guide and subscribe to AOTP';
const HOME_WORDING = 'Subscribe';

const clip = (value, max) => (typeof value === 'string' ? value.slice(0, max) : '');
// vid / src / token are opaque ids minted by f.js or by our own link builder.
const ident = (value, max) => (typeof value === 'string' && /^[A-Za-z0-9_-]+$/.test(value) ? value.slice(0, max) : '');
// The per-person ?t= token is the commenter's Instagram username (Zernio fills {{username}} into the
// DM link), so it may carry dots. Lower case, so one person is one token however it was typed.
const linkToken = (value) => (typeof value === 'string' && /^[A-Za-z0-9._-]+$/.test(value) ? value.slice(0, 64).toLowerCase() : '');
const pagePath = (value) => (typeof value === 'string' && /^\/[A-Za-z0-9/_-]*$/.test(value) ? value.slice(0, 80) : '');

function context(raw) {
  const ctx = raw && typeof raw === 'object' ? raw : {};
  return { vid: ident(ctx.vid, 40), src: ident(ctx.src, 40), token: linkToken(ctx.t), page: pagePath(ctx.page) };
}

async function record(env, ctx, type, label, meta) {
  if (!env.DB || !ctx.vid) return;
  const now = new Date().toISOString();
  const metaText = meta ? JSON.stringify(meta).slice(0, 1000) : null;
  await env.DB.batch([
    env.DB.prepare('INSERT INTO events (ts, vid, type, page, src, token, label, meta) VALUES (?,?,?,?,?,?,?,?)')
      .bind(now, ctx.vid, type, ctx.page || null, ctx.src || null, ctx.token || null, label || null, metaText),
    env.DB.prepare(`INSERT INTO visitors (vid, first_seen, last_seen, first_src, first_page, last_src)
                    VALUES (?1, ?2, ?2, ?3, ?4, ?3)
                    ON CONFLICT(vid) DO UPDATE SET last_seen = ?2,
                      first_src = COALESCE(visitors.first_src, ?3), last_src = COALESCE(?3, visitors.last_src)`)
      .bind(ctx.vid, now, ctx.src || null, ctx.page || null),
  ]);
}

// label: new | returning | reactivated
async function recordEmail(env, ctx, email, label) {
  if (!env.DB || !ctx.vid) return;
  await record(env, ctx, 'email', label);
  await env.DB.prepare('UPDATE visitors SET email = ?1, email_ts = COALESCE(email_ts, ?2) WHERE vid = ?3')
    .bind(email, new Date().toISOString(), ctx.vid).run();
}

// One subscriber row per email, and one consent record per signup. Statuses:
//   subscribed    may be emailed
//   pending       an old Buttondown signup that never confirmed its double opt-in (imported);
//                 signing up again through a gate makes it subscribed (Flywheel ADR 0008)
//   unsubscribed, suppressed (bounced, complained, blocked): never undone by signing up again,
//                 and no new consent is recorded for them
// Answers the funnel label, or null when the address is unsubscribed or suppressed.
async function saveSignup(env, email, ctx) {
  const now = new Date().toISOString();
  const found = await env.DB.prepare('SELECT status FROM subscribers WHERE email = ?1').bind(email).first();
  const status = found ? found.status : null;
  if (status === 'unsubscribed' || status === 'suppressed') return null;
  const save = found
    ? env.DB.prepare(`UPDATE subscribers SET last_signup_at = ?2,
                        status = CASE WHEN status = 'pending' THEN 'subscribed' ELSE status END
                      WHERE email = ?1`).bind(email, now)
    : env.DB.prepare(`INSERT INTO subscribers (email, status, subscribed_at, last_signup_at, source)
                      VALUES (?1, 'subscribed', ?2, ?2, 'gate')`).bind(email, now);
  const kit = Boolean(ctx.page && ctx.page !== '/');
  const consent = env.DB.prepare(`INSERT INTO consent_records
                                    (email, method, wording, page, campaign_code, link_token, visitor_id, given_at)
                                  VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)`)
    .bind(email, kit ? 'guide_gate' : 'homepage_form', kit ? KIT_WORDING : HOME_WORDING,
      ctx.page || null, ctx.src || null, ctx.token || null, ctx.vid || null, now);
  await env.DB.batch([save, consent]);
  return !found ? 'new' : status === 'pending' ? 'reactivated' : 'returning';
}

// One row per Work with me note, never changed: what the visitor typed into the form, where and when.
async function saveEnquiry(env, email, body, ctx) {
  const typed = (value, max) => clip(typeof value === 'string' ? value.trim() : '', max) || null;
  await env.DB.prepare(`INSERT INTO enquiries (received_at, email, business, ideas, page, campaign_code, visitor_id)
                        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`)
    .bind(new Date().toISOString(), email, typed(body.business, 120), typed(body.ideas, 600),
      ctx.page || null, ctx.src || null, ctx.vid || null)
    .run();
}

// What is in a Work with me form that hasn't been sent, as typed: an address may be half an address. `id` is made by the page,
// one per form, so somebody who comes back to it changes their row and doesn't add one. A form that was sent stays settled,
// because the copy saved as they left the last field can arrive after the note itself.
const DRAFT_ID = /^[0-9a-f]{32}$/;
const draftId = (value) => (typeof value === 'string' && DRAFT_ID.test(value) ? value : '');
async function saveDraft(env, id, body, ctx) {
  const typed = (value, max) => clip(typeof value === 'string' ? value.trim() : '', max) || null;
  const email = typed(body.email, 254), business = typed(body.business, 120), ideas = typed(body.ideas, 600);
  if (!email && !business && !ideas) {
    await env.DB.prepare('DELETE FROM enquiry_drafts WHERE id = ?1 AND sent_at IS NULL').bind(id).run();
    return;
  }
  await env.DB.prepare(`INSERT INTO enquiry_drafts (id, started_at, updated_at, email, business, ideas, pressed, page, campaign_code, visitor_id)
                        VALUES (?1, ?2, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)
                        ON CONFLICT(id) DO UPDATE SET updated_at = ?2, email = ?3, business = ?4, ideas = ?5, pressed = MAX(pressed, ?6)
                        WHERE sent_at IS NULL`)
    .bind(id, new Date().toISOString(), email, business, ideas, body.pressed === true ? 1 : 0, ctx.page || null, ctx.src || null, ctx.vid || null)
    .run();
}
// The note itself is in `enquiries` now, so its unfinished copy keeps no words.
async function settleDraft(env, id) {
  await env.DB.prepare(`INSERT INTO enquiry_drafts (id, started_at, updated_at, sent_at) VALUES (?1, ?2, ?2, ?2)
                        ON CONFLICT(id) DO UPDATE SET updated_at = ?2, sent_at = ?2, email = NULL, business = NULL, ideas = NULL`)
    .bind(id, new Date().toISOString()).run();
}

// The email Rich gets for a Work with me note: the note as the visitor saw it on the form, who sent it and from where.
// Built by hand as one plain text part: the subject is encoded (RFC 2047) and the body is base64, so nothing a visitor
// types can start a new header. Reply-To is their address only when it is a plain one, so Reply in Gmail answers them.
const NOTIFY_PER_HOUR = 12;
const PLAIN_ADDRESS = /^[A-Za-z0-9._%+'-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
const b64 = (text) => {
  const bytes = new TextEncoder().encode(text);
  let bin = '';
  for (const byte of bytes) bin += String.fromCharCode(byte);
  return btoa(bin);
};

export function noteEmail({ to, from, email, business, ideas, page, campaign, at }) {
  const when = new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', weekday: 'short', day: 'numeric', month: 'short',
    hour: 'numeric', minute: '2-digit' }).format(at);
  const about = business || ideas || email;
  const subject = 'Work with me: ' + (about.length > 70 ? about.slice(0, 69) + '…' : about);
  const reply = PLAIN_ADDRESS.test(email);
  const lines = [
    'A new Work with me note from theaotp.com.',
    '',
    business ? 'Hi Rich, I ' + business : 'Hi Rich,',
    'I want your help using AI to ' + (ideas || '(left blank)'),
    'Reach me at ' + email,
    '',
    'Sent ' + when + ' Sydney time' + (page ? ', from ' + page : '') + (campaign ? ', campaign ' + campaign : '') + '.',
    reply ? 'Reply to this email and it goes straight to them.' : 'Write to them at the address above.',
  ];
  const body = b64(lines.join('\r\n') + '\r\n').replace(/.{76}/g, '$&\r\n');
  const headers = [
    'From: Art of the Possible <' + from + '>',
    'To: <' + to + '>',
    ...(reply ? ['Reply-To: <' + email + '>'] : []),
    'Subject: =?UTF-8?B?' + b64(subject) + '?=',
    'Date: ' + at.toUTCString(),
    'Message-ID: <' + crypto.randomUUID() + '@theaotp.com>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=utf-8',
    'Content-Transfer-Encoding: base64',
  ];
  return { subject, text: lines.join('\n') + '\n', replyTo: reply ? email : '', raw: headers.join('\r\n') + '\r\n\r\n' + body.replace(/\r\n$/, '') + '\r\n' };
}

// The alert through Resend, on the domain that is set up to send. True only when Resend took it. Logs the status, never the address.
async function resendNote(env, { subject, text, replyTo }) {
  if (!env.RESEND_API_KEY || !env.NOTE_MAIL_FROM) return false;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'User-Agent': 'theaotp-gate' },
      body: JSON.stringify({ from: `Art of the Possible <${env.NOTE_MAIL_FROM}>`, to: [env.NOTIFY_TO], ...(replyTo ? { reply_to: replyTo } : {}), subject, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return true;
    console.log('enquiry email: Resend answered', res.status);
  } catch (err) { console.log('enquiry email: no answer from Resend', String(err && err.name)); }
  return false;
}

// Sends the email for a note that is already saved. Quiet when there is no way to send or no address, and past
// NOTIFY_PER_HOUR notes in the last hour (a flood stays in D1 for the weekly report, not in his inbox).
async function notifyEnquiry(env, email, body, ctx) {
  if (!env.NOTIFY_TO || !env.DB || !(env.NOTIFY || (env.RESEND_API_KEY && env.NOTE_MAIL_FROM))) return;
  const at = new Date();
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM enquiries WHERE received_at > ?1')
    .bind(new Date(at.getTime() - 3600e3).toISOString()).first();
  if (recent && recent.n > NOTIFY_PER_HOUR) { console.log('enquiry email skipped: over the hourly cap'); return; }
  const typed = (value, max) => clip(typeof value === 'string' ? value.trim() : '', max);
  const from = env.NOTIFY_FROM || 'notes@theaotp.com';
  const note = noteEmail({ to: env.NOTIFY_TO, from, email, business: typed(body.business, 120), ideas: typed(body.ideas, 600),
    page: ctx.page, campaign: ctx.src, at });
  if (await resendNote(env, note) || !env.NOTIFY) return;
  const { EmailMessage } = await import('cloudflare:email');
  await env.NOTIFY.send(new EmailMessage(from, env.NOTIFY_TO, note.raw));
}

// Tracking must never break the gate: swallow and log every failure.
const safely = (promise) => promise.catch((err) => console.log('funnel write failed', String(err)));

// A missing or failing limiter lets the request through: the limits protect the bill, and must
// never be the reason a real signup or visit is lost.
async function allowed(limiter, key) {
  if (!limiter || !key) return true;
  try {
    return (await limiter.limit({ key })).success;
  } catch {
    return true;
  }
}

export default {
  // Every hour, from the crons line in wrangler.toml.
  async scheduled(event, env, execution) {
    execution.waitUntil(hourly(env).catch((err) => console.log('hourly check-in failed', String(err))));
  },

  async fetch(request, env, execution) {
    const origin = request.headers.get('Origin') || '';
    const headers = cors(origin);
    const later = (promise) => (execution && execution.waitUntil ? execution.waitUntil(safely(promise)) : safely(promise));

    if (request.method === 'OPTIONS') return new Response(null, { headers });
    const url = new URL(request.url);
    const ip = request.headers.get('CF-Connecting-IP') || '';
    // The kit has GET downloads and Stripe's larger, signed bodies, so it is handed over before the gate's own checks.
    if (url.pathname.startsWith('/kit/'))
      return handleKit(request, env, { url, headers, known: ALLOWED_ORIGINS.includes(origin), origin, ip, allowed, later });
    if (url.pathname.startsWith('/system/'))
      return handleSystem(request, env, { url, headers, known: ALLOWED_ORIGINS.includes(origin), origin, ip, allowed, later });
    if (url.pathname.startsWith('/feedback/'))
      return handleFeedback(request, env, { url, headers, known: ALLOWED_ORIGINS.includes(origin), ip, allowed, later });
    if (request.method !== 'POST')
      return new Response(JSON.stringify({ error: 'POST only' }), { status: 405, headers });

    // Beacons can't show an error, so an oversized one is dropped quietly like any other junk.
    const tooLarge = () =>
      url.pathname === '/e' || url.pathname === '/draft'
        ? new Response(null, { status: 204, headers })
        : new Response(JSON.stringify({ error: 'too large' }), { status: 413, headers });
    const cap = url.pathname === '/enquire' || url.pathname === '/draft' ? MAX_ENQUIRY : MAX_BODY;
    if (Number(request.headers.get('Content-Length') || 0) > cap) return tooLarge();
    const text = await request.text();
    if (text.length > cap) return tooLarge();

    let body = {};
    try {
      // /e arrives via sendBeacon as text/plain, so parse the text ourselves.
      body = JSON.parse(text) || {};
    } catch {}

    if (url.pathname === '/e') {
      const ctx = context(body);
      const known = ALLOWED_ORIGINS.includes(origin);
      const bot = BOT_RE.test(request.headers.get('User-Agent') || '');
      if (known && !bot && ctx.vid && EVENT_TYPES.includes(body.type))
        // Limits are checked after the 204 goes back, so a visitor never waits on them.
        later((async () => {
          if (!(await allowed(env.BEACON_PER_IP, ip)) || !(await allowed(env.D1_WRITE_BUDGET, 'all'))) return;
          await record(env, ctx, body.type, clip(body.label, 200), body.meta);
        })());
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === '/draft') {
      // A beacon like /e, with the same checks: nobody waits for it, and a failure is only logged.
      const id = draftId(body.id);
      if (id && env.DB && ALLOWED_ORIGINS.includes(origin) && !BOT_RE.test(request.headers.get('User-Agent') || ''))
        later((async () => {
          if (!(await allowed(env.BEACON_PER_IP, ip)) || !(await allowed(env.D1_WRITE_BUDGET, 'all'))) return;
          await saveDraft(env, id, body, context(body.ctx));
        })());
      return new Response(null, { status: 204, headers });
    }

    if (url.pathname === '/known') {
      // Worst case someone guesses a username and opens a free guide; no address ever leaves here.
      const token = linkToken(body.t);
      if (!token || !ALLOWED_ORIGINS.includes(origin) || !env.DB || !(await allowed(env.BEACON_PER_IP, ip)))
        return new Response(JSON.stringify({ member: false }), { headers });
      try {
        const row = await env.DB.prepare(`SELECT 1 FROM consent_records c JOIN subscribers s ON s.email = c.email
                                          WHERE c.link_token = ?1 AND s.status = 'subscribed' LIMIT 1`).bind(token).first();
        return new Response(JSON.stringify({ member: Boolean(row) }), { headers });
      } catch (err) {
        console.log('known lookup failed', String(err));
        return new Response(JSON.stringify({ member: false }), { headers });
      }
    }

    if (url.pathname === '/enquire') {
      // Same rules as a signup: our own pages only, a real email, and the per-IP limit. The origin is checked first.
      if (!ALLOWED_ORIGINS.includes(origin))
        return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers });
      const from = (typeof body.email === 'string' ? body.email : '').trim().toLowerCase();
      if (from.length > 254 || !EMAIL_RE.test(from))
        return new Response(JSON.stringify({ error: 'invalid email' }), { status: 400, headers });
      if (!(await allowed(env.SUBSCRIBE_PER_IP, ip)))
        return new Response(JSON.stringify({ error: 'too many requests' }), { status: 429, headers });
      const noteCtx = context(body.ctx);
      try {
        if (!env.DB) throw new Error('no DB binding');
        await saveEnquiry(env, from, body, noteCtx);
      } catch (err) {
        console.log('enquiry write failed', String(err));
        return new Response(JSON.stringify({ error: 'not saved' }), { status: 503, headers });
      }
      later(notifyEnquiry(env, from, body, noteCtx));
      if (draftId(body.draft)) later(settleDraft(env, body.draft));
      return new Response(JSON.stringify({ ok: true }), { headers });
    }

    const email = (typeof body.email === 'string' ? body.email : '').trim().toLowerCase();
    if (!EMAIL_RE.test(email))
      return new Response(JSON.stringify({ error: 'invalid email' }), { status: 400, headers });

    if (url.pathname === '/subscribe') {
      // Only our own pages may add to the list. Buttondown's firewall used to keep scripted junk
      // out; this, with the per-IP limit below, keeps the list to people who used a real form.
      if (!ALLOWED_ORIGINS.includes(origin))
        return new Response(JSON.stringify({ error: 'forbidden' }), { status: 403, headers });
      if (!(await allowed(env.SUBSCRIBE_PER_IP, ip)))
        return new Response(JSON.stringify({ error: 'too many requests' }), { status: 429, headers });
      const ctx = context(body.ctx);

      // The visitor did nothing wrong if the list can't be written, so the guide opens either
      // way. `member` tells the page whether this person is now on the list for good and may be
      // remembered, so no kit page asks them for an email again (see /f.js); false makes the
      // next visit ask once more.
      let label;
      try {
        if (!env.DB) throw new Error('no DB binding');
        label = await saveSignup(env, email, ctx);
      } catch (err) {
        console.log('list write failed', String(err));
        return new Response(JSON.stringify({ ok: true, new: true, member: false }), { headers });
      }
      later(recordEmail(env, ctx, email, label || 'returning'));
      return new Response(JSON.stringify({ ok: true, new: label === 'new', member: true }), { headers });
    }

    return new Response(JSON.stringify({ error: 'not found' }), { status: 404, headers });
  },
};
