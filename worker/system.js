// theaotp.com content system: Stripe checkout, the page it unlocks, and the download. Part of the theaotp-gate worker:
// worker.js hands every /system/ path to handleSystem() below.
//
// This is the motion kit's shop (kit.js) a second time, for the second thing sold here. The two share the kit_ tables, the private
// bucket, the Stripe key, the Resend key, the sender and the switches in wrangler.toml, and they never mix:
//   - Every purchase has a product id, and every query below asks for this one. A kit code, link or order opens nothing here.
//   - Each has a Stripe webhook of its own. Stripe sends every event to both, and each writes down only its own product's sales and refunds.
//   - Each page keeps a browser secret of its own, and codes are counted apart, so asking for one never uses up the other's.
// system.test.mjs tries all of that in both directions.
//
// Who gets in (Rich, 2026-12-22: "make it so the product / download isn't super easily shared"). No address is a key:
//   - A browser makes its own secret and keeps it. Stripe carries the secret's hash through the checkout, so when the buyer comes back
//     the page opens in the browser that paid, once, and in no other. A slow email never holds up someone who has just paid.
//   - Any other browser asks for the email the buyer paid with, and a 6-digit code goes there. The code only works in the browser that
//     asked, so a stranger's wrong guesses can't use up a buyer's tries.
//   - LIMITS.browsers can be open at once. One more closes the one that has gone longest without a visit.
//   - Download links last an hour and a few uses, and every zip carries a licence with the order number and part of the email.
//   - A refund closes all of it.
// This stops links and codes being passed around. Nothing can stop someone passing on files they have already downloaded.
//
// Endpoints. `browser` is the browser's secret (43 characters), always in the body, never in an address:
//   POST /system/checkout {browser, src?} -> {url}: a Stripe Checkout page for one system. `browser` is the hash here, src is the code of the
//                                           Reel that sent them, and nothing else the page sends is read: the price is PRODUCT.cents below,
//                                           so nobody can change the amount. When it's shut it answers 503 with `why`, for launch-system.sh.
//   POST /system/unlock {browser, s?}    -> {state}, and with state open {version, ref, email, files}. s is the Checkout Session id Stripe
//                                           puts in the return address. States: open, pending, unpaid, refunded, email (this browser needs a code).
//   POST /system/code {browser, email}   -> {ok}: sends a code if the address bought the system. The answer, the limits and the work done
//                                           before answering are the same when it didn't.
//   POST /system/enter {browser, code}   -> the same as unlock when it's right, or {problem: wrong, left} or {problem: over}.
//   POST /system/link {browser, file}    -> {path, until, uses}: a new download link.
//   GET  /system/get/<link>/<file>       -> the zip, streamed out of the private bucket with the buyer's licence added on the way.
//   POST /system/stripe                  -> Stripe's webhook. The signature is checked over the raw body, then Stripe is asked for the
//                                           truth about that payment, so events can arrive twice or in any order.
// Stripe and Resend are called with plain fetch, the same calls as kit.js, which were checked against their docs on 2026-12-22.
// Secrets (npx wrangler secret put, never this file): STRIPE_SECRET_KEY and RESEND_API_KEY, the kit's own, and this shop's webhook secret,
// SYSTEM_STRIPE_WEBHOOK_LIVE or SYSTEM_STRIPE_WEBHOOK_TEST. Without them, or without the tables, the zip, or email that works,
// /system/checkout answers 503 "not open yet": it never takes money for something it can't hand over.
// A test key sells only to a page on localhost, and what it sells stops working the day the live key goes in.
// Bindings: DB (D1, the kit_ tables in schema.sql), KIT (private R2 bucket), KIT_PER_IP (rate limit). Switches: wrangler.toml, STRIPE.md.
// Secrets, codes and links are stored only as hashes. Nothing here logs one, or a session id, or anyone's address.
import { zipEnd, zipRest } from './kit-zip.js';

export const PRODUCT = { id: 'aotp-content-system', name: 'AOTP Content System', cents: 5900, currency: 'usd' };
// In every query that finds a purchase, because the kit is sold from the same table and buying it opens nothing here.
const SYSTEM = `product = '${PRODUCT.id}'`;

// What a buyer gets. To ship a new version: change VERSION, run upload-system.mjs, deploy. Everyone who bought gets it from the same page.
// `name` is what the page asks for and never changes. `object` is the real file, in the bucket and on their disk.
export const VERSION = '1.1';
export const FILES = [{ name: 'aotp-content-system.zip', object: `aotp-content-system-${VERSION}.zip`, title: 'The content system' }];

// How far one purchase stretches: a phone, a computer, an agent and a few retries. The page says these numbers too (system/unlocked/index.html),
// and a test checks that they match.
export const LIMITS = {
  browsers: 3, browserDays: 30,                              // open at once, and how long one stays open without a visit
  codeMinutes: 10, codeTries: 5, codesAnHour: 5, codesADay: 15,  // the last two are per address, and at most one a minute
  linkMinutes: 60, linkUses: 4,
  downloadsADay: 10, downloadsAVersion: 20,
};

