#!/usr/bin/env python3
"""Runs launch.sh in a real terminal against stand-ins.   python3 launch.test.py [part of a test's name]

`npx` and `curl` on the PATH are this file: they keep a pretend Cloudflare, Stripe and Resend in a temp folder, write down what they were
asked, and refuse anything they don't know. git is real, with a pretend origin next to it. Nothing here reaches the internet.
The keys are made up. The stand-in for `npx wrangler secret put` insists on a terminal, as the real prompt does, and keeps only a hash.
"""
import hashlib, json, os, pty, re, select, shutil, signal, subprocess, sys, tempfile, termios, time, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SHOP_TABLES = (HERE / 'schema.sql').read_text().count('\nCREATE TABLE IF NOT EXISTS kit_')      # what the shop keeps, and what launch counts
GATE = 'https://theaotp-gate.theaotp.workers.dev/kit/'
OTHER = 'https://theaotp-gate.theaotp.workers.dev/system/checkout'  # the content system's, on the same worker and the same Stripe key
SITE, LOCAL = 'https://theaotp.com', 'http://localhost:'
sha = lambda text: hashlib.sha256(text.encode()).hexdigest()


# ---- the stand-ins ------------------------------------------------------------------------------------------------------------
class Cloud:
    """What the pretend Cloudflare, Stripe and Resend know: one JSON file, so every call sees what the one before it did."""
    def __init__(self, folder):
        self.folder, self.file = Path(folder), Path(folder) / 'cloud.json'
        self.now = json.loads(self.file.read_text()) if self.file.exists() else {}

    def __getitem__(self, name): return self.now.get(name)

    def set(self, **changes):
        self.now.update(changes)
        self.file.write_text(json.dumps(self.now))

    def log(self, line):
        with open(self.folder / 'calls.log', 'a') as calls: calls.write(line + '\n')


def fail(why):
    print(why, file=sys.stderr)
    sys.exit(1)


def npx(cloud, args):
    cloud.log('npx ' + ' '.join(args))
    if args[:1] != ['wrangler']: fail('not wrangler')
    said, args = ' '.join(args[1:]), args[1:]
    if cloud['breaks'] and re.search(cloud['breaks'], said): fail('Something went wrong at Cloudflare.')
    if args[0] == 'login': return cloud.set(signed_in=bool(cloud['allows']))
    if not cloud['signed_in']: fail('Not logged in.')
    if said == 'whoami --json': return print('{"loggedIn": true}')
    if said == 'secret list': return print(json.dumps([{'name': name, 'type': 'secret_text'} for name in cloud['secrets'] or {}], indent=2))
    if args[:2] == ['secret', 'put'] and len(args) == 3: return secret_put(cloud, args[2])
    if said == 'r2 bucket info aotp-motion-kit': return None if cloud['bucket'] else fail('The specified bucket does not exist.')
    if said == 'r2 bucket create aotp-motion-kit': return cloud.set(bucket=True)
    if args[:2] == ['r2', 'object'] and args[-1] == '--remote':
        kept, path = cloud.folder / 'bucket' / args[3].split('/')[1], args[args.index('--file') + 1]
        if args[2] == 'put': kept.parent.mkdir(exist_ok=True); return shutil.copy(path, kept) and None
        return shutil.copy(kept, path) and None if kept.exists() else fail('The specified key does not exist.')
    if said.startswith('d1 execute aotp-funnel --remote --json --command SELECT COUNT(*)'):
        return print(json.dumps([{'results': [{'n': SHOP_TABLES if cloud['tables'] else 0}], 'success': True}], indent=2))
    if said == 'd1 execute aotp-funnel --remote --yes --file=schema.sql': return cloud.set(tables=True)
    if said == 'deploy --strict': return fail('Aborting the upload operation because of conflicts.') if cloud['conflict'] else cloud.set(deployed=True)
    if said == 'deploy':
        if cloud['conflict'] and input('Would you like to continue? (y/n) ') != 'y': return None
        return cloud.set(deployed=True)
    fail(f'The stand-in for wrangler does not know: {said}')


