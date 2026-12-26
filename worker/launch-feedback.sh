#!/bin/bash
# Switches on the check-in: the email buyers get a week after they pay, with the stars in it. In the Terminal app:
#   bash launch-feedback.sh        puts everything live, sends Rich one sample of each email, and asks before any buyer gets one
#   bash launch-feedback.sh off    no more go out. What people answered stays
# It needs no keys, because the worker already has them. It can stop anywhere and be run again: each step looks at what's there first.
# launch-feedback.test.py runs all of this against stand-ins, and never reaches Cloudflare, GitHub or Resend.
set -u
cd "$(dirname "$0")" || exit 1

GATE=https://theaotp-gate.theaotp.workers.dev
SITE=https://theaotp.com
PAUSE=${FEEDBACK_PAUSE:-5}     # seconds between two looks at something that's on its way
OUT=.wrangler/launch-feedback.out

say()     { printf '%s\n' "$*"; }
stop()    { printf '\n%s\n' "$*"; exit 1; }
quietly() { "$@" < /dev/null > "$OUT" 2>&1; }
db()      { npx wrangler d1 execute aotp-funnel --remote --yes --json --command "$1" < /dev/null 2> /dev/null; }   # answers on the screen, in JSON
ask()     { curl -s -m 30 -X POST -H "Origin: $SITE" -H 'Content-Type: text/plain' -d "$2" "$GATE/$1"; }
trap 'printf "\n\nStopped. The same command carries on from here.\n"; exit 130' INT TERM HUP

case ${1:-} in '' | off) ;; *) stop 'It takes nothing, or the word off.' ;; esac
[ -t 0 ] && [ -t 1 ] || stop "Run this yourself in the Terminal app, because it asks you before any buyer is emailed."
for tool in node npx git curl; do command -v $tool > /dev/null || stop "This needs $tool, which isn't on this Mac."; done
mkdir -p .wrangler
# npx installs wrangler without asking, and wrangler leaves out its notices and the questions that have nothing to do with this.
export npm_config_yes=true WRANGLER_HIDE_BANNER=true WRANGLER_NO_SKILLS_UPDATE_PROMPTS=true WRANGLER_SEND_ERROR_REPORTS=false GIT_TERMINAL_PROMPT=0

sign_in() {
  quietly npx wrangler whoami --json && return
  say "Signing in to Cloudflare. Press Allow in the browser tab that opens."
  npx wrangler login
  quietly npx wrangler whoami --json || stop "You're not signed in to Cloudflare yet. Run this again and press Allow in the browser."
}

if [ "${1:-}" = off ]; then
  sign_in
  db "UPDATE kit_feedback_switch SET on_at = NULL" > "$OUT" || stop "Cloudflare didn't take that. Run the same command again in a minute."
  say "Off. No buyer is emailed until you run this again without the word off."
  exit 0
fi

# ---- this folder, and whatever has gone live on the site since ----------------------------------------------------------------
[ -z "$(git status --porcelain)" ] || stop "This folder has work in it that isn't saved yet. Ask Claude to finish it, then run this again."
quietly git fetch origin main || stop "GitHub didn't answer. Check you're online and run it again."
if ! git merge-base --is-ancestor origin/main HEAD; then
  # Somebody else has published, a guide most days. This goes on top of it, and the newest copy of this script takes over.
  if ! quietly git rebase origin/main; then
    git rebase --abort > /dev/null 2>&1
    stop "The live site has changed in the same place as this, so Claude has to put the two together. Nothing went up. Tell Claude, then run this again."
  fi
  say "Something newer was on the live site, so this folder has caught up with it."
  exec bash launch-feedback.sh
fi

say "Testing the check-in and both shops."
quietly node --test feedback.test.mjs system.test.mjs worker.test.mjs || { tail -40 "$OUT"; stop "The tests don't pass, so nothing went up. Show Claude what's above."; }

sign_in
quietly npx wrangler secret list || stop "Cloudflare didn't say which keys the worker has. Run this again in a minute."
grep -q '"RESEND_API_KEY"' "$OUT" || stop "The key that sends the shop's emails isn't in the worker, so nothing could go out. Tell Claude."
if ! grep -q '"NOTIFY_TO"' "$OUT"; then
  say "Where should replies and answers go? Type your email address below."
  npx wrangler secret put NOTIFY_TO || stop "That didn't go in. The same command carries on from here."
fi

# ---- the page the stars open --------------------------------------------------------------------------------------------------
if [ "$(git rev-parse HEAD)" != "$(git rev-parse origin/main)" ]; then
  quietly git push origin HEAD:main || stop "GitHub didn't take the page. Somebody else may have published this minute, so run the same command again."
