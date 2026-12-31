// node --test worker.test.mjs
// The gate is production: every kit page's email form depends on /subscribe. These tests pin
// its behaviour and prove that funnel tracking can never change or break a signup response.
// The list tests run on a real SQLite database with schema.sql applied, so the list's SQL is
// exercised exactly as D1 (SQLite) will run it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';

const ORIGIN = 'https://theaotp.com';

// Since 2026-10-10 the gate keeps its own list and calls no email service on a signup.
const outside = [];
globalThis.fetch = async (url) => {
  outside.push(String(url));
  throw new Error(`the gate called out to ${url}`);
};

// Captures writes without running them: for the page-event tests, which check what was bound.
function fakeDb({ fail = false } = {}) {
  const writes = [];
  const statement = (sql) => ({
    bind: (...args) => ({
      sql, args,
      run: async () => { if (fail) throw new Error('d1 down'); writes.push({ sql, args }); },
    }),
  });
  return {
    writes,
    prepare: statement,
    batch: async (statements) => {
      if (fail) throw new Error('d1 down');
      statements.forEach((s) => writes.push({ sql: s.sql, args: s.args }));
    },
  };
}

// D1's API over a real in-memory SQLite database with schema.sql applied. A batch is one
// transaction, as on D1.
function sqliteDb({ fail = false } = {}) {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const check = () => { if (fail) throw new Error('d1 down'); };
  const prepare = (sql) => ({
    bind: (...args) => ({
      exec: () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => { check(); db.prepare(sql).run(...args); },
      first: async () => { check(); return db.prepare(sql).get(...args) ?? null; },
      all: async () => { check(); return { results: db.prepare(sql).all(...args) }; },
    }),
  });
  return {
    prepare,
    batch: async (statements) => {
      check();
      db.exec('BEGIN');
      try {
        const results = statements.map((s) => s.exec());
        db.exec('COMMIT');
        return results;
      } catch (err) {
        db.exec('ROLLBACK');
        throw err;
      }
    },
    raw: db,
    rows: (sql, ...args) => db.prepare(sql).all(...args).map((row) => ({ ...row })),
  };
}

async function post(path, body, { env = {}, origin = ORIGIN, agent = 'Mozilla/5.0 Instagram' } = {}) {
  const pending = [];
  const request = new Request('https://gate.test' + path, {
    method: 'POST',
    headers: { Origin: origin, 'User-Agent': agent, 'CF-Connecting-IP': '203.0.113.9' },
    body: JSON.stringify(body),
  });
  const response = await worker.fetch(request, env, { waitUntil: (p) => pending.push(p) });
  await Promise.all(pending);
  return response;
}

const CTX = { vid: 'vabc123', src: 'fx9k2a', t: '', page: '/fix/' };
const KIT = 'Unlock the guide and subscribe to AOTP';
const subscriber = (DB, email) => DB.rows('SELECT email, status, source FROM subscribers WHERE email = ?1', email)[0];
const consents = (DB, email) =>
  DB.rows('SELECT method, wording, page, campaign_code, link_token, visitor_id FROM consent_records WHERE email = ?1 ORDER BY id', email);
const emailLabels = (DB) => DB.rows("SELECT label FROM events WHERE type = 'email' ORDER BY id").map((r) => r.label);
const seed = (DB, email, status) =>
  DB.raw.prepare(`INSERT INTO subscribers (email, status, subscribed_at, last_signup_at, source, buttondown_type)
                  VALUES (?1, ?2, '2026-08-01T00:00:00Z', '2026-08-01T00:00:00Z', 'buttondown', ?3)`)
    .run(email, status, status === 'pending' ? 'unactivated' : status);

test('a new signup goes on our own list with its consent record, is tracked, and is remembered', async () => {
  const DB = sqliteDb();
  const res = await post('/subscribe', { email: ' Person@Example.com ', ctx: CTX }, { env: { DB } });
  assert.deepEqual(await res.json(), { ok: true, new: true, member: true });
  assert.deepEqual(subscriber(DB, 'person@example.com'), { email: 'person@example.com', status: 'subscribed', source: 'gate' });
  assert.deepEqual(consents(DB, 'person@example.com'), [
    { method: 'guide_gate', wording: KIT, page: '/fix/', campaign_code: 'fx9k2a', link_token: null, visitor_id: 'vabc123' },
  ]);
  assert.deepEqual(DB.rows("SELECT vid, page, src, label FROM events WHERE type = 'email'"),
    [{ vid: 'vabc123', page: '/fix/', src: 'fx9k2a', label: 'new' }]);
  assert.equal(DB.rows('SELECT email FROM visitors WHERE vid = ?1', 'vabc123')[0].email, 'person@example.com');
  assert.deepEqual(outside, []);
});

test('the homepage form (no ctx) signs up with its own wording and no funnel event', async () => {
  const DB = sqliteDb();
  const res = await post('/subscribe', { email: 'home@example.com' }, { env: { DB } });
  assert.deepEqual(await res.json(), { ok: true, new: true, member: true });
  assert.deepEqual(consents(DB, 'home@example.com'), [
    { method: 'homepage_form', wording: 'Subscribe', page: null, campaign_code: null, link_token: null, visitor_id: null },
  ]);
  assert.deepEqual(emailLabels(DB), []);
});

test('a subscriber who signs up again is welcomed back, with a second consent record', async () => {
  const DB = sqliteDb();
  await post('/subscribe', { email: 'back@example.com', ctx: CTX }, { env: { DB } });
  const res = await post('/subscribe', { email: 'back@example.com', ctx: { ...CTX, page: '/ai-pm/' } }, { env: { DB } });
  assert.deepEqual(await res.json(), { ok: true, new: false, member: true });
  assert.equal(subscriber(DB, 'back@example.com').status, 'subscribed');
  assert.deepEqual(consents(DB, 'back@example.com').map((c) => c.page), ['/fix/', '/ai-pm/']);
  assert.deepEqual(emailLabels(DB), ['new', 'returning']);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM subscribers')[0].n, 1);
});

test('an old unconfirmed Buttondown signup becomes subscribed when they sign up again', async () => {
  const DB = sqliteDb();
  seed(DB, 'old@example.com', 'pending');
  const res = await post('/subscribe', { email: 'old@example.com', ctx: CTX }, { env: { DB } });
  assert.deepEqual(await res.json(), { ok: true, new: false, member: true });
  assert.deepEqual(subscriber(DB, 'old@example.com'), { email: 'old@example.com', status: 'subscribed', source: 'buttondown' });
  assert.equal(consents(DB, 'old@example.com').length, 1);
  assert.deepEqual(emailLabels(DB), ['reactivated']);
});

test('unsubscribed or suppressed people are never switched back on, and the guide still opens', async () => {
  for (const status of ['unsubscribed', 'suppressed']) {
    const DB = sqliteDb();
    seed(DB, 'gone@example.com', status);
    const res = await post('/subscribe', { email: 'gone@example.com', ctx: CTX }, { env: { DB } });
    assert.deepEqual(await res.json(), { ok: true, new: false, member: true }, status);
    assert.equal(subscriber(DB, 'gone@example.com').status, status);
    assert.deepEqual(consents(DB, 'gone@example.com'), [], status);
  }
});

test('if the list cannot be written, the guide still opens and the next visit asks again', async () => {
  for (const env of [{}, { DB: sqliteDb({ fail: true }) }]) {
    const res = await post('/subscribe', { email: 'a@example.com', ctx: CTX }, { env });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, new: true, member: false });
  }
});

test('a broken funnel write never changes the signup answer or loses the email', async () => {
  const DB = sqliteDb();
  DB.raw.exec('DROP TABLE events');
  const res = await post('/subscribe', { email: 'a@example.com', ctx: CTX }, { env: { DB } });
  assert.deepEqual(await res.json(), { ok: true, new: true, member: true });
  assert.equal(subscriber(DB, 'a@example.com').status, 'subscribed');
});

test('only our own pages can add to the list', async () => {
  const DB = sqliteDb();
  for (const origin of ['https://evil.test', '']) {
    const res = await post('/subscribe', { email: 'bot@example.com', ctx: CTX }, { env: { DB }, origin });
    assert.equal(res.status, 403, origin || 'no origin');
  }
  assert.equal(subscriber(DB, 'bot@example.com'), undefined);
});

test('an invalid email is refused and nothing is saved', async () => {
  const DB = sqliteDb();
  const res = await post('/subscribe', { email: 'nope', ctx: CTX }, { env: { DB } });
  assert.equal(res.status, 400);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM subscribers')[0].n, 0);
});

test('a hostile ctx is dropped field by field, not stored', async () => {
  const DB = sqliteDb();
  const ctx = { vid: 'v1', src: 'x"; DROP TABLE events;--', t: '<script>', page: 'https://evil.test/' };
  await post('/subscribe', { email: 'c@example.com', ctx }, { env: { DB } });
  assert.deepEqual(consents(DB, 'c@example.com'), [
    { method: 'homepage_form', wording: 'Subscribe', page: null, campaign_code: null, link_token: null, visitor_id: 'v1' },
  ]);
  assert.deepEqual(DB.rows("SELECT page, src, token FROM events WHERE type = 'email'"), [{ page: null, src: null, token: null }]);
});

test('page events are stored for real visitors on our own origin only', async () => {
  const event = { vid: 'vabc123', type: 'click', page: '/fix/', src: 'fx9k2a', t: '', label: '#first copy', meta: { ref: '' } };
  const DB = fakeDb();
  const ok = await post('/e', event, { env: { DB } });
  assert.equal(ok.status, 204);
  assert.deepEqual(DB.writes[0].args.slice(1, 7), ['vabc123', 'click', '/fix/', 'fx9k2a', null, '#first copy']);

  for (const [name, change] of [
    ['unknown event type', { body: { ...event, type: 'purchase' } }],
    ['foreign origin', { origin: 'https://evil.test' }],
    ['link preview bot', { agent: 'facebookexternalhit/1.1' }],
    ['no visitor id', { body: { ...event, vid: '' } }],
  ]) {
    const quiet = fakeDb();
    const res = await post('/e', change.body || event, { env: { DB: quiet }, origin: change.origin, agent: change.agent });
    assert.equal(res.status, 204, name);
    assert.equal(quiet.writes.length, 0, name);
  }
});

// Stub Workers Rate Limiting binding: `allow` decides each answer, `keys` records what was counted.
function fakeLimiter(allow = true) {
  const keys = [];
  return {
    keys,
    limit: async ({ key }) => {
      keys.push(key);
      if (allow === 'throw') throw new Error('limiter down');
      return { success: typeof allow === 'function' ? allow(keys.length) : allow };
    },
  };
}

const BEACON = { vid: 'vabc123', type: 'visit', page: '/fix/', src: 'fx9k2a', t: '' };

test('page events over the per-IP limit are dropped quietly, counted by visitor IP', async () => {
  const DB = fakeDb();
  const BEACON_PER_IP = fakeLimiter(false);
  const res = await post('/e', BEACON, { env: { DB, BEACON_PER_IP } });
  assert.equal(res.status, 204);
  assert.equal(DB.writes.length, 0);
  assert.deepEqual(BEACON_PER_IP.keys, ['203.0.113.9']);
});

test('page events stop when the global database write budget is spent', async () => {
  const DB = fakeDb();
  const D1_WRITE_BUDGET = fakeLimiter((n) => n <= 1);
  await post('/e', BEACON, { env: { DB, BEACON_PER_IP: fakeLimiter(), D1_WRITE_BUDGET } });
  await post('/e', BEACON, { env: { DB, BEACON_PER_IP: fakeLimiter(), D1_WRITE_BUDGET } });
  assert.equal(DB.writes.filter((w) => w.sql.startsWith('INSERT INTO events')).length, 1);
  assert.deepEqual(D1_WRITE_BUDGET.keys, ['all', 'all']);
});

test('a signup over the per-IP limit is refused before anything is saved', async () => {
  const DB = sqliteDb();
  const SUBSCRIBE_PER_IP = fakeLimiter(false);
  const res = await post('/subscribe', { email: 'a@example.com', ctx: CTX }, { env: { DB, SUBSCRIBE_PER_IP } });
  assert.equal(res.status, 429);
  assert.deepEqual(await res.json(), { error: 'too many requests' });
  assert.equal(subscriber(DB, 'a@example.com'), undefined);
  assert.deepEqual(SUBSCRIBE_PER_IP.keys, ['203.0.113.9']);
});

test('a broken limiter never closes the gate or stops tracking', async () => {
  const DB = sqliteDb();
  const env = { DB, BEACON_PER_IP: fakeLimiter('throw'), D1_WRITE_BUDGET: fakeLimiter('throw'), SUBSCRIBE_PER_IP: fakeLimiter('throw') };
  const signup = await post('/subscribe', { email: 'a@example.com', ctx: CTX }, { env });
  assert.deepEqual(await signup.json(), { ok: true, new: true, member: true });
  assert.equal(subscriber(DB, 'a@example.com').status, 'subscribed');
  await post('/e', BEACON, { env });
  assert.equal(DB.rows("SELECT COUNT(*) AS n FROM events WHERE type = 'visit'")[0].n, 1);
});

test('bodies over 2 KB are refused before parsing: quiet for events, 413 for signups', async () => {
  const DB = fakeDb();
  const padded = 'x'.repeat(2100);
  const beacon = await post('/e', { ...BEACON, label: padded }, { env: { DB } });
  assert.equal(beacon.status, 204);
  assert.equal(DB.writes.length, 0);
  const signup = await post('/subscribe', { email: 'a@example.com', ctx: { ...CTX, page: padded } });
  assert.equal(signup.status, 413);
  assert.deepEqual(await signup.json(), { error: 'too large' });
});

