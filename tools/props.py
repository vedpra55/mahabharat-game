import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from lib import *
GOLD='#f0ad2c'; BRONZE='#b8772e'; STEEL='#c3ccd6'; WOOD='#7a4a26'; DWOOD='#4c2c18'; STONE='#c9a878'; MUD='#d9a066'; THATCH='#c99a45'; RED='#c8321f'; WHITE='#f6ecd6'; BLUE='#27407c'
R=random.Random(11); N=lambda x,y=0,z=0:noise.noise(Vector((x,y,z)))
OUT={}
def reg(name,m,**k): OUT[name]=(m,k)
# ---------- weapons: grip at origin, blade towards +y ----------
def sword():
    m=M(); m.loft([(0,-.09,0,.02,.02),(0,.09,0,.018,.018)],8,'#6b2417'); m.ball((0,-.115,0),(.036,.026,.036),GOLD,METAL,n=10,m=6)
    m.box((0,.105,0),(.2,.03,.05),GOLD,METAL,bev=.01)
    P=[(.12,.036),(.3,.034),(.5,.046),(.66,.058),(.78,.044),(.9,.004)]; vs=[];fs=[]   # leaf-shaped khadga
    for y,w in P: vs+=[(-w,y,0),(0,y,.011),(w,y,0),(0,y,-.011)]
    for j in range(len(P)-1):
        for i in range(4): a=j*4+i;b=j*4+(i+1)%4; fs.append((a,b,b+4,a+4))
    m.add(vs,fs,STEEL,METAL); m.box((0,.3,0),(.012,.34,.026),GOLD,METAL,bev=.003); return m
def mace():
    m=M(); m.loft([(0,-.2,0,.03,.03),(0,.55,0,.024,.024)],10,BRONZE,METAL); m.ball((0,-.22,0),.042,GOLD,METAL,n=10,m=6)
    for y in(-.1,.02,.42): m.ring((0,y,0),.03,.011,GOLD,n=12)
    m.ball((0,.7,0),(.155,.15,.155),BRONZE,METAL,n=16,m=10)
    for i in range(8):
        a=i*math.pi/4; m.tube([(math.sin(a)*.05,.56,math.cos(a)*.05),(math.sin(a)*.163,.64,math.cos(a)*.163),(math.sin(a)*.168,.74,math.cos(a)*.168),(math.sin(a)*.05,.85,math.cos(a)*.05)],.014,5,GOLD,METAL)
    m.ring((0,.7,0),.157,.014,GOLD,n=20); m.ball((0,.875,0),(.03,.045,.03),GOLD,METAL,n=8,m=6); return m
def spear():
    m=M(); m.loft([(0,-.75,0,.018,.018),(0,1.05,0,.017,.017)],8,WOOD); m.loft([(0,-.82,0,.004,.004),(0,-.74,0,.022,.022)],8,BRONZE,METAL)
    m.loft([(0,1.0,0,.024,.024),(0,1.1,0,.028,.028)],8,GOLD,METAL); P=[(1.1,.02),(1.17,.058),(1.28,.042),(1.45,.003)]; vs=[];fs=[]
    for y,w in P: vs+=[(-w,y,0),(0,y,.014),(w,y,0),(0,y,-.014)]
    for j in range(3):
        for i in range(4): a=j*4+i;b=j*4+(i+1)%4; fs.append((a,b,b+4,a+4))
    m.add(vs,fs,STEEL,METAL)
    for i in range(7): a=i*.9; m.box((math.sin(a)*.03,.94,math.cos(a)*.03),(.016,.13,.016),RED,bev=.003,rx=.25*math.cos(a),rz=-.25*math.sin(a))
    return m
def bow():  # held at origin, limbs along y, string side is -z
    m=M(); pts=[];rad=[]
    for i in range(17):
        t=i/8-1; pts.append((0,t*.72,.02-.24*t*t+.07*max(0,abs(t)-.8)*5*.4)); rad.append(.024-.013*abs(t))
    m.tube(pts,rad,8,'#7b3515'); m.loft([(0,-.08,.02,.03,.032),(0,.08,.02,.03,.032)],8,RED)
    for t in(-.62,-.3,.3,.62): m.ring((0,t*.72,.02-.24*t*t),.022,.008,GOLD,n=10,m=5)
    for s in(-1,1): m.ball((0,s*.72,-.2),.02,GOLD,METAL,n=8,m=5)
    return m
def arrow():
    m=M(); m.loft([(0,-.4,0,.009,.009),(0,.36,0,.009,.009)],6,'#d8b071'); m.loft([(0,.34,0,.022,.022),(0,.46,0,.001,.001)],6,STEEL,METAL)
    for i in range(3): m.box((0,-.32,0),(.075,.13,.005),WHITE if i else RED,bev=.001,ry=i*1.05)
    return m
def shield(): # faces +z, grip at origin
    m=M(); P=[(.0,.115),(.12,.105),(.24,.07),(.33,.02),(.35,.0)]; vs=[];fs=[];n=22
    for r,z in P:
        for i in range(n): a=2*math.pi*i/n; vs.append((math.sin(a)*max(r,.001),math.cos(a)*max(r,.001),z+.04))
    for j in range(len(P)-1):
        for i in range(n): a=j*n+i;b=j*n+(i+1)%n; fs+=[(a,a+n,b+n,b),(b,b+n,a+n,a)]
    m.add(vs,fs,RED,colf=lambda p:lin('#8f1f16') if math.hypot(p[0],p[1])>.24 else lin('#c23a22'))
    m.ring((0,0,.045),.35,.018,GOLD,n=26,axis='z'); m.ring((0,0,.115),.18,.01,GOLD,n=20,axis='z'); m.ball((0,0,.15),(.075,.075,.05),GOLD,METAL,n=12,m=7)
    for i in range(8): a=i*math.pi/4; m.ball((math.sin(a)*.27,math.cos(a)*.27,.105),.022,GOLD,METAL,n=8,m=5)
    return m
def staff():
    m=M(); m.loft([(0,-.75,0,.022,.022),(0,.95,0,.02,.02)],8,'#b98a4c')
    for y in(-.7,.0,.88): m.ring((0,y,0),.024,.009,RED,MATTE,n=10)
    return m
for n,f in dict(sword=sword,mace=mace,spear=spear,bow=bow,arrow=arrow,shield=shield,staff=staff).items(): reg(n,f(),ao=.3,ground=False,aodist=.15,angle=35)
# ---------- buildings ----------
def alpana(m,x,y,z,ry,s=1): # white dot-and-petal folk motif on walls
    c,sn=math.cos(ry),math.sin(ry)
    for i in range(6):
        a=i*math.pi/3; u,v=math.cos(a)*.14*s,math.sin(a)*.14*s; m.box((x+u*c,y+v,z-u*sn),(.09*s,.09*s,.02),WHITE,bev=.008,ry=ry,rz=a)
    m.box((x,y,z),(.1*s,.1*s,.03),RED,bev=.01,ry=ry,rz=.78)
def thatch(m,hx,hz,y0,y1,ov,ridge):
    """Hipped roof from shaggy overlapping straw courses."""
    k=6
    for j in range(k):
        t0,t1=j/k,(j+1.35)/k
        def ringp(t,lift):
            t=min(t,1); ax=(hx+ov)*(1-t)+ridge*t; az=(hz+ov)*(1-t)+.08*t; y=y0+(y1-y0)*(t**.92)+lift; P=[]
            nx,nz=max(3,int(ax*3.2)),max(3,int(az*3.2)); nx,nz=11,9
            for a,b,n in(((-ax,-az),(ax,-az),nx),((ax,-az),(ax,az),nz),((ax,az),(-ax,az),nx),((-ax,az),(-ax,-az),nz)):
                for i in range(n): u=i/n; P.append((a[0]+(b[0]-a[0])*u,y,a[1]+(b[1]-a[1])*u))
            return P
        A=ringp(t0,.09);B=ringp(t1,.03);n=len(A)
        A=[(x*(1+.02*R.uniform(-1,1)),y-R.uniform(0,.09),z*(1+.02*R.uniform(-1,1))) for x,y,z in A]
        U=[(x*.985,y-.1,z*.985) for x,y,z in A]
        vs=A+B+U; fs=[]
        for i in range(n): b=(i+1)%n; fs+=[(i,i+n,b+n,b),(i+2*n,i,b,b+2*n)]
        base=mix(lin('#a87830'),lin('#e2b45c'),j/k); pal=[mix(base,lin('#8a5e24'),R.random()*.4) for _ in fs]; it=iter(pal)
        m.add(vs,fs,THATCH,colf=lambda p:next(it))
    m.tube([(-ridge-.25,y1+.08,0),(0,y1+.15,0),(ridge+.25,y1+.08,0)],[.13,.16,.13],8,'#8f6228')
    for x in(-ridge,0,ridge): m.ring((x,y1+.11,0),.17,.03,'#6b4418',MATTE,axis='x',n=10)
def hut(w=4.6,d=3.6,h=2.1):
    m=M(); hx,hz=w/2,d/2
    m.box((0,.14,0),(w+1.1,.28,d+1.5),'#b98050',bev=.07)
    m.box((0,.2+h/2,0),(w,h,d),MUD,bev=.12,colf=lambda p:lin('#b5442a') if p[1]<.62 else mix(lin('#cf9157'),lin('#e8b87c'),min(1,p[1]/2)))
    m.box((0,.66,0),(w+.03,.06,d+.03),WHITE,bev=.01)
    m.box((0,1.12,hz+.01),(.98,1.75,.1),DWOOD,bev=.03); m.box((0,1.08,hz+.05),(.78,1.6,.06),'#2a1710',bev=.01)
    m.box((0,2.02,hz+.06),(1.25,.14,.14),WOOD,bev=.03)
    for i in range(7): m.box((-.45+i*.15,1.88,hz+.15),(.1,.16,.015),'#e8a02a' if i%2 else '#5d8a2c',bev=.003,rz=.78)   # toran leaves
    for s in(-1,1):
        m.box((s*1.45,1.35,hz+.02),(.62,.6,.08),DWOOD,bev=.03); m.box((s*1.45,1.35,hz+.05),(.46,.44,.05),'#ff9d38',GLOW,bev=.01)
        for i in(-1,0,1): m.box((s*1.45+i*.14,1.35,hz+.09),(.035,.5,.03),WOOD,bev=.005)
        alpana(m,s*(hx+.02),1.35,.5,s*math.pi/2); alpana(m,s*(hx+.02),1.35,-.8,s*math.pi/2)
        m.tube([(s*(hx+.15),.28,hz+.55),(s*(hx+.15),2.15,hz+.55)],[.09,.075],8,WOOD); m.ring((s*(hx+.15),1.95,hz+.55),.09,.03,GOLD,MATTE,n=10)
    m.box((0,2.18,hz+.55),(w+.7,.12,.14),WOOD,bev=.02)
    thatch(m,hx,hz+.25,2.1,3.75,.62,w*.2)
    return m
