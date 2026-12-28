#!/usr/bin/env python3
"""Runs launch-system.sh in a real terminal against stand-ins.   python3 launch-system.test.py [part of a test's name]

The same approach as the kit's launch.test.py. `npx` and `curl` on the PATH are this file: they keep a pretend Cloudflare, Stripe and Resend
in a temp folder, write down what they were asked, and refuse anything they don't know. git is real, with a pretend origin next to it.
Nothing here reaches the internet. The keys are made up. The stand-in for `npx wrangler secret put` insists on a terminal, as the real prompt
does, and keeps only a hash and what kind of key it was.
"""
import hashlib, json, os, pty, re, select, shutil, signal, subprocess, sys, tempfile, termios, time, zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SHOP_TABLES = (HERE / 'schema.sql').read_text().count('\nCREATE TABLE IF NOT EXISTS kit_')      # what the shop keeps, and what launch counts
GATE = 'https://theaotp-gate.theaotp.workers.dev/'
SITE, LOCAL = 'https://theaotp.com', 'http://localhost:'
PORTS = '8795 8796 8797'      # for the page he buys from in a test, so a real one on 8000 is left alone
SHOP = ('worker.js', 'kit.js', 'kit-zip.js', 'schema.sql', 'wrangler.toml')
VERSION = re.search(r"^export const VERSION = '(.+)';", (HERE / 'system.js').read_text(), re.M)[1]      # the one that's on sale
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
    if said == 'deploy --strict': return fail('Aborting the upload operation because of conflicts.') if cloud['conflict'] else cloud.set(system=True, kit=not cloud['kit_breaks'])
    if said == 'deploy':
        if cloud['conflict'] and input('Would you like to continue? (y/n) ') != 'y': return None
        return cloud.set(system=True, kit=True)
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
    kind = 'hook' if key.startswith('whsec_') else 'refused' if 'wrong' in key else 'test' if '_test_' in key else 'live' if '_live_' in key else 'other'
    cloud.set(secrets={**(cloud['secrets'] or {}), name: [sha(key), kind, 'live' if '_live_' in key else 'test']})
    print(f'Success! Uploaded secret {name}')


def why_shut(cloud, origin):
    """shut() in system.js: the same things in the same order. test_the_words_are_the_shops_own keeps the words the same."""
    kept = cloud['secrets'] or {}
    if 'STRIPE_SECRET_KEY' not in kept: return 'no key'
    _, kind, mode = kept['STRIPE_SECRET_KEY']
    if (origin == SITE) != (mode == 'live'): return f'{mode} key'
    if kept.get('SYSTEM_STRIPE_WEBHOOK_' + mode.upper(), ['', ''])[1] != 'hook': return 'no webhook'
    if not cloud['tables'] or cloud['old_tables']: return 'no tables'
    if not (cloud.folder / f'bucket/aotp-content-system-{VERSION}.zip').exists(): return 'no zip'
    return '' if mail_works(cloud, kept) else 'no email'


def curl(cloud, args):
    url = args[-1]
    if url.startswith(LOCAL): os.execv('/usr/bin/curl', ['curl', *args])
    origin = next((arg[8:] for arg in args if arg.startswith('Origin: ')), '')
    cloud.log(f'curl {url} {origin}'.strip())
    answer = lambda **said: print(json.dumps(said, separators=(',', ':')), end='')
    if cloud['offline'] and url.startswith(GATE): fail('Could not resolve host')
    if url in (GATE + 'system/unlock', GATE + 'kit/unlock'): return answer(state='email') if cloud[url.split('/')[-2]] else answer(error='not found')
    kept = cloud['secrets'] or {}
    refused = kept.get('STRIPE_SECRET_KEY', ['', ''])[1] == 'refused'
    paid = lambda: answer(error='try again') if refused else answer(url='https://checkout.stripe.com/c/pay/cs_live_x')
    if url == GATE + 'system/checkout':
        if not cloud['system']: return answer(error='not found')
        why = why_shut(cloud, origin)
        return answer(error='not open yet', why=why) if why else paid()
    if url == GATE + 'kit/checkout':  # the kit doesn't say why, and it can't tell its two webhook secrets apart
        mode = kept.get('STRIPE_SECRET_KEY', ['', '', ''])[2]
        ready = cloud['kit'] and cloud['tables'] and 'STRIPE_WEBHOOK_SECRET' in kept and mode and (origin == SITE) == (mode == 'live')
        return paid() if ready else answer(error='not open yet')
    page = {SITE + '/system/': 'index.html', SITE + '/system/unlocked/unlocked.js': 'unlocked/unlocked.js'}.get(url)
    if page: return print((cloud.folder / 'published' / page).read_text(), end='') if (cloud.folder / 'published').exists() else fail('404')
    fail(f'The stand-in for curl does not know: {url}')