test('a declared Content-Length over 2 KB is refused without reading the body', async () => {
  const request = new Request('https://gate.test/subscribe', {
    method: 'POST',
    headers: { Origin: ORIGIN, 'Content-Length': '999999' },
    body: JSON.stringify({ email: 'a@example.com' }),
  });
  const res = await worker.fetch(request, {}, {});
  assert.equal(res.status, 413);
  assert.equal(request.bodyUsed, false);
});

test('routing: GET is refused, unknown paths 404, preflight answers', async () => {
  const get = await worker.fetch(new Request('https://gate.test/subscribe'), {}, {});
  assert.equal(get.status, 405);
  assert.equal((await post('/nope', { email: 'a@example.com' })).status, 404);
  const preflight = await worker.fetch(new Request('https://gate.test/e', { method: 'OPTIONS', headers: { Origin: ORIGIN } }), {}, {});
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), ORIGIN);
});

test('/known opens the kit for a subscriber who came in on a DM link token, and never leaks the email', async () => {
  const DB = sqliteDb();
  await post('/subscribe', { email: 'kenley@example.com', ctx: { ...CTX, t: 'Kenley.Jean' } }, { env: { DB } });
  const yes = await post('/known', { t: 'kenley.jean' }, { env: { DB } });
  assert.deepEqual(await yes.json(), { member: true });
  assert.deepEqual(await (await post('/known', { t: 'someone_else' }, { env: { DB } })).json(), { member: false });
  assert.deepEqual(await (await post('/known', { t: 'kenley.jean' }, { env: { DB }, origin: 'https://evil.test' })).json(), { member: false });
  assert.deepEqual(await (await post('/known', { t: '{{username}}' }, { env: { DB } })).json(), { member: false });
  DB.raw.prepare("UPDATE subscribers SET status = 'unsubscribed' WHERE email = 'kenley@example.com'").run();
  assert.deepEqual(await (await post('/known', { t: 'kenley.jean' }, { env: { DB } })).json(), { member: false });
});

// Work with me notes (2026-12-09): kept in their own table, never on the list.
const enquiries = (DB) => DB.rows('SELECT email, business, ideas, page, campaign_code, visitor_id FROM enquiries ORDER BY id');
const NOTE_CTX = { page: '/', vid: 'vabc123', src: 'fx9k2a' };

test('a Work with me note is saved as typed, and never puts the person on the list', async () => {
  const DB = sqliteDb();
  const res = await post('/enquire',
    { email: ' Owner@Example.com ', business: ' run a café in Perth ', ideas: 'automate my admin work', ctx: NOTE_CTX }, { env: { DB } });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.deepEqual(enquiries(DB), [{ email: 'owner@example.com', business: 'run a café in Perth', ideas: 'automate my admin work',
    page: '/', campaign_code: 'fx9k2a', visitor_id: 'vabc123' }]);
  assert.match(DB.rows('SELECT received_at FROM enquiries')[0].received_at, /^\d{4}-\d\d-\d\dT\d\d:\d\d/);
  assert.deepEqual(DB.rows('SELECT email FROM subscribers'), []);
  assert.deepEqual(DB.rows('SELECT email FROM consent_records'), []);
  assert.deepEqual(DB.rows('SELECT id FROM events'), []);
  assert.deepEqual(outside, []);
});

test('a note with only an email is kept, and a second note is a second row', async () => {
  const DB = sqliteDb();
  await post('/enquire', { email: 'a@example.com' }, { env: { DB } });
  await post('/enquire', { email: 'a@example.com', business: 42, ideas: '   ', ctx: { page: 'javascript:x', vid: '<b>' } }, { env: { DB } });
  const blank = { email: 'a@example.com', business: null, ideas: null, page: null, campaign_code: null, visitor_id: null };
  assert.deepEqual(enquiries(DB), [blank, blank]);
});

test('notes only come from our own pages, with a real email, under the per-IP limit', async () => {
  const DB = sqliteDb();
  const foreign = await post('/enquire', {}, { env: { DB }, origin: 'https://evil.test' });
  assert.equal(foreign.status, 403);
  assert.deepEqual(await foreign.json(), { error: 'forbidden' });
  assert.equal((await post('/enquire', { email: 'not-an-email' }, { env: { DB } })).status, 400);
  assert.equal((await post('/enquire', { email: 'a'.repeat(250) + '@example.com' }, { env: { DB } })).status, 400);
  const SUBSCRIBE_PER_IP = fakeLimiter(false);
  const busy = await post('/enquire', { email: 'a@example.com' }, { env: { DB, SUBSCRIBE_PER_IP } });
  assert.equal(busy.status, 429);
  assert.deepEqual(SUBSCRIBE_PER_IP.keys, ['203.0.113.9']);
  assert.deepEqual(enquiries(DB), []);
});

test('if a note cannot be saved the page is told, so it can fall back to Instagram', async () => {
  const failing = await post('/enquire', { email: 'a@example.com', business: 'x' }, { env: { DB: sqliteDb({ fail: true }) } });
  assert.equal(failing.status, 503);
  assert.deepEqual(await failing.json(), { error: 'not saved' });
  assert.equal((await post('/enquire', { email: 'a@example.com' }, { env: {} })).status, 503);
  const env = { DB: sqliteDb(), SUBSCRIBE_PER_IP: fakeLimiter('throw') };
  assert.equal((await post('/enquire', { email: 'a@example.com' }, { env })).status, 200);
});

test('a full note in Japanese (over 2 KB on the wire) is saved, long fields are clipped, past 4 KB is refused', async () => {
  const DB = sqliteDb();
  const send = (text) => worker.fetch(new Request('https://gate.test/enquire', {
    method: 'POST', headers: { Origin: ORIGIN, 'Content-Length': String(Buffer.byteLength(text)) }, body: text,
  }), { DB }, {});
  const note = JSON.stringify({ email: 'a@example.com', business: '日'.repeat(120), ideas: '語'.repeat(600), ctx: NOTE_CTX });
  assert.ok(Buffer.byteLength(note) > 2048);
  assert.equal((await send(note)).status, 200);
  assert.equal((await send(JSON.stringify({ email: 'b@example.com', business: 'b'.repeat(500), ideas: 'i'.repeat(1500) }))).status, 200);
  assert.deepEqual(DB.rows('SELECT length(business) AS b, length(ideas) AS i FROM enquiries ORDER BY id'), [{ b: 120, i: 600 }, { b: 120, i: 600 }]);
  const huge = await send(JSON.stringify({ email: 'c@example.com', ideas: 'x'.repeat(4200) }));
  assert.equal(huge.status, 413);
  assert.equal(DB.rows('SELECT COUNT(*) AS n FROM enquiries')[0].n, 2);
  const signup = await post('/subscribe', { email: 'd@example.com', ctx: { ...CTX, page: 'x'.repeat(2100) } });
  assert.equal(signup.status, 413);
});

// The email to Rich for each saved note (2026-12-09). Under Node, cloudflare:email is a stand-in that keeps what it was given.
import { registerHooks } from 'node:module';
import { noteEmail } from './worker.js';
registerHooks({
  resolve: (specifier, context, next) => specifier === 'cloudflare:email'
    ? { url: 'data:text/javascript,export class EmailMessage { constructor(from, to, raw) { Object.assign(this, { from, to, raw }); } }', shortCircuit: true }
    : next(specifier, context),
});
const mailbox = ({ fail = false } = {}) => { const sent = []; return { sent, send: async (m) => { if (fail) throw new Error('send failed'); sent.push(m); } }; };
const TO = 'rich.test@example.net';
const decoded = (raw) => Buffer.from(raw.split('\r\n\r\n')[1].replace(/\r\n/g, ''), 'base64').toString('utf8');
const head = (raw) => raw.split('\r\n\r\n')[0];

test('a saved note is emailed to Rich, after the answer, with the visitor as Reply-To', async () => {
  const DB = sqliteDb(), NOTIFY = mailbox();
  const res = await post('/enquire', { email: ' Owner@Example.com ', business: 'run a café in Perth', ideas: 'automate my admin work', ctx: NOTE_CTX },
    { env: { DB, NOTIFY, NOTIFY_TO: TO } });
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(NOTIFY.sent.length, 1);
  const m = NOTIFY.sent[0];
  assert.equal(m.from, 'notes@theaotp.com');
  assert.equal(m.to, TO);
  assert.match(head(m.raw), /^From: Art of the Possible <notes@theaotp\.com>\r\nTo: <rich\.test@example\.net>\r\nReply-To: <owner@example\.com>\r\nSubject: =\?UTF-8\?B\?/);
  assert.match(head(m.raw), /\r\nMessage-ID: <[0-9a-f-]{36}@theaotp\.com>\r\n/);
  const subject = Buffer.from(head(m.raw).match(/Subject: =\?UTF-8\?B\?([^?]+)\?=/)[1], 'base64').toString('utf8');
  assert.equal(subject, 'Work with me: run a café in Perth');
  const text = decoded(m.raw);
  assert.match(text, /Hi Rich, I run a café in Perth\r\nI want your help using AI to automate my admin work\r\nReach me at owner@example\.com/);
  assert.match(text, /Sydney time, from \/, campaign fx9k2a\./);
  assert.ok(m.raw.split('\r\n').every((line) => line.length <= 998));
  assert.equal(enquiries(DB).length, 1);
});

test('no email without the binding or the address, and a failed send still answers ok', async () => {
  for (const env of [{ NOTIFY: mailbox() }, { NOTIFY_TO: TO }, {}]) {
    const DB = sqliteDb();
    const res = await post('/enquire', { email: 'a@example.com' }, { env: { DB, ...env } });
    assert.equal(res.status, 200);
    assert.equal(enquiries(DB).length, 1);
    if (env.NOTIFY) assert.equal(env.NOTIFY.sent.length, 0);
  }
  const DB = sqliteDb();
  const res = await post('/enquire', { email: 'a@example.com', business: 'x' }, { env: { DB, NOTIFY: mailbox({ fail: true }), NOTIFY_TO: TO } });
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(enquiries(DB).length, 1);
});

// Resend for the alert: `answer` is the status it gives, or an Error for no answer at all.
const withResend = async (answer, run) => {
  const calls = [], was = globalThis.fetch;
  globalThis.fetch = async (url, init) => { calls.push({ url: String(url), init, body: JSON.parse(init.body) }); if (answer instanceof Error) throw answer; return new Response('{}', { status: answer }); };
  try { await run(calls); } finally { globalThis.fetch = was; }
};
const RESEND = { RESEND_API_KEY: 're_fake', NOTE_MAIL_FROM: 'notes@mail.theaotp.com', NOTIFY_TO: TO };

test('the alert goes through Resend from mail.theaotp.com, once, with the visitor as reply-to', () => withResend(200, async (calls) => {
  for (const NOTIFY of [mailbox(), undefined]) {
    calls.length = 0;
    const DB = sqliteDb();
    const res = await post('/enquire', { email: 'Owner@Example.com', business: 'run a café\r\nBcc: evil@example.com', ideas: 'automate my admin work', ctx: NOTE_CTX }, { env: { DB, NOTIFY, ...RESEND } });
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(calls.length, 1);
    assert.equal(calls[0].url, 'https://api.resend.com/emails');
    assert.equal(calls[0].init.headers.Authorization, 'Bearer re_fake');
    const { body } = calls[0];
    assert.equal(body.from, 'Art of the Possible <notes@mail.theaotp.com>');
    assert.deepEqual(body.to, [TO]);
    assert.equal(body.reply_to, 'owner@example.com');
    assert.deepEqual(Object.keys(body).sort(), ['from', 'reply_to', 'subject', 'text', 'to']);
    assert.match(body.text, /I want your help using AI to automate my admin work\nReach me at owner@example\.com/);
    if (NOTIFY) assert.equal(NOTIFY.sent.length, 0);
  }
}));

test('when Resend refuses or does not answer, the old way sends it, and the visitor is told ok either way', async () => {
  for (const answer of [403, 500, new Error('down')]) await withResend(answer, async (calls) => {
    const DB = sqliteDb(), NOTIFY = mailbox();
    assert.deepEqual(await (await post('/enquire', { email: 'a@example.com', business: 'x' }, { env: { DB, NOTIFY, ...RESEND } })).json(), { ok: true });
    assert.equal(calls.length, 1);
    assert.equal(NOTIFY.sent.length, 1);
    assert.equal(NOTIFY.sent[0].from, 'notes@theaotp.com');
    assert.deepEqual(await (await post('/enquire', { email: 'a@example.com' }, { env: { DB, ...RESEND } })).json(), { ok: true });
  });
});

test('a note that was not saved is not emailed, and a flood stops at the hourly cap', async () => {
  const NOTIFY = mailbox();
  assert.equal((await post('/enquire', { email: 'a@example.com' }, { env: { DB: sqliteDb({ fail: true }), NOTIFY, NOTIFY_TO: TO } })).status, 503);
  assert.equal(NOTIFY.sent.length, 0);
  const DB = sqliteDb();
  for (let i = 0; i < 15; i++) await post('/enquire', { email: `p${i}@example.com` }, { env: { DB, NOTIFY, NOTIFY_TO: TO } });
  assert.equal(enquiries(DB).length, 15);
  assert.equal(NOTIFY.sent.length, 12);
});

