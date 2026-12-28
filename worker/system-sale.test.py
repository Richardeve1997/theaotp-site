#!/usr/bin/env python3
"""The whole sale in a real browser, on this Mac: python3 system-sale.test.py [laptop phone slow both safari] [--zip FOLDER] [--pictures FOLDER]

A buyer comes in from a Reel, pays on the pretend Stripe, copies the block, downloads the zip and finds their licence in it. Then the things that
should be refused: a wrong code, too many tries, a fourth browser, an old link, a refunded page. Then somebody who bought the kit as well.
It runs on a laptop and a phone, and takes a picture of each step. Look at them: a step can pass with its picture wrong.
`safari` is the paying, copying, downloading and second-device part again, in the engine Safari uses. It needs port 8000 and Apple's command line tools.

It starts what it needs and stops it again: `wrangler dev` on 8793 with a database and bucket of its own, and system-fake.mjs on 8794. The pages are
handed to the browser straight from this folder under the name http://localhost:8000, the one the shop sells to, so nothing has to be free there.
Nothing reaches the internet: the browser's calls to the live worker are stopped. It needs Google Chrome, and a Python with playwright:
    ~/content-intelligence/.venv/bin/python system-sale.test.py --pictures /tmp/sale
--zip is the folder build.py leaves the download in. Without one, it sells a small stand-in.
The parts don't need each other, so two halves can run at once on ports of their own: `laptop --port 8793` beside `phone slow both --port 8803`."""
import argparse, base64, http.server, io, json, mimetypes, os, re, signal, sqlite3, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request, zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
ask = argparse.ArgumentParser(); ask.add_argument('parts', nargs='*', choices=['laptop', 'phone', 'slow', 'both', 'safari', []]); ask.add_argument('--zip'); ask.add_argument('--pictures'); ask.add_argument('--port', type=int, default=8793); ask = ask.parse_args()
PAGES, SHOP, FAKE = 'http://localhost:8000', f'http://localhost:{ask.port}', f'http://localhost:{ask.port + 1}'
KEYS = {'STRIPE_SECRET_KEY': 'sk_test_fake', 'STRIPE_WEBHOOK_SECRET': 'whsec_fake', 'SYSTEM_STRIPE_WEBHOOK_TEST': 'whsec_fake_system', 'STRIPE_API': FAKE, 'RESEND_API_KEY': 're_fake', 'RESEND_API': FAKE}
NEEDED = ('READ-ME-FIRST.md', 'AGENTS.md', 'CLAUDE.md', 'LICENCE.md', 'setup.sh', 'system')
KIT, SYSTEM = (re.search(r"^export const VERSION = '(.+)';", (HERE / f'{name}.js').read_text(), re.M)[1] for name in ('kit', 'system'))      # the versions that are on sale
WRANGLER = 'npx --no-install wrangler'
PARTS = ['laptop', 'phone', 'slow', 'both', 'safari']
parts = ask.parts or PARTS
work = Path(tempfile.mkdtemp(prefix='aotp-sale-')); shots = Path(ask.pictures or work / 'pictures'); shots.mkdir(parents=True, exist_ok=True)
running, failed = [], []


def step(what, ok, more=''):
    print(('ok    ' if ok else 'FAIL  ') + what + (f'  ({more})' if more != '' else ''), flush=True)
    if not ok: failed.append(what)
    return ok


# ---- the shop, on this Mac ---------------------------------------------------------------------------------------------------
def standins(folder, top, names, version):
    """Small zips with a release.json, in the shape the two upload scripts want."""
    folder.mkdir(); sizes = {}
    for name in names:
        with zipfile.ZipFile(folder / f'{name}-{version}.zip', 'w', zipfile.ZIP_DEFLATED) as z:
            for file in NEEDED: z.writestr(f'{top or name}/{file}', f'A stand-in for {file}\n' * 40)
        sizes[f'{name}-{version}.zip'] = (folder / f'{name}-{version}.zip').stat().st_size
    (folder / 'release.json').write_text(json.dumps({'version': version, 'zips': sizes}))
    return folder


