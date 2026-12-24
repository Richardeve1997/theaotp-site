// The site's visit counter, /f.js: which app somebody came from. Most taps from a bio say nothing about it, but Instagram's and TikTok's own browsers name themselves.
//   node --test f.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const script = readFileSync(new URL('../f.js', import.meta.url), 'utf8');
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83';
const INSTAGRAM = `${IPHONE} Instagram 361.0.0.35.82 (iPhone15,2; iOS 18_1; en_AU; en; scale=3.00; 1179x2556; 674117118)`;
const TIKTOK = `${IPHONE} musical_ly_37.8.0 BytedanceWebview/d8a21c6 ByteLocale/en Region/AU`;
const SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

const store = () => { const kept = new Map(); return { kept, getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: (k) => kept.delete(k), key: (n) => [...kept.keys()][n], get length() { return kept.size; } }; };
// One person: the same browser and the same tab from page to page.
function person(userAgent, extra = {}) {
  const localStorage = store(), sessionStorage = store();
  return { localStorage, sessionStorage, open(url, referrer = '') {
    const at = new URL(url, 'https://theaotp.com'), sent = [], window = { addEventListener() {} };
    let bar = at.pathname + at.search;
    const location = { pathname: at.pathname, search: at.search, hash: at.hash, reload() {} };
    runInNewContext(script, { window, location, localStorage, sessionStorage, URL, URLSearchParams, Blob: class { constructor([body]) { this.body = body; } },
      navigator: { userAgent, sendBeacon: (_, blob) => { sent.push(JSON.parse(blob.body)); return true; }, ...extra }, history: { replaceState(_, __, to) { bar = to; } },
      document: { referrer, readyState: 'loading', visibilityState: 'visible', addEventListener() {}, getElementById: () => null } });
    return { visit: sent.find((e) => e.type === 'visit'), code: window.aotpCtx().src, bar };
  } };
}

test('an app that names itself is written down, on any page', () => {
  assert.equal(person(INSTAGRAM).open('/links/').visit.meta.app, 'ig');
  assert.equal(person(TIKTOK).open('/links/').visit.meta.app, 'tt');
});

test('so is one that only the link or the page before gives away', () => {
  assert.equal(person(SAFARI).open('/links/?utm_source=ig&utm_medium=social').visit.meta.app, 'ig');
  assert.equal(person(SAFARI).open('/links/', 'https://www.tiktok.com/').visit.meta.app, 'tt');
  assert.equal(person(SAFARI).open('/kit/', 'https://www.youtube.com/').visit.meta.app, 'yt');
  assert.equal(person(SAFARI).open('/kit/', 'https://t.co/abc').visit.meta.app, 'x');
});

test('and somebody who gives nothing away stays unknown', () => {
  const { visit, code } = person(SAFARI).open('/kit/');
  assert.equal(visit.meta.app, '');
  assert.equal(code, '');
  assert.equal(person(SAFARI).open('/kit/', 'https://notinstagram.com.example/').visit.meta.app, '');
});

test('the app is remembered from the links page to the kit, where it stands in for a missing code, so a sale can be credited', () => {
  const who = person(SAFARI);
  who.open('/links/', 'https://www.tiktok.com/');
  const kit = who.open('/kit/', 'https://theaotp.com/links/');
  assert.equal(kit.visit.meta.app, 'tt');
  assert.equal(kit.visit.src, 'tt');
  assert.equal(kit.code, 'tt');
  assert.equal(who.open('/system/', 'https://theaotp.com/kit/').code, 'tt');
});

test("a Reel's own code always wins, and stays with that browser", () => {
  const who = person(INSTAGRAM);
  assert.equal(who.open('/kit/?s=kit-3f9a').code, 'kit-3f9a');
  assert.equal(who.open('/kit/').code, 'kit-3f9a');
});

test("a Reel's address in an Instagram reply opens the kit itself, and names the Reel", () => {
  const who = person(SAFARI), { visit, code, bar } = who.open('/kit/?edit');
  assert.equal(code, 'ig-kit-edit');
  assert.equal(visit.src, 'ig-kit-edit');
  assert.equal(bar, '/kit/');                                                    // a link they copy from here isn't credited to that Reel
  assert.equal(who.open('/kit/').code, 'ig-kit-edit');
  const typed = person(SAFARI).open('/kit/?Edit=&fbclid=a1');                    // a phone's capital letter, and what an app adds to a link
  assert.equal(typed.code, 'ig-kit-edit');
  assert.equal(typed.bar, '/kit/?fbclid=a1');
  assert.equal(person(SAFARI).open('/system/?me').code, 'ig-system-me');
  assert.equal(person(SAFARI).open('/kit/?edit&s=yt-kit-edit').code, 'yt-kit-edit');
  for (const other of ['/apply/?edit', '/kit/?utm_source=newsletter', '/kit/?fbclid=a1', '/kit/?a', '/kit/?q=edit']) assert.equal(person(SAFARI).open(other).code, '', other);
});

test('a free guide keeps its codes to itself', () => {
  assert.equal(person(INSTAGRAM).open('/apply/').code, '');
});

test('somebody who asks not to be tracked is not counted, and nothing is kept about them', () => {
  for (const extra of [{ doNotTrack: '1' }, { globalPrivacyControl: true }]) {
    const who = person(INSTAGRAM, extra), { visit, code } = who.open('/kit/');
    assert.equal(visit, undefined);
    assert.equal(code, '');
    assert.deepEqual([...who.sessionStorage.kept.keys()], []);
  }
});

test('the copy the site is built from is the same file', () => {
  assert.equal(readFileSync(new URL('../app/public/f.js', import.meta.url), 'utf8'), script);
});
