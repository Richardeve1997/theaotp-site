// Small stand-ins for the parts of Stripe and Resend that kit.js uses, so a whole sale can be tested with no keys and no network.
//   In tests:     fakeStripe() and fakeMail(), whose fetch answers for api.stripe.com and api.resend.com and nothing else
//   In a browser: node stripe-fake.mjs   (what to run beside it is at the bottom of STRIPE.md). Emails land at http://localhost:8791/inbox
// Shapes copied from docs.stripe.com, API version 2026-12-16.endive, and resend.com/docs. Stripe's refuses parameters it doesn't know, as the real one does.
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

const KNOWN = [
  'mode', 'success_url', 'cancel_url', 'line_items[0][quantity]', 'line_items[0][price_data][currency]', 'line_items[0][price_data][unit_amount]',
  'line_items[0][price_data][product_data][name]', 'line_items[0][price_data][product_data][description]', 'line_items[0][price_data][product_data][tax_code]',
  'metadata[product]', 'metadata[cents]', 'metadata[browser]', 'metadata[src]', 'payment_intent_data[description]', 'payment_intent_data[metadata][product]',
  'adaptive_pricing[enabled]', 'custom_text[submit][message]', 'managed_payments[enabled]',
];
const letters = (n) => { let out = ''; while (out.length < n) out += randomBytes(64).toString('base64').replace(/[^A-Za-z0-9]/g, ''); return out.slice(0, n); };
const fail = (status, message, code) => ({ status, body: { error: { type: 'invalid_request_error', message, ...(code ? { code } : {}) } } });

export const sign = (payload, secret, t = Math.floor(Date.now() / 1000)) =>
  `t=${t},v1=${createHmac('sha256', secret).update(`${t}.${payload}`).digest('hex')}`;

