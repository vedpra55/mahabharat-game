"""What people wear on the head: turbans, helmets, crowns, veils and masks."""
from cloth import *
def ringp(y,off,n=36,tilt=.0,scal=0,k=0,front=0.): # points round the skull at height y above the eyes
    a=np.linspace(0,2*math.pi,n,False); o=np.stack([np.zeros(n),np.full(n,y)+tilt*np.cos(a),np.full(n,-.012)],1); d=np.stack([np.sin(a),np.zeros(n),np.cos(a)],1); return trace(SKULL,o,d,off+scal*np.sin(a*k)+front*np.maximum(0,np.cos(a))**6,.3)
def shell(m,rows,colf,flag,n=36,w=HW,inner=0): hoop(m,np.array([[W_(p) for p in ringp(*r,n=n) ] if isinstance(r,tuple) else [W_(p) for p in r] for r in rows]),colf,flag,w,inner)
def wound(m,turns,y0,y1,off,r,flag=CLOTH,tilt=.02,cross=.55,seed=3,n=22):
    """Cloth wound round and round the head."""
    q=R_(seed)
    for i in range(turns):
        t=i/max(1,turns-1); P=[]; s=(-1)**i; y=y0+(y1-y0)*t; o=off*math.sin(.75+t*1.7)
        a=np.linspace(0,2*math.pi,n,False); yy=y+tilt*np.cos(a)+s*.012*cross*np.cos(a*1)+.004*np.sin(a*2+i); O=np.stack([np.zeros(n),yy,np.full(n,-.012)],1); D=np.stack([np.sin(a),np.zeros(n),np.cos(a)],1); P=trace(SKULL,O,D,o*(1+.12*np.sin(a*2+i*1.3)),.3); P=np.array([W_(p) for p in P])
        vs=[];C=P.mean(0); m0=len(m.v); k=6; cs=[]
        for j,p in enumerate(P):
            d=p-C; d[1]=0; d/=np.linalg.norm(d)
            for b in range(k): g=2*math.pi*b/k; rr=r*(1+.15*math.sin(j*.9+i)); vs.append(tuple(p+d*math.cos(g)*rr*.62*HS+A(0,1,0)*math.sin(g)*rr*1.25*HS)); cs.append(.74+.26*max(0,math.cos(g))*(.85+.15*math.sin(j*1.7+b+i*2)))
        fs=[(j*k+b,((j+1)%n)*k+b,((j+1)%n)*k+(b+1)%k,j*k+(b+1)%k) for j in range(n) for b in range(k)]; v=[Vector(vs[x]) for x in fs[0][:3]]; ok=(v[1]-v[0]).cross(v[2]-v[0]).dot(v[0]-Vector(P[0]))>0
        paint(m,vs,fs if ok else [tuple(reversed(f)) for f in fs],np.array([(c,c,c,flag) for c in cs]),HW)
def dome(m,y0,off,flag=CLOTH,rows=6,colr=(.8,)*3,top=.0):
    P=[];n=26
    for j in range(rows):
        t=j/(rows-1); th0=math.asin((y0-.02)/.12); th=th0+(1.5-th0)*t; P.append(SKULL.onto(np.array([(math.sin(a)*math.cos(th)*.12,.02+math.sin(th)*.12,-.012+math.cos(a)*math.cos(th)*.12) for a in np.linspace(0,2*math.pi,n,False)]),off+top*t,8))
    hoop(m,np.array([[W_(p) for p in r] for r in P]),lambda t,u,p:tuple(c*(.9+.1*math.sin(u*40)) for c in colr),flag,HW); return P
def turban():
    m=M(); dome(m,.07,.018,top=.022); wound(m,5,.066,.126,.036,.0195); wound(m,2,.11,.142,.02,.02,seed=5,tilt=-.014)
    G=np.array([[W_((.045+(i/5-.5)*.045*(1+t),.02-.21*t,-.118-.018*math.sin(t*2)-.004*(i%2))) for i in range(6)] for t in(0,.3,.65,.88,.884,1)]); sheet(m,G,lambda t,u,p:(*([.82+.15*math.sin(u*12)]*3),TRIM if t>.8 else CLOTH),CLOTH,back); knot(m,(.04,.035,-.118),.017,R_(3),4); 
    for i in range(len(m.c)):   # the knot is cloth, not hair
        if m.c[i][3]==HAIR: m.c[i]=(*m.c[i][:3],CLOTH)
    for i in m.cc: m.cc[i]=[(*c[:3],CLOTH) if abs(c[3]-HAIR)<1e-6 else c for c in m.cc[i]]
    return m