def start():
    env = {**os.environ, 'WRANGLER': WRANGLER, 'WRANGLER_HIDE_BANNER': 'true', 'WRANGLER_SEND_METRICS': 'false', 'CI': '1'}
    here = ['--local', '--persist-to', str(work / 'state')]
    run = lambda *args: subprocess.run(args, cwd=HERE, env=env, check=True, capture_output=True, text=True).stdout.strip()
    run(*WRANGLER.split(), 'd1', 'execute', 'aotp-funnel', *here, '--file=schema.sql')
    print(run('node', 'upload-system.mjs', ask.zip or str(standins(work / 'system', 'content-system', ['aotp-content-system'], SYSTEM)), *here))
    run('node', 'upload-kit.mjs', str(standins(work / 'kit', '', ['aotp-motion-kit', 'motion-library', 'signature-edit-skill', 'brand-from-website-skill'], KIT)), *here)
    log = open(work / 'servers.log', 'w')
    background = lambda args, more={}: running.append(subprocess.Popen(args, cwd=HERE, env={**env, **more}, stdout=log, stderr=log, start_new_session=True))
    background(['node', 'system-fake.mjs'], {'PORT': FAKE.rsplit(':', 1)[1], 'WORKER': SHOP})
    background([*WRANGLER.split(), 'dev', *here, '--port', SHOP.rsplit(':', 1)[1], '--inspector-port', str(ask.port + 2), *[q for name, value in KEYS.items() for q in ('--var', f'{name}:{value}')]])
    for _ in range(60):
        try:
            if '"state"' in call('/system/unlock', {}): return
        except OSError: time.sleep(1)
    sys.exit(f'The local worker never answered. {work}/servers.log says why.')


def stop():
    for one in running:                          # each with everything it started, and nothing else
        try: os.killpg(one.pid, signal.SIGTERM)
        except ProcessLookupError: pass


def call(path, body): return urllib.request.urlopen(urllib.request.Request(SHOP + path, json.dumps(body).encode(), {'Origin': PAGES}), timeout=90).read().decode()
def fetch(url):
    try: r = urllib.request.urlopen(url, timeout=120); return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
def inbox(to): return [m for m in json.loads(fetch(FAKE + '/inbox?json')[1]) if m['to'] == to]
def sql(text, *values):
    """The local database, to make things old without waiting."""
    for file in (work / 'state').rglob('*.sqlite'):
        with sqlite3.connect(file, timeout=10) as db:
            if db.execute("SELECT 1 FROM sqlite_master WHERE name = 'kit_purchases'").fetchone(): return db.execute(text, values).fetchall()
    raise SystemExit('no local database')


# ---- a person with a browser --------------------------------------------------------------------------------------------------
def file_of(url, ranged=''):
    """A file of the site: status, headers, body. Films ask for a piece at a time."""
    file = ROOT / url.split('?')[0].split('#')[0].lstrip('/')
    if file.is_dir(): file = file / 'index.html'
    if not file.exists(): return 404, {}, b''
    body, kind, part = file.read_bytes(), mimetypes.guess_type(file.name)[0] or 'application/octet-stream', re.match(r'bytes=(\d*)-(\d*)', ranged)
    if not part: return 200, {'content-type': kind, 'accept-ranges': 'bytes'}, body
    first, last = int(part[1] or 0), min(int(part[2] or len(body) - 1), len(body) - 1)
    return 206, {'content-type': kind, 'accept-ranges': 'bytes', 'content-range': f'bytes {first}-{last}/{len(body)}'}, body[first:last + 1]
def pages(route):
    """Handed to Chrome under the name localhost:8000."""
    status, headers, body = file_of(route.request.url[len(PAGES):], route.request.headers.get('range', '')); route.fulfill(status=status, headers=headers, body=body)

