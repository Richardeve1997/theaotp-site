// node --test worker.test.mjs
// The gate is production: every kit page's email form depends on /subscribe. These tests pin
// its behaviour and prove that funnel tracking can never change or break a signup response.
// The list tests run on a real SQLite database with schema.sql applied, so the list's SQL is
// exercised exactly as D1 (SQLite) will run it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
      exec: () => db.prepare(sql).run(...args),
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
        statements.forEach((s) => s.exec());
        db.exec('COMMIT');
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