reg('hut',hut(),aodist=1.6); 
def mandapa():
    m=M(); W=5.6
    for i,(s,c) in enumerate(((W,'#a98457'),(W-.7,'#bd9766'),(W-1.3,'#cfab78'))): m.box((0,.14+i*.27,0),(s,.28,s),c,bev=.04)
    for i in range(3): m.box((0,.1+i*.24,W/2+.75-i*.3),(1.8,.24,.45),'#b8935f',bev=.03)
    y=.8
    for x in(-1,1):
        for z in(-1,1):
            c=(x*1.75,z*1.75); m.box((c[0],y+.15,c[1]),(.62,.3,.62),STONE,bev=.04); m.loft([(c[0],y+.3,c[1],.24,.24),(c[0],y+.5,c[1],.27,.27),(c[0],y+.62,c[1],.2,.2),(c[0],y+1.4,c[1],.185,.185),(c[0],y+1.5,c[1],.25,.25),(c[0],y+1.6,c[1],.2,.2),(c[0],y+2.0,c[1],.19,.19),(c[0],y+2.2,c[1],.3,.3)],8,'#d6b382',phase=.39)
            m.ring((c[0],y+1.0,c[1]),.19,.035,RED,MATTE,n=12); m.box((c[0],y+2.3,c[1]),(.75,.2,.75),STONE,bev=.04)
    y+=2.4; m.box((0,y+.14,0),(4.7,.28,4.7),'#c79f6a',bev=.05)
    for i in range(16):
        for s in(-1,1): m.box((-2.2+i*.293,y+.1,s*2.37),(.14,.14,.05),GOLD if i%2 else RED,bev=.01); m.box((s*2.37,y+.1,-2.2+i*.293),(.05,.14,.14),GOLD if i%2 else RED,bev=.01)
    for i in range(6): s=4.2-i*.62; m.box((0,y+.42+i*.27,0),(s,.29,s),mix(lin('#b98f5b'),lin('#e6c792'),i/5),bev=.06)
    y+=1.95; m.loft([(0,y,0,.42,.42),(0,y+.14,0,.52,.52),(0,y+.26,0,.3,.3)],14,'#dcb983'); m.loft([(0,y+.26,0,.12,.12),(0,y+.36,0,.24,.24),(0,y+.5,0,.2,.2),(0,y+.6,0,.07,.07),(0,y+.68,0,.12,.12),(0,y+.92,0,.01,.01)],12,GOLD,METAL)
    # fire bowl inside
    m.loft([(0,.8,0,.45,.45),(0,1.0,0,.3,.3),(0,1.3,0,.5,.5),(0,1.34,0,.42,.42)],12,BRONZE,METAL); m.ball((0,1.32,0),(.36,.07,.36),'#ff8a2a',GLOW,n=10,m=4); return m
reg('mandapa',mandapa(),aodist=1.6)
def torana():
    m=M()
    for s in(-1,1):
        x=s*2.9; m.box((x,.35,0),(1.15,.7,1.15),'#a9835a',bev=.07); m.box((x,2.35,0),(.72,3.3,.72),'#cfa872',bev=.06)
        for y in(1.1,2.3,3.5): m.box((x,y,0),(.8,.1,.8),'#b0402a',bev=.02); 
        for y in(1.7,2.9):
            for f in(-1,1): m.ring((x,y,f*.37),.2,.035,GOLD,MATTE,axis='z',n=14); m.ball((x,y,f*.37),(.09,.09,.05),GOLD,MATTE,n=8,m=5)
        m.box((x,4.12,0),(1.0,.3,1.0),'#d9b680',bev=.06); m.ball((x,4.4,0),(.46,.24,.46),'#c29a64',n=12,m=7)
    for k,(y,l) in enumerate(((4.75,8.6),(5.75,7.8))):
        n=15; pts=[((i/(n-1)-.5)*l,y+.34*(1-(2*i/(n-1)-1)**2)-.1,0) for i in range(n)]; 
        for a,b in zip(pts,pts[1:]):
            c=[(a[i]+b[i])/2 for i in range(3)]; m.box(c,(l/(n-1)*1.06,.42,.5),'#cfa872' if k else '#c79c66',bev=.03,rz=math.atan2(b[1]-a[1],b[0]-a[0]))
        for i in range(1,n-1,2):
            for f in(-1,1): m.ball((pts[i][0],pts[i][1],f*.25),(.12,.12,.05),RED if i%4==1 else GOLD,n=8,m=5)
        for s in(-1,1): m.ring((s*(l/2),y-.08,0),.24,.1,'#d9b680',MATTE,axis='z',n=14)
        if k==0:
            for x in(-1.9,-.95,0,.95,1.9): m.box((x,y+.68,0),(.16,.6,.3),'#b98f5b',bev=.03)
    m.loft([(0,6.25,0,.3,.3),(0,6.4,0,.42,.42),(0,6.55,0,.14,.14),(0,6.7,0,.2,.2),(0,7.1,0,.01,.01)],12,GOLD,METAL)
    m.ring((0,6.95,0),.34,.05,GOLD,axis='z',n=20)
    for i in range(8): a=i*math.pi/4; m.box((math.sin(a)*.18,6.95+math.cos(a)*.18,0),(.035,.34,.035),GOLD,METAL,bev=.005,rz=-a)
    return m
reg('torana',torana(),aodist=1.6)
# ---------- chariot ----------
def wheel(m,c,r=.72,n=10,tilt=0):
    q=M(); q.ring((0,0,0),r,.07,DWOOD,MATTE,axis='x',n=24,m=6); q.ring((0,0,0),r+.06,.025,BRONZE,METAL,axis='x',n=24,m=5); q.ball((0,0,0),(.17,.14,.14),GOLD,METAL,n=10,m=6)
    for i in range(n): a=2*math.pi*i/n; q.tube([(0,math.cos(a)*.1,math.sin(a)*.1),(0,math.cos(a)*r,math.sin(a)*r)],[.04,.03],6,'#a8542a')
    m.join(q,c,rz=tilt)
def chariot(broken=False):
    m=M(); 
    m.box((0,.86,0),(1.5,.14,1.9),WOOD,bev=.03); m.tube([(-1.05,.74,-.1),(1.05,.74,-.1)],.06,8,DWOOD)
    if not broken: wheel(m,(.98,.74,-.1)); wheel(m,(-.98,.74,-.1))
    else: wheel(m,(.98,.74,-.1))
    for i in range(11): # curved front rail panels
        a=(i-5)*.27; x,z=math.sin(a)*.78,math.cos(a)*.92; m.box((x,1.3,z),(.27,.8,.07),RED if i%2 else '#a32519',bev=.02,ry=a); m.ball((x,1.35,z+.045*math.cos(a)),(.06,.06,.03),GOLD,METAL,n=8,m=5)
    m.tube([(math.sin((i-7)*.2)*.8,1.72+.07*math.cos((i-7)*.2),math.cos((i-7)*.2)*.95) for i in range(15)],.05,8,GOLD,METAL)
    for s in(-1,1): m.box((s*.74,1.2,-.3),(.07,.6,1.1),'#a32519',bev=.02); m.tube([(s*.74,1.52,.3),(s*.74,1.52,-.85)],.045,8,GOLD,METAL)
    m.tube([(0,.8,.9),(0,.78,2.0),(0,1.0,3.0),(0,1.15,3.4)],[.06,.055,.05,.045],8,WOOD); m.tube([(-.75,1.12,3.25),(0,1.18,3.25),(.75,1.12,3.25)],.045,8,DWOOD)
    if not broken:
        m.tube([(0,.9,-.55),(0,3.5,-.55)],.045,8,GOLD,METAL)   # umbrella (chhatra)
        n=16; vs=[(0,3.62,-.55)];fs=[]
        for j,(r,y) in enumerate(((.45,3.52),(.85,3.28),(.95,3.05))): vs+=[(math.sin(2*math.pi*i/n)*r,y+(.05 if j==2 and i%2 else 0),-.55+math.cos(2*math.pi*i/n)*r) for i in range(n)]
        for i in range(n): b=(i+1)%n; fs+=[(0,1+i,1+b),(1+b,1+i,0)]
        for j in range(2):
            for i in range(n): a=1+j*n+i;b=1+j*n+(i+1)%n; fs+=[(a,a+n,b+n,b),(b,b+n,a+n,a)]
        m.add(vs,fs,WHITE,colf=lambda p:lin(GOLD) if p[1]<3.2 else lin(RED) if int((math.atan2(p[0],p[2]+.55)+math.pi)/(math.pi/4)-.001)%2 else lin(WHITE)); m.ball((0,3.68,-.55),(.07,.1,.07),GOLD,METAL,n=8,m=6)
    else:
        q=M(); wheel(q,(0,0,0)); m.join(q,(-1.9,.12,.6),rz=math.pi/2-.12)
    return m
reg('chariot',chariot(),aodist=.8); reg('chariot_broken',chariot(True),aodist=.8)
# ---------- small props ----------
def post():
    m=M(); m.loft([(0,0,0,.1,.1),(0,1.05,0,.085,.085),(0,1.14,0,.03,.03)],8,WOOD); m.ring((0,.86,0),.095,.025,RED,MATTE,n=10); m.ring((0,.76,0),.095,.02,WHITE,MATTE,n=10); return m
def dummy():
    m=M(); m.loft([(0,0,0,.09,.09),(0,1.75,0,.07,.07)],8,DWOOD); m.box((0,.05,0),(.8,.1,.8),WOOD,bev=.03)
    f=lambda c:(lambda p:mix(lin('#b8862f'),lin('#e8c266'),R.random()))
    m.loft([(0,.62,0,.2,.17),(0,.8,0,.27,.22),(0,1.1,0,.25,.2),(0,1.35,0,.3,.22),(0,1.46,0,.16,.14)],12,THATCH,colf=f(0),fold=.05)
    m.tube([(-.72,1.32,0),(0,1.32,0),(.72,1.32,0)],.05,8,DWOOD)
    for s in(-1,1): m.tube([(s*.28,1.32,0),(s*.66,1.32,0)],[.11,.09],8,THATCH,colf=f(0))
    for y in(.74,1.12): m.ring((0,y,0),.26,.022,RED,MATTE,n=14,sq=.8)
    m.ball((0,1.68,0),(.17,.2,.17),THATCH,n=10,m=7,colf=f(0)); m.ring((0,1.72,0),.17,.02,RED,MATTE,n=12); return m
def target():
    m=M(); 
    for s in(-1,1): m.tube([(s*.55,0,-.12),(s*.12,2.15,-.12)],.05,7,WOOD)
    m.tube([(0,0,-.95),(0,1.9,-.14)],.045,7,WOOD)
    for r,z,c in((.68,0,THATCH),(.56,.035,WHITE),(.42,.05,BLUE),(.28,.065,RED),(.13,.08,'#ffc93a')):
        vs=[(0,1.25,z+.06)];fs=[];n=22
        for q in(z+.06,z-.1): vs+=[(math.sin(2*math.pi*i/n)*r,1.25+math.cos(2*math.pi*i/n)*r,q) for i in range(n)]
        for i in range(n): b=(i+1)%n; fs+=[(0,1+b,1+i),(1+i,1+b,1+n+b,1+n+i)]
        fs.append(tuple(1+n+i for i in range(n))); m.add(vs,fs,c)
    m.ring((0,1.25,0),.68,.05,'#a87830',MATTE,axis='z',n=24); return m
def rack():
    m=M()
    for s in(-1,1): m.tube([(s*.95,0,.25),(s*.95,1.3,0),(s*.95,1.45,0)],.055,8,DWOOD); m.tube([(s*.95,0,-.3),(s*.95,1.2,0)],.045,8,DWOOD)
    for y in(.55,1.25): m.box((0,y,.05),(2.1,.09,.1),WOOD,bev=.02)
    m.join(sword(),(-.7,.75,.16),rz=math.pi,rx=.08); m.join(sword(),(-.42,.8,.16),rz=math.pi,rx=.08); m.join(mace(),(-.05,.45,.2),rx=-.12); m.join(spear(),(.35,.85,.17),rx=-.1); m.join(spear(),(.55,.85,.17),rx=-.1); m.join(bow(),(.8,1.0,.2),ry=math.pi/2); return m
def torch():
    m=M(); m.loft([(0,0,0,.09,.09),(0,1.75,0,.055,.055)],8,DWOOD); m.box((0,.05,0),(.42,.1,.42),'#8f7350',bev=.03); m.loft([(0,1.7,0,.06,.06),(0,1.85,0,.17,.17),(0,1.98,0,.21,.21),(0,2.0,0,.16,.16)],10,BRONZE,METAL); m.ball((0,1.98,0),(.15,.05,.15),'#ff7a1e',GLOW,n=8,m=4); return m
