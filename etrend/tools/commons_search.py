#!/usr/bin/env python3
"""Wikimedia Commons keresés a képsorhoz (docs/luxury-edition/IMAGE-SEARCH-PROMPT.md). Csak olvas; lassan, visszalépéssel kérdez.
Használat: commons_search.py <kimenet.json> "<kulcsszó>" ["<kulcsszó>" ...]
Az eredményben csak a szabad licencű (CC0/PD/CC BY/CC BY-SA) fájlok maradnak; a szerzőt és a licencet az API extmetadata adja."""
import json, re, sys, time, urllib.parse, urllib.request
UA = 'SparheltImageResearch/1.0 (recipe photo licence research; https://github.com/jtdevzero/onismeret)'
API = 'https://commons.wikimedia.org/w/api.php'
OK = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)', re.I)
def call(params, tries=8):
    url = API + '?' + urllib.parse.urlencode(params)
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': UA}), timeout=30) as r:
                t = r.read().decode()
            if t.lstrip().startswith('{'): return json.loads(t)
        except Exception as e:  # hálózati hiba is visszalépést kap
            t = str(e)
        time.sleep(min(180, 20 * (i + 1)))
    return None
def search(q, n=8):
    d = call({'action': 'query', 'format': 'json', 'generator': 'search', 'gsrsearch': q + ' filetype:bitmap', 'gsrnamespace': 6, 'gsrlimit': n,
              'prop': 'imageinfo', 'iiprop': 'url|size|mime|extmetadata', 'iiurlwidth': 960})
    out = []
    for p in (d or {}).get('query', {}).get('pages', {}).values():
        ii = (p.get('imageinfo') or [{}])[0]; m = ii.get('extmetadata', {})
        lic = (m.get('LicenseShortName') or {}).get('value', '')
        if not OK.match(lic) or max(ii.get('width', 0), ii.get('height', 0)) < 800 or ii.get('mime') not in ('image/jpeg', 'image/png'): continue
        out.append({'title': p['title'], 'license': lic, 'author': re.sub('<[^>]+>', '', (m.get('Artist') or {}).get('value', '')).strip(), 'size': [ii.get('width'), ii.get('height')],
                    'thumb': ii.get('thumburl'), 'page': ii.get('descriptionurl'), 'index': p.get('index')})
    return sorted(out, key=lambda x: x['index'] or 0)
if __name__ == '__main__':
    out, res = sys.argv[1], {}
    for q in sys.argv[2:]:
        res[q] = search(q); json.dump(res, open(out, 'w'), ensure_ascii=False, indent=1); time.sleep(15)
