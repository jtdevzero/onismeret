import json
def lin(c):
    c/=255
    return c/12.92 if c<=0.03928 else ((c+0.055)/1.055)**2.4
def L(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16) for i in (0,2,4)]
    return 0.2126*lin(r)+0.7152*lin(g)+0.0722*lin(b)
def cr(a,b):
    la,lb=L(a),L(b)
    if la<lb: la,lb=lb,la
    return (la+0.05)/(lb+0.05)
T={
'light':dict(bg='#F3F0EA',surface='#FBFAF7',surface2='#E9E4DA',ink='#1C1B18',ink2='#45413A',muted='#615D54',line='#CFC9BD',linestrong='#8A8478',accent='#9A3716',onaccent='#FFFFFF',accenttint='#F0DACE',protein='#2B6648',carb='#7F5A10',fat='#6A4A8C',ok='#2B6648',warn='#8A5A00',err='#A3262A'),
'dark':dict(bg='#141311',surface='#1D1B18',surface2='#282520',ink='#F3EFE7',ink2='#D3CCBF',muted='#A8A194',line='#3C382F',linestrong='#7D7769',accent='#E8916B',onaccent='#1B0D06',accenttint='#3B241A',protein='#7FCB9E',carb='#E2B65A',fat='#BFA2E6',ok='#7FCB9E',warn='#E2B65A',err='#F08A8C'),
}
pairs=[('ink','bg',4.5,'Törzsszöveg a lapon'),('ink','surface',4.5,'Törzsszöveg kártyán'),('ink','surface2',4.5,'Szöveg tónusos felületen'),('ink2','bg',4.5,'Másodlagos szöveg'),('ink2','surface',4.5,'Másodlagos szöveg kártyán'),('muted','bg',4.5,'Metaadat a lapon'),('muted','surface',4.5,'Metaadat kártyán'),('muted','surface2',4.5,'Metaadat tónusos felületen'),('accent','bg',4.5,'Akcentus-szöveg/link a lapon'),('accent','surface',4.5,'Akcentus-szöveg kártyán'),('accent','accenttint',4.5,'Akcentus-szöveg címkén'),('onaccent','accent',4.5,'Szöveg az akcentus gombon'),('protein','surface',4.5,'Fehérje-adatszín (szöveg)'),('carb','surface',4.5,'Szénhidrát-adatszín (szöveg)'),('fat','surface',4.5,'Zsír-adatszín (szöveg)'),('ok','surface',4.5,'Siker-szöveg'),('warn','surface',4.5,'Figyelmeztetés-szöveg'),('err','surface',4.5,'Hiba-szöveg'),('linestrong','bg',3.0,'Vezérlő-keret (input, chip) vs lap'),('linestrong','surface',3.0,'Vezérlő-keret vs kártya'),('accent','bg',3.0,'Akcentus mint UI-elem (fókusz, kijelölés)'),('ink','bg',3.0,'Fókuszgyűrű (ink) vs lap')]
out=[]
EXTRA=[('Hero-panel szöveg','#F3EFE7','#1C1B18',4.5),('Hero-panel másodlagos szöveg','#BDB6A8','#1C1B18',4.5),('Hero-panel CTA szöveg','#1B0D06','#E8916B',4.5),('Hero-panel CTA gomb vs panel (UI)','#E8916B','#1C1B18',3.0),('Hiba-címke (err a surface-2-n, világos)','#A3262A','#E9E4DA',4.5),('Figyelmeztetés-címke (warn a surface-2-n, világos)','#8A5A00','#E9E4DA',4.5),('Banner szöveg','#F3EFE7','#1C1B18',4.5),('Banner másodlagos szöveg','#BDB6A8','#1C1B18',4.5),('Dark: err a surface-2-n','#F08A8C','#282520',4.5),('Dark: warn a surface-2-n','#E2B65A','#282520',4.5),('Dark: ink gomb (bg-szín a gombon)','#141311','#F3EFE7',4.5)]
for d,f,b,rq in EXTRA:
    v=cr(f,b); out.append(dict(theme='inverse/extra',fg=f,bg=b,fgHex=f,bgHex=b,ratio=round(v,2),req=rq,pass_=v>=rq,desc=d))
for th,t in T.items():
    for a,b,req,desc in pairs:
        v=cr(t[a],t[b]); out.append(dict(theme=th,fg=a,bg=b,fgHex=t[a],bgHex=t[b],ratio=round(v,2),req=req,pass_=v>=req,desc=desc))
json.dump(out,open('/home/user/onismeret/etrend/docs/product-audit/prototypes/a/contrast.json','w'),ensure_ascii=False,indent=1)
for o in out:
    if not o['pass_']: print('FAIL',o['theme'],o['fg'],o['bg'],o['ratio'],o['req'])
print(len(out),'pairs')
json.dump(T,open('a_tokens.json','w'))