def mail_works(cloud, kept):
    """The domain is verified once it has been asked about `unverified` times, and a refused Resend key never works."""
    left = cloud['unverified'] or 0
    if left: cloud.set(unverified=left - 1)
    return not left and kept.get('RESEND_API_KEY', ['', 'refused'])[1] != 'refused'


# ---- a world to run it in -----------------------------------------------------------------------------------------------------
class World:
    def __init__(self):
        self.root = Path(tempfile.mkdtemp(prefix='aotp-system-')).resolve()
        self.site, self.dist, self.kits, self.seen, self.keys = self.root / 'site', self.root / 'dist', self.root / 'kit worker', '', []
        self.worker, cloud = self.site / 'worker', self.root / 'cloud'
        for folder in (self.worker, self.site / 'system/unlocked', self.dist, self.kits, cloud, self.root / 'bin', self.root / 'home'): folder.mkdir(parents=True)
        for name in ('launch-system.sh', 'upload-system.mjs', 'system.js', *SHOP): shutil.copy(HERE / name, self.worker / name)
        for name in SHOP: shutil.copy(HERE / name, self.kits / name)
        for name in ('system.test.mjs', 'worker.test.mjs'): (self.worker / name).write_text(f"import test from 'node:test';\ntest('a stand-in for {name}', () => {{}});\n")
        (self.site / '.gitignore').write_text('worker/.wrangler/\n')
        (self.site / 'system/index.html').write_text('<script src="buy.js?v=1a2b3c" defer></script>')
        shutil.copy(HERE.parent / 'system/unlocked/unlocked.js', self.site / 'system/unlocked/unlocked.js')
        for tool in ('npx', 'curl'):
            (self.root / 'bin' / tool).write_text(f'#!/bin/sh\nexec "{sys.executable}" "{Path(__file__).resolve()}" --stand-in {tool} "{cloud}" "$@"\n')
            (self.root / 'bin' / tool).chmod(0o755)
        self.env = {'PATH': f"{self.root / 'bin'}:{os.environ['PATH']}", 'HOME': str(self.root / 'home'), 'SYSTEM_DIST': str(self.dist), 'KIT_WORKER': str(self.kits),
                    'SYSTEM_PAUSE': '0', 'SYSTEM_PORTS': PORTS, 'TERM': 'xterm', 'LANG': 'en_AU.UTF-8', 'TMPDIR': str(self.root), 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_SYSTEM': '/dev/null',
                    'GIT_AUTHOR_NAME': 'T', 'GIT_AUTHOR_EMAIL': 't@example.com', 'GIT_COMMITTER_NAME': 'T', 'GIT_COMMITTER_EMAIL': 't@example.com'}
        self.zip()
        self.git('init', '-q', '-b', 'main'); self.git('add', '-A'); self.git('commit', '-qm', 'the site')
        subprocess.run(['git', 'clone', '-q', '--bare', str(self.site), str(self.root / 'origin.git')], check=True, env=self.env)
        self.git('remote', 'add', 'origin', str(self.root / 'origin.git')); self.git('checkout', '-qb', 'content-system')
        self.cloud = Cloud(cloud)
        self.cloud.set(signed_in=True, secrets={'NOTIFY_TO': ['', '', '']})
        self.publish()

    def git(self, *args): return subprocess.run(['git', '-C', str(self.site), *args], check=True, env=self.env, capture_output=True, text=True).stdout

    def zip(self, version=VERSION, extra=()):
        path = self.dist / f'aotp-content-system-{version}.zip'
        with zipfile.ZipFile(path, 'w') as z:
            for name in ('READ-ME-FIRST.md', 'AGENTS.md', 'CLAUDE.md', 'LICENCE.md', 'setup.sh', 'system', *extra): z.writestr(f'content-system/{name}', name)
        (self.dist / 'release.json').write_text(json.dumps({'version': version, 'zips': {path.name: path.stat().st_size}}))
        return path

    def publish(self): shutil.copytree(self.site / 'system', self.root / 'cloud/published', dirs_exist_ok=True)

    def know(self, **changes): self.cloud = Cloud(self.root / 'cloud'); self.cloud.set(**changes)

    def kit_launched(self, mode='live', hook=None):
        """What the kit's own launch.sh leaves behind: the bucket, the tables, its worker, and three keys."""
        hook = hook or mode
        self.know(bucket=True, tables=True, kit=True, secrets={'NOTIFY_TO': ['', '', ''], 'RESEND_API_KEY': ['a', 'other', 'test'],
                  'STRIPE_SECRET_KEY': ['b', mode, mode], 'STRIPE_WEBHOOK_SECRET': ['c', 'hook', hook]})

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

    def run(self, *args): return Run(self, args)

    def close(self):
        """No key anywhere: not on the screen, not in what the stand-ins were asked, not in a file."""
        files = [path for path in self.root.rglob('*') if path.is_file() and '.git' not in path.parts]
        for key in self.keys:
            for part in (key, key[8:]):
                assert part not in self.seen, 'a key was shown on the screen'
                for path in files: assert part.encode() not in path.read_bytes(), f'a key is in {path}'
        shutil.rmtree(self.root)