test('nothing a visitor types can add a header, and an odd address gets no Reply-To', async () => {
  const { raw } = noteEmail({ to: TO, from: 'notes@theaotp.com', email: '"x"<y>@example.com', business: 'shop\r\nBcc: evil@example.com',
    ideas: 'a\nb', page: '/', campaign: '', at: new Date('2026-12-09T08:00:00Z') });
  assert.doesNotMatch(head(raw), /Bcc|Reply-To/);
  assert.equal(head(raw).split('\r\n').length, 8);
  assert.match(decoded(raw), /Sent Wed,? 9 Dec,? 7:00\s?pm Sydney time, from \/\./);
  assert.match(decoded(raw), /Write to them at the address above\./);
  const blank = noteEmail({ to: TO, from: 'notes@theaotp.com', email: 'a@example.com', at: new Date() });
  assert.match(decoded(blank.raw), /^A new Work with me note from theaotp\.com\.\r\n\r\nHi Rich,\r\nI want your help using AI to \(left blank\)\r\nReach me at a@example\.com/);
  assert.equal(blank.subject, 'Work with me: a@example.com');
});

// ---- The motion kit (2026-12-22): checkout, who gets in, codes, links, downloads and refunds. Stripe and Resend are stripe-fake.mjs. ----
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { crc32 } from 'node:zlib';
import { fakeMail, fakeStripe, sign } from './stripe-fake.mjs';
import { KIT_FILES, LIMITS, PRODUCT, VERSION } from './kit.js';
import { zipEnd } from './kit-zip.js';

const LOCAL = 'http://localhost:8000';
const HOOK = 'whsec_test_only';
const MINUTE = 60e3, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const MAIN = 'aotp-motion-kit.zip';
const sha = (text) => createHash('sha256').update(text).digest('base64url');

// Cloudflare's stream that must be given exactly the bytes it was promised. Node doesn't have it.
globalThis.FixedLengthStream = class extends TransformStream {
  constructor(length) {
    let left = length;
    super({
      transform(chunk, out) { left -= chunk.byteLength; if (left < 0) throw new TypeError('too many bytes'); out.enqueue(chunk); },
      flush() { if (left) throw new TypeError(`${left} bytes short`); },
    });
  }
};

// A real zip, written by hand so that the code under test has no part in it.
function tinyZip(folder, files = { 'READ-ME-FIRST.md': 'Start here.', 'LICENCE.md': 'The terms.', 'library/dial.js': 'draw()'.repeat(40) }, comment = '') {
  const locals = [], index = [];
  let at = 0;
  for (const [name, text] of Object.entries(files)) {
    const title = Buffer.from(folder + name), body = Buffer.from(text), about = Buffer.alloc(26);
    about.writeUInt16LE(20, 0); about.writeUInt16LE(((2026 - 1980) << 9) | (12 << 5) | 22, 8);
    about.writeUInt32LE(crc32(body), 10); about.writeUInt32LE(body.length, 14); about.writeUInt32LE(body.length, 18); about.writeUInt16LE(title.length, 22);
    const tail = Buffer.alloc(14); tail.writeUInt32LE((0o100644 << 16) >>> 0, 6); tail.writeUInt32LE(at, 10);
    locals.push(Buffer.from('PK\x03\x04', 'latin1'), about, title, body);
    index.push(Buffer.from('PK\x01\x02\x14\x03', 'latin1'), about, tail, title);
    at += 30 + title.length + body.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(18);
  const count = Object.keys(files).length;
  end.writeUInt16LE(count, 4); end.writeUInt16LE(count, 6); end.writeUInt32LE(list.length, 8); end.writeUInt32LE(at, 12); end.writeUInt16LE(comment.length, 16);
  return new Uint8Array(Buffer.concat([...locals, list, Buffer.from('PK\x05\x06', 'latin1'), end, Buffer.from(comment)]));
}

// D1 answers over a network, so other requests get a turn before every answer. Without that, requests sent together would never race.
function distant(db) {
  const soon = (work) => async () => { await new Promise(setImmediate); return work(); };
  return {
    ...db,
    prepare: (sql) => ({ bind: (...values) => { const made = db.prepare(sql).bind(...values); return { exec: made.exec, run: soon(made.run), first: soon(made.first), all: soon(made.all) }; } }),
    batch: (statements) => soon(() => db.batch(statements))(),
  };
}

// R2's API over a map.
const FOLDERS = ['motion-kit/', 'motion-library/', 'signature-edit/', 'brand-from-website/'];
function bucket(held = new Map(KIT_FILES.map((file, i) => [file.object, tinyZip(FOLDERS[i])]))) {
  const etag = (name) => createHash('md5').update(held.get(name)).digest('hex');
  return {
    held,
    head: async (name) => (held.has(name) ? { size: held.get(name).length, etag: etag(name) } : null),
    get: async (name, { range = {}, onlyIf } = {}) => {
      if (!held.has(name)) return null;
      const all = held.get(name), meta = { size: all.length, etag: etag(name) };
      if (onlyIf && onlyIf.etagMatches !== meta.etag) return meta;
      const from = range.suffix ? Math.max(0, all.length - range.suffix) : range.offset || 0;
      const part = all.slice(from, range.length ? from + range.length : undefined);
      return { ...meta, body: new Blob([part]).stream(), arrayBuffer: async () => part.buffer };
    },
  };
}

// A shop with everything connected. fetch only reaches the fakes, which refuse any other address.
function shop({ live = false, ...extra } = {}) {
  const key = live ? 'rk_live_fake' : 'rk_test_fake';
  const stripe = fakeStripe({ key, live }), mail = fakeMail();
  const env = { DB: distant(sqliteDb()), KIT: bucket(), STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: HOOK, RESEND_API_KEY: 're_fake', KIT_MAIL_FROM: 'kit@mail.theaotp.com', ...extra };
  const origin = live ? ORIGIN : LOCAL;
  const reach = (url, init) => (String(url).startsWith('https://api.resend.com/') ? mail : stripe).fetch(url, init);
  // before: runs when the answer is ready and the after-the-answer work hasn't been waited for.
  const send = async (path, { method = 'POST', body, headers = {}, before } = {}) => {
    globalThis.fetch = reach;
    const pending = [];
    const res = await worker.fetch(new Request('https://gate.test' + path, { method, headers: { 'CF-Connecting-IP': '203.0.113.9', ...headers }, body }), env, { waitUntil: (p) => pending.push(p) });
    if (before) before();
    await Promise.all(pending);
    return res;
  };
  const call = (path, body, from = origin, more = {}) => send(path, { body: JSON.stringify(body), headers: { Origin: from }, ...more });
  // One person's browser: the secret it keeps, and what the two pages do with it.
  const browser = () => {
    const secret = randomBytes(32).toString('base64url');
    const ask = (path, body, more) => call(path, { browser: secret, ...body }, origin, more);
    const me = {
      secret, ask,
      // The button, and the payment. keeps: false is a browser that can't store anything.
      async buy({ keeps = true, ...paying } = {}) {
        const { url } = await (await call('/kit/checkout', { browser: keeps ? sha(secret) : undefined })).json();
        const id = url.split('/').pop();
        return { id, paid: stripe.pay(id, paying) };
      },
      unlock: async (s) => (await ask('/kit/unlock', { s })).json(),
      code: (email = 'buyer@example.com', more) => ask('/kit/code', { email }, more),
      enter: async (code) => (await ask('/kit/enter', { code })).json(),
      link: (file = MAIN) => ask('/kit/link', { file }),
      async get(file, method = 'GET') { return send((await (await me.link(file)).json()).path, { method }); },
      // In with a code, from nothing. Moves the clock a minute first, because codes are one a minute.
      async letIn(clock, email) { clock.tick(MINUTE + 1); await me.code(email); return me.enter(mail.code()); },
    };
    return me;
  };
  return {
    env, stripe, mail, send, call, browser,
    hook: (payload, header = sign(payload, HOOK)) => send('/kit/stripe', { body: payload, headers: header ? { 'Stripe-Signature': header } : {} }),
    // Someone who has bought it and is back on the page.
    async buyer(options) { const me = browser(), sale = await me.buy(options); const page = await me.unlock(sale.id); return Object.assign(me, sale, { page }); },
    sales: () => env.DB.rows('SELECT * FROM kit_purchases ORDER BY paid_at, session'),
  };
}
const clockOf = (t) => { t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-22T02:00:00Z') }); return { tick: (ms) => t.mock.timers.setTime(Date.now() + ms) }; };

test('kit: button, payment, page, link and download, end to end', async () => {
  const s = shop({ live: true }), me = s.browser();
  const res = await s.call('/kit/checkout', { browser: sha(me.secret) });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const { url } = await res.json();
  const sent = new URLSearchParams(s.stripe.calls[0].body);
  assert.equal(s.stripe.calls[0].version, '2026-12-16.endive');
  assert.equal(sent.get('mode'), 'payment');
  assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '4900');
  assert.equal(sent.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(sent.get('line_items[0][price_data][product_data][name]'), 'AOTP Motion Kit');
  assert.equal(sent.get('success_url'), 'https://theaotp.com/kit/unlocked/?s={CHECKOUT_SESSION_ID}');
  assert.equal(sent.get('cancel_url'), 'https://theaotp.com/kit/#price');
  assert.equal(sent.get('metadata[browser]'), sha(me.secret));

  const id = url.split('/').pop();
  s.stripe.pay(id, { email: 'Buyer@Example.com' });
  const page = await me.unlock(id);
  assert.deepEqual(Object.keys(page).sort(), ['email', 'files', 'ref', 'state', 'version']);
  assert.equal(page.state, 'open');
  assert.equal(page.version, VERSION);
  assert.equal(page.email, 'b***r@example.com');
  assert.match(page.ref, /^AOTP-[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.deepEqual(page.files.map((f) => f.name), KIT_FILES.map((f) => f.name));
  assert.ok(page.files.every((f) => f.bytes > 0));
  const [sale] = s.sales();
  assert.deepEqual([sale.session, sale.product, sale.ref, sale.email, sale.amount, sale.currency, sale.live, sale.refunded_at, sale.downloads],
    [id, 'aotp-motion-kit', page.ref, 'buyer@example.com', 4900, 'usd', 1, null, 0]);

  const link = await (await me.link()).json();
  assert.match(link.path, /^\/kit\/get\/[A-Za-z0-9_-]{43}\/aotp-motion-kit\.zip$/);
  assert.equal(link.uses, LIMITS.linkUses);
  assert.ok(Math.abs(Date.parse(link.until) - Date.now() - HOUR) < 5000);
  const file = await s.send(link.path, { method: 'GET' });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('Content-Type'), 'application/zip');
  assert.equal(file.headers.get('Content-Disposition'), `attachment; filename="aotp-motion-kit-${VERSION}.zip"`);
  assert.equal(file.headers.get('Cache-Control'), 'private, no-store');
  const bytes = await file.bytes();
  assert.equal(String(bytes.length), file.headers.get('Content-Length'));
  assert.equal(s.sales()[0].downloads, 1);
  const head = await me.get('motion-library.zip', 'HEAD');
  assert.equal(head.status, 200);
  assert.ok(Number(head.headers.get('Content-Length')) > 100);
  assert.equal(s.sales()[0].downloads, 1, 'looking is not counted');
});

test('kit: a shared return address opens nothing, before or after the buyer has used it', async () => {
  const s = shop(), buyer = s.browser(), friend = s.browser();
  const { id, paid } = await buyer.buy();
  assert.deepEqual(await friend.unlock(id), { state: 'email' }, 'the friend got there first');
  assert.equal((await buyer.unlock(id)).state, 'open');
  assert.equal((await buyer.unlock(id)).state, 'open', 'a reload, or an answer that got lost');
  assert.equal((await buyer.unlock()).state, 'open', 'and without the address');
  assert.deepEqual(await friend.unlock(id), { state: 'email' });
  assert.deepEqual(await friend.unlock(id), await friend.unlock('cs_test_' + 'a'.repeat(58)), 'no different from a made-up one');
  assert.deepEqual(await (await friend.link()).json(), { state: 'email' });
  await s.hook(paid);
  assert.deepEqual(await friend.unlock(id), { state: 'email' });
  assert.equal(s.env.DB.rows('SELECT * FROM kit_browsers').length, 1);
  // Used up means used up: a browser that has been closed needs a code, address or not.
  s.env.DB.raw.exec('DELETE FROM kit_browsers');
  assert.deepEqual(await buyer.unlock(id), { state: 'email' });
});

test('kit: a browser that cannot keep a secret is let in by the return address, once', async () => {
  const s = shop(), buyer = s.browser(), friend = s.browser();
  const { id } = await buyer.buy({ keeps: false });
  assert.equal(new URLSearchParams(s.stripe.calls[0].body).has('metadata[browser]'), false);
  assert.equal((await buyer.unlock(id)).state, 'open');
  assert.deepEqual(await friend.unlock(id), { state: 'email' });
  // Five at the same moment: still one.
  const again = await buyer.buy({ keeps: false });
  await s.hook(again.paid);
  const states = await Promise.all(Array.from({ length: 5 }, async () => (await s.browser().unlock(again.id)).state));
  assert.deepEqual(states.sort(), ['email', 'email', 'email', 'email', 'open']);
});

test('kit: the return, the webhook and a second look at once make one sale and one email', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  // All three get as far as the email before any of them can write down that it's going.
  const { prepare } = s.env.DB;
  let here = 0, go;
  const everyone = new Promise((done) => { go = done; });
  s.env.DB.prepare = (sql) => (/SET welcomed_at/.test(sql)
    ? { bind: (...values) => ({ first: async () => { here += 1; if (here === 3) go(); await everyone; return prepare(sql).bind(...values).first(); } }) }
    : prepare(sql));
  const [a, hooked, b] = await Promise.all([me.unlock(id), s.hook(paid), me.unlock(id)]);
  s.env.DB.prepare = prepare;
  assert.equal(here, 3);
  assert.equal(hooked.status, 200);
  assert.equal((await s.hook(paid)).status, 200);
  assert.deepEqual([a.state, b.state, (await me.unlock()).state], ['open', 'open', 'open']);
  assert.equal(s.sales().length, 1);
  assert.equal(s.mail.sent.length, 1);
});

test('kit: a buyer who closed the tab is recorded by the webhook alone, and a known sale never asks Stripe again', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  await s.hook(paid);
  assert.equal(s.sales().length, 1);
  s.stripe.state.down = true;
  assert.equal((await me.unlock(id)).state, 'open');
});

test('kit: each sale sends one email that says where the page is, and holds nothing that opens it', async () => {
  const s = shop(), me = await s.buyer({ email: 'buyer@example.com' });
  await s.hook(me.paid);
  await me.unlock(me.id);
  assert.equal(s.mail.sent.length, 1);
  const [note] = s.mail.sent;
  assert.equal(note.to, 'buyer@example.com');
  assert.match(note.from, /<kit@mail\.theaotp\.com>$/);
  assert.match(note.text, /https:\/\/theaotp\.com\/kit\/unlocked\/\n/);
  assert.ok(note.text.includes(me.page.ref));
  assert.equal(note.text.includes(me.id), false);
  const quiet = shop({ RESEND_API_KEY: undefined, KIT_SELL_WITHOUT_CODES: 'yes' });
  assert.equal((await quiet.buyer()).page.state, 'open');
  assert.equal(quiet.mail.calls.length, 0);
});

test('kit: another browser gets in with a code sent to the address that paid, and only hashes are kept', async () => {
  const s = shop();
  const { page } = await s.buyer({ email: 'Buyer@Example.com' });
  const laptop = s.browser();
  assert.deepEqual(await laptop.unlock(), { state: 'email' });
  assert.deepEqual(await (await laptop.code(' BUYER@example.com ')).json(), { ok: true });
  const note = s.mail.sent.at(-1), code = s.mail.code();
  assert.match(code, /^\d{6}$/);
  assert.equal(note.to, 'buyer@example.com');
  assert.match(note.text, new RegExp(`^Your code is ${code}\n`));
  const kept = JSON.stringify(s.env.DB.rows('SELECT * FROM kit_codes')) + JSON.stringify(s.env.DB.rows('SELECT * FROM kit_browsers'));
  for (const secret of [code, sha(code), 'buyer@example.com', sha('buyer@example.com'), laptop.secret]) assert.equal(kept.includes(secret), false);
  assert.deepEqual(await laptop.enter(`${code.slice(0, 3)} ${code.slice(3)}`), page);
  assert.equal((await laptop.unlock()).state, 'open');
  assert.equal((await laptop.get()).status, 200);
});

test('kit: asking for a code gives the same answer after the same work, whether or not the address bought the kit', { timeout: 60000 }, async () => {
  const s = shop();
  await s.buyer({ email: 'buyer@example.com' });
  const { prepare } = s.env.DB;
  const ask = async (email) => {
    // The work after the answer starts by clearing out old codes. It is held there, so an answer that waited for it would never come.
    let release, before;
    const held = new Promise((go) => { release = go; }), work = [];
    s.env.DB.prepare = (sql) => { work.push(sql); return /^DELETE FROM kit_codes/.test(sql) ? { bind: () => ({ run: () => held }) } : prepare(sql); };
    const res = await s.browser().code(email, { before: () => { before = work.slice(); release(); } });
    s.env.DB.prepare = prepare;
    return { answer: [res.status, [...res.headers], await res.text(), before], after: work.slice(before.length) };
  };
  const buyer = await ask('buyer@example.com'), stranger = await ask('stranger@example.com');
  assert.deepEqual(stranger.answer, buyer.answer);
  assert.equal(buyer.answer[3].some((sql) => /kit_purchases/.test(sql)), false, 'nobody has looked for a purchase yet');
  assert.ok(buyer.after.some((sql) => /kit_purchases/.test(sql)));
  assert.deepEqual(s.mail.sent.filter((m) => /code/.test(m.subject)).map((m) => m.to), ['buyer@example.com']);
  // The limit answers alike as well.
  assert.deepEqual((await ask('buyer@example.com')).answer, (await ask('stranger@example.com')).answer);
  const kept = s.env.DB.rows('SELECT email, session FROM kit_codes ORDER BY id');
  assert.deepEqual(kept.map((row) => Boolean(row.session)), [true, false]);
  assert.equal(JSON.stringify(kept).includes('stranger'), false);
});

test('kit: guessing a code: five tries, however fast they come, and someone else guessing uses up none of the buyer\'s', async (t) => {
  const clock = clockOf(t), s = shop();
  await s.buyer();
  const thief = s.browser(), laptop = s.browser();
  clock.tick(2 * MINUTE);
  await thief.code();
  const real = s.mail.code(), wrong = String((Number(real) + 1) % 1e6).padStart(6, '0');
  const guesses = await Promise.all(Array.from({ length: 30 }, () => thief.enter(wrong)));
  assert.deepEqual(guesses.filter((g) => g.problem === 'wrong').map((g) => g.left).sort(), [1, 2, 3, 4]);
  assert.equal(guesses.filter((g) => g.problem === 'over').length, 26);
  assert.deepEqual(await thief.enter(real), { problem: 'over' }, 'too late, even with the right one');
  clock.tick(2 * MINUTE);
  await laptop.code();
  assert.deepEqual(await laptop.enter(wrong === s.mail.code() ? real : wrong), { problem: 'wrong', left: 4 });
  assert.equal((await laptop.enter(s.mail.code())).state, 'open');
  // Someone whose address never bought it could guess right and still not get in.
  const stranger = s.browser();
  await stranger.code('stranger@example.com');
  s.env.DB.raw.exec(`UPDATE kit_codes SET code = (SELECT code FROM kit_codes WHERE used_at IS NOT NULL) WHERE session IS NULL`);
  s.env.DB.raw.exec(`UPDATE kit_codes SET browser = '${sha(laptop.secret)}' WHERE session IS NULL`);
  s.env.DB.raw.exec('DELETE FROM kit_browsers');
  assert.equal((await laptop.enter(s.mail.code())).problem, 'wrong');
});

test('kit: a code works once, in the browser that asked, for ten minutes, and a newer one replaces it', async (t) => {
  const clock = clockOf(t), s = shop();
  await s.buyer();
  const laptop = s.browser(), friend = s.browser();
  clock.tick(2 * MINUTE);
  await laptop.code();
  const first = s.mail.code();
  assert.deepEqual(await friend.enter(first), { problem: 'over' }, 'passed on to someone else');
  clock.tick(2 * MINUTE);
  await laptop.code();
  const second = s.mail.code();
  if (first !== second) assert.equal((await laptop.enter(first)).problem, 'wrong', 'replaced');
  assert.equal((await laptop.enter(second)).state, 'open');
  assert.deepEqual(await laptop.enter(second), { problem: 'over' }, 'used');
  s.env.DB.raw.exec('DELETE FROM kit_browsers');
  assert.deepEqual(await laptop.enter(second), { problem: 'over' }, 'and still used once the browser is closed');
  clock.tick(2 * MINUTE);
  await laptop.code();
  clock.tick(10 * MINUTE);
  assert.deepEqual(await laptop.enter(s.mail.code()), { problem: 'over' }, 'ten minutes old');
});

test('kit: codes are one a minute, five an hour and fifteen a day for an address, whoever asks and whether or not it bought', async (t) => {
  const clock = clockOf(t), s = shop();
  await s.buyer({ email: 'buyer@example.com' });
  for (const email of ['buyer@example.com', 'stranger@example.com']) {
    const ask = async () => (await s.browser().code(email)).status;
    const burst = await Promise.all(Array.from({ length: 8 }, ask));
    assert.deepEqual([burst.filter((n) => n === 200).length, burst.filter((n) => n === 429).length], [1, 7], email);
    const answers = [];
    for (let i = 0; i < 6; i++) { clock.tick(MINUTE + 1); answers.push(await ask()); }
    assert.deepEqual(answers, [200, 200, 200, 200, 429, 429], email);
    let day = 5;
    for (let i = 0; i < 40; i++) { clock.tick(20 * MINUTE); if (await ask() === 200) day++; }
    assert.equal(day, 15, email);
    clock.tick(DAY);
    assert.equal(await ask(), 200, email);
  }
  assert.ok(s.env.DB.rows('SELECT * FROM kit_codes').length < 5, 'old ones are cleared out');
});

test('kit: three browsers at once: a fourth closes the one that has gone longest without a visit', async (t) => {
  const clock = clockOf(t), s = shop();
  const phone = await s.buyer(), laptop = s.browser(), desk = s.browser(), fourth = s.browser();
  await laptop.letIn(clock);
  await desk.letIn(clock);
  clock.tick(HOUR);
  assert.equal((await phone.unlock()).state, 'open');   // so the laptop has now waited longest
  assert.equal((await fourth.letIn(clock)).state, 'open');
  assert.deepEqual(await Promise.all([phone, laptop, desk, fourth].map(async (b) => (await b.unlock()).state)), ['open', 'email', 'open', 'open']);
  assert.equal((await laptop.link()).status, 403);
  assert.equal(s.env.DB.rows('SELECT * FROM kit_browsers').length, LIMITS.browsers);
  assert.equal((await laptop.letIn(clock)).state, 'open', 'a code brings it back');
  assert.equal(s.env.DB.rows('SELECT * FROM kit_browsers').length, LIMITS.browsers);
  assert.deepEqual(await phone.unlock(phone.id), { state: 'email' }, 'and the phone, closed in turn, can\'t come back through the old address');
});

test('kit: a browser closes after thirty days without a visit, and a visit starts the thirty again', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer();
  clock.tick(29 * DAY);
  assert.equal((await me.unlock()).state, 'open');
  clock.tick(29 * DAY);
  assert.equal((await me.unlock()).state, 'open');
  clock.tick(31 * DAY);
  assert.deepEqual(await me.unlock(), { state: 'email' });
  assert.deepEqual(await me.unlock(me.id), { state: 'email' });
  assert.equal((await me.letIn(clock)).state, 'open');
});

