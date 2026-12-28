#!/bin/bash
# Turns on the content system's checkout. In the Terminal app:
#   bash launch-system.sh live    with real money, on theaotp.com
#   bash launch-system.sh test    with pretend money, bought on this Mac. Only for trying it first
# It uses the same worker, bucket, tables, Stripe key and Resend key as the motion kit's shop. So it looks at what's already there, asks
# only for what's missing, and can run before the kit's launch.sh, after it, or twice. What it adds is one zip, system.js, and a webhook
# secret of its own, because Stripe gives every address it calls a secret of its own.
#
# Keys: each one goes into wrangler's own prompt, `npx wrangler secret put NAME`. Nothing here reads, shows, keeps or passes one.
# .wrangler/launch-system (never in git) only remembers which code went live and whether he's been through Stripe's settings. Which keys
# are in comes from Cloudflare, by name, and whether they work comes from the shop itself: /system/checkout says what's missing.
#
# launch-system.test.py runs all of this against stand-ins, and never reaches Cloudflare, Stripe or Resend.
set -u
cd "$(dirname "$0")" || exit 1

MODE=${1:-}
DIST=${SYSTEM_DIST:-$HOME/content-intelligence/products/content-system/dist}   # where build.py leaves the zip
KITS=${KIT_WORKER:-$HOME/projects/theaotp-site-wt/reel-kit/worker}             # the kit's own copy of the shop, only looked at
OPEN=$HOME/content-intelligence/products/motion-kit/open.sh                    # his one command for the kit: its launch.sh, then its Reels
PAUSE=${SYSTEM_PAUSE:-4}                                                       # seconds between two looks at the worker
PORTS=${SYSTEM_PORTS:-8000 5200 5173}                                          # the only ones system.js sells to with a test key
GATE=https://theaotp-gate.theaotp.workers.dev
SITE=https://theaotp.com
LOCAL=http://localhost:8000
BUCKET=aotp-motion-kit
CODE='worker.js system.js kit.js kit-zip.js wrangler.toml'
NOTES=.wrangler/launch-system
OUT=.wrangler/launch-system.out
KIT_LAUNCH="bash $KITS/launch.sh live"
[ ! -f "$OPEN" ] || KIT_LAUNCH="bash $OPEN"

say()   { printf '%s\n' "$*"; }
title() { printf '\n\033[1m%s\033[0m\n\n' "$*"; }
stop()  { printf '\n%s\n' "$*"; exit 1; }
quit()  { printf '\n\nStopped. The same command carries on from here.\n'; exit 130; }

case $MODE in
  test | live) ;;
  *) stop 'Which one? "bash launch-system.sh live" puts it on sale. "bash launch-system.sh test" tries it on this Mac with pretend money.' ;;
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
# whether anything else came. $1 is the question, and it shows once the echo is off: stty is a program of its own, and on a busy Mac a key
# pasted while it was still starting would be on the screen. With $hold the echo stays off afterwards, because a key comes next.
listen() {
  local ask=$1 letter word fits; shift
  typed= stray=
  stty -echo -icanon -isig min 1 time 0
  printf '\n%s ' "$ask"
  while IFS= read -rsn1 letter && [ -n "$letter" ]; do
    case $letter in $'\003' | $'\004') quit ;; esac
    fits=
    for word in "$@"; do [ "$typed$letter" = "${word:0:$((${#typed} + 1))}" ] && fits=yes; done
    if [ -z "$stray" ] && [ -n "$fits" ]; then typed=$typed$letter; printf %s "$letter"
    else stray=yes; fi
  done
  stty "$TTY" ${hold:+-echo}
  say
}
wait_for_return() { listen "$1" ''; }

# The last key to go in puts it on sale, so he says so before he goes to get it: with nothing copied yet, nothing can be pasted here.
# Return goes on at every other line, so it can't mean "stop" at this one. It just asks again. $1 is what else to know if he'd rather stop.
agree() {
  local hold=yes
  say "This is the last one. The content system is on sale from the moment it goes in."
  while :; do
    listen 'Type SELL to put it on sale, or STOP to leave it for now.' SELL STOP
    if [ -n "$stray" ]; then say "That was ignored. It takes the word SELL, in capitals. The key comes after that."
    elif [ "$typed" = SELL ]; then say; return
    elif [ "$typed" = STOP ]; then stop "The content system isn't on sale. The same command carries on from here.$1"
    fi
  done
}