def secret_put(cloud, name):
    """Asks the way wrangler does: only at a terminal, a star for every letter, and Ctrl-C calls it off."""
    if not sys.stdin.isatty() or not sys.stdout.isatty(): fail(f'{name}: this has to be typed at a terminal')
    time.sleep(cloud['slow'] or 0)
    was, key = termios.tcgetattr(0), ''
    raw = termios.tcgetattr(0)
    raw[0] &= ~termios.ICRNL
    raw[3] &= ~(termios.ECHO | termios.ICANON | termios.ISIG)
    termios.tcsetattr(0, termios.TCSADRAIN, raw)
    try:
        print('? Enter a secret value: ', end='', flush=True)
        while (letter := os.read(0, 1).decode()) not in ('\r', '\n'):  # wrangler takes either, so a Return typed early counts
            if letter in ('\x03', ''): sys.exit(1)
            key += letter
            print('*', end='', flush=True)
    finally:
        termios.tcsetattr(0, termios.TCSADRAIN, was)
        print()
    kind = 'id' if key.startswith('we_') else 'refused' if 'wrong' in key else 'test' if '_test_' in key else 'live' if '_live_' in key else 'other'
    cloud.set(secrets={**(cloud['secrets'] or {}), name: [sha(key), kind]})
    print(f'Success! Uploaded secret {name}')


def curl(cloud, args):
    url = args[-1]
    if url.startswith(LOCAL): os.execv('/usr/bin/curl', ['curl', *args])
    origin = next((arg[8:] for arg in args if arg.startswith('Origin: ')), '')
    cloud.log(f'curl {url} {origin}'.strip())
    if url == GATE + 'unlock': return print('{"state":"email"}' if cloud['deployed'] else '{"error":"not found"}', end='')
    if url == GATE + 'checkout':  # the same order kit.js looks at things in
        kept = cloud['secrets'] or {}
        key, sold = kept.get('STRIPE_SECRET_KEY', ['', ''])[1], {'test': LOCAL + '8000', 'refused': LOCAL + '8000', 'live': SITE}
        if kept.get('STRIPE_SECRET_KEY') and cloud['mode'] == 'live' and key == 'refused': sold['refused'] = SITE
        if cloud['deployed'] and kept.get('STRIPE_WEBHOOK_SECRET', ['', ''])[1] == 'id': return print('{"error":"not open yet","why":"webhook secret"}', end='')
        ready = cloud['deployed'] and cloud['tables'] and cloud['bucket'] and 'STRIPE_WEBHOOK_SECRET' in kept and mail_works(cloud, kept)
        if not key or sold.get(key) != origin or not ready: return print('{"error":"not open yet"}', end='')
        return print('{"error":"try again"}' if key == 'refused' else '{"url":"https://checkout.stripe.com/c/pay/cs_%s_x"}' % key, end='')
    if url == OTHER:
        if not cloud['system']: return print('{"error":"invalid email"}', end='')  # what the gate says about an address it doesn't know
        key = (cloud['secrets'] or {}).get('STRIPE_SECRET_KEY', ['', ''])[1]
        why = 'no key' if not key else 'test key' if key == 'test' else cloud['system'] if cloud['system'] != 'open' else ''
        return print('{"error":"not open yet","why":"%s"}' % why if why else '{"url":"https://checkout.stripe.com/c/pay/cs_live_y"}', end='')
    page = {SITE + '/kit/': 'index.html', SITE + '/kit/unlocked/unlocked.js': 'unlocked/unlocked.js'}.get(url)
    if page: return print((cloud.folder / 'published' / page).read_text(), end='') if (cloud.folder / 'published').exists() else fail('404')
    fail(f'The stand-in for curl does not know: {url}')


def mail_works(cloud, kept):
    """The domain is verified once it has been asked about `unverified` times, and a refused Resend key never works."""
    left = cloud['unverified'] or 0
    if left: cloud.set(unverified=left - 1)
    return not left and kept.get('RESEND_API_KEY', ['', 'refused'])[1] != 'refused'