class Run:
    """launch-system.sh in a terminal of its own, the way Rich runs it."""
    def __init__(self, world, args):
        self.world, self.text, self.at, self.code = world, '', 0, None
        self.pid, self.fd = pty.fork()
        if not self.pid:
            signal.signal(signal.SIGINT, signal.SIG_DFL)  # a test started in the background is born ignoring Ctrl-C, and bash can't undo that
            os.chdir('/'); os.execve('/bin/bash', ['bash', str(world.worker / 'launch-system.sh'), *args], world.env)

    def read(self, wait):
        if not select.select([self.fd], [], [], wait)[0]: return True
        try: data = os.read(self.fd, 65536)
        except OSError: data = b''
        text = data.decode(errors='replace').replace('\r\n', '\n')
        self.text += text; self.world.seen += text
        return bool(data)

    def until(self, words, limit=400):
        """Reads on to these words, and fails if the script stops or goes quiet first. Returns what came before them."""
        end = time.time() + limit
        while words not in self.text[self.at:]:
            assert self.read(0.2) and time.time() < end, f'never said "{words}". It said:\n{self.text[self.at:]}'
        start, self.at = self.at, self.text.index(words, self.at) + len(words)
        return self.text[start:self.at]

    def type(self, text): time.sleep(0.25); os.write(self.fd, text.encode())

    def give(self, name, key):
        """The key steps: Return at the script's line, then the key at wrangler's."""
        self.until('Copied it?'); self.type('\r'); self.paste(name, key)

    def paste(self, name, key):
        self.until('Enter a secret value: '); self.type(self.world.key(key) + '\r')
        self.until(f'Uploaded secret {name}')

    def sell(self, name, key):
        self.until('or STOP to leave it for now.'); self.type('SELL\r'); self.give(name, key)

    def end(self, code=0, words='', limit=400):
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
BUCKET, TABLES, DEPLOY = 'wrangler r2 bucket create aotp-motion-kit', 'wrangler d1 execute aotp-funnel --remote --yes --file=schema.sql', 'wrangler deploy --strict'
NEW = [BUCKET, TABLES, 'put', DEPLOY]
short = lambda calls: ['put' if ' r2 object put ' in f' {call}' else call.replace('wrangler secret put ', '') for call in calls]