const STRIPE_API = 'https://api.stripe.com';
const STRIPE_VERSION = '2026-12-16.endive';
const RESEND_API = 'https://api.resend.com';
const SITE = 'https://theaotp.com';
const HELP = 'richardeve97@gmail.com';      // where buyers get help. The pages give the same one, and a test fails when one differs
// Where a checkout may start and return to. Real money only from the real site, test money only from this computer.
const LIVE_ORIGINS = ['https://theaotp.com', 'https://www.theaotp.com'];
const TEST_ORIGINS = ['http://localhost:8000', 'http://localhost:5173', 'http://localhost:5200'];

const SIGNATURE_TOLERANCE = 300;    // seconds, the same as Stripe's own libraries
const MAX_BODY = 2048;
const MAX_EVENT = 262144;
const DAY = 1440;                   // minutes

const SESSION_RE = /^cs_(test|live)_[A-Za-z0-9]{10,200}$/;
const KEY_RE = /^[A-Za-z0-9_-]{43}$/;  // 32 bytes: a browser's secret, a link, or the hash of either
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const reel = (code) => (typeof code === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(code) ? code : '');  // the rule in /f.js. Anything else is no code

const testMode = (env) => /^[a-z]+(_[a-z]+)*_test_/.test(env.STRIPE_SECRET_KEY || '');
// The webhook's secret says which mode it's for in its name, because the Stripe key is shared. The day the kit's launch puts the live key
// in, this shop shuts, until its own live webhook is in too: it never takes real money that Stripe couldn't tell it about.
const hookSecret = (env) => (testMode(env) ? env.SYSTEM_STRIPE_WEBHOOK_TEST : env.SYSTEM_STRIPE_WEBHOOK_LIVE) || '';
const ago = (minutes) => new Date(Date.now() - minutes * 60e3).toISOString();
const text8 = (text) => new TextEncoder().encode(text);

const url64 = (bytes) => btoa(String.fromCharCode(...new Uint8Array(bytes))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const newKey = () => url64(crypto.getRandomValues(new Uint8Array(32)));
const newCode = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 1e6).padStart(6, '0');
const hash = async (text) => url64(await crypto.subtle.digest('SHA-256', text8(text)));
// A hash nobody can work backwards without the secret, for things short enough to guess: a 6-digit code, an email address.
async function sealed(secret, text) {
  const key = await crypto.subtle.importKey('raw', text8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return url64(await crypto.subtle.sign('HMAC', key, text8(text)));
}

// ---- Stripe ---------------------------------------------------------------------------------------------------------------
// One call. Answers the object, null for a 404, and throws on anything else. STRIPE_API is for the local fake only:
// with a live key the calls go to Stripe whatever it says.
async function stripe(env, method, path, form) {
  const base = testMode(env) && env.STRIPE_API ? env.STRIPE_API : STRIPE_API;
  const res = await fetch(base + path, {
    method,
    headers: {
      Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
      'Stripe-Version': STRIPE_VERSION,
      ...(form ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}),
    },
    body: form ? new URLSearchParams(form).toString() : undefined,
    signal: AbortSignal.timeout(10000),
  });
  if (res.status === 404) return null;
  const answer = await res.json();
  // Stripe masks keys in its messages; a missing permission on a restricted key is named here.
  if (!res.ok) throw new Error(`stripe ${res.status} ${(answer.error && (answer.error.message || answer.error.code)) || ''}`.slice(0, 300));
  return answer;
}

// Everything a sale needs before any money moves: a key for this site, the webhook, the tables, a zip a licence can go in, and codes it can
// send. Answers what's missing, first things first, or nothing when it can sell. launch-system.sh goes by these words.
async function shut(env, origin) {
  if (!env.STRIPE_SECRET_KEY) return 'no key';
  if (!(testMode(env) ? TEST_ORIGINS : LIVE_ORIGINS).includes(origin)) return testMode(env) ? 'test key' : 'live key';
  if (!hookSecret(env).startsWith('whsec_')) return 'no webhook';
  let step = 'no tables';
  try {
    // Finds nothing, but fails without the tables, or with a sales table from before product and src: then no sale could be written down.
    await env.DB.prepare(`SELECT p.src FROM kit_purchases p, kit_browsers, kit_codes, kit_links WHERE p.session = ?1 AND ${SYSTEM}`).bind('').first();
    step = 'no zip';  // not in the bucket, or not one a licence can be added to
    if (!(await endOf(env, FILES[0]))) return step;
    step = 'no email';
    return env.KIT_SELL_WITHOUT_CODES === 'yes' || (await codesWork(env)) ? '' : step;
  } catch (err) {
    console.log('system checkout check failed', String(err));
    return step;
  }
}