# wrangler asks for the key and hides it. The echo is off around it too, for a paste that lands before wrangler is ready.
put() {
  stty -echo
  npx wrangler secret put "$1" || stop "That key didn't go in. The same command carries on from here."
  stty "$TTY"
}
# One key: a wait while he copies it, then wrangler.
key() {
  local hold=yes
  wait_for_return "Copied it? Press Return, then paste it after \"Enter a secret value\"."
  [ -z "$stray" ] || say 'What you pasted was ignored, because this line is only for Return. Paste it below instead.'
  put "$1"
}

# What any browser could ask the worker. $1 is the site it says it's on.
ask()  { curl -s -m 30 -X POST -H "Origin: $1" -H 'Content-Type: text/plain' -d '{}' "$GATE/$2"; }
kit_sells() { case $(ask $SITE kit/checkout) in *'"url"'*) return 0 ;; esac; return 1; }
up() { case $(ask $SITE system/unlock)$(ask $SITE kit/unlock) in *'"state"'*'"state"'*) return 0 ;; esac; return 1; }   # both shops

# How the shop stands for a page on $1: open, refused (Stripe turned the key down), silent, or the first thing that's missing, in the
# words of shut() in system.js: no key, test key, live key, no webhook, no tables, no zip, no email.
# When it's open, Stripe has made a payment page that nobody visits. It expires by itself.
standing() {
  local answer
  answer=$(ask "$1" system/checkout)
  case $answer in
    *'"url"'*) say open ;;
    *'"why":"'*) answer=${answer#*'"why":"'}; say "${answer%%\"*}" ;;
    *'try again'*) say refused ;;
    *) say silent ;;
  esac
}

# Waits for the shop to open for $1, and says what to do if it doesn't. A key can only be judged this way, because nothing here looks at one.
check_sale() {
  local here=$1 kind=$2 hook=$3 try now mail=
  while :; do
    printf 'Checking that the checkout opens'
    for try in 1 2 3 4 5 6 7 8; do     # a new key takes a few seconds to reach the worker
      printf .
      now=$(standing "$here")
      [ "$now" != open ] || { say ' It does.'; return; }
      sleep "$PAUSE"
    done
    say; say
    case $now in
      silent) stop "The worker didn't answer. Check you're online, then run the same command again." ;;
      refused)
        say "Stripe didn't accept that key. Copy the $kind one again, all of it."
        [ $MODE = test ] || say "If it's turned down again, one of its three permissions is missing."
        key STRIPE_SECRET_KEY ;;
      'live key')
        say "That was a live key, and the motion kit uses it too. Put the sandbox one in its place."
        key STRIPE_SECRET_KEY ;;
      'no key' | 'test key')
        say "That was the sandbox key, so nothing is on sale yet. Put the live one in its place."
        key STRIPE_SECRET_KEY ;;
      'no webhook')
        say "That was the webhook's ID, or something else that isn't its secret. The ID starts we_ and the"
        say "secret starts whsec_. On the webhook's page in Stripe, press \"Reveal secret\" and copy that."
        key "$hook" ;;
      'no email')
        if [ -z "$mail" ]; then
          mail=waited
          say "Emails can't go out yet, so the checkout stays shut. Open https://resend.com/domains"
          say "and wait until mail.theaotp.com says Verified. It can take a few minutes."
          wait_for_return "Press Return when it does, to check again."
        else
          say "Still shut. If the domain says Verified, the Resend key is the wrong one. Make another at"
          say "https://resend.com/api-keys with \"Sending access\"."
          key RESEND_API_KEY
        fi ;;
      *) stop "The checkout stays shut, and the reason it gives is \"$now\". Show Claude this." ;;
    esac
  done
}

# ---- what has to be true first ----------------------------------------------------------------------------------------------
say "Setting up the content system's checkout, with $([ $MODE = test ] && say pretend || say real) money. Ctrl-C stops it at any point."
say
for tool in node npx git curl python3 nc; do command -v $tool > /dev/null || stop "This needs $tool, which isn't on this Mac."; done
node upload-system.mjs "$DIST" --check || exit 1
grep -q 'buy\.js' ../system/index.html || stop "The content system's page in this folder has no working buy button yet. Ask Claude to finish it, then run this again."
quietly git fetch origin main || stop "GitHub didn't answer, so there's no telling if this folder is up to date. Check you're online and run it again."
if ! git merge-base --is-ancestor origin/main HEAD; then
  # Something else has gone live on the site since: a guide, most days. This folder catches up when that loses nothing, and the newest copy
  # of this script takes over. With work of its own in the way, git leaves everything as it was.
  quietly git merge --ff-only origin/main ||
    stop "This folder is behind the live site, and putting it live could undo newer work. Ask Claude to bring it up to date with main, then run this again."
  say "Something newer was on the live site, so this folder has caught up with it. Starting again."
  say
  exec bash launch-system.sh "$MODE"
