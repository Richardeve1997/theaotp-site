#!/bin/bash
# Turns on the motion kit checkout. Two runs, in the Terminal app:
#   bash launch.sh test    with pretend money, bought on this Mac    (STRIPE.md, part 1)
#   bash launch.sh live    with real money, on theaotp.com           (STRIPE.md, part 2)
# It does whatever needs no decision, says what to click in Resend and Stripe, and stops with a sentence when something is missing.
# Stopping halfway is fine. The same command carries on, because each step first looks at whether it's already done.
#
# Keys: each one goes into wrangler's own prompt, `npx wrangler secret put NAME`. Nothing here reads, shows, keeps or passes one.
# .wrangler/launch (never in git) has the names of the keys that went in and whether it was the test run or the live one, because
# Cloudflare gives out a key's name and nothing else.
#
# launch.test.py runs all of this against stand-ins, and never reaches Cloudflare, Stripe or Resend.
set -u
cd "$(dirname "$0")" || exit 1

MODE=${1:-}
DIST=${KIT_DIST:-$HOME/content-intelligence/products/motion-kit/dist}   # where build.py leaves the zips
PAUSE=${KIT_PAUSE:-4}                                                   # seconds between two looks at the worker
GATE=https://theaotp-gate.theaotp.workers.dev
SITE=https://theaotp.com
LOCAL=http://localhost:8000
BUCKET=aotp-motion-kit
NOTES=.wrangler/launch
OUT=.wrangler/launch.out

say()   { printf '%s\n' "$*"; }
title() { printf '\n\033[1m%s\033[0m\n\n' "$*"; }
stop()  { printf '\n%s\n' "$*"; exit 1; }
quit()  { printf '\n\nStopped. The same command carries on from here.\n'; exit 130; }

case $MODE in
  test | live) ;;
  *) stop 'Which one? Run "bash launch.sh test" first, and "bash launch.sh live" once the test purchase works.' ;;
esac
[ -t 0 ] && [ -t 1 ] || stop "Run this yourself in the Terminal app, because it asks you to paste keys in."

TTY=$(stty -g)
server=
trap 'stty "$TTY" 2> /dev/null; [ -z "$server" ] || kill "$server" 2> /dev/null' EXIT
trap quit INT TERM HUP
mkdir -p .wrangler && touch "$NOTES" || stop "This folder can't be written to: $PWD"
# npx installs wrangler without asking, and wrangler leaves out its notices and the questions that have nothing to do with this.
export npm_config_yes=true WRANGLER_HIDE_BANNER=true WRANGLER_NO_SKILLS_UPDATE_PROMPTS=true WRANGLER_SEND_ERROR_REPORTS=false GIT_TERMINAL_PROMPT=0

# Runs a command without its output. If that fails, runs it again in full view, so nothing wrangler says or asks is lost.
run() {
  local trouble=$1; shift
  "$@" < /dev/null > "$OUT" 2>&1 || { say; "$@"; } || stop "$trouble"
}
quietly() { "$@" < /dev/null > "$OUT" 2>&1; }

noted() { grep -qx "$1 $2" "$NOTES"; }
note()  { grep -v "^$1 " "$NOTES" > "$NOTES.new"; say "$1 $2" >> "$NOTES.new"; mv "$NOTES.new" "$NOTES"; }
has()   { case $KEYS in *"\"$1\""*) return 0 ;; esac; return 1; }   # is there a key by this name on the worker?

# What's typed at this script's own prompts, up to Return, one letter at a time. A letter is kept and shown only while it goes on
# spelling one of the words this is given, so a key pasted in the wrong place is neither. Leaves the word in $typed, and $stray says
# whether anything else came.
listen() {
  local letter word fits
  typed= stray=
  stty -echo -icanon -isig min 1 time 0
  while IFS= read -rsn1 letter && [ -n "$letter" ]; do
    case $letter in $'\003' | $'\004') quit ;; esac
    fits=
    for word in "$@"; do [ "$typed$letter" = "${word:0:$((${#typed} + 1))}" ] && fits=yes; done
    if [ -z "$stray" ] && [ -n "$fits" ]; then typed=$typed$letter; printf %s "$letter"
    else stray=yes; fi
  done
  stty "$TTY"
  say
}
wait_for_return() { printf '\n%s ' "$1"; listen ''; }

