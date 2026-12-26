#!/usr/bin/env python3
"""Runs launch-feedback.sh in a real terminal.   python3 launch-feedback.test.py [part of a test's name]

`npx` and `curl` on the PATH are this file. The database is a real SQLite file holding what the live one held before, and curl hands each call to
the worker in the folder, run by Node on that file, with its emails kept in a list. git is real, with a pretend GitHub beside it, and "theaotp.com"
is whatever is on that GitHub's main. Nothing here reaches the internet.
"""
import concurrent.futures, json, os, pty, re, select, shutil, signal, sqlite3, subprocess, sys, tempfile, time
from pathlib import Path

HERE = Path(__file__).resolve().parent
GATE, SITE = 'https://theaotp-gate.theaotp.workers.dev/', 'https://theaotp.com/'
FILES = ('launch-feedback.sh', 'feedback.js', 'worker.js', 'kit.js', 'system.js', 'kit-zip.js', 'stripe-fake.mjs', 'schema.sql', 'wrangler.toml')
ASK = """
import { readFileSync, writeFileSync, existsSync } from 'node:fs'; import { DatabaseSync } from 'node:sqlite'; import { pathToFileURL } from 'node:url';
const [folder, dbFile, inbox, path, origin, body] = process.argv.slice(2);
const { default: worker } = await import(pathToFileURL(folder + '/worker.js')), { fakeMail } = await import(pathToFileURL(folder + '/stripe-fake.mjs'));
const db = new DatabaseSync(dbFile), mail = fakeMail(), later = []; globalThis.fetch = mail.fetch;
const DB = { prepare: (sql) => ({ bind: (...v) => ({ run: async () => { db.prepare(sql).run(...v); }, first: async () => db.prepare(sql).get(...v) ?? null, all: async () => ({ results: db.prepare(sql).all(...v) }) }) }) };
const env = { DB, STRIPE_SECRET_KEY: 'rk_live_fake', RESEND_API_KEY: 're_fake', KIT_MAIL_FROM: 'kit@mail.theaotp.com', NOTIFY_TO: 'rich@example.com' }, ctx = { waitUntil: (p) => later.push(p) };
if (path === 'an hour goes by') await worker.scheduled({}, env, ctx);
else process.stdout.write(await (await worker.fetch(new Request('https://gate.test/' + path, { method: 'POST', headers: { Origin: origin }, body }), env, ctx)).text());
await Promise.all(later);
writeFileSync(inbox, JSON.stringify([...(existsSync(inbox) ? JSON.parse(readFileSync(inbox)) : []), ...mail.sent]));
"""


def fail(why):
    print(why, file=sys.stderr); sys.exit(1)


def worker(root, path, origin='', body='{}'):
    deployed = root / 'deployed'
    return subprocess.run(['node', '--no-warnings', str(root / 'ask.mjs'), str(deployed), str(root / 'd1.sqlite'), str(root / 'inbox.json'), path, origin, body], capture_output=True, text=True).stdout


def npx(root, args):
    said = ' '.join(args[1:])
    with open(root / 'calls.log', 'a') as log: log.write(said + '\n')
    if said == 'wrangler whoami --json' or said == 'whoami --json': return print('{"loggedIn": true}')
    if said == 'secret list': return print(json.dumps([{'name': n} for n in ('RESEND_API_KEY', 'NOTIFY_TO', 'STRIPE_SECRET_KEY')], indent=2))
    if said.startswith('deploy'):
        shutil.rmtree(root / 'deployed', ignore_errors=True)
        return shutil.copytree(Path.cwd(), root / 'deployed', ignore=shutil.ignore_patterns('.wrangler')) and print('Deployed')
    if args[1:7] == ['d1', 'execute', 'aotp-funnel', '--remote', '--yes', '--json'] and args[7] == '--command':
        db, out = sqlite3.connect(root / 'd1.sqlite'), []
        db.row_factory = sqlite3.Row
        for sql in filter(str.strip, args[8].split(';')): out.append({'results': [dict(r) for r in db.execute(sql)], 'success': True})
        db.commit()
        return print(json.dumps(out, indent=2))
    fail(f'The stand-in for wrangler does not know: {said}')