# ---- a world to run it in -----------------------------------------------------------------------------------------------------
VERSION = re.search(r"^export const VERSION = '(.+)';", (HERE / 'kit.js').read_text(), re.M)[1]      # the one that's on sale


class World:
    def __init__(self):
        self.root = Path(tempfile.mkdtemp(prefix='aotp-launch-')).resolve()
        self.site, self.dist, self.seen, self.keys = self.root / 'site', self.root / 'dist', '', []
        self.worker, cloud = self.site / 'worker', self.root / 'cloud'
        for folder in (self.worker, self.site / 'kit/unlocked', self.dist, cloud, self.root / 'bin', self.root / 'home'): folder.mkdir(parents=True)
        for name in ('launch.sh', 'upload-kit.mjs', 'kit.js', 'kit-zip.js', 'worker.js', 'schema.sql', 'wrangler.toml'):
            shutil.copy(HERE / name, self.worker / name)
        (self.worker / 'worker.test.mjs').write_text("import test from 'node:test';\ntest('a stand-in for the worker\\'s own tests', () => {});\n")
        (self.site / '.gitignore').write_text('worker/.wrangler/\n')
        (self.site / 'kit/index.html').write_text('<script src="unlocked/buy.js"></script>')
        shutil.copy(HERE.parent / 'kit/unlocked/unlocked.js', self.site / 'kit/unlocked/unlocked.js')
        for tool in ('npx', 'curl'):
            (self.root / 'bin' / tool).write_text(f'#!/bin/sh\nexec "{sys.executable}" "{Path(__file__).resolve()}" --stand-in {tool} "{cloud}" "$@"\n')
            (self.root / 'bin' / tool).chmod(0o755)
        self.env = {'PATH': f"{self.root / 'bin'}:{os.environ['PATH']}", 'HOME': str(self.root / 'home'), 'KIT_DIST': str(self.dist), 'KIT_PAUSE': '0',
                    'TERM': 'xterm', 'LANG': 'en_AU.UTF-8', 'TMPDIR': str(self.root), 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_SYSTEM': '/dev/null',
                    'GIT_AUTHOR_NAME': 'T', 'GIT_AUTHOR_EMAIL': 't@example.com', 'GIT_COMMITTER_NAME': 'T', 'GIT_COMMITTER_EMAIL': 't@example.com'}
        self.zips()
        self.git('init', '-q', '-b', 'main'); self.git('add', '-A'); self.git('commit', '-qm', 'the site')
        subprocess.run(['git', 'clone', '-q', '--bare', str(self.site), str(self.root / 'origin.git')], check=True, env=self.env)
        self.git('remote', 'add', 'origin', str(self.root / 'origin.git')); self.git('checkout', '-qb', 'reel-kit')
        self.cloud = Cloud(cloud)
        self.cloud.set(signed_in=True, secrets={'NOTIFY_TO': ['', '']})

    def git(self, *args): return subprocess.run(['git', '-C', str(self.site), *args], check=True, env=self.env, capture_output=True, text=True).stdout

    def zips(self, version=VERSION):
        names = [f'{name}-{version}.zip' for name in ('aotp-motion-kit', 'motion-library', 'signature-edit-skill', 'brand-from-website-skill')]
        for name in names:
            with zipfile.ZipFile(self.dist / name, 'w') as z: z.writestr(f"{name.rsplit('-', 1)[0]}/README.md", name)
        (self.dist / 'release.json').write_text(json.dumps({'version': version, 'zips': {name: (self.dist / name).stat().st_size for name in names}}))

    def publish(self): shutil.copytree(self.site / 'kit', self.root / 'cloud/published', dirs_exist_ok=True)

    def know(self, **changes): self.cloud = Cloud(self.root / 'cloud'); self.cloud.set(**changes)

    def calls(self):
        """What the stand-ins were asked since the last time, minus the looking."""
        log = self.root / 'cloud/calls.log'
        lines = log.read_text().splitlines() if log.exists() else []
        log.write_text('')
        return [line[4:] for line in lines if line.startswith('npx') and not re.search(r'whoami|secret list|bucket info|object get|--json', line)]

    def key(self, text):
        self.keys.append(text)
        return text

    def kept(self, name): return (Cloud(self.root / 'cloud')['secrets'] or {}).get(name, [''])[0]

    def run(self, *args):
        self.know(mode=args[0] if args else '')
        return Run(self, args)

    def close(self):
        """No key anywhere: not on the screen, not in what the stand-ins were asked, not in a file."""
        files = [path for path in self.root.rglob('*') if path.is_file() and '.git' not in path.parts]
        for key in self.keys:
            for part in (key, key[8:]):
                assert part not in self.seen, 'a key was shown on the screen'
                for path in files: assert part.encode() not in path.read_bytes(), f'a key is in {path}'
        shutil.rmtree(self.root)


