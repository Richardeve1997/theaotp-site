// node --test system.test.mjs
// The content system's shop (system.js). First everything the motion kit's shop is tested on, asked of this one. Then the two shops
// side by side, on one database, one bucket, one Stripe account and one inbox, because that's how they run: nothing bought, sent, linked
// or refunded in one may count in the other.
// Stripe and Resend are stripe-fake.mjs, the database is a real SQLite one with schema.sql applied, and nothing here goes online.
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { runInNewContext } from 'node:vm';
import { crc32 } from 'node:zlib';
import worker from './worker.js';
import * as kit from './kit.js';
import { FILES, LIMITS, PRODUCT, VERSION } from './system.js';
import { zipEnd } from './kit-zip.js';
import { fakeMail, fakeStripe, sign } from './stripe-fake.mjs';

const ORIGIN = 'https://theaotp.com', LOCAL = 'http://localhost:8000';
const MINUTE = 60e3, HOUR = 60 * MINUTE, DAY = 24 * HOUR;
const HOOK = 'whsec_system_only', KIT_HOOK = 'whsec_kit_only';
const MAIN = 'aotp-content-system.zip', KIT_MAIN = 'aotp-motion-kit.zip';
const sha = (text) => createHash('sha256').update(text).digest('base64url');
// The two shops, by what's different about them from outside.
const SYSTEM = { at: '/system', hook: HOOK, zip: MAIN, code: / is your content system code$/ };
const KIT = { at: '/kit', hook: KIT_HOOK, zip: KIT_MAIN, code: / is your motion kit code$/ };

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

