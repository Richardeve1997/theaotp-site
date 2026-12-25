// The stand-in for Stripe and the mail, for trying the content system's shop and the motion kit's in a browser on this computer.
//   node system-fake.mjs   (what to run beside it is at the bottom of SYSTEM-SHOP.md). Emails land at http://localhost:8791/inbox
// The pretend Stripe and Resend are stripe-fake.mjs's own. This one differs in what the real Stripe does with two products: every event
// goes to both shops, each signed with that shop's own secret, and the payment page names what's being bought.
import { createServer } from 'node:http';
import { fakeMail, fakeStripe, sign } from './stripe-fake.mjs';

const PORT = Number(process.env.PORT || 8791);
const WORKER = process.env.WORKER || 'http://localhost:8787';
const HOOKS = { '/kit/stripe': 'whsec_fake', '/system/stripe': 'whsec_fake_system' };
const NAMES = { 'aotp-motion-kit': 'AOTP Motion Kit', 'aotp-content-system': 'AOTP Content System' };
const base = `http://localhost:${PORT}`;
const stripe = fakeStripe({ base }), mail = fakeMail();

async function tell(payload) {
  if (process.env.WEBHOOKS === 'off') return;
  const said = await Promise.all(Object.entries(HOOKS).map(async ([path, secret]) => {
    const headers = { 'Content-Type': 'application/json', 'Stripe-Signature': sign(payload, secret) };
    return `${path} ${await fetch(WORKER + path, { method: 'POST', headers, body: payload }).then((res) => res.status, String)}`;
  }));
  console.log(JSON.parse(payload).type, said.join(', '));
}

const page = (body) => `<!doctype html><meta name="viewport" content="width=device-width"><title>Pretend Stripe</title><style>body{font:18px/1.5 system-ui;max-width:26em;margin:15vh auto;padding:0 20px}h1,h2{font-weight:500}input,button{font:inherit;padding:8px 20px;box-sizing:border-box}input{width:100%}pre{white-space:pre-wrap;font:inherit}</style><h1>Pretend Stripe</h1>${body}`;

createServer(async (req, res) => {
  let body = ''; for await (const part of req) body += part;
  const url = new URL(req.url, base), [, what, id] = url.pathname.split('/'), sale = stripe.sessions.get(id);
  const html = (text) => res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page(text));
  const json = ({ status, body: answer }) => res.writeHead(status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer));

  if (url.pathname.startsWith('/v1/')) return json(stripe.api(req.method, req.url, req.headers, body));
  if (url.pathname === '/emails') return json(mail.api(req.method, url.pathname, req.headers, body));
  if (url.pathname === '/inbox') {
    // ?refuse=429 daily_quota_exceeded makes the mail say no, and ?refuse= stops that
    if (url.searchParams.has('refuse')) mail.state.refuse = url.searchParams.get('refuse') ? url.searchParams.get('refuse').split(' ') : null;
    if (url.searchParams.has('json')) return json({ status: 200, body: mail.sent });
    return html(mail.sent.toReversed().map((m) => `<h2>${m.subject}</h2><p>To ${m.to}</p><pre>${m.text}</pre>`).join('<hr>') || '<p>No emails yet.</p>');
  }
  if (!sale) return res.writeHead(404).end('no such session');

  const name = NAMES[sale.metadata.product] || sale.metadata.product;
  if (what === 'pay' && req.method === 'GET')
    return html(`<p>${name}, ${(sale.amount / 100).toFixed(2)} ${sale.currency.toUpperCase()}</p><form method="post"><p><input name="email" type="email" value="buyer@example.com"></p><button id="pay">Pay</button> <button id="slow" name="slow" value="1">Pay by slow bank transfer</button> <p><a id="back" href="${sale.cancel_url}">Go back</a></p></form>`);
  if (what === 'pay') {
    const form = new URLSearchParams(body);
    await tell(stripe.pay(id, { email: form.get('email') || undefined, slow: form.has('slow') }));
    return res.writeHead(303, { Location: sale.success_url.replace('{CHECKOUT_SESSION_ID}', id) }).end();
  }
  if (what === 'refund') { await tell(stripe.refund(id)); return html(`<p>${name}: refunded.</p>`); }
  if (what === 'land') { await tell(stripe.land(id)); return html(`<p>${name}: the transfer landed.</p>`); }
  return res.writeHead(404).end();
}).listen(PORT, () => console.log(`Pretend Stripe on ${base}, telling both shops at ${WORKER}. Emails at ${base}/inbox`));