class Run:
    """launch.sh in a terminal of its own, the way Rich runs it."""
    def __init__(self, world, args):
        self.world, self.text, self.at, self.code = world, '', 0, None
        self.pid, self.fd = pty.fork()
        if not self.pid:
            signal.signal(signal.SIGINT, signal.SIG_DFL)  # a test started in the background is born ignoring Ctrl-C, and bash can't undo that
            os.chdir('/'); os.execve('/bin/bash', ['bash', str(world.worker / 'launch.sh'), *args], world.env)

    def read(self, wait):
        if not select.select([self.fd], [], [], wait)[0]: return True
        try: data = os.read(self.fd, 65536)
        except OSError: data = b''
        text = data.decode(errors='replace').replace('\r\n', '\n')
        self.text += text; self.world.seen += text
        return bool(data)

    def until(self, words, limit=120):
        """Reads on to these words, and fails if the script stops or goes quiet first. Returns what came before them."""
        end = time.time() + limit
        while words not in self.text[self.at:]:
            assert self.read(0.2) and time.time() < end, f'never said "{words}". It said:\n{self.text[self.at:]}'
        start, self.at = self.at, self.text.index(words, self.at) + len(words)
        return self.text[start:self.at]

    def type(self, text): time.sleep(0.25); os.write(self.fd, text.encode())

    def give(self, name, key):
        """The key steps: Return at the script's line, then the key at wrangler's."""
        self.until('Copied it?'); self.type('\r')
        self.until('Enter a secret value: '); self.type(self.world.key(key) + '\r')
        self.until(f'Uploaded secret {name}')

    def end(self, code=0, words='', limit=120):
        last = time.time() + limit
        while self.read(0.2) or self.code is None:
            assert time.time() < last, f'never ended. It said:\n{self.text[self.at:]}'
            if self.code is None:
                pid, status = os.waitpid(self.pid, os.WNOHANG)
                if pid: self.code = os.waitstatus_to_exitcode(status); self.read(0.2); break
        os.close(self.fd)
        assert self.code == code, f'ended with {self.code}, not {code}:\n{self.text}'
        assert words in self.text[self.at:], f'the ending never said "{words}":\n{self.text[self.at:]}'
        return self.text


RESEND, SANDBOX, HOOK = 're_made_up_resend_key', 'sk_test_made_up_sandbox_key', 'whsec_made_up_sandbox_hook'
LIVE, LIVEHOOK = 'rk_live_made_up_live_key', 'whsec_made_up_live_hook'
SET_UP = ['wrangler r2 bucket create aotp-motion-kit', 'wrangler d1 execute aotp-funnel --remote --yes --file=schema.sql', *['put'] * 4, 'wrangler deploy --strict']
short = lambda calls: ['put' if ' r2 object put ' in f' {call}' else call for call in calls]
puts = lambda calls: [call.split()[-1] for call in calls if 'secret put' in call]


