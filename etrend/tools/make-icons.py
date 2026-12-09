#!/usr/bin/env python3
"""A js/ui/icons.js előállítása a Lucide ikonkészletből (ISC licenc). Használat: python3 etrend/tools/make-icons.py <lucide-static/icons mappa>"""
import sys, re, json, pathlib
SRC = pathlib.Path(sys.argv[1])
# saját név -> Lucide-ikon
MAP = {
 'terv':'calendar-days','receptek':'utensils','kamra':'refrigerator','tanyer':'soup','lista':'list-checks','profil':'user-round',
 'ido':'clock','video':'play','x':'x','plusz':'plus','minusz':'minus','viz':'droplet','kereses':'search','nyil':'arrow-up-right','kep':'image',
 'sziv':'heart','kulso':'external-link','felfedez':'compass','konyha':'chef-hat','ai':'sparkles','tobb':'layout-grid','home':'house',
 'nap':'sun','hold':'moon','ital':'martini','bor':'wine','kave':'coffee','tea':'cup-soda','akademia':'graduation-cap','pro':'briefcase-business',
 'kozosseg':'users','lang':'flame','idozito':'timer','kosar':'shopping-basket','pipa':'check','balra':'chevron-left','jobbra':'chevron-right',
 'le':'chevron-down','fel':'chevron-up','lejatsz':'play','szunet':'pause','mentes':'bookmark','megosztas':'share-2','nyomtat':'printer','torles':'trash-2',
 'beallitas':'settings-2','grafikon':'chart-no-axes-column','trend':'trending-up','penz':'wallet','csomag':'package','glob':'globe','konyv':'book-open',
 'kamera':'camera','szuro':'sliders-horizontal','csillag':'star','level':'leaf','mikrofon':'mic','hang':'volume-2','teljes':'maximize','lakat':'lock',
 'info':'info','figyelem':'triangle-alert','hiba':'circle-alert','siker':'circle-check','tabla':'table-2','szamologep':'calculator','jegyzet':'notebook-pen',
 'terkep':'map','lufi':'party-popper','randi':'heart-handshake','jegy':'ticket','kvíz':'badge-help','hatter':'palette','villam':'zap','hutes':'snowflake',
 'visszaford':'rotate-ccw','szinkron':'refresh-cw','eszkoz':'wrench','kes':'cooking-pot','talca':'utensils-crossed','kuka':'trash','ujra':'repeat',
 'fogyaszt':'scale','vasarlas':'receipt','rendez':'arrow-up-down','alma':'apple','hal':'fish','hus':'beef','tojas':'egg','mag':'wheat','bevasarlas':'shopping-cart',
 'meghivo':'mail-plus','szavaz':'vote','esemeny':'calendar-heart','haz':'house-heart','egyuttes':'user-plus','kar':'swords',
}
out = {}
for k, v in MAP.items():
    f = SRC / (v + '.svg')
    if not f.exists():
        print('HIÁNYZIK', k, v); continue
    inner = re.search(r'<svg[^>]*>(.*)</svg>', f.read_text(), re.S).group(1)
    out[k] = re.sub(r'\s+', ' ', inner).strip()
js = '// GENERÁLT FÁJL (etrend/tools/make-icons.py). Lucide ikonok (ISC licenc, https://lucide.dev), 24×24, vonalvastagság a CSS-ben.\nexport const ICONS = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
pathlib.Path(__file__).resolve().parent.parent.joinpath('js/ui/icons.js').write_text(js)
print(len(out), 'ikon')