def kund():
    m=M()
    for i in range(3): m.box((0,.1+i*.16,0),(2.1-i*.42,.18,2.1-i*.42),('#a8492c','#bb5a35','#c96b40')[i],bev=.03)
    m.box((0,.53,0),(.95,.04,.95),'#22120c',bev=.01); m.ball((0,.53,0),(.4,.09,.4),'#ff7a1e',GLOW,n=8,m=4)
    for i in range(5): a=i*1.25; m.tube([(math.sin(a)*.42,.56,math.cos(a)*.42),(-math.sin(a)*.1,.82,-math.cos(a)*.1)],.05,7,'#3a1d10')
    for a in range(4):
        x,z=math.sin(a*math.pi/2+.785)*1.2,math.cos(a*math.pi/2+.785)*1.2; m.loft([(x,0,z,.13,.13),(x,.15,z,.18,.18),(x,.27,z,.08,.08),(x,.33,z,.11,.11)],10,GOLD,METAL); m.ball((x,.4,z),(.08,.1,.08),'#5d8a2c',n=7,m=5)
    return m
def pots():
    m=M()
    for x,z,s,c in((0,0,1,'#b5532c'),(.55,.15,.8,'#c96a38'),(.2,.52,.65,'#a3441f'),(-.4,.42,.55,'#d07b45')):
        m.loft([(x,0,z,.14*s,.14*s),(x,.16*s,z,.29*s,.29*s),(x,.34*s,z,.28*s,.28*s),(x,.48*s,z,.13*s,.13*s),(x,.54*s,z,.18*s,.18*s),(x,.55*s,z,.12*s,.12*s)],14,c); m.ring((x,.3*s,z),.285*s,.014,WHITE,MATTE,n=14)
    m.loft([(.95,0,-.35,.3,.3),(.95,.3,-.35,.4,.4),(.95,.33,-.35,.36,.36)],14,'#c99a45',fold=.05); m.ball((.95,.32,-.35),(.33,.14,.33),'#e8a93a',n=10,m=5,bump=.4); return m
def boat():
    m=M(); n=9; vs=[];fs=[]
    for i in range(n):
        t=i/(n-1)*2-1; w=.62*(1-abs(t)**2.4); y=.5+.45*abs(t)**2.6; b=.02+.42*abs(t)**3
        vs+=[(-w-.02,y,t*2.3),(-w*.6,b,t*2.2),(w*.6,b,t*2.2),(w+.02,y,t*2.3)]
    for i in range(n-1):
        for j in range(3): a=i*4+j; fs+=[(a,a+1,a+5,a+4),(a+4,a+5,a+1,a)]
    m.add(vs,fs,WOOD,colf=lambda p:lin(RED) if p[1]>.5 else lin('#6b3f20'))
    for z in(-1,0,1): m.box((0,.42,z),(1.05,.06,.26),'#9c6a38',bev=.015)
    return m
def ghat():
    m=M()
    for i in range(7): m.box((0,.35-i*.2,i*.62),(9-(i%2)*.0,.4,.66),mix(lin('#d3ad78'),lin('#8f7350'),i/6),bev=.04)
    for s in(-1,1): m.box((s*4.8,.35,1.0),(.8,1.1,2.4),'#c79c66',bev=.08); m.loft([(s*4.8,.9,1.0,.4,.4),(s*4.8,1.15,1.0,.28,.28),(s*4.8,1.6,1.0,.05,.05)],10,'#d9b680')
    return m
def well():
    m=M(); m.loft([(0,0,0,1.0,1.0),(0,.72,0,.95,.95)],18,'#b8935f',cap=False,colf=lambda p:mix(lin('#a07c50'),lin('#d3ad78'),R.random())); m.loft([(0,0,0,.72,.72),(0,.72,0,.72,.72)],18,'#4a3a2a',cap=False); m.ring((0,.72,0),.85,.14,'#d9b680',MATTE,n=20,sy=.7)
    m.f+= []; m.box((0,.12,0),(1.2,.04,1.2),'#1f4a5a',bev=.01)
    for s in(-1,1): m.tube([(s*.9,.5,0),(s*.8,2.1,0)],.06,8,WOOD)
    m.tube([(-.95,2.05,0),(.95,2.05,0)],.05,8,DWOOD); m.ring((0,1.98,0),.14,.035,WOOD,MATTE,axis='x',n=12); m.tube([(0,1.85,.1),(0,1.0,.1)],.012,5,'#d8b071'); m.loft([(0,.8,.1,.1,.1),(0,1.0,.1,.15,.15)],10,BRONZE,METAL); return m
def cow_(legs=True):
    m=M(); C=lin('#efe6d6'); D=lin('#cdbca4'); f=smooth(lambda p:mix(D,C,min(1,max(0,(p[1]-.6)*2))))
    m.tube([(0,1.0,-.85),(0,1.05,-.7),(0,1.05,-.3),(0,1.02,.2),(0,1.08,.6),(0,1.15,.78)],[.14,.3,.36,.37,.32,.17],12,'#efe6d6',colf=f); m.ball((0,1.42,.48),(.16,.19,.22),'#e2d6c2',n=10,m=7)
    m.tube([(0,1.12,.68),(0,1.32,.98),(0,1.42,1.12)],[.23,.17,.14],10,'#efe6d6',colf=f); m.tube([(0,1.44,1.05),(0,1.4,1.28),(0,1.26,1.5)],[.15,.135,.09],10,'#efe6d6',colf=f); m.ball((0,1.245,1.52),(.08,.06,.05),'#4a3028',n=8,m=5)
    for s in(-1,1):
        m.tube([(s*.09,1.54,1.08),(s*.2,1.7,1.05),(s*.17,1.92,1.1)],[.035,.026,.006],7,'#c8553a'); m.ball((s*.23,1.45,1.02),(.13,.045,.055),'#d6c2a8',n=8,m=5); m.ball((s*.115,1.44,1.24),.024,'#1a0f0a',n=6,m=5)
        for z in(-.62,.52) if legs else(): m.loft([(s*.19,.95,z,.12,.15),(s*.19,.55,z,.07,.08),(s*.19,.12,z+.02,.052,.056),(s*.19,.0,z+.02,.07,.075)],9,'#e2d6c2',colf=lambda p:lin('#3a281e') if p[1]<.1 else C)
    m.tube([(0,1.18,-.88),(0,.95,-1.02),(0,.55,-1.0)],[.035,.024,.02],6,'#d6c2a8'); m.ball((0,.48,-1.0),(.05,.12,.05),'#33231a',n=7,m=5); m.ring((0,1.22,.84),.215,.025,'#f08c1e',MATTE,axis='z',n=14); return m
def cow(): return cow_()
def lotus():
    m=M()
    for x,z,r in((0,0,.55),(.8,.3,.42),(-.5,.7,.48),(.25,-.75,.38)):
        n=12; vs=[(x,.03,z)]+[(x+math.sin(2*math.pi*(i+.4)/(n+.6))*r,.045,z+math.cos(2*math.pi*(i+.4)/(n+.6))*r) for i in range(n)]; m.add(vs,[(0,i+1,i+2) for i in range(n-1)],mix(lin('#2f7a3a'),lin('#5fae4a'),R.random()))
    for x,z in((.2,.15),(-.55,.75)):
        for k,(n,t,l) in enumerate(((8,.9,.24),(6,.45,.22))):
            for i in range(n): a=2*math.pi*(i+k*.5)/n; m.ball((x+math.sin(a)*.12*(1+t*.3),.13+.05*k,z+math.cos(a)*.12*(1+t*.3)),(.055,.13,.055),'#f27aa8' if k==0 else '#ffc2d6',n=6,m=5)
        m.ball((x,.16,z),(.05,.05,.05),'#ffd34a',n=7,m=5)
    return m
def banyanpost():
    m=M(); m.loft([(0,0,0,2.6,2.6),(0,.5,0,2.5,2.5)],22,'#c08a55',colf=lambda p:lin('#d9a66c') if p[1]>.4 else lin('#b5442a')); m.ring((0,.49,0),2.5,.07,WHITE,MATTE,n=26); return m
def hay():
    m=M(); m.loft([(0,0,0,.95,.95),(0,.5,0,1.1,1.1),(0,1.2,0,.75,.75),(0,1.75,0,.12,.12)],16,THATCH,colf=lambda p:mix(lin('#b8862f'),lin('#f0ca6c'),R.random()),fold=.04); return m
for n,f in dict(post=post,dummy=dummy,target=target,rack=rack,torch=torch,kund=kund,pots=pots,boat=boat,ghat=ghat,well=well,cow=cow,lotus=lotus,chabutra=banyanpost,hay=hay).items(): reg(n,f(),aodist=.7)
# ---------- nature ----------
def rock(seed,s=(1,.75,.85)):
    m=M(); m.ball((0,.25*s[1],0),s,STONE,n=11,m=8,bump=.75,seed=seed,colf=lambda p:mix(lin('#6f5f55'),lin('#b9a48a'),max(0,min(1,p[1]/s[1]))) if p[1]<s[1]*.95 else lin('#8f9a55')); return m
for i in range(3): reg(f'rock{i}',rock(i*3.1+1,((1,.75,.85),(.7,1.0,.7),(1.3,.55,.9))[i]),angle=24)
def leaves(m,blobs,n,size,dark,light,seed=0,droop=0):
    """Canopy: dark inner masses under a shell of leaf cards that borrow the mass normals, so light rolls over the whole crown."""
    r=random.Random(seed); D,L=lin(dark),lin(light); ylo=min(b[1]-b[4] for b in blobs); yhi=max(b[1]+b[4] for b in blobs)
    cx=sum(b[0] for b in blobs)/len(blobs); cz=sum(b[2] for b in blobs)/len(blobs); cy=ylo+(yhi-ylo)*.3
    for b in blobs: m.ball(b[:3],(b[3]*.9,b[4]*.9,b[3]*.9),D,n=11,m=7,bump=.35,seed=b[0],colf=smooth(lambda p:mix(mix(D,(0,0,0),.25),mix(D,L,.4),max(0,min(1,(p[1]-ylo)/(yhi-ylo))))))
    area=[b[3]**2 for b in blobs]; T=sum(area)
    for b,a in zip(blobs,area):
        for _ in range(int(n*1.55*a/T)):
            while True:
                d=Vector((r.uniform(-1,1),r.uniform(-.75,1),r.uniform(-1,1)))
                if .2<d.length<1: d.normalize(); break
            p=Vector((b[0]+d.x*b[3],b[1]+d.y*b[4],b[2]+d.z*b[3]))*1
            if any(o is not b and ((p.x-o[0])/o[3])**2+((p.y-o[1])/o[4])**2+((p.z-o[2])/o[3])**2<.72 for o in blobs): continue
            p+=d*r.uniform(-.06,.12); t=Vector((r.uniform(-1,1),r.uniform(-1,.3)-droop,r.uniform(-1,1))); t=(t-d*t.dot(d)*.75).normalized(); u=t.cross(d).normalized(); s=size*r.uniform(.7,1.25)
            q=[p,p+t*s*.5+u*s*.3+d*s*.12,p+t*s,p+t*s*.5-u*s*.3+d*s*.12]; k=(p.y-ylo)/(yhi-ylo); sun=.5+.5*d.y
            col=mix(D,L,max(0,min(1,.12+.5*k*sun+.45*sun*r.uniform(.3,1)))); i0=m.add(q,[(0,1,2,3)],col)
            nrm=(d*.6+(p-Vector((cx,cy,cz))).normalized()*.6+Vector((0,.25,0))).normalized()
            for i in range(4): m.n[i0+i]=nrm