def curl(root, args):
    url = args[-1]
    if url.startswith(GATE):
        if not (root / 'deployed').exists(): fail('nothing there')
        return sys.stdout.write(worker(root, url[len(GATE):], next(a[8:] for a in args if a.startswith('Origin: ')), args[args.index('-d') + 1]))
    if url.startswith(SITE):
        if (root / 'slow').exists() and (left := int((root / 'slow').read_text())): (root / 'slow').write_text(str(left - 1)); fail('404')
        got = subprocess.run(['git', '-C', str(root / 'github.git'), 'show', 'main:' + url[len(SITE):].split('?')[0]], capture_output=True)
        return sys.stdout.buffer.write(got.stdout) if not got.returncode else fail('404')
    fail(f'The stand-in for curl does not know: {url}')


class World:
    """The site before the check-in on a pretend GitHub, two sales in the database, and this folder's work on a branch of its own."""
    def __init__(self, tests='test("fine", () => {});'):
        self.root = Path(tempfile.mkdtemp(prefix='aotp-check-in-')).resolve()
        self.site, self.worker = self.root / 'site', self.root / 'site/worker'
        self.worker.mkdir(parents=True); (self.root / 'bin').mkdir()
        self.env = {'PATH': f"{self.root / 'bin'}:{os.environ['PATH']}", 'HOME': str(self.root), 'FEEDBACK_PAUSE': '0', 'TERM': 'xterm', 'LANG': 'en_AU.UTF-8', 'GIT_CONFIG_GLOBAL': '/dev/null', 'GIT_CONFIG_SYSTEM': '/dev/null',
                    'GIT_AUTHOR_NAME': 'T', 'GIT_AUTHOR_EMAIL': 't@example.com', 'GIT_COMMITTER_NAME': 'T', 'GIT_COMMITTER_EMAIL': 't@example.com'}
        for tool in ('npx', 'curl'):
            (self.root / 'bin' / tool).write_text(f'#!/bin/sh\nexec "{sys.executable}" "{Path(__file__).resolve()}" --stand-in {tool} "{self.root}" "$@"\n'); (self.root / 'bin' / tool).chmod(0o755)
        (self.root / 'ask.mjs').write_text(ASK)
        before = lambda path: subprocess.run(['git', '-C', str(HERE), 'show', f'8e06e49:{path}'], check=True, capture_output=True, text=True).stdout
        for name in ('worker.js', 'schema.sql', 'wrangler.toml'): (self.worker / name).write_text(before(f'worker/{name}'))
        for name in ('kit.js', 'system.js', 'kit-zip.js', 'stripe-fake.mjs'): shutil.copy(HERE / name, self.worker / name)
        (self.site / 'sitemap.xml').write_text(before('sitemap.xml')); (self.site / '.gitignore').write_text('worker/.wrangler/\n')
        self.git('init', '-qb', 'main'); self.git('add', '-A'); self.git('commit', '-qm', 'the site before')
        subprocess.run(['git', 'clone', '-q', '--bare', str(self.site), str(self.root / 'github.git')], check=True, env=self.env)
        self.git('remote', 'add', 'origin', str(self.root / 'github.git')); self.git('checkout', '-qb', 'feedback')
        for name in FILES: shutil.copy(HERE / name, self.worker / name)
        for name in ('feedback', 'system', 'worker'): (self.worker / f'{name}.test.mjs').write_text(f"import test from 'node:test';\n{tests}\n")
        shutil.copytree(HERE.parent / 'feedback', self.site / 'feedback')
        self.git('add', '-A'); self.git('commit', '-qm', 'the check-in')
        db = sqlite3.connect(self.root / 'd1.sqlite'); db.executescript(before('worker/schema.sql'))
        ago = lambda days: time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime(time.time() - days * 86400))
        for i, (product, days) in enumerate((('aotp-motion-kit', 7.1), ('aotp-content-system', 5))):
            db.execute("INSERT INTO kit_purchases (session, product, ref, email, amount, currency, live, paid_at) VALUES (?,?,?,?,4900,'usd',1,?)", (f'cs_live_{i}', product, f'AOTP-0000000{i}', f'buyer{i}@example.com', ago(days)))
        db.commit()

    def git(self, *args): return subprocess.run(['git', '-C', str(self.site), *args], check=True, env=self.env, capture_output=True, text=True).stdout.strip()
    def main(self, *args): return subprocess.run(['git', '-C', str(self.root / 'github.git'), *args], check=True, env=self.env, capture_output=True, text=True).stdout.strip()
    def sent(self): return json.loads((self.root / 'inbox.json').read_text()) if (self.root / 'inbox.json').exists() else []
    def rows(self, sql): return sqlite3.connect(self.root / 'd1.sqlite').execute(sql).fetchall()
    def calls(self, part): return [c for c in (self.root / 'calls.log').read_text().splitlines() if part in c] if (self.root / 'calls.log').exists() else []
    def hour(self): worker(self.root, 'an hour goes by')

    def somebody_publishes(self, **files):
        """Another chat puts something on the live site, from a folder of its own."""
        other = Path(tempfile.mkdtemp(dir=self.root)) / 'other'
        run = lambda *a: subprocess.run(['git', *a], check=True, env=self.env, capture_output=True)
        run('clone', '-q', str(self.root / 'github.git'), str(other))
        for path, change in files.items():
            path = other / path.replace('__', '/').replace('_dot_', '.'); path.parent.mkdir(parents=True, exist_ok=True); path.write_text(change(path.read_text() if path.exists() else ''))
        run('-C', str(other), 'add', '-A'); run('-C', str(other), 'commit', '-qm', 'somebody else'); run('-C', str(other), 'push', '-q', 'origin', 'main')

    def run(self, *args, says=()):
        """Runs it, types each answer when its question comes up, and gives back (exit code, everything on the screen)."""
        pid, fd = pty.fork()
        if not pid:
            signal.signal(signal.SIGINT, signal.SIG_DFL); os.chdir('/'); os.execve('/bin/bash', ['bash', str(self.worker / 'launch-feedback.sh'), *args], self.env)
        text, at, says, end = '', 0, list(says), time.time() + 60
        while time.time() < end:
            if select.select([fd], [], [], 0.2)[0]:
                try: data = os.read(fd, 65536)
                except OSError: data = b''
                if not data: break
                text += data.decode(errors='replace').replace('\r\n', '\n')
            if says and 'or STOP to leave it off. ' in text[at:]: at = len(text); os.write(fd, (says.pop(0) + '\r').encode())
        else: os.kill(pid, signal.SIGKILL); raise AssertionError(f'it never finished. It said:\n{text}')
        return os.waitstatus_to_exitcode(os.waitpid(pid, 0)[1]), text


