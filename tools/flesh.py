"""Bodies and heads. Colours are painted near white; the game tints skin, hair and cloth for each person."""
from sculpt import *
from characters import wtorso,warm,wleg,ss
WT={'hips':1}
def tor(p): return wtorso(p)
def shoulder(p): k=ss(.13,.23,p[0]); return {'chest':1-k*.8,'arm*':k*.8}
def armw(p): y=p[1]; e=ss(1.09,1.21,y); h=1-ss(.875,.93,y); return {'arm*':e,'fore*':(1-e)*(1-h),'hand*':(1-e)*h}
def legw(p): return {k.replace('L','*'):v for k,v in wleg('L',True)(p).items()}
H1={'hand*':1}; F1={'foot*':1}
def body(f=False,arms=True,trunk=True):
    """The bare body, man or woman."""
    c=Clay(); s=.032 if f else 0  # a woman's shoulders are narrower
    if not trunk: pass
    elif not f:
        c.ell((0,.955,-.004),(.148,.115,.104),w=legw).ell((.07,.905,-.052),(.082,.085,.068),.04,legw).ell((0,1.1,.002),(.128,.15,.088),.07,tor).ell((0,1.275,-.008),(.15,.16,.108),.06,tor).ell((0,1.375,-.014),(.158,.085,.088),.05,tor)
        c.ell((.076,1.338,.062),(.082,.056,.042),.022,tor,rz=.2,ry=.25).ell((.122,1.25,-.04),(.045,.13,.058),.04,tor,rz=-.12).ell((.085,1.365,-.078),(.062,.08,.032),.03,tor)
        for y,q in((1.205,.03),(1.145,.031),(1.08,.03)): c.ell((.034,y,.082-(1.205-y)*.05),(q,.029,.017),.012,tor)
        c.ell((.105,1.115,.045),(.035,.075,.045),.03,tor)
        c.cone((.03,1.535,-.028),(.165,1.452,-.012),.03,.03,.05,shoulder).cone((.02,1.45,.056),(.165,1.46,.012),.009,.01,.034,{'chest':1})
    else:
        c.ell((0,.95,-.006),(.158,.118,.108),w=legw).ell((.075,.9,-.05),(.088,.092,.07),.04,legw).ell((0,1.095,.0),(.112,.15,.08),.08,tor).ell((0,1.275,-.01),(.13,.155,.095),.06,tor).ell((0,1.375,-.016),(.135,.08,.078),.05,tor)
        c.ell((.058,1.292,.058),(.062,.062,.048),.035,tor).ell((.075,1.36,-.07),(.055,.075,.03),.03,tor).cone((.028,1.535,-.024),(.14,1.455,-.012),.024,.024,.05,shoulder).cone((.018,1.455,.056),(.14,1.46,.014),.006,.007,.026,{'chest':1})
    n=(.051,.046) if f else (.06,.053)
    if trunk: c.cone((0,1.45,-.018),(0,1.6,-.015),n[0],n[1],.035,{'neck':.8,'chest':.2}).cone((.042,1.59,-.012),(.012,1.468,.042),.011,.009,.018,{'neck':1})
    a=.82 if f else 1; X=lambda x:x-s
    if not arms: return c
    c.ell((X(.21),1.402,0),(.054*a,.074*a,.058*a),.045,shoulder,rz=.12).cone((X(.222),1.41,0),(X(.25),1.15,0),.046*a,.036*a,.03,armw).ell((X(.234),1.285,.018),(.034*a,.07,.034*a),.016,armw).ell((X(.246),1.29,-.02),(.034*a,.082,.032*a),.016,armw)
    c.cone((X(.25),1.15,0),(X(.265),.915,.004),.034*a,.0245*a,.02,armw).ell((X(.259),1.085,.004),(.039*a,.072,.038*a),.02,armw)
    h=.88 if f else 1; Y=lambda y:.9+(y-.9)*h
    c.ell((X(.283),Y(.848),.002),(.0165,.046,.041*h),.014,H1)
    for i in range(4): z=(.031-.0205*i)*h; l=(1,1.06,1,.86)[i]; c.path([(X(.285),Y(.822),z),(X(.277),Y(.822-.036*l),z),(X(.257),Y(.822-.042*l),z),(X(.243),Y(.806),z)],[.0098*h,.0096*h,.0088*h,.0076*h],.004,H1)
    c.path([(X(.277),Y(.876),.03),(X(.264),Y(.846),.047),(X(.248),Y(.82),.04)],[.013*h,.0108*h,.0088*h],.012,H1)
    if not trunk: return c
    t=1.03 if f else 1
    c.cone((.098,.9,0),(.112,.51,.008),.082*t,.05,.035,legw).ell((.112,.71,.03),(.057,.14,.052),.03,legw).ell((.1,.72,-.03),(.055,.13,.05),.03,legw).ell((.114,.5,.018),(.042,.046,.04),.02,legw)
    c.cone((.114,.48,.002),(.116,.1,-.008),.043,.029,.02,legw).ell((.119,.365,-.03),(.042,.095,.038),.025,legw).ell((.109,.36,-.028),(.036,.08,.036),.02,legw).ell((.116,.088,-.008),(.036,.022,.032),.016,legw)
    c.ell((.117,.04,-.036),(.031,.04,.034),.02,F1).cone((.117,.06,0),(.124,.026,.112),.036,.02,.02,F1,sq=(1.1,.85,1))
    for i,(x,z,r) in enumerate(((.103,.146,.0148),(.124,.147,.0115),(.139,.138,.0105),(.151,.126,.0098),(.161,.112,.0092))): c.cone((x+.004,.022,.095-.004*i),(x,.015,z),.013,r,.008,F1)
    c.floor(.004); return c
