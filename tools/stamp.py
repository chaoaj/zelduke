#!/usr/bin/env python3
"""Gives every file the game loads an address that changes whenever the file does, like js/story.js?a1b2c3d4. Run it last, before you commit:

    python3 tools/stamp.py

Browsers keep files for a while. Without this, a phone or tablet that played an earlier version can mix its old files with the new ones, and the game won't start.
The addresses go in index.html: the import map covers the code and the data, and the links in the page's head are changed to match."""
import hashlib, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent; page = ROOT / 'index.html'
tag = lambda f: f"{f}?{hashlib.sha1((ROOT / f).read_bytes()).hexdigest()[:8]}"
files = sorted(str(p.relative_to(ROOT)) for d, kinds in (('js', '*.js'), ('ranger', '*.js'), ('lib', '*.js'), ('data', '*')) for p in (ROOT / d).glob(kinds) if p.is_file() and not p.name.startswith('.'))
imports = {'three': './' + tag('lib/three.module.js'), **{'./' + f: './' + tag(f) for f in files}}
html = old = page.read_text()
html = re.sub(r'<script type="importmap">.*?</script>', lambda m: '<script type="importmap">' + json.dumps({'imports': imports}, separators=(',', ':')) + '</script>', html, count=1, flags=re.S)
html = re.sub(r'((?:href|src)=")((?:js|lib|ranger|data)/[^"?]+|style\.css)(?:\?[0-9a-f]+)?"', lambda m: m[1] + tag(m[2]) + '"', html)
page.write_text(html); print(len(files) + 1, 'files stamped.', 'index.html changed.' if html != old else 'Nothing was out of date.')