test('kit: a shared download link stops after an hour or four uses, and says what to do', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  const get = (at = path) => s.send(at, { method: 'GET' });
  assert.equal((await get()).status, 200);
  clock.tick(59 * MINUTE);
  assert.equal((await get()).status, 200);
  clock.tick(MINUTE);
  for (const method of ['GET', 'HEAD']) assert.equal((await s.send(path, { method })).status, 410);
  assert.match(await (await get()).text(), /press Copy again on their kit page/);
  const fresh = await (await me.link()).json();
  assert.notEqual(fresh.path, path);
  const burst = await Promise.all(Array.from({ length: 9 }, () => get(fresh.path)));
  assert.equal(burst.filter((r) => r.status === 200).length, LIMITS.linkUses);
  assert.equal(s.sales()[0].downloads, 2 + LIMITS.linkUses, 'an exhausted link never counts against the order');
  assert.equal(burst.filter((r) => r.status === 410).length, 9 - LIMITS.linkUses);
  // One link, one file. And nothing in the database is a link.
  const other = await (await me.link()).json();
  assert.equal((await get(other.path.replace(MAIN, 'motion-library.zip'))).status, 404);
  assert.equal(JSON.stringify(s.env.DB.rows('SELECT * FROM kit_links')).includes(other.path.split('/')[3]), false);
  clock.tick(2 * DAY);
  await me.link();
  assert.equal(s.env.DB.rows('SELECT * FROM kit_links').length, 1, 'old ones are cleared out');
  assert.equal((await get()).status, 404);
});

test('kit: ten downloads a day and twenty a version, and a new version starts the count again', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer();
  const links = await Promise.all(Array.from({ length: 4 }, async () => (await (await me.link()).json()).path));
  const burst = await Promise.all(Array.from({ length: 16 }, (_, i) => s.send(links[i % 4], { method: 'GET' })));
  assert.equal(burst.filter((r) => r.status === 200).length, 10);
  assert.equal(s.env.DB.rows('SELECT sum(uses) AS n FROM kit_links')[0].n, 10, 'a refused download never spends a link use');
  assert.match(await burst.find((r) => r.status === 429).text(), /10 downloads for today/);
  const today = await me.link();
  assert.deepEqual([today.status, await today.json()], [429, { limit: 'day', ref: me.page.ref }]);
  clock.tick(DAY);
  const second = await Promise.all(Array.from({ length: 12 }, () => me.link()));
  const files = await Promise.all(second.map(async (r) => s.send((await r.json()).path, { method: 'GET' })));
  assert.equal(files.filter((r) => r.status === 200).length, 10);
  clock.tick(DAY);
  assert.deepEqual(await (await me.link()).json(), { limit: 'version', ref: me.page.ref });
  assert.deepEqual(s.env.DB.rows('SELECT downloads, day_downloads, version_downloads, version FROM kit_purchases'), [{ downloads: 20, day_downloads: 10, version_downloads: 20, version: VERSION }]);
  // Three at the same moment, with one left of the version.
  const last = [];
  s.env.DB.raw.exec('UPDATE kit_purchases SET version_downloads = 19');
  for (let i = 0; i < 3; i++) last.push((await (await me.link()).json()).path);
  const three = await Promise.all(last.map((path) => s.send(path, { method: 'GET' })));
  assert.deepEqual(three.map((r) => r.status).sort(), [200, 429, 429]);
  assert.match(await three.find((r) => r.status === 429).text(), /20 downloads of version/);
  s.env.DB.raw.exec("UPDATE kit_purchases SET version = '0.9', downloads = 20, day_downloads = 0");  // as if they had all been of the last version
  assert.equal((await me.get()).status, 200);
  assert.deepEqual(s.env.DB.rows('SELECT downloads, day_downloads, version_downloads FROM kit_purchases'), [{ downloads: 21, day_downloads: 1, version_downloads: 1 }]);
});