def his_kit_command(world):
    """products/motion-kit/open.sh, the one command Rich has for the kit: it runs the kit's launch.sh, then books its Reels."""
    his = world.root / 'home/content-intelligence/products/motion-kit/open.sh'
    his.parent.mkdir(parents=True); his.write_text('')
    return his


def launched(world):
    """A finished launch, for the tests that start after one."""
    run = world.run('live')
    run.give('RESEND_API_KEY', RESEND); run.until('when those are done.'); run.type('\r')
    run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK); run.sell('STRIPE_SECRET_KEY', LIVE); run.end(0, 'pay with your own card')
    world.calls()


# ---- the tests ----------------------------------------------------------------------------------------------------------------
def test_live_from_nothing_before_the_kit(world):
    run = world.run('live')
    run.give('RESEND_API_KEY', RESEND)
    settings = run.until('Press Return when those are done.')
    assert 'settings/business' in settings and 'settings/emails' in settings
    run.type('\r')
    steps = run.until('starts whsec_')
    for exact in (GATE + 'system/stripe', '2026-12-16.endive', 'checkout.session.completed\n', 'checkout.session.async_payment_succeeded\n', 'charge.refunded\n', 'refund.failed\n', 'Snapshot', 'outside the sandbox'):
        assert exact in steps, exact
    assert 'motion kit' not in steps, "there's no other webhook to mention yet"
    run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK)
    asked = run.until('or STOP to leave it for now.')
    assert 'Create secret key' not in asked, 'the word comes before the key exists, so there is nothing to paste into the wrong line'
    run.type('STOP\r'); run.end(1, 'this goes on sale with it')                               # he'd rather wait
    assert short(world.calls()) == NEW + ['RESEND_API_KEY', 'SYSTEM_STRIPE_WEBHOOK_LIVE']
    run = world.run('live')
    skipped = run.until("Stripe's live key")
    for line in ('bucket is already there', 'tables are already there', 'zip is already in the bucket', 'already live with this code', 'Resend key is already in', 'been through the Stripe settings', 'live webhook secret is already in'):
        assert line in skipped, line
    run.until('or STOP to leave it for now.'); run.type('\r')                                 # Return goes on at every other line, so it can't stop here
    run.until('or STOP to leave it for now.'); run.type('sell\r'); run.until('in capitals')
    run.until('or STOP to leave it for now.'); run.type(world.key(LIVE) + '\r'); run.until('was ignored')  # the key, too early
    run.until('or STOP to leave it for now.'); run.type('SELL\r')
    steps = run.until('starts rk_live_')
    for permission in ('Checkout Sessions   Write', 'PaymentIntents      Read', 'Charges             Read'): assert permission in steps, permission
    run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('Checking that the checkout opens. It does.')
    end = run.end(0, 'pay with your own card')
    assert "The motion kit isn't on sale yet" in end and f'bash {world.kits}/launch.sh live' in end
    assert short(world.calls()) == ['STRIPE_SECRET_KEY'], 'one key and nothing else'
    assert (world.kept('RESEND_API_KEY'), world.kept('SYSTEM_STRIPE_WEBHOOK_LIVE'), world.kept('STRIPE_SECRET_KEY')) == (sha(RESEND), sha(LIVEHOOK), sha(LIVE)), 'each key arrives as typed'
    assert not world.kept('STRIPE_WEBHOOK_SECRET'), "the kit's own webhook secret is the kit's to add"
    his = his_kit_command(world)
    end = world.run('live').end(0, 'Nobody has been emailed')
    assert f'bash {his}' in end and 'launch.sh' not in end, "and Rich has one command for the kit, so that's the one to name"