async function createCheckout(env, origin, browser, src) {
  const managed = env.KIT_MANAGED_PAYMENTS === 'on';
  const item = 'line_items[0][price_data]';
  const session = await stripe(env, 'POST', '/v1/checkout/sessions', {
    mode: 'payment',
    'line_items[0][quantity]': '1',
    [`${item}[currency]`]: PRODUCT.currency,
    [`${item}[unit_amount]`]: String(PRODUCT.cents),
    [`${item}[product_data][name]`]: PRODUCT.name,
    [`${item}[product_data][description]`]: 'Research, scripts, editing, faceless Reels, posting and a weekly review, with the motion kit included. One payment, for one person.',
    // Prewritten software the buyer downloads. Used only when Stripe works out tax.
    [`${item}[product_data][tax_code]`]: 'txcd_10202000',
    success_url: `${origin}/system/unlocked/?s={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/system/#price`,
    'metadata[product]': PRODUCT.id,
    'metadata[cents]': String(PRODUCT.cents),
    ...(browser ? { 'metadata[browser]': browser } : {}),
    ...(src ? { 'metadata[src]': src } : {}),
    'payment_intent_data[description]': PRODUCT.name,
    'payment_intent_data[metadata][product]': PRODUCT.id,
    // Managed Payments (Stripe as the seller, handling sales tax and VAT) refuses the other two. See STRIPE.md.
    ...(managed
      ? { 'managed_payments[enabled]': 'true' }
      : {
          'adaptive_pricing[enabled]': 'false',
          'custom_text[submit][message]': 'Your download page opens as soon as this goes through. Use an email you can check, because I send a code to it when you open the page on another device.',
        }),
  });
  if (!session || !session.url) throw new Error('stripe answered without a checkout address');
  return session.url;
}

// Is this a finished sale of the system, for the price we asked? The kit is sold from the same Stripe account.
const ours = (s) => Boolean(s && s.mode === 'payment' && s.metadata && s.metadata.product === PRODUCT.id
  && s.currency === PRODUCT.currency && Number(s.metadata.cents) > 0 && s.amount_subtotal === Number(s.metadata.cents));

// The order number a buyer sees, AOTP-7K3MQ2XD: made from the session, so it can be worked out again and never needs checking for doubles.
async function orderNumber(session) {
  const bytes = new Uint8Array(await crypto.subtle.digest('SHA-256', text8(session)));
  return 'AOTP-' + Array.from(bytes.subarray(0, 8), (byte) => '0123456789ABCDEFGHJKMNPQRSTVWXYZ'[byte & 31]).join('');
}

// Asks Stripe about one checkout and writes down what it says. The return page, the webhook and refunds all come through here,
// so it can run any number of times, at once or out of order, and end in the same place: one row.
async function settle(env, id) {
  const s = await stripe(env, 'GET', `/v1/checkout/sessions/${id}?expand[]=payment_intent.latest_charge`);
  if (!ours(s)) return { state: 'unknown' };
  const intent = s.payment_intent && typeof s.payment_intent === 'object' ? s.payment_intent : null;
  if (s.payment_status !== 'paid') return { state: intent && intent.status === 'processing' ? 'pending' : 'unpaid' };
  const charge = intent && intent.latest_charge && typeof intent.latest_charge === 'object' ? intent.latest_charge : null;
  const now = new Date();
  const email = (s.customer_details && s.customer_details.email) || s.customer_email || '';
  const row = await env.DB.prepare(`INSERT INTO kit_purchases
                                      (session, ref, email, amount, currency, live, payment_intent, browser, paid_at, refunded_at, product, src)
                                    VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, CASE WHEN ?10 = 1 THEN ?11 END, ?12, ?13)
                                    ON CONFLICT(session) DO UPDATE SET
                                      refunded_at = CASE WHEN ?10 = 1 THEN COALESCE(kit_purchases.refunded_at, ?11) END
                                    RETURNING *`)
    .bind(s.id, await orderNumber(s.id), email.trim().toLowerCase() || null, s.amount_total, s.currency, s.livemode ? 1 : 0,
      intent ? intent.id : typeof s.payment_intent === 'string' ? s.payment_intent : null,
      KEY_RE.test(s.metadata.browser || '') ? s.metadata.browser : null,
      new Date(((charge && charge.created) || s.created || now.getTime() / 1000) * 1000).toISOString(),
      charge && charge.refunded === true ? 1 : 0, now.toISOString(), s.metadata.product, reel(s.metadata.src) || null)
    .first();
  return { state: 'paid', row };
}

