import json, html, os
from PIL import Image
E='/home/user/onismeret/etrend'
OUT=E+'/docs/product-audit/prototypes/b'
IMGP='../../../../assets/img/'
ING={i['id']:i for i in json.load(open(E+'/data/ingredients.json'))}
REC={}
for f in ['recipes','recipes-extra']:
    for r in json.load(open(f'{E}/data/{f}.json')): REC[r['id']]=r
CUIS={'magyar':'Magyar','olasz':'Olasz','gorog':'Görög','spanyol':'Spanyol','torok':'Török','libanoni':'Libanoni','izraeli':'Izraeli','indiai':'Indiai','kinai':'Kínai','thai':'Thai','koreai':'Koreai','vietnami':'Vietnámi','mexikoi':'Mexikói','brazil':'Brazil','francia':'Francia','amerikai':'Amerikai','fitnesz':'Fitnesz'}
PREMIUM=set("joghurtos-tal chia-puding shakshuka gorog-csirkesalata lazac-sparga pulykas-chili toltott-paprika cukkini-bolognai steak-rukkola garnela-cukkini padlizsan-parmigiana gyomberes-marha thai-garnelaleves tandoori-csirke spanyol-tortilla kung-pao-csirke larb bulgogi-tal bibimbap pho-leves menemen moqueca nizzai-salata aguachile steak-tojas turotorta-poharban csokis-bogres joghurtos-panna-cotta tiramisu-pohar guacamole-zoldseggel hummusz-zoldseggel cilbir-tojas pico-de-gallo cacio-e-pepe".split())
def esc(s): return html.escape(str(s),quote=True)
def mac(r):
    t=dict(kcal=0,p=0,c=0,f=0)
    for i,g in r['items']:
        for k in t: t[k]+=ING[i][k]*g/100
    return {k:round(v) for k,v in t.items()}
_dim={}
def dim(id):
    if id not in _dim:
        im=Image.open(f"{E}/assets/img/{REC[id]['img']['file']}"); _dim[id]=im.size
    return _dim[id]
def img(id,cls='',ratio=None,lazy=True):
    assert id in PREMIUM, id   # csak a 12-IMAGE-AUDIT PREMIUM osztálya
    r=REC[id]; w,h=dim(id)
    st=f' style="aspect-ratio:{w}/{h}"' if ratio=='nat' else ''
    c=('ph '+cls+(' r-'+ratio if ratio and ratio!='nat' else '')).strip()
    return f'<div class="{c}"{st}><img src="{IMGP}{r["img"]["file"]}" width="{w}" height="{h}" alt="{esc(r["name"])}"></div>'
def cu(id): return CUIS.get(REC[id].get('cuisine'),'')
def meta(id,kcal=True):
    r=REC[id];m=mac(r)
    s=f'<b>{r["time"]} perc</b><span class="dot"></span>{len(r["steps"])} lépés'
    if kcal: s+=f'<span class="dot"></span>{m["kcal"]} kcal'
    return f'<p class="meta">{s}</p>'
def macros(id):
    m=mac(REC[id])
    return f'<dl class="macros" aria-label="Tápérték egy adagra"><div><dt>Energia</dt><dd>{m["kcal"]}<small>kcal</small></dd></div><div class="p"><dt>Fehérje</dt><dd>{m["p"]}<small>g</small></dd></div><div class="c"><dt>Szénhidrát</dt><dd>{m["c"]}<small>g</small></dd></div><div class="f"><dt>Zsír</dt><dd>{m["f"]}<small>g</small></dd></div></dl>'
def cnt(c): return sum(1 for r in REC.values() if r.get('cuisine')==c)
def pic(id): return f'<a href="recipe.html" style="text-decoration:none">'
ICON={
 'ma':'<path d="M3 11l9-8 9 8"/><path d="M5 10v10h14V10"/>',
 'rec':'<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 'terv':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'kon':'<path d="M5 3v8a3 3 0 003 3v7M8 3v6M11 3v8a3 3 0 01-3 3"/><path d="M17 3c-2 2-3 5-3 8h3v10"/>',
 'meg':'<circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/>'}