test('kit: a failure writing either download counter leaves the same link and order intact', async (t) => {
  clockOf(t);
  const s = shop(), me = await s.buyer(), { path } = await (await me.link()).json();
  const start = () => s.send(path, { method: 'GET' });
  const counters = () => s.env.DB.rows('SELECT uses, downloads, day_downloads, version_downloads FROM kit_links JOIN kit_purchases USING(session)')[0];
  for (const column of ['downloads ON kit_purchases', 'uses ON kit_links']) {
    s.env.DB.raw.exec(`CREATE TRIGGER fail_write BEFORE UPDATE OF ${column} BEGIN SELECT RAISE(ABORT, 'simulated write failure'); END`);
    for (let i = 0; i < LIMITS.linkUses; i++) {
      assert.equal((await start()).status, 503);
      assert.deepEqual(counters(), { uses: 0, downloads: 0, day_downloads: 0, version_downloads: 0 });
    }
    s.env.DB.raw.exec('DROP TRIGGER fail_write');
  }
  assert.equal((await start()).status, 200);
  assert.deepEqual(counters(), { uses: 1, downloads: 1, day_downloads: 1, version_downloads: 1 });
});

// Storage that failed as a download started used to spend the link and the day's count, so the buyer was locked out of a zip they never got.
test('kit: a zip that goes missing, changes or can\'t be read as a download starts costs the buyer nothing', async (t) => {
  clockOf(t);
  const s = shop(), me = await s.buyer(), { path } = await (await me.link()).json(), { get } = s.env.KIT;
  const start = () => s.send(path, { method: 'GET' });
  const counts = () => s.env.DB.rows('SELECT l.uses, p.downloads, p.day_downloads, p.version_downloads FROM kit_links l JOIN kit_purchases p ON p.session = l.session')[0];
  const whole = (how) => how.range && how.range.offset === 0;  // the last read, the one that sends the zip
  for (const broken of [() => null, () => ({ size: 1, etag: 'another file' }), () => { throw new Error('storage is down'); }]) {
    s.env.KIT.get = async (name, how = {}) => (whole(how) ? broken() : get(name, how));
    for (let i = 0; i < 6; i++) assert.deepEqual([(await start()).status, counts()], [503, { uses: 0, downloads: 0, day_downloads: 0, version_downloads: 0 }]);
  }
  s.env.KIT.get = get;
  assert.equal((await start()).status, 200, 'and the same link works once the zip is back');
  assert.deepEqual(counts(), { uses: 1, downloads: 1, day_downloads: 1, version_downloads: 1 });
});

test('kit: a refund closes the page, the links and the codes, twice is the same as once, and a failed refund opens them again', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer(), laptop = s.browser(), late = s.browser();
  await laptop.letIn(clock);
  const { path } = await (await laptop.link()).json();
  assert.equal((await s.hook(s.stripe.refund(me.id, 400))).status, 200);
  assert.equal((await s.send(path, { method: 'GET' })).status, 200, 'a part refund leaves it open');
  clock.tick(2 * MINUTE);
  await late.code();
  const waiting = s.mail.code(), sent = s.mail.sent.length;
  const refund = s.stripe.refund(me.id);
  await s.hook(refund);
  const at = s.sales()[0].refunded_at;
  await s.hook(refund);
  assert.equal(s.sales()[0].refunded_at, at);
  for (const answer of [await me.unlock(), await me.unlock(me.id), await laptop.unlock(), await late.enter(waiting)]) assert.deepEqual(answer, { state: 'refunded' });
  const closed = await s.send(path, { method: 'GET' });
  assert.deepEqual([closed.status, await closed.text()], [403, 'This purchase was refunded, so its downloads are closed.\n']);
  assert.deepEqual([(await me.link()).status, await (await me.link()).json()], [403, { state: 'refunded' }]);
  clock.tick(2 * MINUTE);
  assert.deepEqual(await (await s.browser().code()).json(), { ok: true }, 'the same answer as ever');
  assert.equal(s.mail.sent.length, sent, 'but no code');
  await s.hook(s.stripe.refundFails(me.id));
  assert.equal((await me.unlock()).state, 'open');
  assert.equal((await laptop.get()).status, 200);
  // And one that lands while a download is starting.
  const { path: racing } = await (await me.link()).json(), { get } = s.env.KIT;
  s.env.KIT.get = async (...args) => { s.env.KIT.get = get; await s.hook(s.stripe.refund(me.id)); return get(...args); };
  const cut = await s.send(racing, { method: 'GET' });
  assert.deepEqual([cut.status, await cut.text()], [403, 'This purchase was refunded, so its downloads are closed.\n']);
});

test('kit: a refund that arrives before the sale still ends refunded', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  assert.equal((await s.hook(s.stripe.refund(id))).status, 200);
  assert.equal(s.sales().length, 0);
  await s.hook(paid);
  assert.ok(s.sales()[0].refunded_at);
  assert.deepEqual(await me.unlock(id), { state: 'refunded' });
  assert.equal(s.mail.sent.length, 0);
});

test('kit: paying twice is two purchases, refunding one leaves the other, and a code opens the newest', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer();
  clock.tick(HOUR);
  const again = await me.buy();
  const second = await me.unlock(again.id);
  assert.notEqual(second.ref, me.page.ref);
  assert.equal((await s.browser().letIn(clock)).ref, second.ref);
  await s.hook(s.stripe.refund(again.id));
  assert.equal((await me.unlock()).ref, me.page.ref);
  assert.equal((await me.get()).status, 200);
  assert.equal((await s.browser().letIn(clock)).ref, me.page.ref);
});

test('kit: every zip carries the buyer\'s own licence, and unzip and Python both read it', async () => {
  const s = shop(), me = await s.buyer({ email: 'someone.private@example.com' });
  const folder = mkdtempSync(join(tmpdir(), 'kit-licence-'));
  try {
    for (const [i, file] of KIT_FILES.entries()) {
      const original = s.env.KIT.held.get(file.object), bytes = await (await me.get(file.name)).bytes(), end = zipEnd(original);
      assert.deepEqual(bytes.slice(0, end.start), original.slice(0, end.start), 'nothing already in the zip is touched');
      const inside = `${FOLDERS[i]}LICENCE-${me.page.ref}.txt`, path = join(folder, file.name);
      writeFileSync(path, bytes);
      const run = (command, ...args) => spawnSync(command, args, { encoding: 'utf8' });
      const tested = run('unzip', '-t', path);
      if (!tested.error) {
        assert.equal(tested.status, 0, tested.stdout);
        assert.match(tested.stdout, /No errors detected/);
        const licence = run('unzip', '-p', path, inside).stdout;
        for (const words of ['Licensed to one person', me.page.ref, 's***e@example.com', 'This copy is for one person']) assert.ok(licence.includes(words), words);
        assert.equal(licence.includes('someone.private'), false);
      }
      const python = run('python3', '-I', '-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); print(z.testzip(), len(z.namelist()), z.namelist()[-1])', path);
      if (!python.error) assert.equal(python.stdout.trim(), `None 4 ${inside}`, python.stderr);
    }
  } finally { rmSync(folder, { recursive: true }); }
});

test('kit: a zip that a licence can\'t go in is never sold or sent, and a file swapped halfway is caught', async () => {
  const good = tinyZip('motion-kit/');
  const damaged = good.slice(); damaged[damaged.length - 6] ^= 1;  // where the end says the index starts
  for (const [name, bytes] of [['a comment', tinyZip('motion-kit/', undefined, 'hello')], ['cut short', good.slice(0, -5)], ['not a zip', new TextEncoder().encode('nothing here')], ['empty', new Uint8Array()]]) {
    assert.equal(zipEnd(bytes), null, name);
    const s = shop(), me = await s.buyer();
    s.env.KIT.held.set(KIT_FILES[0].object, bytes);
    assert.equal((await me.get()).status, 503, name);
    assert.equal(s.sales()[0].downloads, 0, name);
    assert.equal((await s.call('/kit/checkout', {})).status, 503, name);
  }
  assert.equal(zipEnd(good).folder, 'motion-kit/');
  assert.deepEqual(zipEnd(good.slice(-60)), { need: zipEnd(good).index.length + 22 }, 'asks for more when the index is longer than what was read');
  const s = shop(), me = await s.buyer(), { get } = s.env.KIT;
  s.env.KIT.get = async (name, options) => { const part = await get(name, options); s.env.KIT.held.set(name, tinyZip('motion-kit/', { 'other.md': 'a new build' })); return part; };
  assert.equal((await me.get()).status, 503);
  assert.equal((await me.get()).status, 200, 'and the next try gets the new one whole');
});

test('kit: a forged, unsigned, altered or old webhook is refused and changes nothing', async () => {
  const s = shop();
  const { id, paid } = await s.browser().buy();
  const now = Math.floor(Date.now() / 1000);
  const good = sign(paid, HOOK);
  for (const [name, payload, header] of [
    ['no signature', paid, ''],
    ['wrong secret', paid, sign(paid, 'whsec_guess')],
    ['altered body', paid.replace('buyer@example.com', 'thief@example.com'), good],
    ['only the old v0 scheme', paid, good.replace('v1=', 'v0=')],
    ['a time that was changed', paid, good.replace(/t=\d+/, `t=${now - 5}`)],
    ['ten minutes old', paid, sign(paid, HOOK, now - 600)],
    ['ten minutes ahead', paid, sign(paid, HOOK, now + 600)],
    ['junk', paid, 't=,v1=zz,=,,'],
  ]) {
    const res = await s.hook(payload, header);
    assert.equal(res.status, 400, name);
    assert.deepEqual(await res.json(), { error: 'bad signature' }, name);
  }
  assert.equal(s.sales().length, 0);
  // Four minutes is inside Stripe's five, and extra entries and a second signature (a secret being rolled) are fine.
  const rolled = sign(paid, HOOK, now - 240).replace(',v1=', `,secret=whsec_***,v1=${'0'.repeat(64)},payload=ab12,v1=`);
  assert.equal((await s.hook(paid, rolled)).status, 200);
  assert.equal(s.sales()[0].session, id);
});

test('kit: nobody can sign a webhook while the secret is missing', async () => {
  const s = shop({ STRIPE_WEBHOOK_SECRET: undefined });
  for (const secret of ['undefined', 'x']) assert.equal((await s.hook('{}', sign('{}', secret))).status, 400);
});

test('kit: if Stripe or the database is down the webhook asks to be sent again, and the page says try again', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  s.stripe.state.down = true;
  assert.equal((await s.hook(paid)).status, 500);
  assert.equal((await me.ask('/kit/unlock', { s: id })).status, 503);
  s.stripe.state.down = false;
  assert.equal((await s.hook(paid)).status, 200);
  const { DB } = s.env;
  s.env.DB = { prepare: () => { throw new Error('d1 down'); } };
  for (const [path, body] of [['/kit/unlock', { s: id }], ['/kit/code', { email: 'a@example.com' }], ['/kit/enter', { code: '123456' }], ['/kit/link', { file: MAIN }]]) assert.equal((await me.ask(path, body)).status, 503, path);
  s.env.DB = DB;
  assert.equal((await me.unlock(id)).state, 'open', 'and the one free opening is still there');
});

test('kit: a webhook about something else sold on the same Stripe account is ignored', async () => {
  const s = shop();
  const other = s.stripe.add({ amount: 34900, metadata: { product: 'roadmap', cents: '34900' } });
  assert.equal((await s.hook(s.stripe.pay(other.id))).status, 200);
  assert.equal((await s.hook(s.stripe.refund(other.id))).status, 200);
  assert.equal((await s.hook(JSON.stringify({ type: 'payout.paid', data: { object: {} } }))).status, 200);
  assert.deepEqual(await s.browser().unlock(other.id), { state: 'email' });
  assert.equal(s.sales().length, 0);
  assert.equal(s.mail.sent.length, 0);
});