@memo
def flesh(f=False,tris=4600):
    """The skin of the body with its bone weights and colours, as plain lists."""
    c,v,fc,col=body_mesh(f,tris); return v,fc,weigh(c,v),col
@memo
def face(n): m=head_mesh(n)[0]; return m.v,m.f,m.c,m.w,m.n,m.cc
def body_mesh(f=False,tris=4600):
    c=body(f); hi=(.36,1.6,.2); v,fc=cut(c,(-.36,-.005,-.17),hi,.0068)
    v,fc=thin(v,fc,tris,None,1); v=even(c,v,fc,5,(np.abs(v[:,0])>.19)&(v[:,1]<.9)&(v[:,1]>.7)); x=np.abs(v[:,0]); y=v[:,1]; col=np.ones((len(v),3))
    def tone(m,k): col[:]=col*(1-m[:,None])+np.array(k)*col*m[:,None]
    tone(1-ssn(.95,1.35,y),(.9,.87,.86)); g=c.grad(v); tone(np.clip(-g[:,1],0,1)*.6,(.8,.72,.7))
    hand=(y<.9)&(x>.19)&(y>.7); tone(hand*ssn(.93,.82,y)*(.4+.6*ssn(.8,.77,y)),(.84,.76,.74)); tone(ssn(.12,.02,y),(.78,.7,.68)); tone(np.exp(-((y-.5)/.03)**2)*(v[:,2]>0)*.6,(.82,.75,.73)); tone(np.exp(-((y-1.15)/.025)**2)*(x>.19)*.5,(.84,.77,.75))
    if not f:
        for s in(-1,1): q=np.linalg.norm(v-A(s*.09,1.318,.1),axis=1); tone(1-ssn(.012,.022,q),(.62,.46,.42))
        q=np.linalg.norm(v-A(0,1.07,.09),axis=1); tone(1-ssn(.006,.02,q),(.55,.45,.42)); tone(np.exp(-(x/.01)**2)*(v[:,2]>.04)*(y>1.08)*(y<1.4)*.5,(.8,.73,.71))
    flag=np.full(len(v),SKIN)
    return c,v,fc,np.concatenate([col,flag[:,None]],1)