def tabbar(cur):
    L=[('ma','Ma','home-mobile.html'),('rec','Receptek','discover.html'),('terv','Terv','#'),('kon','Konyha','kitchen.html'),('meg','Még','#')]
    return '<nav class="tabbar" aria-label="Fő navigáció">'+''.join(f'<a href="{h}"{" aria-current=\"page\"" if k==cur else ""}><svg viewBox="0 0 24 24" aria-hidden="true">{ICON[k]}</svg>{n}</a>' for k,n,h in L)+'</nav>'
def topnav(cur,home='home-desktop.html'):
    L=[('ma','Ma',home),('rec','Receptek','discover.html'),('terv','Terv','#'),('kon','Konyha','kitchen.html'),('meg','Még','#')]
    return '<nav class="topnav" aria-label="Fő navigáció">'+''.join(f'<a href="{h}"{" aria-current=\"page\"" if k==cur else ""}>{n}</a>' for k,n,h in L)+'</nav>'
def mast(cur,home='home-desktop.html'):
    return f'<header class="mast"><a class="brand" href="{home}"><img src="../../../../icons/logo-mark.svg" alt="" width="28" height="28">SPARHELT</a>{topnav(cur,home)}</header>'
BANNER='<div class="proto-banner" role="note">Prototípus – a vezérlők nem működnek</div>'
def page(title,body,bodycls='',css='pages.css'):
    return f'''<!doctype html>
<html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)} – SPARHELT, Concept B (prototípus)</title>
<link rel="stylesheet" href="tokens.css"><link rel="stylesheet" href="editorial.css"><link rel="stylesheet" href="{css}">
</head><body class="{bodycls}">{BANNER}{body}</body></html>'''
def foot(extra=''):
    return f'<footer class="foot wrap"><p class="caption">Az ételfotók a Wikimedia Commonsról származnak; szerzőjük és licencük a receptoldalon olvasható. A kép illusztráció, az étel ettől eltérhet. A tápértékek az alapanyagokból számolt, egy adagra vonatkozó értékek. {extra}</p></footer>'
def quick():
    ids=[i for i in PREMIUM if 'vacsora' in REC[i]['meals'] and REC[i]['time']<=20]
    return sorted(ids,key=lambda i:(REC[i]['time'],i))[:5]
def desserts(): return ['turotorta-poharban','tiramisu-pohar','csokis-bogres','joghurtos-panna-cotta']
TILES=[('koreai','bulgogi-tal'),('vietnami','pho-leves'),('thai','thai-garnelaleves'),('mexikoi','aguachile'),('torok','cilbir-tojas'),('olasz','cacio-e-pepe')]
def tile(c,i,cls='r-43'):
    return f'<a class="tile" href="discover.html" style="text-decoration:none">{img(i,cls)}<p class="h3">{CUIS[c]}</p><p class="caption">{cnt(c)} recept</p></a>'
def pullq(id,n):
    return f'<blockquote class="pull">„{esc(REC[id]["steps"][n])}”<cite>{esc(REC[id]["name"])}, {n+1}. lépés</cite></blockquote>'
def W(name,s): open(f'{OUT}/{name}','w').write(s)

