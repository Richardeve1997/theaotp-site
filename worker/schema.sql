-- aotp-funnel (Cloudflare D1): the web half of the Instagram -> kit page -> email funnel.
-- The Instagram half (comment, follow gate, DM, link click) lives in Zernio's automation
-- logs and is joined at report time by bin/funnel_report.py in content-intelligence.
--
-- Apply:  npx wrangler d1 execute aotp-funnel --remote --file=schema.sql

CREATE TABLE IF NOT EXISTS events (
  id    INTEGER PRIMARY KEY AUTOINCREMENT,
  ts    TEXT NOT NULL,   -- ISO 8601 UTC
  vid   TEXT NOT NULL,   -- anonymous browser id minted by /f.js
  type  TEXT NOT NULL,   -- visit | unlock | email | click | scroll | time
  page  TEXT,            -- kit page path, e.g. /fix/
  src   TEXT,            -- campaign code from ?s= (one code per Zernio rule, so per Reel)
  token TEXT,            -- per-person link token from ?t= (reserved: needs our own DM sender)
  label TEXT,            -- click target, scroll depth, seconds engaged, new|returning
  meta  TEXT             -- JSON: referrer, query string, returning visitor
);
CREATE INDEX IF NOT EXISTS events_src_type ON events (src, type);
CREATE INDEX IF NOT EXISTS events_vid ON events (vid);
CREATE INDEX IF NOT EXISTS events_ts ON events (ts);

CREATE TABLE IF NOT EXISTS visitors (
  vid        TEXT PRIMARY KEY,
  first_seen TEXT NOT NULL,
  last_seen  TEXT NOT NULL,
  email      TEXT,       -- set when the gate form succeeds; never sent back to a browser
  email_ts   TEXT,
  first_src  TEXT,
  first_page TEXT,
  last_src   TEXT
);
CREATE INDEX IF NOT EXISTS visitors_email ON visitors (email);

