# Makes the menu pictures. 1: node tools/menu/shapes.cjs DIR   2: put nine 1920x1080 pictures of the game in DIR (s_load, s_c1 .. s_c8 .png; the camera is view.pose on a page opened with ?test)   3: python3 tools/menu/carve.py DIR public/art
import sys,numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf, zoom, binary_fill_holes
S=sys.argv[1]+'/'; A=sys.argv[2]+'/'; rng=np.random.default_rng(4)
def ramp(t,cols):
    x=np.linspace(0,1,len(cols)); c=np.array(cols,float); t=np.clip(t,0,1); return np.stack([np.interp(t,x,c[:,i]) for i in range(3)],-1)
GOLD=[(38,10,4),(104,46,10),(178,104,24),(236,170,58),(255,222,130),(255,250,222)]
def carve(name,bev,hgt,out,scale=1.0,shadow=0,up=2,tex=.5):
    im=np.asarray(Image.open(S+'m_'+name+'.png').convert('RGB')).astype(float)/255
    if up>1: im=np.clip(np.stack([zoom(im[...,i],up,order=1) for i in range(2)],-1),0,1)
    r,g=im[...,0],im[...,1]; h=np.zeros_like(r)
    for m,b,k in ((r,bev*up,1),(g,bev*up*.7,.8)):
        d=np.minimum(edt(m>.5)/b,1); h+=k*np.sqrt(1-(1-d)**2)*b*hgt*(m>.5)
    n1=gf(rng.normal(size=h.shape),6*up); n2=gf(rng.normal(size=h.shape),1.4*up); h2=gf(h,.7*up)+tex*(n1/n1.std()*.9+n2/n2.std()*.22)
    gy,gx=np.gradient(h2); nz=1/np.sqrt(1+gx**2+gy**2); nx,ny=-gx*nz,-gy*nz
    l=np.array([-.42,-.72,.55]); l/=np.linalg.norm(l); dif=np.clip(nx*l[0]+ny*l[1]+nz*l[2],0,1)
    ry=2*nz*ny; rx=2*nz*nx                                    # mirror of the sky above and the ground below
    env=.5+.5*np.tanh((-ry-.12)*2.6)*.8+.16*np.sin(rx*5+ry*9)
    ao=np.clip(1-(gf(h,5*up)-h)/(bev*up*hgt*1.1+1e-6),.25,1)
    yy=np.linspace(0,1,h.shape[0])[:,None]
    t=.08+.5*dif+.46*env*(.55+.45*dif); t=t*(.6+.4*ao)+.05*(1-yy)-.03
    c=ramp(t,GOLD); sp=np.clip(dif,0,1)**26; c+=sp[...,None]*np.array([90,80,60])
    a=np.clip(gf(np.maximum(r,g),.45*up)*1.5-.25,0,1)
    H,W=h.shape
    if shadow:                                                # a dark cut edge, then a soft shadow on what lies behind
        e=np.clip(gf((edt(a<.5)<shadow*up*.32).astype(float),.6*up),0,1); s=np.roll(gf(a,shadow*up*.5),int(shadow*up*.55),0)*.75; back=np.maximum(e*.96,s)
        c=(c*a[...,None]+np.array([26,6,8])*(1-a[...,None])); A2=np.maximum(a,back)
        # colour under the letter edge is the dark cut
    else: A2=a
    q=np.dstack([np.clip(c,0,255),A2*255]).astype('uint8'); q=Image.fromarray(q,'RGBA'); q=q.resize((round(W/up*scale),round(H/up*scale)),Image.LANCZOS); return q