# ---------- HOME MOBILE ----------
S='shakshuka'; r=REC[S]
names=lambda r:', '.join(ING[i]['name'].lower() for i,_ in r['items'][:3])
body=f'''{mast('ma','home-mobile.html')}
<main>
<section class="wrap hm-top">
 <p class="kicker">Csütörtök, december 10. · ma vacsorára</p>
 <div class="hm-cover">{img(S,'r-45',lazy=False)}</div>
 <p class="kicker" style="margin-top:var(--s5)">{cu(S)} konyha</p>
 <h1 class="display">{esc(r['name'])}</h1>
 <p class="stand" style="margin:var(--s3) 0">{names(r).capitalize()}: négy lépés, {r['time']} perc.</p>
 {meta(S)}
 <div style="margin:var(--s5) 0">{macros(S)}</div>
 <div class="hm-cta"><a class="btn btn-primary" href="cook.html">Főzés indítása</a><a class="btn btn-ghost" href="recipe.html">Recept</a></div>
 {pullq(S,2)}
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Még két ötlet estére</h2></div>
 <article class="card-big">{img('moqueca','r-32')}<p class="kicker">{cu('moqueca')}</p><h3 class="h2">{esc(REC['moqueca']['name'])}</h3>{meta('moqueca')}</article>
 <div class="two" style="margin-top:var(--s6)">
  <article>{img('toltott-paprika','r-45')}<p class="kicker" style="margin-top:var(--s3)">{cu('toltott-paprika')}</p><h3 class="h3">{esc(REC['toltott-paprika']['name'])}</h3>{meta('toltott-paprika',False)}</article>
  <article class="offset">{img('steak-rukkola','r-45')}<p class="kicker" style="margin-top:var(--s3)">{cu('steak-rukkola')}</p><h3 class="h3">{esc(REC['steak-rukkola']['name'])}</h3>{meta('steak-rukkola',False)}</article>
 </div>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Gyors vacsorák</h2><span class="meta">legfeljebb 20 perc</span></div>
 <ol>{''.join(f'<li><a class="card-row" href="recipe.html">{img(i,"")}<div><span class="idx" aria-hidden="true">{n+1:02d}</span><h3 class="h3">{esc(REC[i]["name"])}</h3>{meta(i)}</div></a></li>' for n,i in enumerate(quick()))}</ol>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Világkonyhák</h2></div>
 <div class="hscroll" tabindex="0" aria-label="Világkonyhák, vízszintesen görgethető">{''.join(f'<div style="width:240px">{tile(c,i)}</div>' for c,i in TILES)}</div>
</section>
<section class="band-olive section-band">
 <div class="wrap">
  <p class="kicker">Édes vég</p><h2 class="h1" style="margin:var(--s3) 0 var(--s5)">Desszertek pohárban és bögrében</h2>
  <div class="two">{''.join(f'<article>{img(i,"r-sq")}<h3 class="h3" style="margin-top:var(--s3);font-size:var(--fs-16)">{esc(REC[i]["name"])}</h3><p class="meta">{REC[i]["time"]} perc<span class="dot"></span>{mac(REC[i])["kcal"]} kcal</p></article>' for i in desserts())}</div>
 </div>
</section>
{foot()}
</main>
{tabbar('ma')}'''
W('home-mobile.html',page('Főoldal (mobil)',body,'p-home-m'))

# ---------- HOME DESKTOP ----------
rows=''.join(f'<li><a class="card-row" href="recipe.html">{img(i,"")}<div><span class="idx" aria-hidden="true">{n+1:02d}</span><h3 class="h3">{esc(REC[i]["name"])}</h3>{meta(i)}</div></a></li>' for n,i in enumerate(quick()))
body=f'''{mast('ma')}
<main>
<section class="wrap hd-cover">
 <div class="hd-img">{img(S,'',lazy=False)}</div>
 <div class="hd-text">
  <p class="kicker">Csütörtök, december 10. · ma vacsorára</p>
  <h1 class="display hd-title">{esc(r['name'])}</h1>
  <p class="stand">{names(r).capitalize()}: négy lépés, {r['time']} perc. {cu(S)} konyha.</p>
  <div>{macros(S)}</div>
  <div class="hm-cta"><a class="btn btn-primary" href="cook.html">Főzés indítása</a><a class="btn btn-ghost" href="recipe.html">Recept</a></div>
  {pullq(S,2)}
 </div>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Még három ötlet estére</h2><span class="meta">válogatás a fotós receptekből</span></div>
 <div class="hd-three">
  <article>{img('moqueca','r-32')}<p class="kicker" style="margin-top:var(--s4)">{cu('moqueca')}</p><h3 class="h2">{esc(REC['moqueca']['name'])}</h3>{meta('moqueca')}</article>
  <article class="lower">{img('toltott-paprika','r-45')}<p class="kicker" style="margin-top:var(--s4)">{cu('toltott-paprika')}</p><h3 class="h2">{esc(REC['toltott-paprika']['name'])}</h3>{meta('toltott-paprika')}</article>
  <article>{img('bulgogi-tal','r-43')}<p class="kicker" style="margin-top:var(--s4)">{cu('bulgogi-tal')}</p><h3 class="h2">{esc(REC['bulgogi-tal']['name'])}</h3>{meta('bulgogi-tal')}</article>
 </div>
</section>
<section class="wrap section hd-split">
 <div><div class="section-h"><h2 class="h2">Gyors vacsorák</h2><span class="meta">legfeljebb 20 perc</span></div><ol>{rows}</ol></div>
 <aside class="hd-side">{img('lazac-sparga','r-sq')}<p class="caption" style="margin-top:var(--s2)">{esc(REC['lazac-sparga']['name'])}</p>{pullq('lazac-sparga',3)}</aside>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Világkonyhák</h2><a class="link" href="discover.html">Összes konyha</a></div>
 <div class="hd-tiles">{''.join(tile(c,i,'r-43') for c,i in TILES)}</div>
</section>
<section class="band-olive section-band">
 <div class="wrap hd-dessert">
  <div><p class="kicker">Édes vég</p><h2 class="h1" style="margin:var(--s3) 0">Desszertek pohárban és bögrében</h2><p class="stand" style="color:var(--on-olive)">Négy gyors desszert, mindegyik legfeljebb 15 perc alatt kész.</p></div>
  {''.join(f'<article>{img(i,"r-sq")}<h3 class="h3" style="margin-top:var(--s3);font-size:var(--fs-16)">{esc(REC[i]["name"])}</h3><p class="meta">{REC[i]["time"]} perc<span class="dot"></span>{mac(REC[i])["kcal"]} kcal</p></article>' for i in desserts())}
 </div>
</section>
{foot()}
</main>'''
W('home-desktop.html',page('Főoldal (asztali)',body,'p-home-d'))