test('kit: a sale remembers the Reel that sent the buyer, and an odd code is dropped without stopping it', async () => {
  const s = shop({ live: true });
  const sell = async (page) => {
    const me = s.browser(), at = s.stripe.calls.length;
    const { url } = await (await s.call('/kit/checkout', { browser: sha(me.secret), vid: 'v1visitor', t: 'somebody', token: 'somebody', cents: 1, amount: 1, price: 1, ...page })).json();
    const sent = new URLSearchParams(s.stripe.calls[at].body), id = url.split('/').pop();
    assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '4900');
    assert.doesNotMatch(s.stripe.calls[at].body, /v1visitor|somebody/);
    s.stripe.pay(id);
    assert.equal((await me.unlock(id)).state, 'open', JSON.stringify(page));
    const sale = s.sales().find((row) => row.session === id);
    assert.equal(sale.amount, 4900);
    return [sent.get('metadata[src]'), sale.src];
  };
  for (const good of ['kit-3f9a', 'Z', 'aB3_-'.repeat(12) + 'last']) assert.deepEqual(await sell({ src: good }), [good, good]);
  for (const odd of [undefined, null, '', ' ', 'kit 3f9a', 'kit-3f9a\n', 'a'.repeat(65), "x'); DROP TABLE kit_purchases; --", 'réel', 7, true, ['kit-3f9a'], { src: 'kit-3f9a' }])
    assert.deepEqual(await sell({ src: odd }), [null, null], JSON.stringify(odd));
  // What's written down is what Stripe answers, looked at again.
  for (const [held, kept] of [['kit-77aa', 'kit-77aa'], ['not a code', null]]) {
    const { id } = s.stripe.add({ amount: 4900, metadata: { product: PRODUCT.id, cents: '4900', src: held } });
    assert.equal((await s.hook(s.stripe.pay(id))).status, 200);
    assert.equal(s.sales().find((row) => row.session === id).src, kept);
  }
});

// The browser is an older one: Safari before 16 and Chrome before 103 have no AbortSignal.timeout, and buying has to work there too.
class OldSignal { static get timeout() { return undefined; } }
test('kit: the buy button sends this browser\'s hash and the Reel\'s code, and nothing else /f.js knows', async () => {
  const script = readFileSync(new URL('../kit/unlocked/buy.js', import.meta.url), 'utf8');
  const press = async (aotpCtx) => {
    const kept = new Map(), window = { aotpCtx };
    let sent;
    runInNewContext(script, {
      window, crypto, btoa, TextEncoder, Uint8Array, AbortSignal: OldSignal, AbortController, setTimeout: (work, ms) => setTimeout(work, ms).unref(), addEventListener() {}, document: { querySelector: () => null }, location: { hostname: 'theaotp.com' },
      localStorage: { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => kept.set(name, value) },
      fetch: async (url, init) => { sent = JSON.parse(init.body); return new Response('{}', { status: 503 }); },
    });
    await window.AOTPKit.buy();
    assert.equal(sent.browser, sha(kept.get('aotp_kit_browser')));
    const { browser, ...rest } = sent;
    return rest;
  };
  const knows = { vid: 'v1visitor', t: 'somebody', page: '/kit/' };
  assert.deepEqual(await press(() => ({ ...knows, src: 'kit-3f9a' })), { src: 'kit-3f9a' });
  for (const none of [undefined, () => ({ ...knows, src: '' }), () => ({ ...knows, src: 'not a code' }), () => ({ ...knows, src: ['kit-3f9a'] }), () => null, () => { throw new Error('blocked'); }])
    assert.deepEqual(await press(none), {});
});

// Rich, 28 December 2026, "yes" to recording what happens after Buy. Until then a press was the last thing anyone knew about somebody who didn't pay.
test('kit: what happens after the press is recorded: the checkout opened, it didn\'t and why, or they came back without paying', async () => {
  const URL_ = 'https://checkout.stripe.com/c/pay/cs_test_a';
  // One tab: a page of it at a time, with what the tab keeps, what the page reported and where it went.
  const tab = (now = 1e12) => {
    const kept = new Map(), said = [], went = [];
    const page = ({ counts = true, answer = () => Response.json({ url: URL_ }), refuses = false } = {}) => {
      const window = counts ? { aotpEvent: (type, label) => said.push([type, label]) } : {}, shows = [];
      const store = { getItem: (k) => { if (refuses) throw new Error('blocked'); return kept.get(k) ?? null; }, setItem: (k, v) => { if (refuses) throw new Error('blocked'); kept.set(k, String(v)); }, removeItem: (k) => kept.delete(k) };
      runInNewContext(readFileSync(new URL('../kit/unlocked/buy.js', import.meta.url), 'utf8'), {
        window, crypto, btoa, TextEncoder, Uint8Array, AbortSignal: OldSignal, AbortController, Date: { now: () => now }, setTimeout: (work, ms) => setTimeout(work, ms).unref(), clearTimeout,
        addEventListener: (what, then, how) => { if (what === 'pageshow') shows.push([then, how]); }, document: { querySelector: () => null, readyState: 'loading', addEventListener() {} },
        location: { hostname: 'theaotp.com', assign: (url) => went.push(url) }, localStorage: { getItem: () => null, setItem() {} }, sessionStorage: store, fetch: async () => answer(),
      });
      const show = (persisted) => shows.splice(0).forEach(([then, how]) => { then({ persisted }); if (!(how && how.once)) shows.push([then, how]); });
      show(false);
      return { buy: () => window.AOTPKit.buy(), show };
    };
    return { page, said, went, wait: (seconds) => { now += seconds * 1000; } };
  };
  const opened = ['click', 'checkout:opened'];
  // Opened, and back with the browser's own button, which shows the page as it was left. Once, however often it's shown after that.
  let t = tab(), page = t.page();
  assert.deepEqual(t.said, [], 'a visit on its own says nothing');
  await page.buy(); assert.deepEqual([t.said, t.went], [[opened], [URL_]]);
  t.wait(35); page.show(true); page.show(true);
  assert.deepEqual(t.said, [opened, ['click', 'checkout:back after 35 s']]);
  // Back with Stripe's own arrow, which loads the page again.
  t = tab(); await t.page().buy(); t.wait(4); t.page();
  assert.deepEqual(t.said, [opened, ['click', 'checkout:back after 4 s']]);
  // They paid: the page they land on counts nobody, and the sales page they open afterwards doesn't take it for turning back.
  t = tab(); await t.page().buy(); t.wait(90); t.page({ counts: false }); t.page();
  assert.deepEqual(t.said, [opened]);
  // It didn't open.
  for (const [answer, why] of [[() => new Response('{}', { status: 503 }), '503'], [() => new Response('{}', { status: 429 }), '429'], [() => Response.json({}), '200'], [() => { throw new TypeError('offline'); }, 'no answer'], [() => { throw Object.assign(new Error('gave up'), { name: 'AbortError' }); }, 'too slow']]) {
    t = tab(); await t.page({ answer }).buy(); t.page();
    assert.deepEqual([t.said, t.went], [[['click', 'checkout:failed ' + why]], []]);
  }
  // A browser that counts nobody, or keeps nothing, still gets to the checkout.
  for (const how of [{ counts: false }, { refuses: true }]) { t = tab(); await t.page(how).buy(); assert.deepEqual(t.went, [URL_]); }
});

// 30 December 2026: asking for the checkout at the press was the part of the wait we could take away.
test('kit: the checkout is asked for once the price is near, and the press goes straight to it', async () => {
  const pay = (n) => 'https://checkout.stripe.com/c/pay/cs_test_' + n, settle = () => new Promise((done) => setTimeout(done, 5));
  const visit = ({ answers = [], eyes = true } = {}) => {
    let now = 1e12, near = () => {};
    const asked = [], said = [], went = [], shows = [], timers = [], left = [...answers], kept = new Map(), window = { aotpEvent: (type, label) => said.push(label), aotpCtx: () => ({ src: 'kit-3f9a' }) };
    class Eye { constructor(then) { near = () => then([{ isIntersecting: true }]); } observe() {} disconnect() { near = () => {}; } }
    const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    runInNewContext(readFileSync(new URL('../kit/unlocked/buy.js', import.meta.url), 'utf8'), {
      window, crypto, btoa, TextEncoder, Uint8Array, AbortSignal: OldSignal, AbortController, Date: { now: () => now }, ...(eyes ? { IntersectionObserver: Eye } : {}),
      setTimeout: (work, ms) => { const t = setTimeout(work, ms).unref(); timers.push({ work, ms, t }); return t; }, clearTimeout: (t) => { clearTimeout(t); timers.forEach((x) => { if (x.t === t) x.off = true; }); },
      addEventListener: (what, then) => { if (what === 'pageshow') shows.push(then); }, localStorage: store, sessionStorage: store, location: { hostname: 'theaotp.com', assign: (url) => went.push(url) },
      document: { querySelector: () => null, querySelectorAll: () => [{}], createElement: () => ({}), head: { append() {} }, readyState: 'complete' },
      fetch: async (url, init) => { asked.push(JSON.parse(init.body)); return (left.shift() || (() => Response.json({ url: pay(asked.length) })))(); },
    });
    return { asked, said, went, kept, timers, near: async () => { near(); await settle(); }, buy: () => window.AOTPKit.buy(), wait: (seconds) => { now += seconds * 1000; }, back: async () => { shows.forEach((then) => then({ persisted: true })); await settle(); } };
  };
  // Nobody near the price: nothing is asked for. Near it: once, with the same two things a press sends, and nothing is said about it.
  let v = visit(); await settle(); assert.deepEqual([v.asked, v.said, v.went], [[], [], []]);
  await v.near(); await v.near();
  assert.deepEqual([v.asked, v.said, v.went], [[{ browser: sha(v.kept.get('aotp_kit_browser')), src: 'kit-3f9a' }], [], []]);
  // The press uses it, asks for nothing more, and the next press gets a new one: the first may be paid by then.
  await v.buy(); assert.deepEqual([v.asked.length, v.said, v.went], [1, ['checkout:opened'], [pay(1)]]);
  v.wait(9); await v.back(); assert.deepEqual([v.asked.length, v.said], [2, ['checkout:opened', 'checkout:back after 9 s']]);
  await v.buy(); assert.deepEqual([v.asked.length, v.went], [2, [pay(1), pay(2)]]);
  // Pressed while it's still on its way: the press waits for that one.
  let send; v = visit({ answers: [() => new Promise((done) => { send = () => done(Response.json({ url: pay('late') })); })] });
  await v.near(); const pressed = v.buy(); await settle(); assert.deepEqual([v.asked.length, v.went], [1, []]);
  send(); await pressed; assert.deepEqual([v.asked.length, v.went, v.said], [1, [pay('late')], ['checkout:opened']]);
  // The early one failed: the press asks again, and only what became of the press is written down.
  v = visit({ answers: [() => new Response('{}', { status: 503 })] }); await v.near(); assert.deepEqual(v.said, []);
  await v.buy(); assert.deepEqual([v.asked.length, v.went, v.said], [2, [pay(2)], ['checkout:opened']]);
  v = visit({ answers: [() => { throw new TypeError('offline'); }, () => new Response('{}', { status: 502 })] }); await v.near(); await v.buy();
  assert.deepEqual([v.asked.length, v.went, v.said], [2, [], ['checkout:failed 502']]);
  // Stripe closes a checkout after a day. One from yesterday isn't used.
  v = visit(); await v.near(); v.wait(21 * 3600); await v.buy(); assert.deepEqual([v.asked.length, v.went], [2, [pay(2)]]);
  v = visit(); await v.near(); v.wait(19 * 3600); await v.buy(); assert.deepEqual([v.asked.length, v.went], [1, [pay(1)]]);
  // A browser too old to say what's near still buys, asking at the press. A press that fails there isn't tried twice.
  v = visit({ eyes: false }); await v.near(); assert.equal(v.asked.length, 0); await v.buy(); assert.deepEqual([v.asked.length, v.went], [1, [pay(1)]]);
  v = visit({ eyes: false, answers: [() => new Response('{}', { status: 503 })] }); await v.buy(); assert.deepEqual([v.asked.length, v.said], [1, ['checkout:failed 503']]);
  // They stopped Stripe's page from loading, so they never left: the button works again after a while. Somebody who left and came back isn't interrupted.
  v = visit(); await v.near(); await v.buy(); await v.buy(); assert.equal(v.went.length, 1, 'a second press while it opens does nothing');
  v.timers.find((t) => t.ms === 12000).work(); await v.buy(); assert.equal(v.went.length, 2);
  v = visit(); await v.near(); await v.buy(); await v.back(); assert.equal(v.timers.find((t) => t.ms === 12000).off, true);
});

// Something else, sold from the same tables to the same person in the same browser, and written down the way its own code would.
function sellOther(s, me) {
  const other = s.stripe.add({ amount: 4900, metadata: { product: 'something-else', cents: '4900', browser: sha(me.secret) } }), now = new Date().toISOString();
  s.stripe.pay(other.id);
  s.env.DB.raw.prepare(`INSERT INTO kit_purchases (session, product, ref, email, amount, currency, live, payment_intent, browser, paid_at)
                        VALUES (?, 'something-else', 'AOTP-00000000', 'buyer@example.com', 4900, 'usd', 1, ?, ?, ?)`).run(other.id, other.intent, sha(me.secret), now);
  // Its browser, already let in, and a download link of its own.
  const link = randomBytes(32).toString('base64url');
  s.env.DB.raw.prepare('INSERT INTO kit_browsers (browser, session, made_at, seen_at) VALUES (?, ?, ?, ?)').run(sha(me.secret), other.id, now, now);
  s.env.DB.raw.prepare('INSERT INTO kit_links (link, session, file, made_at) VALUES (?, ?, ?, ?)').run(sha(link), other.id, MAIN, now);
  return { id: other.id, link };
}

