/* Puts the kit page together so it opens fast.
   index.html carries its own styles, the wall's script and two small pictures of the wall, so the first screen needs no other file. Every other script goes into one, all.js.
   A tag that's filled in here says what it's made from in data-from. Edit the .css and .js files as usual, then run:  node kit/_build.mjs
   node kit/_build.mjs --check  changes nothing, and fails if that was forgotten. The .avif pictures come from the .webp ones: kit/_stills.py */
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { Script } from 'node:vm';

const kit = new URL('./', import.meta.url), site = new URL('../', kit), check = process.argv.includes('--check');
const at = (f) => new URL(f.replace(/^\//, ''), f.startsWith('/') ? site : kit), read = (f) => readFileSync(at(f), 'utf8');
const lean = (t) => t.replace(/^[ \t]*\/\*(?:(?!\*\/)[^])*\*\/[ \t]*(?:\n|$)/gm, '').trim();  // comments on lines of their own
const css = (files) => files.map((f) => lean(read(f))).join('\n');
/* each script keeps its own try, so one that fails still can't stop the others */
const js = (files) => {
  const t = files.map((f) => `try{\n${lean(read(f))}\n}catch(e){setTimeout(()=>{throw e})}`).join('\n');
  new Script(t);
  if (/<\/script|<!--/i.test(t)) throw new Error('a script holds a tag that would end it early: ' + files);
  return t;
};
const avif = (f) => 'data:image/avif;base64,' + readFileSync(at(f)).toString('base64');
const svg = (f) => 'data:image/svg+xml,' + read(f).trim().replace(/\s+/g, ' ').replace(/"/g, "'").replace(/[%#<>]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase());

const was = read('index.html'), out = {};
let made = 0;
const list = (s) => (made++, s.split(' '));
out['index.html'] = was
  .replace(/(<style data-from="([^"]+)">)[^]*?(<\/style>)/g, (_, a, from, z) => a + css(list(from)) + z)
  .replace(/(<script data-from="([^"]+\.avif)">)[^]*?(<\/script>)/g, (_, a, from, z) => a + `window.WALL=${JSON.stringify(list(from).map(avif))}` + z)
  .replace(/(<script data-from="([^"]+\.js)">)[^]*?(<\/script>)/g, (_, a, from, z) => a + js(list(from)) + z)
  .replace(/<script src="all\.js[^"]*" data-from="([^"]+)">/g, (_, from) => {
    out['all.js'] = `/* Made by _build.mjs from ${from.split(' ').join(', ')}. Change those, not this. */\n${js(list(from))}\n`;
    return `<script src="all.js?v=${createHash('sha256').update(out['all.js']).digest('hex').slice(0, 8)}" data-from="${from}">`;
  })
  .replace(/(<img\b[^>]*? data-from="([^"]+\.svg)" src=")[^"]*/g, (_, a, from) => (made++, a + svg(from)));
if (made !== 6) throw new Error(`index.html should have 6 tags to fill in, and has ${made}`);

const old = Object.keys(out).filter((f) => { try { return read(f) !== out[f]; } catch { return true; } });
if (check && old.length) { console.error(`Out of date: ${old.join(' and ')}. Run: node kit/_build.mjs`); process.exit(1); }
if (!check) old.forEach((f) => writeFileSync(at(f), out[f]));
console.log(old.length ? 'Wrote ' + old.join(' and ') : 'Up to date');