def test_live_after_the_kit_asks_for_one_thing(world):
    world.kit_launched()
    before = {name: world.kept(name) for name in ('RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET')}
    run = world.run('live')
    said = run.until('or STOP to leave it for now.')
    for line in ('bucket is already there', 'tables are already there', 'Resend key is already in', 'live key is already in, from the motion kit', 'This is the last one', 'on sale from the moment'):
        assert line in said, line
    for not_asked in ('resend.com', 'settings/business', 'apikeys', 'Copied it?', 'webhook endpoint'): assert not_asked not in said, not_asked
    run.type('STOP\r'); run.end(1, "isn't on sale")
    assert short(world.calls()) == ['put', DEPLOY], 'the zip and the worker, and none of the kit\'s set-up again'
    run = world.run('live'); run.until('or STOP to leave it for now.'); run.type('SELL\r')
    steps = run.until('starts whsec_')
    for line in ('Leave that one as it is', GATE + 'system/stripe'): assert line in steps, line
    run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK)
    run.until('It does.'); end = run.end(0, 'pay with your own card')
    assert "motion kit isn't on sale" not in end
    assert short(world.calls()) == ['SYSTEM_STRIPE_WEBHOOK_LIVE']
    assert before == {name: world.kept(name) for name in before}, "the kit's keys are as they were"


def test_running_it_again_changes_nothing(world):
    launched(world)
    end = world.run('live').end(0, 'Nobody has been emailed')
    assert 'already in, and the content system is on sale' in end and 'Copied it?' not in end and 'SELL' not in end
    assert f'Version {VERSION} is live' in end and 'pay with your own card' not in end, 'he bought it himself the first time. A new version only says who gets it'
    world.run('test').end(1, 'closes both shops')
    assert world.calls() == [], 'and neither of those sent anything'


def test_a_new_zip_or_new_code_goes_out_and_nothing_else(world):
    launched(world)
    world.zip(extra=['skills/post/SKILL.md'])
    world.run('live').end(0, 'on sale')
    assert short(world.calls()) == ['put']
    with open(world.worker / 'system.js', 'a') as code: code.write('// a fix\n')
    world.run('live').end(1, "isn't on main yet (system.js)")
    world.git('add', '-A'); world.git('commit', '-qm', 'a fix'); world.git('push', '-q', 'origin', 'content-system:main')
    world.run('live').end(0, 'on sale')
    assert short(world.calls()) == [DEPLOY]


def test_the_kits_launch_halfway_comes_first(world):
    for hook in ('test', 'live'):                                                             # stopped after its test run, or before its last key
        world.kit_launched('test', hook)
        end = world.run('live').end(1, 'Finish the kit\'s first')
        assert f'bash {world.kits}/launch.sh live' in end and 'Copied it?' not in end
    his = his_kit_command(world)
    end = world.run('live').end(1, 'Finish the kit\'s first')
    assert f'bash {his}' in end and 'launch.sh' not in end
    assert not [call for call in world.calls() if 'secret' in call], 'no key was asked for'
    world.kit_launched()
    run = world.run('live'); run.sell('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK); run.end(0, 'on sale')


def test_pretend_money_then_real(world):
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', SANDBOX)
    assert GATE + 'system/stripe' in run.until('starts whsec_')
    run.give('SYSTEM_STRIPE_WEBHOOK_TEST', HOOK)
    run.until('Checking that the checkout opens. It does.')
    ending = run.until("when you've finished.")
    page = re.search(r'http://localhost:(\d+)/system/', ending)
    assert '4242 4242 4242 4242' in ending and page[1] in PORTS.split()
    fetch = lambda: subprocess.run(['/usr/bin/curl', '-s', page[0]], capture_output=True, text=True).stdout
    assert 'buy.js' in fetch(), 'the page is up while he tests'
    run.type('\r'); run.end(0, f'bash {world.worker}/launch-system.sh live')
    assert not fetch(), 'and closed afterwards'
    assert short(world.calls()) == NEW + ['RESEND_API_KEY', 'STRIPE_SECRET_KEY', 'SYSTEM_STRIPE_WEBHOOK_TEST']
    run = world.run('test')                                                                  # everything done: nothing to type
    assert 'Copied it?' not in run.until("when you've finished."); run.type('\r'); run.end()
    assert world.calls() == [], 'and nothing is sent again'
    run = world.run('live'); run.until('when those are done.'); run.type('\r'); run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK); run.sell('STRIPE_SECRET_KEY', LIVE)
    run.end(0, 'pay with your own card')
    assert (world.kept('STRIPE_SECRET_KEY'), world.kept('SYSTEM_STRIPE_WEBHOOK_TEST')) == (sha(LIVE), sha(HOOK))