export function fakeStripe({ key = 'sk_test_fake', base = 'https://checkout.stripe.test', live = false } = {}) {
  const sessions = new Map();
  const calls = [];
  const state = { down: false };

  function api(method, path, headers, body) {
    const url = new URL(path, 'https://api.stripe.com');
    calls.push({ method, path, version: headers['stripe-version'], body });
    if (state.down) return { status: 500, body: { error: { type: 'api_error', message: 'down' } } };
    if (headers.authorization !== `Bearer ${key}`) return fail(401, 'Invalid API Key provided');
    if (method === 'POST' && url.pathname === '/v1/checkout/sessions') {
      const form = new URLSearchParams(body);
      for (const name of form.keys()) if (!KNOWN.includes(name)) return fail(400, `Received unknown parameter: ${name}`, 'parameter_unknown');
      if (form.get('managed_payments[enabled]') === 'true')
        for (const name of ['adaptive_pricing[enabled]', 'custom_text[submit][message]']) if (form.has(name)) return fail(400, `You cannot use ${name} with Managed Payments`);
      return { status: 200, body: view(add({
        amount: Number(form.get('line_items[0][price_data][unit_amount]')) * Number(form.get('line_items[0][quantity]')),
        currency: form.get('line_items[0][price_data][currency]'), mode: form.get('mode'),
        success_url: form.get('success_url'), cancel_url: form.get('cancel_url'),
        metadata: Object.fromEntries([...form].flatMap(([name, value]) => { const [, field] = name.match(/^metadata\[(\w+)\]$/) || []; return field ? [[field, value]] : []; })),
      })) };
    }
    const one = method === 'GET' && url.pathname.match(/^\/v1\/checkout\/sessions\/([^/]+)$/);
    if (one) {
      const session = sessions.get(one[1]);
      return session ? { status: 200, body: view(session, url.searchParams.getAll('expand[]')) } : fail(404, `No such checkout.session: ${one[1]}`, 'resource_missing');
    }
    return fail(404, `Unrecognized request URL (${method}: ${url.pathname})`);
  }

  function add({ amount, currency = 'usd', mode = 'payment', metadata = {}, success_url = '', cancel_url = '' }) {
    const id = `cs_${live ? 'live' : 'test'}_a1${letters(56)}`;
    const session = { id, amount, currency, mode, metadata, success_url, cancel_url, created: Math.floor(Date.now() / 1000), intent: null };
    sessions.set(id, session);
    return session;
  }

  const charge = (s) => ({ id: s.charge, object: 'charge', amount: s.amount, amount_refunded: s.refunded || 0, currency: s.currency, created: s.paidAt,
    payment_intent: s.intent, refunded: (s.refunded || 0) >= s.amount, livemode: live });
  function view(s, expand = []) {
    const deep = expand.includes('payment_intent.latest_charge');
    return {
      id: s.id, object: 'checkout.session', amount_subtotal: s.amount, amount_total: s.amount + (s.tax || 0), currency: s.currency, mode: s.mode, metadata: s.metadata,
      created: s.created, livemode: live, customer_email: null, customer_details: s.email ? { email: s.email, name: 'Test Buyer' } : null,
      payment_status: s.paid ? 'paid' : 'unpaid', status: s.intent ? 'complete' : 'open', success_url: s.success_url, cancel_url: s.cancel_url,
      payment_intent: !s.intent ? null : !deep ? s.intent
        : { id: s.intent, object: 'payment_intent', status: s.paid ? 'succeeded' : s.failed ? 'requires_payment_method' : 'processing', latest_charge: charge(s) },
      url: s.intent ? null : `${base}/pay/${s.id}`,
    };
  }

  const event = (type, object) => JSON.stringify({ id: `evt_${letters(24)}`, object: 'event', type, livemode: live, created: Math.floor(Date.now() / 1000), data: { object } });
  return {
    sessions, calls, state, api, add, view,
    // The buyer finishes the checkout. slow: a bank payment that hasn't landed yet.
    pay(id, { email = 'buyer@example.com', slow = false, tax = 0 } = {}) {
      const s = sessions.get(id);
      Object.assign(s, { email, tax, intent: `pi_${letters(24)}`, charge: `ch_${letters(24)}`, paid: !slow, paidAt: Math.floor(Date.now() / 1000) });
      return event('checkout.session.completed', view(s));
    },
    land(id) { const s = sessions.get(id); s.paid = true; return event('checkout.session.async_payment_succeeded', view(s)); },
    bounce(id) { sessions.get(id).failed = true; },
    refund(id, cents) { const s = sessions.get(id); s.refunded = cents ?? s.amount; return event('charge.refunded', charge(s)); },
    refundFails(id) { const s = sessions.get(id); s.refunded = 0; return event('refund.failed', { id: `re_${letters(24)}`, object: 'refund', payment_intent: s.intent, status: 'failed' }); },
    fetch: async (url, init = {}) => {
      const target = new URL(String(url));
      if (target.origin !== 'https://api.stripe.com') throw new Error(`called out to ${target.origin}`);
      const headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
      const { status, body } = api(init.method || 'GET', target.pathname + target.search, headers, init.body);
      return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    },
  };
}

// Resend's POST /emails. `state.refuse = [status, name]` makes it say no. `sent` is what people would have got; Resend's own test address is left out.
export function fakeMail({ key = 're_fake' } = {}) {
  const sent = [], calls = [], state = { refuse: null };
  function api(method, path, headers, body) {
    calls.push({ method, path, headers, body });
    if (!headers['user-agent']) return { status: 403, body: { statusCode: 403, name: 'forbidden', message: 'error code: 1010' } };
    if (headers.authorization !== `Bearer ${key}`) return { status: 401, body: { statusCode: 401, name: 'validation_error', message: 'API key is invalid' } };
    if (state.refuse) return { status: state.refuse[0], body: { statusCode: state.refuse[0], name: state.refuse[1], message: `No: ${body}` } };
    if (method !== 'POST' || path !== '/emails') return { status: 404, body: { statusCode: 404, name: 'not_found' } };
    const message = JSON.parse(body);
    for (const field of ['from', 'to', 'subject', 'text']) if (!message[field] || !message[field].length) return { status: 422, body: { statusCode: 422, name: 'missing_required_field', message: field } };
    if (message.to[0] !== 'delivered@resend.dev') sent.push({ ...message, to: message.to[0], at: new Date().toISOString() });
    return { status: 200, body: { id: letters(24) } };
  }
  return {
    sent, calls, state, api,
    code: () => ((sent.findLast((m) => / is your motion kit code$/.test(m.subject)) || {}).subject || '').slice(0, 6),
    fetch: async (url, init = {}) => {
      const target = new URL(String(url)), headers = Object.fromEntries(Object.entries(init.headers || {}).map(([k, v]) => [k.toLowerCase(), v]));
      if (target.origin !== 'https://api.resend.com') throw new Error(`called out to ${target.origin}`);
      const { status, body } = api(init.method || 'GET', target.pathname, headers, init.body);
      return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    },
  };
}

