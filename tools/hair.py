"""Hair and beards: a painted cap that follows the skull, and soft locks laid over it."""
from flesh import *
R_=random.Random
SKULL=head(1)[0]
HW={'head':1}
def back(p): k=ss(1.47,1.66,p[1]); return {'head':k,'chest':1-k}
def hl(a): # where the hair begins, by the way you look round the head (0 = front): height above the eyes
    a=abs((a+math.pi)%(2*math.pi)-math.pi); return .066-.004*math.cos(a*3) if a<.75 else .066-(a-.75)/.62*.058 if a<1.37 else .008-(a-1.37)/.35*.045 if a<1.72 else -.037-(a-1.72)/1.42*.045
def cap(m,off=.0045,hi=0,recede=0.,n=24,rows=7,top=1.,col=1.):
    """The scalp: rows of points from the hairline up to the crown, on the skull."""
    P=[];C=[]
    for j in range(rows):
        t=j/(rows-1); row=[]
        for i in range(n):
            a=2*math.pi*i/n; y0=hl(a)+hi+recede*max(0,math.cos(a)); th0=math.asin(max(-.95,min(.95,(y0-.02)/.1))); th=th0+(math.pi/2*top-th0)*t; row.append((math.sin(a)*math.cos(th)*.12,.02+math.sin(th)*.12,-.012+math.cos(a)*math.cos(th)*.12))
        P.append(row)
    P=np.array(P); Q=SKULL.onto(P.reshape(-1,3),(np.array([.0012]+[off*.75]+[off]*(rows-2)).repeat(n)),9).reshape(P.shape); W=np.array([[W_(p) for p in r] for r in Q])
    hoop(m,W,lambda t,u,p:tuple([col*(.62+.2*min(1,t*4)+.13*math.sin(u*n*2.2))]*3),HAIR,lambda p:{'head':1} if p[1]>1.62 else {'head':.75,'neck':.25})
    m.ball(W_(SKULL.onto(np.array([(0,.13,-.012)]),off*.5)[0]),(.03,.006,.03),(col*.8,)*3,HAIR,HW,n=8,m=4)
def on(a,th,off): # a point on the skull
    p=np.array([(math.sin(a)*math.cos(th)*.12,.02+math.sin(th)*.12,-.012+math.cos(a)*math.cos(th)*.12)]); return SKULL.onto(p,off,7)[0]
def tone(r): k=r.uniform(.78,1.08); return (k,k,k)
def comb(m,to,r,n=26,rad=.0125,lo=.0,end=None,lift=.006,arc=(0,2*math.pi),recede=0.,jit=.12,seg=5):
    """Locks that start at the hairline and sweep over the head to one point."""
    for i in range(n):
        a=arc[0]+(arc[1]-arc[0])*(i+.5)/n+r.uniform(-jit,jit)*.4; y0=hl(a)+lo+recede*max(0,math.cos(a)); th=math.asin(max(-.9,min(.9,(y0-.02)/.1))); p0=on(a,th,.0015); T=A(*to); pts=[p0]
        for t in(.25,.5,.75): q=p0*(1-t)+T*t+A(0,.0,0); q=SKULL.onto(q[None],lift+.004*math.sin(t*3.14),6)[0] if SKULL(q[None])[0]<.03 else q; pts.append(q)
        pts.append(T if end is None else T+A(*end)); lock(m,[W_(p) for p in pts],rad*HS*r.uniform(.85,1.15),tone(r),w=back if to[1]<-.02 else HW,seg=seg,tip=.5)