def pagdi():
    m=M(); dome(m,.068,.018,top=.02); wound(m,4,.066,.108,.034,.017); wound(m,4,.075,.138,.03,.0125,TRIM if 0 else CLOTH,tilt=.03,cross=2.6,seed=9); wound(m,1,.068,.068,.047,.0065,TRIM)
    p=ringp(.098,.058)[0]; m.ball(W_(p),(.019,.024,.009),GD,METAL,HW,n=12,m=7); m.ball(W_(p+A(0,0,.008)),(.011,.015,.006),'#c4162a',w=HW,n=8,m=6)
    for i in range(5): a=(i-2)*.42; m.ball(W_(p+A(math.sin(a)*.024,-.02-math.cos(a)*.006,.0)),(.0042,)*3,'#fff3dc',w=HW,n=6,m=4)
    G=[]; 
    for j in range(9):
        t=j/8; c=p+A(0,.02+.11*t,-.012-.035*t*t); w=.017*math.sin(.35+t*2.5)+.002; G.append([W_(c+A(w*s,-.006*abs(s),0)) for s in(-1,-.5,0,.5,1)])
    sheet(m,np.array(G),lambda t,u,p:(.97,.95,.9) if t<.7 else (.9,.75,.35),MATTE,HW,both=.002); return m
def band():
    m=M(); shell(m,[(.052,.0095),(.056,.016),(.07,.0165),(.076,.0095)],lambda t,u,p:tuple([.82+.16*math.sin(t*9+u*19)]*3),EXTRA)
    for s in(-1,1): G=np.array([[W_((s*.012+s*.03*t+(i/3-.5)*.022,.06-.15*t,-.122-.022*math.sin(t*2.2)+.004*(i%2))) for i in range(4)] for t in(0,.35,.7,1)]); sheet(m,G,lambda t,u,p:(.86,.86,.86),EXTRA,back)
    m.ball(W_((0,.064,-.125)),(.017,.014,.01),(.85,)*3,EXTRA,HW,n=8,m=5); return m
def helmet(m,base,rim,cheeks=True,nose=False,spike=True,neck=True):
    P=dome(m,.055,.019,PLATE,8,base,top=.006); R=[ringp(.052,.0205),ringp(.052,.027),ringp(.07,.027),ringp(.072,.021)]; hoop(m,np.array([[W_(p) for p in r] for r in R]),lambda t,u,p:rim,METAL,HW)
    for a in range(4): q=[P[j][int(a*26/4)%26] for j in range(8)]; m.tube([W_(p+(p-A(0,.02,-.012))/np.linalg.norm(p-A(0,.02,-.012))*.003) for p in q],.0045,5,rim,METAL,HW)
    for i in range(12): p=ringp(.061,.029,12)[i]; m.ball(W_(p),(.004,)*3,rim,METAL,HW,n=5,m=3)
    if spike: m.loft([(*[0,W_((0,.132,0))[1],W_((0,0,-.02))[2]],.026,.026),(0,W_((0,.15,0))[1],W_((0,0,-.02))[2],.014,.014),(0,W_((0,.163,0))[1],W_((0,0,-.02))[2],.018,.018),(0,W_((0,.215,0))[1],W_((0,0,-.02))[2],.003,.003)],10,rim,METAL,HW)
    if cheeks:
        for s in(-1,1):
            G=[]
            for j in range(6):
                t=j/5; row=[]
                for i in range(6): u=i/5; a=s*(1.95-.95*u+.0*t); y=.058-(.135-.03*abs(u-.6))*t; row.append(W_(SKULL.onto(np.array([(math.sin(a)*.1,y,-.012+math.cos(a)*.11)]),.013)[0]))
                G.append(row)
            G=np.array(G); sheet(m,G if s<0 else G[:,::-1],lambda t,u,p:tuple(c*(.85+.2*t) for c in base) if .08<t<.9 and .1<u<.9 else (*rim,METAL),PLATE,HW,both=.004)
    if neck:
        G=np.array([[W_(A(math.sin(a)*(.098+.03*t),.056-.12*t,-.02+math.cos(a)*(.108+.035*t))) for a in np.linspace(2.05,4.23,13)] for t in(0,.25,.5,.75,.95,1)]); sheet(m,G,lambda t,u,p:(*rim,METAL) if t>.9 else tuple(c*(.75+.25*(round(t*5)%2)) for c in base),PLATE,HW,both=.004)
    if nose: p=[W_(q) for q in((0,.062,.128),(0,.03,.128),(0,-.022,.134))]; m.tube(p,[.011,.008,.007],6,rim,METAL,HW,flat=.5)