def test_a_test_run_never_takes_the_live_key_out(world):
    world.kit_launched(); world.know(unverified=99)                                           # on sale, and shut for the day by the emails
    world.run('test').end(1, 'closes both shops')
    world.know(secrets={'STRIPE_SECRET_KEY': ['b', 'refused', 'live']})                      # a live key Stripe has turned off
    world.run('test').end(1, 'closes both shops')
    world.know(offline=True)
    world.run('test').end(1)                                                                  # no answer isn't "no live key"
    assert not [call for call in world.calls() if 'secret' in call]


def test_stopping_halfway_and_starting_again(world):
    world.know(breaks='object put')
    world.run('live').end(1, "didn't go up")
    assert short(world.calls()) == NEW[:3]
    world.know(breaks='')
    run = world.run('live')
    skipped = run.until('Emails for the 6-digit codes')
    for line in ('bucket is already there', 'tables are already there'): assert line in skipped, line
    assert short(world.calls()) == NEW[2:]
    run.until('Copied it?'); run.type('\x03'); run.end(130, 'carries on from here')          # Ctrl-C at the script's own line
    run = world.run('live')
    run.until('Copied it?'); run.type('\r'); run.until('Enter a secret value: '); run.type('\x03')  # and at wrangler's
    run.end(1, 'carries on from here')
    run = world.run('live')
    run.give('RESEND_API_KEY', RESEND); run.until('when those are done.'); run.type('\x03'); run.end(130)
    assert short(world.calls()) == ['RESEND_API_KEY'] * 2, 'the first was called off at the prompt'


def test_a_key_pasted_in_the_wrong_place_is_neither_shown_nor_used(world):
    world.know(slow=1)
    run = world.run('live')
    run.until('Copied it?'); run.type(world.key(RESEND) + '\r')          # at the line that only wants Return
    run.until('was ignored'); run.type(RESEND + '\r')                    # and before wrangler is ready to ask
    run.until('Uploaded secret RESEND_API_KEY')
    run.until('when those are done.'); run.type('\x03'); run.end(130)
    assert world.kept('RESEND_API_KEY') == sha(RESEND)


def test_a_key_pasted_the_moment_a_question_shows_stays_hidden_on_a_busy_mac(world):
    """stty is a program of its own, and on a busy Mac it can take half a second to start. The echo has to be off before the question is on the screen."""
    slow = world.root / 'bin/stty'; slow.write_text('#!/bin/sh\nsleep .6\nexec /bin/stty "$@"\n'); slow.chmod(0o755)
    world.know(slow=1)
    run = world.run('live')
    run.until('Copied it?'); run.type(world.key(RESEND) + '\r')
    run.until('was ignored'); run.type(RESEND + '\r'); run.until('Uploaded secret RESEND_API_KEY')
    run.until('when those are done.'); run.type('\r'); run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK)
    for _ in range(2): run.until('or STOP to leave it for now.'); run.type(world.key(LIVE) + '\r'); run.until('was ignored')
    run.until('or STOP to leave it for now.'); run.type('STOP\r'); run.end(1, "isn't on sale")
    assert world.kept('RESEND_API_KEY') == sha(RESEND)


def test_the_wrong_keys_are_caught(world):
    run = world.run('live')
    run.give('RESEND_API_KEY', RESEND); run.until('when those are done.'); run.type('\r')
    run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', 'rk_live_pasted_for_a_webhook'); run.sell('STRIPE_SECRET_KEY', SANDBOX)
    run.until('That was the sandbox key'); run.give('STRIPE_SECRET_KEY', 'rk_live_wrong_one')
    run.until("That was the webhook's ID"); run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', 'we_made_up_id_in_its_place')   # what Rich pasted on 24 December 2026, for the kit
    run.until("That was the webhook's ID"); run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK)
    run.until('permissions is missing'); run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('It does.'); run.end(0, 'pay with your own card')