// Run on its own: Stripe's API, its payment page and its webhooks, and an inbox for the emails, on this computer.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const PORT = Number(process.env.PORT || 8791);
  const WORKER = process.env.WORKER || 'http://localhost:8787';
  const SECRET = 'whsec_fake';
  const base = `http://localhost:${PORT}`;
  const stripe = fakeStripe({ base }), mail = fakeMail();
  const hook = async (payload) => {
    const res = await fetch(`${WORKER}/kit/stripe`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Stripe-Signature': sign(payload, SECRET) }, body: payload }).catch((err) => ({ status: String(err) }));
    console.log('webhook', JSON.parse(payload).type, res.status);
  };
  const page = (body) => `<!doctype html><meta name="viewport" content="width=device-width"><title>Pretend Stripe</title><body style="font:18px/1.5 system-ui;max-width:26em;margin:15vh auto;padding:0 20px"><h1 style="font-weight:500">Pretend Stripe</h1>${body}`;
  createServer(async (req, res) => {
    let body = ''; for await (const part of req) body += part;
    const url = new URL(req.url, base);
    const html = (text) => res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page(text));
    const go = (to) => res.writeHead(303, { Location: to }).end();
    if (url.pathname.startsWith('/v1/')) {
      const answer = stripe.api(req.method, req.url, req.headers, body);
      return res.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer.body));
    }
    if (url.pathname === '/emails') {
      const answer = mail.api(req.method, url.pathname, req.headers, body);
      return res.writeHead(answer.status, { 'Content-Type': 'application/json' }).end(JSON.stringify(answer.body));
    }
    if (url.pathname === '/inbox') {
      if (url.searchParams.has('refuse')) mail.state.refuse = url.searchParams.get('refuse') ? url.searchParams.get('refuse').split(' ') : null;  // ?refuse=429 daily_quota_exceeded, and ?refuse= to stop
      if (url.searchParams.has('json')) return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(mail.sent));
      return html(mail.sent.toReversed().map((m) => `<h2 style="font-weight:500">${m.subject}</h2><p>To ${m.to}</p><pre style="white-space:pre-wrap;font:inherit">${m.text}</pre>`).join('<hr>') || '<p>No emails yet.</p>');
    }
    const [, what, id] = url.pathname.split('/');
    const s = stripe.sessions.get(id);
    if (!s) return res.writeHead(404).end('no such session');
    if (what === 'pay' && req.method === 'GET')
      return html(`<p>AOTP Motion Kit, ${(s.amount / 100).toFixed(2)} ${s.currency.toUpperCase()}</p><form method="post"><p><input name="email" type="email" value="buyer@example.com" style="font:inherit;padding:8px;width:100%"></p><button id="pay" style="font:inherit;padding:8px 20px">Pay</button> <button id="slow" name="slow" value="1" style="font:inherit;padding:8px 20px">Pay by slow bank transfer</button> <a id="back" href="${s.cancel_url}">Go back</a></form>`);
    const form = new URLSearchParams(body);
    if (what === 'pay') {
      const payload = stripe.pay(id, { email: form.get('email') || undefined, slow: form.has('slow') });
      if (process.env.WEBHOOKS !== 'off') await hook(payload);
      return go(s.success_url.replace('{CHECKOUT_SESSION_ID}', id));
    }
    if (what === 'refund') { await hook(stripe.refund(id)); return html('<p>Refunded.</p>'); }
    if (what === 'land') { await hook(stripe.land(id)); return html('<p>The transfer landed.</p>'); }
    return res.writeHead(404).end();
  }).listen(PORT, () => console.log(`Pretend Stripe on ${base}, telling ${WORKER}. Emails at ${base}/inbox`));
}