def trunk(m,h,r,col='#6b4a2f',bend=.3,n=9,seed=0):
    P=[(math.sin(seed+t*2)*bend*t,h*t,math.cos(seed*1.7+t*2)*bend*t) for t in [0,.08,.25,.5,.75,1]]; m.tube(P,[r*1.7,r*1.15,r*.95,r*.82,r*.7,r*.5],n,col,colf=lambda p:mix(lin('#4a3020'),lin(col),R.uniform(.3,1))); return P[-1]
def mango(seed):
    m=M(); t=trunk(m,2.6,.2,seed=seed); r=random.Random(seed); B=[(t[0],3.5,t[2],1.45,1.2)]
    for i in range(5): a=i*1.257+seed; B.append((t[0]+math.sin(a)*1.25,3.1+r.uniform(-.2,.7),t[2]+math.cos(a)*1.25,r.uniform(.85,1.15),r.uniform(.7,.95)))
    for b in B[1:4]: m.tube([(t[0]*.7,1.8,t[2]*.7),(b[0]*.6,2.5,b[2]*.6),(b[0],b[1],b[2])],[.12,.09,.05],6,'#5b3d26')
    leaves(m,B,620,.42,'#28591f','#a9c93f',seed); return m
def neem(seed):
    m=M(); t=trunk(m,3.4,.17,'#7a5a3c',.5,seed=seed); r=random.Random(seed); B=[(t[0],4.6,t[2],1.2,1.35)]
    for i in range(4): a=i*1.57+seed; B.append((t[0]+math.sin(a)*.95,3.9+r.uniform(-.2,.9),t[2]+math.cos(a)*.95,.85,.95))
    leaves(m,B,560,.38,'#1f5230','#7fbf4a',seed,.3); return m
def palash(seed): # flame of the forest
    m=M(); t=trunk(m,2.7,.17,'#6a5040',.6,seed=seed); r=random.Random(seed); B=[(t[0],3.6,t[2],1.05,.85)]
    for i in range(4): a=i*1.57+seed; B.append((t[0]+math.sin(a)*1.05,3.2+r.uniform(-.1,.7),t[2]+math.cos(a)*1.05,.78,.6)); m.tube([(t[0]*.7,1.9,t[2]*.7),B[-1][:3]],[.1,.05],6,'#5b3d26')
    leaves(m,B,560,.36,'#b3260f','#ff9a2e',seed); return m
reg('mango0',mango(1),angle=60,ao=.35,rays=12); reg('mango1',mango(4),angle=60,ao=.35,rays=12); reg('neem',neem(2),angle=60,ao=.35,rays=12); reg('palash',palash(3),angle=60,ao=.3,rays=12)
def banyan():
    m=M(); r=random.Random(5); C='#7a5a40'
    m.tube([(0,0,0),(0,.4,0),(.05,1.4,0),(0,2.8,.1),(0,3.6,0)],[1.15,.8,.62,.6,.5],14,C,colf=lambda p:mix(lin('#4a3020'),lin('#94714f'),R.uniform(.2,1)))
    for i in range(9): a=i*.7; m.tube([(math.sin(a)*1.5,0,math.cos(a)*1.5),(math.sin(a)*.75,.35,math.cos(a)*.75),(math.sin(a)*.45,1.6,math.cos(a)*.45)],[.12,.22,.2],7,C)
    B=[(0,5.6,0,2.6,1.6)]
    for i in range(8):
        a=i*.785+.2; d=r.uniform(2.7,3.5); y=r.uniform(4.3,5.2); B.append((math.sin(a)*d,y,math.cos(a)*d,r.uniform(1.4,1.8),r.uniform(1.0,1.25))); m.tube([(0,2.8,0),(math.sin(a)*d*.5,3.9,math.cos(a)*d*.5),(math.sin(a)*d,y,math.cos(a)*d)],[.34,.22,.12],7,C)
    for i in range(16): # aerial roots
        a=r.uniform(0,6.28); d=r.uniform(1.5,3.6); x,z=math.sin(a)*d,math.cos(a)*d; m.tube([(x,4.2,z),(x+r.uniform(-.1,.1),2.4,z),(x+r.uniform(-.15,.15),r.choice([0,.9,1.5]),z)],[.05,.04,.03],5,'#8a6a4a')
    leaves(m,B,1900,.5,'#22501f','#9cc244',5); return m
reg('banyan',banyan(),angle=60,ao=.35,rays=12)
def palm(seed):
    m=M(); r=random.Random(seed); h=5.6; P=[(.9*(t**2),h*t,.25*t*math.sin(seed)) for t in [i/12 for i in range(13)]]
    m.tube(P,[.2-.09*i/12+(.018 if i%2 else 0) for i in range(13)],9,'#8f7350',colf=lambda p:mix(lin('#5f4a34'),lin('#a88a62'),.5+.5*math.sin(p[1]*14))); T=Vector(P[-1])
    for i in range(6): a=i*1.05; m.ball(T+Vector((math.sin(a)*.2,-.15,math.cos(a)*.2)),.13,'#7a8a2a' if i%2 else '#a8702a',n=7,m=5)
    for i in range(15):
        a=i*2*math.pi/15+r.uniform(-.1,.1); up=(.75,.35,.05)[i%3]; L=r.uniform(2.1,2.6); d=Vector((math.sin(a),0,math.cos(a))); s=d.cross(Vector((0,1,0))); pts=[]
        for j in range(8): t=j/7; pts.append(T+d*(L*t)+Vector((0,up*L*t*.9-1.25*t*t*L*.55,0)))
        for j in range(7):
            w0,w1=[.34*math.sin(math.pi*min(1,(q/7)*.86+.12)) for q in(j,j+1)]; c=mix(lin('#2f6a24'),lin('#b3cc48'),(j/7)*.6+.4*r.random())
            for sg in(-1,1):
                a0,a1=pts[j],pts[j+1]; e0,e1=a0+s*sg*w0+Vector((0,-w0*.45,0))+d*.1,a1+s*sg*w1*.72+Vector((0,-w1*.45,0))+d*.02; i0=m.add([a0,a1,e1,e0],[(0,1,2,3)],c)
                for k in range(4): m.n[i0+k]=(Vector((0,1,0))+s*sg*.45+d*.3).normalized()
    return m
reg('palm0',palm(1),angle=60,ao=.3,rays=12); reg('palm1',palm(2.4),angle=60,ao=.3,rays=12)
def bush(seed,dark,light):
    m=M(); r=random.Random(seed); B=[(0,.42,0,.62,.5),(.5,.32,.15,.42,.36),(-.42,.32,.22,.45,.36),(.05,.32,-.42,.42,.36)]; leaves(m,B,240,.26,dark,light,seed); return m
reg('bush0',bush(1,'#2a5a22','#9cc244'),angle=60,ao=.3,rays=10); reg('bush1',bush(2,'#3a5a22','#d9c24a'),angle=60,ao=.3,rays=10)
# ---------- Stage 2: tiered weapons ----------
def tier(f,k,s,a):
    """Same weapon, richer metal: k scales it, s replaces the steel, a adds ornament."""
    global STEEL,BRONZE,GOLD
    o=(STEEL,BRONZE,GOLD); STEEL,BRONZE=s,s; m=f(); STEEL,BRONZE,GOLD=o; q=M(); q.join(m,sc=k); a(q); return q
def g_sword(q):
    q.ball((0,.115,.03),(.026,.03,.016),'#e01b2a',n=8,m=5)
    for y in(.36,.46,.56): q.box((0,y,0),(.05,.014,.03),GOLD,METAL,bev=.003)
def g_mace(q):
    for i in range(8): a=i*math.pi/4+.39; q.ball((math.sin(a)*.17,.74,math.cos(a)*.17),(.035,.05,.035),GOLD,METAL,n=7,m=5)
    q.ball((0,.98,0),(.035,.06,.035),'#e01b2a',n=8,m=5)
def g_spear(q):
    for s in(-1,1): q.box((s*.075,1.16,0),(.09,.03,.018),GOLD,METAL,bev=.004,rz=s*.7)
    for y in(.1,.4,.7): q.ring((0,y,0),.022,.008,GOLD,n=9)
def g_bow(q):
    for t in(-.86,-.45,.45,.86): q.ring((0,t*.76,.02-.24*t*t),.026,.011,GOLD,n=10,m=5)
    for s in(-1,1): q.loft([(0,s*.78,-.2,.018,.018),(0,s*.86,-.15,.004,.004)],8,GOLD,METAL)
for n,f,g in(('sword',sword,g_sword),('mace',mace,g_mace),('spear',spear,g_spear),('bow',bow,g_bow)):
    reg(n+'2',tier(f,1.05,'#dfe7ee',lambda q:None),ao=.3,ground=False,aodist=.15,angle=35); reg(n+'3',tier(f,1.1,'#f2dca0' if n!='bow' else STEEL,g),ao=.3,ground=False,aodist=.15,angle=35)
# ---------- tools people carry ----------
def hoe():
    m=M(); m.loft([(0,-.35,0,.02,.02),(0,.75,0,.018,.018)],7,WOOD); m.box((0,.74,.12),(.17,.03,.26),STEEL,METAL,bev=.008,rx=.35); return m
def hammer():
    m=M(); m.loft([(0,-.1,0,.02,.02),(0,.36,0,.018,.018)],7,WOOD); m.box((0,.38,0),(.09,.09,.22),'#5a5f66',METAL,bev=.015); return m
def broom():
    m=M(); m.loft([(0,-.2,0,.016,.016),(0,.6,0,.016,.016)],6,WOOD); m.loft([(0,.55,0,.04,.04),(0,.75,0,.07,.05),(0,1.05,0,.13,.07)],9,THATCH,fold=.08); return m
def pot1():
    m=M(); m.loft([(0,0,0,.09,.09),(0,.1,0,.18,.18),(0,.22,0,.175,.175),(0,.31,0,.08,.08),(0,.35,0,.115,.115),(0,.355,0,.07,.07)],14,'#c96a38'); m.ring((0,.19,0),.178,.01,WHITE,MATTE,n=14); return m
def basket():
    m=M(); m.loft([(0,0,0,.15,.15),(0,.17,0,.23,.23),(0,.19,0,.2,.2)],12,'#c99a45',fold=.05); m.ball((0,.17,0),(.18,.09,.18),'#ffab2e',n=9,m=5,bump=.5); return m
def lamp():
    m=M(); m.tube([(0,-.25,0),(0,.02,0)],.012,5,DWOOD); m.loft([(0,-.42,0,.05,.05),(0,-.36,0,.09,.09),(0,-.28,0,.07,.07),(0,-.25,0,.02,.02)],9,BRONZE,METAL); m.ball((0,-.33,0),(.075,.055,.075),'#ffb347',GLOW,n=8,m=5); return m
def ladle():
    m=M(); m.loft([(0,-.1,0,.014,.014),(0,.5,0,.013,.013)],6,WOOD); m.ball((0,.52,0),(.05,.05,.03),WOOD,n=8,m=5); return m
