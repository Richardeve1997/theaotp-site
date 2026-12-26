# Turning on the motion kit checkout

For Rich. Two commands, in the Terminal app. Each one does everything that needs no decision, tells you what to click in Resend and Stripe, and waits while you do it. Stop whenever you like: the same command carries on, and skips what's done.

**1. With pretend money**

```bash
bash ~/projects/theaotp-site-wt/reel-kit/worker/launch.sh test
```

It asks you for:

- Allow, in your browser, if you're not signed in to Cloudflare.
- Three keys: one from [Resend](https://resend.com), which emails the codes, and two from a Stripe sandbox.
- A test purchase on your Mac, with the card it gives you, and a refund.

**2. With real money, the same day**

```bash
bash ~/projects/theaotp-site-wt/reel-kit/worker/launch.sh live
```

It asks you for:

- Two settings in Stripe: what buyers see on their receipts, and the receipt emails.
- Two keys from the live side of Stripe. Before the last one you type SELL, because the kit is on sale from the moment it goes in.
- One real purchase with your own card, and a refund. Stripe keeps its fee.

You paste each key into Cloudflare's own prompt, which hides it. Never paste one in a chat or a file, because everything in this repo is public.

Until the second one finishes, the button on theaotp.com says "The checkout isn't open yet." and nobody can be charged. Do it the same day as the first, because while the sandbox keys are in, someone who knows what they're doing could fake a localhost page and get the zips with the test card. Test purchases stop working when the live key goes in.

If the content system went on sale first, skip the first command. Both are sold on the same Stripe key, so a pretend purchase would close that shop, and the script stops if you try. The second one then only asks for the kit's own webhook secret.

The script stops with a sentence if something isn't ready: a zip is missing, the zips are another version, the kit branch is behind `origin/main`, or the kit's page isn't on theaotp.com yet.

## The address buyers write to

The kit's pages and emails give your own address, richardeve97@gmail.com, and a reply to any of the emails lands there. Put the same one in Stripe's public details.

To move it to something like `help@theaotp.com` later, Cloudflare forwards email for free. In the [Cloudflare dashboard](https://dash.cloudflare.com):

1. Go to Compute, then Email Service, then Email Routing. Press "Onboard Domain" and choose theaotp.com.
2. Under "Destination Addresses", add your own inbox. Open the email Cloudflare sends there and press "Verify email address".
3. Choose theaotp.com, open "Routing Rules" and press "Create routing rule". Type `help` as the pattern, choose "Send to an email", and pick your inbox.

Send it a test from a different account. Once it arrives, put it in Stripe's public details and ask Claude to change it on the pages, in the emails and in the kit. It doesn't touch `mail.theaotp.com`, the address the codes come from.

## The same thing by hand

What the script does, one command at a time, in case you ever need a single step.

### Part 1: with pretend money

1. Go to the worker's folder. Run everything below from here.

   ```bash
   cd ~/projects/theaotp-site-wt/reel-kit/worker
   ```

2. Sign in to Cloudflare. A browser tab opens.

   ```bash
   npx wrangler login
   ```

3. Make the private bucket for the zips. Don't give it a public address.

   ```bash
   npx wrangler r2 bucket create aotp-motion-kit
   ```

4. Add the tables for purchases, codes and links. It leaves your email list alone. When it asks "Ok to proceed?", type y.

   ```bash
   npx wrangler d1 execute aotp-funnel --remote --file=schema.sql
   ```

5. Upload the zips. It only sends what isn't there already.

   ```bash
   node upload-kit.mjs ~/content-intelligence/products/motion-kit/dist
   ```

6. Put the worker live. The real page still says it isn't open.

   ```bash
   npx wrangler deploy
   ```

7. Set up the emails that carry the codes. Nothing on the site can email a buyer yet, so this uses Resend, which is free up to 100 emails a day.

   - Make an account, or use the one you have for Flywheel.
   - On the [Domains page](https://resend.com/domains), look for `mail.theaotp.com`. It may already be there and say Verified, from Flywheel. If it isn't, add it, press "Sign in to Cloudflare" and let it add the records. Wait until it says Verified.
   - On the [API keys page](https://resend.com/api-keys), press "Create API Key" and make one with "Sending access" for that domain. Copy it, run this and paste it in.

   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```

8. In Stripe, click the account name, then "Switch to sandbox". Copy the sandbox's secret key from its [API keys page](https://dashboard.stripe.com/apikeys) (it starts `sk_test_`), run this and paste it in.

   ```bash
   npx wrangler secret put STRIPE_SECRET_KEY
   ```

9. In the same sandbox, open [Webhooks](https://dashboard.stripe.com/webhooks) and press "Create an event destination":

   - Your account, and Snapshot
   - API version: `2026-12-16.endive`, or the newest one if that isn't in the list
   - Events: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`, `refund.failed`
   - Webhook endpoint, with this endpoint URL: `https://theaotp-gate.theaotp.workers.dev/kit/stripe`

   Press "Reveal secret" and copy it (it starts `whsec_`). Run this and paste it in.

   ```bash
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   ```

10. Open the site on your Mac. A test key only sells here, never on theaotp.com.

    ```bash
    python3 -m http.server 8000 --bind 127.0.0.1 --directory ..
    ```

    Go to http://localhost:8000/kit/ and buy the kit with your own email address and Stripe's test card: `4242 4242 4242 4242`, any future date, any three digits.

11. Check four things:

    - The page says "It's yours." and an email with your order number arrives.
    - The copied text sets up the kit in Claude Code.
    - In a second browser, http://localhost:8000/kit/unlocked/ asks for your email, a code arrives, and the code opens the page.
    - After you refund the payment in the sandbox, the page says "Refunded." when you reload it.

If something doesn't work, run this in a second window and try again. It says what went wrong.

```bash
npx wrangler tail
```

### Part 2: with real money

12. In Stripe, leave the sandbox and finish activating your account. Then check two settings:

    - [Public details](https://dashboard.stripe.com/settings/business): the name, support email, address and privacy policy buyers will see on receipts.
    - [Customer emails](https://dashboard.stripe.com/settings/emails): turn on "Successful payments" and "Refunds".

13. Add the webhook again outside the sandbox, with the same choices as step 9. It has a new secret. Run this and paste it in.

    ```bash
    npx wrangler secret put STRIPE_WEBHOOK_SECRET
    ```

14. On the [API keys page](https://dashboard.stripe.com/apikeys), press "Create secret key", choose "Building your own integration", then custom permissions. Set only these three: Checkout Sessions write, PaymentIntents read, Charges read. The key starts `rk_live_`. Run this and paste it in. **The kit is on sale from this moment.**

    ```bash
    npx wrangler secret put STRIPE_SECRET_KEY
    ```

15. Buy it once on https://theaotp.com/kit/ with your own card, check the page opens, then refund yourself in Stripe. Stripe keeps its fee on a refund.

## Who gets in

- After paying, the page opens by itself in the browser that paid, once. The address Stripe sends people back to does nothing in any other browser.
- Any other browser asks for the email they paid with and sends a 6-digit code there. A code works once, for 10 minutes, in the browser that asked, with five tries. The page never says whether an address bought the kit.
- A purchase can be open in three browsers. A fourth closes the one that has gone longest without a visit, and any browser closes after 30 days without one.
- A download link works for an hour and four downloads. Copy makes a new one each time. The most is 10 downloads a day and 20 for each version.
- Every zip has a file in it with the buyer's order number, part of their email, and "Licensed to one person".
- A refund closes all of it. If the refund fails, it opens again.

This stops people passing on an address, a link or a code. It can't stop someone sending a friend the files after downloading them. Nothing can, though the licence inside says whose copy it was.

The numbers are `LIMITS` in `kit.js`. If you change one, change the words on the page as well. A test tells you if they don't match.

## The emails

Each sale sends about two: one that says where the page is, and usually one code. Resend is free for 100 a day and 3,000 a month, so that's around 50 sales a day.

If the day's emails run out, or the key or domain stops working, the checkout shuts itself and says it isn't open yet, so nobody pays for a page they can't get back to. It opens again by itself once an email gets through. Resend's day starts at midnight UTC, which is mid-morning in eastern Australia. **Before a big push, move to Resend's Pro plan, US$20 a month for 50,000 emails and no daily limit.**

## Later

**Stop selling the kit.** People who already bought keep their page and downloads.

```bash
npx wrangler secret delete STRIPE_WEBHOOK_SECRET
```

Leave `STRIPE_SECRET_KEY` in. The content system is sold on the same key, so taking it out shuts both.

While the secret is out, a refund won't close a page. Stripe keeps sending that event for up to three days, and after that you resend it from Stripe. To sell again, open the kit's webhook in Stripe, press "Reveal secret", run this and paste it in.

```bash
npx wrangler secret put STRIPE_WEBHOOK_SECRET
```

**See the sales.** By day:

```bash
npx wrangler d1 execute aotp-funnel --remote --command "SELECT substr(paid_at,1,10) AS day, product, COUNT(*) AS sold, SUM(amount)/100.0 AS usd, SUM(refunded_at IS NOT NULL) AS refunded FROM kit_purchases WHERE live = 1 GROUP BY 1, 2 ORDER BY 1 DESC"
```

By Reel, named by the code after `?s=` in that Reel's link:

```bash
npx wrangler d1 execute aotp-funnel --remote --command "SELECT COALESCE(src, 'no code') AS reel, product, COUNT(*) AS sold, SUM(amount)/100.0 AS usd, SUM(refunded_at IS NOT NULL) AS refunded FROM kit_purchases WHERE live = 1 GROUP BY 1, 2 ORDER BY 3 DESC"
```

**Send out a new version.** Build the zips with the same number as `VERSION` in `kit.js`, commit that on the `kit-update` branch, then run this. It catches up with the live site, runs the shops' tests, sends the zips, and puts the site and the worker live.

```bash
bash ~/content-intelligence/products/motion-kit/update.sh
```

Everyone who already bought gets it from the same page, and their count of downloads starts again. The last version stays in the bucket.

**Change the price.** `PRODUCT.cents` in `kit.js`, then step 6. The price written on the page is separate, so change that too. A test fails while the two don't match.

**Someone can't get in.** They'll have an order number that starts `AOTP-`, or you can find them by email. Put theirs in place of the one here.

If the codes aren't reaching them, this gives you an address that opens the page once, in the first browser that uses it. Send it to them privately.

```bash
npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET opened_at = NULL, browser = NULL WHERE ref = 'AOTP-XXXXXXXX' RETURNING 'https://theaotp.com/kit/unlocked/?s=' || session AS address"
```

If they typed the wrong email when they paid, this changes it. Ask for something only the buyer would know first, like the last four digits of the card, and check it in Stripe.

```bash
npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET email = 'right@example.com' WHERE ref = 'AOTP-XXXXXXXX' RETURNING ref, email"
```

If they've used up their downloads, this starts the count again.

```bash
npx wrangler d1 execute aotp-funnel --remote --command "UPDATE kit_purchases SET day_downloads = 0, version_downloads = 0 WHERE ref = 'AOTP-XXXXXXXX' RETURNING ref, downloads"
```

**Sell something else as well.** The `product` column in the sales table says what was bought, and the kit's page, codes and links only count `aotp-motion-kit`. Give the next thing its own id, in its checkout's `metadata[product]` and in the rows it writes.

**Two switches, both off.** They're commented lines under `[vars]` in `wrangler.toml`. Take the `#` off the one you want, then do step 6.

- `KIT_MANAGED_PAYMENTS`: Stripe becomes the seller and handles sales tax and VAT around the world, for 3.5% on top of its normal fees. Turn on Managed Payments in Stripe first, because it checks whether you're eligible.
- `KIT_SELL_WITHOUT_CODES`: opens the checkout even when codes can't be emailed. Buyers can then only open the page in the browser they paid in, so anyone who buys on a phone has to message you to get it on their computer.

## Running it all on this computer

For whoever changes the code. No keys and no network: `stripe-fake.mjs` stands in for Stripe and for Resend.

```bash
node --test worker.test.mjs
```

`launch.sh` has its own tests, with stand-ins for Cloudflare as well:

```bash
python3 launch.test.py
```

For a browser, make the local table and bucket once with `npx wrangler d1 execute aotp-funnel --local --file=schema.sql` and `node upload-kit.mjs <folder> --local`. Then run these three, each in its own window:

```bash
node stripe-fake.mjs
```

```bash
npx wrangler dev --local --port 8787 --var STRIPE_SECRET_KEY:sk_test_fake --var STRIPE_WEBHOOK_SECRET:whsec_fake --var STRIPE_API:http://localhost:8791 --var RESEND_API_KEY:re_fake --var RESEND_API:http://localhost:8791
```

```bash
python3 -m http.server 8000 --bind 127.0.0.1 --directory ..
```

The emails turn up at http://localhost:8791/inbox.

On http://localhost:8000/kit/ type `localStorage.aotp_local_api = '8787'` in the browser's console, once, so the page talks to the local worker. Remove it with `localStorage.removeItem('aotp_local_api')` before part 1, or the page will talk to the wrong one.