# ---------- DISCOVER ----------
ids=sorted(PREMIUM,key=lambda i:i)
order=['gorog-csirkesalata','tandoori-csirke','menemen','pho-leves','larb','tiramisu-pohar','nizzai-salata','kung-pao-csirke','guacamole-zoldseggel','bibimbap','spanyol-tortilla','joghurtos-tal','padlizsan-parmigiana','pico-de-gallo','thai-garnelaleves','garnela-cukkini','chia-puding','hummusz-zoldseggel']
def dcard(i): return f'<article class="mcard"><a href="recipe.html" style="text-decoration:none">{img(i,"","nat")}<p class="kicker" style="margin-top:var(--s3)">{cu(i)}</p><h3 class="h3">{esc(REC[i]["name"])}</h3>{meta(i)}</a></article>'
body=f'''{mast('rec')}
<main>
<section class="wrap dsc-head">
 <p class="kicker">Receptek</p>
 <h1 class="display">Mit főzzünk ma?</h1>
 <p class="stand">Szerkesztői válogatás: {len(order)+1} recept a fotós receptekből. A teljes tár 1000 receptet tartalmaz.</p>
 <div class="field" role="search" aria-label="Keresés (nem működik)"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>Keress receptet vagy alapanyagot</div>
 <div class="chips" aria-label="Szűrők (nem működnek)"><span class="chip" aria-pressed="true">Mind</span><span class="chip">Reggeli</span><span class="chip">Ebéd</span><span class="chip">Vacsora</span><span class="chip">Snack</span><span class="chip">Idő ▾</span><span class="chip">Konyha ▾</span></div>
</section>
<section class="wrap dsc-feature">
 <a href="recipe.html" style="text-decoration:none">{img('shakshuka','',lazy=False,ratio='sq')}</a>
 <div><p class="kicker">A hét receptje · {cu('shakshuka')}</p><h2 class="display" style="font-size:var(--fs-36)">{esc(REC['shakshuka']['name'])}</h2><p class="stand" style="margin:var(--s3) 0">Tojás a paradicsomos-paprikás szószban, fetával. {REC['shakshuka']['time']} perc.</p>{macros('shakshuka')}</div>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Konyhák</h2></div>
 <div class="hscroll" tabindex="0" aria-label="Konyhák, vízszintesen görgethető">{''.join(f'<div style="width:200px">{tile(c,i)}</div>' for c,i in TILES)}</div>
</section>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Minden recept</h2><span class="meta">{len(order)} a válogatásból</span></div>
 <div class="masonry">{''.join(dcard(i) for i in order)}</div>
</section>
{foot()}
</main>
{tabbar('rec')}'''
W('discover.html',page('Receptfelfedezés',body,'p-dsc'))