# ---------------------------------------------------------------- heads
# eye level is y=0 in head space; HS and HO place it on the rig
HS=1.09; HO=A(0,1.7,.012)
def W_(p): return tuple(A(*p)*HS+HO)
BASE=dict(w=1.,jaw=1.,chin=1.,nose=1.,nl=1.,hook=0.,lip=1.,mouth=1.,cheek=1.,brow=1.,age=0.,fem=0.,eye=1.,by=0.,fat=0.,tilt=0.)
FACES={
 1:dict(),                                              # the hero: open and honest
 2:dict(w=1.05,jaw=1.16,chin=1.15,nose=1.15,brow=1.25,lip=.9,by=-.0015),   # broad and strong
 3:dict(w=.95,jaw=.9,chin=.92,nl=1.12,hook=.004,cheek=1.15,eye=1.06),      # thin, sharp nose
 4:dict(w=.96,jaw=.84,chin=.8,nose=.84,nl=.92,lip=1.2,brow=.45,fem=1.,eye=1.12,by=.003,mouth=.92,cheek=1.1),  # young woman
 5:dict(w=.98,jaw=.9,chin=.86,nose=.92,lip=1.08,brow=.5,fem=1.,eye=1.05,by=.002,age=.55,fat=.35,mouth=.95),   # mother
 6:dict(w=.97,jaw=.92,chin=1.,nose=1.12,nl=1.12,hook=.003,lip=.72,brow=1.1,age=1.,cheek=1.2,eye=.92),         # old man
 7:dict(w=1.03,jaw=1.12,chin=1.05,nose=1.22,nl=.96,lip=1.05,fat=.8,brow=.95,age=.35,eye=.94),                 # full, well fed
 8:dict(w=1.02,jaw=.86,chin=.7,nose=.76,nl=.7,lip=1.1,brow=.2,eye=1.42,fat=.55,by=.005,mouth=.86,fem=.4),           # child
 9:dict(w=.98,jaw=1.06,chin=1.12,nose=.98,nl=1.14,hook=.0065,brow=1.45,lip=.7,cheek=1.35,eye=.9,by=-.003,tilt=.25,age=.25),   # cruel, hard
 10:dict(w=.97,jaw=1.,chin=1.,nose=.95,nl=1.02,lip=1.1,brow=.8,eye=1.08,by=.001),                              # prince
}
def head(n):
    q={**BASE,**FACES[n]}; c=Clay(); w,J,ch,N,L=q['w'],q['jaw'],q['chin'],q['nose'],q['nl']; f=q['fem']; fat=q['fat']; ag=q['age']; hw={'head':1}
    c.ell((0,.034,-.014),(.0765*w,.088,.0965)).ell((0,.028,.022),(.066*w,.07,.066),.03).ell((0,-.042,.03),(.0525*w,.062,.058),.034)
    c.cone((.053*w*J,-.05,-.002),(.02*ch,-.104*(.5+.5*ch),.064),.0165,.0155,.036).ell((0,-.104*(.5+.5*ch),.071),(.021*ch,.0155,.0155),.02)
    c.ell((.0465*w,-.02,.05),(.0155*q['cheek'],.0115,.015),.04)
    if fat: c.ell((.042*w,-.055,.044),(.026,.03*fat+.008,.028),.03).ell((0,-.118,.03),(.03,.012*fat+.004,.035),.03)
    if ag>.6: c.ell((.05*w,-.055,.062),(.008,.018,.008),.03,cut=True)
    b=q['brow']; c.cone((.014,.0195+q['by'],.0855),(.05*w,.021+q['by'],.063),.0062*b+.002,.0045*b+.002,.02)
    c.ell((.0325,.0005,.0985),(.0195,.0125,.0195),.014,cut=True)                              # eye sockets
    z=.1085; ny=-.0375*L; h=q['hook']                                                          # nose
    c.path([(0,.012,.0845),(0,-.012*L,.0965+h),(0,ny,z)],[.0072*N,.0078*N,.0086*N],.014,k2=.012).ell((0,ny-.0005,z+.001),(.0098*N,.0082,.0088),.01).ell((.0118*N,ny-.0025,.0975),(.0068*N,.0064,.0092),.007)
    c.ell((.0058*N,ny-.0088,.1015),(.0034*N,.0026,.0045),.003,cut=True)
    li=q['lip']; mw=.0245*q['mouth']; my=-.0665
    c.ell((0,my+.001,.079),(.03,.0165,.0165),.022).cone((.004,my+.0042,.0985),(mw,my+.0005,.0845),.0042*li,.0022,.006).cone((0,my-.0062,.0968),(mw*.86,my-.002,.0848),.0054*li,.0024,.006)
    c.cone((0,my-.0004,.1045),(mw*1.02,my-.0008+.0032+.004*(f*.5-q['tilt']),.0885),.0016,.0014,.0035,cut=True).cone((0,my+.018,.1035),(0,my+.0105,.1035),.0018,.0028,.006,cut=True).ell((0,my-.0165,.0945),(.013,.0036,.005),.008,cut=True)
    if ag>.2: c.cone((.017,-.04,.0995),(.034,-.071,.0845),.0012+.0014*ag,.0012,.007,cut=True)
    c.ell((.0785*w,-.004,-.008),(.0088,.0285,.0168),.006,rz=-.18,ry=.35).ell((.0868*w,-.002,-.0045),(.0042,.0185,.0092),.004,rz=-.18,ry=.35,cut=True).ell((.0775*w,-.03,-.001),(.006,.0085,.0075),.005)
    c.cone((0,-.06,-.022),(0,-.17,-.03),.05*(1-.1*f),.052*(1-.12*f),.03)
    return c,q
