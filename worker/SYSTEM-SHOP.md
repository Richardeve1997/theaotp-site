# The content system's shop

For Rich. It sells the content system on theaotp.com for US$59, through the same Stripe account, emails and records as the motion kit. The two never mix: a code for one doesn't open the other, and refunding one leaves the other open.

## What's there

- https://theaotp.com/system/ sells it. The button opens Stripe's payment page.
- https://theaotp.com/system/unlocked/ opens by itself once they've paid. It has one message to copy and send to Claude Code or Codex, with their download link already in it, and the download itself.
- An email tells them where that page is. To open it in another browser they type the email they paid with, and a 6-digit code goes there.

The rules for who gets in are the kit's. They're in `STRIPE.md`, under "Who gets in".

Buyers who need help write to your own email address, the same one as for the kit. It's on the pages, and a reply to any of the emails lands there. `STRIPE.md` says how to move it to another one, under "The address buyers write to".

## The one step

Run this in the Terminal app:

```bash
bash ~/content-intelligence/products/content-system/open.sh
```

1. It puts the page on theaotp.com, after you type YES.
2. You buy the system with pretend money, to check that everything works.
3. It asks for the real keys. You type SELL before the last one, because the content system is on sale from the moment that key goes in.

Stop whenever you like: the same command carries on from there. How many keys it asks for depends on the motion kit:

| The motion kit | What you're asked for |
|---|---|
| is on sale | One key: a webhook secret from Stripe. There's no pretend purchase, because that would close the kit's shop. |
| hasn't been started | Five keys and a look at two Stripe settings. One key comes from Resend, two from Stripe's sandbox for the pretend purchase, and the last two are Stripe's real ones. The kit then only needs one key of its own. |
| is halfway through its launch | Whatever the pretend purchase still needs. Then it stops and gives you the command that finishes the kit. |

It tells you where to click for each key. You paste them into Cloudflare's own prompt, which hides them. Never paste one in a chat or a file, because everything in this repo is public.

Until the last key is in, the button says "The checkout isn't open yet. Please check back soon." and nobody can be charged.

Then buy it once with your own card and check the page opens. Refund yourself in Stripe and reload the page. It should say "Refunded." If it doesn't, the webhook secret is the wrong one, so do what's under "Stop selling it" and run the command again. Stripe keeps its fee on a refund.

## Refund someone