# wrangler asks for the key and hides it. The echo is off around it too, for a paste that lands before wrangler is ready.
put() {
  stty -echo
  npx wrangler secret put "$1" || stop "That key didn't go in. The same command carries on from here."
  stty "$TTY"
  note "$1" "$MODE"
}
# One key: a wait while he copies it, then wrangler.
key() {
  wait_for_return "Copied it? Press Return, then paste it after \"Enter a secret value\"."
  [ -z "$stray" ] || say 'What you pasted was ignored, because this line is only for Return. Paste it below instead.'
  put "$1"
}

# The last key to go in puts the kit on sale, so he says so before he goes to get it: with nothing copied yet, nothing can be pasted here.
# Return goes on at every other line, so it can't mean "stop" at this one. It just asks again.
agree() {
  say "This is the last one. The kit is on sale from the moment it goes in."
  while :; do
    printf '\nType SELL to put it on sale, or STOP to leave it for now. '
    listen SELL STOP
    if [ -n "$stray" ]; then say "That was ignored. It takes the word SELL, in capitals. The key comes after that."
    elif [ "$typed" = SELL ]; then say; return
    elif [ "$typed" = STOP ]; then stop "The kit isn't on sale. The same command carries on from here."
    fi
  done
}

# What any browser could ask the worker. $1 is the site it says it's on.
ask()   { curl -s -m 30 -X POST -H "Origin: $1" -H 'Content-Type: text/plain' -d '{}' "$GATE/${3:-kit}/$2"; }
sells() { case $(ask "$1" checkout) in *'"url"'*) return 0 ;; esac; return 1; }
up()    { case $(ask "$SITE" unlock) in *'"state"'*) return 0 ;; esac; return 1; }
# Has the content system's launch put Stripe's live key in already? Both are sold by this worker on the one key, and its checkout says what
# it's missing (shut() in system.js). From the real site it only gets past those two words when the live key is in.
shared() {
  case $(ask "$SITE" checkout system) in
    *'"why":"no key"'* | *'"why":"test key"'*) return 1 ;;
    *'"url"'* | *'"why":"'*) return 0 ;;
  esac
  return 1
}

# Asks for a checkout from $1, where it should open, and says what to do if it doesn't. A key can only be judged this way, because
# nothing here looks at one. Stripe makes a payment page that nobody visits, and it expires by itself.
check_sale() {
  local here=$1 other=$2 kind=$3 try answer mail=
  while :; do
    printf 'Checking that the checkout opens'
    for try in 1 2 3 4 5 6 7 8; do     # a new key takes a few seconds to reach the worker
      printf .
      answer=$(ask "$here" checkout)
      case $answer in *'"url"'*) say ' It does.'; return ;; esac
      sleep "$PAUSE"
    done
    say
    case $answer in
      '') stop "The worker didn't answer. Check you're online, then run the same command again." ;;
      *'try again'*)
        say; say "Stripe didn't accept that key. Copy the $kind one again, all of it."
        [ $MODE = test ] || say "If it's turned down again, one of its three permissions is missing."
        key STRIPE_SECRET_KEY; continue ;;
      *'"webhook secret"'*)
        say; say "That was the webhook's ID, or something else that isn't its secret. The ID starts we_ and the"
        say "secret starts whsec_. On the webhook's page in Stripe, press \"Reveal secret\" and copy that."
        key STRIPE_WEBHOOK_SECRET; continue ;;
    esac
    say
    if sells "$other"; then
      if [ $MODE = test ]; then say "That was a live key, so the kit is on sale for real money right now. Put the sandbox one in its place."
      else say "That was the sandbox key, so nothing is on sale yet. Put the live one in its place."; fi
      key STRIPE_SECRET_KEY
    elif [ -z "$mail" ]; then
      mail=waited
      say "Emails can't go out yet, so the checkout stays shut. Open https://resend.com/domains"
      say "and wait until mail.theaotp.com says Verified. It can take a few minutes."
      wait_for_return "Press Return when it does, to check again."
    else
      say "Still shut. If the domain says Verified, the Resend key is the wrong one. Make another at"
      say "https://resend.com/api-keys with \"Sending access\"."
      key RESEND_API_KEY
    fi
  done
}