test('kit: a paid purchase of something else in the table opens no page, sends no code and gives no link', async () => {
  const s = shop({ live: true }), me = s.browser(), other = sellOther(s, me);
  const before = s.sales();
  assert.deepEqual([before.length, before[0].product, before[0].live, before[0].refunded_at], [1, 'something-else', 1, null]);
  // The page: at its own address, and in the browser that paid for it.
  assert.deepEqual(await me.unlock(other.id), { state: 'email' });
  assert.deepEqual(await me.unlock(), { state: 'email' });
  assert.deepEqual(await s.browser().unlock(other.id), { state: 'email' });
  // A link: a new one, and one that was made for it.
  for (const { name } of KIT_FILES) { const res = await me.link(name); assert.deepEqual([res.status, await res.json()], [403, { state: 'email' }]); }
  for (const method of ['GET', 'HEAD']) assert.equal((await s.send(`/kit/get/${other.link}/${MAIN}`, { method })).status, 404);
  // A code: the answer anybody gets, and no email. That covers the one that says where the page is, too.
  assert.deepEqual(await (await me.code('buyer@example.com')).json(), { ok: true });
  assert.deepEqual(s.env.DB.rows('SELECT session FROM kit_codes'), [{ session: null }]);
  assert.equal(s.mail.sent.length, 0);
  // Its refund isn't ours to write down, and nothing above has touched its row.
  const asked = s.stripe.calls.length;
  await s.hook(s.stripe.refund(other.id));
  assert.equal(s.stripe.calls.length, asked);
  assert.deepEqual(s.sales(), before);
  assert.equal(s.env.DB.rows('SELECT * FROM kit_browsers').length, 1);
});

test('kit: someone who has bought something else as well gets the kit, and a code for the other thing is a wrong one here', async (t) => {
  const clock = clockOf(t), s = shop({ live: true }), me = await s.buyer();
  assert.equal(me.page.state, 'open');
  clock.tick(HOUR);
  const other = sellOther(s, me);  // the newer of the two, which is the one a careless query would find
  assert.deepEqual(await me.unlock(), me.page);
  assert.deepEqual(await me.unlock(other.id), me.page);
  assert.equal((await me.get()).status, 200);
  assert.deepEqual(await s.browser().letIn(clock), me.page);
  const laptop = s.browser();
  clock.tick(MINUTE + 1);
  await laptop.code();
  s.env.DB.raw.prepare('UPDATE kit_codes SET session = ? WHERE used_at IS NULL').run(other.id);
  assert.deepEqual(await laptop.enter(s.mail.code()), { problem: 'wrong', left: LIMITS.codeTries - 1 });
  assert.deepEqual(await laptop.unlock(), { state: 'email' });
  assert.deepEqual(s.sales().map((row) => [row.product, row.downloads, Boolean(row.opened_at)]), [[PRODUCT.id, 1, true], ['something-else', 0, false]]);
});

