exec(open('contrast.py').read().split("T=dict")[0])
D=dict(bg='#fbf7f0',s1='#ffffff',s2='#f1ebe0',s3='#e6dccb',text='#1a1511',t2='#4a4036',t3='#6a5e51',ember='#c2410c',onember='#ffffff',embertext='#a8380a',ok='#17683a',ok_bg='#dcefe2',warn='#7a5200',warn_bg='#fbeabb',danger='#b42318',linestrong='#8a7d6d')
ps=[('text','bg',4.5),('text','s2',4.5),('text','s3',4.5),('t2','bg',4.5),('t2','s1',4.5),('t2','s2',4.5),('t2','s3',4.5),('t3','bg',4.5),('t3','s1',4.5),('t3','s2',4.5),('t3','s3',4.5),('embertext','bg',4.5),('embertext','s1',4.5),('embertext','s2',4.5),('embertext','s3',4.5),('onember','ember',4.5),('ember','bg',3),('ember','s2',3),('ok','bg',4.5),('ok','ok_bg',4.5),('warn','warn_bg',4.5),('danger','bg',4.5),('linestrong','bg',3),('linestrong','s2',3)]
res=[]
for f,b,m in ps:
    c=cr(D[f],D[b]); res.append(dict(fg=D[f],bg=D[b],name=f'{f} / {b}',ratio=round(c,2),min=m,pass_=c>=m)); print('OK  ' if c>=m else 'FAIL',round(c,2),m,f,b)
# banner
for fg,bg in (('#1c1403','#f4c95d'),):
    print('banner',round(cr(fg,bg),2))
import json; json.dump(res,open('contrast-daylight.json','w'),indent=1)