class Person:
    def __init__(self, chrome, name, phone=False):
        self.name, self.n, self.errors = name, 0, []
        size = dict(viewport={'width': 390, 'height': 844}, device_scale_factor=2, is_mobile=True, has_touch=True) if phone else dict(viewport={'width': 1440, 'height': 860})
        self.phone, self.context = phone, chrome.new_context(**size, accept_downloads=True, permissions=['clipboard-read', 'clipboard-write', 'local-network-access'])  # the last lets a page that came from no server call one on this Mac
        self.context.add_init_script(f"if (location.origin === '{PAGES}') localStorage.aotp_local_api = '{SHOP.rsplit(':', 1)[1]}'")
        self.context.route(PAGES + '/**', pages)
        self.context.route('**/theaotp-gate.theaotp.workers.dev/**', lambda route: route.abort())
        self.tab()

    def tab(self):
        self.page = self.context.new_page(); self.page.set_default_timeout(150000)        # on a busy Mac one answer from the pretend shop has taken 17 seconds
        self.page.on('pageerror', lambda e: self.errors.append(f'{self.name}: {str(e)[:200]}'))
        self.page.on('response', lambda r: r.status == 404 and r.url.startswith(PAGES) and self.errors.append(f'{self.name}: missing {r.url}'))

    def look(self, what, wait=1.2):
        self.page.wait_for_timeout(wait * 1000); self.n += 1
        self.page.screenshot(path=str(shots / f'{self.name}-{self.n:02d}-{what}.jpg'), type='jpeg', quality=82)
        wide = self.page.evaluate('document.documentElement.scrollWidth - innerWidth')
        if wide > 0: step(f'{self.name}: {what} fits the screen', False, f'{wide}px too wide')

    def state(self, name): self.page.wait_for_selector(f'body[data-state={name}]'); return ' '.join(self.page.inner_text('#h1').split())
    def down(self, to):
        """A real scroll, so everything that waits for one turns up."""
        for i in range(1, 25): self.page.evaluate('([to, i]) => { const e = document.querySelector(to), y = e.getBoundingClientRect().top + scrollY - (innerHeight - Math.min(e.offsetHeight, innerHeight)) / 2; scrollTo(0, scrollY + (y - scrollY) * i / 24); }', [to, i]); self.page.wait_for_timeout(40)

    def arrive(self, address='/system/?s=sys-3f9a'):
        """Onto the sales page from a Reel's link, and down to the price. The page only asks for the visit counter on theaotp.com, so it's added here:
        it's what knows which Reel they came from."""
        self.page.goto(PAGES + address); self.page.add_script_tag(url=PAGES + '/f.js'); self.page.wait_for_function('window.AOTPKit && window.aotpCtx'); self.down('.deal-row'); self.page.wait_for_timeout(1500)
    def press(self): self.page.click('.deal-btn')
    def to_pay(self, press=None):
        """The button, and on to the payment page. The page gives the shop 15 seconds, then says nobody was charged and gives the button back, so they press it again."""
        for _ in range(4):
            (press or self.press)()
            for _ in range(100):
                self.page.wait_for_timeout(250)
                if self.page.url.startswith(FAKE + '/pay/'): return self.page.wait_for_url(FAKE + '/pay/**')
                try: late = "you haven't been charged" in self.page.evaluate("[...document.querySelectorAll('[data-buynote]')].map((e) => e.hidden ? '' : e.textContent).join(' ')")
                except Exception: late = False                  # it's on its way to the next page
                if late: break
            print(f'note  {self.name}: the pretend shop took over 15 seconds. The page said nobody was charged, and they pressed again', flush=True)
        raise SystemExit(f'{self.name}: four tries, and the payment page never opened')
    def pay(self, email, how='#pay'): self.page.fill('input[name=email]', email); self.page.click(how); self.page.wait_for_url('**/unlocked/**')
    def ask(self, email, at='/system/unlocked/'):
        """Types the email on the unlocked page, and answers the code that was sent, or nothing."""
        had = len(inbox(email)); self.page.goto(PAGES + at); self.page.wait_for_selector('body:is([data-state=email], [data-state=code])')
        if self.page.evaluate('document.body.dataset.state') == 'code': self.page.click('#other')          # it remembers that one was asked for
        self.state('email'); self.page.fill('#email', email); self.page.click('#ask button[type=submit]'); self.state('code')
        for _ in range(20):
            if len(inbox(email)) > had: return inbox(email)[-1]['subject'][:6]
            time.sleep(.2)
    def type(self, code): self.page.fill('#code', ''); self.page.type('#code', code)     # the sixth digit sends it
    def note(self, words): self.page.wait_for_function('(words) => document.body.innerText.includes(words)', arg=words); return words


