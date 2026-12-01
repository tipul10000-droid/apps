#!/usr/bin/env python3
"""Builds the public, stand-alone Dune guide (apps/dune/) from side-quests/dune.html.
The guide is written once, in side-quests/dune.html. Run this after every change there:
    python3 dune/tools/build.py
It strips every Side Quests hook (back button, dashboard scripts, data attributes),
copies the few helper scripts it needs and adds share tags for WhatsApp."""
import re, shutil, pathlib
R = pathlib.Path(__file__).resolve().parents[2]
SQ, OUT = R / "side-quests", R / "dune"
s = (SQ / "dune.html").read_text(encoding="utf-8")

def cut(pat, rep="", flags=0, need=True):
    global s
    n = len(re.findall(pat, s, flags))
    if need: assert n, pat
    s = re.sub(pat, rep, s, flags=flags)

cut(r'<script src="nozoom\.js[^"]*"></script>\n?')
cut(r'<script>window\.SQ_DASH=[^<]*</script>\n?')
cut(r'<link rel="stylesheet" href="dash-back\.css[^"]*">\n?')
cut(r'<script src="dash-sub\.js[^"]*"[^>]*></script>\n?')
cut(r'<script>if\(window\.self!==window\.top\)[^<]*</script>\n?')
cut(r'\s*<div class="top"><a class="sqhome".*?</div>', flags=re.S)
cut(r'<script src="sq-tel\.js[^"]*"[^>]*></script>\n?')
cut(r'\s*data-sq-(?:path|item)="[^"]*"')
s = s.replace('src="img/dune/', 'src="img/')
s = re.sub(r'(sq-icons|sq-calm)\.js\?v=\d+', r'\1.js?v=1', s)
assert "Side Quests" not in s and "sqhome" not in s and "SQ_DASH" not in s

title = re.search(r"<h1>(.*?)</h1>", s).group(1)
desc = "המדריך לחולית למי שלא קרא ולא ראה: הסיפור של שני הסרטים, מי זה מי, העולם והמושגים, ואיפה כולם עומדים לפני Dune: Part Three. בלי ספוילרים לסרט השלישי."
url = "https://tipul10000-droid.github.io/apps/dune/"
meta = f'''<meta name="description" content="{desc}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{url}og.jpg?v=2">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="icon.png">
<link rel="apple-touch-icon" href="icon.png">
'''
s = re.sub(r"<title>.*?</title>", f"<title>{title}</title>", s, count=1)
s = s.replace("</title>", "</title>\n" + meta, 1)

share = '''<p class="shr"><button type="button" id="shareBtn">🔗 לשתף את המדריך</button></p>
<script>(function(){var b=document.getElementById("shareBtn"),u=location.origin+location.pathname;
b.onclick=function(){var d={title:document.title,text:"המדריך לחולית לפני הסרט השלישי",url:u};
if(navigator.share){navigator.share(d).catch(function(){});return;}
try{navigator.clipboard.writeText(u).then(function(){b.textContent="✓ הלינק הועתק";setTimeout(function(){b.textContent="🔗 לשתף את המדריך"},2500)});}catch(e){prompt("הלינק:",u);}};})();</script>
<style>.shr{text-align:center;margin:18px 0 4px}.shr button{font:700 15px var(--f-b,inherit);padding:10px 18px;border-radius:22px;border:1.5px solid var(--spice,#F08A2C);background:transparent;color:inherit;cursor:pointer}</style>
'''
cut(r"(<footer>)", share + r"\1")

OUT.mkdir(exist_ok=True); (OUT / "img").mkdir(exist_ok=True)
(OUT / "index.html").write_text(s, encoding="utf-8")
for f in ("sq-icons.js", "sq-calm.js", "sq-now.js"):
    shutil.copy(SQ / f, OUT / f)
for f in (SQ / "img/dune").iterdir():
    shutil.copy(f, OUT / "img" / f.name)
print("built", OUT / "index.html", len(s), "bytes")