def eye_y(q): return .0005
def head_mesh(n,tris=2300):
    c,q=head(n); v,f=cut(c,(-.105,-.134,-.125),(.105,.135,.135),.00235); front=v[:,2]>.03; x=np.abs(v[:,0]); y=v[:,1]; z=v[:,2]
    d=np.where(front,.55,.3); d=np.maximum(d,np.exp(-((x-.0325)/.024)**2-((y)/.018)**2)*front); d=np.maximum(d,.95*np.exp(-(x/.026)**2-((y+.066)/.016)**2)*front); d=np.maximum(d,.85*np.exp(-(x/.017)**2-((y+.036)/.016)**2)*front); d=np.maximum(d,.5*(np.exp(-((x-.081)/.012)**2-(y/.04)**2)))
    v,f=thin(v,f,tris,d,1); x=np.abs(v[:,0]); y=v[:,1]; z=v[:,2]; col=np.ones((len(v),3))
    def tone(m,k): col[:]=col*(1-m[:,None])+np.array(k)*col*m[:,None]
    g=c.grad(v); tone(np.clip(-g[:,1],0,1)*.45,(.82,.74,.72)); F=q['fem']; fr=(z>.04)
    tone(.42*np.exp(-((x-.047)/.02)**2-((y+.028)/.019)**2)*fr,(1.,.8,.74)); tone(.45*np.exp(-(x/.013)**2-((y+.037)/.012)**2)*fr,(.98,.8,.74))      # warm cheeks and nose
    tone((.28+.35*q['age'])*np.exp(-((x-.032)/.019)**2-((y+.001)/.0125)**2)*fr,(.74,.62,.6))                                                       # round the eyes
    my=-.0665; mw=.0255*q['mouth']; up=np.exp(-((y-(my+.0045))/.0036)**2); lo=np.exp(-((y-(my-.0058))/.0046)**2); side=1-ssn(mw*.82,mw*1.08,x); lip=np.clip(np.maximum(up,lo)*1.25,0,1)*side*(z>.074)
    tone(lip,(.86,.4,.38) if F else (.8,.57,.52)); tone(np.exp(-((y-my+.0004)/.0016)**2)*side*(z>.07)*.85,(.42,.24,.22))
    ny=-.0375*q['nl']; tone((np.linalg.norm(np.stack([x-.0058*q['nose'],y-ny+.0085,(z-.1015)*.6],1),axis=1)<.0052)*.8,(.4,.28,.26)); tone(.35*(x>.074)*(np.abs(y)<.035),(.86,.7,.66))
    if q['age']>.5: tone(.35*np.exp(-((np.sin(y*330))**2)/.12)*(y>.032)*(y<.07)*fr*(x<.045),(.75,.66,.64))
    out=M(); V=v*HS+HO; paint(out,V,f,col,[{'head':1} if p[1]>1.6 else {'head':ss(1.56,1.6,p[1]),'neck':1-ss(1.56,1.6,p[1])} for p in V],SKIN); eyes(out,c,q); lips(out,c,q); return out,c,q