# ---- what has to be true first ----------------------------------------------------------------------------------------------
say "Setting up the motion kit checkout, with $([ $MODE = test ] && say pretend || say real) money. Ctrl-C stops it at any point."
say
for tool in node npx git curl python3 nc; do command -v $tool > /dev/null || stop "This needs $tool, which isn't on this Mac."; done
node upload-kit.mjs "$DIST" --check || exit 1
grep -q 'unlocked/buy.js' ../kit/index.html || stop "The kit's page in this folder has no working buy button yet. Ask Claude to finish it, then run this again."
quietly git fetch origin main || stop "GitHub didn't answer, so there's no telling if this folder is up to date. Check you're online and run it again."
git merge-base --is-ancestor origin/main HEAD || stop "This folder is behind the live site, and putting it live could undo newer work. Ask Claude to bring the kit branch up to date with main, then run this again."
say "This folder is up to date with the live site."
if [ $MODE = live ]; then
  { curl -fsL -m 30 $SITE/kit/ | grep -q 'unlocked/buy.js' && curl -fsL -m 30 $SITE/kit/unlocked/unlocked.js | cmp -s - ../kit/unlocked/unlocked.js; } ||
    stop "The kit's page isn't on theaotp.com yet, or it's an older one. Ask Claude to publish it, then run this again."
  say "The kit's page is on theaotp.com."
fi
if ! quietly npx wrangler whoami --json; then
  say "Signing in to Cloudflare. Press Allow in the browser tab that opens."
  npx wrangler login
  quietly npx wrangler whoami --json || stop "You're not signed in to Cloudflare yet. Run this again and press Allow in the browser."
fi
say "Signed in to Cloudflare."

# The first question about the worker itself, so this is where wrangler asks which Cloudflare account to use, if there's more than one.
quietly npx wrangler secret list || { say; npx wrangler secret list && quietly npx wrangler secret list; } ||
  stop "Cloudflare didn't say which keys the worker has. Run this again in a minute."
KEYS=$(cat "$OUT")   # names only: Cloudflare never gives a key back
if [ $MODE = test ] && { sells $SITE || { noted STRIPE_SECRET_KEY live && has STRIPE_SECRET_KEY; }; }; then
  stop "The kit is on sale, and testing would swap the real key for the pretend one and close the shop. To do it anyway, follow STRIPE.md by hand."
fi
if [ $MODE = test ] && shared; then
  stop "Stripe's live key is already in, from the content system. Testing would swap it for the pretend one and close that shop. Go straight to real money instead, then buy the kit once with your own card and refund yourself:

  bash $PWD/launch.sh live"
fi

# ---- what needs no decision -------------------------------------------------------------------------------------------------
if quietly npx wrangler r2 bucket info $BUCKET; then say "The private bucket is already there."
else
  run "The bucket couldn't be made. What Cloudflare said is above." npx wrangler r2 bucket create $BUCKET
  say "Made the private bucket."
fi

tables=$(grep -c '^CREATE TABLE IF NOT EXISTS kit_' schema.sql)
if quietly npx wrangler d1 execute aotp-funnel --remote --json --command "SELECT COUNT(*) AS n FROM sqlite_master WHERE type = 'table' AND name GLOB 'kit_*'" &&
  grep -qE "\"n\": *$tables([^0-9]|$)" "$OUT"; then say "The tables are already there."
else
  run "The tables couldn't be added. What Cloudflare said is above." npx wrangler d1 execute aotp-funnel --remote --yes --file=schema.sql
  say "Added the tables. The email list is untouched."