def test_the_whole_thing_and_no_buyer_hears_a_word_before_yes(w):
    (w.root / 'slow').write_text('3')  # the page takes a few looks to appear
    code, said = w.run(says=['maybe', 'YES'])
    assert code == 0, said
    assert [m['to'] for m in w.sent()] == ['rich@example.com'] * 2 and all(m['subject'].startswith('Sample: ') for m in w.sent())
    assert w.main('show', 'main:feedback/index.html') == (HERE.parent / 'feedback/index.html').read_text().strip()
    assert "It's on. The next one goes out on " in said and 'Sydney time.' in said, said
    assert w.rows('SELECT on_at IS NOT NULL, sample FROM kit_feedback_switch') == [(1, None)]
    w.hour()
    assert [(m['to'], m['subject']) for m in w.sent()[2:]] == [('buyer0@example.com', "How's the motion kit going?")]
    code, said = w.run()
    assert code == 0 and 'already on' in said and len(w.sent()) == 3, said


def test_stopped_at_the_question_then_somebody_publishes_a_guide_then_run_again(w):
    """The two ways the last two launch commands went wrong, one after the other."""
    code, said = w.run(says=['STOP'])
    assert code == 1 and "It's off" in said, said
    w.hour()
    assert all(m['to'] == 'rich@example.com' for m in w.sent())
    w.somebody_publishes(newguide__index_dot_html=lambda t: 'a guide', sitemap_dot_xml=lambda t: t.replace('</urlset>', '  <url><loc>https://theaotp.com/newguide/</loc></url>\n</urlset>'))
    code, said = w.run(says=['yes'])
    assert code == 0 and "It's on." in said, said
    assert w.main('show', 'main:newguide/index.html') == 'a guide' and 'newguide' in w.main('show', 'main:sitemap.xml')
    assert len(w.sent()) == 4 and w.rows('SELECT COUNT(*) FROM kit_feedback') == [(2,)]