def rest(email): sql("UPDATE kit_codes SET made_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 minutes') WHERE made_at > strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-2 minutes')")   # one code a minute
wrong = lambda code: str((int(code) + 1) % 1000000).zfill(6)


# ---- the sale -----------------------------------------------------------------------------------------------------------------
def a_shut_shop(chrome, phone):
    """What the button says when there's no checkout behind it."""
    who = Person(chrome, 'phone-shut' if phone else 'laptop-shut', phone)
    answer = {'status': 503}
    who.context.route(SHOP + '/system/checkout', lambda route: route.abort() if answer['status'] == 'gone' else route.fulfill(status=answer['status'], body='{"error":"not open yet","why":"no key"}', headers={'access-control-allow-origin': PAGES, 'content-type': 'application/json'}))
    who.arrive(); step(f'{who.name}: people who bought it have a way back in, and buy.js adds none to a page with its own', [who.page.locator('.deal-had a[href="unlocked/"]').count(), who.page.locator('[data-buybox] .had').count()] == [1, 0])
    step(f'{who.name}: what else they need, and what it costs, is one link away from the price', [who.page.locator('.deal-had a[href="#before"]').count(), who.page.locator('#before details').first.get_attribute('open') is not None] == [1, True])
    who.look('before'); who.press(); step(f'{who.name}: a shut shop says so', bool(who.note("The checkout isn't open yet. Please check back soon."))); who.look('not-open')
    answer['status'] = 'gone'; who.press(); step(f'{who.name}: no answer says nobody was charged', bool(who.note("you haven't been charged"))); who.look('no-answer')
    step(f'{who.name}: the button is itself again', who.page.inner_text('.deal-btn') == 'Get the system')
    return who


def a_sale(chrome, phone):
    name = 'phone' if phone else 'laptop'; email = f'sam.reid.{name}@example.com'
    who = Person(chrome, name, phone); page = who.page
    who.arrive(); who.look('sales-page'); who.to_pay(); said = page.inner_text('body')
    step(f'{name}: the button opens the checkout for the right thing', 'AOTP Content System, 59.00 USD' in said); who.look('pretend-stripe', .3)
    page.click('#back'); page.wait_for_url('**/system/#price'); page.wait_for_function('window.AOTPKit'); page.wait_for_timeout(2500); who.look('changed-their-mind')
    who.arrive(); who.to_pay(); who.pay(email); back = page.url
    step(f'{name}: it opens by itself after paying', who.state('open') == "It's yours."); page.wait_for_timeout(1500); who.look('its-yours', 2)
    step(f'{name}: the address no longer has the payment in it', page.url == PAGES + '/system/unlocked/', page.url)
    row = sql('SELECT product, ref, src, amount, session FROM kit_purchases WHERE email = ?', email)
    step(f'{name}: one sale, written down as the content system, with the Reel that sent them', [(r[0], r[2], r[3]) for r in row] == [('aotp-content-system', 'sys-3f9a', 5900)], row[0][1])
    ref, session = row[0][1], row[0][4]
    mail = inbox(email); step(f'{name}: one email, saying where the page is', len(mail) == 1 and '/system/unlocked/' in mail[0]['text'] and ref in mail[0]['text'] and '?s=' not in mail[0]['text'], mail[0]['subject'])

    if phone: who.down('#block')
    else:
        page.click('[data-down]'); page.wait_for_function('() => new Promise((done) => { const y = scrollY; setTimeout(() => done(y > 0 && y === scrollY), 250); })')
        step(f'{name}: "Set it up" lands on the block, with its heading and the Copy button both in view', page.evaluate('["#h-paste", "#copy"].every((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })'))
    who.look('the-block'); step(f'{name}: their own link is in the message before they copy it', re.search(r'http\S+/system/get/\S+', page.inner_text('#block')) is not None); page.click('#copy'); page.wait_for_selector('#copyword:text-is("Copied")')
    clip = page.evaluate('navigator.clipboard.readText()'); link = re.search(r'http\S+/system/get/\S+', clip)[0]; who.look('copied')
    step(f'{name}: Copy gives a finished block', '{{' not in clip and 'what my videos should look like' in clip and 'your own download link' not in clip and '"content-system"' in clip)
    got, raw = fetch(link); inside = zipfile.ZipFile(io.BytesIO(raw)); licence = inside.read(f'content-system/LICENCE-{ref}.txt').decode()
    step(f'{name}: the link in it gives an agent the whole zip', got == 200 and inside.testzip() is None, f'{len(inside.namelist())} files')
    step(f'{name}: with their licence in it', ref in licence and 'Licensed to one person' in licence and 's***' in licence and email not in licence and [n for n in inside.namelist() if 'LICENCE-' in n] == [f'content-system/LICENCE-{ref}.txt'])

    who.down('#grid .f'); who.look('download-card', 2)
    with page.expect_download() as d: page.click('#grid .f button')
    d.value.save_as(work / f'{name}.zip'); who.look('downloading')
    step(f'{name}: the Download button gives the same zip', sorted(zipfile.ZipFile(work / f'{name}.zip').namelist()) == sorted(inside.namelist()), d.value.suggested_filename)
    who.down('.next'); who.look('what-happens-next')
    page.reload(); step(f'{name}: it stays open in this browser', who.state('open') == "It's yours.")
    return who, email, back, link, ref, session