def lips(m,c,q):
    """Two lips laid on the face, with a soft line between them."""
    my=-.0665; mw=.0262*q['mouth']; li=q['lip']; F=q['fem']; K=11; sm=.0036+.0018*F-.007*q['tilt']-.0016*q['age']; row=[];cc=[]; rd=(.84,.44,.42) if F else (.8,.56,.52); dk=(.36,.2,.19); sk=(.9,.72,.68)
    for off,cl in((None,sk),(.5,rd),(.12,rd),(0,dk),(-.12,rd),(-.55,rd),(-1.02,sk)):
        for i in range(K):
            u=-1+2*i/(K-1); a=abs(u); line=my+sm*a*a-.0008*(1-a); hu=.0082*li*(1-a**2.4)*(1-.22*math.exp(-(u/.15)**2)); hl=.0096*li*(1-a**2.1); o=1. if off is None else off
            y=line+(hu*o if o>=0 else hl*o); d={1.:.0002,.5:.0036,.12:.0028,0:.0009,-.12:.003,-.55:.0046,-1.02:.0002}[o]*(.25+.75*(1-a**3)); p=c.onto(np.array([(u*mw,y,.1)]),d,6)[0]; row.append(W_((u*mw,y,p[2]))); cc.append((*[x*(1-.12*a) for x in cl],SKIN))
    fs=[(j*K+i,j*K+i+1,(j+1)*K+i+1,(j+1)*K+i) for j in range(6) for i in range(K-1)]; paint(m,row,facing(row,fs),np.array(cc),{'head':1})
def facing(vs,fs):
    """Turns a patch of the face so that it looks forward."""
    V=np.array(vs); z=sum(np.cross(V[f[1]]-V[f[0]],V[f[2]]-V[f[0]])[2]+(np.cross(V[f[2]]-V[f[0]],V[f[3]]-V[f[0]])[2] if len(f)>3 else 0) for f in fs); return fs if z>0 else [tuple(reversed(f)) for f in fs]
