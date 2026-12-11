#!/usr/bin/env python3
"""Kötegelt AI-képek a hiányzó recept- és italfotókhoz (docs/luxury-edition/AI-KEPEK.md).

  ai_images.py prompts [--type recept|ital] [--prio P1,P2] [--limit N] [--offset N] [--out DIR]
      A IMAGE-QUEUE.csv hiányzó soraiból ChatGPT-nek adható promptcsomagot ír (batch-NN.md + manifest).
  ai_images.py import <mappa> [--dry]
      A mappa <id>.png|jpg|webp fájljait beemeli: középre vágás, WebP, bélyegkép, `img` mező
      (ai:true, őszinte jelölés), IMAGE-QUEUE.csv állapot = AI.

Az adatfájlokat soronként, az eredeti formázást megtartva módosítja (nincs hatalmas diff)."""
import argparse, csv, hashlib, json, os, sys
from PIL import Image, ImageStat

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D = lambda *p: os.path.join(ROOT, *p)
QUEUE = D('docs', 'luxury-edition', 'IMAGE-QUEUE.csv')
FILES = {'recept': ['recipes.json', 'recipes-extra.json'], 'ital': ['drinks.json', 'drinks-extra.json']}
AI_IMG = {'author': 'AI-generált illusztráció', 'license': 'AI-illusztráció', 'source': ''}
SIZES = {'recept': ((960, 720), (480, 360)), 'ital': ((720, 960), (360, 480))}

STYLE = ('Valósághű, szerkesztőségi ételfotó. Természetes ablakfény balról, lágy árnyék, sekély mélységélesség, '
         'sötét kő vagy sötét fa háttér, kevés, természetes köret. Csak az étel és a tányér/pohár látszik: '
         'NINCS szöveg, felirat, logó, kéz, arc, márkajelzés vagy vízjel. {fmt}')


def load_ings():
    return {i['id']: i['name'] for i in json.load(open(D('data', 'ingredients.json'), encoding='utf-8'))}


def items(kind):
    out = {}
    for f in FILES[kind]:
        for x in json.load(open(D('data', f), encoding='utf-8')):
            out[x['id']] = x
    return out


def prompt_for(row, rec, ings):
    if row['tipus'] == 'ital':
        parts = ', '.join(rec.get('items', [])[:6])
        sub = f"{rec['name']} ({row['konyha_vagy_fajta']}), a pohárban, összetevők: {parts}."
        fmt = 'Álló, 3:4 arányú kép, a pohár középen.'
    else:
        parts = ', '.join(ings.get(i, i) for i, _ in rec.get('items', [])[:6])
        sub = f"{rec['name']} ({row['konyha_vagy_fajta']} konyha), tálalva, látható összetevők: {parts}."
        fmt = 'Fekvő, 4:3 arányú kép, 45 fokos felülnézet.'
    return f"{sub} {STYLE.format(fmt=fmt)}"


def cmd_prompts(a):
    rows = [r for r in csv.DictReader(open(QUEUE, encoding='utf-8')) if r['allapot'] == 'MISSING']
    if a.type: rows = [r for r in rows if r['tipus'] == ('ital' if a.type == 'ital' else 'recept')]
    if a.prio: rows = [r for r in rows if r['prioritas'] in a.prio.split(',')]
    rows = rows[a.offset:a.offset + a.limit]
    ings, cat = load_ings(), {k: items(k) for k in FILES}
    os.makedirs(a.out, exist_ok=True)
    n = 0
    for b in range(0, len(rows), a.batch):
        chunk = rows[b:b + a.batch]
        lines = [f'# Képcsomag {b // a.batch + 1:02d}', '',
                 'Generálj ENNYI külön képet, soronként egyet. Minden kép fájlneve PONTOSAN a megadott azonosító + `.png` legyen.',
                 'Ne kérdezz vissza, ne foglald össze; mind a(z) %d képet add vissza, majd egy ZIP-ben letölthetően.' % len(chunk), '']
        for r in chunk:
            rec = cat['ital' if r['tipus'] == 'ital' else 'recept'].get(r['id'])
            if not rec: continue
            lines += [f"## {r['id']}.png", prompt_for(r, rec, ings), '']; n += 1
        open(os.path.join(a.out, f'batch-{b // a.batch + 1:02d}.md'), 'w', encoding='utf-8').write('\n'.join(lines))
    print(f'{n} prompt, {a.out}')