def refusals(chrome, first, email, back, link, ref, session, phone):
    name = first.name
    friend = Person(chrome, f'{name}-friend', phone); friend.page.goto(back)
    step(f"{name}: a friend with the buyer's address is asked for the email", 'Open' in friend.state('elsewhere')); friend.look('passed-on-address')

    second = Person(chrome, f'{name}-second', not phone); second.page.goto(PAGES + '/system/unlocked/'); second.state('email'); second.look('type-your-email')
    code = second.ask(email); second.look('check-your-email')
    second.type(wrong(code)); second.note("That isn't the code. You have 4 more tries."); second.look('wrong-code', .5)
    friend_try = json.loads(friend.page.evaluate("async ([shop, code]) => (await fetch(shop + '/system/enter', { method: 'POST', body: JSON.stringify({ browser: AOTPKit.secret(), code }) })).text()", [SHOP, code]))
    step(f"{name}: the code does nothing in a browser that didn't ask for it", friend_try == {'problem': 'over'}, friend_try)
    second.type(code); step(f'{name}: the right code opens it on a second device', second.state('open') == "It's yours."); second.look('open-on-the-second', 2.5)
    second.page.reload(); second.state('open')

    rest(email); third = Person(chrome, f'{name}-third', phone); code = third.ask(email)
    for left in ('4 more tries', '3 more tries', '2 more tries', '1 more try'): third.type(wrong(code)); third.note(left)
    third.type(wrong(code)); third.page.wait_for_timeout(1200); third.look('too-many-tries', .5); said = third.page.inner_text('body')
    third.type(code); third.page.wait_for_timeout(1500)
    step(f'{name}: after five wrong codes the right one is too late', third.page.evaluate('document.body.dataset.state') != 'open', re.search(r'[^\n]*code[^\n]*new[^\n]*|[^\n]*new[^\n]*code[^\n]*', said)[0].strip()[:90])
    rest(email); third.type(third.ask(email)); third.state('open')

    # Three are open now. The first has gone longest without a visit, so a fourth closes that one.
    sql("UPDATE kit_browsers SET seen_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-3 days') WHERE session = ? AND rowid = (SELECT MIN(rowid) FROM kit_browsers WHERE session = ?)", session, session)
    rest(email); fourth = Person(chrome, f'{name}-fourth', phone); fourth.type(fourth.ask(email)); fourth.state('open')
    first.page.click('#copy'); step(f'{name}: a fourth browser closes the first', first.state('closed') == 'Open your system.'); first.look('closed-by-a-fourth')
    step(f'{name}: and three stay open', sql('SELECT COUNT(*) FROM kit_browsers WHERE session = ?', session)[0][0] == 3)

    used = [fetch(link)[0] for _ in range(4)]; step(f'{name}: a link is good for four downloads', used == [200, 200, 200, 410], used)
    second.page.click('#copy'); second.page.wait_for_selector('#copyword:text-is("Copied")'); fresh = re.search(r'http\S+/system/get/\S+', second.page.evaluate('navigator.clipboard.readText()'))[0]
    sql("UPDATE kit_links SET made_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-61 minutes')"); got, said = fetch(fresh)
    step(f'{name}: and for an hour', got == 410 and b'press Copy again' in said, got); second.page.goto(fresh); second.look('expired-link', .5); second.page.goto(PAGES + '/system/unlocked/'); second.state('open')

    fetch(f'{FAKE}/refund/{session}'); second.page.click('#copy'); step(f'{name}: a refund closes a page that was open', second.state('refunded') == 'Refunded.'); second.look('refunded')
    third.page.reload(); step(f'{name}: and the others', third.state('refunded') == 'Refunded.')
    rest(email); late = Person(chrome, f'{name}-late', phone); step(f'{name}: and no code goes to that address any more', late.ask(email) is None)
    return [friend, second, third, fourth, late]