def eyes(m,c,q):
    e=q['eye']; hw={'head':1}; R=.0122*(.6+.4*e); ry=.0054*e; rx=.0138*(.5+.5*e)
    for s in(-1,1):
        C=A(s*.0325,.0004,.0905-R*.93)
        def on(u,t,r): # a point of the eyeball: u across, t up
            x=u*rx; y=t*ry; return A(x,y,math.sqrt(max(r*r*1.32-x*x*.62-y*y,1e-6))*.98)
        # white, iris, pupil: a small painted patch
        n=12; rows=[0,.16,.42,.72,1.06]; vs=[];cs=[]
        for k,rr in enumerate(rows):
            for i in range(n):
                a=2*math.pi*i/n; ir=.0060*(.75+.25*e); r_=(rr/.42)*ir if rr<=.42 else None
                if r_ is not None: p=A(math.sin(a)*r_-s*.0004,math.cos(a)*r_,0); p[2]=math.sqrt(R*R*1.32-p[0]**2*.62-p[1]**2)*.98
                else: g=(rr-.42)/.64; p0=A(math.sin(a)*ir,math.cos(a)*ir); p1=A(math.sin(a)*rx*1.12,math.cos(a)*ry*1.5); b=p0+(p1-p0)*g; p=A(b[0],b[1],math.sqrt(max(R*R*1.32-b[0]**2*.62-b[1]**2,1e-6))*.98)
                vs.append(W_(C+p)); cs.append(((.012,.008,.006),(.012,.008,.006),(.16,.07,.03),(.86,.79,.71),(.7,.56,.5))[k] if k!=2 else ((.2,.09,.035) if math.cos(a)<.2 else (.09,.04,.018)))
        fs=[(k*n+i,(k+1)*n+i,(k+1)*n+(i+1)%n,k*n+(i+1)%n) for k in range(len(rows)-1) for i in range(n)]
        paint(m,vs,facing(vs,fs),np.array([(*x,1.) for x in cs]),hw)
        g=W_(C+A(.0022,.0026,R*1.13+.0004)); m.ball(g,(.0013,.0013,.0006),(1.,1.,1.),w=hw,n=5,m=3)   # a spark of light
        # lids: upper with a dark lash line, lower soft
        for top in(1,-1):
            K=9; row=[]; cc=[]
            for j,(o,lift,cl) in enumerate(((0,.0006,'e'),(.32,.0022,'s'),(1.25,.0026,'s'),(2.3,.0002,'s'))):
                for i in range(K):
                    u=-1+2*i/(K-1); arch=math.sqrt(max(0,1-u*u*.98)); tilt=.16*u*s*(1 if top>0 else .6)+q['tilt']*(.5*u*s if top>0 else 0); open_=(.74-.3*q['age']*.6-(.35*q['tilt'])) if top>0 else -.78
                    y=(open_*arch**.9+tilt+top*o*(.42 if top>0 else .5)*(.55+.45*arch))*ry; x=u*rx*(1.06+.1*o*.3); z=math.sqrt(max(R*R*1.32-x*x*.62-min(y*y,R*R*.8),1e-6))*.98+lift*.7*(1.05-.35*abs(u))
                    if j==3: z-=.003
                    row.append(W_(C+A(x,y,z))); cc.append((.05,.03,.025,1.) if cl=='e' and top>0 else (.5,.36,.33,SKIN) if cl=='e' else (.86,.76,.73,SKIN) if j<3 else (.93,.87,.85,SKIN))
            fs=[(j*K+i,j*K+i+1,(j+1)*K+i+1,(j+1)*K+i) for j in range(3) for i in range(K-1)]
            paint(m,row,facing(row,fs),np.array(cc),hw)
        # brow: a soft tapering stroke laid on the ridge
        b=q['brow']; F=q['fem']; pts=[]; tl=q['tilt']
        for i in range(7): t=i/6; x=.0125+.0395*t; y=.0225+q['by']+.0062*math.sin(t*2.5)*(1+F*.5)-.0022*t-tl*.012*(1-t); pts.append((s*x,y,.09-.022*t**1.6))
        P=c.onto(np.array(pts),.0006); th=(.0042+.0016*min(b,1.3))*(1-.4*F)
        r=[th*(.55+.75*math.sin(min(1,(i/6)*1.5+.25)*1.57))*(1 if i<4 else (1.02-(i-3)*.27)) for i in range(7)]; m.tube([W_(p) for p in P],[x*HS for x in r],6,(1,1,1),HAIR,hw,flat=.36)

def split(v,f,s):
    """Keeps the part of a mesh where s>0 and cuts the triangles cleanly along the edge."""
    V=[tuple(p) for p in v]; new={}; out=[]
    def at(a,b):
        k=(min(a,b),max(a,b))
        if k not in new: t=s[a]/(s[a]-s[b]); new[k]=len(V); V.append(tuple(np.array(v[a])*(1-t)+np.array(v[b])*t))
        return new[k]
    for t in f:
        q=[]
        for i in range(3):
            a,b=t[i],t[(i+1)%3]
            if s[a]>0: q.append(a)
            if (s[a]>0)!=(s[b]>0): q.append(at(a,b))
        if len(q)>=3: out+=[(q[0],q[i],q[i+1]) for i in range(1,len(q)-1)]
    use=sorted({i for t in out for i in t}); ix={o:i for i,o in enumerate(use)}; return np.array([V[i] for i in use]),[tuple(ix[i] for i in t) for t in out]
