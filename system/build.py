#!/usr/bin/env python3
"""Puts a page together. Each scene is three files, sec-<name>.html/.css/.js, and the page's source says where it goes: {{sec:name}}.
  python3 build.py --page v2             -> index.html, the page that goes live, from page-v2.src.html. Its words for a scene are in sec-<name>.v2.json, a list of [old, new] swaps, or a whole sec-<name>.v2.html
                                            The same page is also written to v2.html, only so the address Rich already has on this Mac still opens it
                                            It opens from index.html alone: its styles, the opening's scripts and its pictures are in it, and every other script goes into one, all.js (the kit's page does the same)
  python3 build.py --page v2 --check     -> changes nothing, and says if index.html or all.js is older than its parts
  python3 build.py                       -> story.html, version one, kept but not published
  python3 build.py --only find           -> dev-find.html: that scene alone, with room above and below, for building and photographing
  python3 build.py --page v2 --only find -> dev-v2-find.html"""
import base64, hashlib, json, re, subprocess, sys
from pathlib import Path
D = Path(__file__).resolve().parent; arg = lambda k: sys.argv[sys.argv.index(k)+1] if k in sys.argv else None
v, only = arg("--page"), arg("--only"); src = (D/(f"page-{v}.src.html" if v else "page.src.html")).read_text(); order = re.findall(r"\{\{sec:([\w-]+)\}\}", src)
def own(n, e): p = D/f"sec-{n}.{v}.{e}"; return p if v and p.exists() else None
def words(n):
    t = (own(n, "html") or D/f"sec-{n}.html").read_text().strip()
    for a, b in json.loads(own(n, "json").read_text()) if own(n, "json") else []:
        if t.count(a) != 1: sys.exit(f"sec-{n}.{v}.json: found {t.count(a)} times, should be once: {a[:90]}")
        t = t.replace(a, b)
    return t
def has(n, e): return (D/f"sec-{n}.{e}").exists() or own(n, e)
use = [n for n in order if (n == only if only else has(n, "html"))]
if only: src = re.sub(r"<!--page-->.*?<!--/page-->", "", src, flags=re.S)
for n in order: src = src.replace("{{sec:%s}}" % n, words(n) if n in use else "")
css = [f for n in use for f in ([f"sec-{n}.css"] if (D/f"sec-{n}.css").exists() else []) + ([own(n, "css").name] if own(n, "css") else [])]
src = src.replace("{{css}}", "\n".join(f'<link rel="stylesheet" href="{f}">' for f in css))
src = src.replace("{{js}}", "\n".join(f'<script src="sec-{n}.js" defer></script>' for n in use if (D/f"sec-{n}.js").exists()))
if only: src = src.replace("<main>", '<main><div style="height:70svh"></div>').replace("</main>", '<div style="height:120svh"></div></main>')
# every style, script and data file carries a stamp of its contents, so a browser never mixes an old one with a new one. Rebuild after any edit
# buy.js doesn't get one: the booking tool looks for a script whose address ends in buy.js before it sends anybody here (check_page in instagram_journey.py)
stamp = lambda m: f'{m[1]}{m[2]}?v={hashlib.md5((D/m[2]).read_bytes()).hexdigest()[:8]}"' if (D/m[2]).exists() and m[2] != "buy.js" else m[0]
src = re.sub(r'((?:href|src)=")([\w./-]+\.(?:css|js))"', stamp, src)
# the corner button and "Keep scrolling" are the kit's own files, so they're stamped from there
src = re.sub(r'((?:href|src)=")/(kit/hover\.(?:css|js))"', lambda m: f'{m[1]}/{m[2]}?v={hashlib.md5((D.parent/m[2]).read_bytes()).hexdigest()[:8]}"', src)
# ---- the page that goes live
ONE = "try{\n%s\n}catch(e){setTimeout(()=>{throw e})}"; SOON = ("page.js", "/kit/hover.js")
FIRST = ["films.js", "base.js", "ask.js", "sec-folder.js", "sec-open.js"]      # what the first screen runs on
lean = lambda t: re.sub(r"(?m)^[ \t]*/\*(?:(?!\*/)[\s\S])*\*/[ \t]*(?:\n|$)", "", t).strip()      # without the comments that have a line of their own
path = lambda f: D.parent/f.lstrip("/") if f.startswith("/") else D/f
svg = lambda f: "data:image/svg+xml," + re.sub("[%#<>]", lambda m: f"%{ord(m[0]):02X}", re.sub(r"\s+", " ", path(f).read_text().strip()).replace('"', "'"))
def js(files):
    """each script keeps its own try, so one that fails can't stop the others"""
    return read("\n".join(ONE % lean(path(f).read_text()) for f in files))