def slow_money(chrome):
    who = Person(chrome, 'slow'); email = 'slow@example.com'; who.arrive(); who.to_pay(); session = who.page.url.rsplit('/', 1)[1]
    who.pay(email, '#slow'); step("slow: a bank payment that hasn't landed waits", who.state('pending') == 'Almost there.' and not inbox(email)); who.look('almost-there')
    fetch(f'{FAKE}/land/{session}'); step('slow: and the page opens by itself when it does', who.state('open') == "It's yours." and len(inbox(email)) == 1)
    return who


def both(chrome):
    """One person, one email, one browser, and both things bought."""
    who = Person(chrome, 'both'); email = 'both@example.com'; page = who.page
    who.arrive(); who.to_pay(); who.pay(email); who.state('open')
    page.goto(PAGES + '/kit/'); page.wait_for_function('window.AOTPKit'); who.to_pay(lambda: page.evaluate('() => { AOTPKit.buy(); }'))
    step('both: the kit is still sold for its own price', 'AOTP Motion Kit, 49.00 USD' in page.inner_text('body')); who.pay(email); who.state('open')
    step("both: the kit's page opened, not this one", page.url == PAGES + '/kit/unlocked/' and [m['subject'] for m in inbox(email)] == ['Your content system page', 'Your motion kit page'], page.url); who.look('the-kits-page', 2)
    other = Person(chrome, 'both-second'); system_code = other.ask(email); other.page.goto(PAGES + '/kit/unlocked/'); kit_code = other.ask(email, '/kit/unlocked/')
    step('both: one code for each, asked for one after the other', bool(system_code and kit_code), ' / '.join(re.sub(r'\d', '#', m['subject']) for m in inbox(email)[2:]))
    other.type(system_code); other.note("That isn't the code"); step("both: the system's code doesn't open the kit", other.page.evaluate('document.body.dataset.state') == 'code'); other.look('wrong-shop')
    other.type(kit_code); other.state('open'); other.page.goto(PAGES + '/system/unlocked/'); other.page.wait_for_selector('body:is([data-state=code], [data-state=email])')
    step("both: and the kit's code didn't open the system", True, other.page.evaluate('document.body.dataset.state')); other.type(system_code); step('both: each code opens its own', other.state('open') == "It's yours.")
    sale = dict(sql('SELECT product, session FROM kit_purchases WHERE email = ?', email)); fetch(f"{FAKE}/refund/{sale['aotp-motion-kit']}")
    page.reload(); step('both: refunding the kit closes the kit', who.state('refunded') == 'Refunded.'); page.goto(PAGES + '/system/unlocked/'); step('both: and leaves the system open', who.state('open') == "It's yours.")
    page.click('#copy'); page.wait_for_selector('#copyword:text-is("Copied")'); step('both: downloads and all', fetch(re.search(r'http\S+/system/get/\S+', page.evaluate('navigator.clipboard.readText()'))[0])[0] == 200)
    return [who, other]


