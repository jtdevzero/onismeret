import re,json,sys
css=open('/home/user/onismeret/etrend/docs/product-audit/prototypes/b/tokens.css').read()
T=dict(re.findall(r'--([\w-]+):(#[0-9a-fA-F]{6})',css))
def lum(h):
    h=h.lstrip('#');c=[int(h[i:i+2],16)/255 for i in(0,2,4)]
    c=[x/12.92 if x<=.03928 else ((x+.055)/1.055)**2.4 for x in c]
    return .2126*c[0]+.7152*c[1]+.0722*c[2]
def cr(a,b):
    la,lb=lum(T[a]),lum(T[b]);
    if la<lb:la,lb=lb,la
    return (la+.05)/(lb+.05)
pairs=[('ink','paper','Törzsszöveg a papíron',4.5),('ink','card','Törzsszöveg kártyán',4.5),('ink-2','paper','Másodlagos szöveg',4.5),
('muted','paper','Halvány szöveg a papíron',4.5),('muted','card','Halvány szöveg kártyán',4.5),('muted','paper-2','Halvány szöveg a sávon',4.5),('ink','paper-2','Törzsszöveg a sávon',4.5),
('accent','paper','Kiemelő (kicker, link) a papíron',4.5),('accent','card','Kiemelő kártyán',4.5),('accent','paper-2','Kiemelő a sávon',4.5),
('on-accent','accent','Fő gomb felirata',4.5),
('on-night','night','Főzési mód szöveg',4.5),('on-night-muted','night','Főzési mód másodlagos',4.5),('on-night-muted','night-2','Sötét panel másodlagos',4.5),('on-night','night-2','Sötét panel szöveg',4.5),
('saffron','night','Sáfrány kiemelés a sötéten',4.5),('saffron','night-2','Sáfrány a sötét panelen',4.5),
('on-olive','olive','Olíva sáv szövege',4.5),('saffron','olive','Sáfrány az olíván',4.5),
('on-warn-banner','warn-banner','Prototípus-felirat',4.5),
('rule-strong','paper','Beviteli mező kerete (UI, >=3)',3.0),('rule-strong','card','Mezőkeret kártyán (UI, >=3)',3.0),
('protein','card','Fehérje-sáv (UI, >=3)',3.0),('carb','card','Szénhidrát-sáv (UI, >=3)',3.0),('fat','card','Zsír-sáv (UI, >=3)',3.0),
('focus','paper','Fókuszgyűrű (UI, >=3)',3.0)]
rows=[];bad=0
for f,b,n,req in pairs:
    v=cr(f,b);ok=v>=req;bad+=not ok
    rows.append((n,T[f],T[b],round(v,2),req,'OK' if ok else 'BUKIK'))
json.dump(rows,open('/dev/null','w'),ensure_ascii=False)
for r in rows:print(r)
print('bukik:',bad)