fi
printf 'Putting the page on theaotp.com'
for try in $(seq 1 80); do
  curl -fsL -m 20 "$SITE/feedback/feedback.js?$RANDOM$RANDOM" 2> /dev/null | cmp -s - ../feedback/feedback.js && { live=yes; break; }
  printf .; sleep "$PAUSE"
done
say
[ "${live:-}" = yes ] || stop "The page isn't on theaotp.com yet. It can take a few minutes. Run the same command again and it carries on."

# ---- the tables and the worker ------------------------------------------------------------------------------------------------
# Only the two new ones, straight out of schema.sql. Nothing that's there already is touched.
tables=$(node -p "require('fs').readFileSync('schema.sql','utf8').replace(/--.*/g,'').split(';').filter((s)=>/^\s*CREATE .*kit_feedback/.test(s)).map((s)=>s.replace(/\s+/g,' ').trim()).join('; ')")
db "$tables" > "$OUT" || stop "Cloudflare didn't add the two tables. Run the same command again in a minute."

up() {
  case "$(ask feedback/say '{}')" in *'unknown link'*) ;; *) return 1 ;; esac
  case "$(ask kit/unlock '{}')$(ask system/unlock '{}')" in *'"state"'*'"state"'*) return 0 ;; esac
  return 1
}
# --strict stops if the worker was changed on Cloudflare since. Then it runs again in view, and wrangler asks him.
quietly npx wrangler deploy --strict || { say; npx wrangler deploy || stop "The worker didn't go live. What Cloudflare said is above."; }
for try in 1 2 3 4 5 6 7 8 9 10; do up && { answers=yes; break; }; sleep "$PAUSE"; done
[ "${answers:-}" = yes ] || stop "The worker isn't answering for the check-in and both shops yet. Run the same command again in a minute."
say "The worker is live, and both sales pages still answer."

# ---- what buyers get, to him first --------------------------------------------------------------------------------------------
on=$(db "SELECT on_at FROM kit_feedback_switch WHERE on_at IS NOT NULL") || stop "Cloudflare didn't answer. Run the same command again in a minute."
case $on in *'"on_at"'*) say; say "The check-in was already on, and it still is. Nothing else to do."; exit 0 ;; esac

word=$(node -p "require('crypto').randomBytes(32).toString('base64url')")
hash=$(node -p "require('crypto').createHash('sha256').update('$word').digest('base64url')")
db "INSERT INTO kit_feedback_switch (id, sample, sample_at) VALUES (1, '$hash', strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(id) DO UPDATE SET sample = excluded.sample, sample_at = excluded.sample_at" > "$OUT" ||
  stop "Cloudflare didn't answer. Run the same command again in a minute."
case "$(ask feedback/sample "{\"code\":\"$word\"}")" in
  *'"sent":2'*) ;;
  *) stop "The samples didn't go out, so nothing is switched on. Run the same command again in a minute. If it says this twice, tell Claude." ;;
esac

cat << 'END'

Two samples are on their way to your inbox, one for each product. Buyers get
the same email a week after they pay. Press a star in one and write a line,
and your answer comes back to you the way a buyer's would.
END
while :; do
  printf '\nType YES to switch it on for buyers, or STOP to leave it off. '
  read -r typed || typed=STOP
  case $typed in
    YES | yes | Yes) break ;;
    STOP | stop | Stop) stop "It's off, and no buyer is emailed. The same command carries on from here." ;;
  esac
done
db "UPDATE kit_feedback_switch SET on_at = strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id = 1" > "$OUT" || stop "Cloudflare didn't take that, so it's still off. Run the same command again."

next=$(db "SELECT MIN(paid_at) AS paid_at FROM kit_purchases p WHERE live = 1 AND refunded_at IS NULL AND email IS NOT NULL AND paid_at > strftime('%Y-%m-%dT%H:%M:%fZ','now','-14 days') AND NOT EXISTS (SELECT 1 FROM kit_feedback f WHERE f.session = p.session)" |
  node -e "
    let text = ''; process.stdin.on('data', (part) => text += part).on('end', () => {
      const paid = (text.match(/\"paid_at\": *\"([^\"]+)\"/) || [])[1]; if (!paid) return;
      const due = Math.max(Date.parse(paid) + 7 * 864e5, Date.now()), at = new Date(Math.ceil((due - 23 * 6e4) / 36e5) * 36e5 + 23 * 6e4);
      console.log(new Intl.DateTimeFormat('en-AU', { timeZone: 'Australia/Sydney', weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }).format(at));
    });")
say
say "It's on.${next:+ The next one goes out on $next, Sydney time.}"
say "To switch it off: bash $PWD/launch-feedback.sh off"