for n,f in dict(hoe=hoe,hammer=hammer,broom=broom,pot1=pot1,basket=basket,lamp=lamp,ladle=ladle).items(): reg(n,f(),ao=.35,ground=False,aodist=.2,angle=38)
# ---------- houses you can walk into (door faces +z) ----------
HW,HD,HH,TW=6.6,5.2,2.25,.3
def house():
    m=M(); hx,hz=HW/2,HD/2; m.box((0,.02,0),(HW+.9,.05,HD+1.5),'#b98050',bev=.01); m.box((0,.035,0),(HW-.5,.05,HD-.5),'#c99762',bev=.01)
    for i in range(6): a=i*math.pi/3; m.box((math.sin(a)*.62,.062,.35+math.cos(a)*.62),(.13,.006,.42),WHITE,bev=.002,ry=a)
    m.ring((0,.058,.35),1.02,.02,WHITE,MATTE,n=26,sy=.3); m.ball((0,.055,.35),(.17,.015,.17),RED,n=12,m=4)
    W=lambda p:lin('#b5442a') if p[1]<.6 else mix(lin('#cf9157'),lin('#e8b87c'),min(1,p[1]/2))
    def wall(cx,cz,w,d):
        m.box((cx,HH/2,cz),(w,HH,d),MUD,bev=.05,colf=W); m.box((cx,.63,cz),(w+.03,.055,d+.03),WHITE,bev=.01); m.box((cx,HH-.04,cz),(w+.04,.1,d+.04),WOOD,bev=.02)
    wall(0,-hz+TW/2,HW,TW); wall(-hx+TW/2,0,TW,HD-.1); wall(hx-TW/2,0,TW,HD-.1); D=.9; L=hx-D
    for s in(-1,1):
        wall(s*(D+L/2),hz-TW/2,L,TW); m.box((s*(D+.02),1.0,hz-TW/2),(.12,2.0,TW+.12),DWOOD,bev=.02); x=s*(D+L/2+.1)
        m.box((x,1.4,hz-.02),(.8,.7,.1),DWOOD,bev=.03); m.box((x,1.4,hz+.015),(.6,.5,.06),'#ff9d38',GLOW,bev=.01)
        for i in(-1,0,1): m.box((x+i*.17,1.4,hz+.06),(.035,.56,.03),WOOD,bev=.005)
        alpana(m,s*(hx+.02),1.4,.9,s*math.pi/2,1.2); alpana(m,s*(hx+.02),1.4,-1.1,s*math.pi/2,1.2)
        m.tube([(s*(hx+.2),.03,hz+.62),(s*(hx+.2),2.2,hz+.62)],[.1,.08],8,WOOD); m.ring((s*(hx+.2),1.95,hz+.62),.1,.03,GOLD,MATTE,n=10); m.ring((s*(hx+.2),.5,hz+.62),.105,.03,RED,MATTE,n=10)
    m.box((0,2.08,hz-TW/2),(2*D+.3,.26,TW+.1),DWOOD,bev=.03)
    for i in range(9): m.box((-.72+i*.18,1.9,hz+.05),(.12,.19,.015),'#e8a02a' if i%2 else '#5d8a2c',bev=.003,rz=.78)
    # inside wall shelf with pots and a niche lamp
    m.box((0,1.45,-hz+TW+.16),(2.6,.06,.32),WOOD,bev=.01)
    for i,(x,c) in enumerate(((-1.0,'#b5532c'),(-.5,'#d07b45'),(.05,BRONZE),(.55,'#a3441f'),(1.0,'#c96a38'))): m.loft([(x,1.48,-hz+.46,.07,.07),(x,1.56,-hz+.46,.13,.13),(x,1.66,-hz+.46,.12,.12),(x,1.72,-hz+.46,.06,.06),(x,1.75,-hz+.46,.08,.08)],10,c,METAL if c==BRONZE else MATTE)
    for s in(-1,1): m.box((s*(hx-TW-.02),1.35,-.6),(.05,.42,.34),'#7a3a20',bev=.02); m.ball((s*(hx-TW-.06),1.25,-.6),(.05,.06,.05),'#ffb347',GLOW,n=7,m=5)
    return m
def houseroof():
    m=M(); hx,hz=HW/2,HD/2; m.box((0,HH+.06,hz+.62),(HW+.9,.13,.16),WOOD,bev=.02)
    for x in(-2.2,0,2.2): m.box((x,HH+.03,0),(.14,.12,HD+1.1),DWOOD,bev=.02)
    thatch(m,hx+.05,hz+.3,HH-.02,4.45,.7,HW*.24); return m
def bed():
    m=M(); 
    for x in(-.5,.5):
        for z in(-1.0,1.0): m.loft([(x,0,z,.05,.05),(x,.5,z,.06,.06),(x,.55,z,.03,.03)],8,DWOOD)
        m.tube([(x,.4,-1.0),(x,.4,1.0)],.045,7,WOOD)
    for z in(-1,1): m.tube([(-.5,.4,z),(.5,.4,z)],.045,7,WOOD)
    m.box((0,.42,0),(.94,.05,1.94),'#e2c48c',bev=.02); m.box((0,.48,.25),(.98,.09,1.4),'#b3321f',bev=.04); m.box((0,.53,-.3),(.99,.03,.12),GOLD,bev=.01); m.box((0,.53,.86),(.99,.03,.08),GOLD,bev=.01); m.box((0,.52,-.76),(.62,.13,.3),WHITE,bev=.06); return m
def chest():
    m=M(); m.box((0,.26,0),(.95,.5,.55),'#8c4a24',bev=.03); m.box((0,.56,0),(1.0,.14,.6),'#a85a2c',bev=.05)
    for x in(-.32,.32): m.box((x,.32,0),(.08,.62,.63),BRONZE,METAL,bev=.01)
    m.box((0,.42,.29),(.14,.16,.05),GOLD,METAL,bev=.02); return m
def hearth():
    m=M(); m.loft([(0,0,0,.42,.42),(0,.26,0,.36,.36)],12,'#8f4a2c',cap=False); m.loft([(0,.02,0,.33,.33),(0,.05,0,.3,.3)],10,'#2a1510'); m.ball((0,.12,0),(.22,.12,.22),'#ff7a1e',GLOW,n=8,m=5)
    m.loft([(0,.28,0,.16,.16),(0,.38,0,.3,.3),(0,.55,0,.28,.28),(0,.64,0,.17,.17),(0,.7,0,.22,.22)],14,'#3a2018'); m.ball((.55,.13,.2),(.16,.13,.16),'#c96a38',n=10,m=6); m.box((-.6,.08,.1),(.5,.16,.16),WOOD,bev=.04,ry=.5); return m
def goods():
    m=M()
    for x,z,s,c in((0,0,1,'#d8b878'),(.62,.1,.9,'#c9a05c'),(.28,-.5,.95,'#e2c890')): m.loft([(x,0,z,.27*s,.25*s),(x,.2*s,z,.34*s,.31*s),(x,.5*s,z,.27*s,.25*s),(x,.6*s,z,.09*s,.09*s),(x,.7*s,z,.15*s,.14*s)],10,c,fold=.03); m.ring((x,.61*s,z),.1*s,.02,RED,MATTE,n=10)
    m.box((-.65,.22,-.25),(.55,.44,.5),'#9c6a38',bev=.03); m.box((-.65,.45,-.25),(.6,.05,.55),WOOD,bev=.01); return m
# ---------- bazaar ----------
def stall(cloth,trim,kind):
    m=M()
    for x in(-1.35,1.35):
        for z,h in((-.8,2.5),(.85,2.1)): m.tube([(x,0,z),(x,h,z)],[.065,.05],7,WOOD)
    m.box((0,.72,.35),(2.8,.1,1.0),'#9c6a38',bev=.02); m.box((0,.36,.82),(2.7,.62,.06),cloth,bev=.01,colf=lambda p:lin(trim) if abs((p[0]*2)%1-.5)<.16 else lin(cloth)); 
    for x in(-1.25,1.25): m.box((x,.36,.35),(.08,.7,.9),WOOD,bev=.01)
    n=12; vs=[];fs=[]
    for j in range(5):
        t=j/4
        for i in range(n+1): vs.append((-1.62+3.24*i/n,2.62-.55*t-.12*math.sin(math.pi*t)+(-.09 if j==4 and i%2 else 0),-1.0+2.2*t))
    for j in range(4):
        for i in range(n): a=j*(n+1)+i; fs+=[(a,a+n+1,a+n+2,a+1),(a+1,a+n+2,a+n+1,a)]
    m.add(vs,fs,cloth,colf=lambda p:lin(cloth) if int((p[0]+1.62)/.54)%2 else lin(trim)); r=random.Random(4)
    def heap(x,z,c,rad=.075,k=11):
        m.loft([(x,.77,z,.2,.2),(x,.86,z,.27,.27),(x,.87,z,.24,.24)],10,'#b98a3c',fold=.04)
        for i in range(k): a=i*2.4; q=.03+.17*math.sqrt(i/k); m.ball((x+math.sin(a)*q,.98-q*.5+r.uniform(0,.03),z+math.cos(a)*q),rad,c,n=6,m=5)
    if kind=='fruit': heap(-.95,.4,'#ffa51f'); heap(-.32,.4,'#d8341f',.065,13); heap(.32,.4,'#8fbf2f',.07); heap(.95,.4,'#ffd02e',.06,14)
    if kind=='cloth':
        for i,c in enumerate(('#d62b5a','#2f6fa8','#ffb02e','#2f8a5c','#8a3aa8','#e0701f')): x=-1.1+i*.44; m.tube([(x,.86,-.05),(x,.86,.75)],.1,9,c); m.tube([(x,.86,-.06),(x,.86,.76)],.035,6,WHITE)
        for i,c in enumerate(('#c4261a','#f0ad2c','#2f6fa8')): m.box((-.9+i*.9,1.75,-.82),(.62,1.1,.03),c,bev=.005,colf=lambda p,c=c:lin(GOLD) if p[1]<1.32 else lin(c))
    if kind=='grain':
        for i,c in enumerate(('#e8c86a','#f3ead2','#c98a3a','#7a4a26')): x=-.98+i*.65; m.loft([(x,.77,.4,.22,.22),(x,.98,.4,.28,.28),(x,1.0,.4,.24,.24)],10,'#cbb07a',fold=.03); m.loft([(x,.98,.4,.24,.24),(x,1.14,.4,.02,.02)],10,c)
    if kind=='pot':
        for i in range(5): x=-1.05+i*.52; k=.8+.3*(i%2); m.loft([(x,.77,.4,.09*k,.09*k),(x,.87,.4,.19*k,.19*k),(x,1.0,.4,.18*k,.18*k),(x,1.08,.4,.08*k,.08*k),(x,1.12,.4,.12*k,.12*k)],12,('#b5532c','#d07b45','#8f3a1c')[i%3]); m.ring((x,.97,.4),.185*k,.01,WHITE,MATTE,n=12)
    m.box((1.0,1.62,.9),(.03,.3,.03),WOOD); m.ball((1.0,1.42,.9),(.09,.11,.09),'#ffb347',GLOW,n=8,m=6); return m
# ---------- smithy ----------
def smithy():
    m=M(); m.box((0,.03,0),(7.2,.06,5.4),'#8f6a4a',bev=.01)
    m.box((0,1.0,-2.45),(7.0,2.0,.3),MUD,bev=.05,colf=lambda p:lin('#7a3a24') if p[1]<.6 else lin('#c08a58')); m.box((-3.35,1.0,-.6),(.3,2.0,3.6),MUD,bev=.05,colf=lambda p:lin('#7a3a24') if p[1]<.6 else lin('#c08a58'))
    for x in(-3.3,3.3):
        for z in(-2.4,2.4): m.box((x,1.25,z),(.24,2.5,.24),DWOOD,bev=.03); m.box((x,.2,z),(.4,.4,.4),STONE,bev=.05)
    m.box((-1.7,.45,-1.6),(1.7,.9,1.2),'#7d5a48',bev=.06); m.box((-1.7,.92,-1.6),(1.25,.08,.8),'#1f1210',bev=.02); m.ball((-1.7,.95,-1.6),(.5,.12,.32),'#ff6a14',GLOW,n=10,m=5); m.loft([(-1.7,1.5,-1.9,.75,.5),(-1.7,2.1,-2.0,.3,.25),(-1.7,3.4,-2.05,.24,.2)],10,'#6b4a3a')
    m.tube([(-3.0,.6,-1.5),(-2.75,.62,-1.5),(-2.5,.65,-1.55)],[.32,.24,.05],10,'#5a3018')     # bellows
    m.loft([(.4,0,-.2,.3,.3),(.4,.55,-.2,.26,.26)],10,WOOD); m.box((.4,.68,-.2),(.72,.2,.3),'#4c5259',METAL,bev=.03); m.loft([(.76,.72,-.2,.02,.02),(.7,.72,-.2,.09,.1)],8,'#4c5259',METAL)  # anvil
    m.loft([(1.9,0,-1.2,.36,.36),(1.9,.6,-1.2,.42,.42)],12,WOOD,cap=False); m.ball((1.9,.5,-1.2),(.38,.04,.38),'#1f4a5a',n=12,m=4); 
    for y in(1.0,1.6): m.box((1.1,y,-2.26),(3.4,.07,.08),WOOD,bev=.01)
    m.join(sword(),(0,1.55,-2.18),rz=math.pi); m.join(sword(),(.45,1.55,-2.18),rz=math.pi); m.join(mace(),(1.0,1.0,-2.15)); m.join(spear(),(1.6,1.2,-2.18)); m.join(shield(),(2.25,1.3,-2.2)); 
    for i in range(5): m.box((2.6,.08+i*.09,.9+.03*(i%2)),(.7,.08,.16),'#6d737b',METAL,bev=.01); 
    return m
