#!/usr/bin/env python3
"""SPARHELT webapp build.

A forrás:  src/shell.html (az oldal váza), styles.css, js/ (ES-modulok), data/ (alapanyagok, receptek), assets/, icons/.
Ez a szkript állítja elő:
  index.html  a teljes dokumentum: szigorú CSP, manifest, a váz és a belépési pont
  sw.js       offline működés; a gyorsítótár neve a fájlok tartalmából számolt hash
Futtatás: python3 etrend/build.py
"""
import hashlib
import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent

def content_security_policy():
    config = json.loads((HERE / 'data/backend.json').read_text(encoding='utf-8'))
    origin = config['origin']
    if origin is not None and (not isinstance(origin, str) or not re.fullmatch(r"https://[a-z0-9]+(?:[.-][a-z0-9]+)+", origin)):
        raise ValueError('A backend origin csak HTTPS eredet lehet, útvonal és port nélkül.')
    connect = "'self'" + (f" {origin}" if origin else "")
    return ("default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; "
            f"connect-src {connect}; manifest-src 'self'; worker-src 'self'; object-src 'none'; "
            "base-uri 'none'; form-action 'none'")


FIRST_DATA = ('ingredients', 'recipes', 'recipes-extra', 'backend', 'hidden-recipes')

HEAD = f"""<!doctype html>
<!-- GENERÁLT FÁJL: az etrend/build.py rakja össze a src/shell.html-ből. Ne szerkeszd kézzel. -->
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{content_security_policy()}">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#F3F0EA">
<meta name="description" content="SPARHELT – digitális gasztronómiai platform: receptfelfedezés, AI-séf, étrendtervezés, konyhai készlet, bár és szakmai eszközök. Az adataid a készülékeden maradnak.">
<title>SPARHELT</title>
<link rel="manifest" href="manifest.webmanifest">
<link rel="icon" href="icons/icon.svg" type="image/svg+xml">
<link rel="icon" href="icons/favicon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="icons/apple-touch-icon.png">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="SPARHELT">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="mobile-web-app-capable" content="yes">
<link rel="preload" href="assets/fonts/manrope-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="styles.css">
__PRELOAD__<script type="module" src="js/ui/app.js"></script>
</head>
<body>
"""
FOOT = "</body>\n</html>\n"

SW = """/* SPARHELT service worker. GENERÁLT FÁJL (etrend/build.py), ne szerkeszd kézzel.
   A váz, a kód és az adatok telepítéskor a gyorsítótárba kerülnek; a receptfotók az első megtekintéskor. */
const SHELL = 'etrend-shell-__SHELL__';
const IMG = 'etrend-img-__IMG__';
const PRECACHE = __LIST__;
/* Képgyorsítótár korlát (SPH-0102): legfeljebb MAX_IMG bejegyzés, a legrégebbiek törlődnek. */
const MAX_IMG = 600;
const trim = c => c.keys().then(ks => Promise.all(ks.slice(0, Math.max(0, ks.length - MAX_IMG)).map(k => c.delete(k))));
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('etrend-') && k !== SHELL && k !== IMG).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.includes('/assets/img/')) {
    e.respondWith(caches.open(IMG).then(c => c.match(req).then(hit => hit || fetch(req).then(r => { if (r.ok) c.put(req, r.clone()).then(() => trim(c)); return r; }))));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(hit => hit || fetch(req).catch(() => (req.mode === 'navigate' ? caches.match('index.html') : Response.error()))));
});
"""


def digest(paths):
    h = hashlib.sha1()
    for p in paths:
        h.update(p.relative_to(HERE).as_posix().encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:10]


def rel(paths):
    return sorted(p.relative_to(HERE).as_posix() for p in paths)


def static_closure(start):
    seen, todo = [], [start]
    while todo:
        f = todo.pop()
        if f in seen:
            continue
        seen.append(f)
        for m in re.findall(r"^import [^;]*? from '(\.{1,2}/[^']+\.js)';", f.read_text(encoding='utf-8'), re.M):
            todo.append((f.parent / m).resolve())
    return sorted(p.relative_to(HERE).as_posix() for p in seen)


def build_css():
    parts = sorted((HERE / 'src' / 'css').glob('*.css'))
    out = '/* GENERÁLT FÁJL: az etrend/build.py fűzi össze a src/css/*.css fájlokból. Ne szerkeszd kézzel. */\n' + ''.join(p.read_text(encoding='utf-8').rstrip() + '\n' for p in parts)
    (HERE / 'styles.css').write_text(out, encoding='utf-8')


def main():
    build_css()
    shell_html = (HERE / 'src' / 'shell.html').read_text(encoding='utf-8')
    preload = ''.join(f'<link rel="modulepreload" href="{m}">\n' for m in static_closure(HERE / 'js' / 'ui' / 'app.js'))
    # A kezdőlap első rajzolásához kellő adatok a modulokkal párhuzamosan töltődnek (az italok szándékosan nem).
    preload += ''.join(f'<link rel="preload" href="data/{n}.json" as="fetch" crossorigin>\n' for n in FIRST_DATA)
    (HERE / 'index.html').write_text(HEAD.replace('__PRELOAD__', preload) + shell_html.rstrip() + '\n' + FOOT, encoding='utf-8')

    shell = ['index.html', 'styles.css', 'manifest.webmanifest']
    shell += rel((HERE / 'icons').glob('*.*'))
    shell += rel((HERE / 'assets' / 'fonts').glob('*.woff2'))
    shell += rel((HERE / 'assets' / 'tex').glob('*.webp'))
    shell += rel((HERE / 'js').rglob('*.js'))
    shell += rel((HERE / 'data').glob('*.json'))
    sw = (SW.replace('__SHELL__', digest([HERE / s for s in shell]))
            .replace('__IMG__', digest(sorted((HERE / 'assets' / 'img').glob('*.webp'))))
            .replace('__LIST__', json.dumps(['./'] + shell, indent=0, ensure_ascii=False)))
    (HERE / 'sw.js').write_text(sw, encoding='utf-8')
    print('sparhelt: styles.css, index.html és sw.js kész')


if __name__ == '__main__':
    main()