fi

node upload-kit.mjs "$DIST" || stop "The zips didn't all go up. Run this again and it only sends the rest."

code=$(cat worker.js kit.js kit-zip.js wrangler.toml | shasum -a 256 | cut -c1-16)
if noted worker "$code" && up; then say "The worker is already live with this code."
else
  say "Testing the worker, then putting it live."
  run "The worker's own tests don't pass, so it stays as it was. Show Claude what's above." node --test worker.test.mjs
  # --strict stops if someone has changed the worker on Cloudflare since. Then it runs again in view, and wrangler asks him. He can say
  # no there, so only the first way is written down as done.
  if quietly npx wrangler deploy --strict; then note worker "$code"
  else say; npx wrangler deploy || stop "The worker didn't go live. What Cloudflare said is above."; fi
  for try in 1 2 3 4 5 6 7 8; do up && break; sleep "$PAUSE"; done
  up || stop "The worker isn't answering for the kit yet. Run the same command again in a minute."
  say "The worker is live. Until the keys are in, the button says the checkout isn't open yet."
fi

theirs=; shared && theirs=yes   # the live key is in already, so nobody has to be asked for it

# ---- the emails that carry the codes ----------------------------------------------------------------------------------------
if has RESEND_API_KEY; then say "The Resend key is already in."
else
  title "Emails for the 6-digit codes"
  cat << END
Resend sends them, and it's free up to 100 a day.

  1. Open https://resend.com/domains and sign in to the account you have for
     Flywheel. If you haven't got one, make one.
  2. Look for this domain. If it's there and says Verified, go to step 4:
       mail.theaotp.com
  3. If it isn't there, add it, press "Sign in to Cloudflare" and let it add
     the records. Wait until it says Verified. It can take a few minutes.
  4. Open https://resend.com/api-keys and press "Create API Key".
     Permission: Sending access.  Domain: mail.theaotp.com
  5. Copy the key. Resend shows it once.
END
  key RESEND_API_KEY
fi

webhook_steps() {
  say "This is how Stripe tells the kit about payments and refunds."
  [ -z "$theirs" ] || say "The content system has one of its own in the same list. Leave that one as it is."
  cat << END

  1. Open https://dashboard.stripe.com/webhooks $1
     Press "Create an event destination".
  2. Choose "Your account" and "Snapshot", and this API version, or the newest
     one if it isn't in the list:
       2026-12-16.endive
  3. Tick these four events:
       checkout.session.completed
       checkout.session.async_payment_succeeded
       charge.refunded
       refund.failed
  4. Continue, choose "Webhook endpoint", and paste this in as the endpoint URL:
       $GATE/kit/stripe
  5. Save it. Press "Reveal secret" and copy the secret. It starts whsec_
     The ID near it, which starts we_, is something else.
END
}

# ---- pretend money ----------------------------------------------------------------------------------------------------------
if [ $MODE = test ]; then
  if noted STRIPE_SECRET_KEY test && has STRIPE_SECRET_KEY; then say "The sandbox key is already in."
  else
    title "Stripe's sandbox key"
    cat << END
  1. Open https://dashboard.stripe.com and sign in. Click the account name at the
     top left, then "Switch to sandbox", and open one or create one.
  2. Open https://dashboard.stripe.com/apikeys
     A banner at the top says you're in a sandbox.
  3. Copy the secret key. It starts sk_test_
END
    key STRIPE_SECRET_KEY
  fi

  if noted STRIPE_WEBHOOK_SECRET test && has STRIPE_WEBHOOK_SECRET; then say "The sandbox webhook secret is already in."
  else
    title "Stripe's sandbox webhook"
    webhook_steps "in the same sandbox."
    key STRIPE_WEBHOOK_SECRET
  fi
  say
  check_sale $LOCAL $SITE sandbox

  for port in 8000 5200 5173 ''; do [ -z "$port" ] || ! nc -z localhost $port 2> /dev/null || continue; break; done
  [ -n "$port" ] || stop "Something else is using ports 8000, 5200 and 5173 on this Mac. Close it and run this again."
  python3 -m http.server "$port" --bind 127.0.0.1 --directory .. > /dev/null 2>&1 &
  server=$!
  curl -s -o /dev/null --retry 9 --retry-delay 1 --retry-connrefused "http://localhost:$port/kit/" || stop "The page didn't open on this Mac. Run the same command again."

  title "Now buy it with the test card"
  cat << END
  Page    http://localhost:$port/kit/
  Email   your own, so the emails reach you
  Card    4242 4242 4242 4242, any future date, any three digits

