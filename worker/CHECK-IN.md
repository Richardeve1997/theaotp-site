# The check-in email

Seven days after somebody buys the motion kit or the content system, they get one email from Rich. It asks if they got set up all right and how their videos look, has
five stars to press, and asks for a link if they've posted a video. Replies go to Rich.

## Turning it on and off

In the Terminal app:

    bash launch-feedback.sh        puts it all live, sends Rich a sample of each email, and asks before any buyer gets one
    bash launch-feedback.sh off    no more go out

Running the first one again is safe. It carries on from wherever it stopped.

## What happens

1. The worker looks once an hour, at 23 minutes past (`crons` in `wrangler.toml`).
2. Anybody who paid real money 7 to 14 days ago, and wasn't refunded, gets the email. It goes once for each product, and somebody who bought both
   gets the two at least three days apart. At most 40 go out in a day, because Resend's free plan sends 100 and the shops' sign-in codes need the rest.
3. A star in the email opens theaotp.com/feedback/ with that star already saved. The page asks for a reason, with a question that fits the score.
4. Rich gets an email with the stars and the reason, and his reply goes to the buyer. A star with no reason waits half an hour, then comes
   on its own. One buyer can send him three of these at most.

Some mail scanners open every link in an email. Two different stars from one email within two minutes count for nothing. A star pressed on the
page always counts.

## Where things are

| What | Where |
|---|---|
| The email's words, the timing and the limits | `feedback.js` (`checkIn` and `WHEN`) |
| The page's words | `../feedback/index.html` and `../feedback/feedback.js` |
| Who was asked, their stars and their reasons | the `kit_feedback` table |
| On or off | `on_at` in the `kit_feedback_switch` table. Empty is off |
| Where Rich's copies and the replies go | the worker's secret `NOTIFY_TO`, the one the Work with me notes use. No address is written in this repo |
| The scores, every morning | `bin/shop_report.py` in content-intelligence, "What buyers gave it a week later" |

A new product gets its check-in from one more line in `PRODUCTS` at the top of `feedback.js`.

## Trying it on this Mac

    node feedback-local.mjs              the real worker and page at http://localhost:8395, with pretend buyers. Nothing is sent
    node --test feedback.test.mjs        the worker, the emails and the page
    python3 launch-feedback.test.py      the launch command, in a real terminal, against stand-ins for Cloudflare, GitHub and the site