# ---- Safari --------------------------------------------------------------------------------------------------------------------
class Files(http.server.BaseHTTPRequestHandler):
    """The same files from a real address, because Safari can't be handed them the way Chrome is."""
    protocol_version = 'HTTP/1.1'
    def do_GET(self):
        status, headers, body = file_of(self.path, self.headers.get('range', '')); self.send_response(status); [self.send_header(*h) for h in {**headers, 'content-length': str(len(body)), 'cache-control': 'no-store'}.items()]; self.end_headers()
        try: self.wfile.write(body)
        except OSError: pass                                       # the page went somewhere else before a film had finished
    def log_message(self, *_): pass


class Safari:
    def __init__(self, name, wide, high):
        tool = work / 'safari'; self.name, self.n = name, 0
        if not tool.exists(): subprocess.run(['swiftc', '-O', str(HERE / 'system-safari.swift'), '-o', str(tool)], check=True, capture_output=True)
        self.tool = subprocess.Popen([str(tool), str(wide), str(high)], stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, text=True, start_new_session=True); running.append(self.tool)
        if (said := self.tool.stdout.readline().strip()) != 'ready': raise RuntimeError(f"{name}: Safari's engine didn't start: {said}")
        self.go('/system/terms/'); self.do(f"localStorage.aotp_local_api = '{SHOP.rsplit(':', 1)[1]}'")
    def tell(self, verb, what=''):
        self.tool.stdin.write(f'{verb} {what}'.strip() + '\n'); self.tool.stdin.flush(); said = (self.tool.stdout.readline() or 'BAD it closed').strip()
        if said.startswith('BAD'): raise RuntimeError(f'{self.name}: {verb} {what[:120]}: {said[:300]}')
        return said
    def go(self, address): self.tell('go', PAGES + address)
    def do(self, js): self.tell('do', js)
    def wait(self, js): self.tell('wait', js)
    def says(self, js): return self.tell('say', 'return ' + js)
    def state(self, name): self.wait(f"document.body.dataset.state === '{name}'"); return self.says("document.querySelector('#h1').innerText").strip()
    def look(self, what, wait=1.5): time.sleep(wait); self.n += 1; self.tell('snap', str(shots / f'{self.name}-{self.n:02d}-{what}.jpg'))
    def to_pay(self):
        for _ in range(4):
            self.do("document.querySelector('.deal-btn').click()"); self.wait(f"""location.href.startsWith('{FAKE}/pay/') || [...document.querySelectorAll('[data-buynote]')].some((e) => !e.hidden && e.textContent.includes("haven't been charged"))""")
            if self.says('location.href').startswith(FAKE + '/pay/'): return
            print(f'note  {self.name}: the pretend shop took over 15 seconds. The page said nobody was charged, and they pressed again', flush=True)
        raise RuntimeError(f'{self.name}: four tries, and the payment page never opened')
    def copied(self):
        """Press Copy, and read what arrived. This is the Mac's own clipboard, so it waits until nobody has touched the Mac for a minute, and puts back what was there."""
        for _ in range(60):
            if int(re.search(r'"HIDIdleTime" = (\d+)', subprocess.run(['ioreg', '-c', 'IOHIDSystem'], capture_output=True, text=True).stdout)[1]) > 60e9: break
            time.sleep(10)
        else: raise RuntimeError(f"{self.name}: somebody is using this Mac, so its clipboard wasn't borrowed. Try again later")
        self.tell('keep')
        try:
            self.do("document.querySelector('#copy').click()"); self.wait("document.querySelector('#copyword').textContent !== 'Copying'"); word = self.says("document.querySelector('#copyword').textContent")
            return word, base64.b64decode(self.tell('clip')).decode()
        finally: self.tell('back')