def tested(world):
    """A finished test run, for the tests that start after one."""
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', SANDBOX); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until("when you've finished."); run.type('\r'); run.end()
    world.calls()


# ---- the tests ----------------------------------------------------------------------------------------------------------------
def test_from_nothing_to_a_page_ready_to_buy_from(world):
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', SANDBOX)
    steps = run.until('starts whsec_')
    for exact in (GATE + 'stripe', '2026-12-16.endive', 'checkout.session.completed\n', 'checkout.session.async_payment_succeeded\n', 'charge.refunded\n', 'refund.failed\n', 'Snapshot'):
        assert exact in steps, exact
    run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until('Checking that the checkout opens. It does.')
    ending = run.until("when you've finished.")
    page = re.search(r'http://localhost:\d+/kit/', ending)[0]
    assert '4242 4242 4242 4242' in ending
    fetch = lambda: subprocess.run(['/usr/bin/curl', '-s', page], capture_output=True, text=True).stdout
    assert 'unlocked/buy.js' in fetch(), 'the page is up while he tests'
    run.type('\r'); run.end(0, f'bash {world.worker}/launch.sh live')
    assert not fetch(), 'and closed afterwards'
    assert short(world.calls()) == SET_UP + [f'wrangler secret put {name}' for name in ('RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET')]
    assert (world.kept('RESEND_API_KEY'), world.kept('STRIPE_SECRET_KEY'), world.kept('STRIPE_WEBHOOK_SECRET')) == (sha(RESEND), sha(SANDBOX), sha(HOOK)), 'each key arrives as typed'


def test_stopping_halfway_and_starting_again(world):
    world.know(breaks='object put .*signature')  # the third zip fails
    run = world.run('test'); run.end(1, 'only sends the rest')
    assert short(world.calls()) == SET_UP[:2] + ['put'] * 3
    world.know(breaks='')
    run = world.run('test')
    skipped = run.until('Emails for the 6-digit codes')
    for line in ('bucket is already there', 'tables are already there'): assert line in skipped, line
    assert short(world.calls()) == ['put'] * 2 + SET_UP[6:], 'only the two zips that were missing'
    run.give('RESEND_API_KEY', RESEND)
    run.until('Copied it?'); run.type('\x03'); run.end(130, 'carries on from here')          # Ctrl-C at the script's own line
    run = world.run('test')
    skipped = run.until("Stripe's sandbox key")
    for line in ('zips are already in the bucket', 'already live with this code', 'Resend key is already in'): assert line in skipped, line
    run.until('Copied it?'); run.type('\r'); run.until('Enter a secret value: '); run.type('\x03')  # and at wrangler's
    run.end(1, 'carries on from here')
    run = world.run('test')
    run.give('STRIPE_SECRET_KEY', SANDBOX); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until("when you've finished."); run.type('\x03'); run.end(130)
    assert puts(world.calls()) == ['RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET']
    run = world.run('test')                                                                  # everything done: nothing to type
    assert 'Copied it?' not in run.until("when you've finished."); run.type('\r'); run.end()
    assert world.calls() == [], 'and nothing is sent again'