fi
# The kit's shop goes live with this one, because they're one worker. Its own folder can be ahead of main, and an older copy mustn't win.
for file in worker.js kit.js kit-zip.js wrangler.toml schema.sql; do
  [ ! -f "$KITS/$file" ] || git rev-list --objects HEAD -- "$file" | grep -q "^$(git hash-object "$KITS/$file") " ||
    stop "The motion kit's folder has a newer $file than this one, and this would put the older one live. Ask Claude to bring the kit's work in here, then run this again."
done
say "This folder is up to date with the live site and with the motion kit."
if [ $MODE = live ]; then
  { curl -fsL -m 30 $SITE/system/ | grep -q 'buy\.js' && curl -fsL -m 30 $SITE/system/unlocked/unlocked.js | cmp -s - ../system/unlocked/unlocked.js; } ||
    stop "The content system's page isn't on theaotp.com yet, or it's an older one. Ask Claude to publish it, then run this again."
  # On main, the kit's launch.sh can't put a worker live without it: it stops until its folder has everything main has.
  for file in $CODE; do
    [ "$(git hash-object "$file")" = "$(git rev-parse -q --verify "origin/main:./$file")" ] ||
      stop "The shop's code isn't on main yet ($file), so the next change to the site could take it away. Ask Claude to publish it, then run this again."
  done
  say "The content system's page is on theaotp.com."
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

node upload-system.mjs "$DIST" || stop "The zip didn't go up. Run this again."

code=$(cat $CODE | shasum -a 256 | cut -c1-16)
if noted worker "$code" && up; then say "The worker is already live with this code."
else
  say "Testing both shops, then putting the worker live."
  run "The tests don't pass, so the worker stays as it was. Show Claude what's above." node --test system.test.mjs worker.test.mjs
  # --strict stops if someone has changed the worker on Cloudflare since. Then it runs again in view, and wrangler asks him. He can say
  # no there, so only the first way is written down as done.
  if quietly npx wrangler deploy --strict; then note worker "$code"
  else say; npx wrangler deploy || stop "The worker didn't go live. What Cloudflare said is above."; fi
  for try in 1 2 3 4 5 6 7 8; do up && break; sleep "$PAUSE"; done
  up || stop "The worker isn't answering for both shops yet. Run the same command again in a minute."
  say "The worker is live, and the motion kit's page still answers."
fi

# ---- which keys are in ------------------------------------------------------------------------------------------------------
now=$(standing $SITE)
case $now in
  silent) stop "The worker didn't say which key it has. Check you're online, then run the same command again." ;;
  'no key' | 'test key') live= ;;
  *) live=yes ;;   # it got past the key, so the live one is in: from the kit's launch, or from this one
esac
if [ $MODE = test ] && [ -n "$live" ]; then
  stop "Stripe's live key is in. Testing would swap it for the pretend one, and that closes both shops. Buy it once with your own card instead, then refund yourself."
fi
if [ $MODE = live ] && [ -z "$live" ] && has STRIPE_WEBHOOK_SECRET; then
  stop "The motion kit's launch is halfway. The two share Stripe's key, so the live one would put the kit on sale as well, before its own
webhook is ready. Finish the kit's first, then run this again:

  $KIT_LAUNCH"
fi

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
  say "This is how Stripe tells the content system about payments and refunds."
  ! has STRIPE_WEBHOOK_SECRET || say "The motion kit has one of its own in the same list. Leave that one as it is."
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
       $GATE/system/stripe
  5. Save it. Press "Reveal secret" and copy the secret. It starts whsec_
     The ID near it, which starts we_, is something else.
END
}