def helm(): m=M(); helmet(m,(1,1,1),GD); return m
def shira():
    m=M(); helmet(m,(1,1,1),GD,nose=True,spike=False); r=R_(2)
    for i in range(11): t=i/10; a=-.5+2.5*t; c=A(0,.03+math.cos(a)*.115,-.012-math.sin(a)*.128); d=A(0,math.cos(a),-math.sin(a)); lock(m,[W_(c),W_(c+d*.035+A(0,0,-.008)),W_(c+d*.055+A(0,-.004,-.03))],.022,(1,.42,.06) if i%2 else (.86,.2,.03),MATTE,HW,seg=4,tip=.2)
    return m
def crown(tall=1.,gem='#c4162a',points=9,feather=False):
    m=M(); n=points*6; a=np.linspace(0,2*math.pi,n,False); rows=[]; base=ringp(.058,.0175,n,.006)
    for j,(y,o) in enumerate(((0,-.004),(.001,.004),(.018,.004),(.0185,.001),(.03,.003),(.05,.006))): rows.append(ringp(.058+y,.0175+o,n,.006))
    top=ringp(.108,.026,n,.006); H=(.022+.05*np.maximum(0,np.cos(a))**3)*tall*(.35+.65*np.abs(np.cos(a*points/2))); top[:,1]+=H; rows.append(top)
    hoop(m,np.array([[W_(p) for p in r] for r in rows]),lambda t,u,p:tuple(GD) if t<.45 else tuple(c*(.8+.25*t) for c in lin('#e09a26')),METAL,HW,inner=.004)
    for i in range(points*2): p=ringp(.0675,.026,points*2,.006)[i]; m.ball(W_(p),(.006,.006,.0045),(gem if i%2 else '#1f8a5a'),w=HW,n=6,m=4)
    for i in range(points): k=i*6; m.ball(W_(top[k]),(.0055,)*3,GD if i else gem,METAL if i else MATTE,HW,n=6,m=4)
    p=ringp(.092,.031)[0]; m.ball(W_(p),(.014,.018,.007),gem,w=HW,n=10,m=6); m.ring(W_(p),.0165,.0035,GD,METAL,HW,n=14,m=5,axis='z',sy=1.2) if 0 else None
    if feather: peacock(m,A(.03,.13,.075))
    return m
def peacock(m,p,h=.15,tilt=.32):
    G=[]
    for j in range(12):
        t=j/11; c=p+A(math.sin(tilt)*h*t,math.cos(tilt)*h*t,-.03*t*t); w=(.005+.034*max(0,math.sin(max(0,t-.18)/.82*3.0))**.8); G.append([W_(c+A(math.cos(tilt)*w*s,-math.sin(tilt)*w*s-.004*abs(s),0)) for s in(-1,-.66,-.33,0,.33,.66,1)])
    def c(t,u,q):
        d=math.hypot((u-.5)*1.5,(t-.68)*2.1); return lin('#101a4a') if d<.13 else lin('#1a8fb0') if d<.27 else lin('#c98a24') if d<.4 else lin('#2f8a3a') if abs(u-.5)>.08 or t>.4 else lin('#d8c070')
    sheet(m,np.array(G),c,MATTE,HW,both=.002)