# --- szűk, formátumtartó JSON-módosítás -------------------------------------------------------
def splice(path, updates):
    """updates: {id: img_dict}. A tömb elemeit helyben írja át az eredeti (kompakt vagy 2-szóközös) stílusban."""
    txt, dec, i, out, last, done = open(path, encoding='utf-8').read(), json.JSONDecoder(), 0, [], 0, set()
    i = txt.index('[') + 1
    while True:
        while txt[i] in ' \n\r\t,': i += 1
        if txt[i] == ']': break
        obj, end = dec.raw_decode(txt, i)
        if obj.get('id') in updates:
            span = txt[i:end]
            obj['img'] = updates[obj['id']]
            if '\n' in span:
                new = json.dumps(obj, indent=2, ensure_ascii=False).replace('\n', '\n  ')
            else:
                new = json.dumps(obj, ensure_ascii=False)
            out.append(txt[last:i]); out.append(new); last = end; done.add(obj['id'])
        i = end
    out.append(txt[last:])
    if done: open(path, 'w', encoding='utf-8').write(''.join(out))
    return done


def cover(im, size):
    w, h = size; r = max(w / im.width, h / im.height)
    im = im.resize((round(im.width * r), round(im.height * r)), Image.LANCZOS)
    x, y = (im.width - w) // 2, (im.height - h) // 2
    return im.crop((x, y, x + w, y + h))


def cmd_import(a):
    rows = {r['id']: r for r in csv.DictReader(open(QUEUE, encoding='utf-8'))}
    cat = {k: items(k) for k in FILES}
    known = set(x for v in cat.values() for x in v)
    seen, upd, bad = {}, {'recept': {}, 'ital': {}}, []
    for fn in sorted(os.listdir(a.dir)):
        stem, ext = os.path.splitext(fn)
        if ext.lower() not in ('.png', '.jpg', '.jpeg', '.webp'): continue
        if stem not in known or stem not in rows: bad.append((fn, 'ismeretlen azonosító')); continue
        kind = rows[stem]['tipus'] == 'ital' and 'ital' or 'recept'
        if cat[kind][stem].get('img'): bad.append((fn, 'már van képe')); continue
        try: im = Image.open(os.path.join(a.dir, fn)).convert('RGB')
        except Exception as e: bad.append((fn, f'nem olvasható: {e}')); continue
        big, small = SIZES[kind]
        if im.width < big[0] * .6 or im.height < big[1] * .6: bad.append((fn, f'túl kicsi {im.size}')); continue
        if sum(ImageStat.Stat(im.convert('L')).stddev) < 12: bad.append((fn, 'üres/egyszínű kép')); continue
        h = hashlib.md5(im.resize((16, 16)).tobytes()).hexdigest()
        if h in seen: bad.append((fn, f'duplikátum: {seen[h]}')); continue
        seen[h] = fn
        name = f'ital-{stem}.webp' if kind == 'ital' else f'{stem}.webp'
        if not a.dry:
            cover(im, big).save(D('assets', 'img', name), 'WEBP', quality=74, method=6)
            cover(im, small).save(D('assets', 'img', 't', name), 'WEBP', quality=72, method=6)
        upd[kind][stem] = {'file': name, 'ai': True, **AI_IMG}
    done = set()
    if not a.dry:
        for kind, u in upd.items():
            for f in FILES[kind]: done |= splice(D('data', f), u)
        rows2 = list(csv.DictReader(open(QUEUE, encoding='utf-8')))
        for r in rows2:
            if r['id'] in done: r['allapot'] = 'AI'
        with open(QUEUE, 'w', encoding='utf-8', newline='') as fh:
            w = csv.DictWriter(fh, fieldnames=list(rows2[0].keys())); w.writeheader(); w.writerows(rows2)
    n = sum(len(u) for u in upd.values())
    print(f'beemelve: {n}{" (próba)" if a.dry else ""}; kihagyva: {len(bad)}')
    for fn, why in bad: print('  -', fn, why)


if __name__ == '__main__':
    p = argparse.ArgumentParser(); s = p.add_subparsers(dest='c', required=True)
    q = s.add_parser('prompts'); q.add_argument('--type', choices=['recept', 'ital']); q.add_argument('--prio'); q.add_argument('--limit', type=int, default=40)
    q.add_argument('--offset', type=int, default=0); q.add_argument('--batch', type=int, default=20); q.add_argument('--out', default=D('docs', 'luxury-edition', 'ai-batch'))
    i = s.add_parser('import'); i.add_argument('dir'); i.add_argument('--dry', action='store_true')
    a = p.parse_args(); {'prompts': cmd_prompts, 'import': cmd_import}[a.c](a)
