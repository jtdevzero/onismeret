import numpy as np, math, random
from PIL import Image, ImageDraw, ImageFilter
def noise(n,sigma,seed):
    r=np.random.default_rng(seed); f=np.fft.fft2(r.standard_normal((n,n)))
    k=np.fft.fftfreq(n)[:,None]**2+np.fft.fftfreq(n)[None,:]**2
    f*=np.exp(-k*(2*np.pi*sigma)**2/2); a=np.real(np.fft.ifft2(f)); return (a-a.mean())/a.std()
def make(N, seed, out, density=1.0):
    S=2; n=N*S; rnd=random.Random(seed)
    L=Image.new('L',(n,n),0); d=ImageDraw.Draw(L)
    def vein(x,y,ang,width,length,depth):
        pts=[(x,y)]; step=rnd.uniform(14,26)*S
        for i in range(int(length/step)):
            ang+=rnd.gauss(0,0.22) if rnd.random()>0.12 else rnd.gauss(0,0.7)
            x+=math.cos(ang)*step; y+=math.sin(ang)*step; pts.append((x,y))
            if depth<3 and rnd.random()<0.12: vein(x,y,ang+rnd.choice([-1,1])*rnd.uniform(.4,1.1),width*0.55,length*0.35,depth+1)
        w=max(1,int(width))
        d.line(pts,fill=int(255*min(1,0.35+width/(5*S))),width=w,joint='curve')
    for i in range(int(9*density)):
        a=rnd.uniform(0.5,1.2)+rnd.choice([0,0,math.pi/2*0])  # mostly diagonal
        vein(rnd.uniform(-0.1,1.1)*n,rnd.uniform(-0.1,0.4)*n,a,rnd.uniform(2.6,7)*S,n*rnd.uniform(.9,1.6),0)
    for i in range(int(14*density)):
        vein(rnd.uniform(0,1)*n,rnd.uniform(0,1)*n,rnd.uniform(0,6.28),rnd.uniform(1.1,2.2)*S,n*rnd.uniform(.15,.4),1)
    glow=L.filter(ImageFilter.GaussianBlur(5*S)); fine=L.filter(ImageFilter.GaussianBlur(.7*S))
    L=np.asarray(L.resize((N,N),Image.LANCZOS),float)/255
    fine=np.asarray(fine.resize((N,N),Image.LANCZOS),float)/255
    glow=np.asarray(glow.resize((N,N),Image.LANCZOS),float)/255
    # vein presence modulation (non-uniform brightness along veins)
    mod=np.clip(0.55+0.55*noise(N,26,seed+5),0.1,1.2)
    v=np.clip(fine*mod,0,1); g=np.clip(glow*1.6,0,1)
    base=np.array([18,18,16])[None,None,:]+ (noise(N,40,seed+1)[...,None]*2.4+noise(N,10,seed+2)[...,None]*1.1)
    # soft cloudy grey-brown patches
    cl=np.clip(noise(N,60,seed+3),0,3)[...,None]*np.array([5,4.5,3.5])
    gold=np.array([196,160,99]); champ=np.array([232,204,150])
    col=base+cl+g[...,None]*np.array([40,30,14])*0.55
    col=col*(1-v[...,None])+(gold*(1-v[...,None]*0.35)+champ*(v[...,None]*0.35))*v[...,None]
    Image.fromarray(np.clip(col,0,255).astype('uint8')).save(out,quality=80)
make(1024,3,'marble-1.webp'); make(1024,17,'marble-2.webp',1.3)