def kiri(): return crown(1.5,'#c4162a',9)
def mukut(): return crown(1.05,'#1f6fb0',7)
def mor():  return crown(.8,'#c4162a',7,True)
def raj():  # the old king's tall crown
    m=crown(1.,'#c4162a',9); P=[(0,1.785,-.004,.098,.105),(0,1.825,-.006,.09,.096),(0,1.855,-.008,.074,.078),(0,1.878,-.01,.05,.052),(0,1.89,-.01,.054,.056),(0,1.902,-.01,.03,.03),(0,1.935,-.01,.004,.004)]; m.loft([(x,y+.02,z,a,b) for x,y,z,a,b in P],18,lin('#d9922a'),METAL,HW); [m.ball((math.sin(a)*.082,1.86,-.007+math.cos(a)*.088),(.008,.012,.006),'#1f8a5a' if i%2 else '#c4162a',w=HW,n=6,m=4) for i,a in enumerate(np.linspace(0,2*math.pi,10,False))]; return m
def tika(): # a bride's jewels on hair and forehead
    m=M(); P=[(0,.112,.03),(0,.09,.066),(0,.068,.088),(0,.045,.0985)]; m.tube([W_(p) for p in SKULL.onto(np.array(P),.009)],.003,6,GD,METAL,HW); p=SKULL.onto(np.array([(0,.036,.1)]),.006)[0]; m.ball(W_(p),(.0105,.0125,.005),GD,METAL,HW,n=10,m=6); m.ball(W_(p+A(0,0,.004)),(.006,.0075,.004),'#c4162a',w=HW,n=8,m=5)
    for s in(-1,1): q=[W_(x) for x in SKULL.onto(np.array([(0,.075,.085),(s*.035,.066,.075),(s*.065,.045,.045),(s*.08,.015,.01)]),.008)]; m.tube(q,.0024,5,GD,METAL,HW); 
    m.ring(W_((.0155,-.0445,.101)),.0085,.0014,GD,METAL,HW,n=14,m=4); return m
def bindi(): m=M(); p=SKULL.onto(np.array([(0,.026,.1)]),.0004)[0]; m.ball(W_(p),(.0055,.0055,.0018),'#b3121f',w=HW,n=8,m=4); return m
def tilak(k):
    m=M(); 
    def dab(pts,r,col): m.tube([W_(p) for p in SKULL.onto(np.array(pts,float),.0004)],r,6,col,w=HW,flat=.35)
    if k==1: dab([(0,.021,.1),(0,.036,.1),(0,.056,.096)],[.0025,.0048,.0022],'#c4201a')
    if k==2:
        for s in(-1,1): dab([(s*.0045,.02,.1),(s*.009,.036,.099),(s*.0125,.06,.094)],.0025,'#f7efdc')
        dab([(0,.024,.1),(0,.052,.097)],.0025,'#ffb52a')
    if k==3:
        for i in range(3): dab([(-.034,.031+.0095*i,.09),(0,.032+.0095*i,.1),(.034,.031+.0095*i,.09)],[.0012,.0026,.0012],'#efe9dc')
        p=SKULL.onto(np.array([(0,.0415,.1)]),.001)[0]; m.ball(W_(p),(.005,.005,.002),'#c4201a',w=HW,n=8,m=4)
    return m