def test_somebody_publishes_before_the_first_run(w):
    w.somebody_publishes(newguide__index_dot_html=lambda t: 'a guide')
    code, said = w.run(says=['YES'])
    assert code == 0 and 'caught up with it' in said, said
    assert w.main('show', 'main:newguide/index.html') == 'a guide' and w.main('show', 'main:feedback/feedback.js')


def test_a_change_in_the_same_place_stops_it_with_nothing_up(w):
    w.somebody_publishes(worker__worker_dot_js=lambda t: t.replace("import { handleSystem } from './system.js';", "import { handleSystem } from './system.js';\nimport { other } from './other.js';"))
    was = w.main('rev-parse', 'main')
    code, said = w.run()
    assert code == 1 and 'put the two together' in said, said
    assert w.main('rev-parse', 'main') == was and not w.calls('deploy') and not w.sent()
    assert w.git('status', '--porcelain') == '' and w.git('branch', '--show-current') == 'feedback'


def test_work_that_is_not_saved_stops_it(w):
    (w.worker / 'feedback.js').write_text('half done')
    code, said = w.run()
    assert code == 1 and "isn't saved" in said and not w.calls('deploy'), said


def test_off_and_on_again(w):
    w.run(says=['YES'])
    code, said = w.run('off')
    assert code == 0 and said.startswith('Off.') and w.rows('SELECT on_at FROM kit_feedback_switch') == [(None,)], said
    w.hour(); assert all(m['to'] == 'rich@example.com' for m in w.sent())
    code, said = w.run(says=['YES'])
    assert code == 0 and "It's on." in said, said


def test_failing_tests_stop_it_before_anything_goes_up(w):
    was = w.main('rev-parse', 'main')
    code, said = w.run()
    assert code == 1 and "The tests don't pass" in said and w.main('rev-parse', 'main') == was and not w.calls('deploy'), said


def one(name):
    w = World('test("broken", () => { throw new Error("no"); });') if 'failing' in name else World()
    try: globals()[name](w); return name, ''
    except Exception as err: return name, f'{type(err).__name__}: {err}'
    finally: shutil.rmtree(w.root, ignore_errors=True)


if __name__ == '__main__':
    if sys.argv[1:2] == ['--stand-in']: ({'npx': npx, 'curl': curl}[sys.argv[2]])(Path(sys.argv[3]), sys.argv[4:]); sys.exit()
    names = [n for n in list(globals()) if n.startswith('test_') and (sys.argv[1:2] or [''])[0] in n]
    with concurrent.futures.ProcessPoolExecutor(4) as pool: said = list(pool.map(one, names))
    for name, wrong in said: print('ok   ' if not wrong else 'FAIL ', name, ('\n' + wrong[:1500]) if wrong else '')
    sys.exit(any(wrong for _, wrong in said))