def part(m,to,r,n=13,rad=.0155,lift=.0065,dip=.0,wave=.0):
    """Hair parted in the middle and drawn back over the ears to one point."""
    for s in(-1,1):
        for i in range(n):
            t=i/(n-1); a0=.02+.03*t; th=.52+t*1.5; p0=SKULL.onto(np.array([(s*.004,.02+math.sin(th)*.12,-.012+math.cos(th)*.12)]),.0035,7)[0]; T=A(*to); pts=[p0]
            side=1.02-.34*t; low=.052-.062*(1-t)**1.2-dip
            for q,(sx,y,z) in enumerate(((.05,.085+.02*t-.012*(1-t),.055*(1-t)-.03*t),(.083*side,.03+low,.022-.055*t),(.07*side,low*.6-.004,-.062-.012*t))):
                k=SKULL.onto(np.array([(s*sx,y+(.004*math.sin(i*2+q) if wave else 0),z)]),lift+.003*q*.5,6)[0]; pts.append(k)
            pts.append(T+A(s*.006,.012*(t-.5),0)); lock(m,[W_(p) for p in pts],rad*HS*r.uniform(.92,1.12),tone(r),w=back if to[1]<-.03 else HW,seg=6,tip=.55,shade=.6)
def fall(m,r,n,y1,rad=.013,arc=(1.75,4.53),spread=1.,wave=.008,start=.03,w=back,front=False):
    """Locks that hang down over the shoulders and back."""
    for i in range(n):
        a=arc[0]+(arc[1]-arc[0])*(i+.5)/n+r.uniform(-.08,.08); th=r.uniform(-.05,.35)+start*3; p=on(a,th,.006); sx,cz=math.sin(a),math.cos(a); L=y1+r.uniform(-.045,.045); q=[p]
        for k,t in enumerate((.3,.62,1.)):
            y=p[1]+(L-p[1])*t; o=.085+.026*spread*t; z=-.012+cz*o*(.98+.1*t)-.022*t*(cz<0.35); x=sx*o*1.05+math.sin(i*2.1+t*5)*wave*(1+t); q.append(A(x,y,z))
        lock(m,[W_(p) for p in q],rad*HS*r.uniform(.85,1.2),tone(r),w=w,seg=5,tip=.15)
def curls(m,r,n=70,rad=.0165,lo=-.0,big=1.):
    for i in range(n):
        g=(i+.5)/n; th=math.asin(1-g*1.28); a=i*2.399963; a_=(a+math.pi)%(2*math.pi)-math.pi; y=.02+math.sin(th)*.1
        if y<hl(a_)+lo+.004: continue
        p=on(a,th,.007*big+r.uniform(0,.004)); d=p-A(0,.02,-.012); d/=np.linalg.norm(d); u=np.cross(d,A(0,1,.2)); u/=np.linalg.norm(u)+1e-9; v=np.cross(d,u); k=rad*r.uniform(.8,1.1); s=r.choice((-1,1)); ph=r.uniform(0,6.28)
        pts=[W_(p+(u*math.cos(ph+s*t)+v*math.sin(ph+s*t))*k*(.75-.1*t)+d*(.002+.0022*t)) for t in(0,1.3,2.6,3.9,5.0)]; lock(m,pts,.0085*HS*big,tone(r),w=HW,seg=5,n=4,flat=.9,tip=.35)
def knot(m,c,rad,r,n=9,col=None,w=HW,sq=(1,1,1)):
    """A bun wound from thick locks."""
    m.ball(W_(c),tuple(rad*.82*HS*k for k in sq),(.55,)*3,HAIR,w,n=12,m=8)
    for i in range(n):
        ph=i/n*math.pi*2; ax=rot(ph*.5+.4,ph,.5*math.sin(ph*2)); pts=[]
        for t in range(6): a=t/5*math.pi*1.15; q=ax@A(math.cos(a),math.sin(a),0)*rad; pts.append(W_(A(*c)+q*A(*sq)))
        lock(m,pts,rad*.4*HS,tone(r),w=w,seg=6,flat=.6,tip=.6)