def turns(files):
    """the menu and the buttons start straight away, then the sections one at a time, each in a turn of its own. All together they held a slow phone's scroll up for a third of a second"""
    now = [f for f in files if f in SOON]; return js(now) + read("\n;(()=>{const Q=[%s],c=new MessageChannel(),go=()=>{const f=Q.shift();if(f){f();c.port2.postMessage(0)}};c.port1.onmessage=go;go()})();" % ",\n".join("()=>{" + ONE % lean(path(f).read_text()) + "}" for f in files if f not in now))
def read(t):
    if re.search(r"</script|<!--", t, re.I): sys.exit("a script has a tag in it that would end it early")
    if re.search(r"IntersectionObserver\(\s*(?:\(\s*)?\[|\bes\[0\]", t): sys.exit("a script reads only the first change its IntersectionObserver is handed, so a busy phone can leave its section empty. Read the last one: (es,o,e=es[es.length-1])=>")
    r = subprocess.run(["node", "--check", "-"], input=t, capture_output=True, text=True)
    if r.returncode: sys.exit("a script doesn't read: " + r.stderr[:400])
    return t
small = lambda f: "data:image/avif;base64," + base64.b64encode(path(f).with_suffix(".avif").read_bytes()).decode()      # a picture small enough to come with the page: media/<name>.avif, 360 wide. The film over it starts a moment later
def one(src):
    sheets = re.findall(r'<link rel="stylesheet" href="([^"?]+)[^"]*">\n?', src); scripts = [f for f in re.findall(r'<script src="([^"?]+)[^"]*" defer></script>', src) if f != "buy.js"]; rest = [f for f in scripts if f not in FIRST]
    if [f for f in scripts if f in FIRST] != FIRST: sys.exit(f"the opening's scripts have changed: {scripts}")
    style = f'<style data-from="{" ".join(sheets)}">' + "\n".join(lean(path(f).read_text()) for f in sheets) + "</style>\n"; done = []
    src = re.sub(r'<link rel="stylesheet" href="[^"]+">\n?', lambda m: done.append(1) or (style if len(done) == 1 else ""), src)
    logos = {n: svg(f"media/logos/{n}.svg") for n in re.findall(r'<li data-l="(\w+)">', src)}; all_js = f"/* Made by build.py from {', '.join(rest)}. Change those, not this. */\n{turns(rest)}\n"
    now = f'<script data-from="{" ".join(FIRST)}">window.LOGOS={json.dumps(logos)};\n{js(FIRST)}\nSY.ask.begin()</script>'; later = f'<script src="all.js?v={hashlib.md5(all_js.encode()).hexdigest()[:8]}" data-from="{" ".join(rest)}" defer></script>'
    def tag(m): f = m[1]; return m[0] if f == "buy.js" else now if f == FIRST[0] else later if f == rest[-1] else ""
    src = re.sub(r'<script src="([^"?]+)[^"]*" defer></script>', tag, src); a, b = src.split('<section class="scan"', 1)      # everything before the second section is on the first screen
    a = re.sub(r'src="([^"]+\.svg)"', lambda m: f'src="{svg(m[1])}"', a); a = re.sub(r'poster="(media/[^"]+)"', lambda m: f'poster="{small(m[1])}"', a)
    return a + '<section class="scan"' + b, all_js
if v == "v2" and not only:
    src, all_js = one(src); src = re.sub(r"\n{3,}", "\n\n", src); out = {"index.html": src, "v2.html": src, "all.js": all_js}
    old = [n for n, t in out.items() if not (D/n).exists() or (D/n).read_text() != t]
    if "--check" in sys.argv: sys.exit(f"out of date: {' and '.join(old)}. Run python3 system/build.py --page v2" if old else print("up to date"))
    for n in old: (D/n).write_text(out[n])
    print("wrote " + " and ".join(old) if old else "nothing had changed", "| scenes:", ", ".join(use)); sys.exit()
names = [f"dev-{v+'-' if v else ''}{only}.html"] if only else ["index.html", "v2.html"] if v == "v2" else ["story.html"]
for name in names: (D/name).write_text(re.sub(r"\n{3,}", "\n\n", src))
print(" and ".join(names), "scenes:", ", ".join(use) or "none")