def smithyroof():
    m=M(); thatch(m,3.5,2.7,2.45,4.3,.55,1.7); return m
def kiln():
    m=M(); m.loft([(0,0,0,1.0,1.0),(0,.6,0,.98,.98),(0,1.1,0,.75,.75),(0,1.45,0,.32,.32),(0,1.75,0,.3,.3)],16,'#b5623a',colf=lambda p:mix(lin('#8a3f22'),lin('#d08a58'),min(1,p[1]/1.4))); m.box((0,.35,.93),(.6,.62,.16),'#2a120c',bev=.06); m.ball((0,.22,.95),(.22,.15,.1),'#ff7a1e',GLOW,n=8,m=5)
    m.loft([(1.6,0,.6,.1,.1),(1.6,.35,.6,.1,.1)],8,WOOD); m.loft([(1.6,.35,.6,.42,.42),(1.6,.43,.6,.42,.42)],18,'#7a5236'); m.loft([(1.6,.43,.6,.12,.12),(1.6,.55,.6,.2,.2),(1.6,.72,.6,.12,.12),(1.6,.76,.6,.16,.16)],12,'#a8583a'); return m
def fence():   # 2 m run along x
    m=M(); 
    for x in(-1,0): m.loft([(x,0,0,.075,.075),(x,1.05,0,.06,.06),(x,1.12,0,.02,.02)],7,DWOOD)
    for y,k in((.42,.03),(.82,-.02)): m.tube([(-1.1,y+k,.05),(0,y-k,.06),(1.05,y+k,.05)],.045,6,WOOD)
    return m
def trough():
    m=M(); m.box((0,.25,0),(1.9,.5,.7),'#8f7350',bev=.05); m.box((0,.48,0),(1.6,.06,.44),'#3f8a94',bev=.01); return m
def shrine():
    m=M(); m.box((0,.12,0),(2.4,.24,2.4),'#a98457',bev=.04); m.box((0,.33,0),(1.9,.22,1.9),'#cfab78',bev=.04)
    m.box((0,1.0,-.1),(1.2,1.2,1.1),'#d6b382',bev=.05); m.box((0,.95,.44),(.62,.9,.12),'#4a1a12',bev=.04); m.ball((0,.75,.42),(.17,.25,.12),'#e0701f',n=10,m=7); m.ball((0,.98,.44),(.1,.12,.08),GOLD,METAL,n=8,m=6)
    for i in range(5): s=1.35-i*.24; m.box((0,1.7+i*.2,-.1),(s,.21,s*.95),mix(lin('#c4552c'),lin('#f0b85a'),i/4),bev=.04)
    m.loft([(0,2.65,-.1,.2,.2),(0,2.78,-.1,.28,.28),(0,2.9,-.1,.1,.1),(0,3.1,-.1,.01,.01)],12,GOLD,METAL)
    for s in(-1,1): m.loft([(s*.75,.44,.75,.05,.05),(s*.75,.7,.75,.03,.03),(s*.75,.74,.75,.1,.1)],8,BRONZE,METAL); m.ball((s*.75,.8,.75),(.05,.08,.05),'#ffb347',GLOW,n=7,m=5)
    for i in range(9): t=i/8*2-1; m.ball((t*.58,1.48-.1*(1-t*t),.52),.05,'#ff9a1f' if i%2 else '#ffd02e',n=6,m=4)
    return m
# ---------- farm, camp, cart ----------
def crop(seed,a,b):
    m=M(); r=random.Random(seed)
    for i in range(9):
        x,z=r.uniform(-.28,.28),r.uniform(-.28,.28); h=r.uniform(.6,.85); lx,lz=r.uniform(-.12,.12),r.uniform(-.12,.12); d=Vector((r.uniform(-1,1),0,r.uniform(-1,1))).normalized()*.022
        i0=m.add([(x-d.x,0,z-d.z),(x+d.x,0,z+d.z),(x+lx,h,z+lz)],[(0,1,2)],a); i1=m.add([(x+lx*.85-d.x*2.2,h*.72,z+lz*.85-d.z*2.2),(x+lx*.85+d.x*2.2,h*.72,z+lz*.85+d.z*2.2),(x+lx*1.25,h*1.14,z+lz*1.25)],[(0,1,2)],b)
        for k in(i0,i1):
            for j in range(3): m.n[k+j]=Vector((lx,1,lz)).normalized()
    return m
def herb():
    m=M(); r=random.Random(3)
    for i in range(9):
        a=i*.7; L=.34+.1*(i%3); d=Vector((math.sin(a),0,math.cos(a))); s=d.cross(Vector((0,1,0))); p=[Vector((0,.02,0)),d*L*.5+Vector((0,.2,0))+s*.08,d*L+Vector((0,.16,0)),d*L*.5+Vector((0,.2,0))-s*.08]; i0=m.add(p,[(0,1,2,3)],mix(lin('#1f8a5a'),lin('#a6e06a'),r.random()))
        for k in range(4): m.n[i0+k]=(Vector((0,1,0))+d*.4).normalized()
    for x,z,h in((0,0,.55),(.1,.07,.44),(-.09,.06,.48)): m.tube([(x*.3,0,z*.3),(x,h,z)],.012,5,'#4a8a3a'); m.ball((x,h+.03,z),(.06,.075,.06),'#e86ad8',GLOW,n=7,m=5)
    return m
def tent(c):
    m=M(); w,l,h=1.5,1.9,2.0; n=8; vs=[];fs=[]
    for j in range(n+1):
        z=-l+2*l*j/n
        for x,y in((-w,0),(-w*.52,h*.44),(0,h),(w*.52,h*.44),(w,0)): vs.append((x,y-(.08 if j%2 and x else 0),z))
    for j in range(n):
        for i in range(4): a=j*5+i; fs+=[(a,a+1,a+6,a+5),(a+5,a+6,a+1,a)]
    m.add(vs,fs,c,colf=lambda p:lin(c) if int((p[2]+l)/.95)%2 else mix(lin(c),lin('#2a1a12'),.35)); m.add([(-w*.95,0,-l+.05),(0,h*.96,-l+.05),(w*.95,0,-l+.05)],[(0,1,2),(2,1,0)],mix(lin(c),lin('#1a0f0a'),.5)); 
    for z in(-l-.1,l+.1): m.tube([(0,0,z),(0,h+.35,z)],.05,6,DWOOD)
    m.tube([(0,h+.02,-l-.25),(0,h+.02,l+.25)],.045,6,WOOD); m.box((0,.05,.2),(1.7,.08,2.4),'#7a4a2c',bev=.02); return m
def campfire():
    m=M()
    for i in range(9): a=i*.7; m.ball((math.sin(a)*.62,.1,math.cos(a)*.62),(.17,.14,.17),'#8f8074',n=7,m=5,bump=.6,seed=i)
    for i in range(5): a=i*1.25; m.tube([(math.sin(a)*.5,.05,math.cos(a)*.5),(-math.sin(a)*.06,.5,-math.cos(a)*.06)],.055,6,'#3a1d10')
    m.ball((0,.12,0),(.34,.08,.34),'#ff7a1e',GLOW,n=8,m=4); return m
def cart():
    m=M(); m.box((0,.95,-.2),(1.5,.1,2.5),WOOD,bev=.02); wheel(m,(.98,.74,-.2),.72); wheel(m,(-.98,.74,-.2),.72); m.tube([(-1.05,.74,-.2),(1.05,.74,-.2)],.06,8,DWOOD)
    for s in(-1,1):
        m.box((s*.74,1.2,-.2),(.06,.45,2.4),'#9c6a38',bev=.01)
        for i in range(5): m.tube([(s*.74,.95,-1.3+i*.55),(s*.78,1.5,-1.3+i*.55)],.03,6,DWOOD)
    m.tube([(0,.92,1.0),(0,.95,2.0),(0,1.2,3.1)],[.06,.055,.05],8,WOOD); m.tube([(-1.0,1.22,3.0),(0,1.27,3.0),(1.0,1.22,3.0)],.05,8,DWOOD)
    for x,z,c in((-.32,-.9,'#d8b878'),(.32,-.85,'#c9a05c'),(0,-.3,'#e2c890'),(-.35,.3,'#c9a05c'),(.36,.25,'#d8b878')): m.loft([(x,1.0,z,.27,.25),(x,1.2,z,.33,.31),(x,1.48,z,.26,.24),(x,1.56,z,.09,.09),(x,1.64,z,.14,.14)],10,c,fold=.03); m.ring((x,1.57,z),.1,.02,RED,MATTE,n=9)
    m.box((0,1.7,-.7),(1.0,.18,.6),RED,bev=.05,colf=lambda p:lin(GOLD) if abs(p[0])>.4 else lin(RED)); m.tube([(.72,1.4,1.0),(.72,2.0,1.0)],.03,6,DWOOD); m.ball((.72,1.85,1.12),(.1,.13,.1),'#ffb347',GLOW,n=8,m=6); return m
def watch():
    m=M()
    for x in(-1,1):
        for z in(-1,1): m.tube([(x*1.25,0,z*1.25),(x*.95,4.3,z*.95)],[.12,.09],7,DWOOD)
    for y,k in((1.3,1.17),(2.6,1.07)):
        for s in(-1,1): m.tube([(-k,y,s*k),(k,y,s*k)],.05,6,WOOD); m.tube([(s*k,y,-k),(s*k,y,k)],.05,6,WOOD)
    m.box((0,3.0,0),(2.5,.14,2.5),WOOD,bev=.03)
    for s in(-1,1): m.box((s*1.15,3.45,0),(.07,.75,2.3),'#9c6a38',bev=.01); m.box((0,3.45,s*1.15),(2.3,.75,.07),'#9c6a38',bev=.01)
    thatch(m,1.0,1.0,4.2,5.4,.5,.25); 
    for i in range(9): m.box((0,.3+i*.32,1.42-.04*i),(.55,.05,.05),WOOD,bev=.01)
    for s in(-1,1): m.tube([(s*.28,0,1.47),(s*.28,3.1,1.1)],.04,6,DWOOD)
    return m
def scarecrow():
    m=M(); m.tube([(0,0,0),(0,1.9,0)],.05,7,DWOOD); m.tube([(-.75,1.4,0),(.75,1.4,0)],.045,7,DWOOD); m.loft([(0,.75,0,.32,.2),(0,1.1,0,.24,.17),(0,1.45,0,.28,.18),(0,1.55,0,.1,.1)],10,'#d6732a',fold=.06); m.ball((0,1.75,0),(.17,.19,.17),'#3a2018',n=10,m=7)
    for s in(-1,1): m.ball((s*.065,1.78,.15),(.035,.045,.03),WHITE,n=6,m=5); m.tube([(s*.3,1.4,0),(s*.7,1.38,0)],[.1,.12],7,'#d6732a')
    m.ring((0,1.86,0),.17,.05,'#b3261c',MATTE,n=12); return m