// HMAC-SHA256 of "<t>.<raw body>" with the endpoint's secret, compared by crypto.subtle.verify, which takes the same time
// whatever is wrong. Only t and v1 count: v0 and the debugging entries are ignored, and there can be several v1 while a secret is rolled.
export async function signatureOk(header, raw, secret, now = Date.now()) {
  const pairs = (header || '').split(',').map((part) => { const at = part.indexOf('='); return [part.slice(0, at).trim(), part.slice(at + 1).trim()]; });
  const stamp = (pairs.find(([name]) => name === 't') || [])[1] || '';
  const signatures = pairs.filter(([name, value]) => name === 'v1' && /^[0-9a-f]{64}$/.test(value)).slice(0, 8);
  if (!secret || !/^\d{1,12}$/.test(stamp) || !signatures.length) return false;
  if (Math.abs(now / 1000 - Number(stamp)) > SIGNATURE_TOLERANCE) return false;
  const head = text8(stamp + '.');
  const signed = new Uint8Array(head.length + raw.byteLength);
  signed.set(head);
  signed.set(new Uint8Array(raw), head.length);
  const key = await crypto.subtle.importKey('raw', text8(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  let ok = false;
  for (const [, hex] of signatures) {
    const bytes = Uint8Array.from(hex.match(/../g), (pair) => parseInt(pair, 16));
    ok = (await crypto.subtle.verify('HMAC', key, bytes, signed)) || ok;
  }
  return ok;
}

const PAID_EVENTS = ['checkout.session.completed', 'checkout.session.async_payment_succeeded'];
const REFUND_EVENTS = ['charge.refunded', 'refund.failed'];

async function handleEvent(env, event) {
  const object = (event && event.data && event.data.object) || {};
  if (PAID_EVENTS.includes(event.type) && SESSION_RE.test(object.id || '')) return settle(env, object.id);
  if (REFUND_EVENTS.includes(event.type)) {
    const intent = typeof object.payment_intent === 'string' ? object.payment_intent : (object.payment_intent || {}).id;
    // No row yet means the refund got here before the sale did: the sale, when it lands, asks Stripe and finds the refund.
    const row = intent && await env.DB.prepare(`SELECT session FROM kit_purchases WHERE payment_intent = ?1 AND ${SYSTEM}`).bind(intent).first();
    if (row) return settle(env, row.session);
  }
  return null;
}

// ---- email ----------------------------------------------------------------------------------------------------------------
// One email through Resend: did it take it? When the answer means no email can go out at all (the key, the domain, the day's or the
// month's emails used up), that's written down, and the checkout stays shut until one gets through. A blip is tried once more.
// RESEND_API is for the local fake only, like STRIPE_API.
async function mail(env, { to, subject, text, id }, retry = true) {
  let answer = {}, status = 0;
  try {
    const res = await fetch(`${testMode(env) && env.RESEND_API ? env.RESEND_API : RESEND_API}/emails`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
        'User-Agent': 'theaotp-gate',  // Resend refuses a call without one
        ...(id ? { 'Idempotency-Key': id } : {}),
      },
      body: JSON.stringify({ from: `Rich at Art of the Possible <${env.KIT_MAIL_FROM}>`, to: [to], reply_to: HELP, subject, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) return true;
    status = res.status;
    answer = await res.json().catch(() => ({}));
  } catch {}
  const problem = `${status || 'no answer'} ${answer.name || ''}`.trim();  // never Resend's message, which can quote the address
  const shut = status === 401 || status === 403 || /quota/.test(problem);
  if (retry && !shut && (!status || status === 429 || status >= 500)) {
    await new Promise((done) => setTimeout(done, 1100));
    return mail(env, { to, subject, text, id }, false);
  }
  console.log('system email refused', problem);
  if (shut)
    await env.DB.prepare(`INSERT INTO kit_mail (id, problem, at) VALUES (1, ?1, ?2)
                          ON CONFLICT(id) DO UPDATE SET works_with = NULL, problem = ?1, at = ?2`).bind(problem, new Date().toISOString()).run();
  return false;
}

// Can a code go out? Having the settings doesn't prove it, so the first checkout with new ones sends an email to Resend's own test
// address, and so does the first after an email was refused. Everyone after that goes by the result. The kit's shop sends from the same
// address with the same key, so the two share the one row that says whether it works.
async function codesWork(env) {
  if (!env.RESEND_API_KEY || !env.KIT_MAIL_FROM) return false;
  const settings = await sealed(env.RESEND_API_KEY, env.KIT_MAIL_FROM);
  const row = await env.DB.prepare('SELECT works_with FROM kit_mail WHERE id = ?1').bind(1).first();
  if (row && row.works_with === settings) return true;
  if (!(await mail(env, { to: 'delivered@resend.dev', subject: 'Content system: can codes be sent?', text: 'Sent by the checkout to check that they can.' }))) return false;
  await env.DB.prepare(`INSERT INTO kit_mail (id, works_with, at) VALUES (1, ?1, ?2)
                        ON CONFLICT(id) DO UPDATE SET works_with = ?1, problem = NULL, at = ?2`).bind(settings, new Date().toISOString()).run();
  return true;
}

// Where their page is, once per sale: most people buy on a phone and need it on a computer.
async function welcome(env, row) {
  if (!env.RESEND_API_KEY || !env.KIT_MAIL_FROM || !row || !row.email || row.welcomed_at) return;
  const first = await env.DB.prepare('UPDATE kit_purchases SET welcomed_at = ?2 WHERE session = ?1 AND welcomed_at IS NULL AND refunded_at IS NULL RETURNING session')
    .bind(row.session, new Date().toISOString()).first();
  if (first) await mail(env, {
    id: `system-welcome-${row.ref}`, to: row.email, subject: 'Your content system page',
    text: `Thanks for buying the AOTP Content System.

Your page is ${SITE}/system/unlocked/

It's already open in the browser you paid in. On any other phone or computer, type this email address there and I'll send you a 6-digit code.

The system runs on a Mac with an Apple chip, in Codex or Claude Code, so if you bought it on your phone, open the page on your Mac next.

Your order number is ${row.ref}.

If you get stuck, reply to this email and it comes to me.

Rich
`,
  });
}

// ---- who gets in ----------------------------------------------------------------------------------------------------------
// The purchase this browser has been let in to. `session` is looked at first, when it has just come back from Stripe.
// A test purchase counts only while a test key is in.
const heldBy = (env, browser, session = '') => env.DB.prepare(`SELECT p.* FROM kit_browsers b JOIN kit_purchases p ON p.session = b.session
                                                                WHERE b.browser = ?1 AND b.seen_at > ?2 AND (p.live = 1 OR ?3 = 1) AND ${SYSTEM}
                                                                ORDER BY (p.session = ?4) DESC, (p.refunded_at IS NULL) DESC, p.paid_at DESC LIMIT 1`)
  .bind(browser, ago(LIMITS.browserDays * DAY), testMode(env) ? 1 : 0, session).first();

// Closes the browsers over the limit, starting with the one that has gone longest without a visit.
const trim = (env, session) => env.DB.prepare(`DELETE FROM kit_browsers WHERE session = ?1 AND browser NOT IN
                                                 (SELECT browser FROM kit_browsers WHERE session = ?1 ORDER BY seen_at DESC, rowid DESC LIMIT ?2)`)
  .bind(session, LIMITS.browsers);

// Back from Stripe. Works once, and only for the browser whose hash went through the checkout. A browser that can't keep a secret sent
// no hash, and then the first one here is let in: Stripe has only just sent it. All or nothing, so a dropped answer can be asked for again.
const FIRST = `session = ?1 AND ${SYSTEM} AND opened_at IS NULL AND (browser IS NULL OR browser = ?2)`;
const openFirst = (env, session, browser, now = new Date().toISOString()) => env.DB.batch([
  env.DB.prepare(`INSERT INTO kit_browsers (browser, session, made_at, seen_at) SELECT ?2, session, ?3, ?3 FROM kit_purchases WHERE ${FIRST}
                  ON CONFLICT(browser, session) DO UPDATE SET seen_at = excluded.seen_at`).bind(session, browser, now),
  env.DB.prepare(`UPDATE kit_purchases SET opened_at = ?3 WHERE ${FIRST}`).bind(session, browser, now),
  trim(env, session),
]);

async function unlock(env, session, browser, later) {
  if (session) {
    let row = await env.DB.prepare(`SELECT * FROM kit_purchases WHERE session = ?1 AND ${SYSTEM}`).bind(session).first();
    if (!row && env.STRIPE_SECRET_KEY) {
      const sale = await settle(env, session);
      if (sale.state === 'pending' || sale.state === 'unpaid') return { state: sale.state };
      row = sale.row;
    }
    if (row && !row.opened_at) await openFirst(env, session, browser);
    if (row) later(welcome(env, row));
  }
  return page(env, browser, session, later);
}

// What this browser gets to see. "email" covers everything else, so a stranger can't tell a spent address from a made-up one.
async function page(env, browser, session, later) {
  const row = await heldBy(env, browser, session);
  if (!row) return { state: 'email' };
  if (row.refunded_at) return { state: 'refunded' };
  later(env.DB.prepare('UPDATE kit_browsers SET seen_at = ?3 WHERE browser = ?1 AND session = ?2').bind(browser, row.session, new Date().toISOString()).run());
  const heads = await Promise.all(FILES.map((file) => env.KIT.head(file.object)));
  const files = FILES.flatMap(({ name, title }, i) => (heads[i] ? [{ name, title, bytes: heads[i].size }] : []));
  return { state: 'open', version: VERSION, ref: row.ref, email: masked(row.email), files };
}

// r***e@example.com: enough for its owner to recognise, and to spot a typo in.
function masked(email) {
  if (!email) return '';
  const at = email.lastIndexOf('@');
  return `${email[0]}***${at > 3 ? email[at - 1] : ''}${email.slice(at)}`;
}

// ---- codes ----------------------------------------------------------------------------------------------------------------
// Answers whether a code was made. Everything here happens for every address, bought or not, before anyone looks for a purchase.
// Only hashes are kept: the code's needs the browser's secret, which isn't stored, and the address's needs the email key. The product goes
// into the address's hash, so someone who has just asked for a kit code can ask for this one too.
async function askForCode(env, secret, email, later) {
  const code = newCode();
  const row = await env.DB.prepare(`INSERT INTO kit_codes (browser, email, code, made_at) SELECT ?1, ?2, ?3, ?4
                                    WHERE NOT EXISTS (SELECT 1 FROM kit_codes WHERE email = ?2 AND made_at > ?5)
                                      AND (SELECT COUNT(*) FROM kit_codes WHERE email = ?2 AND made_at > ?6) < ?8
                                      AND (SELECT COUNT(*) FROM kit_codes WHERE email = ?2 AND made_at > ?7) < ?9
                                    RETURNING id`)
    .bind(await hash(secret), await sealed(env.RESEND_API_KEY, `${PRODUCT.id} ${email}`), await sealed(secret, code), ago(0), ago(1), ago(60), ago(DAY), LIMITS.codesAnHour, LIMITS.codesADay).first();
  if (row) later(sendCode(env, row.id, email, code));
  return Boolean(row);
}

// After the answer has gone: find their newest purchase, tie the code to it, and send it.
async function sendCode(env, id, email, code) {
  await env.DB.prepare('DELETE FROM kit_codes WHERE made_at < ?1').bind(ago(DAY)).run();
  const row = await env.DB.prepare(`SELECT session FROM kit_purchases WHERE email = ?1 AND refunded_at IS NULL AND (live = 1 OR ?2 = 1) AND ${SYSTEM}
                                    ORDER BY paid_at DESC LIMIT 1`).bind(email, testMode(env) ? 1 : 0).first();
  if (!row) return;
  await env.DB.prepare('UPDATE kit_codes SET session = ?2 WHERE id = ?1').bind(id, row.session).run();
  await mail(env, {
    id: `system-code-${id}-${Date.now()}`, to: email, subject: `${code} is your content system code`,
    text: `Your code is ${code}

Type it on the content system page, in the browser you asked from. It works once, for the next ${LIMITS.codeMinutes} minutes.

Please don't pass it on. If you didn't ask for a code, you can ignore this: nobody gets in without it.

Rich, Art of the Possible
${SITE}/system/unlocked/
`,
  });
}

async function enterCode(env, secret, code, later) {
  const browser = await hash(secret);
  // The try is counted before the code is looked at, so a burst of guesses gets no more than the rest.
  const row = await env.DB.prepare(`UPDATE kit_codes SET tries = tries + 1
                                    WHERE id = (SELECT MAX(id) FROM kit_codes WHERE browser = ?1) AND used_at IS NULL AND tries < ?2 AND made_at > ?3
                                    RETURNING id, code, tries,
                                      (SELECT p.session FROM kit_purchases p WHERE p.session = kit_codes.session AND ${SYSTEM}) AS session`)
    .bind(browser, LIMITS.codeTries, ago(LIMITS.codeMinutes)).first();
  if (!row) return { problem: 'over' };
  const right = row.code === await sealed(secret, code);  // worked out first either way, so an address that never bought takes as long
  if (!right || !row.session) {
    const left = LIMITS.codeTries - row.tries;
    return left > 0 ? { problem: 'wrong', left } : { problem: 'over' };
  }
  const now = new Date().toISOString();
  await env.DB.batch([
    env.DB.prepare('UPDATE kit_codes SET used_at = ?2 WHERE id = ?1').bind(row.id, now),
    env.DB.prepare(`INSERT INTO kit_browsers (browser, session, made_at, seen_at) VALUES (?1, ?2, ?3, ?3)
                    ON CONFLICT(browser, session) DO UPDATE SET seen_at = excluded.seen_at`).bind(browser, row.session, now),
    trim(env, row.session),
  ]);
  return page(env, browser, row.session, later);
}

// ---- downloads ------------------------------------------------------------------------------------------------------------
const plain = (status, text, extra = {}) => new Response(text + '\n', {
  status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...extra },
});
const RAN_OUT = `This download link has run out: each one lasts an hour, for ${LIMITS.linkUses} downloads. Ask the person who bought the content system to press Copy again on their page (${SITE}/system/unlocked/) and use the new link.`;
const REFUNDED = 'This purchase was refunded, so its downloads are closed.';

// Has this purchase had its downloads? Answers which limit, or nothing.
const spent = (row, now = new Date().toISOString()) =>
  row.version === VERSION && row.version_downloads >= LIMITS.downloadsAVersion ? 'version'
    : (row.last_download_at || '').slice(0, 10) === now.slice(0, 10) && row.day_downloads >= LIMITS.downloadsADay ? 'day' : '';

async function newLink(env, browser, file, later) {
  const row = await heldBy(env, browser);
  if (!row || row.refunded_at) return [403, { state: row ? 'refunded' : 'email' }];
  const limit = spent(row);
  if (limit) return [429, { limit, ref: row.ref }];
  const link = newKey(), now = Date.now();
  await env.DB.prepare('INSERT INTO kit_links (link, session, file, made_at) VALUES (?1, ?2, ?3, ?4)')
    .bind(await hash(link), row.session, file.name, new Date(now).toISOString()).run();
  later(env.DB.prepare('DELETE FROM kit_links WHERE made_at < ?1').bind(ago(DAY)).run());
  return [200, { path: `/system/get/${link}/${file.name}`, until: new Date(now + LIMITS.linkMinutes * 60e3).toISOString(), uses: LIMITS.linkUses }];
}

// The end of a zip in the bucket: where a licence can go in. Null when the file isn't there or isn't a zip this works on.
async function endOf(env, file) {
  const read = async (options) => {
    const part = await env.KIT.get(file.object, options);
    return part && part.body ? { etag: part.etag, ...zipEnd(new Uint8Array(await part.arrayBuffer())) } : null;
  };
  let end = await read({ range: { suffix: 65536 } });
  if (end && end.need) end = await read({ range: { suffix: end.need }, onlyIf: { etagMatches: end.etag } });
  return end && end.index ? end : null;
}

const licence = (row) => `AOTP Content System
Licensed to one person

Order   ${row.ref}
Paid    ${row.paid_at.slice(0, 10)}
Email   ${masked(row.email)}

This copy is for one person: the one who bought it. Use it to make your own
Reels and posts, and in work you do for clients. Please don't share it, sell
it or give it away. Anyone else who wants to use it needs their own copy, from
https://theaotp.com/system/

LICENCE.md, in this folder, has the full terms.
`;

async function download(request, env, path) {
  const [, link = '', name = ''] = path.match(/^\/system\/get\/([^/]+)\/([^/]+)$/) || [];
  const file = FILES.find((f) => f.name === name);
  if (!KEY_RE.test(link) || !file) return plain(404, 'That download link is not right. Copy it again from your content system page.');
  if (!env.DB || !env.KIT) return plain(503, 'Downloads are closed for a moment. Try again in a few minutes.');
  let body;
  try {
    const key = await hash(link), since = ago(LIMITS.linkMinutes);
    const lookup = env.DB.prepare(`SELECT p.*, l.uses, l.made_at FROM kit_links l JOIN kit_purchases p ON p.session = l.session
                                      WHERE l.link = ?1 AND l.file = ?2 AND (p.live = 1 OR ?3 = 1) AND ${SYSTEM}`).bind(key, file.name, testMode(env) ? 1 : 0);
    const row = await lookup.first();
    if (!row) return plain(404, RAN_OUT);
    if (row.refunded_at) return plain(403, REFUNDED);
    if (row.made_at <= since || row.uses >= LIMITS.linkUses) return plain(410, RAN_OUT);
    const end = await endOf(env, file);
    if (!end) { console.log('system zip missing from the bucket, or not one a licence can go in', file.object); return plain(503, 'That file is being replaced. Try again in a few minutes.'); }
    const rest = zipRest(end, `${end.folder}LICENCE-${row.ref}.txt`, licence(row));
    const headers = {
      'Content-Type': 'application/zip',
      'Content-Length': String(end.start + rest.length),
      'Content-Disposition': `attachment; filename="${file.object}"`,
      'Cache-Control': 'private, no-store',
      'X-Content-Type-Options': 'nosniff',
      'X-Robots-Tag': 'noindex',
      'Referrer-Policy': 'no-referrer',
    };
    if (request.method === 'HEAD') return new Response(null, { headers });
    // Opened before it's counted, so a file that has gone, is changing or can't be read costs the buyer nothing.
    const files = await env.KIT.get(file.object, { range: { offset: 0, length: end.start }, onlyIf: { etagMatches: end.etag } });
    if (!files || !files.body) return plain(503, 'That file is being replaced. Try again in a minute.');
    body = files.body;
    const refuse = (...answer) => { body.cancel().catch(() => {}); return plain(...answer); };
    // One D1 transaction. The purchase checks both limits and the link again after the storage read.
    // SQLite changes() is 1 only if that purchase was counted. If either write fails, both roll back.
    const now = new Date().toISOString(), cutoff = ago(LIMITS.linkMinutes);
    const [counted] = await env.DB.batch([
      env.DB.prepare(`UPDATE kit_purchases SET downloads = downloads + 1, last_download_at = ?2,
                      day_downloads = CASE WHEN substr(last_download_at, 1, 10) = substr(?2, 1, 10) THEN day_downloads + 1 ELSE 1 END,
                      version_downloads = CASE WHEN version = ?3 THEN version_downloads + 1 ELSE 1 END, version = ?3
                    WHERE session = ?1 AND refunded_at IS NULL AND ${SYSTEM}
                      AND (last_download_at IS NULL OR substr(last_download_at, 1, 10) <> substr(?2, 1, 10) OR day_downloads < ?4)
                      AND (version IS NULL OR version <> ?3 OR version_downloads < ?5)
                      AND EXISTS (SELECT 1 FROM kit_links WHERE link = ?6 AND session = ?1 AND file = ?7 AND uses < ?8 AND made_at > ?9)
                    RETURNING session`)
        .bind(row.session, now, VERSION, LIMITS.downloadsADay, LIMITS.downloadsAVersion, key, file.name, LIMITS.linkUses, cutoff),
      env.DB.prepare('UPDATE kit_links SET uses = uses + 1 WHERE link = ?1 AND changes() = 1').bind(key),
    ]);
    if (!counted.results.length) {
      const row2 = await lookup.first();
      if (row2?.refunded_at) return refuse(403, REFUNDED);
      if (!row2 || row2.made_at <= cutoff || row2.uses >= LIMITS.linkUses) return refuse(410, RAN_OUT);
      return refuse(429, spent(row2, now) === 'version'
        ? `This purchase has had its ${LIMITS.downloadsAVersion} downloads of version ${VERSION}. Email Rich at ${HELP} with order number ${row.ref}.`
        : `This purchase has had its ${LIMITS.downloadsADay} downloads for today. It opens again tomorrow.`, { 'Retry-After': '3600' });
    }
    const { readable, writable } = new FixedLengthStream(end.start + rest.length);
    (async () => {
      await body.pipeTo(writable, { preventClose: true });
      const last = writable.getWriter();
      await last.write(rest);
      await last.close();
    })().catch(() => {});  // they stopped the download
    return new Response(readable, { headers });
  } catch (err) {
    body?.cancel().catch(() => {});
    console.log('system download failed', String(err));
    return plain(503, 'The download did not start. Try again in a minute.');
  }
}

// ---- routes ---------------------------------------------------------------------------------------------------------------
// `tools` comes from worker.js: the CORS headers for this origin, whether it is one of ours, the visitor's IP, and its
// rate-limit and after-the-answer helpers.
export async function handleSystem(request, env, { url, headers, known, origin, ip, allowed, later }) {
  const path = url.pathname;
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...headers, 'Cache-Control': 'no-store' } });

  if (path.startsWith('/system/get/')) {
    if (request.method !== 'GET' && request.method !== 'HEAD') return plain(405, 'GET only');
    if (!(await allowed(env.KIT_PER_IP, ip))) return plain(429, 'Too many requests. Wait a minute and try again.', { 'Retry-After': '60' });
    return download(request, env, path);
  }
  if (request.method !== 'POST') return json({ error: 'POST only' }, 405);

  if (path === '/system/stripe') {
    if (Number(request.headers.get('Content-Length') || 0) > MAX_EVENT) return json({ error: 'too large' }, 413);
    const raw = await request.arrayBuffer();
    if (raw.byteLength > MAX_EVENT) return json({ error: 'too large' }, 413);
    if (!(await signatureOk(request.headers.get('Stripe-Signature'), raw, hookSecret(env)))) return json({ error: 'bad signature' }, 400);
    try {
      const sale = await handleEvent(env, JSON.parse(new TextDecoder().decode(raw)));
      if (sale && sale.row) later(welcome(env, sale.row));
      return json({ received: true });
    } catch (err) {
      // Anything but a 2xx makes Stripe send it again, for up to three days.
      console.log('system webhook failed', String(err));
      return json({ error: 'try again' }, 500);
    }
  }

  // Everything below is called by our own pages.
  if (!known) return json({ error: 'forbidden' }, 403);
  if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY) return json({ error: 'too large' }, 413);
  const text = await request.text();
  if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);
  if (!(await allowed(env.KIT_PER_IP, ip))) return json({ error: 'too many requests' }, 429);
  let body = {};
  try { body = JSON.parse(text) || {}; } catch {}
  const secret = typeof body.browser === 'string' && KEY_RE.test(body.browser) ? body.browser : '';

  try {
    if (path === '/system/checkout') {
      const why = await shut(env, origin);
      if (why) {
        console.log('system not open:', why);
        return json({ error: 'not open yet', why }, 503);
      }
      return json({ url: await createCheckout(env, origin, secret, reel(body.src)) });
    }

    if (path === '/system/unlock') {
      const session = typeof body.s === 'string' && SESSION_RE.test(body.s) ? body.s : '';
      return json(secret ? await unlock(env, session, await hash(secret), later) : { state: 'email' });
    }

    if (path === '/system/code') {
      const email = (typeof body.email === 'string' ? body.email : '').trim().toLowerCase();
      if (!secret || email.length > 254 || !EMAIL_RE.test(email)) return json({ error: 'invalid email' }, 400);
      // A refused email in the last ten minutes means nobody's code would arrive, so nobody is told that one is coming.
      const down = !env.RESEND_API_KEY || !env.KIT_MAIL_FROM
        || await env.DB.prepare('SELECT 1 FROM kit_mail WHERE id = ?1 AND problem IS NOT NULL AND at > ?2').bind(1, ago(10)).first();
      if (down) return json({ error: 'no email' }, 503);
      return (await askForCode(env, secret, email, later)) ? json({ ok: true }) : json({ error: 'wait' }, 429);
    }

    if (path === '/system/enter') {
      const code = String(body.code || '').replace(/\D/g, '');
      if (!secret || code.length !== 6) return json({ error: 'invalid code' }, 400);
      return json(await enterCode(env, secret, code, later));
    }

    if (path === '/system/link') {
      const file = FILES.find((f) => f.name === body.file);
      if (!secret || !file) return json({ error: 'not found' }, 404);
      const [status, answer] = await newLink(env, await hash(secret), file, later);
      return json(answer, status);
    }
  } catch (err) {
    console.log(`${path} failed`, String(err));
    return json({ error: 'try again' }, path === '/system/checkout' ? 502 : 503);
  }

  return json({ error: 'not found' }, 404);
}