# ---- pretend money ----------------------------------------------------------------------------------------------------------
if [ $MODE = test ]; then
  if [ "$now" = 'test key' ]; then say "The sandbox key is already in."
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

  if has SYSTEM_STRIPE_WEBHOOK_TEST; then say "The sandbox webhook secret is already in."
  else
    title "Stripe's sandbox webhook"
    webhook_steps "in the same sandbox."
    key SYSTEM_STRIPE_WEBHOOK_TEST
  fi
  say
  check_sale $LOCAL sandbox SYSTEM_STRIPE_WEBHOOK_TEST

  for port in $PORTS ''; do [ -z "$port" ] || ! nc -z localhost "$port" 2> /dev/null || continue; break; done
  [ -n "$port" ] || stop "Something else is using ports $PORTS on this Mac. Close it and run this again."
  python3 -m http.server "$port" --bind 127.0.0.1 --directory .. > /dev/null 2>&1 &
  server=$!
  curl -s -o /dev/null --retry 9 --retry-delay 1 --retry-connrefused "http://localhost:$port/system/" || stop "The page didn't open on this Mac. Run the same command again."

  title "Now buy it with the test card"
  cat << END
  Page    http://localhost:$port/system/
  Email   your own, so the emails reach you
  Card    4242 4242 4242 4242, any future date, any three digits

Check four things:
  1. The page says "It's yours." and an email with your order number arrives.
  2. Press Copy and paste it into Claude Code or Codex. It sets up the system.
  3. In a second browser, open http://localhost:$port/system/unlocked/
     It asks for your email, a code arrives, and the code opens the page.
  4. Refund the payment in the sandbox and reload the page. It says "Refunded."

If one of them doesn't work, tell Claude which.
END
  wait_for_return "Leave this window open while you test. Press Return when you've finished."
  say
  say "When all four work, run this one the same day. Until then, someone who knows how"
  say "could get the system with the test card."
  say
  say "  bash $PWD/launch-system.sh live"
  exit 0
fi

# ---- real money -------------------------------------------------------------------------------------------------------------
if [ "$now" = open ]; then say "The live keys are already in, and the content system is on sale."
else
  if [ -n "$live" ]; then say "Stripe's live key is already in, from the motion kit."
  elif noted settings live; then say "You've been through the Stripe settings."
  else
    title "Your Stripe account"
    cat << END
  1. Open https://dashboard.stripe.com and leave the sandbox if you're in one.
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

  if has SYSTEM_STRIPE_WEBHOOK_LIVE; then say "The live webhook secret is already in."
  else
    title "Stripe's live webhook"
    [ -z "$live" ] || agree ''
    webhook_steps "outside the sandbox."
    key SYSTEM_STRIPE_WEBHOOK_LIVE
  fi

  if [ -z "$live" ]; then
    title "Stripe's live key"
    agree "
If you launch the motion kit before you come back, this goes on sale with it, because they share that key."
    cat << END
  1. Open https://dashboard.stripe.com/apikeys outside the sandbox.
     Press "Create secret key" and choose "Building your own integration".
  2. Choose custom permissions and set these three. Leave the rest on None.
       Checkout Sessions   Write     (or search for checkout_session_write)
       PaymentIntents      Read      (payment_intent_read)
       Charges             Read      (charge_read)
  3. Name it theaotp shop, create it and copy it. It starts rk_live_
     Stripe shows it once.
END
    key STRIPE_SECRET_KEY
  fi
  say
  check_sale $SITE live SYSTEM_STRIPE_WEBHOOK_LIVE
fi

if [ "$now" = open ]; then      # it was on sale before this started, so this was a new version
  say
  say "Version $(sed -n "s/^export const VERSION = '\(.*\)';.*/\1/p" system.js) is live. New buyers get it from now on."
  say "Everyone who already bought gets it from the page they have, theaotp.com/system/unlocked/, and their downloads start from nought again."
  say "Nobody has been emailed about it."
else
  title "The content system is on sale"
cat << END
Buy it once yourself before you tell anyone:

  1. Open $SITE/system/ and pay with your own card.
  2. Check the page opens and says "It's yours."
  3. Refund yourself in Stripe and reload the page. It says "Refunded."
     If it doesn't, the webhook secret is the wrong one, so tell Claude.
     Stripe keeps its fee on a refund.

How to see the sales, refund someone or stop selling is in SYSTEM-SHOP.md.
END
fi
kit_sells || cat << END

The motion kit isn't on sale yet. When you want it to be, it only needs a webhook
secret of its own:

  $KIT_LAUNCH
END