def cowparts():
    b=cow_(False); l=M(); l.loft([(0,0,0,.12,.15),(0,-.4,0,.07,.08),(0,-.83,.02,.052,.056),(0,-.95,.02,.07,.075)],9,'#e2d6c2',colf=lambda p:lin('#3a281e') if p[1]<-.85 else lin('#efe6d6')); return b,l
B_,L_=cowparts(); reg('cowbody',B_,aodist=.7); reg('cowleg',L_,ao=.2,ground=False,aodist=.3)
reg('house',house(),aodist=1.5); reg('houseroof',houseroof(),aodist=1.2,ground=False); reg('smithy',smithy(),aodist=1.2); reg('smithyroof',smithyroof(),aodist=1.2,ground=False)
for n,a in dict(stallfruit=('#e0701f','#fff0d0','fruit'),stallcloth=('#8a3aa8','#ffd467','cloth'),stallgrain=('#2f8a5c','#fff0d0','grain'),stallpot=('#2f6fa8','#fff0d0','pot')).items(): reg(n,stall(*a),aodist=.9)
for n,f in dict(bed=bed,chest=chest,hearth=hearth,goods=goods,kiln=kiln,fence=fence,trough=trough,shrine=shrine,campfire=campfire,cart=cart,watch=watch,scarecrow=scarecrow).items(): reg(n,f(),aodist=.8)
reg('tent',tent('#8a4a34'),aodist=.9); reg('crop',crop(1,'#7fae3a','#f0c84a'),angle=60,ao=0); reg('herb',herb(),angle=60,ao=.2,rays=10)
# ---------- the forest and the raiders' camp ----------
def stakes():  # three metres of sharpened wall, along x
    m=M(); r=random.Random(8)
    for i in range(9):
        x=-1.36+i*.34+r.uniform(-.03,.03); h=r.uniform(1.95,2.45); a=r.uniform(-.05,.05); w=r.uniform(.13,.17); c=mix(lin('#4a3120'),lin('#8a6240'),r.random()); m.loft([(x,0,0,w,w),(x+a*.8,h*.8,r.uniform(-.03,.03),w*.92,w*.92),(x+a,h,0,.02,.02)],7,'#6b4a2f',colf=lambda p,c=c,h=h:mix(c,lin('#c99f6c'),ss(h*.8,h,p[1])))
    for y in(.7,1.5): m.tube([(-1.52,y,.16),(0,y+.04,.18),(1.52,y,.16)],.055,6,'#3a2417')
    return m
def cage(door=False):  # 3.8 wide, 2.8 deep, open front towards +z
    m=M(); w,d,h=1.85,1.35,2.15
    if door:
        for i in range(6): m.tube([(.12+i*.27,.1,0),(.12+i*.27,1.95,0)],.04,6,'#7a5232')
        for y in(.16,1.05,1.9): m.box((.8,y,0),(1.62,.11,.1),'#5a3a22',bev=.02)
        m.box((1.5,1.05,.09),(.24,.26,.1),'#c9a04a',METAL,bev=.03); m.ring((1.5,1.22,.09),.075,.02,'#5a6472',METAL,n=10,axis='z'); return m
    for x in(-w,w):
        for z in(-d,d): m.box((x,h/2,z),(.17,h+.12,.17),DWOOD,bev=.03)
    for z in(-d,d): m.box((0,h,z),(w*2+.3,.15,.15),WOOD,bev=.02)
    for x in(-w,w): m.box((x,h,0),(.15,.15,d*2),WOOD,bev=.02); m.box((x,.12,0),(.13,.13,d*2),WOOD,bev=.02)
    m.box((0,.12,-d),(w*2,.13,.13),WOOD,bev=.02)
    for i in range(1,9): x=-w+i*w*2/9; m.tube([(x,.1,-d),(x,h,-d)],.042,6,'#7a5232')
    for s in(-1,1):
        for i in range(1,7): z=-d+i*d*2/7; m.tube([(s*w,.1,z),(s*w,h,z)],.042,6,'#7a5232')
        for i in range(3): x=s*(w-.27*(i+.6)); m.tube([(x,.1,d),(x,h,d)],.042,6,'#7a5232')
    for i in range(6): z=-d+(i+.5)*d*2/6; m.tube([(-w,h+.1,z),(w,h+.1,z)],.05,6,'#6b4a2f')
    m.box((0,.03,0),(w*2,.05,d*2),'#8f7a4c',bev=.02); return m
def gong():
    m=M()
    for s in(-1,1): m.tube([(s*.8,0,0),(s*.72,2.0,0)],[.09,.07],8,DWOOD); m.box((s*.8,.06,0),(.16,.12,.8),DWOOD,bev=.03)
    m.tube([(-.95,2.0,0),(.95,2.0,0)],.07,8,WOOD)
    for s in(-1,1): m.tube([(s*.25,2.0,0),(s*.25,1.72,0)],.018,5,'#c9a86c')
    m.loft([(0,0,0,.5,.5),(0,.05,0,.52,.52),(0,.09,0,.4,.4),(0,.15,0,.12,.12)],20,BRONZE,METAL); n=len(m.v); k=n-(4*20+2)
    for i in range(k,n): x,y,z=m.v[i]; m.v[i]=(x,1.25+z,y-.05)
    m.ring((0,1.25,0),.5,.03,GOLD,METAL,n=20,axis='z'); return m
def reed(seed,a,b):  # a clump of tall grass, taller than a crouching man
    m=M(); r=random.Random(seed)
    for i in range(17):
        x,z=r.uniform(-.5,.5),r.uniform(-.5,.5); h=r.uniform(1.0,1.55); lx,lz=x*.55+r.uniform(-.22,.22),z*.55+r.uniform(-.22,.22); d=Vector((r.uniform(-1,1),0,r.uniform(-1,1))).normalized()*.045; t=r.random(); lo=mix(lin('#3d5a24'),lin(a),.35+.3*t); up=mix(lin(a),lin(b),t)
        i0=m.add([(x-d.x,0,z-d.z),(x+d.x,0,z+d.z),(x+lx*.4+d.x*.8,h*.6,z+lz*.4+d.z*.8),(x+lx*.4-d.x*.8,h*.6,z+lz*.4-d.z*.8)],[(0,1,2,3)],lo); i1=m.add([(x+lx*.4-d.x*.8,h*.6,z+lz*.4-d.z*.8),(x+lx*.4+d.x*.8,h*.6,z+lz*.4+d.z*.8),(x+lx,h,z+lz)],[(0,1,2)],up)
        for j in range(4): m.n[i0+j]=Vector((lx,1.2,lz)).normalized()
        for j in range(3): m.n[i1+j]=Vector((lx,1.2,lz)).normalized()
        if i%4==0: m.tube([(x+lx,h*.95,z+lz),(x+lx*1.2,h+.28,z+lz*1.2)],[.03,.006],5,'#e8d2a0')
    return m
def cloth():  # a torn strip of Aruna's yellow cloth, tied to a stick
    m=M(); m.tube([(0,0,0),(.03,.5,.02),(-.02,1.0,0)],[.035,.028,.014],6,'#6b4a2f'); m.tube([(.03,.6,.02),(.18,.8,.05)],[.02,.008],5,'#6b4a2f'); m.ring((-.01,.86,0),.036,.03,'#ffce3a',GLOW,n=9)
    vs=[];fs=[]
    for j in range(8):
        t=j/7
        for i in range(4): vs.append((.03+t*.62,.9-(i/3)*(.3-.12*t)-.16*t*t,.07*math.sin(t*7+i*.5)))
    for j in range(7):
        for i in range(3): a=j*4+i; fs+=[(a,a+1,a+5,a+4),(a+4,a+5,a+1,a)]
    m.add(vs,fs,'#ffc21f',GLOW,colf=lambda p:lin('#e0461f') if p[1]<.62 else lin('#ffc21f')); return m
def branch():  # a dead tree beside the road with one low arm across, reaching to -x
    m=M(); m.tube([(0,0,0),(.1,1.4,0),(-.05,3.2,.1),(.3,5.2,-.1)],[.42,.33,.27,.1],9,'#4a3322',colf=lambda p:mix(lin('#33231a'),lin('#6b4e36'),.5+.5*noise.noise(Vector(p)*3)))
    m.tube([(0,2.3,0),(-1.6,2.55,.1),(-3.4,2.3,-.05),(-5.4,2.35,.05),(-6.6,2.05,0)],[.24,.19,.15,.1,.04],8,'#4a3322',colf=lambda p:mix(lin('#33231a'),lin('#6b4e36'),.5+.5*noise.noise(Vector(p)*3)))
    for x,a in((-2.4,-.5),(-3.6,.4),(-4.6,-.45),(-5.6,.3)): m.tube([(x,2.38,0),(x-.35,1.95,a*.5),(x-.5,1.6,a)],[.05,.035,.01],5,'#3d2a1c')
    for i in range(9): m.ball((-1.8-i*.6,2.45+.12*math.sin(i*2.1),.18*math.cos(i*1.7)),(.34,.2,.3),mix(lin('#3f6a24'),lin('#8aa63a'),(i%4)/4),n=7,m=5,bump=.7,seed=i)
    return m
def banner():  # war flag on a tall pole; the cloth is drawn by the game
    m=M(); m.tube([(0,0,0),(0,4.6,0)],[.06,.04],7,DWOOD); m.ball((0,4.68,0),(.08,.13,.08),GOLD,METAL,n=8,m=6); m.tube([(0,4.45,0),(1.15,4.45,0)],.03,6,DWOOD)
    vs=[];fs=[]
    for j in range(6):
        for i in range(4): vs.append((.06+i*.36,4.42-j*.34,.06*math.sin(j*1.3+i)))
    for j in range(5):
        for i in range(3): a=j*4+i; fs+=[(a,a+4,a+5,a+1),(a+1,a+5,a+4,a)]
    m.add(vs,fs,'#a3221c',colf=lambda p:lin('#1f1420') if abs(p[1]-3.6)<.18 else lin('#b3261c')); return m
def farmtent(c,k):  # far army tent: a few faces only
    m=M(); m.loft([(0,0,0,1.7,1.7),(0,1.3,0,1.5,1.5),(0,2.9*k,0,.06,.06)],8,c,colf=lambda p:lin(c) if p[1]>.6 else mix(lin(c),lin('#2a1a12'),.3)); m.tube([(0,2.8*k,0),(0,3.7*k,0)],.05,4,DWOOD); m.add([(0,3.65*k,0),(0,3.2*k,0),(.9,3.4*k,.1)],[(0,1,2),(2,1,0)],'#d8361f'); return m
