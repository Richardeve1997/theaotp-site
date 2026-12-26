// The whole check-in on this computer, with nothing real behind it: node feedback-local.mjs, then http://localhost:8395
//   /              both emails as a buyer gets them. Press a star and carry on
//   /email/kit     one email on its own, the way a mail app draws it. /email/system is the other
//   /inbox         what Rich gets back
// The worker is the real one, on a SQLite database in memory with two pretend sales in it. Resend is stripe-fake.mjs, so no email leaves this Mac.
import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.js';
import { PRODUCTS } from './feedback.js';
import { fakeMail } from './stripe-fake.mjs';

const PORT = Number(process.env.PORT || 8395), SITE = fileURLToPath(new URL('..', import.meta.url));
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2' };
const db = new DatabaseSync(':memory:');
db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
const DB = { prepare: (sql) => ({ bind: (...values) => ({ run: async () => { db.prepare(sql).run(...values); }, first: async () => db.prepare(sql).get(...values) ?? null, all: async () => ({ results: db.prepare(sql).all(...values) }) }) }) };
const mail = fakeMail(), RICH = 'rich@example.com';
globalThis.fetch = mail.fetch;
const env = { DB, STRIPE_SECRET_KEY: 'rk_live_fake', RESEND_API_KEY: 're_fake', KIT_MAIL_FROM: 'kit@mail.theaotp.com', NOTIFY_TO: RICH };
const later = [];
const run = { waitUntil: (p) => later.push(p) };

const week = new Date(Date.now() - 7 * 864e5 - 6e4).toISOString();
Object.keys(PRODUCTS).forEach((product, i) => db.prepare(`INSERT INTO kit_purchases (session, product, ref, email, amount, currency, live, paid_at) VALUES (?, ?, ?, ?, 4900, 'usd', 1, ?)`)
  .run(`cs_live_pretend${i}`, product, ['AOTP-7K3MQ2XD', 'AOTP-4WZ9H6TN'][i] || `AOTP-0000000${i}`, `buyer${i}@example.com`, week));
db.prepare('INSERT INTO kit_feedback_switch (id, on_at) VALUES (1, ?)').run(week);
await worker.scheduled({}, env, run);
await Promise.all(later);

const here = (text) => text.replaceAll('https://theaotp.com/feedback/', '/feedback/');
const asked = (word) => mail.sent.find((m) => m.to !== RICH && m.subject.includes(word === 'kit' ? 'motion kit' : 'content system'));
const plain = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const page = (title, body) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${title}</title>
<style>body{margin:0;background:#EFEBE7;font:16px/1.5 -apple-system,system-ui,sans-serif;color:#08070B;padding:28px 20px}main{max-width:1180px;margin:auto}h1{font-weight:500;font-size:26px;margin:0 0 4px}.two{display:grid;grid-template-columns:repeat(auto-fit,minmax(340px,1fr));gap:24px;margin-top:22px}
.mail{background:#fff;border-radius:16px;overflow:hidden}.top{padding:18px 20px;border-bottom:1px solid #e3e3e8}.top b{display:block;font-size:19px;font-weight:600}.top span{color:#5c5b60;font-size:14px}iframe{display:block;width:100%;height:690px;border:0}pre{white-space:pre-wrap;font:inherit;margin:0;padding:20px}a{color:#034C7C}</style><main>${body}</main></html>`;
const top = (m, to) => `<div class="top"><b>${plain(m.subject)}</b><span>${plain(m.from.replace(/ <.*/, ''))} to ${to}</span></div>`;

createServer(async (req, res) => {
  const url = new URL(req.url, `http://localhost:${PORT}`), out = (status, type, body) => res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store' }).end(body);
  let body = ''; for await (const part of req) body += part;
  if (req.method === 'POST') {
    const answer = await worker.fetch(new Request('https://gate.test' + url.pathname, { method: 'POST', headers: { Origin: 'http://localhost:5200' }, body }), env, run);
    await Promise.all(later);
    return out(answer.status, 'application/json', await answer.text());
  }
  if (url.pathname.startsWith('/email/')) {
    const m = asked(url.pathname.slice(7));
    return out(200, TYPES['.html'], here(m.html).replace('<body', `<base target="_top"><script>localStorage.setItem('aotp_local_api','${PORT}')</script><body`));
  }
  if (url.pathname === '/')
    return out(200, TYPES['.html'], page('The check-in email', `<h1>A week after somebody buys</h1><p>Press a star in either one. What you'd get back is in <a href="/inbox">your inbox</a>.</p><div class="two">${['kit', 'system'].map((word) => `<div class="mail">${top(asked(word), 'the buyer')}<iframe src="/email/${word}" title="The email"></iframe></div>`).join('')}</div>`));
  if (url.pathname === '/inbox') {
    const got = mail.sent.filter((m) => m.to === RICH).toReversed();
    return out(200, TYPES['.html'], page('Your inbox', `<h1>Your inbox</h1><p>${got.length ? 'One for each answer. Your reply goes to the buyer.' : 'Nothing yet.'} <a href="/">Back to the emails</a></p><div class="two">${got.map((m) => `<div class="mail">${top(m, 'you')}<pre>${plain(m.text)}</pre></div>`).join('')}</div>`));
  }
  if (url.pathname === '/sent.json') return out(200, 'application/json', JSON.stringify(mail.sent));
  try {
    const file = join(SITE, normalize(url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname));
    out(200, TYPES[extname(file)] || 'application/octet-stream', readFileSync(file));
  } catch { out(404, 'text/plain', 'not here'); }
}).listen(PORT, 'localhost', () => console.log(`Both emails: http://localhost:${PORT}`));
