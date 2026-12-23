// Puts the kit's zips in the private bucket the worker reads. The names come from KIT_FILES in kit.js, so there is one list.
//   node upload-kit.mjs <folder with the zips>            to Cloudflare
//   node upload-kit.mjs <folder with the zips> --check    only looks at the folder, and sends nothing
//   node upload-kit.mjs <folder with the zips> --local    to the local bucket wrangler dev uses (add --persist-to <folder> if dev has one)
// Stops before sending anything if a zip is missing, is another version, or is one the worker couldn't add a buyer's licence to.
// A zip that's already in the bucket, byte for byte, isn't sent again.
// Never put the zips in this repo: everything in it is public.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { KIT_FILES, VERSION } from './kit.js';
import { zipEnd } from './kit-zip.js';

const stop = (why) => { console.error(why); process.exit(1); };
const names = (files) => files.map((file) => file.object).join(', ');

const [folder, ...flags] = process.argv.slice(2);
if (!folder) stop('Which folder? node upload-kit.mjs <folder with the zips>');

// build.py writes release.json last, with the version and each zip's size.
let release;
try { release = JSON.parse(readFileSync(join(folder, 'release.json'), 'utf8')); } catch { stop(`The zips aren't in ${folder} yet. Build them with build.py.`); }
if (release.version !== VERSION) stop(`The zips are version ${release.version} and kit.js sells ${VERSION}. Make VERSION in kit.js match the zips.`);
const missing = KIT_FILES.filter((file) => !existsSync(join(folder, file.object)));
if (missing.length) stop(`These zips are missing from ${folder}: ${names(missing)}. Build them with build.py.`);
const zips = KIT_FILES.map((file) => {
  const path = join(folder, file.object), bytes = readFileSync(path);
  return { ...file, path, bytes, end: zipEnd(new Uint8Array(bytes)) };
});
const odd = zips.filter(({ object, bytes, end }) => (release.zips || {})[object] !== bytes.length
  || !end || !end.index || !end.folder || /LICENCE-AOTP-/.test(new TextDecoder().decode(end.index)));
if (odd.length) stop(`These zips aren't finished, or can't take a buyer's licence: ${names(odd)}. Build them again with build.py.`);
if (flags.includes('--check')) { console.log(`All ${zips.length} zips are here, version ${VERSION}.`); process.exit(0); }

const where = flags.includes('--local') ? flags : ['--remote', ...flags];
const [command, ...before] = (process.env.WRANGLER || 'npx wrangler').split(' ');
const object = (...args) => spawnSync(command, [...before, 'r2', 'object', ...args, ...where], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
const copies = mkdtempSync(join(tmpdir(), 'aotp-kit-'));
process.on('exit', () => rmSync(copies, { recursive: true, force: true }));

let sent = 0;
for (const zip of zips) {
  const key = `aotp-motion-kit/${zip.object}`, copy = join(copies, zip.object);
  if (object('get', key, '--file', copy).status === 0 && existsSync(copy) && readFileSync(copy).equals(zip.bytes)) continue;
  console.log(`Uploading ${zip.object}, ${(zip.bytes.length / 1e6).toFixed(1)} MB, ${zip.end.files} files.`);
  const done = object('put', key, '--file', zip.path, '--content-type', 'application/zip');
  if (done.status !== 0) stop(`${done.stdout || ''}${done.stderr || ''}\n${zip.object} didn't go up.`);
  sent += 1;
}
console.log(sent ? 'The zips are in the bucket.' : 'The zips are already in the bucket.');