def city():  # Viratnagar far away: wall, gate, houses, palace with golden tops
    m=M(); r=random.Random(12); n=26; R0=30; WALL='#d8a878'
    for i in range(n):
        a=i/n*2*math.pi; b=(i+1)/n*2*math.pi; x,z=math.sin(a)*R0,math.cos(a)*R0*.8; x2,z2=math.sin(b)*R0,math.cos(b)*R0*.8; L=math.hypot(x2-x,z2-z); m.box(((x+x2)/2,2.4,(z+z2)/2),(L+.2,4.8,1.2),WALL,bev=.05,ry=math.atan2(-(z2-z),x2-x))
        if i%3==0: m.loft([(x,0,z,1.9,1.9),(x,6.6,z,1.7,1.7),(x,7,z,2.1,2.1),(x,9,z,.1,.1)],8,'#c98f5e',colf=lambda p:lin('#b8492c') if p[1]>7 else lin('#d09a6a'))
    for i in range(110):
        a=r.uniform(0,6.28); d=math.sqrt(r.random())*26; x,z=math.sin(a)*d,math.cos(a)*d*.8
        if d<9: continue
        h=r.uniform(2.6,5.4); w=r.uniform(2,3.6); m.box((x,h/2,z),(w,h,w*.9),mix(lin('#f0dcb8'),lin('#d9925f'),r.random()),bev=.04,ry=r.random()); m.loft([(x,h,z,w*.75,w*.7),(x,h+1.2,z,.1,.1)],4,'#b8492c',phase=.785)
    for i,(w,y,h) in enumerate(((15,0,7),(11,7,5),(7,12,4.5))): m.box((0,y+h/2,0),(w,h,w*.8),('#f3dcb0','#f7e6c2','#fff0d0')[i],bev=.08); m.box((0,y+h,0),(w+1,.5,w*.8+1),'#c4562c',bev=.05)
    for x,z,y,k in((0,0,16.5,2.6),(-6,4.4,7,1.5),(6,4.4,7,1.5),(-6,-4.4,7,1.5),(6,-4.4,7,1.5),(-4,0,12,1.3),(4,0,12,1.3)): m.loft([(x,y,z,k,k),(x,y+k*1.2,z,k*1.08,k*1.08),(x,y+k*2.2,z,k*.6,k*.6),(x,y+k*3.2,z,.05,.05)],10,GOLD,METAL)
    for s in(-1,1): m.box((s*3,4.5,24.2),(2.6,9,2.6),'#d09a6a',bev=.06); m.loft([(s*3,9,24.2,1.7,1.7),(s*3,11.6,24.2,.05,.05)],8,GOLD,METAL)
    m.box((0,7.6,24.2),(4,1.6,1.8),'#c4562c',bev=.05); m.box((0,3,24.4),(3.6,6,.6),'#4a2a18',bev=.05); return m
def lathi():
    m=M(); pts=[(.004*math.sin(i*1.3),-.75+i*.2,.004*math.cos(i)) for i in range(10)]; m.tube(pts,[.022,.021,.022,.021,.022,.021,.022,.021,.022,.024],8,'#a8743a')
    for y in(-.55,-.15,.25,.65,.95): m.ring((0,y,0),.022,.006,'#7a4c22',MATTE,n=10,m=5)
    return m
def door():
    m=M()
    for i in range(6): m.box((-.75+i*.3,1.0,0),(.28,1.95,.07),mix(lin('#6b3c1e'),lin('#8a5730'),R.random()),bev=.015)
    for y in(.4,1.6): m.box((0,y,.055),(1.72,.14,.05),DWOOD,bev=.015)
    m.box((0,1.0,.05),(1.9,.12,.05),DWOOD,bev=.015,rz=.6); m.ring((.55,1.0,.09),.07,.014,BRONZE,n=14,axis='z'); return m
def horseparts():
    C=(1,1,1); D=(.62,.6,.58); f=smooth(lambda p:mix(D,C,ss(.75,1.35,p[1]))); b=M()
    b.tube([(0,1.18,-.84),(0,1.22,-.7),(0,1.2,-.4),(0,1.13,0),(0,1.16,.4),(0,1.2,.66),(0,1.24,.8)],[.12,.27,.31,.32,.315,.26,.13],14,C,colf=f)
    b.tube([(0,1.22,.6),(0,1.45,.86),(0,1.72,1.06),(0,1.86,1.12)],[.25,.19,.135,.115],12,C,colf=f)
    b.tube([(0,1.93,1.04),(0,1.88,1.22),(0,1.74,1.4),(0,1.6,1.55),(0,1.55,1.6)],[.1,.128,.095,.075,.05],10,C,colf=lambda p:mix(D,C,.8))
    for s in(-1,1):
        b.tube([(s*.06,1.98,1.05),(s*.075,2.1,1.06),(s*.07,2.17,1.08)],[.04,.032,.004],6,D); b.ball((s*.108,1.86,1.2),.024,'#140a08',n=7,m=5); b.ball((s*.045,1.6,1.585),(.016,.02,.014),'#140a08',n=6,m=4)
        b.ball((s*.17,1.08,.56),(.12,.2,.16),C,n=10,m=7,colf=f); b.ball((s*.16,1.1,-.6),(.15,.24,.22),C,n=10,m=7,colf=f)
    M0='#1a100c' # mane, forelock and tail stay dark
    for i in range(9): t=i/8; b.ball((.02*(-1)**i,1.98-.62*t,.97-.42*t),(.035,.12,.085),M0,n=7,m=5,bump=.3,seed=i)
    b.ball((0,1.99,1.12),(.035,.05,.07),M0,n=7,m=5); b.tube([(0,1.3,-.84),(0,1.28,-1.02),(0,1.0,-1.12),(0,.68,-1.1),(0,.5,-1.06)],[.05,.075,.09,.075,.015],8,M0)
    # saddle cloth, girth and bridle
    c=M(); vs=[];fs=[]; n=11
    for j,z in enumerate((-.32,-.05,.22)):
        for i in range(n): a=(i/(n-1)-.5)*3.5; vs.append((math.sin(a)*.35,1.14+math.cos(a)*.335,z))
    for j in range(2):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+n,a+n+1,a+1),(a+1,a+n+1,a+n,a)]
    c.add(vs,fs,RED,colf=lambda p:lin(GOLD) if p[1]<1.05 or abs(p[2]+.05)>.2 and False else lin('#a81f1a')); c.ball((0,1.47,-.05),(.16,.05,.22),'#5a2412',n=10,m=6)
    c.tube([(0,1.76,1.42),(.1,1.74,1.38),(0,1.66,1.36),(-.1,1.74,1.38),(0,1.76,1.42)],.012,5,'#c9862a',METAL); c.tube([(.1,1.74,1.38),(.2,1.6,.8),(.12,1.5,.25)],.009,5,'#5a2412'); c.tube([(-.1,1.74,1.38),(-.2,1.6,.8),(-.12,1.5,.25)],.009,5,'#5a2412')
    u=M(); u.loft([(0,.06,0,.13,.16),(0,-.12,0,.1,.12),(0,-.42,0,.062,.07)],10,C,colf=lambda p:mix(D,C,ss(-.4,.1,p[1])))
    l=M(); l.ball((0,0,0),(.066,.07,.074),D,n=8,m=6); l.loft([(0,0,0,.055,.062),(0,-.34,-.01,.036,.042),(0,-.44,0,.048,.052)],9,D); l.loft([(0,-.44,.01,.05,.056),(0,-.55,.035,.066,.08)],9,'#17100c'); return b,c,u,l
def wain():  # a cart for people: low rails and straw, wheels are their own model
    m=M(); m.box((0,.95,-.2),(1.6,.1,2.9),WOOD,bev=.02); m.tube([(-1.05,.74,-.2),(1.05,.74,-.2)],.06,8,DWOOD); m.box((0,1.04,-.45),(1.42,.12,2.2),'#d9b45c',bev=.05,colf=lambda p:mix(lin('#b98f3c'),lin('#ecca74'),R.random()))
    for s in(-1,1):
        m.tube([(s*.78,1.36,-1.6),(s*.78,1.36,1.1)],.04,7,WOOD)
        for i in range(5): m.tube([(s*.76,.95,-1.55+i*.65),(s*.79,1.42,-1.55+i*.65)],.034,6,DWOOD)
    m.tube([(-.78,1.36,-1.6),(.78,1.36,-1.6)],.04,7,WOOD); m.box((0,1.22,1.0),(1.5,.08,.4),'#9c6a38',bev=.02)
    m.tube([(0,.92,1.2),(0,.98,2.2),(0,1.24,3.5)],[.06,.055,.05],8,WOOD); m.tube([(-1.0,1.3,3.45),(0,1.36,3.45),(1.0,1.3,3.45)],.055,8,DWOOD)
    for x in(-.32,.32): m.tube([(x,1.3,3.45),(x,.95,3.5)],.02,5,DWOOD); m.tube([(x*2.6,1.3,3.45),(x*2.6,.95,3.5)],.02,5,DWOOD)
    return m
def wheel1(): m=M(); wheel(m,(0,0,0)); return m
def span():  # two metres of rope bridge, planks across x, run along z
    m=M()
    for i in range(5): m.box((R.uniform(-.03,.03),R.uniform(-.02,.02),-.8+i*.4),(1.7,.06,.3),mix(lin('#6d4a2c'),lin('#a57a4a'),R.random()),bev=.012,ry=R.uniform(-.04,.04))
    for s in(-1,1):
        m.tube([(s*.82,-.05,-1),(s*.82,-.07,0),(s*.82,-.05,1)],.028,6,'#b99a62'); m.tube([(s*.95,1.0,-1),(s*.95,.93,0),(s*.95,1.0,1)],.034,6,'#c9a86c')
        for z in(-.99,0): m.tube([(s*.82,-.05,z),(s*.95,.97,z)],.016,5,'#b99a62')
    return m
def beam():
    m=M(); m.tube([(-2.1,.2,0),(-.7,.22,.03),(.8,.2,-.02),(2.1,.21,0)],[.2,.21,.2,.17],9,'#2a1a12',colf=lambda p:lin('#ff7a1e') if noise.noise(Vector(p)*5)>.34 else mix(lin('#1c120d'),lin('#4a2c1a'),R.random())); return m
def log():
    m=M(); m.tube([(-2.2,.3,0),(-.7,.34,.05),(.8,.32,-.04),(2.2,.3,0)],[.3,.33,.31,.27],11,'#6b4a2f',colf=lambda p:mix(lin('#4a3220'),lin('#8a6542'),.5+.5*noise.noise(Vector(p)*4)))
    for x,a in((-1.1,.5),(.9,-.4)): m.tube([(x,.5,0),(x+a*.4,.85,.1),(x+a*.8,1.0,.12)],[.07,.05,.02],6,'#5a3e28')
    return m
from lib import smooth
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
reg('lathi',lathi(),ao=.3,ground=False,aodist=.15); reg('door',door(),aodist=.4)
reg('wain',wain(),aodist=.5,ground=False); reg('wheel1',wheel1(),aodist=.3,ground=False,ao=.3); reg('span',span(),aodist=.3,ground=False,ao=.35); reg('beam',beam(),aodist=.4); reg('log',log(),aodist=.6)
reg('stakes',stakes(),aodist=.6); reg('cage',cage(),aodist=.5); reg('cagedoor',cage(True),ground=False,aodist=.3,ao=.4); reg('gong',gong(),aodist=.4); reg('reed0',reed(3,'#7d9a3c','#e0c56a'),angle=60,ao=0); reg('reed1',reed(5,'#6d8f36','#c9bd5a'),angle=60,ao=0); reg('cloth',cloth(),ground=False,ao=.2,aodist=.3); reg('branch',branch(),aodist=.6); reg('banner',banner(),ao=.2,aodist=.4); reg('camp0',farmtent('#e2c79a',1),ao=0); reg('camp1',farmtent('#a8492c',.85),ao=0); reg('camp2',farmtent('#8f7a5c',.75),ao=0); reg('city',city(),aodist=3,ao=.5,rays=14)
_b,_c,_u,_l=horseparts(); reg('horsebody',_b,ground=False,aodist=.5); reg('horsegear',_c,ground=False,ao=.4,aodist=.3); reg('horseleg',_u,ground=False,ao=.2,aodist=.3); reg('horseshin',_l,ground=False,ao=.2,aodist=.3)
if __name__=='__main__':
    only=os.environ.get('ONLY')
    if only: OUT={k:v for k,v in OUT.items() if k in only.split(',')}
    out=sys.argv[-1]; reset(); tot=0
    for n,(m,k) in OUT.items():
        build(m,n,**k); t=sum(len(f)-2 for f in m.f); tot+=t; print('PROP',n,t)
    print('PROP total',tot); export(out)