# ---------- RECIPE ----------
R_='moqueca'; r=REC[R_]; a=r['img']
ing=''.join(f'<li><span>{esc(ING[i]["name"])}</span><b>{g} g</b></li>' for i,g in r['items'])
steps=''.join(f'<li><span class="stepnum" aria-hidden="true">{n+1}</span><p>{esc(s)}</p></li>' for n,s in enumerate(r['steps']))
rel=['aguachile','thai-garnelaleves','lazac-sparga']
body=f'''{mast('rec')}
<main>
<article>
<header class="wrap rc-head">
 <p class="kicker"><a href="discover.html" style="text-decoration:none">Receptek</a> · {cu(R_)} konyha</p>
 <h1 class="display">{esc(r['name'])}</h1>
 <p class="stand">Halragu kókusztejben: {len(r['items'])} alapanyag, {len(r['steps'])} lépés, {r['time']} perc.</p>
</header>
<div class="rc-photo">{img(R_,'r-32',lazy=False)}<p class="caption wrap" style="margin-top:var(--s2)">Fotó: {esc(a['author'])}, {esc(a['license'])}, Wikimedia Commons. A kép illusztráció, az étel ettől eltérhet.</p></div>
<div class="wrap rc-body">
 <aside class="rc-side">
  <dl class="facts"><div><dt>Idő</dt><dd>{r['time']} perc</dd></div><div><dt>Adag</dt><dd>1</dd></div><div><dt>Lépés</dt><dd>{len(r['steps'])}</dd></div></dl>
  <h2 class="h3" style="margin:var(--s5) 0 var(--s3)">Tápérték egy adagra</h2>{macros(R_)}
  <div class="hm-cta" style="margin-top:var(--s5)"><a class="btn btn-primary" href="cook.html">Főzés indítása</a><span class="btn btn-ghost">Tervbe</span><span class="btn btn-ghost">Listára</span></div>
 </aside>
 <section class="rc-ing" aria-labelledby="ing-h"><h2 class="h2" id="ing-h">Alapanyagok</h2><ul class="ing">{ing}</ul></section>
 <section class="rc-steps" aria-labelledby="st-h"><h2 class="h2" id="st-h">Elkészítés</h2><ol class="steps">{steps}</ol>{pullq(R_,2)}</section>
</div>
</article>
<section class="wrap section">
 <div class="section-h"><h2 class="h2">Még halból és tengeri ételekből</h2></div>
 <div class="rc-rel">{''.join(f'<article>{img(i,"r-43")}<p class="kicker" style="margin-top:var(--s3)">{cu(i)}</p><h3 class="h3">{esc(REC[i]["name"])}</h3>{meta(i)}</article>' for i in rel)}</div>
</section>
{foot()}
</main>
{tabbar('rec')}'''
W('recipe.html',page('Receptrészlet',body,'p-rc'))

# ---------- KITCHEN ----------
pantry='tojas passata paprika hagyma fokhagyma olivaolaj feta gorogjoghurt spenot komeny pirospaprika so bors citromle petrezselyem'.split()
cook=[]
for i,rr in REC.items():
    if 'img' not in rr or i not in PREMIUM: continue
    have=[x for x,_ in rr['items'] if x in pantry]; miss=[x for x,_ in rr['items'] if x not in pantry]
    cook.append((len(have)/len(rr['items']),-len(miss),i,miss))
cook.sort(reverse=True)
cook=[c for c in cook if c[2] not in('moqueca',)][:4]
def cookli(c):
    _,_,i,miss=c; rr=REC[i]
    mt=('Mindened megvan' if not miss else 'Hiányzik: '+', '.join(ING[x]['name'].lower() for x in miss[:3])+('…' if len(miss)>3 else ''))
    return f'<li><a class="card-row" href="recipe.html">{img(i,"")}<div><h3 class="h3">{esc(rr["name"])}</h3><p class="meta"><b>{len(rr["items"])-len(miss)}/{len(rr["items"])} alapanyag megvan</b></p><p class="caption">{mt}</p></div></a></li>'
