// node --test feedback.test.mjs
// The check-in a week after a sale (feedback.js), through the whole worker: the hourly timer that sends it, the page its stars open, and the
// email Rich gets back. Resend is stripe-fake.mjs, the database is a real SQLite one with schema.sql applied, and nothing here goes online.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';
import { PRODUCTS, WHEN } from './feedback.js';
import { PRODUCT as SYSTEM } from './system.js';
import { fakeMail } from './stripe-fake.mjs';

const MINUTE = 60e3, HOUR = 60 * MINUTE, DAY = 24 * HOUR, START = Date.parse('2027-01-02T00:23:00Z');
const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const HELP = 'rich@example.com';

// D1 over a real SQLite database. Every answer lets the other requests go first, the way a network does, so requests sent together really race.
function database() {
  const db = new DatabaseSync(':memory:');
  db.exec(read('./schema.sql'));
  const soon = (work) => async () => { await new Promise(setImmediate); return work(); };
  return {
    prepare: (sql) => ({ bind: (...values) => ({
      run: soon(() => { db.prepare(sql).run(...values); }), first: soon(() => db.prepare(sql).get(...values) ?? null), all: soon(() => ({ results: db.prepare(sql).all(...values) })) }) }),
    rows: (sql, ...values) => db.prepare(sql).all(...values).map((row) => ({ ...row })),
  };
}

function setUp(t, { on = true, ...extra } = {}) {
  t.mock.timers.enable({ apis: ['Date'], now: START });
  const mail = fakeMail(), DB = database();
  const env = { DB, STRIPE_SECRET_KEY: 'rk_live_fake', RESEND_API_KEY: 're_fake', KIT_MAIL_FROM: 'kit@mail.theaotp.com', NOTIFY_TO: HELP, ...extra };
  globalThis.fetch = mail.fetch;
  if (on) DB.rows('INSERT INTO kit_feedback_switch (id, on_at) VALUES (1, ?) RETURNING id', new Date(START).toISOString());
  let orders = 0;
  const waiting = async (work) => { const pending = []; const out = await work({ waitUntil: (p) => pending.push(p) }); await Promise.all(pending); return out; };
  const s = {
    env, DB, mail,
    tick: (ms) => t.mock.timers.setTime(Date.now() + ms),
    hour: () => waiting((ctx) => worker.scheduled({ cron: '23 * * * *' }, env, ctx)),
    sold: ({ email = 'buyer@example.com', product = 'aotp-motion-kit', days = 7, live = 1, refunded = null } = {}) => {
      const ref = `AOTP-${String(++orders).padStart(8, '0')}`;
      DB.rows(`INSERT INTO kit_purchases (session, product, ref, email, amount, currency, live, paid_at, refunded_at) VALUES (?, ?, ?, ?, 4900, 'usd', ?, ?, ?) RETURNING ref`,
        `cs_live_${'a'.repeat(20)}${orders}`, product, ref, email, live, new Date(Date.now() - days * DAY - MINUTE).toISOString(), refunded);
      return ref;
    },
    say: (body, { origin = 'https://theaotp.com', path = '/feedback/say' } = {}) => waiting((ctx) => worker.fetch(new Request(`https://gate.test${path}`, {
      method: 'POST', headers: { Origin: origin, 'CF-Connecting-IP': '203.0.113.9' }, body: typeof body === 'string' ? body : JSON.stringify(body) }), env, ctx)),
    asked: () => mail.sent.filter((m) => m.to !== HELP),
    told: () => mail.sent.filter((m) => m.to === HELP),
    row: () => DB.rows('SELECT * FROM kit_feedback')[0],
  };
  return s;
}
// The five star links in one email, as the person pressing them gets them.
const stars = (email) => Object.fromEntries([...email.text.matchAll(/https:\/\/theaotp\.com\/feedback\/\?r=([A-Za-z0-9_-]{43})&s=([1-5])/g)].map(([url, r, s]) => [s, { url, r, stars: Number(s) }]));
const code = (email) => stars(email)[5].r;

