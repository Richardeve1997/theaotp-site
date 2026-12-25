// Puts the content system's zip in the private bucket the worker reads, next to the motion kit's. The name comes from FILES in system.js.
//   node upload-system.mjs <folder with the zip>            to Cloudflare
//   node upload-system.mjs <folder with the zip> --check    only looks at the zip, and sends nothing
//   node upload-system.mjs <folder with the zip> --local    to the local bucket wrangler dev uses (add --persist-to <folder> if dev has one)
// Stops before sending anything if the zip is missing, half written, another version, one the worker couldn't add a buyer's licence to, or
// one that doesn't hold what the page and the pasted text say it does. A zip that's already in the bucket, byte for byte, isn't sent again.
// Never put the zip in this repo: everything in it is public.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { FILES, VERSION } from './system.js';
import { zipEnd } from './kit-zip.js';

const FOLDER = 'content-system/';                                            // what it unzips to. The pasted text goes there by name
const NEEDED = ['READ-ME-FIRST.md', 'AGENTS.md', 'CLAUDE.md', 'LICENCE.md', 'setup.sh', 'system'];
// Things that turn up in a folder and must never be sold: keys, git's history, somebody's own work, a Mac's leftovers, another buyer's licence.
const PRIVATE = /(^|\/)(\.env[^/]*|keys\.env|\.git|\.venv|\.DS_Store|__MACOSX|LICENCE-AOTP-[^/]*)(\/|$)|^content-system\/(you|projects|brands)\/./;

const stop = (why) => { console.error(why); process.exit(1); };
const [folder, ...flags] = process.argv.slice(2);
if (!folder) stop('Which folder? node upload-system.mjs <folder with the zip>');

// build.py writes release.json last, with the version and the zip's size.
let release;
try { release = JSON.parse(readFileSync(join(folder, 'release.json'), 'utf8')); } catch { stop(`The zip isn't in ${folder} yet. Build it with build.py.`); }
if (release.version !== VERSION) stop(`The zip is version ${release.version} and system.js sells ${VERSION}. Make VERSION in system.js match the zip.`);

const [{ object }] = FILES, path = join(folder, object);
if (!existsSync(path)) stop(`${object} is missing from ${folder}. Build it with build.py.`);
const bytes = readFileSync(path), end = zipEnd(new Uint8Array(bytes));
if ((release.zips || {})[object] !== bytes.length || !end || !end.index || end.folder !== FOLDER)
  stop(`${object} isn't finished, or can't take a buyer's licence. Build it again with build.py.`);

// The names in the zip's index: 46 bytes about a file, then its name, then two extras.
const inside = [];
for (let at = 0, view = new DataView(end.index.buffer, end.index.byteOffset, end.index.byteLength); at < end.index.length;) {
  const [name, extra, note] = [28, 30, 32].map((field) => view.getUint16(at + field, true));
  inside.push(new TextDecoder().decode(end.index.subarray(at + 46, at + 46 + name)));
  at += 46 + name + extra + note;
}
const gone = NEEDED.filter((name) => !inside.includes(FOLDER + name)), secret = inside.filter((name) => PRIVATE.test(name) || !name.startsWith(FOLDER));
if (gone.length) stop(`${object} has no ${gone.join(', ')} in it. Build it again with build.py.`);
if (secret.length) stop(`${object} has things in it that shouldn't be sold: ${secret.slice(0, 5).join(', ')}. Build it again with build.py.`);
const size = `${(bytes.length / 1e6).toFixed(1)} MB, ${end.files} files`;
if (flags.includes('--check')) { console.log(`The zip is here, version ${VERSION}, ${size}.`); process.exit(0); }

const where = flags.includes('--local') ? flags : ['--remote', ...flags];
const [command, ...before] = (process.env.WRANGLER || 'npx wrangler').split(' ');
const wrangler = (...args) => spawnSync(command, [...before, 'r2', 'object', ...args, ...where], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const copies = mkdtempSync(join(tmpdir(), 'aotp-system-'));
process.on('exit', () => rmSync(copies, { recursive: true, force: true }));

const key = `aotp-motion-kit/${object}`, copy = join(copies, object);
if (wrangler('get', key, '--file', copy).status === 0 && existsSync(copy) && readFileSync(copy).equals(bytes)) {
  console.log('The zip is already in the bucket.');
} else {
  console.log(`Uploading ${object}, ${size}.`);
  const done = wrangler('put', key, '--file', path, '--content-type', 'application/zip');
  if (done.status !== 0) stop(`${done.stdout || ''}${done.stderr || ''}\n${object} didn't go up.`);
  console.log('The zip is in the bucket.');
}
