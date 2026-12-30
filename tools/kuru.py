"""Part 3: the great war. Soldiers whose arms and legs the graphics card can move (see src/render/sena.ts), banners, thrones, the tent of Draupadi, the bed of arrows, the great wheel.
A soldier is cut into parts. The name says what each part is: K_side_kind_n(ear)|f(ar)_part_pivotY_pivotZ_no, in centimetres. Parts: 0 body, 1 and 2 legs, 3 weapon arm, 4 other arm, 5 a body that never leans, 6 wheel, 7 trunk."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from hastina import *
from hastina import main
WHITE8='#fff6e2'; BLUE8='#2a62c4'; SAFF8='#ff9a1f'; RED8='#a3161c'; DARK8='#2b1c22'; BRZ8='#c07a2e'; SK8=('#a8663c','#8a5230','#b57546')
S8=(dict(cl=WHITE8,c2=BLUE8,tr='#ffc23a',ar='#e6a92e',sh=WHITE8,ru=SAFF8),dict(cl=RED8,c2=DARK8,tr=BRZ8,ar='#6b6f7c',sh=DARK8,ru='#d8301c'))
class Cut: # parts of one soldier
    def __init__(s): s.p={}
    def __call__(s,part,py=0,pz=0,no=0): return s.p.setdefault((part,py,pz,no),P())
def quad(m,a,b,c,d,col,flag=MATTE,colf=None): m.add([a,b,c,d],[(0,1,2,3),(3,2,1,0)],col,flag,colf=colf)
def blade8(m,x,y,z,l,w): quad(m,(x,y,z),(x+w*.5,y+.012,z+l*.55),(x+w*.15,y,z+l),(x-w*.5,y-.012,z+l*.55),STEEL,METAL)
def leg8(C,q,part,s,sk,near):
    m=C(part,86); x=q*.1
    if near: m.tube([(x*.8,.9,0),(x,.66,.01),(x*1.05,.45,.02),(x*1.08,.26,-.01),(x*1.1,.07,-.01)],[.092,.078,.06,.062,.04],6,sk,colf=lambda p:lin(s['tr']) if .3<p[1]<.37 else lin(sk)); m.box((x*1.1,.035,.05),(.095,.07,.25),'#4a2a18',taper=.8)
    else: m.tube([(x*.8,.9,0),(x,.45,.02),(x*1.1,0,0)],[.09,.065,.05],3,sk,cap=False)
def arm8(C,part,q,sk,s,near):
    m=C(part,138); x=q*.215
    if near: m.tube([(x,1.4,0),(x*1.1,1.27,0),(x*1.14,1.13,0),(x*1.15,1.0,.01),(x*1.14,.89,.015)],[.062,.058,.046,.046,.034],6,sk,colf=lambda p:lin(s['tr']) if 1.2<p[1]<1.26 or .9<p[1]<.95 else lin(sk)); m.ball((x*1.14,.86,.02),(.042,.05,.05),sk,n=6,m=4); m.ball((x*.98,1.41,0),(.088,.06,.085),s['ar'],METAL,n=7,m=4)
    else: m.tube([(x,1.42,0),(x*1.14,1.13,0),(x*1.14,.86,.01)],[.06,.05,.045],3,sk,cap=False)
    return m,x*1.14
def body8(m,s,i,sk,near,y0=0,z0=0,skirt=True):
    cl=s['cl'] if i%2==0 else s['c2']; o=lambda R:[(a,b+y0,c+z0,d,e) for a,b,c,d,e in R]
    if near:
        if skirt: m.loft(o([(0,.42,0,.21,.19),(0,.6,0,.2,.175),(0,.8,0,.175,.15),(0,.96,0,.155,.12)]),10,cl,colf=lambda p:lin(s['tr']) if p[1]-y0<.47 else lin(cl),fold=.05); m.box((0,.68+y0,.175+z0),(.11,.46,.02),s['ru'],colf=lambda p:lin(s['tr']) if p[1]-y0<.5 else lin(s['ru']))
        m.loft(o([(0,.92,0,.165,.13),(0,.99,0,.168,.132)]),10,s['ru']); bare=i==2; m.loft(o([(0,.97,0,.155,.12),(0,1.14,.005,.178,.132),(0,1.3,.01,.212,.145),(0,1.4,0,.19,.12),(0,1.46,0,.09,.08),(0,1.55,0,.055,.056)]),10,s['ar'],METAL if not bare else MATTE,colf=lambda p:lin(sk) if p[1]-y0>1.44 or (bare and p[0]+p[1]-y0>1.2) else lin(cl if bare else s['ar']))
        if not bare: [m.ring((0,y+y0,z0+.004),r,.012,s['tr'],MATTE,n=10,m=3,sq=.7) for y,r in((1.08,.172),(1.2,.194),(1.32,.21))]
        m.ball((0,1.655+y0,.012+z0),(.088,.112,.1),sk,n=9,m=7); m.ball((0,1.645+y0,.112+z0),(.018,.026,.022),sk,n=5,m=3); m.box((0,1.606+y0,.1+z0),(.1,.022,.03),'#1a100c'); m.box((0,1.688+y0,.098+z0),(.1,.012,.016),'#1a100c')
        for q in(-1,1): m.ball((q*.034,1.67+y0,.093+z0),(.014,.01,.012),'#f4ead6',n=5,m=3); m.ball((q*.034,1.67+y0,.103+z0),(.007,.008,.006),'#140a08',n=4,m=3)
        if i in(0,1,3): m.ball((0,1.715+y0,-.004+z0),(.106,.1,.118),s['ar'],METAL,n=10,m=5); m.ring((0,1.705+y0,-.002+z0),.108,.013,s['tr'],METAL,n=10,m=3); m.loft(o([(0,1.8,-.005,.045,.045),(0,1.92,-.005,.005,.005)]),6,s['tr'],METAL); mor(m,0,1.8+y0,z0,.16,s['ru'])
        else:
            for a,r in((.0,.112),(.05,.1),(.095,.07)): m.ring((0,1.72+a+y0,-.006+z0),r*.8,r*.42,cl if a!=.05 else s['ru'],MATTE,n=10,m=5,sq=1.08)
            m.ball((0,1.62+y0,-.09+z0),(.06,.07,.04),'#1a100c',n=6,m=4)
        if i==2: m.loft([(.05,1.02+y0,-.17+z0,.045,.045),(.11,1.42+y0,-.19+z0,.055,.055)],7,'#5c3018'); [m.tube([(.08+j*.03,1.4+y0,-.19+z0),(.09+j*.04,1.6+y0,-.21+z0)],.011,3,WHITE8) for j in range(3)]
    else:
        if skirt: m.loft(o([(0,.42,0,.23,.2),(0,.95,0,.15,.12)]),5,cl)
        m.loft(o([(0,.93,0,.15,.12),(0,1.32,0,.22,.15),(0,1.5,0,.07,.07)]),5,s['ar'] if i!=2 else cl,cap=False); m.ball((0,1.64+y0,.01+z0),(.09,.12,.1),sk,n=5,m=3); m.ball((0,1.73+y0,z0),(.115,.09,.12),s['ar'] if i in(0,1,3) else s['ru'],n=5,m=3)
        if i in(0,1,3): m.add([(0,1.78+y0,.06+z0),(0,1.98+y0,-.02+z0),(0,1.8+y0,-.13+z0)],[(0,1,2),(2,1,0)],s['ru'])
def shield8(m,x,s,k,near,r=.29): # flat under the hand: it faces forward when the forearm does
    n=12 if near else 6; y=.8
    m.loft([(x,y+.02,.02,r,r),(x,y,.02,r*.97,r*.97)]+([(x,y-.05,.02,r*.55,r*.55),(x,y-.09,.02,r*.2,r*.2)] if near else [(x,y-.05,.02,r*.2,r*.2)]),n,s['sh'],colf=lambda p:lin(s['tr']) if math.hypot(p[0]-x,p[2]-.02)>r*.86 or p[1]<y-.06 else lin(s['ru'] if (math.atan2(p[0]-x,p[2]-.02)*4/PI)%2<1 else s['sh']))
def foot8(k,i,near): # 0 sword, 1 spear, 2 bow, 3 mace, 4 flag
    C=Cut(); s=S8[k]; sk=SK8[(i+k)%3]; body8(C(0,90),s,i,sk,near); leg8(C,1,1,s,sk,near); leg8(C,-1,2,s,sk,near); w,x=arm8(C,3,1,sk,s,near); o,xo=arm8(C,4,-1,sk,s,near); y=.86; n=5 if near else 3
    if i==0: blade8(w,x,y,.1,.72,.085); (w.box((x,y,.09),(.17,.035,.035),s['tr']) if near else 0)
    if i==1: w.tube([(x,y,-.75),(x,y,1.3)],.017,n,'#7a4a26',cap=False); blade8(w,x,y,1.28,.34,.09); w.add([(x,y,1.22),(x+.06,y,1.08),(x-.06,y+.02,1.1),(x,y-.06,1.06)],[(0,1,2),(2,1,0),(0,1,3),(3,1,0)],s['ru'])
    if i==2: o.tube([(xo,y+.17,-.62),(xo,y-.02,-.34),(xo,y,.02),(xo,y-.02,.38),(xo,y+.17,.66)],[.012,.021,.026,.021,.012] if near else .02,n,'#5c2c14',cap=False); o.tube([(xo,y+.17,-.62),(xo,y+.17,.66)],.006,3,WHITE8,cap=False)
    if i==3: w.tube([(x,y,-.12),(x,y,.55)],.022,n,'#6b2d17',cap=False); w.ball((x,y,.68),(.12,.12,.15),s['tr'],METAL,n=8 if near else 4,m=5 if near else 3)
    if i==4: w.tube([(x,y,-.55),(x,y,2.5)],.022,n,'#6b2d17',cap=False); c=s['c2'] if k==0 else s['cl']; F=[(x,y+.02,2.42),(x,y+.02,1.62),(x+.03,y+.6,1.75),(x-.03,y+.6,2.32),(x+.04,y+1.15,2.02)]; w.add(F,[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],c,colf=lambda p:lin(s['tr']) if p[1]>y+.7 else lin(c)); (w.ball((x,y,2.55),(.05,.05,.07),s['tr'],METAL,n=6,m=4) if near else 0)
    if i in(0,1,3): shield8(o,xo,s,k,near,.29 if i!=1 else .25)
    return C
def horse8(C,s,h,near,x0=0,z0=0,no=0,cloth=True): # one horse facing +z. body to part 5, legs to 1 and 2
    m=C(5,0); n=8 if near else 5; T=lambda L:[(a+x0,b,c+z0) for a,b,c in L]; dk='#160e0c'
    m.tube(T([(0,1.06,-.8),(0,1.08,-.45),(0,1.04,.0),(0,1.08,.42),(0,1.14,.62)]) if near else T([(0,1.06,-.8),(0,1.04,0),(0,1.12,.6)]),[.17,.28,.27,.27,.19] if near else [.2,.28,.21],n,h); m.tube(T([(0,1.12,.52),(0,1.45,.8),(0,1.72,1.0)]),[.2,.135,.1],n-2,h); m.tube(T([(0,1.76,.96),(0,1.62,1.26),(0,1.53,1.42)]),[.11,.085,.055],n-2,h); m.tube(T([(0,1.14,-.8),(0,1.02,-1.08),(0,.55,-1.18)]),[.05,.075,.02],4 if near else 3,dk); mor(m,x0,1.5,.72+z0,.33,dk)
    for q in(-1,1):
        m.tube(T([(q*.06,1.83,.98),(q*.07,1.94,1.0)]),[.03,.004],3,h)
        for part,z,a in((1 if q>0 else 2,.47,.0),(2 if q>0 else 1,-.6,.05)):
            l=C(part,104,round((z+z0)*100),no*10+(q>0)*2+(z>0)); l.tube([(x0+q*.13,1.06,z+z0),(x0+q*.14,.55,z+z0+.02),(x0+q*.14,.07,z+z0-.02+a*.4)],[.105,.058,.045],n-2 if near else 3,h,cap=near,colf=(lambda p:lin(dk if p[1]<.14 else h)) if near else None)
    if cloth:
        m.box((x0,1.33,-.1+z0),(.56,.05,.62),s['cl']); [m.box((x0+q*.29,1.1,-.1+z0),(.03,.44,.62),s['cl'],colf=lambda p:lin(s['tr']) if p[1]<.95 else lin(s['cl'])) for q in(-1,1)]
        if near: m.ring((x0,1.3,.62+z0),.2,.02,s['tr'],METAL,n=8,m=3,sq=.8); m.ball((x0,1.86,1.08+z0),(.04,.09,.04),s['ru'],n=5,m=4)
def rider8(k,near):
    C=Cut(); s=S8[k]; sk=SK8[k]; horse8(C,s,'#8a5a34' if k==0 else '#2c2224',near); m=C(5,0); body8(m,s,1,sk,near,.38,-.1,False)
    for q in(-1,1): m.tube([(q*.1,1.36,-.08),(q*.32,1.06,.12),(q*.33,.7,.02)],[.1,.075,.05],5 if near else 3,s['c2'])
    A=C(3,176); x=.24; A.tube([(x,1.78,-.1),(x*1.1,1.51,-.1),(x*1.1,1.26,-.09)],[.06,.05,.04],5 if near else 3,sk); A.tube([(x*1.1,1.24,-.95),(x*1.1,1.24,1.35)],.018,4 if near else 3,'#7a4a26',cap=False); blade8(A,x*1.1,1.24,1.33,.36,.1); m.tube([(-.2,1.76,-.1),(-.3,1.55,.1),(-.1,1.5,.34)],[.055,.05,.04],5 if near else 3,sk); return C
def rath8(k,near): # a war chariot with two horses, a driver and an archer
    C=Cut(); s=S8[k]; h='#efe6d6' if k==0 else '#3a2a28'; z=2.1
    for j,x in enumerate((-.5,.5)): horse8(C,dict(s,cl=s['c2']) if k==0 else s,(h if j else '#c9a071') if k==0 else (h if j else '#6a3c26'),near,x,z,j,near)
    m=C(5,0); w=s['c2'] if k==0 else RED8; m.box((0,.78,-.1),(1.45,.14,1.7),w,colf=lambda p:lin(s['tr']) if p[1]>.84 else lin(w)); m.tube([(0,.72,.6),(0,.78,1.6),(0,1.05,2.7)],.05,4,s['tr'],cap=False); m.box((0,1.12,2.35),(1.5,.07,.07),s['tr'])
    for q in(-1,1): m.add([(q*.72,.84,-.95),(q*.72,.84,.75),(q*.72,1.45,.72),(q*.72,1.15,-.4),(q*.72,1.0,-.95)],[(0,1,2,3,4),(4,3,2,1,0)],w,colf=lambda p:lin(w)); m.tube([(q*.72,1.0,-.95),(q*.72,1.15,-.4),(q*.72,1.47,.74)],.03,4 if near else 3,s['tr'],cap=False)
    quad(m,(-.72,.84,.75),(.72,.84,.75),(.72,1.45,.73),(-.72,1.45,.73),w); m.ball((0,1.2,.77),(.24,.24,.05),s['tr'],METAL,n=10 if near else 6,m=4 if near else 3); m.tube([(-.72,1.46,.73),(.72,1.46,.73)],.035,4,s['tr'],cap=False)
    m.tube([(0,.8,-.9),(0,4.0,-.95)],.032,4 if near else 3,s['tr'],cap=False); m.tube([(.55,.8,-.8),(.55,2.75,-.75)],.02,3,s['tr'],cap=False); quad(m,(0,3.95,-.96),(0,3.1,-.96),(.02,3.2,-1.9),(-.03,3.75,-1.9),s['c2'] if k==0 else s['cl'])
    n=14 if near else 8; R=[(math.sin(i*2*PI/n)*.86,2.75-.0+math.cos(i*2*PI/n)*.0,-.35+math.cos(i*2*PI/n)*.86) for i in range(n)]; b=[tuple(p) for p in R]+[(0,3.05,-.35)]; m.add(b,[(i,(i+1)%n,n) for i in range(n)]+[(n,(i+1)%n,i) for i in range(n)],s['cl'],colf=lambda p:lin(s['tr']) if math.hypot(p[0],p[2]+.35)>.7 else lin(s['cl'])); m.tube([(0,.8,-.35),(0,3.05,-.35)],.025,3,s['tr'],cap=False)
    body8(m,s,4,SK8[0],near,.84-.42+.02,.42,True) if near else body8(m,s,4,SK8[0],False,.44,.42); body8(m,s,2,SK8[1],near,.46,-.45); 
    for q in(-1,1): m.tube([(q*.2,1.82,.42),(q*.22,1.55,.6),(q*.1,1.6,.85)],[.055,.05,.04],4 if near else 3,SK8[0])
    A=C(4,184,-45); x=-.24; A.tube([(-.2,1.86,-.45),(x,1.59,-.45),(x,1.34,-.44)],[.06,.05,.04],4 if near else 3,SK8[1]); A.tube([(x,1.5,-1.08),(x,1.31,-.8),(x,1.33,-.44),(x,1.31,-.08),(x,1.5,.2)],.022,4 if near else 3,'#5c2c14',cap=False); B=C(3,184,-45); B.tube([(.2,1.86,-.45),(.24,1.59,-.45),(.24,1.34,-.44)],[.06,.05,.04],4 if near else 3,SK8[1])
    for q in(-1,1):
        o=C(6,62,-25,(q+1)//2); x=q*.86; n=16 if near else 8; o.ring((x,.62,-.25),.56,.055,s['tr'],MATTE,axis='x',n=n,m=4 if near else 3)
        for i in range(4 if near else 2): a=i*PI/(4 if near else 2); o.box((x,.62,-.25),(.05,1.1,.07),'#7a3018' if k==0 else DARK8,rx=a)
        o.ball((x+q*.03,.62,-.25),(.1,.12,.12),s['tr'],METAL,n=7 if near else 4,m=4 if near else 3)
    return C
def gaj8(k,near): # a war elephant with a tower
    C=Cut(); s=S8[k]; g='#7d7470' if k==0 else '#5a5152'; m=C(5,0); n=12 if near else 6; q8=lambda p:lin(g)
    m.ball((0,1.95,-.35),(.86,.86,1.35),g,n=n,m=8 if near else 5); m.ball((0,2.35,1.05),(.5,.6,.52),g,n=n-2,m=7 if near else 4); m.tube([(0,2.0,-1.6),(0,1.3,-1.75)],[.06,.03],3,g)
    for q in(-1,1):
        m.add([(q*.4,2.65,.95),(q*1.0,2.7,.7),(q*1.12,2.1,.62),(q*.85,1.65,.75),(q*.42,1.95,.95)],[(0,1,2,3,4),(4,3,2,1,0)],g); m.tube([(q*.24,1.95,1.45),(q*.34,1.6,1.85),(q*.3,1.72,2.3)],[.08,.065,.015],5 if near else 3,WHITE8)
        for part,z in((1 if q>0 else 2,.45),(2 if q>0 else 1,-1.05)): l=C(part,160,round(z*100),(q>0)*2+(z>0)); l.tube([(q*.45,1.7,z),(q*.46,.8,z),(q*.46,0,z+.03)],[.33,.25,.27],8 if near else 5,g,colf=lambda p:lin(s['tr']) if .2<p[1]<.0 else lin(g))
    t=C(7,205,150); t.tube([(0,2.15,1.4),(0,1.6,1.72),(0,1.0,1.8),(0,.5,1.72),(0,.35,1.95)] if near else [(0,2.15,1.4),(0,1.3,1.78),(0,.45,1.75)],[.25,.19,.14,.1,.07] if near else [.24,.16,.09],7 if near else 4,g)
    cl=s['cl']; m.box((0,2.72,-.35),(1.3,.1,1.7),cl); [m.box((q*.86,2.1,-.35),(.06,1.2,1.6),cl,colf=lambda p:lin(s['tr']) if p[1]<1.7 else lin(cl),taper=.98) for q in(-1,1)]; m.ball((0,2.62,1.36),(.34,.36,.2),s['ar'],METAL,n=8 if near else 5,m=5 if near else 3)
    w=s['c2'] if k==0 else BRZ8; m.box((0,2.95,-.35),(1.2,.4,1.4),w,colf=lambda p:lin(s['tr']) if p[1]>3.05 else lin(w))
    for x in(-.55,.55):
        for z in(-.98,.28): m.tube([(x,3.1,z),(x,4.5,z)],.03,3,s['tr'],cap=False)
    m.loft([(0,4.45,-.35,.95,1.05),(0,4.75,-.35,.6,.68),(0,5.2,-.35,.03,.03)],8 if near else 5,cl,colf=lambda p:lin(s['tr']) if p[1]<4.52 else lin(cl)); body8(m,s,2,SK8[0],near,2.05,-.35,False); body8(m,s,4,SK8[1],near,1.75,.62,False); [m.tube([(q*.1,2.7,.6),(q*.34,2.35,.85),(q*.36,2.0,.7)],[.09,.07,.05],4,SK8[1]) for q in(-1,1)]
    A=C(3,343,-35); A.tube([(.2,3.45,-.35),(.24,3.18,-.35),(.24,2.93,-.33)],[.06,.05,.04],4,SK8[0]); A.tube([(.24,2.92,-1.2),(.24,2.92,1.3)],.018,3,'#7a4a26',cap=False); blade8(A,.24,2.92,1.28,.36,.1); return C
OWN=set()
def dhwaj(k): # the flag of a great chariot, on a tall pole behind the seat. 0 ours 1 Arjun: the monkey 2 Bhishma: the palm tree 3 Shalya: the furrow 4 Kuru elephant 5 Uttar: the lion
    cl,tr,ic=((WHITE8,'#ffc23a',SAFF8),('#fff1d2','#ffc23a','#d8561f'),('#f7f4ee','#b9c2d0','#2f7a3a'),('#1f6a4a','#ffc23a','#ffd467'),(RED8,BRZ8,WHITE8),('#2f8a5c','#ffc23a','#ffd467'))[k]
    m=M(); m.tube([(0,.9,-1.0),(0,6.1,-1.0)],[.055,.035],7,'#7a3018' if k!=2 else '#c9c2b4'); [m.ring((0,y,-1.0),.06,.02,tr,METAL,n=8,m=4) for y in(2.2,3.6)]; kalash(m,(0,6.05,-1.0),.55,METAL,tr)
    n=9; vs=[]; fs=[]; top=5.9; h=1.55
    for j in range(n+1): # a long pennant that flies backwards
        z=-1.02-j*.27; w=.1*math.sin(j*1.1)*min(1,j/3); a=top-j*.045; b=top-h+j*.045; vs+=[(w,a,z),(w*1.3,(a+b)/2,z-(.0 if j<n else -.35)),(w,b,z)]
    for j in range(n):
        for i in range(2): q=j*3+i; fs+=[(q,q+3,q+4,q+1),(q+1,q+4,q+3,q)]
    m.add(vs,fs,cl,MATTE,colf=lambda p:lin(tr) if p[1]>top-.16+.17*(p[2]+1.02) or p[1]<top-h+.16-.17*(p[2]+1.02) else lin(cl))
    for s in(-1,1):
        q=M()
        if k in(0,3): q.ball((0,0,0),(.3,.3,.02),ic,n=14,m=4) if k==0 else [q.tube([(-.5,y,0),(-.15,y+.09,0),(.2,y-.06,0),(.55,y+.05,0)],.035,4,ic) for y in(-.25,0,.25)]
        if k==1: q.ball((.1,.02,0),(.15,.22,.03),ic,n=9,m=5); q.ball((.12,.32,0),(.12,.12,.03),ic,n=9,m=5); q.tube([(.0,-.1,0),(-.3,-.12,0),(-.45,.12,0),(-.32,.34,0)],.03,5,ic); q.tube([(.2,.12,0),(.42,.3,0),(.5,.42,0)],.04,5,ic); q.ball((.54,.5,0),(.1,.1,.03),'#ffc23a',METAL,n=7,m=4); [q.tube([(x,-.12,0),(x+.12,-.3,0),(x+.02,-.46,0)],.045,5,ic) for x in(.02,.18)]
        if k==2: q.tube([(0,-.55,0),(.04,-.1,0),(0,.22,0)],.045,5,'#8a5a34'); [q.tube([(0,.22,0),(.24*math.sin(a),.22+.2*math.cos(a)+.05,0),(.46*math.sin(a),.2+.24*math.cos(a)-.08,0)],.03,4,ic) for a in(-2,-1.35,-.7,0,.7,1.35,2)]; q.ball((0,.2,.01),(.07,.06,.03),'#ffc23a',METAL,n=6,m=4)
        if k==4: q.ball((-.05,.05,0),(.34,.24,.03),ic,n=10,m=5); q.ball((.32,.14,0),(.16,.17,.03),ic,n=9,m=5); q.tube([(.42,.12,0),(.52,-.1,0),(.46,-.3,0)],.045,5,ic); [q.box((x,-.24,0),(.1,.24,.04),ic) for x in(-.26,.12)]
        if k==5: q.ball((-.05,0,0),(.3,.15,.03),ic,n=9,m=5); q.ball((.28,.16,0),(.17,.18,.03),ic,n=10,m=5); q.tube([(-.32,.02,0),(-.5,.2,0),(-.44,.38,0)],.03,4,ic); [q.tube([(x,-.05,0),(x+.06,-.34,0)],.04,4,ic) for x in(-.25,-.08,.1,.22)]
        m.join(q,off=(.02*s,top-h/2,-2.0),ry=s*PI/2)
    return m
for k in range(6): reg(f'dhwaj{k}',dhwaj(k),ground=False,ao=.3,aodist=.3,rays=8); OWN.add(f'dhwaj{k}')
ARMY=[(k,i,near) for k in(0,1) for i in range(8) for near in(True,False)]
for k,i,near in ARMY:
    C=foot8(k,i,near) if i<5 else (rider8,rath8,gaj8)[i-5](k,near); J={}
    for (part,py,pz,no),m in C.p.items():
        if m.f: J.setdefault((part,py,pz),P()).join(m) # the same pivot, one mesh
    for (part,py,pz),m in J.items(): reg(f"K_{k}_{i}_{'n' if near else 'f'}_{part}_{py}_{pz}",m,ground=False,ao=0,rays=1,angle=60)
if __name__=='__main__':
    import props
    for n in [n for n in props.OUT if n not in OWN and not n.startswith('K_')]: del props.OUT[n] # this file makes its own pack: models/war.glb
    main()
