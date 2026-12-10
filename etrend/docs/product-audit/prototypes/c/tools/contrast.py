import json
def lin(c):
    c/=255
    return c/12.92 if c<=.03928 else ((c+.055)/1.055)**2.4
def L(h):
    h=h.lstrip('#'); r,g,b=[int(h[i:i+2],16) for i in (0,2,4)]
    return .2126*lin(r)+.7152*lin(g)+.0722*lin(b)
def cr(a,b):
    la,lb=L(a),L(b); 
    if la<lb: la,lb=lb,la
    return (la+.05)/(lb+.05)
def blend(fg,bg,a):
    f=[int(fg[i:i+2],16) for i in (1,3,5)]; g=[int(bg[i:i+2],16) for i in (1,3,5)]
    return '#%02x%02x%02x'%tuple(round(a*x+(1-a)*y) for x,y in zip(f,g))
T=dict(bg='#0f0e0d',s1='#181614',s2='#221f1c',s3='#2c2824',text='#f5f0e9',t2='#c3b9ac',t3='#9d9488',
 ember='#ff8f55',onember='#1c0e06',embertext='#ffa070',ok='#86d6a0',warn='#f4c95d',danger='#ff8a80',linestrong='#7a7064',
 ok_bg='#1d3326', warn_bg='#3a2f12')
# (fg,bg,min,desc)
pairs=[('text','bg',4.5,'Elsődleges szöveg / alapfelület'),('text','s1',4.5,'Elsődleges szöveg / kártya'),('text','s2',4.5,'Elsődleges szöveg / emelt felület'),('text','s3',4.5,'Elsődleges szöveg / legmagasabb felület'),
('t2','bg',4.5,'Másodlagos szöveg / alap'),('t2','s1',4.5,'Másodlagos szöveg / kártya'),('t2','s2',4.5,'Másodlagos szöveg / emelt'),('t2','s3',4.5,'Másodlagos szöveg / legmagasabb'),
('t3','bg',4.5,'Halvány szöveg / alap'),('t3','s1',4.5,'Halvány szöveg / kártya'),('t3','s2',4.5,'Halvány szöveg / emelt'),('t3','s3',4.5,'Halvány szöveg / legmagasabb'),
('embertext','bg',4.5,'Akcentus-szöveg / alap'),('embertext','s1',4.5,'Akcentus-szöveg / kártya'),('embertext','s2',4.5,'Akcentus-szöveg / emelt'),('embertext','s3',4.5,'Akcentus-szöveg / legmagasabb'),
('onember','ember',4.5,'Elsődleges gomb szövege / akcentus'),('ember','bg',3,'Akcentus (grafika, fókuszgyűrű) / alap'),('ember','s2',3,'Akcentus (grafika) / emelt'),
('ok','bg',4.5,'Siker-szöveg / alap'),('ok','ok_bg',4.5,'Siker-szöveg / siker-chip'),('warn','warn_bg',4.5,'Figyelmeztetés-szöveg / chip'),('warn','bg',4.5,'Figyelmeztetés / alap'),('danger','bg',4.5,'Hiba-szöveg / alap'),
('linestrong','bg',3,'Vezérlő-keret / alap'),('linestrong','s1',3,'Vezérlő-keret / kártya'),('linestrong','s2',3,'Vezérlő-keret / emelt'),('t3','bg',3,'Halvány ikon (nem szöveg) / alap')]
out=[]
for f,b,m,d in pairs:
    c=cr(T[f],T[b]); out.append(dict(fg=T[f],bg=T[b],name=d,ratio=round(c,2),min=m,pass_=c>=m))
# scrim over worst-case photos
for a in (.55,.7,.82):
  for ph,name in (('#ffffff','fehér'),('#d9c9a8','világos bézs'),('#808080','közép szürke')):
    bg=blend(T['bg'],ph,a); out.append(dict(fg=T['text'],bg=bg,name=f'Kép-fedőszöveg: scrim {a} / {name} fotó',ratio=round(cr(T['text'],bg),2),min=4.5,pass_=cr(T['text'],bg)>=4.5))
print(json.dumps(T))
for o in out: print(('OK  ' if o['pass_'] else 'FAIL'),o['ratio'],o['min'],o['fg'],o['bg'],o['name'])
json.dump(out,open('contrast.json','w'),ensure_ascii=False,indent=1)