Check four things:
  1. The page says "It's yours." and an email with your order number arrives.
  2. Press Copy and paste it into Claude Code. It sets up the kit.
  3. In a second browser, open http://localhost:$port/kit/unlocked/
     It asks for your email, a code arrives, and the code opens the page.
  4. Refund the payment in the sandbox and reload the page. It says "Refunded."

If one of them doesn't work, tell Claude which.
END
  wait_for_return "Leave this window open while you test. Press Return when you've finished."
  say
  say "When all four work, run this one the same day. Until then, someone who knows how"
  say "could get the kit with the test card."
  say
  say "  bash $PWD/launch.sh live"
  exit 0
fi

# ---- real money -------------------------------------------------------------------------------------------------------------
if sells $SITE; then say "The live key is already in, and the kit is on sale."
else
  [ -n "$theirs" ] || grep -q '^STRIPE_SECRET_KEY ' "$NOTES" || say "There's no sign of a test purchase on this Mac. If you haven't done one, stop here and run \"bash launch.sh test\" first."

  if noted STRIPE_SECRET_KEY live && [ -n "$theirs" ]; then say "Stripe's live key is already in."
  elif [ -n "$theirs" ]; then say "Stripe's live key is already in, from the content system."
  elif noted settings live; then say "You've been through the Stripe settings."
  else
    title "Your Stripe account"
    cat << END
  1. Open https://dashboard.stripe.com and leave the sandbox.
     Finish activating the account if Stripe asks you to.
  2. Open https://dashboard.stripe.com/settings/business
     Under "Public details", check the name, support email, address and privacy
     policy. Buyers see them on their receipts.
  3. Open https://dashboard.stripe.com/settings/emails
     Under "Payments", turn on "Successful payments" and "Refunds".
END
    wait_for_return "Press Return when those are done."
    note settings live
  fi

  if noted STRIPE_WEBHOOK_SECRET live && has STRIPE_WEBHOOK_SECRET; then say "The live webhook secret is already in."
  else
    title "Stripe's live webhook"
    [ -z "$theirs" ] || agree
    webhook_steps "outside the sandbox."
    key STRIPE_WEBHOOK_SECRET
  fi

  # Stripe shows a live key once, so one that's in is never asked for again here. If it's the wrong one, the check below says so.
  if [ -n "$theirs" ]; then :
  elif noted STRIPE_SECRET_KEY live && has STRIPE_SECRET_KEY; then say "Stripe's live key is already in."
  else
    title "Stripe's live key"
    agree
    cat << END
  1. Open https://dashboard.stripe.com/apikeys outside the sandbox.
     Press "Create secret key" and choose "Building your own integration".
  2. Choose custom permissions and set these three. Leave the rest on None.
       Checkout Sessions   Write     (or search for checkout_session_write)
       PaymentIntents      Read      (payment_intent_read)
       Charges             Read      (charge_read)
  3. Name it motion kit, create it and copy it. It starts rk_live_
     Stripe shows it once.
END
    key STRIPE_SECRET_KEY
  fi
  say
  check_sale $SITE $LOCAL live
fi

title "The kit is on sale"
cat << END
Buy it once yourself before you tell anyone:

  1. Open $SITE/kit/ and pay with your own card.
  2. Check the page opens and says "It's yours."
  3. Refund yourself in Stripe and reload the page. It says "Refunded."
     Stripe keeps its fee on a refund.

To stop selling, or see the sales, look under "Later" in STRIPE.md.
END