def hair(k):
    m=M(); r=R_(k*7+1)
    if k==1:   # short, combed back
        cap(m,.0055); comb(m,(0,.075,-.095),r,24,.0135,arc=(-1.5,1.5),lift=.0075); comb(m,(0,-.04,-.098),r,16,.0125,arc=(1.4,4.88),lo=.055,lift=.006)
    if k==2:   # long and open, over the shoulders
        cap(m,.006); comb(m,(0,.06,-.1),r,20,.015,arc=(-1.35,1.35),lift=.008); fall(m,r,17,-.215,.0165); fall(m,r,9,-.13,.014,start=.12,spread=.8)
    if k==3:   # tied on top of the head
        cap(m,.005); comb(m,(0,.128,-.03),r,30,.0125,lift=.006); knot(m,(0,.152,-.03),.031,r,9,sq=(1,.95,1)); m.ring(W_((0,.128,-.03)),.022*HS,.006*HS,(1,1,1),TRIM,HW,n=14,m=6)
    if k==4:   # thick curls
        cap(m,.007); curls(m,r,84,.0175)
    if k==5:   # an old man's long white hair, tied on top
        cap(m,.0045,recede=.012); comb(m,(0,.12,-.035),r,24,.012,lift=.005,arc=(-1.9,1.9),recede=.012); knot(m,(0,.142,-.038),.025,r,7); fall(m,r,13,-.23,.0135,spread=.7,wave=.005); m.ring(W_((0,.122,-.036)),.019*HS,.005*HS,(1,1,1),TRIM,HW,n=12,m=6)
    if k==6:   # a low bun at the back, for women
        cap(m,.0045); part(m,(0,-.012,-.108),r); knot(m,(0,-.018,-.134),.04,r,10,sq=(1.1,1,.8))
        for i in range(12): a=i/12*6.283; m.ball(W_((math.sin(a)*.043,-.018+math.cos(a)*.04,-.121)),(.0095,.0095,.008),'#fff6e0' if i%3 else '#ff9a1f',w=HW,n=6,m=4)
    if k==12:  # under a veil: parted and flat
        cap(m,.0045); part(m,(0,-.02,-.1),r,10)
    if k==7:   # a prince: tied half up, the rest falls on the neck
        cap(m,.006); comb(m,(0,.085,-.095),r,26,.0135,lift=.0075,arc=(-1.8,1.8)); knot(m,(0,.085,-.112),.022,r,6); fall(m,r,17,-.15,.015,wave=.012)
    if k==8:   # shaved in front, a lock at the back: a priest
        cap(m,.0042,n=26,rows=6,col=.75,recede=.03); [lock(m,[W_(p) for p in((0,.095,-.085),(.004+q,.075,-.118),(.002,.02+q,-.13),(-.006,-.03,-.122+q))],.009,tone(r),w=HW,seg=7) for q in(-.004,.003,.007)]
    if k==9:   # a girl's two buns
        cap(m,.006); 
        for s in(-1,1): comb(m,(s*.066,.085,-.045),r,15,.0125,lift=.006,arc=(0,3.14) if s>0 else (3.14,6.28)); knot(m,(s*.078,.103,-.052),.027,r,7); m.ring(W_((s*.068,.088,-.047)),.02*HS,.0065*HS,(1,1,1),TRIM,HW,n=12,m=6)
    if k==10:  # one long plait
        cap(m,.0045); part(m,(0,-.045,-.1),r,dip=.004)
        for i in range(15):
            t=i/14; s=(-1)**i; y=-.05-.36*t; z=-.112-.03*math.sin(t*2.6); k_=.017*(1-.45*t); lock(m,[W_((s*k_*.9,y+.02,z)),W_((s*k_*.3,y+.002,z-k_*.75)),W_((-s*k_*.55,y-.018,z-.002))],k_*.85*HS,tone(r),w=back,seg=4,flat=.75,tip=.6)
        m.ring(W_((0,-.42,-.122)),.0095,.005,(1,1,1),TRIM,back,n=10,m=5); lock(m,[W_((0,-.42,-.122)),W_((.002,-.45,-.118)),W_((0,-.475,-.116))],.012,(1,1,1),w=back,seg=4)
    if k==11:  # rough and short, a soldier's
        cap(m,.005); 
        for i in range(46):
            g=(i+.5)/46; th=math.asin(1-g*1.1); a=i*2.399963; a_=(a+math.pi)%(2*math.pi)-math.pi; y=.02+math.sin(th)*.1
            if y<hl(a_)+.01: continue
            p=on(a,th,.004); d=p-A(0,.02,-.012); d/=np.linalg.norm(d); f=A(d[0]*.6,-.3,d[2]*.6-.5); q=SKULL.onto((p+f*.022)[None],.009)[0]; e=SKULL.onto((p+f*.042)[None],.007)[0]; lock(m,[W_(p),W_(q),W_(e)],.0145*HS,tone(r),w=HW,seg=4,tip=.1)
    return m