// R2's API over a map, with both shops' zips in it.
const FOLDER = 'content-system/';
function bucket(held = new Map([[FILES[0].object, tinyZip(FOLDER)], ...kit.KIT_FILES.map((file) => [file.object, tinyZip('motion-kit/')])])) {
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

// Both shops with everything connected. fetch only reaches the fakes, which refuse any other address.
function shop({ live = false, ...extra } = {}) {
  const key = live ? 'rk_live_fake' : 'rk_test_fake';
  const stripe = fakeStripe({ key, live }), mail = fakeMail();
  mail.code = (store = SYSTEM) => (mail.sent.findLast((m) => store.code.test(m.subject)) || { subject: '' }).subject.slice(0, 6);
  const env = { DB: distant(sqliteDb()), KIT: bucket(), STRIPE_SECRET_KEY: key, STRIPE_WEBHOOK_SECRET: KIT_HOOK, [`SYSTEM_STRIPE_WEBHOOK_${live ? 'LIVE' : 'TEST'}`]: HOOK,
    RESEND_API_KEY: 're_fake', KIT_MAIL_FROM: 'kit@mail.theaotp.com', ...extra };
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
  // One person's browser on one shop's pages: the secret it keeps for that shop, and what the pages do with it.
  const browser = (store = SYSTEM, secret = randomBytes(32).toString('base64url')) => {
    const ask = (path, body, more) => call(store.at + path, { browser: secret, ...body }, origin, more);
    const me = {
      secret, ask,
      // The button, and the payment. keeps: false is a browser that can't store anything.
      async buy({ keeps = true, ...paying } = {}) {
        const { url } = await (await call(`${store.at}/checkout`, { browser: keeps ? sha(secret) : undefined })).json();
        const id = url.split('/').pop();
        return { id, paid: stripe.pay(id, paying) };
      },
      unlock: async (s) => (await ask('/unlock', { s })).json(),
      code: (email = 'buyer@example.com', more) => ask('/code', { email }, more),
      enter: async (code) => (await ask('/enter', { code })).json(),
      link: (file = store.zip) => ask('/link', { file }),
      async get(file, method = 'GET') { return send((await (await me.link(file)).json()).path, { method }); },
      // In with a code, from nothing. Moves the clock a minute first, because codes are one a minute.
      async letIn(clock, email) { clock.tick(MINUTE + 1); await me.code(email); return me.enter(mail.code(store)); },
    };
    return me;
  };
  const hook = (payload, header, store = SYSTEM) => send(`${store.at}/stripe`, { body: payload, headers: (header ?? sign(payload, store.hook)) ? { 'Stripe-Signature': header ?? sign(payload, store.hook) } : {} });
  return {
    env, stripe, mail, send, call, browser, hook,
    // What Stripe really does: every event goes to every webhook on the account, each signed with that webhook's own secret.
    event: async (payload) => Promise.all([SYSTEM, KIT].map(async (store) => (await hook(payload, undefined, store)).status)),
    // Someone who has bought it and is back on the page.
    async buyer(options, store = SYSTEM) { const me = browser(store), sale = await me.buy(options); const page = await me.unlock(sale.id); return Object.assign(me, sale, { page }); },
    sales: () => env.DB.rows('SELECT * FROM kit_purchases ORDER BY paid_at, session'),
  };
}
const clockOf = (t) => { t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-22T02:00:00Z') }); return { tick: (ms) => t.mock.timers.setTime(Date.now() + ms) }; };

test('system: button, payment, page, link and download, end to end', async () => {
  const s = shop({ live: true }), me = s.browser();
  const res = await s.call('/system/checkout', { browser: sha(me.secret) });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'), ORIGIN);
  const { url } = await res.json();
  const sent = new URLSearchParams(s.stripe.calls[0].body);
  assert.equal(s.stripe.calls[0].version, '2026-12-16.endive');
  assert.equal(sent.get('mode'), 'payment');
  assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '5900');
  assert.equal(sent.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(sent.get('line_items[0][price_data][product_data][name]'), 'AOTP Content System');
  assert.equal(sent.get('success_url'), 'https://theaotp.com/system/unlocked/?s={CHECKOUT_SESSION_ID}');
  assert.equal(sent.get('cancel_url'), 'https://theaotp.com/system/#price');
  assert.equal(sent.get('metadata[browser]'), sha(me.secret));

  const id = url.split('/').pop();
  s.stripe.pay(id, { email: 'Buyer@Example.com' });
  const page = await me.unlock(id);
  assert.deepEqual(Object.keys(page).sort(), ['email', 'files', 'ref', 'state', 'version']);
  assert.equal(page.state, 'open');
  assert.equal(page.version, VERSION);
  assert.equal(page.email, 'b***r@example.com');
  assert.match(page.ref, /^AOTP-[0-9A-HJKMNP-TV-Z]{8}$/);
  assert.deepEqual(page.files.map((f) => f.name), FILES.map((f) => f.name));
  assert.ok(page.files.every((f) => f.bytes > 0));
  const [sale] = s.sales();
  assert.deepEqual([sale.session, sale.product, sale.ref, sale.email, sale.amount, sale.currency, sale.live, sale.refunded_at, sale.downloads],
    [id, 'aotp-content-system', page.ref, 'buyer@example.com', 5900, 'usd', 1, null, 0]);

  const link = await (await me.link()).json();
  assert.match(link.path, /^\/system\/get\/[A-Za-z0-9_-]{43}\/aotp-content-system\.zip$/);
  assert.equal(link.uses, LIMITS.linkUses);
  assert.ok(Math.abs(Date.parse(link.until) - Date.now() - HOUR) < 5000);
  const file = await s.send(link.path, { method: 'GET' });
  assert.equal(file.status, 200);
  assert.equal(file.headers.get('Content-Type'), 'application/zip');
  assert.equal(file.headers.get('Content-Disposition'), `attachment; filename="aotp-content-system-${VERSION}.zip"`);
  assert.equal(file.headers.get('Cache-Control'), 'private, no-store');
  const bytes = await file.bytes();
  assert.equal(String(bytes.length), file.headers.get('Content-Length'));
  assert.equal(s.sales()[0].downloads, 1);
  const head = await me.get(MAIN, 'HEAD');
  assert.equal(head.status, 200);
  assert.ok(Number(head.headers.get('Content-Length')) > 100);
  assert.equal(s.sales()[0].downloads, 1, 'looking is not counted');
});

test('system: a shared return address opens nothing, before or after the buyer has used it', async () => {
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

test('system: a browser that cannot keep a secret is let in by the return address, once', async () => {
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

test('system: the return, the webhook and a second look at once make one sale and one email', async () => {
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

test('system: a buyer who closed the tab is recorded by the webhook alone, and a known sale never asks Stripe again', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  await s.hook(paid);
  assert.equal(s.sales().length, 1);
  s.stripe.state.down = true;
  assert.equal((await me.unlock(id)).state, 'open');
});

test('system: each sale sends one email that says where the page is, and holds nothing that opens it', async () => {
  const s = shop(), me = await s.buyer({ email: 'buyer@example.com' });
  await s.hook(me.paid);
  await me.unlock(me.id);
  assert.equal(s.mail.sent.length, 1);
  const [note] = s.mail.sent;
  assert.equal(note.to, 'buyer@example.com');
  assert.match(note.from, /<kit@mail\.theaotp\.com>$/);
  assert.match(note.text, /https:\/\/theaotp\.com\/system\/unlocked\/\n/);
  assert.ok(note.text.includes(me.page.ref));
  assert.equal(note.text.includes(me.id), false);
  const quiet = shop({ RESEND_API_KEY: undefined, KIT_SELL_WITHOUT_CODES: 'yes' });
  assert.equal((await quiet.buyer()).page.state, 'open');
  assert.equal(quiet.mail.calls.length, 0);
});

test('system: another browser gets in with a code sent to the address that paid, and only hashes are kept', async () => {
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

test('system: asking for a code gives the same answer after the same work, whether or not the address bought the system', { timeout: 60000 }, async () => {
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

test('system: guessing a code: five tries, however fast they come, and someone else guessing uses up none of the buyer\'s', async (t) => {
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

test('system: a code works once, in the browser that asked, for ten minutes, and a newer one replaces it', async (t) => {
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

test('system: codes are one a minute, five an hour and fifteen a day for an address, whoever asks and whether or not it bought', async (t) => {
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

test('system: three browsers at once: a fourth closes the one that has gone longest without a visit', async (t) => {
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

test('system: a browser closes after thirty days without a visit, and a visit starts the thirty again', async (t) => {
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

test('system: a shared download link stops after an hour or four uses, and says what to do', async (t) => {
  const clock = clockOf(t), s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  const get = (at = path) => s.send(at, { method: 'GET' });
  assert.equal((await get()).status, 200);
  clock.tick(59 * MINUTE);
  assert.equal((await get()).status, 200);
  clock.tick(MINUTE);
  for (const method of ['GET', 'HEAD']) assert.equal((await s.send(path, { method })).status, 410);
  assert.match(await (await get()).text(), /press Copy again on their page \(https:\/\/theaotp\.com\/system\/unlocked\/\)/);
  const fresh = await (await me.link()).json();
  assert.notEqual(fresh.path, path);
  const burst = await Promise.all(Array.from({ length: 9 }, () => get(fresh.path)));
  assert.equal(burst.filter((r) => r.status === 200).length, LIMITS.linkUses);
  assert.equal(s.sales()[0].downloads, 2 + LIMITS.linkUses, 'an exhausted link never counts against the order');
  assert.equal(burst.filter((r) => r.status === 410).length, 9 - LIMITS.linkUses);
  // One link, one file. And nothing in the database is a link.
  const other = await (await me.link()).json();
  assert.equal((await get(other.path.replace(MAIN, KIT_MAIN))).status, 404);
  assert.equal(JSON.stringify(s.env.DB.rows('SELECT * FROM kit_links')).includes(other.path.split('/')[3]), false);
  clock.tick(2 * DAY);
  await me.link();
  assert.equal(s.env.DB.rows('SELECT * FROM kit_links').length, 1, 'old ones are cleared out');
  assert.equal((await get()).status, 404);
});

test('system: ten downloads a day and twenty a version, and a new version starts the count again', async (t) => {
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

test('system: a failure writing either download counter leaves the same link and order intact', async (t) => {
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
test('system: a zip that goes missing, changes or can\'t be read as a download starts costs the buyer nothing', async (t) => {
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

test('system: a refund closes the page, the links and the codes, twice is the same as once, and a failed refund opens them again', async (t) => {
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

test('system: a refund that arrives before the sale still ends refunded', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  assert.equal((await s.hook(s.stripe.refund(id))).status, 200);
  assert.equal(s.sales().length, 0);
  await s.hook(paid);
  assert.ok(s.sales()[0].refunded_at);
  assert.deepEqual(await me.unlock(id), { state: 'refunded' });
  assert.equal(s.mail.sent.length, 0);
});

test('system: paying twice is two purchases, refunding one leaves the other, and a code opens the newest', async (t) => {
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

test('system: every zip carries the buyer\'s own licence, and unzip and Python both read it', async () => {
  const s = shop(), me = await s.buyer({ email: 'someone.private@example.com' });
  const folder = mkdtempSync(join(tmpdir(), 'system-licence-'));
  try {
    for (const file of FILES) {
      const original = s.env.KIT.held.get(file.object), bytes = await (await me.get(file.name)).bytes(), end = zipEnd(original);
      assert.deepEqual(bytes.slice(0, end.start), original.slice(0, end.start), 'nothing already in the zip is touched');
      const inside = `${FOLDER}LICENCE-${me.page.ref}.txt`, path = join(folder, file.name);
      writeFileSync(path, bytes);
      const run = (command, ...args) => spawnSync(command, args, { encoding: 'utf8' });
      const tested = run('unzip', '-t', path);
      if (!tested.error) {
        assert.equal(tested.status, 0, tested.stdout);
        assert.match(tested.stdout, /No errors detected/);
        const licence = run('unzip', '-p', path, inside).stdout;
        for (const words of ['AOTP Content System', 'theaotp.com/system/', 'Licensed to one person', me.page.ref, 's***e@example.com', 'This copy is for one person']) assert.ok(licence.includes(words), words);
        assert.equal(licence.includes('someone.private'), false);
      }
      const python = run('python3', '-I', '-c', 'import sys, zipfile; z = zipfile.ZipFile(sys.argv[1]); print(z.testzip(), len(z.namelist()), z.namelist()[-1])', path);
      if (!python.error) assert.equal(python.stdout.trim(), `None 4 ${inside}`, python.stderr);
    }
  } finally { rmSync(folder, { recursive: true }); }
});

test('system: a zip that a licence can\'t go in is never sold or sent, and a file swapped halfway is caught', async () => {
  const good = tinyZip(FOLDER);
  const damaged = good.slice(); damaged[damaged.length - 6] ^= 1;  // where the end says the index starts
  for (const [name, bytes] of [['a comment', tinyZip(FOLDER, undefined, 'hello')], ['cut short', good.slice(0, -5)], ['not a zip', new TextEncoder().encode('nothing here')], ['empty', new Uint8Array()]]) {
    assert.equal(zipEnd(bytes), null, name);
    const s = shop(), me = await s.buyer();
    s.env.KIT.held.set(FILES[0].object, bytes);
    assert.equal((await me.get()).status, 503, name);
    assert.equal(s.sales()[0].downloads, 0, name);
    assert.equal((await s.call('/system/checkout', {})).status, 503, name);
  }
  assert.equal(zipEnd(good).folder, FOLDER);
  assert.deepEqual(zipEnd(good.slice(-60)), { need: zipEnd(good).index.length + 22 }, 'asks for more when the index is longer than what was read');
  const s = shop(), me = await s.buyer(), { get } = s.env.KIT;
  s.env.KIT.get = async (name, options) => { const part = await get(name, options); s.env.KIT.held.set(name, tinyZip(FOLDER, { 'other.md': 'a new build' })); return part; };
  assert.equal((await me.get()).status, 503);
  assert.equal((await me.get()).status, 200, 'and the next try gets the new one whole');
});

test('system: a forged, unsigned, altered or old webhook is refused and changes nothing', async () => {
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

test('system: nobody can sign a webhook while the secret is missing', async () => {
  const s = shop({ SYSTEM_STRIPE_WEBHOOK_TEST: undefined });
  for (const secret of ['undefined', 'x']) assert.equal((await s.hook('{}', sign('{}', secret))).status, 400);
});

test('system: if Stripe or the database is down the webhook asks to be sent again, and the page says try again', async () => {
  const s = shop(), me = s.browser();
  const { id, paid } = await me.buy();
  s.stripe.state.down = true;
  assert.equal((await s.hook(paid)).status, 500);
  assert.equal((await me.ask('/unlock', { s: id })).status, 503);
  s.stripe.state.down = false;
  assert.equal((await s.hook(paid)).status, 200);
  const { DB } = s.env;
  s.env.DB = { prepare: () => { throw new Error('d1 down'); } };
  for (const [path, body] of [['/unlock', { s: id }], ['/code', { email: 'a@example.com' }], ['/enter', { code: '123456' }], ['/link', { file: MAIN }]]) assert.equal((await me.ask(path, body)).status, 503, path);
  s.env.DB = DB;
  assert.equal((await me.unlock(id)).state, 'open', 'and the one free opening is still there');
});

test('system: a webhook about something else sold on the same Stripe account is ignored', async () => {
  const s = shop();
  const other = s.stripe.add({ amount: 35900, metadata: { product: 'roadmap', cents: '35900' } });
  assert.equal((await s.hook(s.stripe.pay(other.id))).status, 200);
  assert.equal((await s.hook(s.stripe.refund(other.id))).status, 200);
  assert.equal((await s.hook(JSON.stringify({ type: 'payout.paid', data: { object: {} } }))).status, 200);
  assert.deepEqual(await s.browser().unlock(other.id), { state: 'email' });
  assert.equal(s.sales().length, 0);
  assert.equal(s.mail.sent.length, 0);
});

test('system: a sale remembers the Reel that sent the buyer, and an odd code is dropped without stopping it', async () => {
  const s = shop({ live: true });
  const sell = async (page) => {
    const me = s.browser(), at = s.stripe.calls.length;
    const { url } = await (await s.call('/system/checkout', { browser: sha(me.secret), vid: 'v1visitor', t: 'somebody', token: 'somebody', cents: 1, amount: 1, price: 1, ...page })).json();
    const sent = new URLSearchParams(s.stripe.calls[at].body), id = url.split('/').pop();
    assert.equal(sent.get('line_items[0][price_data][unit_amount]'), '5900');
    assert.doesNotMatch(s.stripe.calls[at].body, /v1visitor|somebody/);
    s.stripe.pay(id);
    assert.equal((await me.unlock(id)).state, 'open', JSON.stringify(page));
    const sale = s.sales().find((row) => row.session === id);
    assert.equal(sale.amount, 5900);
    return [sent.get('metadata[src]'), sale.src];
  };
  for (const good of ['kit-3f9a', 'Z', 'aB3_-'.repeat(12) + 'last']) assert.deepEqual(await sell({ src: good }), [good, good]);
  for (const odd of [undefined, null, '', ' ', 'kit 3f9a', 'kit-3f9a\n', 'a'.repeat(65), "x'); DROP TABLE kit_purchases; --", 'réel', 7, true, ['kit-3f9a'], { src: 'kit-3f9a' }])
    assert.deepEqual(await sell({ src: odd }), [null, null], JSON.stringify(odd));
  // What's written down is what Stripe answers, looked at again.
  for (const [held, kept] of [['kit-77aa', 'kit-77aa'], ['not a code', null]]) {
    const { id } = s.stripe.add({ amount: 5900, metadata: { product: PRODUCT.id, cents: '5900', src: held } });
    assert.equal((await s.hook(s.stripe.pay(id))).status, 200);
    assert.equal(s.sales().find((row) => row.session === id).src, kept);
  }
});

// Something else, sold from the same tables to the same person in the same browser, and written down the way its own code would.
function sellOther(s, me) {
  const other = s.stripe.add({ amount: 5900, metadata: { product: 'something-else', cents: '5900', browser: sha(me.secret) } }), now = new Date().toISOString();
  s.stripe.pay(other.id);
  s.env.DB.raw.prepare(`INSERT INTO kit_purchases (session, product, ref, email, amount, currency, live, payment_intent, browser, paid_at)
                        VALUES (?, 'something-else', 'AOTP-00000000', 'buyer@example.com', 5900, 'usd', 1, ?, ?, ?)`).run(other.id, other.intent, sha(me.secret), now);
  // Its browser, already let in, and a download link of its own.
  const link = randomBytes(32).toString('base64url');
  s.env.DB.raw.prepare('INSERT INTO kit_browsers (browser, session, made_at, seen_at) VALUES (?, ?, ?, ?)').run(sha(me.secret), other.id, now, now);
  s.env.DB.raw.prepare('INSERT INTO kit_links (link, session, file, made_at) VALUES (?, ?, ?, ?)').run(sha(link), other.id, MAIN, now);
  return { id: other.id, link };
}

test('system: a paid purchase of something else in the table opens no page, sends no code and gives no link', async () => {
  const s = shop({ live: true }), me = s.browser(), other = sellOther(s, me);
  const before = s.sales();
  assert.deepEqual([before.length, before[0].product, before[0].live, before[0].refunded_at], [1, 'something-else', 1, null]);
  // The page: at its own address, and in the browser that paid for it.
  assert.deepEqual(await me.unlock(other.id), { state: 'email' });
  assert.deepEqual(await me.unlock(), { state: 'email' });
  assert.deepEqual(await s.browser().unlock(other.id), { state: 'email' });
  // A link: a new one, and one that was made for it.
  for (const { name } of FILES) { const res = await me.link(name); assert.deepEqual([res.status, await res.json()], [403, { state: 'email' }]); }
  for (const method of ['GET', 'HEAD']) assert.equal((await s.send(`/system/get/${other.link}/${MAIN}`, { method })).status, 404);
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

test('system: someone who has bought something else as well gets the system, and a code for the other thing is a wrong one here', async (t) => {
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

test('system: the page cannot change the amount, and a cheaper session does not open the system', async () => {
  const s = shop();
  await s.call('/system/checkout', { browser: 'https://evil.test', amount: 1, cents: 1, price: 1, currency: 'jpy', quantity: 0, success_url: 'https://evil.test', origin: 'https://evil.test' });
  const sent = new URLSearchParams(s.stripe.calls[0].body);
  assert.equal(sent.get('line_items[0][price_data][unit_amount]'), String(PRODUCT.cents));
  assert.equal(sent.get('line_items[0][price_data][currency]'), 'usd');
  assert.equal(sent.get('line_items[0][quantity]'), '1');
  assert.doesNotMatch(s.stripe.calls[0].body, /evil/);
  for (const change of [{ amount: 1 }, { amount: 5900, currency: 'jpy' }, { amount: 5900, mode: 'setup' }, { amount: 5900, metadata: {} }]) {
    const me = s.browser(), cheap = s.stripe.add({ metadata: { product: PRODUCT.id, cents: '5900', browser: sha(me.secret) }, ...change });
    s.stripe.pay(cheap.id);
    assert.deepEqual(await me.unlock(cheap.id), { state: 'email' }, JSON.stringify(change));
  }
  assert.equal(s.sales().length, 0);
});

test('system: tax on top is recorded, and does not stop the page opening', async () => {
  const s = shop();
  assert.equal((await s.buyer({ tax: 200 })).page.state, 'open');
  assert.equal(s.sales()[0].amount, PRODUCT.cents + 200);
});

test('system: an unfinished checkout, a slow bank payment and one that bounced are told apart', async () => {
  const s = shop(), me = s.browser();
  const { url } = await (await s.call('/system/checkout', {})).json();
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

test('system: made-up sessions, secrets, codes, files and links get nothing', async () => {
  const s = shop(), me = await s.buyer();
  const asked = s.stripe.calls.length;
  for (const body of [{}, { s: me.id }, { browser: 'short', s: me.id }, { browser: [me.secret] }, { browser: "' OR 1=1 --" }, { browser: sha(me.secret) }, null]) {
    const res = await s.call('/system/unlock', body);
    assert.deepEqual([res.status, await res.json()], [200, { state: 'email' }], JSON.stringify(body));
  }
  for (const id of ['cs_test_../../refunds', 42, { a: 1 }]) assert.deepEqual(await s.browser().unlock(id), { state: 'email' });
  assert.equal(s.stripe.calls.length, asked);
  const { path } = await (await me.link()).json();
  for (const [at, method, status] of [[`/system/get/${'A'.repeat(43)}/${MAIN}`, 'GET', 404], [path.replace(MAIN, 'schema.sql'), 'GET', 404], [path.replace(MAIN, '..%2Fsecret.zip'), 'GET', 404],
    [`/system/get/${me.secret}/${MAIN}`, 'GET', 404], [`/system/get/${me.id}/${MAIN}`, 'GET', 404], [path, 'POST', 405]]) assert.equal((await s.send(at, { method })).status, status, at);
  assert.equal(s.sales()[0].downloads, 0);
  for (const email of ['nope', 'a b@example.com', `${'a'.repeat(250)}@b.co`, 7]) assert.equal((await me.code(email)).status, 400);
  for (const code of ['', '12345', '1234567', null, 'abcdef']) assert.equal((await me.ask('/enter', { code })).status, 400);
  for (const file of ['schema.sql', '', null, FILES[0].object]) assert.equal((await me.link(file)).status, file === undefined ? 200 : 404);
});

// 'open', or what the answer says is missing. The kit's shop only says that it's shut.
async function checkout(s, from, store = SYSTEM) {
  const res = await s.call(`${store.at}/checkout`, {}, from), answer = await res.json();
  if (res.status === 200) return 'open';
  assert.deepEqual([res.status, answer.error], [503, 'not open yet']);
  return answer.why || 'shut';
}

test('system: it says "not open yet", and which thing is missing, until the secrets, the tables and the zip are there', async () => {
  const closed = async (why, s, from) => { assert.equal(await checkout(s, from), why); assert.equal(s.stripe.calls.length, 0); };
  await closed('no key', shop({ STRIPE_SECRET_KEY: undefined }), ORIGIN);
  await closed('no key', shop({ live: true, STRIPE_SECRET_KEY: undefined }));
  await closed('no webhook', shop({ SYSTEM_STRIPE_WEBHOOK_TEST: undefined }));
  await closed('no zip', shop({ KIT: undefined }));
  await closed('no zip', shop({ KIT: bucket(new Map()) }));
  await closed('no tables', shop({ DB: undefined }));
  for (const [table, why] of [['kit_purchases', 'no tables'], ['kit_browsers', 'no tables'], ['kit_codes', 'no tables'], ['kit_links', 'no tables'], ['kit_mail', 'no email']]) {
    const s = shop();
    s.env.DB.raw.exec(`DROP TABLE ${table}`);
    await closed(why, s);
  }
  for (const column of ['product', 'src']) {  // a sales table from before them couldn't take the sale
    const s = shop();
    s.env.DB.raw.exec(`ALTER TABLE kit_purchases DROP COLUMN ${column}`);
    await closed('no tables', s);
  }
  await closed('test key', shop(), ORIGIN);              // a test key never sells on the real site
  await closed('live key', shop({ live: true }), LOCAL);  // and a live key only sells there
});

test('system: the checkout stays shut while codes can\'t be sent, opens by itself once they can, and Rich can turn that check off', async () => {
  for (const missing of ['RESEND_API_KEY', 'KIT_MAIL_FROM']) {
    assert.equal(await checkout(shop({ [missing]: undefined })), 'no email');
    assert.equal(await checkout(shop({ [missing]: '' })), 'no email');
    assert.equal(await checkout(shop({ [missing]: undefined, KIT_SELL_WITHOUT_CODES: 'yes' })), 'open');
    const s = shop({ [missing]: undefined });
    assert.deepEqual([(await s.browser().code('a@example.com')).status, (await s.browser().code('b@example.com')).status], [503, 503]);
  }
  assert.equal(await checkout(shop({ RESEND_API_KEY: 're_wrong' })), 'no email', 'a key Resend doesn\'t know');
  for (const no of [[403, 'validation_error'], [429, 'daily_quota_exceeded'], [429, 'monthly_quota_exceeded']]) {
    const s = shop();
    s.mail.state.refuse = no;
    assert.equal(await checkout(s), 'no email', no.join(' '));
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
  assert.equal(await checkout(s), 'no email');
  assert.deepEqual([(await s.browser().code('buyer@example.com')).status, (await s.browser().code('stranger@example.com')).status], [503, 503], 'nobody is told a code is coming');
  s.mail.state.refuse = null;
  assert.equal(await checkout(s), 'open');
  assert.equal((await s.browser().code('stranger@example.com')).status, 200);
});

test('system: a blip at Resend is tried again and shuts nothing, and neither does an address it won\'t take', async () => {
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

test('system: only our own pages can call it, and only with small bodies', async () => {
  const s = shop();
  for (const path of ['/system/checkout', '/system/unlock', '/system/code', '/system/enter', '/system/link'])
    for (const from of ['https://evil.test', '', 'null']) assert.equal((await s.call(path, {}, from)).status, 403, path + from);
  assert.equal((await s.send('/system/checkout', { method: 'GET' })).status, 405);
  for (const path of ['/system/nope', '/system/lost']) assert.equal((await s.call(path, {})).status, 404);
  assert.equal((await s.call('/system/unlock', { s: 'x'.repeat(3000) })).status, 413);
});

test('system: a test purchase stops working the day the live key goes in', async () => {
  const s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  s.env.STRIPE_SECRET_KEY = 'rk_live_fake';
  assert.deepEqual(await me.unlock(), { state: 'email' });
  assert.equal((await me.link()).status, 403);
  assert.equal((await s.send(path, { method: 'GET' })).status, 404);
  const sent = s.mail.sent.length;
  await s.call('/system/code', { browser: s.browser().secret, email: 'buyer@example.com' });
  assert.equal(s.mail.sent.length, sent);
});

test('system: the local fake addresses are ignored with a live key', async () => {
  const s = shop({ live: true, STRIPE_API: 'http://localhost:8791', RESEND_API: 'http://localhost:8791' });
  assert.equal(await checkout(s), 'open');  // the fakes throw on any address but the real ones
});

test('system: a limit per visitor, and one that fails lets people through', async () => {
  const s = shop(), me = await s.buyer();
  const { path } = await (await me.link()).json();
  s.env.KIT_PER_IP = fakeLimiter(false);
  for (const res of [await s.call('/system/checkout', {}), await me.ask('/unlock'), await me.code(), await me.ask('/enter', { code: '123456' }), await me.link(), await s.send(path, { method: 'GET' })]) assert.equal(res.status, 429);
  assert.deepEqual(new Set(s.env.KIT_PER_IP.keys), new Set(['203.0.113.9']));
  s.env.KIT_PER_IP = fakeLimiter('throw');
  assert.equal((await s.send(path, { method: 'GET' })).status, 200);
});

test('system: a zip missing from the bucket leaves the page open, and its link says to come back', async () => {
  const s = shop(), me = await s.buyer(), { path } = await (await me.link()).json();
  s.env.KIT.held.delete(FILES[0].object);
  const page = await me.unlock();
  assert.deepEqual([page.state, page.files], ['open', []]);
  assert.equal((await s.send(path, { method: 'GET' })).status, 503);
  assert.equal(s.sales()[0].downloads, 0);
});

test('system: Managed Payments is off by default, and sends only what Stripe accepts when it is on', async () => {
  const off = shop();
  await off.call('/system/checkout', {});
  assert.doesNotMatch(off.stripe.calls[0].body, /managed_payments/);
  const on = shop({ KIT_MANAGED_PAYMENTS: 'on' });
  assert.equal((await on.call('/system/checkout', {})).status, 200);
  const sent = new URLSearchParams(on.stripe.calls[0].body);
  assert.equal(sent.get('managed_payments[enabled]'), 'true');
  assert.equal(sent.get('line_items[0][price_data][product_data][tax_code]'), 'txcd_10202000');
});

test('system: nothing it logs holds a secret, a code, a link, a session id or an address', async () => {
  const said = [], log = console.log;
  console.log = (...parts) => said.push(parts.join(' '));
  try {
    const s = shop(), me = await s.buyer({ email: 'private@example.com' });
    const { path } = await (await me.link()).json();
    s.mail.state.refuse = [429, 'daily_quota_exceeded'];
    await s.browser().code('private@example.com');
    s.env.KIT.held.clear();
    await s.send(path, { method: 'GET' });
    await s.call('/system/checkout', {});
    s.stripe.state.down = true;
    await s.hook(me.paid);
    s.env.DB.raw.exec('DROP TABLE kit_browsers');
    await me.unlock();
    assert.ok(said.length >= 5, said.join('\n'));
    for (const line of said) for (const secret of [me.secret, sha(me.secret), path.split('/')[3], me.id, 'private@example.com', 'rk_test_fake', 're_fake', HOOK]) assert.equal(line.includes(secret), false, line);
  } finally { console.log = log; }
});

// ---- Two shops, one till ----------------------------------------------------------------------------------------------------
// Someone who has bought the kit, the system, or both. Stripe tells both webhooks about everything, as it does for real.
const OTHER = (store) => (store === SYSTEM ? KIT : SYSTEM);
const NAMES = new Map([[SYSTEM, PRODUCT.id], [KIT, kit.PRODUCT.id]]);
const rowOf = (s, store) => s.sales().find((row) => row.product === NAMES.get(store));
async function bought(s, stores, email = 'buyer@example.com') {
  const out = new Map();
  for (const store of stores) {
    const me = await s.buyer({ email }, store);
    assert.equal(me.page.state, 'open');
    assert.deepEqual(await s.event(me.paid), [200, 200], 'both webhooks take it');
    out.set(store, me);
  }
  return out;
}

test('both: one person buys the two, and each page opens its own thing, with its own order number, files and email', async () => {
  for (const order of [[SYSTEM, KIT], [KIT, SYSTEM]]) {
    const s = shop({ live: true }), mine = await bought(s, order), system = mine.get(SYSTEM), theKit = mine.get(KIT);
    assert.deepEqual(system.page.files.map((f) => f.name), [MAIN]);
    assert.deepEqual(theKit.page.files.map((f) => f.name), kit.KIT_FILES.map((f) => f.name));
    assert.notEqual(system.page.ref, theKit.page.ref);
    assert.deepEqual(s.sales().map((row) => [row.product, row.amount]).sort(), [['aotp-content-system', 5900], ['aotp-motion-kit', 4900]], 'two sales, each written down once');
    assert.deepEqual(s.mail.sent.map((m) => [m.subject, /theaotp\.com\/(\w+)\/unlocked/.exec(m.text)[1], m.text.includes(mine.get(m.subject.includes('kit') ? KIT : SYSTEM).page.ref)]).sort(),
      [['Your content system page', 'system', true], ['Your motion kit page', 'kit', true]], 'and one email each');
    // The other one's return address changes nothing: each page still shows what it always did.
    for (const store of order) assert.deepEqual(await mine.get(store).unlock(mine.get(OTHER(store)).id), mine.get(store).page);
    const file = async (store) => { const bytes = await (await mine.get(store).get()).bytes(); return new TextDecoder().decode(bytes.subarray(-3000)); };
    const licences = [await file(SYSTEM), await file(KIT)];
    assert.ok(licences[0].includes('AOTP Content System') && licences[0].includes(system.page.ref) && !licences[0].includes('Motion Kit'));
    assert.ok(licences[1].includes('AOTP Motion Kit') && licences[1].includes(theKit.page.ref) && !licences[1].includes('Content System'));
    assert.deepEqual([rowOf(s, SYSTEM).downloads, rowOf(s, KIT).downloads], [1, 1]);
  }
});

test('both: buying one opens nothing on the other\'s page, not even in the same browser with the same secret', async (t) => {
  for (const has of [SYSTEM, KIT]) {
    const s = shop({ live: true }), hasnt = OTHER(has), mine = (await bought(s, [has])).get(has), before = s.sales();
    // The same secret can't happen on our pages, which keep one each. It's the strongest case: this browser really has been let in to the other.
    for (const there of [s.browser(hasnt), s.browser(hasnt, mine.secret)]) {
      assert.deepEqual(await there.unlock(mine.id), { state: 'email' });
      assert.deepEqual(await there.unlock(), { state: 'email' });
      for (const file of [hasnt.zip, has.zip]) assert.ok([403, 404].includes((await there.link(file)).status));
    }
    // The email that paid for one gets the usual answer from the other, and no code.
    const sent = s.mail.sent.length, there = s.browser(hasnt);
    assert.deepEqual(await (await there.code('buyer@example.com')).json(), { ok: true });
    assert.equal(s.mail.sent.length, sent);
    assert.deepEqual(s.env.DB.rows('SELECT session FROM kit_codes'), [{ session: null }]);
    assert.deepEqual(s.sales(), before, 'and nothing was written on the sale');
    assert.equal((await mine.unlock()).state, 'open');
  }
});

test('both: a code for one is a wrong one on the other, and still works on its own page afterwards', async (t) => {
  const clock = clockOf(t), s = shop({ live: true });
  await bought(s, [SYSTEM, KIT]);
  clock.tick(2 * MINUTE);
  const laptop = new Map([SYSTEM, KIT].map((store) => [store, s.browser(store)]));
  for (const store of [SYSTEM, KIT]) await laptop.get(store).code();
  const codes = new Map([SYSTEM, KIT].map((store) => [store, s.mail.code(store)]));
  assert.ok([...codes.values()].every((code) => /^\d{6}$/.test(code)));
  if (codes.get(SYSTEM) !== codes.get(KIT)) for (const store of [SYSTEM, KIT]) {
    assert.deepEqual(await laptop.get(store).enter(codes.get(OTHER(store))), { problem: 'wrong', left: LIMITS.codeTries - 1 });
    assert.deepEqual(await laptop.get(store).unlock(), { state: 'email' });
  }
  for (const store of [SYSTEM, KIT]) assert.equal((await laptop.get(store).enter(codes.get(store))).ref, rowOf(s, store).ref);
  // Even typed by the browser that asked for it, with the same secret on both pages.
  for (const store of [SYSTEM, KIT]) {
    clock.tick(2 * MINUTE);
    const asked = s.browser(store), other = s.browser(OTHER(store), asked.secret);
    await asked.code();
    assert.equal((await other.enter(s.mail.code(store))).problem, 'wrong');
    assert.deepEqual(await other.unlock(), { state: 'email' });
    assert.equal((await asked.enter(s.mail.code(store))).state, 'open');
    assert.deepEqual(await other.unlock(), { state: 'email' }, 'still shut once the code is used');
  }
});

test('both: asking for one code never uses up the other\'s minute, hour or day', async (t) => {
  const clock = clockOf(t), s = shop({ live: true });
  await bought(s, [SYSTEM, KIT]);
  for (const [first, second] of [[SYSTEM, KIT], [KIT, SYSTEM]]) {
    clock.tick(2 * DAY);
    const ask = async (store) => (await s.browser(store).code()).status;
    assert.deepEqual([await ask(first), await ask(second), await ask(first), await ask(second)], [200, 200, 429, 429]);
    for (let i = 0; i < 6; i++) { clock.tick(MINUTE + 1); await ask(first); }
    assert.deepEqual([await ask(first), await ask(second)], [429, 200], 'five an hour, each');
  }
});

test('both: a download link works on its own shop only', async () => {
  const s = shop({ live: true }), mine = await bought(s, [SYSTEM, KIT]);
  for (const store of [SYSTEM, KIT]) {
    const { path } = await (await mine.get(store).link()).json(), other = OTHER(store), before = s.sales();
    for (const at of [path.replace(store.at, other.at), path.replace(store.at, other.at).replace(store.zip, other.zip), path.replace(store.zip, other.zip)])
      for (const method of ['GET', 'HEAD']) assert.equal((await s.send(at, { method })).status, 404, at);
    assert.deepEqual(s.sales(), before);
    assert.equal((await s.send(path, { method: 'GET' })).status, 200);
    for (const file of [other.zip, kit.KIT_FILES[1].name]) if (store === SYSTEM) assert.equal((await mine.get(store).link(file)).status, 404);
  }
});

test('both: a refund of one closes that one and leaves the other alone', async (t) => {
  for (const back of [SYSTEM, KIT]) {
    const clock = clockOf(t), s = shop({ live: true }), mine = await bought(s, [SYSTEM, KIT]), kept = OTHER(back);
    const links = new Map();
    for (const store of [SYSTEM, KIT]) links.set(store, (await (await mine.get(store).link()).json()).path);
    const before = rowOf(s, kept);
    assert.deepEqual(await s.event(s.stripe.refund(mine.get(back).id)), [200, 200]);
    assert.ok(rowOf(s, back).refunded_at);
    assert.deepEqual(rowOf(s, kept), before);
    assert.deepEqual(await mine.get(back).unlock(), { state: 'refunded' });
    assert.deepEqual([(await mine.get(back).link()).status, (await s.send(links.get(back), { method: 'GET' })).status], [403, 403]);
    assert.deepEqual(await mine.get(kept).unlock(), mine.get(kept).page);
    assert.equal((await s.send(links.get(kept), { method: 'GET' })).status, 200);
    // A code still goes out for the one they kept, and only that one.
    clock.tick(2 * MINUTE);
    const sent = s.mail.sent.length;
    await s.browser(back).code();
    assert.equal(s.mail.sent.length, sent);
    assert.equal((await s.browser(kept).letIn(clock)).ref, before.ref);
    // And a refund that bounces opens it again.
    await s.event(s.stripe.refundFails(mine.get(back).id));
    assert.equal((await mine.get(back).unlock()).state, 'open');
    t.mock.timers.reset();
  }
});

test('both: each webhook ignores the other\'s product, whatever happens to it, and refuses the other\'s signature', async () => {
  for (const store of [SYSTEM, KIT]) {
    const s = shop({ live: true }), other = OTHER(store), me = s.browser(other);
    const slow = await me.buy({ slow: true }), said = [slow.paid, s.stripe.land(slow.id), s.stripe.refund(slow.id), s.stripe.refundFails(slow.id)];
    assert.deepEqual(said.map((payload) => JSON.parse(payload).type), ['checkout.session.completed', 'checkout.session.async_payment_succeeded', 'charge.refunded', 'refund.failed']);
    for (const payload of said) {
      const res = await s.hook(payload, undefined, store);
      assert.deepEqual([res.status, await res.json()], [200, { received: true }], 'taken, so Stripe stops sending it');
      assert.equal((await s.hook(payload, sign(payload, other.hook), store)).status, 400, 'signed for the other one');
    }
    assert.equal(s.sales().length, 0);
    assert.equal(s.mail.sent.length, 0);
    // The one it was for writes it down, and then the first still changes nothing about it.
    await s.hook(said[1], undefined, other);
    const [row] = s.sales();
    assert.equal(row.product, NAMES.get(other));
    s.stripe.refund(slow.id);
    for (const payload of said) await s.hook(payload, undefined, store);
    assert.deepEqual(s.sales(), [row]);
    await s.hook(said[2], undefined, other);
    assert.ok(s.sales()[0].refunded_at);
    s.stripe.refundFails(slow.id);
    const refunded = s.sales();
    for (const payload of said) await s.hook(payload, undefined, store);
    assert.deepEqual(s.sales(), refunded);
  }
});

test('both: everything Stripe says, to both webhooks at once and all twice over, comes out as one sale and one email each', async () => {
  const s = shop({ live: true }), a = s.browser(SYSTEM), b = s.browser(KIT);
  const one = await a.buy(), two = await b.buy();
  await Promise.all([a.unlock(one.id), b.unlock(two.id), s.event(one.paid), s.event(two.paid), s.event(one.paid), s.event(two.paid)]);
  assert.deepEqual(s.sales().map((row) => row.product).sort(), [PRODUCT.id, kit.PRODUCT.id].sort());
  assert.deepEqual(s.mail.sent.map((m) => m.subject).sort(), ['Your content system page', 'Your motion kit page']);
});

test('both: three browsers, and the downloads, are counted for each one apart', async (t) => {
  const clock = clockOf(t), s = shop({ live: true }), mine = await bought(s, [SYSTEM, KIT]);
  const open = async (list) => (await Promise.all(list.map(async (b) => (await b.unlock()).state))).filter((state) => state === 'open').length;
  const people = new Map([SYSTEM, KIT].map((store) => [store, [mine.get(store)]]));
  for (const store of [SYSTEM, KIT]) for (let i = 1; i < LIMITS.browsers; i++) { const b = s.browser(store); assert.equal((await b.letIn(clock)).state, 'open'); people.get(store).push(b); }
  assert.deepEqual([await open(people.get(SYSTEM)), await open(people.get(KIT))], [3, 3]);
  clock.tick(HOUR);
  await open(people.get(KIT));  // so all three of the kit's have been here since the system's
  const fourth = s.browser();
  assert.equal((await fourth.letIn(clock)).state, 'open');
  assert.deepEqual([await open([...people.get(SYSTEM), fourth]), await open(people.get(KIT))], [3, 3], 'one of the system\'s own closed');
  // All of one's downloads for the day, and the other still has all of its own.
  const get = async (store) => { const res = await people.get(store).at(-1).link(); return res.status === 200 ? (await s.send((await res.json()).path, { method: 'GET' })).status : res.status; };
  people.get(SYSTEM).push(fourth);
  for (let i = 0; i < LIMITS.downloadsADay; i++) assert.equal(await get(SYSTEM), 200);
  assert.deepEqual([await get(SYSTEM), await get(KIT)], [429, 200]);
  assert.deepEqual([rowOf(s, SYSTEM).downloads, rowOf(s, KIT).downloads], [10, 1]);
});

test('both: they share the Stripe key, and neither goes on sale because the other did', async () => {
  // The kit is on sale and the system hasn't been set up: its webhook isn't in, or only the pretend one is.
  for (const extra of [{}, { SYSTEM_STRIPE_WEBHOOK_TEST: HOOK }]) {
    const s = shop({ live: true, SYSTEM_STRIPE_WEBHOOK_LIVE: undefined, ...extra });
    assert.deepEqual([await checkout(s), await checkout(s, undefined, KIT)], ['no webhook', 'open']);
    assert.equal((await s.hook('{}', sign('{}', HOOK))).status, 400, 'and a webhook for pretend money is refused');
    s.env.SYSTEM_STRIPE_WEBHOOK_LIVE = HOOK;
    assert.equal(await checkout(s), 'open');
  }
  // The other way round, and with pretend money.
  const s = shop({ live: true, STRIPE_WEBHOOK_SECRET: undefined });
  assert.deepEqual([await checkout(s), await checkout(s, undefined, KIT)], ['open', 'shut']);
  const pretend = shop({ SYSTEM_STRIPE_WEBHOOK_TEST: undefined, SYSTEM_STRIPE_WEBHOOK_LIVE: HOOK });
  assert.deepEqual([await checkout(pretend), await checkout(pretend, undefined, KIT)], ['no webhook', 'open']);
  // Something else pasted where the webhook's secret goes, like the address he had just copied.
  for (const wrong of ['https://theaotp-gate.theaotp.workers.dev/system/stripe', 'rk_live_fake', ' ']) assert.equal(await checkout(shop({ live: true, SYSTEM_STRIPE_WEBHOOK_LIVE: wrong })), 'no webhook');
});

test('both: each needs only its own zip, and one can be shut while the other sells', async () => {
  const s = shop();
  s.env.KIT.held.delete(FILES[0].object);
  assert.deepEqual([await checkout(s), await checkout(s, undefined, KIT)], ['no zip', 'open']);
  const t = shop();
  for (const file of kit.KIT_FILES) t.env.KIT.held.delete(file.object);
  assert.deepEqual([await checkout(t), await checkout(t, undefined, KIT)], ['open', 'shut']);
});

test('both: one test email proves the mail works for the two, one refusal shuts both, and one that gets through opens both', async () => {
  const s = shop();
  assert.deepEqual([await checkout(s), await checkout(s, undefined, KIT), await checkout(s)], ['open', 'open', 'open']);
  assert.deepEqual(s.mail.calls.map((c) => JSON.parse(c.body).to), [['delivered@resend.dev']]);
  for (const [first, second] of [[SYSTEM, KIT], [KIT, SYSTEM]]) {
    await s.buyer({ email: `${first.at.slice(1)}@example.com` }, first);
    s.mail.state.refuse = [429, 'daily_quota_exceeded'];
    await s.browser(first).code(`${first.at.slice(1)}@example.com`);
    assert.deepEqual([await checkout(s, undefined, second) !== 'open', (await s.browser(second).code('x@example.com')).status], [true, 503]);
    s.mail.state.refuse = null;
    assert.deepEqual([await checkout(s, undefined, second), await checkout(s, undefined, first)], ['open', 'open']);
  }
});

test('both: the live key ends every pretend sale of either, and real ones carry on', async () => {
  const s = shop(), mine = await bought(s, [SYSTEM, KIT]);
  s.env.STRIPE_SECRET_KEY = 'rk_live_fake';
  s.env.SYSTEM_STRIPE_WEBHOOK_LIVE = HOOK;
  for (const store of [SYSTEM, KIT]) assert.deepEqual(await mine.get(store).unlock(), { state: 'email' });
  s.env.DB.raw.exec('UPDATE kit_purchases SET live = 1');
  for (const store of [SYSTEM, KIT]) assert.deepEqual(await mine.get(store).unlock(), mine.get(store).page);
});

test('the worker hands over /system/ and nothing that only starts like it', async () => {
  const s = shop();
  for (const path of ['/system', '/systems/checkout', '/system.js']) assert.equal((await s.call(path, { email: 'a@example.com' })).status, 404, path);
  for (const path of ['/system/', '/system/nope', '/system/kit/checkout', '/kit/system/checkout']) assert.equal((await s.call(path, {})).status, 404, path);
  const preflight = await s.send('/system/checkout', { method: 'OPTIONS', headers: { Origin: LOCAL } });
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), LOCAL);
  assert.equal(s.stripe.calls.length, 0);
});

// ---- the pages -------------------------------------------------------------------------------------------------------------
const site = new URL('../', import.meta.url), read = (file) => readFileSync(new URL(file, site), 'utf8');
const words = (html) => html.replace(/<(script|style)\b[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

// Runs a page's buy.js the way a browser would. Answers what window.AOTPKit.buy() sent, and what the browser kept.
// The browser is an older one: Safari before 16 and Chrome before 103 have no AbortSignal.timeout, and buying has to work there too.
class OldSignal { static get timeout() { return undefined; } }
async function press(file, { aotpCtx, kept = new Map(), answer = () => new Response('{}', { status: 503 }), button } = {}) {
  const window = { aotpCtx }, sent = [];
  runInNewContext(read(file), {
    window, crypto, btoa, TextEncoder, Uint8Array, AbortSignal: OldSignal, AbortController, setTimeout: (work, ms) => setTimeout(work, ms).unref(), addEventListener() {}, document: { querySelector: () => null },
    location: { hostname: 'theaotp.com', assign: (url) => sent.push({ went: url }) },
    localStorage: { getItem: (name) => kept.get(name) ?? null, setItem: (name, value) => kept.set(name, value) },
    fetch: async (url, init) => { sent.push({ url, ...JSON.parse(init.body) }); return answer(); },
  });
  await window.AOTPKit.buy(button);
  return { sent, kept, AOTPKit: window.AOTPKit };
}

test('page: the buy button sends this browser\'s hash and the Reel\'s code, and nothing else /f.js knows', async () => {
  const extra = async (aotpCtx) => {
    const { sent: [{ url, browser, ...rest }], kept } = await press('system/buy.js', { aotpCtx });
    assert.equal(url, 'https://theaotp-gate.theaotp.workers.dev/system/checkout');
    assert.equal(browser, sha(kept.get('aotp_system_browser')));
    return rest;
  };
  const knows = { vid: 'v1visitor', t: 'somebody', page: '/system/' };
  assert.deepEqual(await extra(() => ({ ...knows, src: 'sys-3f9a' })), { src: 'sys-3f9a' });
  for (const none of [undefined, () => ({ ...knows, src: '' }), () => ({ ...knows, src: 'not a code' }), () => ({ ...knows, src: ['sys-3f9a'] }), () => null, () => { throw new Error('blocked'); }])
    assert.deepEqual(await extra(none), {});
});

test('page: the button goes to the checkout, and says so in plain words when there isn\'t one', async () => {
  const url = 'https://checkout.stripe.com/c/pay/cs_test_a', { sent } = await press('system/buy.js', { answer: () => Response.json({ url }) });
  assert.deepEqual(sent[1], { went: url });
  // The note beside the button starts hidden on the sales page. It shows while there's something to say, and only then.
  const tell = async (answer) => {
    const note = { hidden: true, textContent: '', dataset: {} }, seen = [];
    const button = { innerHTML: 'Get the system', textContent: '', offsetWidth: 200, style: {}, setAttribute() {}, removeAttribute() {}, closest: () => ({ querySelector: () => note }) };
    await press('system/buy.js', { button, answer: () => { seen.push(button.textContent, note.hidden); return answer(); } });
    assert.deepEqual([seen, button.innerHTML], [['Opening the checkout', true], 'Get the system']);
    return [note.hidden, note.textContent];
  };
  const soon = [false, "The checkout isn't open yet. Please check back soon."];
  for (const status of [503, 404, 400]) assert.deepEqual(await tell(() => new Response('{}', { status })), soon);
  assert.match((await tell(() => new Response('{}', { status: 429 })))[1], /^That's a lot of tries in a row\./);
  for (const broken of [() => new Response('{}', { status: 502 }), () => { throw new Error('offline'); }, () => Response.json({})])
    assert.deepEqual(await tell(broken), [false, "The checkout didn't open, and you haven't been charged. Please try again in a minute."]);
});

// Rich, 28 December 2026, "yes" to recording what happens after Buy. Until then a press was the last thing anyone knew about somebody who didn't pay.
test('page: what happens after the press is recorded: the checkout opened, it didn\'t and why, or they came back without paying', async () => {
  const URL_ = 'https://checkout.stripe.com/c/pay/cs_test_a';
  // One tab: a page of it at a time, with what the tab keeps, what the page reported and where it went.
  const tab = (now = 1e12) => {
    const kept = new Map(), said = [], went = [];
    const page = ({ counts = true, answer = () => Response.json({ url: URL_ }), refuses = false } = {}) => {
      const window = counts ? { aotpEvent: (type, label) => said.push([type, label]) } : {}, shows = [];
      const store = { getItem: (k) => { if (refuses) throw new Error('blocked'); return kept.get(k) ?? null; }, setItem: (k, v) => { if (refuses) throw new Error('blocked'); kept.set(k, String(v)); }, removeItem: (k) => kept.delete(k) };
      runInNewContext(readFileSync(new URL('../system/buy.js', import.meta.url), 'utf8'), {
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
test('page: the checkout is asked for once the price is near, and the press goes straight to it', async () => {
  const pay = (n) => 'https://checkout.stripe.com/c/pay/cs_test_' + n, settle = () => new Promise((done) => setTimeout(done, 5));
  const visit = ({ answers = [], eyes = true } = {}) => {
    let now = 1e12, near = () => {};
    const asked = [], said = [], went = [], shows = [], timers = [], left = [...answers], kept = new Map(), window = { aotpEvent: (type, label) => said.push(label), aotpCtx: () => ({ src: 'sys-3f9a' }) };
    class Eye { constructor(then) { near = () => then([{ isIntersecting: true }]); } observe() {} disconnect() { near = () => {}; } }
    const store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k) };
    runInNewContext(readFileSync(new URL('../system/buy.js', import.meta.url), 'utf8'), {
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
  assert.deepEqual([v.asked, v.said, v.went], [[{ browser: sha(v.kept.get('aotp_system_browser')), src: 'sys-3f9a' }], [], []]);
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

test('page: the kit and the system keep nothing in the browser under the same name', async () => {
  const kept = new Map();
  await press('system/buy.js', { kept }); await press('kit/unlocked/buy.js', { kept });
  assert.deepEqual([...kept.keys()].sort(), ['aotp_kit_browser', 'aotp_system_browser']);
  assert.notEqual(kept.get('aotp_kit_browser'), kept.get('aotp_system_browser'));
  // aotp_local_api only says where `wrangler dev` is, on localhost, so the two may share it.
  const names = (files) => new Set(files.flatMap((file) => read(file).match(/\baotp_[a-z_]+\b/g)).filter((name) => name !== 'aotp_local_api'));
  const mine = names(['system/buy.js', 'system/unlocked/unlocked.js']), theirs = names(['kit/unlocked/buy.js', 'kit/unlocked/unlocked.js']);
  assert.deepEqual([...mine].filter((name) => theirs.has(name)), []);
  assert.ok([...mine].every((name) => name.startsWith('aotp_system_')), [...mine].join(' '));
  assert.ok(!/\/kit\/(checkout|unlock|code|enter|link|get)\b/.test(read('system/buy.js') + read('system/unlocked/unlocked.js')));
});

// Rich, 24 December 2026, about the kit's page: "just make it very clear - copy and paste this and send it to your agent. The agent can ask for website, images or description of brand as step to customise".
test('page: a buyer copies one message with their link in it, and has nothing to fill in', (t) => {
  const paste = read('system/unlocked/paste.txt'), page = read('system/unlocked/index.html'), master = homedir() + '/content-intelligence/products/content-system/PASTE.md';
  assert.deepEqual(paste.match(/\{\{.*?\}\}/g), ['{{DOWNLOAD_URL}}'], 'the link is the only thing the page puts in');
  assert.ok(paste.includes('"content-system"') && paste.includes('READ-ME-FIRST.md'), 'the folder in the zip and the file to start with');
  if (existsSync(master)) assert.equal(readFileSync(master, 'utf8').split('<!-- paste:start -->')[1].split('<!-- paste:end -->')[0].trim(), paste.trim());
  else t.diagnostic('PASTE.md isn\'t on this computer, so paste.txt had nothing to be compared with');
  for (const asked of [/website/, /pictures/, /description of my brand/, /what my videos are about/]) assert.match(paste, asked, 'the agent asks for it');
  assert.deepEqual([...page.matchAll(/<input\b[^>]*\bid="([^"]+)"/g)].map((m) => m[1]), ['email', 'code'], 'the page asks for nothing but the way in');
  assert.match(words(page), /Copy this and send it to your agent.*already in it.*nothing to fill in/s);
});

// "Emails should go to me you have my email for now, not instagram i can't reply to dms". The link in the footers is his profile, not a way to get help.
test('page: help goes to one email address, the same one everywhere, and never to Instagram', async () => {
  const pages = ['system/index.html', 'system/terms/index.html', 'system/unlocked/index.html', 'system/unlocked/unlocked.js'], code = read('worker/system.js');
  const mine = (text) => [...new Set(text.match(/[\w.+-]+@(?!example\.com|mail\.theaotp\.com|resend\.dev)[\w-]+\.[a-z]{2,}/g))], found = [...pages.map((file) => mine(words(read(file)))), mine(code)];
  assert.deepEqual(found, found.map(() => found[0]), JSON.stringify(found)); assert.equal(found[0].length, 1);
  assert.deepEqual(mine(read('worker/kit.js')), found[0], 'and it is the kit\'s');
  for (const file of ['system/terms/index.html', 'system/unlocked/index.html', 'system/unlocked/unlocked.js']) assert.doesNotMatch(words(read(file).replace(/<footer[^]*?<\/footer>/g, '')), /instagram\.com|on Instagram|message me/i, file);
  assert.doesNotMatch(code, /instagram/i);
  const s = shop(), me = await s.buyer();
  await me.code('buyer@example.com');
  assert.ok(s.mail.sent.length >= 2);
  for (const sent of s.mail.calls.map((call) => JSON.parse(call.body))) assert.equal(sent.reply_to, found[0][0], sent.subject);
  assert.match(s.mail.sent.find((m) => /page/.test(m.subject)).text, /reply to this email/i);
});

// "no just a refund if they can't get it working"
test('page: the pages promise a refund, and no updates', () => {
  assert.match(words(read('system/terms/index.html')), /refund/i);
  for (const file of ['system/index.html', 'system/terms/index.html', 'system/unlocked/index.html', 'system/unlocked/unlocked.js']) assert.doesNotMatch(words(read(file)), /new versions|when I update|free updates/i, file);
});

// Rich, 25 December 2026: "Do we make it clear anywhere that this is a harness ... and note the cost to them (put this at the top of FAQs". Nobody should find out after paying.
test('page: the first question says what else a buyer needs and what each one costs, and the price links to it', () => {
  const html = read('system/index.html'), faqs = html.slice(html.indexOf('id="before"')), first = words(faqs.slice(0, faqs.indexOf('</details>')));
  assert.match(first, /What else do I need, and what does it cost\?/); assert.match(faqs, /<details[^>]*\bopen\b/, 'it is open from the start');
  for (const [who, cost] of [['ChatGPT or Claude', /\$20 a month/], ['treg', /cents/i], ['Zernio', /\$24 a month/], ['ElevenLabs', /\$6 a month/]]) { const i = first.indexOf(who); assert.ok(i > 0, who); assert.match(first.slice(i), cost, who); }
  assert.match(first, /Zernio Free for 2 accounts/, 'Rich, 27 December 2026: "Make zernio clearly free for 2 accounts"');
  assert.match(first, /skills and folders that your own AI agent runs/); assert.match(first, /you pay those companies directly/); assert.doesNotMatch(words(html), /apify/i);
  assert.match(html.slice(html.indexOf('id="price"'), html.indexOf('id="before"')), /href="#before"/, 'a link beside the price');
});

test('page: the price on the sales page is the one the checkout charges, and no button carries a price', () => {
  const sold = ['system/index.html', 'system/v2.html'].filter((file) => existsSync(new URL(file, site)));
  assert.ok(sold.length);
  for (const file of sold) {
    const html = read(file), prices = [...html.matchAll(/<(b|span) class="num(?: big)?">(\$[\d.,]+)<\/\1>/g)].map((m) => m[2]);
    assert.deepEqual([...new Set(prices)], [`$${PRODUCT.cents / 100}`], file);
  }
  for (const file of [...sold, 'system/unlocked/index.html', 'system/unlocked/unlocked.js', 'system/buy.js'])
    for (const [button] of read(file).matchAll(/<button\b[\s\S]*?<\/button>|<a\b[^>]*class="[^"]*\bbtn\b[\s\S]*?<\/a>/g)) assert.ok(!/\$\d/.test(button), `${file}: ${button}`);
});

test('page: the numbers on the unlocked page are the ones the worker keeps to', () => {
  const page = words(read('system/unlocked/index.html')), script = read('system/unlocked/unlocked.js'), spelt = { 3: 'three', 4: 'four' };
  for (const phrase of [`${spelt[LIMITS.browsers]} browsers`, `for an hour`, `${spelt[LIMITS.linkUses]} downloads`, `${LIMITS.downloadsADay} downloads a day`, `${LIMITS.downloadsAVersion} for each version`]) assert.ok(page.includes(phrase), phrase);
  assert.deepEqual([LIMITS.linkMinutes, LIMITS.browserDays], [60, 30]);
  for (const phrase of [`${LIMITS.codeMinutes} minutes`, `open in ${spelt[LIMITS.browsers]} others or it's been a month`, `That's ${LIMITS.downloadsADay} downloads today`, `all ${LIMITS.downloadsAVersion} downloads`]) assert.ok(script.includes(phrase), phrase);
});

test('page: it has words for everything the worker can answer, and asks for the file the worker has', () => {
  const script = read('system/unlocked/unlocked.js'), say = script.slice(script.indexOf('const SAY = {'), script.indexOf('const h1 = '));
  for (const state of ['open', 'email', 'pending', 'unpaid', 'refunded']) assert.match(say, new RegExp(`^    ${state}: `, 'm'), state);
  for (const { name } of FILES) assert.ok(script.includes(`link({ name: '${name}' })`) && script.includes(`'${name}': '`), name);
});

test('page: nobody finds it by searching, nothing on it reports a visit, and everything it uses is ours and there', () => {
  const html = read('system/unlocked/index.html'), css = read('system/unlocked/unlocked.css'), script = read('system/unlocked/unlocked.js');
  assert.match(html, /<meta name="robots" content="noindex, nofollow, noarchive">/);
  assert.match(html, /<meta name="referrer" content="no-referrer">/);
  assert.ok(!/system\/unlocked/.test(read('sitemap.xml')), 'the site map');
  assert.ok(!/\/f\.js"|unsafe-inline|unsafe-eval/.test(html));
  // Its content policy stops anything written into the page itself, so there must be none.
  assert.ok(!/<style|<script(?![^>]* src=)|\sstyle="|\son[a-z]+="/.test(html));
  const here = (address, from) => { const url = new URL(address, new URL(from, site)); assert.equal(url.protocol, 'file:', address); assert.ok(existsSync(url), `${from} uses ${address}, which isn't there`); return url; };
  // Only what's in its own folder is sure to go live with it: the sales page's pictures come and go with the sales page.
  const own = (address, from) => { const path = here(address, from).href.slice(site.href.length), shared = /^system\/(films|buy)\.js$/.test(path) && read('system/index.html').includes(path.slice(7)); assert.ok(shared || !/^system\/(?!unlocked\/)/.test(path), `${from} borrows ${path}, which goes live only while the sales page uses it`); };
  const page = 'system/unlocked/index.html', root = (address) => (address.startsWith('/') ? new URL('.' + address, site).href : address);
  for (const [, address] of html.matchAll(/<(?:script|img|link)\b[^>]*\s(?:src|href)="([^"]+)"/g)) own(root(address), page);
  for (const [, address] of css.matchAll(/url\(([^)]+)\)/g)) own(root(address), 'system/unlocked/unlocked.css');
  const films = [...[...html.matchAll(/data-films="([^"]+)"/g)].flatMap((m) => m[1].split(' ')), ...[...script.matchAll(/film\('([^']+)'\)/g)].map((m) => m[1]), ...[...script.matchAll(/\['(styles-[\w-]+)'/g)].map((m) => 'media/' + m[1])];
  assert.ok(films.length >= 11, `only ${films.length} films found`);
  for (const film of films) { own(film + '.mp4', page); own(film.replace(/-s$/, '') + '.webp', page); }
  // Links to our own pages lead somewhere that exists.
  for (const [, address] of (html + script).matchAll(/<a\b[^>]*\shref="(\/[^"#]*)/g)) here(root(address === '/' ? '/index.html' : address), page);
});

test('page: plain words, with no dashes and none of the banned ones', () => {
  const script = read('system/unlocked/unlocked.js'), said = [words(read('system/unlocked/index.html')), read('system/unlocked/paste.txt'), ...[...(script + read('system/buy.js')).matchAll(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|`[^`]*`/g)].map((m) => m[0])].join('\n');
  assert.deepEqual(said.match(/[\u2013\u2014]|\b(?:simply|seamless(?:ly)?|powerful|leverage|effortless(?:ly)?|unlock your|game.?changer)\b/gi), null);
});


// ---- the guide --------------------------------------------------------------------------------------------------------------
test('guide: every command in SYSTEM-SHOP.md works as written, does what it says, and never touches the kit', async (t) => {
  const clock = clockOf(t), s = shop({ live: true }), guide = read('worker/SYSTEM-SHOP.md');
  const commands = [...guide.matchAll(/^cd ~\/projects\/theaotp-site-wt\/content-system\/worker && npx wrangler d1 execute aotp-funnel --remote --command "([^"$`!\\\n]+)"$/gm)].map((m) => m[1]);
  assert.equal(commands.length, guide.match(/--remote/g).length, 'each one stands alone, with nothing in it a terminal would change');
  const run = (part, ref = '') => { const [command, ...more] = commands.filter((c) => c.includes(part)); assert.ok(command && !more.length, part); return s.env.DB.rows(command.replaceAll('AOTP-XXXXXXXX', ref)); };

  const mine = await bought(s, [SYSTEM, KIT], 'sam@example.com'), me = mine.get(SYSTEM), theirs = rowOf(s, KIT);
  s.env.DB.raw.prepare('UPDATE kit_purchases SET src = ? WHERE session = ?').run('sys-3f9a', me.id);
  const other = await s.buyer({ email: 'jo@example.com' });
  await s.event(s.stripe.refund(other.id));

  assert.deepEqual(run('SELECT ref, email', me.page.ref).map((row) => [row.email, row.product, row.refunded_at]), [['sam@example.com', PRODUCT.id, null]]);
  assert.deepEqual(run('AS day'), [{ day: '2026-12-22', sold: 2, refunded: 1, usd: 59 }], 'the kit sold one too, and it isn\'t counted');
  assert.deepEqual(run('AS reel').toSorted((a, b) => a.usd - b.usd), [{ reel: 'no code', sold: 1, refunded: 1, usd: 0 }, { reel: 'sys-3f9a', sold: 1, refunded: 0, usd: 59 }]);

  const [{ address }] = run('AS address', me.page.ref), link = new URL(address);
  assert.equal(link.origin + link.pathname, ORIGIN + '/system/unlocked/');
  assert.equal((await s.browser().unlock(link.searchParams.get('s'))).ref, me.page.ref, 'opens the first browser that uses it');
  assert.equal((await s.browser().unlock(link.searchParams.get('s'))).state, 'email', 'and no other');

  assert.deepEqual(run('SET email', me.page.ref), [{ ref: me.page.ref, email: 'right@example.com' }]);
  assert.equal((await s.browser().letIn(clock, 'right@example.com')).ref, me.page.ref);

  for (let i = 0; i < LIMITS.downloadsADay; i++) assert.equal((await me.get()).status, 200);
  assert.equal((await me.link()).status, 429);
  assert.deepEqual(run('SET day_downloads', me.page.ref), [{ ref: me.page.ref, downloads: LIMITS.downloadsADay }]);
  assert.equal((await me.link()).status, 200);

  for (const change of ['AS address', 'SET email', 'SET day_downloads']) assert.deepEqual(run(change, theirs.ref), [], change);
  assert.deepEqual(rowOf(s, KIT), theirs);
});

test('guide: what it says about the price, the limits, the keys and the shut shop is what the code does', () => {
  const guide = read('worker/SYSTEM-SHOP.md'), code = read('worker/system.js'), launch = read('worker/launch-system.sh');
  for (const phrase of [`US$${PRODUCT.cents / 100},`, `(${LIMITS.downloadsADay} a day, ${LIMITS.downloadsAVersion} for each version)`, '"The checkout isn\'t open yet. Please check back soon."', `"${PRODUCT.name}"`]) assert.ok(guide.includes(phrase), phrase);
  assert.ok(read('system/buy.js').includes("The checkout isn't open yet. Please check back soon."));
  for (const [, name] of guide.matchAll(/secret delete (\w+)/g)) assert.ok(code.includes('env.' + name) && launch.includes('key ' + name), name);
  for (const [, name] of guide.matchAll(/--var (\w+):/g)) assert.ok(code.includes('env.' + name) || read('worker/kit.js').includes('env.' + name), name);
  assert.equal(guide.match(/[\u2013\u2014]/g), null);
});