def mask(kind):
    """A hard mask over the whole face, with slits for the eyes."""
    m=M(); G=[];n=25;R=19
    for j in range(R):
        t=j/(R-1); y=.074-.182*t; row=[]
        for i in range(n):
            u=-1+2*i/(n-1); a=u*(1.32-.35*max(0,t-.55)/.45); row.append((math.sin(a)*.1,y+.008*u*u*(t>.8),.0+math.cos(a)*.115))
        G.append(row)
    G=np.array(G); o=np.full(G.shape[:2],.0085 if kind!='kaal' else .012); P=SKULL.onto(G.reshape(-1,3),o.ravel(),7).reshape(G.shape)
    dk=lin('#15131a'); gd=lin('#e0a032')
    def hole(p): return abs(abs(p[0])-.0325)<.0165*(1) and abs(p[1]-.001-(abs(p[0])-.0325)*.18)<.0068
    vs=[W_(p) for p in P.reshape(-1,3)]; fs=[]; 
    for j in range(R-1):
        for i in range(n-1):
            c=P[j:j+2,i:i+2].reshape(-1,3).mean(0)
            if not hole(c): fs.append((j*n+i,(j+1)*n+i,(j+1)*n+i+1,j*n+i+1))
    def col(p):
        x,y,z=p; slit=math.hypot((abs(x)-.0325)/.026,(y-.001)/.014)<1.05; mouth=abs(y+.066)<.0035 and abs(x)<.024; brow=abs(y-.03-.012*(abs(x)/.05))<.004 and .012<abs(x)<.052
        if kind=='kaal': b=gd if x>0 else dk; l=METAL; 
        else: b=dk; l=.96
        if slit or mouth: return (*[c*.25 for c in b],1)
        if brow: return (*(dk if (kind=='kaal' and x>0) else gd if kind=='kaal' else [c*2.2 for c in dk]),METAL if kind=='kaal' else 1)
        return (*b,l if l==METAL else 1.)
    fl=P.reshape(-1,3); q=[Vector(vs[i]) for i in fs[0][:3]]; ok=(q[1]-q[0]).cross(q[2]-q[0]).z>0; paint(m,vs,fs if ok else [tuple(reversed(f)) for f in fs],np.array([col(p) for p in fl]),HW)
    b=[P[0]]+[P[:,-1]][:0]; edge=list(P[0])+list(P[1:,-1])+list(P[-1,::-1][1:])+list(P[::-1,0][1:-1]); limb(np.array([W_(p) for p in edge]),.0042,gd if kind=='kaal' else lin('#2a2630'),METAL if kind=='kaal' else MATTE,HW,m)
    # the black inside, so that no skin shows round the eyes
    if kind=='kaal':
        for s in(-1,1): h=[W_(p) for p in SKULL.onto(np.array([(s*.028,.075,.09),(s*.045,.098,.075),(s*.052,.13,.06),(s*.044,.158,.055)]),.012)]; h[2]=W_((s*.066,.135,.062)); h[3]=W_((s*.06,.175,.07)); m.tube(h,[.011,.0085,.006,.0015],7,gd if s>0 else dk,METAL,HW)
    return m
def hood(): # black cloth tied over head and neck: only the eyes are free
    m=M(); n=30; rows=[]; 
    P=dome(m,.05,.0145,CLOTH,6,(.8,.8,.8)); shell(m,[(.045,.012),(.05,.021),(.066,.022),(.075,.015)],lambda t,u,p:tuple([.8+.2*math.sin(u*30)]*3),EXTRA,n=30)
    G=[ringp(y,o,n,ti) for y,o,ti in((-.026,.006,-.014),(-.03,.0115,-.014),(-.055,.012,-.008),(-.085,.0125,-.004),(-.115,.012,0))]; G=[[W_(p) for p in r] for r in G]; b=[]
    for k,(y,rx,rz,z) in enumerate(((1.545,.085,.088,.004),(1.5,.105,.1,.0),(1.462,.135,.115,-.004),(1.45,.12,.1,-.004))): b.append([(math.sin(a)*rx*(1+.03*math.sin(a*7+k)),y+.006*math.sin(a*5+k*2),z+math.cos(a)*rz) for a in np.linspace(0,2*math.pi,n,False)])
    hoop(m,np.array(G+b),lambda t,u,p:tuple([.72+.25*abs(math.sin(u*22+t*5))]*3),CLOTH,back)
    H=np.array([[W_(SKULL.onto(np.array([(math.sin(a)*.11,y,-.012+math.cos(a)*.12)]),.0115)[0]) for a in np.linspace(1.35,4.93,16)] for y in(.055,.02,-.035)]); sheet(m,H,lambda t,u,p:(.7,)*3,CLOTH,HW); return m