def test_live_needs_the_word_before_the_last_key(world):
    tested(world); world.publish()
    run = world.run('live')
    settings = run.until('Press Return when those are done.')
    assert 'no sign of a test purchase' not in settings and 'settings/business' in settings and 'settings/emails' in settings
    run.type('\r'); run.give('STRIPE_WEBHOOK_SECRET', LIVEHOOK)
    asked = run.until('or STOP to leave it for now.')
    assert 'Create secret key' not in asked, 'the word comes before the key exists, so there is nothing to paste into the wrong line'
    run.type('STOP\r'); run.end(1, "The kit isn't on sale")
    assert world.kept('STRIPE_SECRET_KEY') == sha(SANDBOX), 'the last key is untouched'
    run = world.run('live')
    run.until("been through the Stripe settings"); run.until('live webhook secret is already in')
    run.until('or STOP to leave it for now.'); run.type('\r')                                 # Return goes on at every other line, so it can't stop here
    run.until('or STOP to leave it for now.'); run.type('sell\r'); run.until('in capitals')
    run.until('or STOP to leave it for now.'); run.type(world.key(LIVE) + '\r'); run.until('was ignored')  # the key, too early
    run.until('or STOP to leave it for now.'); run.type('SELL\r')
    steps = run.until('starts rk_live_')
    for permission in ('Checkout Sessions   Write', 'PaymentIntents      Read', 'Charges             Read'): assert permission in steps, permission
    run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('Checking that the checkout opens. It does.'); run.end(0, 'pay with your own card')
    assert puts(world.calls()) == ['STRIPE_WEBHOOK_SECRET', 'STRIPE_SECRET_KEY']
    assert (world.kept('STRIPE_SECRET_KEY'), world.kept('STRIPE_WEBHOOK_SECRET')) == (sha(LIVE), sha(LIVEHOOK))
    world.run('live').end(0, 'already in, and the kit is on sale')
    world.run('test').end(1, 'close the shop')
    assert world.calls() == [], 'and neither of those changed anything'


def test_the_content_system_went_on_sale_first(world):
    theirs = {'NOTIFY_TO': ['', ''], 'RESEND_API_KEY': [sha(RESEND), 'other'], 'STRIPE_SECRET_KEY': [sha(LIVE), 'live'], 'SYSTEM_STRIPE_WEBHOOK_LIVE': ['x', 'other']}
    for system in ('open', 'no email'):                                                        # selling, or shut for the day by its emails
        world.know(system=system, bucket=True, tables=True, deployed=True, secrets=theirs)
        world.run('test').end(1, 'close that shop')
        assert world.calls() == [] and world.kept('STRIPE_SECRET_KEY') == sha(LIVE), 'a test run never takes the live key out'
    world.know(system='open'); world.publish()
    run = world.run('live')
    asked = run.until('or STOP to leave it for now.')
    for line in ('live key is already in, from the content system', 'This is the last one'): assert line in asked, line
    for line in ('no sign of a test purchase', 'settings/business', 'Copied it?', 'Create secret key'): assert line not in asked, line
    run.type('STOP\r'); run.end(1, "The kit isn't on sale")
    run = world.run('live')
    run.until('or STOP to leave it for now.'); run.type('SELL\r')
    steps = run.until('starts whsec_')
    for line in ('Leave that one as it is', GATE + 'stripe'): assert line in steps, line
    run.give('STRIPE_WEBHOOK_SECRET', LIVEHOOK)
    run.until('Checking that the checkout opens. It does.'); run.end(0, 'The kit is on sale')
    assert puts(world.calls()) == ['STRIPE_WEBHOOK_SECRET'], 'the one key it needs'
    assert (world.kept('STRIPE_SECRET_KEY'), world.kept('STRIPE_WEBHOOK_SECRET')) == (sha(LIVE), sha(LIVEHOOK))


def test_the_content_system_is_only_being_tested(world):
    world.know(system='open', secrets={'NOTIFY_TO': ['', ''], 'STRIPE_SECRET_KEY': [sha(SANDBOX), 'test']})
    run = world.run('test'); run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', SANDBOX)
    assert 'Leave that one as it is' not in run.until('starts whsec_'); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until("when you've finished."); run.type('\r'); run.end()


def test_live_brings_new_zips_and_code_with_it_and_needs_the_page(world):
    tested(world)
    world.run('live').end(1, "isn't on theaotp.com yet")
    world.publish(); (world.site / 'kit/unlocked/unlocked.js').write_text('newer')
    world.run('live').end(1, "or it's an older one")
    world.publish()
    with zipfile.ZipFile(world.dist / f'motion-library-{VERSION}.zip', 'w') as z: z.writestr('motion-library/README.md', 'a fixed library')
    release = json.loads((world.dist / 'release.json').read_text())
    release['zips'][f'motion-library-{VERSION}.zip'] = (world.dist / f'motion-library-{VERSION}.zip').stat().st_size
    (world.dist / 'release.json').write_text(json.dumps(release))
    with open(world.worker / 'wrangler.toml', 'a') as toml: toml.write('# a switch\n')
    run = world.run('live'); run.until('Press Return when those are done.'); run.type('\x03'); run.end(130)
    calls = world.calls()
    assert len(calls) == 2 and f'motion-library-{VERSION}.zip' in calls[0] and calls[1] == 'wrangler deploy --strict', calls