test('a week after paying, the buyer gets one email about what they bought, and never a second', async (t) => {
  const s = setUp(t);
  const ref = s.sold({ email: 'kit@example.com' });
  s.sold({ email: 'system@example.com', product: SYSTEM.id, days: 6 });
  await s.hour();
  assert.deepEqual(s.asked().map((m) => m.to), ['kit@example.com'], 'six days is too soon');
  const [email] = s.asked();
  assert.equal(email.subject, "How's the motion kit going?");
  assert.equal(email.from, 'Rich at Art of the Possible <kit@mail.theaotp.com>');
  assert.equal(email.reply_to, HELP, 'a reply goes to Rich');
  for (const part of [email.text, email.html]) {
    assert.match(part, /set up all right\?/);
    assert.match(part, /How are your videos looking\?/);
    assert.match(part, /just reply to this email or give a rating and your thoughts by clicking below/);
    assert.match(part, /posted any videos online/);
    assert.match(part, new RegExp(ref));
    assert.doesNotMatch(part, /content system|undefined|null|—|–/);
  }
  await s.hour(); s.tick(30 * DAY); await s.hour();
  assert.equal(s.asked().filter((m) => m.to === 'kit@example.com').length, 1);
});

test('the content system has its own, a week after its own sale', async (t) => {
  const s = setUp(t);
  s.sold({ product: SYSTEM.id });
  await s.hour();
  assert.equal(s.asked()[0].subject, "How's the content system going?");
  assert.doesNotMatch(s.asked()[0].text + s.asked()[0].html, /motion kit/i);
});

test('nobody is emailed until it has been switched on', async (t) => {
  const s = setUp(t, { on: false });
  s.sold();
  await s.hour();
  assert.equal(s.mail.sent.length, 0);
});

test('a refund, a pretend sale, a sale from long ago and one with no address are all left alone', async (t) => {
  const s = setUp(t);
  s.sold({ email: 'refunded@example.com', refunded: '2026-12-30T00:00:00Z' });
  s.sold({ email: 'pretend@example.com', live: 0 });
  s.sold({ email: 'old@example.com', days: WHEN.tooLateDays });
  s.sold({ email: null });
  s.sold({ email: 'other@example.com', product: 'something-else' });
  await s.hour();
  assert.deepEqual(s.mail.sent, []);
});

test('somebody who bought both hears about them days apart, and twice the same thing only once', async (t) => {
  const s = setUp(t);
  s.sold({ days: 8 }); s.sold({ product: SYSTEM.id, days: 7 }); s.sold({ days: 7 });
  await s.hour(); await s.hour();
  assert.deepEqual(s.asked().map((m) => m.subject), ["How's the motion kit going?"]);
  s.tick(WHEN.apartDays * DAY + HOUR);
  await s.hour(); await s.hour();
  assert.deepEqual(s.asked().map((m) => m.subject), ["How's the motion kit going?", "How's the content system going?"]);
});

test('a rush of sales leaves most of the day\'s emails for the codes that open the pages', async (t) => {
  const s = setUp(t);
  for (let i = 0; i < 70; i++) s.sold({ email: `buyer${i}@example.com` });
  for (let hour = 0; hour < 12; hour++) { await s.hour(); s.tick(HOUR); }
  assert.equal(s.asked().length, WHEN.perDay);
  for (let hour = 0; hour < 24; hour++) { await s.hour(); s.tick(HOUR); }
  assert.equal(new Set(s.asked().map((m) => m.to)).size, 70);
  assert.equal(s.asked().length, 70);
});

test('two timers at once still send one email', async (t) => {
  const s = setUp(t);
  s.sold();
  await Promise.all([s.hour(), s.hour(), s.hour()]);
  assert.equal(s.asked().length, 1);
});