def test_the_wrong_keys_are_caught_in_a_test_too(world):
    run = world.run('test')
    run.give('RESEND_API_KEY', RESEND); run.give('STRIPE_SECRET_KEY', 'sk_test_wrong_one'); run.give('SYSTEM_STRIPE_WEBHOOK_TEST', HOOK)
    run.until("Stripe didn't accept that key"); run.give('STRIPE_SECRET_KEY', LIVE)
    run.until('That was a live key'); run.give('STRIPE_SECRET_KEY', SANDBOX)
    run.until('It does.'); run.until("when you've finished."); run.type('\r'); run.end()


def test_emails_that_cant_go_out_yet(world):
    world.know(unverified=10)
    run = world.run('live')
    run.give('RESEND_API_KEY', 're_wrong_key'); run.until('when those are done.'); run.type('\r')
    run.give('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK); run.sell('STRIPE_SECRET_KEY', LIVE)
    run.until('says Verified'); run.until('to check again.'); run.type('\r')
    run.until('the Resend key is the wrong one'); run.give('RESEND_API_KEY', RESEND)
    run.until('It does.'); run.end(0, 'pay with your own card')


def test_something_only_claude_can_fix(world):
    world.kit_launched(); world.know(old_tables=True)
    run = world.run('live'); run.sell('SYSTEM_STRIPE_WEBHOOK_LIVE', LIVEHOOK); run.end(1, 'the reason it gives is "no tables". Show Claude this')


def test_signing_in(world):
    world.know(signed_in=False, allows=False)
    world.run('live').end(1, "not signed in to Cloudflare yet")
    assert world.calls() == ['wrangler login'], 'nothing else was tried'
    world.know(allows=True)
    run = world.run('live'); run.until('Press Allow'); run.until('Signed in to Cloudflare.')
    run.until('Copied it?'); run.type('\x03'); run.end(130)


def test_a_change_made_on_cloudflare_is_his_call(world):
    world.know(conflict=True)
    run = world.run('live'); run.until('Would you like to continue?'); run.type('n\r'); run.end(1, "isn't answering for both shops yet")
    run = world.run('live'); run.until('Would you like to continue?'); run.type('y\r'); run.until('The worker is live')
    run.until('Copied it?'); run.type('\x03'); run.end(130)


def test_a_worker_that_loses_the_kit_is_noticed(world):
    world.kit_launched(); world.know(kit_breaks=True)
    world.run('live').end(1, "isn't answering for both shops yet")


def test_what_has_to_be_true_first(world):
    stops = lambda words, *mode: (world.run(*(mode or ['live'])).end(1, words), world.calls() == [] or fail('something was sent'))
    world.run().end(1, 'Which one?'); world.run('sell').end(1, 'Which one?')
    piped = subprocess.run(['/bin/bash', str(world.worker / 'launch-system.sh'), 'live'], env=world.env, stdin=subprocess.DEVNULL, capture_output=True, text=True)
    assert piped.returncode == 1 and 'Terminal app' in piped.stdout, 'an agent or a script cannot run it'

    path = world.dist / f'aotp-content-system-{VERSION}.zip'
    os.rename(path, world.root / 'aside'); stops('is missing from'); os.rename(world.root / 'aside', path)
    whole = path.read_bytes(); path.write_bytes(whole[:-30]); stops("isn't finished"); path.write_bytes(whole)
    world.zip(extra=['you/keys.env']); stops("shouldn't be sold")
    path.unlink(); world.zip('0.9'); stops(f'version 0.9 and system.js sells {VERSION}'); world.zip()
    (world.dist / 'release.json').unlink(); stops('Build it with build.py'); world.zip()

    page = world.site / 'system/index.html'
    was = page.read_text(); page.write_text('the parked page'); stops('no working buy button'); page.write_text(was)
    script = world.site / 'system/unlocked/unlocked.js'
    was = script.read_text(); script.write_text('newer'); stops("or it's an older one"); script.write_text(was)
    shutil.rmtree(world.root / 'cloud/published'); stops("isn't on theaotp.com yet"); world.publish()

    was = (world.kits / 'kit.js').read_text()
    (world.kits / 'kit.js').write_text(was + '// newer\n'); stops('newer kit.js'); stops('newer kit.js', 'test'); (world.kits / 'kit.js').write_text(was)

    os.rename(world.root / 'origin.git', world.root / 'gone.git'); stops("GitHub didn't answer"); os.rename(world.root / 'gone.git', world.root / 'origin.git')

    for name in ('system.test.mjs', 'worker.test.mjs'):
        was = (world.worker / name).read_text()
        (world.worker / name).write_text("import test from 'node:test';\ntest('broken', () => { throw new Error('no'); });\n")
        world.run('live').end(1, "tests don't pass")
        (world.worker / name).write_text(was)
    assert not any('deploy' in call for call in world.calls()), 'a worker that fails its tests is not put live'


def test_newer_work_on_the_site_comes_in_by_itself_unless_something_is_in_the_way(world):
    def news(text):
        """Somebody puts something else on the live site. It isn't in this folder yet."""
        world.git('checkout', '-q', 'main'); world.git('reset', '-q', '--hard', 'origin/main'); (world.site / 'news.html').write_text(text)
        world.git('add', 'news.html'); world.git('commit', '-qm', text); world.git('push', '-q', 'origin', 'main'); world.git('checkout', '-q', 'content-system')
    here = lambda: (world.site / 'news.html').read_text()
    launched(world)
    news('one'); run = world.run('live'); run.until('has caught up with it. Starting again.'); run.end(0, 'already in, and the content system is on sale')
    assert here() == 'one' and world.calls() == [], "it caught up, and there was nothing to put live"
    news('two'); (world.site / 'news.html').write_text('a change nobody saved')
    world.run('live').end(1, 'behind the live site'); assert here() == 'a change nobody saved', 'and it stays as it was'
    world.git('checkout', '--', 'news.html')
    (world.site / 'own.html').write_text('work that is not on main yet'); world.git('add', 'own.html'); world.git('commit', '-qm', 'own')
    world.run('live').end(1, 'behind the live site'); assert here() == 'one' and world.calls() == []


def test_an_older_copy_of_the_kit_never_goes_live_and_a_merged_one_does(world):
    newer = (world.kits / 'kit.js').read_text() + '// newer\n'
    (world.kits / 'kit.js').write_text(newer)
    world.run('live').end(1, 'would put the older one live')
    (world.worker / 'kit.js').write_text(newer); world.git('add', '-A'); world.git('commit', '-qm', "the kit's work"); world.git('push', '-q', 'origin', 'content-system:main')
    run = world.run('live'); run.until('The worker is live'); run.until('Copied it?'); run.type('\x03'); run.end(130)
    shutil.rmtree(world.kits)                                                                 # the kit's folder can be gone altogether
    run = world.run('live'); run.until('already live with this code'); run.until('Copied it?'); run.type('\x03'); run.end(130)


def test_the_words_are_the_shops_own(world):
    """launch-system.sh and the stand-in above go by the reasons shut() gives in system.js, so the three have to agree."""
    shop = (HERE / 'system.js').read_text()
    shut = shop[shop.index('async function shut('):shop.index('async function createCheckout(')]
    said = set(re.findall(r"'((?:no|test|live) [a-z]+)'", shut))
    script = (HERE / 'launch-system.sh').read_text()
    listed = re.search(r'shut\(\) in system\.js: ([^\n]+?)\.\n', script)[1]
    assert said == set(listed.split(', ')) == {'no key', 'test key', 'live key', 'no webhook', 'no tables', 'no zip', 'no email'}, (said, listed)
    assert all(f"'{word}'" in script for word in said - {'no tables', 'no zip'})
    mine = Path(__file__).read_text()
    assert all(word in mine[mine.index('def why_shut'):mine.index('def curl')] for word in ('no key', 'no webhook', 'no tables', 'no zip', 'no email'))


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