def test_a_key_pasted_in_the_wrong_place_is_neither_shown_nor_used(world):
    world.know(slow=1)
    run = world.run('test')
    run.until('Copied it?'); run.type(world.key(RESEND) + '\r')          # at the line that only wants Return
    run.until('was ignored'); run.type(RESEND + '\r')                    # and before wrangler is ready to ask
    run.until('Uploaded secret RESEND_API_KEY')
    run.until('Copied it?'); run.type('\x03'); run.end(130)
    assert world.kept('RESEND_API_KEY') == sha(RESEND)


def test_the_wrong_keys_are_caught(world):
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', 'sk_test_wrong_one'); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until("Stripe didn't accept that key"); run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('on sale for real money right now'); run.give('STRIPE_SECRET_KEY', SANDBOX)
    run.until('It does.'); run.until("when you've finished."); run.type('\r'); run.end()
    world.publish()
    run = world.run('live'); run.until('Press Return when those are done.'); run.type('\r'); run.give('STRIPE_WEBHOOK_SECRET', LIVEHOOK)
    run.until('leave it for now.'); run.type('SELL\r'); run.give('STRIPE_SECRET_KEY', 'sk_test_another_sandbox')
    run.until('That was the sandbox key'); run.give('STRIPE_SECRET_KEY', 'rk_live_wrong_one')
    run.until('permissions is missing'); run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('It does.'); run.end(0, 'The kit is on sale')


def test_a_webhooks_id_is_not_its_secret(world):
    """Rich pasted the ID on 24 December 2026. The checkout opened anyway, and Stripe's news of a refund would never have been believed."""
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', SANDBOX); run.give('STRIPE_WEBHOOK_SECRET', 'we_made_up_id_in_its_place')
    run.until("That was the webhook's ID"); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until('It does.'); run.until("when you've finished."); run.type('\r'); run.end()
    world.publish()
    run = world.run('live'); run.until('Press Return when those are done.'); run.type('\r'); run.give('STRIPE_WEBHOOK_SECRET', 'we_another_made_up_id')
    run.until('leave it for now.'); run.type('SELL\r'); run.give('STRIPE_SECRET_KEY', LIVE)
    run.until("That was the webhook's ID"); run.until('Copied it?'); run.type('\x03'); run.end(130)
    # Stripe shows a live key once, so the one that's in is never asked for again
    run = world.run('live'); run.until("Stripe's live key is already in"); run.until("That was the webhook's ID"); run.give('STRIPE_WEBHOOK_SECRET', LIVEHOOK)
    run.until('It does.'); run.end(0, 'The kit is on sale')
    assert (world.kept('STRIPE_SECRET_KEY'), world.kept('STRIPE_WEBHOOK_SECRET')) == (sha(LIVE), sha(LIVEHOOK))


def test_emails_that_cant_go_out_yet(world):
    world.know(unverified=10)
    run = world.run('test')
    run.give('RESEND_API_KEY', 're_wrong_key'); run.give('STRIPE_SECRET_KEY', SANDBOX); run.give('STRIPE_WEBHOOK_SECRET', HOOK)
    run.until('says Verified'); run.until('to check again.'); run.type('\r')
    run.until('the Resend key is the wrong one'); run.give('RESEND_API_KEY', RESEND)
    run.until('It does.'); run.until("when you've finished."); run.type('\r'); run.end()