test("an email that didn't go out is tried again an hour later, with the same links", async (t) => {
  const s = setUp(t);
  s.sold();
  s.mail.state.refuse = [500, 'internal_server_error'];
  await s.hour();
  assert.equal(s.asked().length, 0);
  const tried = s.mail.calls.map((c) => c.body);
  s.mail.state.refuse = null; s.tick(HOUR);
  await s.hour();
  assert.equal(s.asked().length, 1);
  assert.equal(s.mail.calls.at(-1).body, tried[0], 'the same email, so Resend can tell it apart from a new one');
  assert.equal(s.mail.calls.at(-1).headers['idempotency-key'], s.mail.calls[0].headers['idempotency-key']);
  assert.equal((await s.say({ r: code(s.asked()[0]), stars: 5, from: 'email' })).status, 200);
});

test('the email has five star buttons, and each one is a link with its own number', async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  const [email] = s.asked(), links = stars(email);
  assert.deepEqual(Object.keys(links), ['1', '2', '3', '4', '5']);
  assert.equal(new Set(Object.values(links).map((l) => l.r)).size, 1);
  for (const { url } of Object.values(links)) assert.equal(email.html.split(url.replace('&', '&amp;')).length, 2, 'once each in the drawn one');
  assert.doesNotMatch(email.text + email.html, /buyer@example\.com|cs_live_/, "nobody's address or payment is in a link");
  assert.doesNotMatch(email.html, /<script|<img|http:/, 'nothing that tracks or needs loading');
  assert.equal(JSON.stringify(s.row()).includes(links[1].r), false, 'the code itself is never written down');
});

test('a star pressed in the email counts, and Rich hears about it once', async (t) => {
  const s = setUp(t);
  const ref = s.sold();
  await s.hour();
  const answer = await s.say({ r: code(s.asked()[0]), stars: 4, from: 'email' });
  assert.deepEqual([answer.status, await answer.json()], [200, { ok: true, name: 'motion kit', stars: 4 }]);
  assert.equal(answer.headers.get('Access-Control-Allow-Origin'), 'https://theaotp.com');
  await s.hour(); s.tick((WHEN.tellMinutes - 1) * MINUTE); await s.hour();
  assert.equal(s.told().length, 0, 'they may be typing a reason');
  s.tick(HOUR); await s.hour(); s.tick(HOUR); await s.hour();
  assert.equal(s.told().length, 1);
  const [note] = s.told();
  assert.equal(note.subject, '★★★★☆ for the motion kit');
  assert.match(note.text, /4 out of 5/);
  assert.match(note.text, new RegExp(ref));
  assert.equal(note.reply_to, 'buyer@example.com', 'reply, and it goes to them');
});

test('a reason goes to Rich straight away, as they typed it, and a star before it is not a second email', async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  const r = code(s.asked()[0]);
  await s.say({ r, stars: 4, from: 'email' });
  s.tick(MINUTE);
  const answer = await s.say({ r, stars: 3, reason: '  Loved it.\r\n\r\nCouldn’t find the fonts <b>though</b>.  ' });
  assert.deepEqual(await answer.json(), { ok: true, name: 'motion kit', stars: 3 });
  assert.equal(s.told().length, 1);
  assert.equal(s.told()[0].subject, '★★★☆☆ for the motion kit');
  assert.match(s.told()[0].text, /Loved it\.\n\nCouldn’t find the fonts <b>though<\/b>\./);
  assert.equal(s.told()[0].html, undefined, 'plain text, so nothing they type can be anything else');
  s.tick(HOUR); await s.hour();
  assert.equal(s.told().length, 1);
});