1. Open [Payments](https://dashboard.stripe.com/payments) in Stripe and search for their email. The payment says "AOTP Content System".
2. Open it, press Refund, and refund the whole amount.

Their page and downloads close as soon as Stripe passes it on. If you refund only part of it, they stay open.

If all they gave you is an order number, this finds their email. Put their number in place of the one here.

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "SELECT ref, email, product, paid_at, refunded_at FROM kit_purchases WHERE ref = 'AOTP-XXXXXXXX'"
```

## See the sales

By day, with the refunds taken off:

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "SELECT substr(paid_at,1,10) AS day, COUNT(*) AS sold, SUM(refunded_at IS NOT NULL) AS refunded, SUM(CASE WHEN refunded_at IS NULL THEN amount ELSE 0 END)/100.0 AS usd FROM kit_purchases WHERE live = 1 AND product = 'aotp-content-system' GROUP BY 1 ORDER BY 1 DESC"
```

By Reel, named by the code in that Reel's link:

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "SELECT COALESCE(src, 'no code') AS reel, COUNT(*) AS sold, SUM(refunded_at IS NOT NULL) AS refunded, SUM(CASE WHEN refunded_at IS NULL THEN amount ELSE 0 END)/100.0 AS usd FROM kit_purchases WHERE live = 1 AND product = 'aotp-content-system' GROUP BY 1 ORDER BY 2 DESC"
```

Days are in UTC, so a day starts mid-morning in eastern Australia. The amounts are before Stripe's fees.

## Stop selling it

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler secret delete SYSTEM_STRIPE_WEBHOOK_LIVE
```

Type y when it asks. The kit stays on sale, and everyone who bought the content system keeps their page and downloads.

To open it again, run the command under "The one step". It asks for that secret once more, and you already have the webhook in Stripe, so open that one and press "Reveal secret".

While it's off, the shop doesn't hear about refunds. If it's back within three days, Stripe tells it by itself. After that, open the webhook in Stripe, find the refund and resend it, or their page stays open.

## If a buyer is stuck

Put their order number in place of the one here. It's in their email and starts `AOTP-`.

If the codes aren't reaching them, this makes an address that opens their page once, in the first browser that uses it. Send it to them privately.

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET opened_at = NULL, browser = NULL WHERE product = 'aotp-content-system' AND ref = 'AOTP-XXXXXXXX' RETURNING 'https://theaotp.com/system/unlocked/?s=' || session AS address"
```

If they typed the wrong email when they paid, this changes it. Ask for something only the buyer would know first, like the last four digits of the card, and check it in Stripe.

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET email = 'right@example.com' WHERE product = 'aotp-content-system' AND ref = 'AOTP-XXXXXXXX' RETURNING ref, email"
```

If they've used up their downloads (10 a day, 20 for each version), this starts the count again.

```bash
cd ~/projects/theaotp-site-wt/content-system/worker && npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET day_downloads = 0, version_downloads = 0 WHERE product = 'aotp-content-system' AND ref = 'AOTP-XXXXXXXX' RETURNING ref, downloads"
```

## Later

For a new version, ask Claude to build the zip and change `VERSION` in `system.js`. Then run this. It shows you what's going up and waits for your YES, then publishes it, uploads the zip and puts the new code live. It won't ask for a key.

```bash
bash ~/content-intelligence/products/content-system/open.sh
```

Everyone who bought gets the new version from the same page. The tests read the version from `system.js`, so changing it there is enough.

Resend is free for 100 emails a day, and a sale sends about two, so that's around 50 sales a day across the kit and the content system. When the emails run out, both checkouts shut until they can be sent again. Before a big push, move to Resend's Pro plan, US$20 a month.

## For whoever changes the code

None of this needs a key or goes online. The last one buys the system at laptop and phone size, in Chrome and then in the engine Safari uses, and takes a picture of each step. Safari copies to the real clipboard, so that part waits until nobody has touched the Mac for a minute, and puts back what was there.

```bash
node --test system.test.mjs worker.test.mjs
python3 launch-system.test.py
~/content-intelligence/.venv/bin/python system-sale.test.py --pictures /tmp/sale
```

Add `--zip ~/content-intelligence/products/content-system/dist` to the last one to sell the real download. Without it, it sells a small stand-in.

`open.sh` has tests of its own beside it, in `tests/test_open.py`. They run `launch-system.sh` too and wait for some of its sentences, so run them after changing what it says.

To click through it yourself, make a local table and bucket once:

```bash
npx wrangler d1 execute aotp-funnel --local --file=schema.sql
node upload-system.mjs ~/content-intelligence/products/content-system/dist --local
```

Then run these three, each in its own window:

```bash
node system-fake.mjs
```

```bash
npx wrangler dev --local --port 8787 --var STRIPE_SECRET_KEY:sk_test_fake --var STRIPE_WEBHOOK_SECRET:whsec_fake --var SYSTEM_STRIPE_WEBHOOK_TEST:whsec_fake_system --var STRIPE_API:http://localhost:8791 --var RESEND_API_KEY:re_fake --var RESEND_API:http://localhost:8791
```

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory ..
```

On http://localhost:8000/system/ type `localStorage.aotp_local_api = '8787'` in the browser's console, once, so the page talks to the local worker. The emails turn up at http://localhost:8791/inbox. Before the pretend purchase, take that setting off again with `localStorage.removeItem('aotp_local_api')`.