def test_signing_in(world):
    world.know(signed_in=False, allows=False)
    world.run('test').end(1, "not signed in to Cloudflare yet")
    assert world.calls() == ['wrangler login'], 'nothing else was tried'
    world.know(allows=True)
    run = world.run('test'); run.until('Press Allow'); run.until('Signed in to Cloudflare.')
    run.until('Copied it?'); run.type('\x03'); run.end(130)


def test_a_change_made_on_cloudflare_is_his_call(world):
    world.know(conflict=True)
    run = world.run('test'); run.until('Would you like to continue?'); run.type('n\r'); run.end(1, "isn't answering for the kit yet")
    run = world.run('test'); run.until('Would you like to continue?'); run.type('y\r'); run.until('The worker is live.')
    run.until('Copied it?'); run.type('\x03'); run.end(130)


def test_what_has_to_be_true_first(world):
    stops = lambda words, *mode: (world.run(*(mode or ['test'])).end(1, words), world.calls() == [] or fail('something was sent'))
    world.run().end(1, 'Which one?'); world.run('sell').end(1, 'Which one?')
    piped = subprocess.run(['/bin/bash', str(world.worker / 'launch.sh'), 'test'], env=world.env, stdin=subprocess.DEVNULL, capture_output=True, text=True)
    assert piped.returncode == 1 and 'Terminal app' in piped.stdout, 'an agent or a script cannot run it'

    os.rename(world.dist / f'motion-library-{VERSION}.zip', world.root / 'aside'); stops('missing from'); os.rename(world.root / 'aside', world.dist / f'motion-library-{VERSION}.zip')
    whole = (world.dist / f'motion-library-{VERSION}.zip').read_bytes()
    (world.dist / f'motion-library-{VERSION}.zip').write_bytes(whole[:-30]); stops("aren't finished"); (world.dist / f'motion-library-{VERSION}.zip').write_bytes(whole)
    world.zips('0.9'); stops(f'version 0.9 and kit.js sells {VERSION}'); world.zips()
    (world.dist / 'release.json').unlink(); stops('Build them with build.py'); world.zips()

    page = world.site / 'kit/index.html'
    was = page.read_text(); page.write_text('the old page'); stops('no working buy button'); page.write_text(was)

    world.git('checkout', '-q', 'main'); (world.site / 'news.html').write_text('newer'); world.git('add', '-A'); world.git('commit', '-qm', 'newer work')
    world.git('push', '-q', 'origin', 'main'); world.git('reset', '-q', '--hard', 'HEAD~1'); world.git('checkout', '-q', 'reel-kit')
    stops('behind the live site')
    world.git('merge', '-q', 'origin/main')
    os.rename(world.root / 'origin.git', world.root / 'gone.git'); stops("GitHub didn't answer"); os.rename(world.root / 'gone.git', world.root / 'origin.git')

    (world.worker / 'worker.test.mjs').write_text("import test from 'node:test';\ntest('broken', () => { throw new Error('no'); });\n")
    world.run('test').end(1, "own tests don't pass")
    assert not any('deploy' in call for call in world.calls()), 'a worker that fails its tests is not put live'


if __name__ == '__main__':
    if sys.argv[1:2] == ['--stand-in']:
        {'npx': npx, 'curl': curl}[sys.argv[2]](Cloud(sys.argv[3]), sys.argv[4:])
        sys.exit(0)
    wanted, bad = ' '.join(sys.argv[1:]).replace(' ', '_'), 0
    chosen = [(name, test) for name, test in list(globals().items()) if name.startswith('test_') and wanted in name]
    if not chosen: sys.exit(f'No test has "{wanted}" in its name, so nothing was tested')
    for name, test in chosen:
        world, start = World(), time.time()
        try: test(world); world.close(); verdict = 'ok  '
        except Exception as error: bad += 1; verdict = 'FAIL'; print(f'\n{type(error).__name__}: {error}\n  left in {world.root}\n')
        print(f"{verdict} {name[5:].replace('_', ' ')}  ({time.time() - start:.0f}s)", flush=True)
    sys.exit(1 if bad else 0)