test('a reason after Rich has heard about the star is a new email, up to three in all', async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  const r = code(s.asked()[0]);
  await s.say({ r, stars: 5, from: 'email' });
  s.tick(HOUR); await s.hour();
  for (let i = 0; i < 6; i++) { s.tick(MINUTE); await s.say({ r, stars: 5, reason: `more ${i}` }); }
  s.tick(HOUR); await s.hour();
  assert.equal(s.told().length, 3);
  assert.equal(s.row().reason, 'more 5', 'the last one is still kept');
});

test('a mail scanner that opens every star counts for nothing, and the person after it does', async (t) => {
  for (const together of [true, false]) {
    const s = setUp(t);
    s.sold();
    await s.hour();
    const r = code(s.asked()[0]), press = (n) => s.say({ r, stars: n, from: 'email' });
    if (together) await Promise.all([1, 2, 3, 4, 5].map(press));
    else for (const n of [1, 2, 3, 4, 5]) { s.tick(20e3); await press(n); }
    assert.equal(s.row().stars, null);
    s.tick(HOUR); await s.hour();
    assert.equal(s.told().length, 0);
    assert.deepEqual(await (await press(4)).json(), { ok: true, name: 'motion kit', stars: 4 });
    s.tick(HOUR); await s.hour();
    assert.equal(s.told().length, 1);
    t.mock.timers.reset();
  }
});

test("a star pressed on the page beats the email's, whatever opens the link later", async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  const r = code(s.asked()[0]);
  await s.say({ r, stars: 2, from: 'email' });
  await s.say({ r, stars: 5 });
  assert.deepEqual(await (await s.say({ r, stars: 2, from: 'email' })).json(), { ok: true, name: 'motion kit', stars: 5 });
  assert.equal(s.row().stars, 5);
});

test("an email to Rich that didn't go out is tried again", async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  s.mail.state.refuse = [500, 'internal_server_error'];
  await s.say({ r: code(s.asked()[0]), stars: 1, reason: 'It never opened.' });
  assert.equal(s.told().length, 0);
  s.mail.state.refuse = null; s.tick(HOUR); await s.hour();
  assert.equal(s.told().length, 1);
  assert.match(s.told()[0].text, /It never opened\./);
});

test('made-up codes, made-up stars, other sites and huge messages change nothing', async (t) => {
  const s = setUp(t);
  s.sold();
  await s.hour();
  const r = code(s.asked()[0]);
  assert.equal((await s.say({ r: 'x'.repeat(43), stars: 5 })).status, 404);
  assert.equal((await s.say({ stars: 5 })).status, 404);
  for (const bad of [0, 6, 4.5, '4', null, undefined, [5]]) assert.equal((await s.say({ r, stars: bad })).status, 400, String(bad));
  assert.equal((await s.say({ r, stars: 5 }, { origin: 'https://elsewhere.example' })).status, 403);
  assert.equal((await s.say('{"r":"' + r + '","stars":5,"reason":"' + 'a'.repeat(20000) + '"}')).status, 413);
  assert.equal((await s.say('not json')).status, 404);
  assert.equal((await s.say({ r, stars: 5 }, { path: '/feedback/nothing' })).status, 404);
  assert.equal(s.row().stars, null);
  s.env.KIT_PER_IP = { limit: async () => ({ success: false }) };
  assert.equal((await s.say({ r, stars: 5 })).status, 429);
  delete s.env.KIT_PER_IP;
  await s.say({ r, stars: 5, reason: 'é'.repeat(5000) });
  assert.equal(s.row().reason.length, 2000);
});