JAW=[(a,) for a in range(0)]
def fuzz(m,off,y0,y1,rows=6,n=22,ear=1.35):
    """The beard's bed: follows cheek, jaw and chin from ear to ear."""
    P=[];O=[]
    for j in range(rows):
        t=j/(rows-1); row=[]
        for i in range(n):
            u=-1+2*i/(n-1); a=u*ear; top=-.079+.062*abs(u)**1.55*(1 if abs(u)>.28 else .6)+y0; bot=-.128+.052*abs(u)**1.8+y1; y=top+(bot-top)*t; row.append((math.sin(a)*.1,y,.0+math.cos(a)*.115)); O.append(off*math.sin(min(1,.12+t*1.1)*2.6)*(1-.75*abs(u)**4)+.0004)
        P.append(row)
    P=np.array(P); Q=SKULL.onto(P.reshape(-1,3),np.array(O),8).reshape(P.shape); sheet(m,[[W_(p) for p in r] for r in Q][::-1],lambda t,u,p:tuple([.66+.16*math.sin(u*n*2.3)+.1*t]*3),HAIR,HW,double=False); return Q
def tash(m,r,wide=1.,curl=0.,rad=.0052,drop=.012):
    for s in(-1,1):
        for q in range(3):
            y=-.0555-.0022*q; pts=np.array([(s*.0015,y+.0015,.106),(s*.012,y-.001,.1055),(s*.024*wide,y-.006-drop*.3,.097),(s*.0335*wide,y-.008-drop+curl*.55,.083)]); P=[SKULL.onto(p[None],.0028,4)[0] for p in pts]
            if curl: P.append(P[-1]+A(s*.009,.013*curl/.02*.6,-.004))
            lock(m,[W_(p) for p in P],rad*HS*(1-.12*q),tone(r),w=HW,seg=5,flat=.62,tip=.12)
def beard(k):
    m=M(); r=R_(k*5+2)
    if k==1: tash(m,r,1.02,.006)
    if k in(2,3,4,5):
        Q=fuzz(m,{2:.0055,3:.009,4:.009,5:.011}[k],{2:-.004,3:0,4:0,5:.006}[k],{2:.004,3:0,4:0,5:-.002}[k]); tash(m,r,1.08,{2:0,3:0,4:-.004,5:.02}[k],.0056)
        L={2:.018,3:.05,4:.155,5:.072}[k]; n={2:26,3:34,4:40,5:42}[k]
        for i in range(n):
            u=-1+2*((i*.618)%1); j=1+(i%4); a=u*1.3; q=Q[min(j,5)][int((u+1)/2*21)]; l=L*(1-.72*abs(u)**1.4)*r.uniform(.75,1.15); d=A(math.sin(a)*.25,-1,.28*math.cos(a)); d2=A(-math.sin(a)*.55,-1,-.05 if L<.1 else -.18)
            lock(m,[W_(q),W_(q+d*l*.45),W_(q+d*l*.5+d2*l*.5)],{2:.0085,3:.0105,4:.0115,5:.012}[k]*HS,tone(r),w=(lambda p:{'head':1}) if L<.1 else (lambda p:{'head':ss(1.38,1.52,p[1]),'chest':1-ss(1.38,1.52,p[1])}),seg=5,tip=.12)
        lock(m,[W_((0,-.0755,.0975)),W_((0,-.088,.0985)),W_((0,-.1,.099))],.008,tone(r),w=HW,seg=3)
    return m