def crop(q,p=2): b=q.getchannel('A').point(lambda v:255 if v>6 else 0).getbbox(); return q.crop((max(0,b[0]-p),max(0,b[1]-p),min(q.width,b[2]+p),min(q.height,b[3]+p)))
for n,o,s in (('logo_en','logo-en',.76),('logo_hi','logo-hi',1.0)): q=crop(carve(n,15,1.15,o,s,20)); q.save(A+o+'.webp',quality=88,method=6); print(o,q.size)
carve('wheel',9,1.1,'wheel',.9,0).save(A+'wheel.webp',quality=86,method=6)
carve('frame',6,1.0,'frame',1,0,3,.25).crop((8,8,412,412)).save(A+'frame.webp',quality=90,method=6)
carve('rule',5,1.0,'rule',1,0,3,.25).save(A+'rule.webp',quality=90,method=6)
carve('mark',7,1.1,'mark',1,0,3,.25).save(A+'mark.webp',quality=90,method=6)
def plate(o,top,bot,glow):
    p=carve('plate',3,1.0,'plate',1,0,3,.2); a=np.asarray(p).astype(float); m=gf(binary_fill_holes(a[...,3]>60).astype(float),.5)[...,None]; y=np.linspace(0,1,100)[:,None,None]; x=np.abs(np.linspace(-1,1,300))[None,:,None]
    f=np.array(top)*(1-y)+np.array(bot)*y; f=f+np.array(glow)*np.exp(-((y-.12)/.12)**2)*(1-.6*x)+np.array(glow)*.5*np.exp(-((y-.95)/.2)**2); f=f+rng.normal(size=(100,300,1))*1.5
    k=a[...,3:]/255; al=k+m*(1-k)*(.93); q=np.dstack([np.clip((a[...,:3]*k+f*(1-k)*m)/np.maximum(k+(1-k)*m,1e-3),0,255),al*255]).astype('uint8'); Image.fromarray(q,'RGBA').save(A+o+'.webp',quality=90,method=6)
plate('plate',(58,15,18),(24,5,12),(38,16,10)); plate('plate-on',(214,92,20),(126,32,12),(60,44,18))
# dark red silk with a woven pattern, no seams
m=np.asarray(Image.open(S+'art/m_booti.png').convert('RGB')).astype(float)/255; N=192; Y,X=np.mgrid[0:N,0:N]
w=.5+.5*np.sin(X*np.pi*2/3)*np.sin(Y*np.pi*2/3); no=gf(rng.normal(size=(N,N)),1.1,mode='wrap'); no/=no.std(); big=gf(rng.normal(size=(N,N)),22,mode='wrap'); big/=abs(big).max()
c=np.array([50,11,18.])*(1+.10*(w-.5)+.045*no+.16*big)[...,None]; r=gf(m[...,0],.6,mode='wrap')[...,None]; g=gf(m[...,1],.6,mode='wrap')[...,None]
c=c*(1-r)+np.array([92,28,26.])*(1+.25*(w-.5))[...,None]*r; c=c*(1-g*.75)+np.array([176,112,44.])*(1+.3*(w-.5))[...,None]*g*.75
Image.fromarray(np.clip(c,0,255).astype('uint8')).save(A+'silk.webp',quality=82,method=6)
# the pictures: warmer light, deeper dark, soft edges
for n,o,q in (('s_load','load',80),('s_c1','c1',74),('s_c2','c2',74),('s_c3','c3',74),('s_c4','c4',74),('s_c5','c5',74),('s_c6','c6',74),('s_c7','c7',74),('s_c8','c8',74)):
    c=np.asarray(Image.open(S+n+'.png').convert('RGB').resize((1600,900),Image.LANCZOS)).astype(float)/255; H,W=c.shape[:2]; Y,X=np.mgrid[0:H,0:W]
    glow=np.stack([gf(np.clip(c[...,i]-.62,0,1),28) for i in range(3)],-1); c=c+glow*1.1*np.array([1.1,.9,.6]); c=c+(c*c*(3-2*c)-c)*.36
    v=1-.42*np.clip(((X/W-.5)**2*1.5+(Y/H-.5)**2*2.1)*1.6,0,1); L=c.mean(-1,keepdims=True); c=L+(c-L)*1.02; c=c*v[...,None]; c=c+rng.normal(size=(H,W,1))*.008
    Image.fromarray((np.clip(c,0,1)*255).astype('uint8')).save(A+o+'.webp',quality=q,method=6)
