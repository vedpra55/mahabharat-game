"""Chapter 5: the war. Two armies, war banners, broken chariots, drums, shields to hide behind, the cow pen, the war elephant, the village half built."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from rangbhumi import *
from rangbhumi import main
IRON='#59616e'; COAL='#2a2026'; BLOOD='#8c1a1f'; SKY5='#2f62b8'; IVORY='#fbeccb'
SIDE=(dict(cl=SKY5,tr=GOLD,ar='#d99a2c',sh=IVORY,ru=SAFF),dict(cl=BLOOD,tr=BRONZE,ar=IRON,sh=COAL,ru='#c4261a'))
def disc(m,c,r,k,rx=0,ry=0,n=12): # a round shield, face to +z before the turn
    s=SIDE[k]; q=M(); q.loft([(0,-.02,0,r,r),(0,.02,0,r*.96,r*.96),(0,.07,0,r*.55,r*.55),(0,.1,0,r*.2,r*.2)],n,s['sh'],colf=lambda p:lin(s['tr']) if math.hypot(p[0],p[2])>r*.9 or p[1]>.085 else lin(s['ru'] if (math.atan2(p[0],p[2])*4/PI)%2<1 else s['sh'])); g=M(); g.join(q,rx=PI/2); m.join(g,off=c,ry=ry,rx=rx)
def mor(m,x,y,z,h,col): # a crest of dyed hair
    m.add([(x,y,z+.1),(x,y+h,z+.02),(x,y+h*.9,z-.12),(x,y+.0,z-.14)],[(0,1,2,3),(3,2,1,0)],col)
def yodha5(i,k): # one simple warrior, feet apart; 0 sword up, 1 spear forward, 2 bow, 3 shield and spear, 4 runs with a flag, 5 mace over the head. Faces +z
    m=P(); s=SIDE[k]; r=random.Random(i*7+k*31+3); sk=['#a8663c','#8a5230','#b57546','#9a5c36','#7d4a2c','#c08552'][(i+k)%6]; cl=s['cl'] if i%2==0 else s['ru']
    for q in(-1,1): m.tube([(q*.17,0,.1*q),(q*.13,.45,.06*q),(q*.08,.86,0)],[.05,.065,.085],5,sk); m.box((q*.17,.03,.1*q+.05),(.1,.06,.24),'#4a2a18')
    m.loft([(0,.44,0,.22,.19),(0,.7,0,.19,.16),(0,.94,0,.155,.125)],8,cl,colf=lambda p:lin(s['tr']) if p[1]<.47 else lin(cl)); m.box((0,.68,.17),(.12,.42,.02),s['tr'] if i%3 else s['ru'])
    m.loft([(0,.92,0,.155,.12),(0,1.14,0,.18,.135),(0,1.36,0,.22,.14),(0,1.45,0,.09,.08),(0,1.54,0,.055,.055)],8,s['ar'] if i!=2 else sk,METAL if i!=2 else MATTE,colf=lambda p:lin(sk) if p[1]>1.42 else (lin(s['ar']) if i!=2 else lin(sk)))
    if i==2: m.tube([(-.2,1.38,-.04),(0,1.2,-.15),(.18,.96,-.06)],.05,4,s['ru']); m.box((.1,1.24,-.2),(.12,.42,.1),'#5c3018',rz=.3); [m.tube([(.03+j*.05,1.4,-.2),(-.02+j*.05,1.62,-.2)],.012,3,IVORY) for j in range(3)]
    m.ball((0,1.62,.01),(.092,.12,.1),sk,n=7,m=5); m.ball((0,1.6,.105),(.02,.028,.02),sk,n=4,m=3); m.box((0,1.555,.095),(.1,.03,.03),'#1a100c')
    for q in(-1,1): bead(m,(q*.035,1.635,.095),.013,'#140a08')
    if i in(0,3,5,1): m.ball((0,1.68,-.005),(.115,.1,.12),s['ar'],METAL,n=8,m=4); m.loft([(0,1.76,-.005,.05,.05),(0,1.88,-.005,.006,.006)],5,s['tr'],METAL); mor(m,0,1.76,0,.17,s['ru'])
    else: m.ball((0,1.7,-.005),(.125,.075,.128),s['cl'] if i==4 else s['ru'],n=8,m=4); m.ball((0,1.68,-.11),(.05,.06,.05),'#1a100c',n=5,m=3)
    def arm(q,el,ha): m.tube([(q*.2,1.38,0),el,ha],[.055,.047,.038],5,sk); m.ball(ha,(.045,.05,.045),sk,n=5,m=3); m.ring(tuple(.7*u+.3*v for u,v in zip(ha,el)),.05,.015,s['tr'],MATTE,n=5,m=3)
    def rod(a,b,rr,col,n=4): m.tube([a,b],rr,n,col)
    if i==0: arm(1,(.34,1.52,.05),(.3,1.8,.12)); m.add([(.3,1.84,.12),(.36,2.1,.2),(.28,2.42,.3),(.24,2.1,.2)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); m.box((.3,1.85,.12),(.16,.03,.04),s['tr']); arm(-1,(-.32,1.18,.16),(-.2,1.2,.36)); disc(m,(-.2,1.2,.42),.27,k)
    if i==1: arm(1,(.32,1.16,-.06),(.24,1.12,.22)); arm(-1,(-.26,1.14,.18),(-.02,1.14,.46)); rod((.34,1.1,-.75),(-.22,1.22,1.35),.017,'#7a4a26'); m.add([(-.22,1.22,1.35),(-.29,1.225,1.44),(-.27,1.24,1.66),(-.2,1.235,1.44)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); m.box((-.205,1.215,1.3),(.07,.1,.07),s['ru'])
    if i==2: arm(-1,(-.3,1.36,.22),(-.34,1.4,.52)); arm(1,(.36,1.36,-.02),(.08,1.42,.12)); m.tube([(-.34,2.02,.38),(-.34,1.72,.56),(-.34,1.4,.55),(-.34,1.08,.56),(-.34,.78,.38)],[.012,.022,.026,.022,.012],4,'#5c2c14'); m.tube([(-.34,2.02,.38),(.06,1.42,.12),(-.34,.78,.38)],.006,3,IVORY); rod((.06,1.42,.12),(-.42,1.4,.86),.01,'#e8d8b0',3)
    if i==3: arm(1,(.36,1.3,-.1),(.4,1.52,.12)); rod((.44,.9,-.3),(.36,2.35,.75),.017,'#7a4a26'); m.add([(.36,2.35,.75),(.42,2.45,.8),(.34,2.7,1.0),(.31,2.45,.82)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); arm(-1,(-.3,1.15,.14),(-.12,1.1,.34)); m.loft([(-.1,.5,.4,.2,.03),(-.1,.66,.42,.27,.05),(-.1,1.2,.42,.29,.05),(-.1,1.46,.4,.2,.03)],8,s['sh'],colf=lambda p:lin(s['tr']) if p[1]<.6 or p[1]>1.36 else lin(s['ru'] if abs(p[0]+.1)<.09 else s['sh'])); m.ball((-.1,.98,.47),(.08,.08,.05),s['tr'],METAL,n=6,m=3)
    if i==4: arm(1,(.32,1.4,.1),(.26,1.56,.22)); rod((.27,.7,.2),(.22,3.1,.22),.022,'#6b2d17'); m.ball((.22,3.16,.22),(.05,.07,.05),s['tr'],METAL,n=6,m=4); m.add([(.22,3.05,.2),(.22,2.35,.2),(.2,2.5,-.5),(.26,2.95,-.5),(.18,2.72,-1.05)],[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],s['cl'],colf=lambda p:lin(s['tr']) if p[2]<-.8 else lin(s['cl'])); arm(-1,(-.34,1.2,-.08),(-.36,1.0,.14)); m.add([(-.36,1.0,.16),(-.33,1.1,.4),(-.4,1.24,.7),(-.4,1.08,.42)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL)
    if i==5: arm(1,(.32,1.62,-.06),(.1,1.88,-.02)); arm(-1,(-.32,1.62,-.06),(-.02,1.9,-.04)); rod((.04,1.7,-.02),(.06,2.3,-.24),.025,'#6b2d17'); m.ball((.07,2.42,-.29),(.13,.15,.13),s['tr'],METAL,n=7,m=5)
    return m
def ghud(k): # a rider and his horse in one, for the far lines. Faces +z
    m=P(); s=SIDE[k]; h='#6b4226' if k==0 else '#2c2224'; m.tube([(0,1.0,-.75),(0,1.05,-.3),(0,1.02,.25),(0,1.1,.6)],[.2,.29,.27,.2],8,h); m.tube([(0,1.15,.55),(0,1.5,.85),(0,1.72,1.02)],[.19,.13,.1],6,h); m.tube([(0,1.78,.98),(0,1.62,1.28),(0,1.54,1.44)],[.11,.085,.06],6,h)
    for q in(-1,1):
        m.tube([(q*.13,.95,.45),(q*.14,.55,.75+.1*q),(q*.14,.2,.55+.22*q)],[.08,.05,.04],4,h); m.tube([(q*.14,.95,-.6),(q*.15,.55,-.55-.15*q),(q*.15,.08,-.8-.2*q)],[.1,.055,.04],4,h); m.tube([(q*.06,1.85,1.0),(q*.07,1.95,1.02)],[.03,.005],3,h)
    m.tube([(0,1.1,-.78),(0,1.0,-1.1),(0,.6,-1.2)],[.05,.07,.02],4,'#160e0c'); mor(m,0,1.45,.75,.35,'#160e0c'); m.box((0,1.3,-.1),(.62,.05,.6),s['cl']); [m.box((q*.31,1.05,-.1),(.03,.5,.6),s['cl'],colf=lambda p:lin(s['tr']) if p[1]<.9 else lin(s['cl'])) for q in(-1,1)]; m.box((0,1.42,.74),(.24,.06,.1),s['tr'])
    sk='#96593a'; m.loft([(0,1.3,-.1,.16,.14),(0,1.75,-.1,.21,.14),(0,1.86,-.1,.08,.07),(0,1.95,-.1,.05,.05)],7,s['ar'],METAL,colf=lambda p:lin(sk) if p[1]>1.82 else lin(s['ar'])); m.ball((0,2.02,-.08),(.09,.115,.1),sk,n=6,m=4); m.ball((0,2.08,-.1),(.115,.09,.12),s['ar'],METAL,n=7,m=4); mor(m,0,2.14,-.1,.18,s['ru'])
    for q in(-1,1): m.tube([(q*.1,1.32,-.08),(q*.32,1.05,.12),(q*.33,.7,.02)],[.09,.07,.05],5,s['ru'])
    m.tube([(.2,1.76,-.1),(.36,1.7,.08),(.32,1.86,.3)],[.05,.045,.035],4,sk); m.tube([(.36,1.5,-.8),(.28,2.25,1.5)],.018,4,'#7a4a26'); m.add([(.28,2.25,1.5),(.34,2.3,1.6),(.26,2.4,1.85),(.24,2.3,1.6)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); m.tube([(-.2,1.76,-.1),(-.3,1.55,.1),(-.12,1.5,.32)],[.05,.045,.035],4,sk); return m
def deewar5(): # two metres of a shield wall: two men behind locked tall shields, spears out. Faces +z
    m=P(); s=SIDE[1]
    for j,x in enumerate((-.52,.52)):
        c=(COAL,BLOOD)[j]; m.box((x,.95,0),(1.0,1.7,.07),c,colf=lambda p,c=c,x=x:lin(BRONZE) if p[1]>1.6 or p[1]<.28 or abs(p[0]-x)>.44 else lin(c),bev=.03); m.box((x,1.86,0),(.62,.16,.07),BRONZE); m.box((x,.95,.05),(.1,1.5,.03),BRONZE); m.ball((x,1.02,.07),(.17,.17,.09),BRONZE,METAL,n=9,m=4); m.ball((x,1.02,.15),(.06,.06,.05),'#c4261a',n=6,m=3)
        for y in(.5,1.5): m.box((x,y,.045),(.9,.05,.03),IRON)
        m.ball((x,1.84,-.32),(.13,.13,.14),IRON,METAL,n=8,m=5); m.loft([(x,1.94,-.32,.05,.05),(x,2.06,-.32,.005,.005)],5,BRONZE,METAL); mor(m,x,1.92,-.32,.22,'#c4261a'); m.ball((x,1.77,-.22),(.09,.1,.07),'#8a5230',n=7,m=4); m.loft([(x,.5,-.34,.22,.17),(x,1.2,-.34,.22,.15),(x,1.6,-.33,.2,.13)],6,COAL,colf=lambda p:lin(BLOOD) if p[1]<.9 else lin(IRON)); [m.box((x+q*.12,.24,-.34),(.13,.48,.2),'#7d4a2c') for q in(-1,1)]
        m.tube([(x+.3,1.5,-.7),(x+.22,1.76,1.35)],.02,4,'#5a3318'); m.add([(x+.22,1.76,1.35),(x+.29,1.77,1.46),(x+.21,1.79,1.75),(x+.15,1.77,1.46)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); m.box((x+.225,1.755,1.28),(.08,.13,.08),'#c4261a')
    return m
def mancha5(): # the low cart a war drummer stands on, with his kettle drums
    m=M(); m.box((0,.75,-.1),(1.9,.16,1.8),DWOOD,bev=.03); m.box((0,.86,-.1),(1.8,.05,1.7),BLOOD,bev=.01)
    for x in(-1.02,1.02): m.ring((x,.42,-.1),.38,.06,DWOOD,MATTE,axis='x',n=16,m=5); [m.tube([(x,.42+math.sin(a)*.36,-.1+math.cos(a)*.36),(x,.42-math.sin(a)*.36,-.1-math.cos(a)*.36)],.025,4,'#7a4a26') for a in(0,PI/3,2*PI/3)]; m.ball((x,.42,-.1),(.08,.09,.09),BRONZE,METAL,n=7,m=4)
    for x in(-.42,.42): nagada(m,(x,.88,.42),.62)
    m.tube([(-.85,.8,-.85),(-.85,3.3,-.85)],.035,6,DWOOD); m.add([(-.85,3.25,-.85),(-.85,2.3,-.85),(-1.5,2.45,-1.1),(-1.55,3.05,-1.1)],[(0,1,2,3),(3,2,1,0)],BLOOD,colf=lambda p:lin(BRONZE) if p[0]<-1.4 else lin(BLOOD)); return m
def dundubhi(): # the great war drum on its frame
    m=M(); q=M(); q.loft([(0,-.55,0,.78,.78),(0,-.5,0,.86,.86),(0,-.2,0,.98,.98),(0,.2,0,.98,.98),(0,.5,0,.86,.86),(0,.55,0,.78,.78)],22,'#a8321f',colf=lambda p:lin(GOLD) if abs(p[1])>.44 else lin('#a8321f')); q.ball((0,.55,0),(.78,.03,.78),IVORY,n=22,m=4); q.ball((0,.58,0),(.3,.01,.3),'#3a2014',n=14,m=3); q.ball((0,-.55,0),(.78,.03,.78),IVORY,n=18,m=4)
    for i in range(14): a=i*PI/7; q.tube([(math.sin(a)*.88,.5,math.cos(a)*.88),(math.sin(a+.22)*1.0,0,math.cos(a+.22)*1.0),(math.sin(a)*.88,-.5,math.cos(a)*.88)],.018,4,IVORY)
    m.join(q,off=(0,1.55,0),rx=PI/2)
    for s in(-1,1): m.tube([(s*1.15,0,-.45),(s*1.08,1.55,0)],.09,7,DWOOD); m.tube([(s*1.15,0,.45),(s*1.08,1.55,0)],.09,7,DWOOD); m.ball((s*1.1,1.62,0),(.15,.15,.15),GOLD,METAL,n=9,m=6); m.tube([(s*1.2,.12,-.7),(s*1.2,.12,.7)],.08,6,DWOOD)
    m.tube([(-1.2,.2,0),(1.2,.2,0)],.06,6,DWOOD); swag(m,(-1.08,2.0,.1),(1.08,2.0,.1),.5,12,.06,('#ff9a1f','#ffc62e'),None); return m
def dhvaj5(k): # a tall war banner. Matsya: the fish; Trigart: three black hills under a red sun
    m=M(); s=SIDE[k]; m.tube([(0,0,0),(0,5.6,0)],[.06,.035],8,'#7a3018' if k==0 else COAL); [m.ring((0,y,0),.065,.02,s['tr'],METAL,n=8,m=4) for y in(1.2,2.6,4.0)]; m.tube([(-.72,5.05,.02),(.72,5.05,.02)],.03,6,s['tr'],METAL); kalash(m,(0,5.55,0),.62,METAL,s['tr']); m.loft([(0,0,0,.2,.2),(0,.16,0,.13,.13)],8,'#8a5a34')
    n=8; vs=[];fs=[]
    for j in range(n+1): # hanging cloth with a swallow tail
        y=5.0-j*.31; w=.62-.012*j; z=.07+.05*math.sin(j*.9); vs+=[(-w,y,z),(-w*.33,y,z+.03),(w*.33,y,z+.03),(w,y,z)]
    vs+=[(-.5,2.05,.09),(.5,2.05,.09)]
    for j in range(n):
        for i in range(3): a=j*4+i; fs+=[(a,a+4,a+5,a+1),(a+1,a+5,a+4,a)]
    b=n*4; fs+=[(b,b+4,b+1),(b+1,b+4,b),(b+2,b+5,b+3),(b+3,b+5,b+2)]
    bg=s['cl']; m.add(vs,fs,bg,colf=lambda p:lin(s['tr']) if abs(p[0])>.5 or p[1]>4.8 or p[1]<2.4 else lin(bg))
    for z,r in((.15,0),(.0,PI)):
        q=M()
        if k==0: q.ball((0,0,0),(.36,.17,.02),PEARL,n=12,m=4); q.add([(.3,0,.0),(.56,.2,0),(.5,0,0),(.56,-.2,0)],[(0,1,2,3),(3,2,1,0)],PEARL); q.ball((-.22,.05,.02),(.035,.035,.015),'#1d2a5a',n=6,m=3); q.tube([(-.08,.12,.02),(-.02,0,.025),(-.08,-.12,.02)],.012,4,GOLD); q.add([(-.06,.15,0),(.1,.3,0),(.16,.13,0)],[(0,1,2),(2,1,0)],GOLD); q.ball((0,-.62,0),(.16,.16,.02),GOLD,METAL,n=12,m=4)
        else: [q.add([(x-.22,-.2,0),(x,-.2+h,0.01),(x+.22,-.2,0)],[(0,1,2),(2,1,0)],COAL) for x,h in((-.2,.42),(.2,.42),(0,.62))]; q.ball((0,.52,0),(.17,.17,.02),'#ff8a2a',n=12,m=4); q.tube([(-.36,-.36,0),(.36,-.36,0)],.02,4,BRONZE)
        m.join(q,off=(0,3.75,z+(.0 if r==0 else .02)),ry=r)
    for i in range(5): m.ball((-.5+i*.25,4.86,.14),(.035,.05,.035),s['tr'],METAL,n=5,m=3)
    return m
def toota(k): # a chariot that will not ride again
    m=M(); q=M(); q.join(OUT['rathk' if k==0 else 'rathu'][0],sc=.94); w=.24 if k==0 else -.3; m.join(q,off=(0,-.42 if k==0 else -.3,0),rz=w,rx=.1); wh=OUT['rathwheel'][0]
    m.join(wh,off=(1.0 if k==0 else -1.05,.62,-.2),rz=-.35 if k==0 else .4); m.join(wh,off=(-1.55 if k==0 else 1.7,.14,.95),rz=PI/2-.1); r=random.Random(5+k)
    for i in range(9): a=r.uniform(0,6.28); d=r.uniform(.9,2.0); x,z=math.sin(a)*d,math.cos(a)*d; m.box((x,.05,z),(.09,.05,r.uniform(.4,1.0)),r.choice(['#7a4a26','#a8321f',DWOOD]),ry=r.uniform(0,3),rz=r.uniform(-.2,.2))
    for i in range(7): a=r.uniform(-1,1); m.tube([(a,.9+r.uniform(0,.5),.2-abs(a)*.4),(a+r.uniform(-.3,.3),1.5+r.uniform(0,.4),-.3-abs(a)*.4)],.012,3,IVORY)
    disc(m,(-1.2,.2,-1.1),.36,1-k,rx=-1.1,ry=.8); return m
def killi(): # a beam with crossed stakes, to stop chariots
    m=M(); m.tube([(-1.6,.62,0),(1.6,.62,0)],.09,7,DWOOD)
    for i in range(6):
        x=-1.35+i*.54
        for s in(-1,1): m.tube([(x,0,-s*.75),(x+.02,.62,0),(x+.03,1.32,s*.86)],[.055,.055,.012],6,'#8a5a34',colf=lambda p:lin('#f0dcb0') if p[1]>1.05 else lin('#8a5a34'))
    for x in(-.9,.2,1.1): m.ring((x,.62,0),.1,.03,'#d8b878',MATTE,axis='x',n=7,m=4)
    return m
def ot(): # a tall wicker and hide shield on legs: a man can stand behind it. Faces +z
    m=M(); n=9
    for i in range(n):
        x=-1.05+i*2.1/(n-1); z=.18*(1-(x/1.1)**2); m.box((x,1.02,z),(.25,1.95+.12*math.cos(x*1.4),.07),['#b98a4a','#a87838','#c99a58'][i%3],bev=.02,ry=-x*.3)
    for y in(.3,1.0,1.72): m.tube([(-1.12,y,-.01),(-.5,y,.18),(0,y,.24),(.5,y,.18),(1.12,y,-.01)],.045,6,DWOOD)
    m.ball((0,1.2,.26),(.42,.42,.06),BLOOD,n=14,m=4); m.ball((0,1.2,.31),(.2,.2,.05),BRONZE,METAL,n=10,m=4); [m.tube([(s*.75,1.55,-.02),(s*.85,0,-1.0)],.05,6,DWOOD) for s in(-1,1)]; m.tube([(-.82,.3,-.8),(.82,.3,-.8)],.035,5,DWOOD)
    r=random.Random(3)
    for i in range(9): x=r.uniform(-.9,.9); y=r.uniform(.5,1.8); z=.2*(1-(x/1.1)**2)+.03; m.tube([(x,y,z),(x+r.uniform(-.1,.1),y+.18,z+.55)],.011,3,IVORY); m.box((x+.0,y+.18,z+.5),(.05,.05,.12),'#c4261a',rx=-.3)
    return m
def ayudh(): # the stand that holds the king's gift: scale armour, helmet, bracers and a shield
    m=M(); m.loft([(0,0,0,.42,.42),(0,.1,0,.36,.36),(0,.14,0,.1,.1),(0,.95,0,.06,.06)],14,'#7a3018',colf=lambda p:lin(GOLD) if .08<p[1]<.12 else lin('#7a3018')); m.tube([(-.34,1.42,0),(.34,1.42,0)],.05,7,'#7a3018'); m.tube([(0,.9,0),(0,1.62,0)],.05,7,'#7a3018')
    L=[(0,.95,0,.17,.13),(0,1.15,0,.21,.16),(0,1.34,0,.25,.18),(0,1.46,0,.19,.13)]; m.loft(L,18,STEEL,METAL,colf=lambda p:lin(GOLD) if p[1]<.99 or p[1]>1.44 else mix(lin(STEEL),lin('#8f9aa8'),(math.floor(p[1]*18)%2)*.8)); m.ball((0,1.28,.17),(.09,.09,.03),GOLD,METAL,n=12,m=5); m.ball((0,1.28,.2),(.04,.04,.02),'#1d3fa8',n=8,m=4)
    for s in(-1,1): m.ball((s*.27,1.45,0),(.13,.07,.13),GOLD,METAL,n=12,m=6); m.ball((s*.29,1.38,0),(.12,.06,.12),STEEL,METAL,n=12,m=6)
    for i in range(9): a=(i-4)*.4; m.box((math.sin(a)*.2,.84,math.cos(a)*.17),(.08,.24,.02),SKY5,ry=a); m.box((math.sin(a)*.205,.74,math.cos(a)*.178),(.06,.05,.02),GOLD,METAL,ry=a)
    m.ball((0,1.78,0),(.13,.14,.14),STEEL,METAL,n=14,m=8); m.ring((0,1.74,0),.135,.02,GOLD,METAL,n=16,m=5); m.loft([(0,1.9,0,.05,.05),(0,2.08,0,.006,.006)],8,GOLD,METAL); m.tube([(0,1.98,0),(0,2.2,-.08),(0,2.14,-.24)],[.02,.05,.01],6,SAFF); disc(m,(.52,.42,.22),.4,0,rx=-.25,ry=.5,n=18); m.tube([(-.5,0,.1),(-.42,2.2,-.05)],.018,6,'#7a4a26'); m.loft([(-.42,2.2,-.05,.045,.012),(-.42,2.45,-.07,.003,.003)],6,STEEL,METAL); return m
def bikhra(k): # what a battle leaves on the ground
    m=P(); r=random.Random(k*13+1); s=lambda:SIDE[r.randint(0,1)]
    def spear5(x,z,a,up): c,si=math.cos(a),math.sin(a); L=1.9; e=(x+si*L*(1-up),max(.04,L*up),z+c*L*(1-up)); m.tube([(x,.03,z),e],.018,4,'#7a4a26'); (m.box((e[0],e[1]-.12,e[2]),(.07,.14,.07),'#c4261a') if up>.3 else m.add([e,(e[0]+c*.05,.05,e[2]-si*.05),(e[0]+si*.3,.05,e[2]+c*.3),(e[0]-c*.05,.05,e[2]+si*.05)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL))
    def arw(x,z): a=r.uniform(-.25,.25); m.tube([(x,0,z),(x+a,.55,z-.3)],.01,3,IVORY); m.box((x+a,.52,z-.28),(.05,.1,.05),r.choice(['#c4261a','#2f62b8','#f3efe2']))
    if k==0: disc(m,(0,.12,0),.36,0,rx=-1.35,ry=.4); spear5(.3,.2,.7,.03); [arw(r.uniform(-1,1),r.uniform(-1,1)) for _ in range(4)]
    if k==1: disc(m,(.2,.1,0),.36,1,rx=-1.45); spear5(-.4,0,-.4,.78); m.add([(-.7,.03,.3),(-.62,.03,.6),(-.7,.04,1.0),(-.78,.03,.6)],[(0,1,2,3),(3,2,1,0)],STEEL,METAL); m.box((-.7,.04,.28),(.2,.03,.05),GOLD); [arw(r.uniform(-1,1),r.uniform(-1,1)) for _ in range(3)]
    if k==2: [arw(r.uniform(-1.4,1.4),r.uniform(-1.4,1.4)) for _ in range(9)]; m.ball((.3,.09,.4),(.15,.12,.16),IRON,METAL,n=8,m=5); mor(m,.3,.16,.4,.16,'#c4261a')
    if k==3: m.tube([(-.5,.05,0),(1.3,.05,.3)],.03,5,'#7a3018'); m.add([(1.2,.06,.3),(.4,.06,.18),(.5,.07,-.5),(1.1,.09,-.55),(.9,.06,-1.0)],[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],BLOOD,colf=lambda p:lin(BRONZE) if p[2]<-.8 else lin(BLOOD)); spear5(-.7,.5,.9,.6); arw(-.3,-.8)
    return m
def bada(): # three metres of rough fence
    m=M()
    for x in(-1.4,0,1.4): m.tube([(x,0,0),(x+.03,1.45,.02)],[.1,.08],7,'#6b4226'); m.loft([(x+.03,1.43,.02,.08,.08),(x+.03,1.56,.02,.01,.01)],6,'#d8b878')
    for y,d in((.45,.05),(.85,-.05),(1.22,.05)): m.tube([(-1.56,y,d),(-.5,y+.05,d),(.6,y-.03,d),(1.56,y+.02,d)],.055,6,'#a07040' if d>0 else '#8a5a34')
    m.tube([(-1.4,.2,-.1),(0,1.3,-.1)],.04,5,'#8a5a34'); [m.ring((x,y,0),.1,.025,'#d8b878',MATTE,n=7,m=4) for x in(-1.4,1.4) for y in(.45,1.22)]; return m
def phatak(): # half of the gate, hinge at x=0
    m=M(); m.tube([(.06,.1,0),(.06,1.5,0)],.06,6,DWOOD); m.tube([(1.95,.2,0),(1.95,1.35,0)],.05,6,DWOOD); [m.tube([(.06,y,0),(1.95,y,0)],.045,6,'#a07040') for y in(.3,.7,1.1,1.4)]; m.tube([(.06,.2,.05),(1.95,1.4,.05)],.04,5,'#8a5a34'); return m
def gajkavach(): # armour, tower and shields over the back of the war elephant; the same origin as the body
    m=M(); vs=[];fs=[]; n=13
    for j,z in enumerate((-1.25,-.6,0,.6,1.15)):
        for i in range(n): a=(i/(n-1)-.5)*4.2; r=(1.0,1.16,1.18,1.12,.94)[j]; vs.append((math.sin(a)*r,1.98+math.cos(a)*r*1.0,z))
    for j in range(4):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    m.add(vs,fs,BLOOD,METAL,colf=lambda p:lin(BRONZE) if p[2]<-1.1 or p[2]>1.0 or p[1]<1.5 else (lin(IRON) if (math.floor(p[2]*4)+math.floor(p[1]*4))%2 else lin(BLOOD)))
    for s in(-1,1): [m.ball((s*1.2,1.95,-.75+i*.5),(.06,.17,.17),BRONZE,METAL,n=9,m=5) for i in range(4)]; [m.ball((s*1.05,1.25,-1.0+i*.42),(.045,.09,.045),BRONZE,METAL,n=6,m=4) for i in range(6)]
    m.box((0,3.2,-.1),(1.5,.14,1.7),DWOOD,bev=.03)
    for x,z,sx,sz in((0,.72,1.5,.07),(0,-.92,1.5,.07),(.72,-.1,.07,1.7),(-.72,-.1,.07,1.7)): m.box((x,3.52,z),(sx,.55,sz),BLOOD,bev=.02); m.box((x,3.82,z),(sx+.06,.07,sz+.06),BRONZE,METAL,bev=.02)
    for x,z in((-.7,.7),(.7,.7),(-.7,-.9),(.7,-.9)): m.tube([(x,3.2,z),(x,4.75,z)],.04,6,BRONZE,METAL)
    T=(0,5.35,-.1); C=[(-.95,4.7,.95),(.95,4.7,.95),(.95,4.7,-1.15),(-.95,4.7,-1.15)]; [m.add([T,C[i],C[(i+1)%4]],[(0,1,2),(2,1,0)],BLOOD if i%2 else COAL) for i in range(4)]; m.ball((0,5.4,-.1),(.09,.14,.09),BRONZE,METAL,n=8,m=5); [teeth(m,C[i],C[(i+1)%4],.18,7,(BRONZE,BLOOD)) for i in range(4)]
    m.tube([(0,5.4,-1.0),(0,7.0,-1.0)],.03,5,COAL); m.add([(0,6.95,-1.0),(0,6.0,-1.0),(.05,6.2,-1.9),(-.05,6.9,-1.9)],[(0,1,2,3),(3,2,1,0)],BLOOD); return m
def gajmukh(): # plates on the head; the same origin as the head
    m=M(); vs=[];fs=[]; n=9
    for j,(y,z,r) in enumerate(((.8,.4,.42),(.55,.86,.4),(.2,1.04,.34),(-.1,1.08,.24))):
        for i in range(n): a=(i/(n-1)-.5)*2.3; vs.append((math.sin(a)*r*1.35,y,z-.4*(1-math.cos(a))))
    for j in range(3):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    m.add(vs,fs,IRON,METAL,colf=lambda p:lin(BRONZE) if abs(p[0])>.42 or p[1]<0 or p[1]>.7 else lin(IRON)); m.ball((0,.45,.98),(.14,.17,.08),'#c4261a',n=10,m=5); m.loft([(0,.5,1.0,.06,.06),(0,.6,1.55,.004,.004)],7,BRONZE,METAL)
    for s in(-1,1): m.ring((s*.3,-.6,1.02),.1,.03,BRONZE,METAL,n=9,axis='z'); m.loft([(s*.24,-.5,1.8,.05,.05),(s*.2,-.4,2.15,.004,.004)],6,STEEL,METAL); m.tube([(s*.1,.8,.5),(s*.14,1.15,.4),(s*.2,1.3,.2)],[.02,.07,.01],5,'#c4261a')
    return m
def dhancha(k): # a house that grows again: 0 bare frame, 1 frame with half the wall and roof, bamboo around it
    m=M(); W=2.6; D=2.0
    for x in(-W,0,W):
        for z in(-D,D): m.tube([(x,0,z),(x,2.5,z)],.09,7,'#8a5a34')
        m.tube([(x,2.45,-D-.3),(x,3.75,0),(x,2.45,D+.3)],.07,6,'#a07040')
    for z in(-D,D): m.tube([(-W-.2,2.48,z),(W+.2,2.48,z)],.08,7,'#a07040')
    m.tube([(-W-.4,3.75,0),(W+.4,3.75,0)],.085,7,'#8a5a34'); [m.tube([(-W-.3,2.45+t*1.3,s*(D+.3)*(1-t)),(W+.3,2.45+t*1.3,s*(D+.3)*(1-t))],.03,5,'#d8b878') for t in(.25,.5,.75) for s in(-1,1)]
    m.box((0,.12,0),(W*2+.6,.24,D*2+.6),'#c98a5a',bev=.05); wl='#eab98a'
    H=(.7,1.9)[k]; m.box((0,H/2+.2,-D),(W*2,H,.24),wl,bev=.03); m.box((-W,H/2+.2,0),(.24,H,D*2),wl,bev=.03); m.box((W,H*.35+.2,-.8),(.24,H*.7,D*1.2),wl,bev=.03); m.box((-W+.7,H*.4+.2,D),(1.4,H*.8,.24),wl,bev=.03)
    if k:
        for i in range(10): x=-W-.3+i*.33; m.box((x,3.12,-D*.56),(.36,.12,2.75),['#d8ab5a','#c99a45','#e0b86a'][i%3],rx=-.56 if 0 else .53,bev=.02)
        for i in range(6): x=-W-.3+i*.33; m.box((x,3.12,D*.56),(.36,.12,2.75),['#d8ab5a','#e0b86a','#c99a45'][i%3],rx=-.53,bev=.02)
        for y in(.9,1.9): m.tube([(-W-.9,y,D+.9),(W+.9,y,D+.9)],.04,5,'#c9a45a')
        [m.tube([(x,0,D+.9),(x,3.1,D+.9)],.045,5,'#c9a45a') for x in(-W-.6,0,W+.6)]; m.box((0,1.96,D+.7),(W*2+1.2,.05,.5),'#a07040')
    m.tube([(W+.9,0,.6),(W+.35,2.6,.6)],.035,5,'#c9a45a'); m.tube([(W+.9,0,1.1),(W+.35,2.6,1.1)],.035,5,'#c9a45a'); [m.tube([(W+.86-.56*t,.1+2.5*t,.6),(W+.86-.56*t,.1+2.5*t,1.1)],.025,5,'#c9a45a') for t in(.12,.28,.44,.6,.76,.92)]
    swag(m,(-W,2.35,D+.12),(W,2.35,D+.12),.3,12,.055,('#ff9a1f','#ffc62e'),None); return m
def dher(): # beams, bricks and a mud trough for the builders
    m=M(); r=random.Random(9); [m.tube([(-1.1+.02*i,.09+.16*(i//4),-.4+.2*(i%4)),(1.2,.09+.16*(i//4),-.4+.2*(i%4))],.08,6,['#a07040','#8a5a34'][i%2]) for i in range(8)]
    for i in range(14): m.box((1.9+.3*(i%3)-.3,.08+.15*(i//6),-.4+.36*(i%6)/2),(.27,.13,.16),['#c8683c','#b85a34','#d87a4a'][i%3],ry=r.uniform(-.1,.1))
    m.loft([(-1.9,0,.3,.55,.4),(-1.9,.3,.3,.62,.46),(-1.9,.28,.3,.52,.36)],12,'#7a4a26'); m.ball((-1.9,.26,.3),(.5,.08,.35),'#a8683c',n=10,m=4); return m
def surya(): # Aruna's little bronze sun, on a thread. Faces +z, as wide as a hand
    m=M(); m.ball((0,0,0),(.3,.3,.09),BRONZE,METAL,n=18,m=8); m.ring((0,0,.02),.3,.035,GOLD,METAL,axis='z',n=22,m=6); [m.add([(math.sin(a-.16)*.31,math.cos(a-.16)*.31,.0),(math.sin(a+.16)*.31,math.cos(a+.16)*.31,.0),(math.sin(a)*.52,math.cos(a)*.52,0),(math.sin(a)*.36,math.cos(a)*.36,.06)],[(0,3,2),(3,1,2),(0,2,1)],GOLD,METAL) for a in[i*PI/6 for i in range(12)]]; [m.ball((s*.1,.06,.08),(.035,.045,.02),'#5a2f14',n=7,m=4) for s in(-1,1)]; m.tube([(-.12,-.08,.085),(0,-.14,.095),(.12,-.08,.085)],.018,5,'#5a2f14'); return m
def saankal(): # iron chain across the king's chariot, 1 wide
    m=M(); [m.ring((-.45+i*.1,0,0),.065,.02,IRON,METAL,axis='z' if i%2 else 'y',n=8,m=4,sq=1.0) for i in range(10)]; return m
def kadch(): # Ballav's enormous serving spoon, held like a mace: grip at the origin, up +y
    m=M(); m.tube([(0,-.35,0),(0,1.1,0)],[.035,.03],8,'#8a5a34'); m.ring((0,1.0,0),.04,.015,BRONZE,METAL,n=9,m=4); m.loft([(0,1.1,0,.05,.04),(0,1.25,.02,.2,.09),(0,1.45,.04,.27,.12),(0,1.65,.02,.2,.09),(0,1.74,0,.04,.03)],16,BRONZE,METAL); m.ball((0,1.45,.1),(.2,.2,.05),'#7a4a1a',n=12,m=5); return m
for k in(0,1):
    for i in range(6): reg(('sena','ripu')[k]+str(i),yodha5(i,k),ao=.5,aodist=.25,ground=False,angle=70,rays=12)
    reg(('senah','ripuh')[k],ghud(k),ao=.5,aodist=.3,ground=False,angle=70,rays=12); reg(f'dhvaj{k}',dhvaj5(k),ao=.35,aodist=.4,rays=12); reg(f'toota{k}',toota(k),ao=.6,aodist=.7,rays=14); reg(f'dhancha{k}',dhancha(k),ao=.5,aodist=1,rays=16)
for n,f,a,d in (('deewar5',deewar5,.55,.4),('mancha5',mancha5,.55,.5),('dundubhi',dundubhi,.55,.6),('killi',killi,.5,.4),('ot',ot,.5,.5),('ayudh',ayudh,.5,.4),('bada',bada,.4,.4),('dher',dher,.55,.4)): reg(n,f(),ao=a,aodist=d,rays=16)
for i in range(4): reg(f'bikhra{i}',bikhra(i),ao=.4,aodist=.3,rays=10)
for n,f in (('phatak',phatak),('gajkavach',gajkavach),('gajmukh',gajmukh),('surya',surya),('saankal',saankal),('kadch',kadch)): reg(n,f(),ground=False,ao=.4,aodist=.35)
if __name__=='__main__': main()