-- The AOTP list, kept by us since 2026-10-10 (Rich: "switch to collecting the emails ourselves and
-- using resend to eventually send emails"). Shaped like Flywheel's subscribers and consent_records
-- (Flywheel ADR 0008) so it moves across in one import when Flywheel's Resend sending goes live.
-- Old Buttondown subscribers come in through content-intelligence bin/list_import_buttondown.py.
CREATE TABLE IF NOT EXISTS subscribers (
  email           TEXT PRIMARY KEY,   -- trimmed, lower case
  status          TEXT NOT NULL,      -- subscribed | pending | unsubscribed | suppressed (see worker.js)
  subscribed_at   TEXT NOT NULL,      -- first signup, ISO 8601 UTC
  last_signup_at  TEXT NOT NULL,
  unsubscribed_at TEXT,
  source          TEXT NOT NULL,      -- gate | buttondown | manual (added by hand, with its consent record)
  buttondown_type TEXT                -- the Buttondown type an imported address had
);
CREATE INDEX IF NOT EXISTS subscribers_status ON subscribers (status);

-- One row per signup, never changed: the words the visitor pressed, where and when.
CREATE TABLE IF NOT EXISTS consent_records (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT NOT NULL,
  method        TEXT NOT NULL,   -- guide_gate | homepage_form | buttondown_import | manual
  wording       TEXT,            -- the button on the live page, never taken from the request
  page          TEXT,            -- kit page path, e.g. /ai-pm/
  campaign_code TEXT,            -- ?s= from the DM link (one per Reel)
  link_token    TEXT,            -- ?t= per-person token (reserved)
  visitor_id    TEXT,            -- f.js visitor id, joins to visitors / events
  given_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS consent_records_email ON consent_records (email, given_at);

-- "Work with me" notes from the homepage form, since 2026-12-09 (Rich: "just capture email in data base"). One row per
-- note, never changed. Kept apart from subscribers: asking about work is not signing up for the newsletter.
-- Read them: npx wrangler d1 execute aotp-funnel --remote --command "SELECT * FROM enquiries ORDER BY id DESC LIMIT 20"
CREATE TABLE IF NOT EXISTS enquiries (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  received_at   TEXT NOT NULL,   -- ISO 8601 UTC
  email         TEXT NOT NULL,   -- trimmed, lower case
  business      TEXT,            -- "Hi Rich, I ..." as typed, up to 120 characters
  ideas         TEXT,            -- "I want your help using AI to ..." as typed, up to 600 characters
  page          TEXT,            -- the page the form was on, e.g. /
  campaign_code TEXT,            -- ?s= when /f.js is on the page
  visitor_id    TEXT             -- f.js visitor id when /f.js is on the page
);
CREATE INDEX IF NOT EXISTS enquiries_received ON enquiries (received_at);

-- What people typed into that form and didn't send, since 2026-12-31 (Rich: "can we just in future record whatever is fillled in
-- so far?"). One row per form, holding the newest words. A line on the form tells them. Sending the note sets sent_at and empties the
-- row, and clearing the form deletes it. A table of its own, so a count of `enquiries` is still a count of notes sent.
-- Who to follow up, newest first, with the address they gave for a guide when they left none here:
--   npx wrangler d1 execute aotp-funnel --remote --command "SELECT d.updated_at, d.email, v.email AS guide_email, d.business, d.ideas, d.pressed, d.campaign_code FROM enquiry_drafts d LEFT JOIN visitors v ON v.vid = d.visitor_id WHERE d.sent_at IS NULL ORDER BY d.updated_at DESC LIMIT 20"
CREATE TABLE IF NOT EXISTS enquiry_drafts (
  id            TEXT PRIMARY KEY,   -- made by the page, 32 hex characters
  started_at    TEXT NOT NULL,      -- ISO 8601 UTC
  updated_at    TEXT NOT NULL,
  sent_at       TEXT,               -- when the finished note came in: its words are in `enquiries`, and none are left here
  email         TEXT,               -- as typed, so it can be half an address
  business      TEXT,
  ideas         TEXT,
  pressed       INTEGER NOT NULL DEFAULT 0,   -- 1 when they pressed the button and a line was missing
  page          TEXT,
  campaign_code TEXT,               -- ?s= or the guide that sent them, guide-<slug>
  visitor_id    TEXT
);
CREATE INDEX IF NOT EXISTS enquiry_drafts_updated ON enquiry_drafts (updated_at);

-- The motion kit (kit.js), since 2026-12-22. One row per paid Stripe Checkout Session, written from what Stripe answers, never from
-- what a page sends. Nothing in these tables opens anything by itself: secrets, codes and links are kept only as hashes.
-- Anything else sold from these tables needs a product id of its own: kit.js only looks at rows with the kit's.
-- CREATE TABLE IF NOT EXISTS leaves a table that's already there as it is, so once this is live a new column needs an ALTER TABLE too.
-- Sales so far: npx wrangler d1 execute aotp-funnel --remote --command "SELECT paid_at, product, src, ref, amount, currency, refunded_at, downloads FROM kit_purchases WHERE live = 1 ORDER BY paid_at DESC LIMIT 20"
CREATE TABLE IF NOT EXISTS kit_purchases (
  session           TEXT PRIMARY KEY,           -- Stripe Checkout Session, cs_live_... or cs_test_...
  product           TEXT NOT NULL DEFAULT 'aotp-motion-kit',  -- what was bought: metadata.product on that session
  ref               TEXT NOT NULL,              -- the order number the buyer sees, AOTP-7K3MQ2XD: on their page, in their email and in every zip
  email             TEXT,                       -- what the buyer typed at Stripe, lower case. Codes go here
  amount            INTEGER NOT NULL,           -- cents they paid, tax included
  currency          TEXT NOT NULL,
  live              INTEGER NOT NULL,           -- 1 real money, 0 a test purchase
  payment_intent    TEXT,                       -- how a refund finds its row
  browser           TEXT,                       -- hash of the paying browser's secret. Empty: the first browser to come back is let in
  src               TEXT,                       -- the Reel that sent them, the ?s= code on its link. Empty when they came another way
  paid_at           TEXT NOT NULL,              -- ISO 8601 UTC
  opened_at         TEXT,                       -- when the address Stripe sends them back to was used up
  welcomed_at       TEXT,                       -- when they were emailed where their page is
  refunded_at       TEXT,                       -- set by a full refund, and closes everything
  downloads         INTEGER NOT NULL DEFAULT 0, -- all of them, ever
  last_download_at  TEXT,
  day_downloads     INTEGER NOT NULL DEFAULT 0, -- on the day of last_download_at (UTC)
  version           TEXT,                       -- the version of the last download
  version_downloads INTEGER NOT NULL DEFAULT 0  -- downloads of that version
);
CREATE INDEX IF NOT EXISTS kit_purchases_intent ON kit_purchases (payment_intent);
CREATE INDEX IF NOT EXISTS kit_purchases_email ON kit_purchases (email);

-- The browsers a purchase is open in: the one that paid, and any that entered a code.
CREATE TABLE IF NOT EXISTS kit_browsers (
  browser  TEXT NOT NULL,   -- hash of the secret that browser keeps
  session  TEXT NOT NULL,   -- kit_purchases.session
  made_at  TEXT NOT NULL,
  seen_at  TEXT NOT NULL,   -- its last visit: the longest without one closes first
  PRIMARY KEY (browser, session)
);
CREATE INDEX IF NOT EXISTS kit_browsers_session ON kit_browsers (session);

-- One row per code asked for, bought or not. Gone a day later.
CREATE TABLE IF NOT EXISTS kit_codes (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  browser  TEXT NOT NULL,   -- the browser that asked, and the only one the code works in
  email    TEXT NOT NULL,   -- keyed hash of the address, for the limits
  code     TEXT NOT NULL,   -- hash of the code, keyed with the browser's own secret
  made_at  TEXT NOT NULL,
  tries    INTEGER NOT NULL DEFAULT 0,
  used_at  TEXT,
  session  TEXT             -- the purchase it opens. Empty when the address didn't buy the kit
);
CREATE INDEX IF NOT EXISTS kit_codes_browser ON kit_codes (browser);
CREATE INDEX IF NOT EXISTS kit_codes_email ON kit_codes (email, made_at);

-- One row per download link. Gone a day later.
CREATE TABLE IF NOT EXISTS kit_links (
  link     TEXT PRIMARY KEY,  -- hash of the link
  session  TEXT NOT NULL,
  file     TEXT NOT NULL,     -- the one file it downloads
  made_at  TEXT NOT NULL,
  uses     INTEGER NOT NULL DEFAULT 0
);

-- One row: can codes be emailed? The checkout stays shut until they can.
CREATE TABLE IF NOT EXISTS kit_mail (
  id          INTEGER PRIMARY KEY CHECK (id = 1),
  works_with  TEXT,           -- keyed hash of the sender address an email last went out with
  problem     TEXT,           -- why the last email was refused, when it means none can go out
  at          TEXT NOT NULL
);

-- The check-in a week after a sale, since 2026-12-27 (feedback.js). One row per sale that's been asked about, so nobody is asked twice.
-- What buyers said: npx wrangler d1 execute aotp-funnel --remote --command "SELECT product, stars, reason, stars_at FROM kit_feedback WHERE stars IS NOT NULL AND session NOT LIKE 'sample-%' ORDER BY stars_at DESC"
CREATE TABLE IF NOT EXISTS kit_feedback (
  session    TEXT PRIMARY KEY,           -- kit_purchases.session, or sample-<product> for the ones that go to Rich
  product    TEXT NOT NULL,
  link       TEXT NOT NULL,              -- hash of the code in that email's links
  asked_at   TEXT NOT NULL,              -- ISO 8601 UTC, like the rest
  stars      INTEGER,                    -- 1 to 5
  how        TEXT,                       -- email: a star in the email. page: pressed on the page, which wins. robot: a scanner opened several, so none counts
  stars_at   TEXT,
  reason     TEXT,                       -- as typed, up to 2,000 characters
  reason_at  TEXT,
  told_at    TEXT,                       -- when Rich was last emailed about it
  told       INTEGER NOT NULL DEFAULT 0  -- how many times
);
CREATE UNIQUE INDEX IF NOT EXISTS kit_feedback_link ON kit_feedback (link);

-- One row. on_at empty: no buyer is emailed. sample: hash of a code that sends Rich one sample of each email, once.
CREATE TABLE IF NOT EXISTS kit_feedback_switch (
  id         INTEGER PRIMARY KEY CHECK (id = 1),
  on_at      TEXT,
  sample     TEXT,
  sample_at  TEXT
);