test('kit: the page cannot change the amount, and a cheaper session does not open the kit', async () => {
  const s = shop();
  await s.call('/kit/checkout', { browser: 'https://evil.test', amount: 1, cents: 1, price: 1, currency: 'jpy', quantity: 0, success_url: 'https://evil.test', origin: 'https://evil.test' });
  const sent = new URLSearchParams(s.stripe.calls[0].body);
  assert.equal(sent.get('line_items[0][price_data][unit_amount]'), String(PRODUCT.cents));
  assert.equal(sent.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(sent.get('line_items[0][quantity]'), '1');
  assert.doesNotMatch(s.stripe.calls[0].body, /evil/);
  for (const change of [{ amount: 1 }, { amount: 4900, currency: 'jpy' }, { amount: 4900, mode: 'setup' }, { amount: 4900, metadata: {} }]) {
    const me = s.browser(), cheap = s.stripe.add({ metadata: { product: PRODUCT.id, cents: '4900', browser: sha(me.secret) }, ...change });
    s.stripe.pay(cheap.id);
    assert.deepEqual(await me.unlock(cheap.id), { state: 'email' }, JSON.stringify(change));
  }
  assert.equal(s.sales().length, 0);
});

test('kit: tax on top is recorded, and does not stop the page opening', async () => {
  const s = shop();
  assert.equal((await s.buyer({ tax: 200 })).page.state, 'open');
  assert.equal(s.sales()[0].amount, PRODUCT.cents + 200);
});

const words = (f) => readFileSync(new URL('../kit/' + f, import.meta.url), 'utf8');

// Rich, 24 December 2026: "Not clear on the checkout page why you need to paste your website, ignore this too may teps, just make it very clear -
// copy and paste this and send it to your agent. The agent can ask for website, images or description of brand as step to customise".
test('kit: a buyer copies one text with their link in it, and has nothing to fill in', () => {
  const paste = words('unlocked/paste.txt'), page = words('unlocked/index.html');
  assert.deepEqual(paste.match(/\{\{.*?\}\}/g), ['{{DOWNLOAD_URL}}'], 'the link is the only thing the page puts in');
  const master = homedir() + '/content-intelligence/products/motion-kit/PASTE.md';
  if (existsSync(master)) assert.equal(readFileSync(master, 'utf8').split('<!-- paste:start -->')[1].split('<!-- paste:end -->')[0].trim(), paste.trim());
  for (const asked of [/website/, /pictures/, /description/, /clip of me talking/]) assert.match(paste, asked, 'the agent asks for it');
  assert.deepEqual([...page.matchAll(/<input\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]), ['email', 'code'], 'the page asks for nothing but the way in');
  assert.match(page.replace(/&nbsp;|\s+/g, ' '), /Copy this and send it to your agent.*already in it.*nothing to fill in/s);
});

test('kit: the pages promise a refund, and no updates', () => {
  assert.match(words('terms/index.html'), /refund/i);
  for (const f of ['index.html', 'terms/index.html', 'unlocked/index.html', 'unlocked/unlocked.js']) assert.doesNotMatch(words(f), /new versions|when I update|free updates/i, f);
});

// "Emails should go to me you have my email for now, not instagram i can't reply to dms". The link in the footers is his profile, not a way to get help.
test('kit: help goes to one email address, the same one everywhere, and never to Instagram', async () => {
  const pages = ['index.html', 'terms/index.html', 'unlocked/index.html', 'unlocked/unlocked.js'], code = readFileSync(new URL('./kit.js', import.meta.url), 'utf8');
  const found = [...pages.map(words), code].map((t) => [...new Set(t.match(/[\w.+-]+@(?!example\.com|mail\.theaotp\.com|resend\.dev)[\w-]+\.[a-z]{2,}/g))]);
  assert.deepEqual(found, found.map(() => found[0]), JSON.stringify(found)); assert.equal(found[0].length, 1);
  for (const f of pages) assert.doesNotMatch(words(f).replace(/<footer[^]*?<\/footer>|<div class="foot">[^]*?<\/nav>/g, ''), /instagram/i, f);
  assert.doesNotMatch(code, /instagram/i);
  const s = shop(), me = await s.buyer();
  await me.code('buyer@example.com');
  assert.ok(s.mail.sent.length >= 2);
  for (const sent of s.mail.calls.map((c) => JSON.parse(c.body))) assert.equal(sent.reply_to, found[0][0], sent.subject);
  assert.match(s.mail.sent.find((m) => /page/.test(m.subject)).text, /reply to this email/i);
});

test('kit: the page shows one price of its own, the one the checkout charges, and no button carries any', () => {
  const read = (f) => readFileSync(new URL('../kit/' + f, import.meta.url), 'utf8'), price = `$${PRODUCT.cents / 100}`;
  assert.deepEqual([...read('index.html').matchAll(/\$\d[\d.,]*/g)].map((m) => m[0]), [price]);
  const buttons = ['index.html', 'page.js', 'sec-kit.js', 'sec-close.js', 'unlocked/index.html', 'unlocked/unlocked.js'].flatMap((f) => [...read(f).matchAll(/<(a|button)\b[^>]*>([^]*?)<\/\1>/g)].map((m) => m[2]));
  assert.ok(buttons.length >= 8, `only ${buttons.length} buttons found`);
  assert.deepEqual(buttons.filter((b) => /\$\s?\d/.test(b)), []);
  const ours = JSON.parse(read('page-data.js').replace(/^window\.KIT=/, '').replace(/;\s*$/, '')).prices.find((x) => x.us);  // the list of what others charge
  assert.deepEqual([ours.p, ours.v], [price, PRODUCT.cents / 100]);
});

test('kit: an unfinished checkout, a slow bank payment and one that bounced are told apart', async () => {
  const s = shop(), me = s.browser();
  const { url } = await (await s.call('/kit/checkout', {})).json();
  assert.deepEqual(await me.unlock(url.split('/').pop()), { state: 'unpaid' });
  const slow = await me.buy({ slow: true });
  await s.hook(slow.paid);
  assert.deepEqual(await me.unlock(slow.id), { state: 'pending' });
  assert.equal(s.sales().length, 0);
  await s.hook(s.stripe.land(slow.id));
  assert.equal((await me.unlock(slow.id)).state, 'open');
  const bounced = await me.buy({ slow: true });
  s.stripe.bounce(bounced.id);
  assert.deepEqual(await s.browser().unlock(bounced.id), { state: 'unpaid' });
});

test('kit: made-up sessions, secrets, codes, files and links get nothing', async () => {
  const s = shop(), me = await s.buyer();
  const asked = s.stripe.calls.length;
  for (const body of [{}, { s: me.id }, { browser: 'short', s: me.id }, { browser: [me.secret] }, { browser: "' OR 1=1 --" }, { browser: sha(me.secret) }, null]) {
    const res = await s.call('/kit/unlock', body);
    assert.deepEqual([res.status, await res.json()], [200, { state: 'email' }], JSON.stringify(body));
  }
  for (const id of ['cs_test_../../refunds', 42, { a: 1 }]) assert.deepEqual(await s.browser().unlock(id), { state: 'email' });
  assert.equal(s.stripe.calls.length, asked);
  const { path } = await (await me.link()).json();
  for (const [at, method, status] of [[`/kit/get/${'A'.repeat(43)}/${MAIN}`, 'GET', 404], [path.replace(MAIN, 'schema.sql'), 'GET', 404], [path.replace(MAIN, '..%2Fsecret.zip'), 'GET', 404],
    [`/kit/get/${me.secret}/${MAIN}`, 'GET', 404], [`/kit/get/${me.id}/${MAIN}`, 'GET', 404], [path, 'POST', 405]]) assert.equal((await s.send(at, { method })).status, status, at);
  assert.equal(s.sales()[0].downloads, 0);
  for (const email of ['nope', 'a b@example.com', `${'a'.repeat(250)}@b.co`, 7]) assert.equal((await me.code(email)).status, 400);
  for (const code of ['', '12345', '1234567', null, 'abcdef']) assert.equal((await me.ask('/kit/enter', { code })).status, 400);
  for (const file of ['schema.sql', '', null, KIT_FILES[0].object]) assert.equal((await me.link(file)).status, file === undefined ? 200 : 404);
});

const SHUT = { error: 'not open yet' };
const checkout = async (s, from) => { const res = await s.call('/kit/checkout', {}, from); return res.status === 200 ? 'open' : (assert.deepEqual([res.status, await res.json()], [503, SHUT]), 'shut'); };

// Rich pasted the webhook's ID, which starts we_, where its secret goes (24 December 2026). The test purchase still opened its page, because the
// browser that paid asks Stripe itself, and only a refund showed that nothing Stripe sent was being believed.
test('kit: a webhook ID pasted where its secret goes never sells, and the answer says which key it is', async () => {
  for (const pasted of ['we_1SaBcDeFgHiJkLmNoPqRsTuV', 'sk_test_oops', 'whsec']) {
    const s = shop({ STRIPE_WEBHOOK_SECRET: pasted }), res = await s.call('/kit/checkout', {});
    assert.deepEqual([res.status, await res.json()], [503, { error: 'not open yet', why: 'webhook secret' }], pasted);
    assert.equal(s.stripe.calls.length, 0);
  }
});

// STRIPE.md, "Stop selling the kit". Stripe's key stays in, because the content system is sold on it.
test('kit: without its webhook secret it stops selling, and everyone who bought it keeps it', async () => {
  const s = shop({ live: true }), bought = await s.buyer(), paying = s.browser(), { id } = await paying.buy();
  delete s.env.STRIPE_WEBHOOK_SECRET;
  assert.equal(await checkout(s, ORIGIN), 'shut');
  assert.equal((await bought.unlock()).state, 'open');
  assert.equal((await bought.get(MAIN)).status, 200);
  assert.equal((await paying.unlock(id)).state, 'open', "someone who was on Stripe's page when it shut");
  s.env.STRIPE_WEBHOOK_SECRET = HOOK;
  assert.equal(await checkout(s, ORIGIN), 'open');
});

test('kit: it says "not open yet" until the secrets, the tables and the files are there', async () => {
  const closed = async (s, from) => { assert.equal(await checkout(s, from), 'shut'); assert.equal(s.stripe.calls.length, 0); };
  await closed(shop({ STRIPE_SECRET_KEY: undefined }), ORIGIN);
  await closed(shop({ live: true, STRIPE_SECRET_KEY: undefined }));
  await closed(shop({ STRIPE_WEBHOOK_SECRET: undefined }));
  await closed(shop({ KIT: undefined }));
  await closed(shop({ KIT: bucket(new Map()) }));
  await closed(shop({ DB: undefined }));
  for (const table of ['kit_purchases', 'kit_browsers', 'kit_codes', 'kit_links', 'kit_mail']) {
    const s = shop();
    s.env.DB.raw.exec(`DROP TABLE ${table}`);
    await closed(s);
  }
  for (const column of ['product', 'src']) {  // a sales table from before them couldn't take the sale
    const s = shop();
    s.env.DB.raw.exec(`ALTER TABLE kit_purchases DROP COLUMN ${column}`);
    await closed(s);
  }
  assert.equal(shop().env.DB.rows("SELECT dflt_value FROM pragma_table_info('kit_purchases') WHERE name = 'product'")[0].dflt_value, `'${PRODUCT.id}'`);
  await closed(shop(), ORIGIN);               // a test key never sells on the real site
  await closed(shop({ live: true }), LOCAL);  // and a live key only sells there
});

test('kit: the checkout stays shut while codes can\'t be sent, opens by itself once they can, and Rich can turn that check off', async () => {
  for (const missing of ['RESEND_API_KEY', 'KIT_MAIL_FROM']) {
    assert.equal(await checkout(shop({ [missing]: undefined })), 'shut');
    assert.equal(await checkout(shop({ [missing]: '' })), 'shut');
    assert.equal(await checkout(shop({ [missing]: undefined, KIT_SELL_WITHOUT_CODES: 'yes' })), 'open');
    const s = shop({ [missing]: undefined });
    assert.deepEqual([(await s.browser().code('a@example.com')).status, (await s.browser().code('b@example.com')).status], [503, 503]);
  }
  assert.equal(await checkout(shop({ RESEND_API_KEY: 're_wrong' })), 'shut', 'a key Resend doesn\'t know');
  for (const no of [[403, 'validation_error'], [429, 'daily_quota_exceeded'], [429, 'monthly_quota_exceeded']]) {
    const s = shop();
    s.mail.state.refuse = no;
    assert.equal(await checkout(s), 'shut', no.join(' '));
    assert.equal(s.stripe.calls.length, 0);
    s.mail.state.refuse = null;
    assert.equal(await checkout(s), 'open', no.join(' '));
  }
  // It proves it with one email to Resend's test address, not one for every checkout.
  const s = shop();
  for (let i = 0; i < 3; i++) assert.equal(await checkout(s), 'open');
  assert.deepEqual(s.mail.calls.map((c) => JSON.parse(c.body).to), [['delivered@resend.dev']]);
  // Later on, the day's emails run out while a buyer is asking for a code.
  await s.buyer();
  s.mail.state.refuse = [429, 'daily_quota_exceeded'];
  assert.equal((await s.browser().code()).status, 200);
  assert.equal(await checkout(s), 'shut');
  assert.deepEqual([(await s.browser().code('buyer@example.com')).status, (await s.browser().code('stranger@example.com')).status], [503, 503], 'nobody is told a code is coming');
  s.mail.state.refuse = null;
  assert.equal(await checkout(s), 'open');
  assert.equal((await s.browser().code('stranger@example.com')).status, 200);
});

test('kit: a blip at Resend is tried again and shuts nothing, and neither does an address it won\'t take', async () => {
  const s = shop();
  assert.equal(await checkout(s), 'open');
  const { fetch } = s.mail;
  let fails = 1;
  s.mail.fetch = async (...args) => { if (fails-- > 0) throw new Error('connection reset'); return fetch(...args); };
  await s.buyer();
  assert.equal(s.mail.sent.length, 1);
  s.mail.state.refuse = [422, 'validation_error'];
  await s.buyer({ email: 'odd@example.com' });
  s.mail.state.refuse = null;
  assert.equal(await checkout(s), 'open');
  assert.equal(s.mail.calls.filter((c) => c.body.includes('delivered@resend.dev')).length, 1);
});

test('kit: only our own pages can call it, and only with small bodies', async () => {
  const s = shop();
  for (const path of ['/kit/checkout', '/kit/unlock', '/kit/code', '/kit/enter', '/kit/link'])
    for (const from of ['https://evil.test', '', 'null']) assert.equal((await s.call(path, {}, from)).status, 403, path + from);
  assert.equal((await s.send('/kit/checkout', { method: 'GET' })).status, 405);
  for (const path of ['/kit/nope', '/kit/lost']) assert.equal((await s.call(path, {})).status, 404);
  assert.equal((await s.call('/kit/unlock', { s: 'x'.repeat(3000) })).status, 413);
});

test('kit: a test purchase stops working the day the live key goes in', async () => {
  const s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  s.env.STRIPE_SECRET_KEY = 'rk_live_fake';
  assert.deepEqual(await me.unlock(), { state: 'email' });
  assert.equal((await me.link()).status, 403);
  assert.equal((await s.send(path, { method: 'GET' })).status, 404);
  const sent = s.mail.sent.length;
  await s.call('/kit/code', { browser: s.browser().secret, email: 'buyer@example.com' });
  assert.equal(s.mail.sent.length, sent);
});

test('kit: the local fake addresses are ignored with a live key', async () => {
  const s = shop({ live: true, STRIPE_API: 'http://localhost:8791', RESEND_API: 'http://localhost:8791' });
  assert.equal(await checkout(s), 'open');  // the fakes throw on any address but the real ones
});

test('kit: a limit per visitor, and one that fails lets people through', async () => {
  const s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  s.env.KIT_PER_IP = fakeLimiter(false);
  for (const res of [await s.call('/kit/checkout', {}), await me.ask('/kit/unlock'), await me.code(), await me.ask('/kit/enter', { code: '123456' }), await me.link(), await s.send(path, { method: 'GET' })]) assert.equal(res.status, 429);
  assert.deepEqual(new Set(s.env.KIT_PER_IP.keys), new Set(['203.0.113.9']));
  s.env.KIT_PER_IP = fakeLimiter('throw');
  assert.equal((await s.send(path, { method: 'GET' })).status, 200);
});

test('kit: a file missing from the bucket leaves the page, and its link says to come back', async () => {
  const s = shop(), me = await s.buyer();
  s.env.KIT.held.delete(KIT_FILES[1].object);
  assert.deepEqual((await me.unlock()).files.map((f) => f.name), KIT_FILES.filter((_, i) => i !== 1).map((f) => f.name));
  assert.equal((await me.get(KIT_FILES[1].name)).status, 503);
});

test('kit: Managed Payments is off by default, and sends only what Stripe accepts when it is on', async () => {
  const off = shop();
  await off.call('/kit/checkout', {});
  assert.doesNotMatch(off.stripe.calls[0].body, /managed_payments/);
  const on = shop({ KIT_MANAGED_PAYMENTS: 'on' });
  assert.equal((await on.call('/kit/checkout', {})).status, 200);
  const sent = new URLSearchParams(on.stripe.calls[0].body);
  assert.equal(sent.get('managed_payments[enabled]'), 'true');
  assert.equal(sent.get('line_items[0][price_data][product_data][tax_code]'), 'txcd_10202000');
});

test('kit: nothing it logs holds a secret, a code, a link, a session id or an address', async () => {
  const said = [], log = console.log;
  console.log = (...parts) => said.push(parts.join(' '));
  try {
    const s = shop(), me = await s.buyer({ email: 'private@example.com' });
    const { path } = await (await me.link()).json();
    s.mail.state.refuse = [429, 'daily_quota_exceeded'];
    await s.browser().code('private@example.com');
    s.env.KIT.held.clear();
    await s.send(path, { method: 'GET' });
    await s.call('/kit/checkout', {});
    s.stripe.state.down = true;
    await s.hook(me.paid);
    s.env.DB.raw.exec('DROP TABLE kit_browsers');
    await me.unlock();
    assert.ok(said.length >= 5, said.join('\n'));
    for (const line of said) for (const secret of [me.secret, sha(me.secret), path.split('/')[3], me.id, 'private@example.com', 'rk_test_fake', 're_fake', HOOK]) assert.equal(line.includes(secret), false, line);
  } finally { console.log = log; }
});

test('kit: the numbers on the unlocked page are the ones the worker keeps to', () => {
  const words = readFileSync(new URL('../kit/unlocked/index.html', import.meta.url), 'utf8').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
  const spelt = { 3: 'three', 4: 'four' };
  for (const phrase of [`${spelt[LIMITS.browsers]} browsers`, `for an hour`, `${spelt[LIMITS.linkUses]} downloads`, `${LIMITS.downloadsADay} downloads a day`, `${LIMITS.downloadsAVersion} for each version`]) assert.ok(words.includes(phrase), phrase);
  assert.equal(LIMITS.linkMinutes, 60);
  const script = readFileSync(new URL('../kit/unlocked/unlocked.js', import.meta.url), 'utf8');
  assert.ok(script.includes(`${LIMITS.codeMinutes} minutes`));
});

// Unfinished Work with me notes (2026-12-31, Rich: "can we just in future record whatever is fillled in so far?").
const DRAFT = 'a1b2c3d4e5f60718293a4b5c6d7e8f90';
const drafts = (DB) => DB.rows('SELECT id, email, business, ideas, pressed, page, campaign_code, visitor_id FROM enquiry_drafts ORDER BY started_at, id');

test('an unfinished note is kept as typed: one row per form, the newest words, and a press is remembered', async () => {
  const DB = sqliteDb();
  const first = await post('/draft', { id: DRAFT, business: ' run a café ', pressed: true, ctx: NOTE_CTX }, { env: { DB } });
  assert.equal(first.status, 204);
  await post('/draft', { id: DRAFT, business: 'run a café in Perth', email: 'owner@exam', ctx: NOTE_CTX }, { env: { DB } });
  assert.deepEqual(drafts(DB), [{ id: DRAFT, email: 'owner@exam', business: 'run a café in Perth', ideas: null, pressed: 1,
    page: '/', campaign_code: 'fx9k2a', visitor_id: 'vabc123' }]);
  assert.deepEqual(enquiries(DB), []);
  assert.deepEqual(DB.rows('SELECT email FROM subscribers'), []);
  assert.deepEqual(DB.rows('SELECT email FROM consent_records'), []);
  assert.deepEqual(DB.rows('SELECT email FROM visitors WHERE email IS NOT NULL'), []);
});

test('an unfinished note is never emailed to Rich', async () => {
  const DB = sqliteDb(), NOTIFY = mailbox();
  await post('/draft', { id: DRAFT, email: 'owner@example.com', business: 'x' }, { env: { DB, NOTIFY, NOTIFY_TO: TO } });
  assert.equal(drafts(DB).length, 1);
  assert.equal(NOTIFY.sent.length, 0);
});

test('nothing typed keeps nothing, and clearing the form takes the row away', async () => {
  const DB = sqliteDb();
  await post('/draft', { id: DRAFT, email: '  ', business: '', ideas: 7, pressed: true }, { env: { DB } });
  assert.deepEqual(drafts(DB), []);
  await post('/draft', { id: DRAFT, ideas: 'plan my content' }, { env: { DB } });
  assert.equal(drafts(DB).length, 1);
  await post('/draft', { id: DRAFT, email: '', business: '', ideas: '' }, { env: { DB } });
  assert.deepEqual(drafts(DB), []);
});

test('sending the note settles its unfinished copy, even when the copy arrives last', async () => {
  const note = { email: 'owner@example.com', business: 'run a café', draft: DRAFT, ctx: NOTE_CTX };
  for (const late of [false, true]) {
    const DB = sqliteDb();
    if (!late) await post('/draft', { id: DRAFT, business: 'run a café' }, { env: { DB } });
    assert.deepEqual(await (await post('/enquire', note, { env: { DB } })).json(), { ok: true });
    await post('/draft', { id: DRAFT, business: 'run a café', email: 'owner@example.com' }, { env: { DB } });
    await post('/draft', { id: DRAFT }, { env: { DB } });
    assert.equal(enquiries(DB).length, 1);
    assert.deepEqual(DB.rows('SELECT id FROM enquiry_drafts WHERE sent_at IS NULL'), []);
    assert.deepEqual(DB.rows('SELECT email, business, ideas FROM enquiry_drafts'), [{ email: null, business: null, ideas: null }]);
  }
});

test('a finished note is saved and answered ok when its unfinished copy cannot be settled', async () => {
  const DB = sqliteDb();
  DB.raw.exec('DROP TABLE enquiry_drafts');
  assert.deepEqual(await (await post('/enquire', { email: 'a@example.com', draft: DRAFT }, { env: { DB } })).json(), { ok: true });
  assert.equal(enquiries(DB).length, 1);
  assert.equal((await post('/draft', { id: DRAFT, business: 'x' }, { env: { DB } })).status, 204);
});

test('unfinished notes only come from our own pages, with a real id, from people, inside the limits', async () => {
  const DB = sqliteDb(), body = { id: DRAFT, business: 'x' };
  await post('/draft', body, { env: { DB }, origin: 'https://evil.test' });
  await post('/draft', body, { env: { DB }, agent: 'Googlebot/2.1' });
  for (const id of [undefined, '', 'short', 42, DRAFT.toUpperCase(), DRAFT + '0', "' OR 1=1 --"]) await post('/draft', { ...body, id }, { env: { DB } });
  await post('/draft', body, { env: { DB, BEACON_PER_IP: fakeLimiter(false) } });
  await post('/draft', body, { env: { DB, D1_WRITE_BUDGET: fakeLimiter(false) } });
  assert.deepEqual(drafts(DB), []);
  assert.equal((await post('/draft', body, { env: {} })).status, 204);
  assert.equal((await post('/draft', { ...body, ideas: 'x'.repeat(4200) }, { env: { DB } })).status, 204);
  assert.deepEqual(drafts(DB), []);
  await post('/draft', { id: DRAFT, email: 'e'.repeat(400), business: 'b'.repeat(500), ideas: 'i'.repeat(1500) }, { env: { DB } });
  assert.deepEqual(DB.rows('SELECT length(email) AS e, length(business) AS b, length(ideas) AS i FROM enquiry_drafts'), [{ e: 254, b: 120, i: 600 }]);
});