log=['cilbir-tojas','gorog-csirkesalata']
tot={k:sum(mac(REC[i])[k] for i in log) for k in 'kcal p c f'.split()}
def bar(lbl,v,t,u,col): return f'<div class="bar"><div class="bar-h"><span>{lbl}</span><b>{v} / {t} {u}</b></div><div class="track" role="img" aria-label="{lbl}: {v} a {t} {u} célból"><i style="width:{min(100,round(v/t*100))}%;background:var({col})"></i></div></div>'
body=f'''{mast('kon')}
<main>
<header class="wrap kt-head"><p class="kicker">Konyha</p><h1 class="display">A mai konyha</h1><p class="sample">Minta-állapot: a terv, az időzítők és a kamra tartalma példaadat.</p></header>
<div class="wrap kt-grid">
 <section class="kt-next" aria-labelledby="nx-h">
  <h2 class="h2" id="nx-h">Következő étkezés</h2>
  <article class="nextcard">{img('moqueca','r-32')}<div><p class="kicker">Ma · vacsora</p><h3 class="h2">{esc(REC['moqueca']['name'])}</h3>{meta('moqueca')}<div class="hm-cta"><a class="btn btn-primary" href="cook.html">Főzés indítása</a><a class="btn btn-ghost" href="recipe.html">Recept</a></div></div></article>
 </section>
 <section class="kt-timers panel-night" aria-labelledby="tm-h">
  <h2 class="h3" id="tm-h">Időzítők</h2>
  <div class="timer"><div><p class="meta-n">Moqueca · párolás</p><p class="tnum">06:12</p></div><div class="track-n" role="img" aria-label="Az időzítő 38 százalékig lejárt"><i style="width:38%"></i></div></div>
  <div class="timer done"><div><p class="meta-n">Moqueca · pácolás</p><p class="tnum">Kész</p></div></div>
 </section>
 <section class="kt-bal" aria-labelledby="bl-h">
  <h2 class="h2" id="bl-h">Mai egyenleg</h2>
  <p class="caption" style="margin-bottom:var(--s4)">Naplózva: {esc(REC[log[0]]['name'])}, {esc(REC[log[1]]['name'])}. Cél: 2000 kcal, 160 g fehérje (az app alapbeállítása).</p>
  {bar('Energia',tot['kcal'],2000,'kcal','--accent')}{bar('Fehérje',tot['p'],160,'g','--protein')}{bar('Szénhidrát',tot['c'],100,'g','--carb')}{bar('Zsír',tot['f'],130,'g','--fat')}
 </section>
 <section class="kt-pantry" aria-labelledby="pa-h">
  <h2 class="h2" id="pa-h">Kamra és hűtő</h2>
  <p class="caption" style="margin-bottom:var(--s3)">{len(pantry)} tétel (minta)</p>
  <ul class="pills">{''.join(f'<li class="chip">{esc(ING[x]["name"])}</li>' for x in pantry)}</ul>
 </section>
 <section class="kt-cook" aria-labelledby="ck-h">
  <h2 class="h2" id="ck-h">Ebből főzhetsz</h2>
  <p class="caption">A fotós receptek közül, a minta-kamra alapján rangsorolva.</p>
  <ul>{''.join(cookli(c) for c in cook)}</ul>
 </section>
</div>
{foot()}
</main>
{tabbar('kon')}'''
W('kitchen.html',page('Konyha-vezérlőpult',body,'p-kt'))

# ---------- COOK MODE ----------
C='moqueca'; r=REC[C]; n=2
need=['tokehal','kokusztej']
body=f'''<div class="ck-wrap">
<header class="ck-top"><span class="btn btn-night-ghost ck-x">✕ Kilépés</span><p class="ck-title">{esc(r['name'])}</p><p class="ck-count">{n+1} / {len(r['steps'])}</p></header>
<div class="ck-prog" role="img" aria-label="Haladás: {n+1}. lépés a {len(r['steps'])}-ből">{''.join(f'<i class="{"on" if k<=n else ""}"></i>' for k in range(len(r['steps'])))}</div>
<main class="ck-main">
 <section class="ck-step" aria-labelledby="stp">
  <p class="ck-n" aria-hidden="true">{n+1}</p>
  <h1 class="ck-text" id="stp">{esc(r['steps'][n])}</h1>
 </section>
 <aside class="ck-side">
  <div class="ck-photo">{img(C,'r-32',lazy=False)}</div>
  <section class="ck-panel"><h2 class="ck-h">Ehhez a lépéshez</h2><ul class="ck-ing">{''.join(f'<li><span>{esc(ING[i]["name"])}</span><b>{dict(r["items"])[i]} g</b></li>' for i in need)}</ul></section>
  <section class="ck-panel ck-timer"><h2 class="ck-h">Időzítő</h2><p class="ck-t">10:00</p><span class="btn btn-night">Indítás</span></section>
  <section class="ck-panel"><h2 class="ck-h">Következő lépés</h2><p class="ck-next">{esc(r['steps'][n+1])}</p></section>
 </aside>
</main>
<footer class="ck-foot"><span class="btn btn-night-ghost">← Előző</span><span class="btn btn-night">Következő →</span></footer>
</div>'''
W('cook.html',page('Főzési mód',body,'p-ck'))
print('ok', quick(), cook and [c[2] for c in cook], tot)