def in_safari(name, wide, high):
    who = Safari(name, wide, high); email = f'{name}@example.com'
    who.go('/system/'); who.wait('window.AOTPKit'); who.look('sales-page', 3); who.to_pay(); who.do(f"document.querySelector('input[name=email]').value = '{email}'; document.querySelector('#pay').click()")
    step(f'{name}: it opens by itself after paying', who.state('open') == "It's yours."); who.look('its-yours', 3)
    who.wait("/system\\/get\\//.test(document.querySelector('#block').innerText)"); who.do("document.querySelector('#h-paste').scrollIntoView()"); who.look('the-block', 2)
    word, clip = who.copied(); who.look('copied', .3); link = re.search(r'http\S+/system/get/\S+', clip)
    step(f'{name}: Copy gives a finished block', word == 'Copied' and link and '{{' not in clip and 'what my videos should look like' in clip and 'your own download link' not in clip, f'{word}, {len(clip)} letters')
    got, raw = fetch(link[0]); inside = zipfile.ZipFile(io.BytesIO(raw)); step(f'{name}: the link in it gives an agent the whole zip', got == 200 and inside.testzip() is None, f'{len(inside.namelist())} files')
    file = work / f'{name}.zip'; who.tell('down', str(file)); who.do("document.querySelector('#grid').scrollIntoView({block: 'center'})"); who.look('download-card', 2); who.do("document.querySelector('#grid .f button').click()")
    for _ in range(240):
        if (saved := who.tell('downloaded')).endswith('.zip'): break
        time.sleep(.5)
    step(f'{name}: the Download button gives the same zip', file.exists() and sorted(zipfile.ZipFile(file).namelist()) == sorted(inside.namelist()), saved)
    second = Safari(f'{name}-second', wide, high); second.go('/system/unlocked/'); second.state('email'); had = len(inbox(email)); second.do(f"document.querySelector('#email').value = '{email}'; document.querySelector('#ask button[type=submit]').click()"); second.state('code')
    while len(inbox(email)) == had: time.sleep(.3)
    code = inbox(email)[-1]['subject'][:6]; second.look('check-your-email'); second.do(f"const e = document.querySelector('#code'); e.focus(); e.value = '{code}'; e.dispatchEvent(new Event('input', {{bubbles: true}}))")
    step(f'{name}: the code opens it on a second device', second.state('open') == "It's yours."); second.look('open-on-the-second', 2.5)
    errors = [e for e in (who.tell('errors'), second.tell('errors')) if e]; step(f'{name}: no page had an error', not errors, '; '.join(errors)[:500])


people, start_at = [], time.time()
try:
    start()
    with sync_playwright() as p:
        chrome = p.chromium.launch(channel='chrome', args=['--force-color-profile=srgb', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required'])
        for phone in (size == 'phone' for size in ('laptop', 'phone') if size in parts):
            people.append(a_shut_shop(chrome, phone))
            sale = a_sale(chrome, phone); people.append(sale[0]); people += refusals(chrome, *sale, phone)
        if 'slow' in parts: people.append(slow_money(chrome))
        if 'both' in parts: people += both(chrome)
        if 'safari' in parts:
            files = http.server.ThreadingHTTPServer(('127.0.0.1', int(PAGES.rsplit(':', 1)[1])), Files); threading.Thread(target=files.serve_forever, daemon=True).start()
            in_safari('safari', 1440, 860); in_safari('iphone', 390, 844)
        errors = [e for who in people for e in who.errors]; step('no page had an error or a missing file', not errors, '; '.join(dict.fromkeys(errors))[:600])
        print(f"\n{'All of it works' if not failed else f'{len(failed)} FAILED'}, in {time.time() - start_at:.0f}s. The pictures are in {shots}", flush=True)
        stop(); os._exit(1 if failed else 0)                     # closing the installed Chrome can hang, so it's left to end with this
except Exception as error:
    print(f'\nStopped: {type(error).__name__}: {str(error)[:1500]}\nThe servers said (the end of it): {(work / "servers.log").read_text()[-600:] if (work / "servers.log").exists() else ""}', flush=True)
    stop(); os._exit(1)
except BaseException: stop(); raise