test('a sample goes to Rich and nobody else, once for each code, and his answers come back the way a buyer\'s would', async (t) => {
  const s = setUp(t, { on: false });
  s.sold();
  const { createHash } = await import('node:crypto');
  const put = (word, minutesAgo = 0) => s.DB.rows(`INSERT INTO kit_feedback_switch (id, sample, sample_at) VALUES (1, ?1, ?2)
    ON CONFLICT(id) DO UPDATE SET sample = ?1, sample_at = ?2 RETURNING id`, createHash('sha256').update(word).digest('base64url'), new Date(Date.now() - minutesAgo * MINUTE).toISOString());
  const ask = async (word) => (await s.say({ code: word }, { path: '/feedback/sample' })).json();
  const word = 'w'.repeat(43);
  assert.deepEqual(await ask(word), { sent: 0 }, 'only a code that was put in the database');
  put(word, 11);
  assert.deepEqual(await ask(word), { sent: 0 }, 'and only for ten minutes');
  put(word);
  assert.deepEqual(await ask(word), { sent: Object.keys(PRODUCTS).length });
  assert.deepEqual(await ask(word), { sent: 0 });
  assert.deepEqual(new Set(s.mail.sent.map((m) => m.to)), new Set([HELP]));
  assert.deepEqual(s.told().map((m) => m.subject).sort(), ["Sample: How's the content system going?", "Sample: How's the motion kit going?"]);
  await s.say({ r: code(s.told()[0]), stars: 4, reason: 'Trying it.' });
  assert.equal(s.told().length, 3);
  assert.match(s.told()[2].subject, /^Sample: ★★★★☆/);
  // later samples start clean, and none of it stops a real buyer being asked
  put(word); s.tick(HOUR); put(word);
  assert.deepEqual(await ask(word), { sent: Object.keys(PRODUCTS).length });
  s.DB.rows('UPDATE kit_feedback_switch SET on_at = ? RETURNING id', new Date().toISOString());
  await s.hour();
  assert.equal(s.asked().length, 1);
});

test('with no key, no sender, nowhere to answer or no tables, the hourly timer does nothing and nothing breaks', async (t) => {
  const s = setUp(t);
  s.sold();
  for (const name of ['RESEND_API_KEY', 'KIT_MAIL_FROM', 'NOTIFY_TO']) {
    const kept = s.env[name];
    delete s.env[name]; await s.hour(); s.env[name] = kept;
  }
  assert.equal(s.mail.calls.length, 0);
  const bare = { ...s.env, RESEND_API_KEY: 're_fake', DB: { prepare: () => ({ bind: () => ({ first: async () => { throw new Error('no such table'); }, all: async () => { throw new Error('no such table'); } }) }) } };
  const pending = [];
  await worker.scheduled({}, bare, { waitUntil: (p) => pending.push(p) });
  await Promise.all(pending);
});

test('both products are here under the ids they are sold with, the timer is on, and no address is written in the code', () => {
  const kit = read('./kit.js').match(/id: '(aotp-[a-z-]+)'/)[1];
  assert.deepEqual(Object.keys(PRODUCTS).sort(), [SYSTEM.id, kit].sort());
  assert.doesNotMatch(read('./feedback.js'), /[a-z0-9.]+@[a-z0-9]/i);
  assert.match(read('./wrangler.toml'), /\[triggers\]\s*\ncrons = \["23 \* \* \* \*"\]/);
});

test('the page the stars open stays out of search, loads only its own files, and talks to the worker every other page does', () => {
  const page = read('../feedback/index.html'), script = read('../feedback/feedback.js'), gate = read('../f.js').match(/https:\/\/theaotp-gate[a-z.-]+/)[0];
  assert.match(page, /<meta name="robots" content="noindex/);
  assert.match(page, /<meta name="referrer" content="no-referrer">/);
  assert.deepEqual([...page.matchAll(/<script[^>]*>/g)].map(([tag]) => tag), ['<script src="feedback.js" defer>']);
  assert.ok(page.includes(`connect-src 'self' ${gate} `) && script.includes(`'${gate}'`), 'the same worker');
  assert.ok(!read('../sitemap.xml').includes('/feedback'), 'not in the sitemap');
  for (const [, path] of page.matchAll(/(?:src|href)="(\/[^"]+\.[a-z0-9]+)"/g)) assert.ok(existsSync(new URL('..' + path, import.meta.url)), `${path} is on the site`);
});
