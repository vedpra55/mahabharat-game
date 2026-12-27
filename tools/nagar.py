"""Chapter 3: Viratnagar. City houses, walls and gate, stables, palace front, race road, elephant."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from gaon import *
from gaon import main
CREAM='#f1dcb4'; OCHRE='#e0a45c'; ROSE='#d98468'; TERRA='#b8492c'; SAND='#d8ab78'
class P(M):  # plain boxes: these stand in the city many times
    def box(s,*a,**k): k['bev']=0; return M.box(s,*a,**k)
def ell(c,r,n): return [(c[0]+math.sin(2*math.pi*i/n)*r,c[1],c[2]+math.cos(2*math.pi*i/n)*r) for i in range(n)]
def arch(m,x,y,z,s,w,h,frame,inner,flag=MATTE):  # a pointed arch on a wall that faces z*s
    D=.05*s; n=6; f=[(-w/2,0),(w/2,0)]+[(w/2*math.cos(i*math.pi/2/n),h*.62+h*.38*math.sin(i*math.pi/2/n)**.8) for i in range(n)]+[(0,h)]+[(-w/2*math.cos((n-1-i)*math.pi/2/n),h*.62+h*.38*math.sin((n-1-i)*math.pi/2/n)**.8) for i in range(n)]
    for k,q,c,fl in((1.24,.05,frame,MATTE),(1,.085,inner,flag)):
        P=[(x+u*k,y+(v*(1+(k-1)*.55) if v else 0),z+q*s) for u,v in f]; R=[(u,v,z-.02*s) for u,v,_ in P]; N=len(P); m.add(P+R,[tuple(range(N)) if s>0 else tuple(reversed(range(N)))]+[(i,i+N,(i+1)%N+N,(i+1)%N) if s>0 else ((i+1)%N,(i+1)%N+N,i+N,i) for i in range(N)],c,fl)
def ghar(kind):  # a flat-roofed town house, 7.8 wide, 7.5 deep, a door on both long faces
    m=P(); base=['#fbeccb','#f2b25c','#eda08a'][kind]; trim=[TERRA,'#7a3a6a','#1f7f7c'][kind]; foot=['#c25a34','#a8452c','#a8433a'][kind]; h=[4.6,3.8,4.6][kind]; r=random.Random(kind+3); line='#fff6df'
    m.box((0,h/2,0),(7.8,h,7.5),base,colf=smooth(lambda p:mix(lin(base),lin('#b0704a'),ss(1.6,.6,p[1])*.45))); m.box((0,.38,0),(7.9,.8,7.6),foot); m.box((0,.82,0),(7.87,.09,7.57),line); m.box((0,h-.05,0),(8.1,.22,7.8),trim); m.box((0,h-.24,0),(7.94,.12,7.64),line)
    for q in(-1,1): m.box((q*3.86,h+.3,0),(.2,.55,7.7),base); m.box((0,h+.3,q*3.72),(7.9,.55,.2),base)
    for q in(-1,1):
        for i in range(9): m.box((-3.6+i*.9,h+.68,q*3.72),(.46,.24,.2),trim if i%2 else base); m.box((q*3.86,h+.68,-3.6+i*.9),(.2,.24,.46),trim if i%2 else base)
    m.box((0,h+.03,0),(7.5,.06,7.2),'#c9a070')
    D=[0,-1.8,1.7][kind]
    for s in(1,-1):
        z=3.76*s; ry=0 if s>0 else math.pi
        frieze(m,-3.8,3.8,h-.52,3.775,ry,trim,.3); frieze(m,-3.8,3.8,1.06,3.775,ry,line,.42)
        for x in((-3.6,3.6) if kind!=1 else (3.6,)): bloom(m,x-.12*(1 if x>0 else -1),h-1.0,z+.015*s,ry,1.5,'#ff9a1f' if kind!=1 else '#fff6df',trim)
        arch(m,D,.12,z,s,1.25,2.35,line,'#5a2f1a'); m.box((D,1.0,z+.1*s),(.05,1.9,.05),DWOOD)
        for y in(.6,1.2,1.75):
            m.box((D,y,z+.1*s),(1.15 if y<1.5 else 1.0,.08,.04),'#3a2014')
            for q in(-.38,-.13,.13,.38): m.ball((D+q,y,z+.13*s),(.035,.035,.03),GOLD,METAL,n=5,m=3)
        for i in range(2): m.box((D,.1-.05*i,z+(.3+.3*i)*s),(1.9+.3*i,.2-.1*i,.6),'#d8a878')
        for q in(-1,1): m.loft([(D+q*1.05,.0,z+.38*s,.14,.14),(D+q*1.05,.2,z+.38*s,.22,.22),(D+q*1.05,.36,z+.38*s,.2,.2)],8,'#b5532c'); m.ball((D+q*1.05,.62,z+.38*s),(.26,.3,.26),mix(lin('#2f6a24'),lin('#7fb84a'),r.random()),n=7,m=5,bump=.5,seed=q+kind)
        for i in range(9): x=D-.8+i*.2; m.ball((x,2.72-.1*math.sin(i*math.pi/2),z+.12*s),(.06,.06,.06),MARI[i%3],n=5,m=3); m.add([(x-.05,2.66,z+.12*s),(x+.05,2.66,z+.12*s),(x,2.46,z+.15*s)],[(0,1,2),(2,1,0)],'#4f8a2a')
        for x in((-2.5,2.5) if kind==0 else (.6,2.6) if kind==1 else (-2.6,-.7)):
            arch(m,x,1.28,z,s,.78,1.15,trim,'#ff9d38',PANE); m.box((x,1.2,z+.12*s),(1.15,.1,.28),line)
            for i in(-1,0,1): m.box((x+i*.2,1.78,z+.11*s),(.045,1.0,.04),DWOOD)
            m.box((x,1.72,z+.11*s),(.76,.045,.04),DWOOD)
        if kind!=1: # a carved wooden balcony, with cloth hung over the rail
            m.box((0,3.02,z+.42*s),(4.9,.13,.95),WOOD); m.box((0,3.62,z+.84*s),(4.9,.08,.09),DWOOD)
            for i in range(13): m.box((-2.4+i*.4,3.33,z+.84*s),(.07,.56,.07),WOOD if i%2 else DWOOD)
            for x in(-2.1,-.7,.7,2.1): m.box((x,2.78,z+.28*s),(.14,.42,.55),DWOOD)
            for x in(-2.4,2.4): m.tube([(x,3.05,z+.84*s),(x,h-.1,z+.84*s)],.06,6,DWOOD)
            m.add([(-2.75,h-.05,z+.1*s),(2.75,h-.05,z+.1*s),(2.85,h-.42,z+1.15*s),(-2.85,h-.42,z+1.15*s)],[(0,3,2,1),(0,1,2,3)],trim); m.box((0,h-.44,z+1.15*s),(5.7,.1,.05),GOLD)
            for i,(x,c) in enumerate(((-1.5,'#d81f5a'),(-.3,'#ffc62e'),(1.3,'#2f6fa8'))[kind//2:]): m.box((x,3.36,z+.9*s),(.7,.62,.03),c); m.box((x,3.09,z+.905*s),(.7,.09,.035),GOLD if i else '#fff6df')
            arch(m,0,3.1,z,s,.8,1.1,line,'#ff9d38',PANE)
        else: # a striped cloth over the door
            n=8
            for i in range(n): a,b=D-1.5+3*i/n,D-1.5+3*(i+1)/n; m.add([(a,3.05,z+.05*s),(b,3.05,z+.05*s),(b+(b-D)*.08,2.6,z+1.35*s),(a+(a-D)*.08,2.6,z+1.35*s),((a+b)/2,2.38,z+1.37*s)],[(0,3,2,1),(0,1,2,3),(3,4,2),(2,4,3)],'#d8481f' if i%2 else '#fff1d2')
            for q in(-1.5,1.5): m.tube([(D+q,0,z+1.3*s),(D+q,2.62,z+1.3*s)],.04,5,DWOOD)
    for q in(-1,1): # painted dancers on the side walls
        for i in range(8): warli(m,q*3.915,1.75,-3.0+i*.86,q*math.pi/2,1.7,'#fff6df' if kind else foot,.6 if i%2 else -.2)
        frieze(m,-3.7,3.7,h-.52,3.915,q*math.pi/2,trim,.3)
    for i,(x,z) in enumerate(((-2.6,-2.3),(-2.1,-2.6),(2.7,2.2),(-3.2,2.9))): pot(m,x,h+.06,z,1.15,['#c9682c','#a34a22','#d98a4a','#b5532c'][i],False)
    if kind!=1:
        for q in(-1,1): m.tube([(q*2.6,h,.6),(q*2.6,h+1.9,.6)],.035,5,'#a98a4a')
        m.tube([(-2.6,h+1.85,.6),(0,h+1.72,.6),(2.6,h+1.85,.6)],.013,4,'#e8d8b0')
        for i,c in enumerate(('#ff8a1f','#1f8a7a','#d81f5a','#ffe6a0')[kind//2:]): x=-2.0+i*1.2; m.add([(x,h+1.78,.6),(x+.95,h+1.76,.6),(x+1.0,h+.75,.72),(x+.05,h+.7,.66)],[(0,1,2,3),(3,2,1,0)],c)
    if kind==2: # a small painted pavilion on the roof
        for x in(.7,2.9):
            for z in(-2.7,-.5): m.tube([(x,h,z),(x,h+1.6,z)],.09,6,'#a8433a')
        m.box((1.8,h+1.68,-1.6),(2.9,.16,2.9),trim); m.loft([(1.8,h+1.75,-1.6,1.35,1.35),(1.8,h+2.2,-1.6,1.3,1.3),(1.8,h+2.75,-1.6,.75,.75),(1.8,h+3.05,-1.6,.12,.12)],12,line); m.loft([(1.8,h+3.0,-1.6,.12,.12),(1.8,h+3.15,-1.6,.16,.16),(1.8,h+3.5,-1.6,.01,.01)],8,GOLD,METAL)
    return m
def dirt(a,b,y): return smooth(lambda p:mix(lin(a),lin(b),ss(0,y,p[1])))
def kot():  # six metres of city wall, along x
    m=P(); C=dirt('#a8683c',SAND,4); m.box((0,2.5,0),(6.1,5,1.6),SAND,bev=.05,colf=C); m.box((0,.35,0),(6.12,.7,1.9),'#9c6038',bev=.04); m.box((0,4.35,0),(6.14,.22,1.8),TERRA,bev=.03)
    for i in range(4):
        for z in(-.62,.62): m.box((-2.3+i*1.53,5.35,z),(.95,.75,.34),SAND,bev=.06)
    return m
def dwar():  # the south gate: two towers and an arch
    m=M()
    for s in(-1,1):
        x=s*4.7; C=dirt('#a8683c',CREAM,5); m.box((x,3.6,0),(2.8,7.2,3.2),CREAM,bev=.08,colf=C); m.box((x,.4,0),(3.1,.8,3.5),'#9c6038',bev=.05)
        for y in(2.4,4.9): m.box((x,y,0),(3.0,.24,3.4),TERRA,bev=.03)
        m.box((x,7.35,0),(3.3,.3,3.7),TERRA,bev=.04); m.loft([(x,7.5,0,1.5,1.5),(x,8.3,0,1.55,1.55),(x,9.1,0,.95,.95),(x,9.6,0,.18,.18),(x,10.2,0,.02,.02)],14,GOLD,METAL)
        for z in(-1.62,1.62): m.box((x,3.6,z),(1.1,1.5,.1),DWOOD,bev=.03); m.box((x,3.6,z+(.04 if z>0 else -.04)),(.8,1.2,.08),'#ff9d38',GLOW,bev=.01)
        m.box((s*2.55,2.5,1.4),(.16,4.8,2.5),'#6b3a20',bev=.03); # the open leaf
        for y in(.8,2.4,4.0):
            for q in range(4): m.ball((s*2.45,y,.5+q*.6),(.05,.09,.09),GOLD,METAL,n=6,m=4)
    m.box((0,5.95,0),(6.8,1.5,2.0),CREAM,bev=.06); m.box((0,6.8,0),(7.4,.26,2.4),TERRA,bev=.03); m.box((0,5.15,0),(6.6,.24,2.2),TERRA,bev=.03)
    for i in range(9): a=-1.9+i*.475; m.ball((a,5.95,1.02),(.17,.17,.05),GOLD if i%2 else RED,METAL if i%2 else MATTE,n=8,m=5); m.ball((a,5.95,-1.02),(.17,.17,.05),GOLD if i%2 else RED,METAL if i%2 else MATTE,n=8,m=5)
    for i in range(15): x=-2.8+i*.4; y=4.95-.32*math.sin(math.pi*((x+2.8)%1.4)/1.4); m.ball((x,y,1.0),(.09,.09,.09),'#ff9a1f' if i%2 else '#f6e04a',n=6,m=4)
    return m
def bhit():  # three metres of low yard wall
    m=P(); C=dirt('#a8683c',OCHRE,1.6); m.box((0,.8,0),(3.05,1.6,.36),OCHRE,bev=.03,colf=C); m.box((0,1.66,0),(3.08,.16,.5),TERRA,bev=.03); m.box((0,.95,0),(3.06,.08,.4),WHITE,bev=.01); return m
def ashva():  # the horse stalls: a long open shed facing +x, 17 m along z
    m=P(); C=dirt('#a8683c',OCHRE,2); m.box((-1.9,1.5,0),(.4,3,16.8),OCHRE,bev=.04,colf=C)
    for i in range(6): z=-8.2+i*3.28; m.box((-.2,.8,z),(3.2,1.6,.22),OCHRE,bev=.03,colf=C); m.tube([(2.0,0,z),(2.0,2.7,z)],[.16,.12],8,DWOOD); m.ring((2.0,2.3,z),.15,.04,GOLD,MATTE,n=8)
    for i in range(5): z=-6.56+i*3.28; m.ball((-1.1,.12,z),(1.1,.16,1.1),'#e0b34a',n=9,m=4,bump=.4,seed=i); m.box((1.7,.42,z),(.3,.3,1.6),WOOD,bev=.03)
    vs=[];fs=[]
    for j in range(4):
        for i in range(18): t=j/3; vs.append((-2.3+4.9*t,3.5-.75*t+(.05 if (i+j)%2 else 0),-8.7+17.4*i/17))
    for j in range(3):
        for i in range(17): a=j*18+i; fs+=[(a,a+18,a+19,a+1),(a+1,a+19,a+18,a)]
    m.add(vs,fs,THATCH,colf=lambda p:mix(lin('#8f6a2c'),lin('#dcb060'),ss(-2,2.6,p[0]))); return m
def mahal():  # the palace front, 35 m wide, steps towards +z
    m=P(); C=dirt('#c98a5a','#fff0d0',5)
    m.box((0,.5,1),(36,1,11.6),'#c9905e',bev=.05); 
    for i in range(3): m.box((0,.85-i*.28,7.1+i*.45),(11,.3,.5),'#e0b080',bev=.02)
    m.box((0,3.7,-.8),(33,5.6,7.6),'#fff0d0',bev=.08,colf=C); m.box((0,6.6,-.8),(34.2,.4,8.6),TERRA,bev=.04); m.box((0,8.6,-1.6),(20,3.8,5.6),'#fff0d0',bev=.08); m.box((0,10.6,-1.6),(21.2,.4,6.6),TERRA,bev=.04)
    for i in range(12):
        x=-15.4+i*2.8; m.tube([(x,1,4.6),(x,5.9,4.6)],[.3,.24],10,'#e8c090'); m.ring((x,1.2,4.6),.33,.1,TERRA,MATTE,n=10); m.ring((x,5.7,4.6),.3,.1,GOLD,METAL,n=10)
    m.box((0,6.15,4.6),(32.4,.5,1.1),'#f3d6a0',bev=.04)
    for i in range(11): x=-14+i*2.8; m.box((x,3.0,3.05),(1.3,2.6,.1),'#7a3a24' if i!=5 else '#4a2a18',bev=.03); m.box((x,3.0,3.1),(1.0,2.2,.08),'#ffa340',GLOW,bev=.01) if i!=5 else None
    for i in range(7): x=-8.4+i*2.8; m.box((x,8.6,1.24),(1.1,1.7,.1),'#ffa340',GLOW,bev=.02)
    for x,y,z,k in((0,10.8,-1.6,2.6),(-7.5,10.8,-1.6,1.4),(7.5,10.8,-1.6,1.4),(-14.4,6.8,-.8,1.8),(14.4,6.8,-.8,1.8)): m.loft([(x,y,z,k,k),(x,y+k*.55,z,k*1.1,k*1.1),(x,y+k*1.15,z,k*.72,k*.72),(x,y+k*1.6,z,k*.12,k*.12),(x,y+k*2.1,z,.02,.02)],16,GOLD,METAL)
    return m
def stand():  # the king's seat: a raised platform under a roof, open towards +z
    m=M(); m.box((0,.35,0),(8.2,.7,4.6),'#c9905e',bev=.05); m.box((0,.74,0),(7.8,.08,4.2),'#a32230',bev=.02); m.box((0,.3,2.6),(3,.4,.6),'#e0b080',bev=.03)
    for x in(-3.6,3.6):
        for z in(-1.8,1.8): m.tube([(x,.7,z),(x,4.0,z)],[.15,.12],9,'#8a3a24'); m.ring((x,3.6,z),.15,.05,GOLD,METAL,n=9); m.ring((x,1.1,z),.16,.05,GOLD,METAL,n=9)
    vs=[];fs=[]; q=((4.4,2.5,3.9),(3.6,2.0,4.5),(1.6,.9,5.5),(.1,.1,6.0))
    for a,b,y in q:
        for x,z in((-a,b),(a,b),(a,-b),(-a,-b)): vs.append((x,y,z))
    for j in range(3):
        for i in range(4): a=j*4+i; b=j*4+(i+1)%4; fs+=[(a,b,b+4,a+4),(a+4,b+4,b,a)]
    m.add(vs,fs,'#c8321f',colf=lambda p:lin('#c8321f') if p[1]<4.6 else lin('#f0ad2c')); m.loft([(0,5.9,0,.3,.3),(0,6.3,0,.34,.34),(0,6.9,0,.03,.03)],8,GOLD,METAL)
    m.box((0,1.05,-.7),(1.5,.55,1.0),GOLD,METAL,bev=.06); m.box((0,1.95,-1.15),(1.6,1.6,.2),GOLD,METAL,bev=.08); m.box((0,1.9,-1.02),(1.1,1.2,.08),'#a32230',bev=.05); m.box((0,1.36,-.65),(1.2,.12,.85),'#a32230',bev=.05)
    for i in range(12): x=-4.2+i*.76; m.ball((x,3.78,2.5),(.1,.12,.1),'#ff9a1f' if i%2 else '#f6e04a',n=6,m=4)
    return m
def dwaja():  # a tall palace flag
    m=M(); m.box((0,.2,0),(.9,.4,.9),'#c9905e',bev=.04); m.tube([(0,.3,0),(0,6.6,0)],[.09,.06],8,'#8a3a24'); m.ball((0,6.75,0),(.12,.2,.12),GOLD,METAL,n=8,m=6); vs=[];fs=[]
    for i in range(6):
        for j in range(2): vs.append((.05+i*.36,6.3-(1.1-.16*i)*j-.05*i,.12*math.sin(i*1.4)))
    for i in range(5): a=i*2; fs+=[(a,a+1,a+3,a+2),(a+2,a+3,a+1,a)]
    m.add(vs,fs,'#ff9a1f',colf=lambda p:lin('#ff9a1f') if p[0]<1.2 else lin('#c8321f')); return m
def ganna():  # a cart of sugar cane
    m=M(); r=random.Random(5); m.box((0,.7,0),(2.5,.12,1.4),WOOD,bev=.02)
    for x in(-1,1):
        for z in(-.55,.55): m.tube([(x,0,z),(x,.7,z)],.07,6,DWOOD)
    for i in range(26): z=r.uniform(-.55,.55); y=.85+r.random()*.55*(1-abs(z)); a=r.uniform(-.1,.1); m.tube([(-1.5,y-a,z),(0,y,z),(1.5,y+a,z+a)],.045,5,mix(lin('#7a9a2c'),lin('#c9b04a'),r.random()))
    for i in range(14): z=r.uniform(-.5,.5); y=r.uniform(1,1.5); m.add([(1.45,y,z),(2.2,y+r.uniform(-.3,.3),z+r.uniform(-.3,.3)),(1.5,y+.1,z+.08)],[(0,1,2),(2,1,0)],'#6aa02c')
    return m
def gannaj():  # what the hero carries: five canes on the shoulder, along z
    m=M(); r=random.Random(2)
    for i in range(6): x=(i%3-1)*.07; y=(i//3)*.07; m.tube([(x,y,-.9),(x,y,.9)],.034,6,mix(lin('#8aa83a'),lin('#c9b04a'),r.random()))
    for i in range(9): m.add([(0,.05,.85),(r.uniform(-.35,.35),.05+r.uniform(-.2,.35),1.5),(.05,.1,.85)],[(0,1,2),(2,1,0)],'#5a9428')
    return m
def khamb():  # a great post the elephant can run into
    m=M(); m.loft([(0,0,0,.95,.95),(0,.35,0,.9,.9),(0,.4,0,.68,.68),(0,2.6,0,.6,.6),(0,2.7,0,.8,.8),(0,2.95,0,.8,.8),(0,3.05,0,.5,.5),(0,3.5,0,.05,.05)],12,'#8a5230',colf=lambda p:lin('#c9905e') if p[1]<.4 else lin(GOLD) if p[1]>2.62 else lin('#7a4426'))
    for y in(.9,1.5,2.1): m.ring((0,y,0),.66,.07,'#3a2a24',METAL,n=14)
    return m
def pond():  # a stepped stone tank in the square
    m=M()
    for i in range(3): m.loft([(0,.0+i*.16,0,1.75-i*.18,1.75-i*.18),(0,.16+i*.16,0,1.75-i*.18,1.75-i*.18)],8,['#c9905e','#d8a878','#e8c090'][i],phase=.39)
    m.loft([(0,.49,0,1.2,1.2),(0,.5,0,1.2,1.2)],8,'#3f8fb0',phase=.39); m.tube([(0,.4,0),(0,1.25,0)],[.2,.14],9,'#e8c090'); m.ball((0,1.35,0),(.3,.14,.3),'#e8c090',n=10,m=5)
    for i in range(6): a=i*1.047; m.ball((math.sin(a)*.75,.53,math.cos(a)*.75),(.12,.05,.12),'#ff8aa8',n=7,m=4)
    return m
# ---------- the roofs ----------
def jars():  # one and a half metres of clay jars in a row, along x
    m=M(); r=random.Random(9)
    for i in range(3): x=-.5+i*.5; k=r.uniform(.9,1.1); m.loft([(x,0,0,.12*k,.12*k),(x,.18,0,.23*k,.23*k),(x,.34,0,.2*k,.2*k),(x,.44,0,.1*k,.1*k),(x,.5,0,.14*k,.14*k)],9,['#c9682c','#a34a22','#d98a4a'][i],colf=lambda p:lin(WHITE) if .24<p[1]<.3 else None or lin(['#c9682c','#a34a22','#d98a4a'][i]))
    return m
def saree():  # washing on a line, 2.8 m along x, low enough to need a slide
    m=M(); r=random.Random(3); m.tube([(-1.4,1.92,0),(0,1.84,0),(1.4,1.92,0)],.018,5,'#e8d8b0')
    for i,c in enumerate(('#e0326a','#ffb02e','#2f8a7a')):
        x0=-1.34+i*.92; vs=[];fs=[]
        for j in range(5):
            for k in range(5): vs.append((x0+k*.21,1.88-j*.24,.05*math.sin(k*1.9+j*.8+i)))
        for j in range(4):
            for k in range(4): a=j*5+k; fs+=[(a,a+5,a+6,a+1),(a+1,a+6,a+5,a)]
        m.add(vs,fs,c,colf=lambda p,c=c:lin(GOLD) if p[1]<1.05 else lin(c))
    return m
def saripost():
    m=M(); m.tube([(0,0,0),(0,2.1,0)],[.06,.045],6,DWOOD); return m
def khambha():  # a tall pole that falls: stands at the origin, falls towards +x in the game
    m=M(); m.tube([(0,0,0),(0,4.2,0)],[.12,.09],8,WOOD); m.ball((0,4.25,0),(.13,.13,.13),GOLD,METAL,n=8,m=5)
    for y,c in((1.2,RED),(2.2,'#ff9a1f'),(3.2,RED)): m.ring((0,y,0),.12,.04,c,MATTE,n=9)
    return m
# ---------- the race ----------
def rail():  # six metres of rope rail with flags, along x
    m=P()
    for x in(-3,0): m.tube([(x,0,0),(x,1.15,0)],[.07,.06],6,DWOOD); m.ball((x,1.2,0),(.08,.08,.08),RED,n=6,m=4)
    m.box((0,.95,0),(6,.07,.05),'#e8d0a0',bev=.01); m.box((0,.5,0),(6,.05,.04),'#e8d0a0',bev=.01)
    for i in range(8): x=-2.7+i*.76; m.add([(x-.17,.93,.03),(x+.17,.93,.03),(x,.56,.05)],[(0,1,2),(2,1,0)],['#ff9a1f','#e0326a','#f6e04a','#2f8a7a'][i%4])
    return m
def fans(seed):  # six people who cheer: real clothes, turbans and saris, bent arms, faces
    m=P(); r=random.Random(seed); skin=['#a8663c','#c08552','#8a5230','#b57546']; cl=['#e0326a','#ffb02e','#1f8a7a','#fff1d2','#8a3aa8','#ee6a1c','#2f62b8','#d8281f']; hair='#1c100c'
    for i in range(6):
        x=-2.4+i*.95+r.uniform(-.2,.2); z=r.uniform(-.5,.5); k=r.uniform(.9,1.1); s=r.choice(skin); c=r.choice(cl); d=r.choice([q for q in cl if q!=c]); w=r.random()<.45; t=r.uniform(-.12,.12); Q=lambda u,y,v=0:(x+u*k+t*y,y*k,z+v*k)
        if w: # a woman in a sari
            m.loft([(*Q(0,.02),.27*k,.24*k),(*Q(0,.5),.21*k,.18*k),(*Q(0,.92),.18*k,.14*k)],10,c,colf=lambda p,c=c,d=d,k=k:lin(d) if p[1]<.13*k else lin(c),fold=.07); m.loft([(*Q(0,.9),.17*k,.13*k),(*Q(0,1.1),.145*k,.11*k),(*Q(0,1.3),.185*k,.12*k),(*Q(0,1.42),.15*k,.1*k),(*Q(0,1.47),.06*k,.06*k)],9,d,colf=lambda p,d=d,s=s,k=k:lin(s) if p[1]<1.12*k or p[1]>1.43*k else lin(d)); m.tube([Q(.17,.95,.1),Q(.02,1.2,.14),Q(-.15,1.42,.04),Q(-.17,1.1,-.13)],[.07*k]*4,6,c,flat=.5)
        else:
            for q in(-1,1): m.tube([Q(q*.085,.0,.02),Q(q*.09,.45,.03),Q(q*.08,.9)],[.045*k,.06*k,.08*k],7,s)
            m.loft([(*Q(0,.32),.2*k,.17*k),(*Q(0,.6),.19*k,.16*k),(*Q(0,.95),.17*k,.13*k)],10,c,colf=lambda p,c=c,d=d,k=k:lin(d) if p[1]<.4*k or p[1]>.9*k else lin(c),fold=.08); m.loft([(*Q(0,.93),.155*k,.115*k),(*Q(0,1.15),.165*k,.12*k),(*Q(0,1.33),.215*k,.13*k),(*Q(0,1.42),.17*k,.1*k),(*Q(0,1.47),.06*k,.06*k)],9,s)
            if r.random()<.6: m.tube([Q(-.2,1.38,.03),Q(0,1.2,.14),Q(.18,.98,.08)],[.05*k]*3,6,d,flat=.5)
        m.tube([Q(0,1.44),Q(0,1.56,.01)],.052*k,7,s); m.ball(Q(0,1.65,.015),(.098*k,.128*k,.11*k),s,n=8,m=6); m.ball(Q(0,1.64,.12),(.02*k,.03*k,.025*k),s,n=5,m=3)
        for q in(-1,1): m.ball(Q(q*.038,1.675,.108),(.016*k,.012*k,.012*k),hair,n=5,m=3)
        m.box(Q(0,1.585,.108),(.045*k,.02*k,.02*k),'#5a1414'); m.ball(Q(0,1.72,.118),(.012*k,.018*k,.01*k),RED,n=4,m=3)
        if w: m.ball(Q(0,1.69,-.02),(.112*k,.12*k,.115*k),hair,n=8,m=5); m.ball(Q(0,1.64,-.14),(.07*k,.07*k,.06*k),hair,n=7,m=5); m.ring(Q(0,1.64,-.12),.06*k,.022*k,'#ffc62e',MATTE,axis='z',n=9,m=4)
        elif r.random()<.65: m.ball(Q(0,1.76,-.005),(.135*k,.085*k,.14*k),d,n=10,m=5); m.ring(Q(0,1.735),.115*k,.036*k,d,MATTE,n=12,m=5); m.ball(Q(.02,1.79,.125),(.025*k,.03*k,.02*k),GOLD,METAL,n=6,m=4)
        else: m.ball(Q(0,1.7,-.025),(.112*k,.115*k,.118*k),hair,n=9,m=6,bump=.2,seed=i)
        for q in(-1,1):
            up=r.random()<.72; el=Q(q*.36,1.42 if up else 1.12,.06); ha=Q(q*.27,1.76+r.uniform(-.05,.12),.12) if up else Q(q*.1,1.24,.24); m.tube([Q(q*.2,1.37),el,ha],[.055*k,.043*k,.034*k],7,s); m.ball(ha,(.045*k,.055*k,.04*k),s,n=6,m=4)
            m.ring(tuple(.8*u+.2*v for u,v in zip(ha,el)),.045*k,.012*k,GOLD,METAL,n=8,m=4)
    return m
def toran():  # the start and finish arch, 18 m wide
    m=M()
    for s in(-1,1):
        x=s*9; m.box((x,.5,0),(1.4,1,1.4),'#c9905e',bev=.05); m.tube([(x,.8,0),(x,6.2,0)],[.34,.28],10,'#a32230')
        for y in(1.6,3.4,5.2): m.ring((x,y,0),.36,.1,GOLD,METAL,n=12)
        m.loft([(x,6.2,0,.5,.5),(x,6.8,0,.55,.55),(x,7.6,0,.04,.04)],10,GOLD,METAL)
    m.box((0,6.0,0),(18,.5,.4),'#c8321f',bev=.05); m.box((0,6.5,0),(18.6,.18,.6),GOLD,METAL,bev=.04)
    for i in range(37): x=-8.6+i*.478; y=5.7-.5*abs(math.sin(i*math.pi/6)); m.ball((x,y,.1),(.13,.13,.13),['#ff9a1f','#f6e04a','#e0326a'][i%3],n=6,m=4)
    return m
def jhandi():  # a flag the rider must pass: a short pole
    m=M(); m.tube([(0,0,0),(0,3.0,0)],[.07,.05],7,'#f6ecd6'); m.ball((0,3.05,0),(.1,.1,.1),GOLD,METAL,n=8,m=5); m.add([(0,2.95,0),(0,2.0,0),(1.0,2.45,.12)],[(0,1,2),(2,1,0)],'#ff7a1f'); return m
def matka():  # a target pot on a rope, hung from y=0 down
    m=M(); m.tube([(0,0,0),(0,-1.1,0)],.014,4,'#e8d8b0'); y=-1.55; m.loft([(0,y-.38,0,.1,.1),(0,y-.2,0,.33,.33),(0,y+.02,0,.38,.38),(0,y+.24,0,.27,.27),(0,y+.36,0,.13,.13),(0,y+.46,0,.18,.18)],12,'#ffffff',colf=lambda p:(1,1,1) if not -1.62<p[1]<-1.5 else (.35,.12,.08)); return m
def frame():  # the beam the pots hang from, 11 m along x
    m=P()
    for s in(-1,1): m.tube([(s*5.6,0,0),(s*5.6,3.5,0)],[.14,.11],8,DWOOD); m.box((s*5.6,.1,0),(.7,.2,.7),STONE,bev=.03)
    m.tube([(-5.8,3.4,0),(5.8,3.4,0)],.09,8,WOOD); return m
def handi():  # one pot of the cook's stack, 0.27 high
    m=M(); m.loft([(0,0,0,.1,.1),(0,.07,0,.19,.19),(0,.15,0,.2,.2),(0,.22,0,.13,.13),(0,.27,0,.15,.15)],12,BRONZE,METAL,colf=lambda p:lin('#d99a3c') if p[1]<.2 else lin('#fff0c8')); return m
def kathi():  # a good saddle: red cloth, gold edge, raised seat
    m=M(); vs=[];fs=[]; n=11
    for j,z in enumerate((-.42,-.14,.14,.4)):
        for i in range(n): a=(i/(n-1)-.5)*4.1; vs.append((math.sin(a)*.365,1.14+math.cos(a)*.35,z))
    for j in range(3):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    m.add(vs,fs,'#b3202c',colf=lambda p:lin(GOLD) if abs(p[2])>.27 or p[1]<1.05 else lin('#b3202c')); m.ball((0,1.5,.22),(.17,.09,.08),'#7a3d1c',n=9,m=5); m.ball((0,1.52,-.24),(.2,.12,.09),'#7a3d1c',n=9,m=5); return m
# ---------- the elephant: faces +z, stands on y=0, 3 m tall ----------
SK='#756f74'; SKD='#524c54'; SKL='#a0918e'
def gaj():
    c=smooth(lambda p:mix(lin(SKD),lin(SK),ss(.9,2.3,p[1]))); b=M(); b.tube([(0,1.95,-1.55),(0,2.05,-1.3),(0,2.08,-.7),(0,1.98,0),(0,2.06,.7),(0,2.2,1.2),(0,2.25,1.5)],[.35,.78,.98,1.04,.96,.72,.4],16,SK,colf=c,flat=.92)
    b.ball((0,2.75,.55),(.55,.35,.7),SK,n=12,m=7,colf=c); b.ball((0,2.62,-.75),(.6,.36,.7),SK,n=12,m=7,colf=c)
    for s in(-1,1): b.ball((s*.55,1.75,.95),(.42,.62,.5),SK,n=10,m=7,colf=c); b.ball((s*.55,1.75,-1.0),(.46,.66,.55),SK,n=10,m=7,colf=c)
    b.tube([(0,2.3,-1.6),(0,1.9,-1.85),(0,1.2,-1.86)],[.09,.05,.035],6,SKD); b.ball((0,1.1,-1.86),(.07,.16,.05),'#1a1216',n=6,m=4)
    # head: pivot at the neck
    h=M(); hc=smooth(lambda p:mix(lin(SK),lin(SKL),ss(.15,.55,p[2])*.7)); h.ball((0,.1,.42),(.58,.68,.6),SK,n=14,m=10,colf=hc)
    for s in(-1,1):
        h.ball((s*.24,.56,.4),(.3,.26,.34),SK,n=10,m=7,colf=hc); h.ball((s*.44,.1,.78),(.06,.07,.05),'#140a08',n=8,m=5); h.ball((s*.455,.17,.77),(.09,.035,.07),SKD,n=7,m=4)
        h.tube([(s*.3,-.32,.72),(s*.36,-.62,1.05),(s*.34,-.7,1.5),(s*.24,-.5,1.85)],[.1,.09,.07,.015],8,'#fff2d8'); h.ring((s*.355,-.68,1.32),.085,.025,GOLD,METAL,n=10,axis='z')
    h.ball((0,-.36,.5),(.3,.22,.34),SKD,n=9,m=6); h.box((0,.42,.93),(.5,.5,.06),'#c8321f',bev=.02,rx=-.35); h.ball((0,.4,.98),(.12,.14,.05),GOLD,METAL,n=9,m=5)
    for i in range(5): h.ball((-.36+i*.18,.72-abs(i-2)*.03,.72),(.05,.05,.05),GOLD,METAL,n=6,m=4)
    e=M(); vs=[];fs=[]; n=12 # ear, hinge at origin, spreads to +x
    P=[(math.cos(a)*(.62+.12*math.sin(a*2)),math.sin(a)*.72-.1) for a in (i/n*2*math.pi for i in range(n))]; vs=[(.5,-.1,.05)]+[(x+.5,y,-.06*x) for x,y in P]; fs=[(0,i+1,(i+1)%n+1) for i in range(n)]+[(0,(i+1)%n+1,i+1) for i in range(n)]
    e.add(vs,fs,SK,colf=lambda p:mix(lin(SKL),lin(SK),ss(.2,.9,p[0])) if p[1]<.35 else lin(SK))
    t=M(); t.loft([(0,.06,0,1,.95),(0,-.5,0,.86,.82),(0,-1.04,0,.8,.76)],11,SK,colf=lambda p:lin(SKL) if (p[1]*9)%1<.22 else lin(SK),cap=True) # one trunk piece, scaled in the game
    l=M(); l.loft([(0,.15,0,.34,.38),(0,-.4,0,.29,.31),(0,-.85,.02,.25,.26)],12,SK); f=M(); f.loft([(0,.08,0,.25,.26),(0,-.45,0,.235,.25),(0,-.78,.02,.28,.3),(0,-.86,.03,.29,.32)],12,SK,colf=lambda p:lin(SKL) if p[1]<-.76 else mix(lin(SKD),lin(SK),ss(-.7,0,p[1])))
    for i in(-1,0,1): f.ball((i*.14,-.78,.27),(.07,.07,.05),'#e8d8c0',n=6,m=4)
    g=M(); vs=[];fs=[]; n=13 # the royal cloth over the back
    for j,z in enumerate((-.95,-.45,0,.45,.8)):
        for i in range(n): a=(i/(n-1)-.5)*3.7; vs.append((math.sin(a)*1.1,1.98+math.cos(a)*(1.14 if j in(1,2) else 1.12),z))
    for j in range(4):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    g.add(vs,fs,'#a3202e',colf=lambda p:lin(GOLD) if p[2]<-.68 or p[2]>.6 or p[1]<1.75 else lin('#a3202e'))
    for s in(-1,1):
        for i in range(6): g.ball((s*1.09,1.62,-.8+i*.31),(.05,.09,.05),GOLD,METAL,n=6,m=4)
    g.tube([(-.95,1.9,1.0),(-.55,2.75,1.15),(0,2.95,1.2),(.55,2.75,1.15),(.95,1.9,1.0),(.6,1.25,1.05),(0,1.08,1.1),(-.6,1.25,1.05),(-.95,1.9,1.0)],.05,6,GOLD,METAL,cap=False); return b,h,e,t,l,f,g
for i in range(3): reg(f'ghar{i}',ghar(i),aodist=.7,ao=.3)
for n,f,d in (('kot',kot,1.2),('dwar',dwar,1.6),('bhit',bhit,.6),('ashva',ashva,1.4),('mahal',mahal,2),('stand',stand,1.2),('dwaja',dwaja,.4),('ganna',ganna,.5),('khamb',khamb,.6),('pond',pond,.5),('jars',jars,.3),('saree',saree,.4),('saripost',saripost,.2),('khambha',khambha,.3),('rail',rail,.3),('toran',toran,.8),('jhandi',jhandi,.3),('frame',frame,.4)): reg(n,f(),aodist=d,ao=.4 if n in('kot','dwar','bhit','ashva','mahal') else .75)
for n,f in (('gannaj',gannaj),('matka',matka),('handi',handi),('kathi',kathi)): reg(n,f(),aodist=.3,ground=False,ao=.35)
reg('fans0',fans(1),aodist=.4); reg('fans1',fans(6),aodist=.4)
for n,q in zip(('gajbody','gajhead','gajear','gajtrunk','gajleg','gajfoot','gajcloth'),gaj()): reg(n,q,ground=False,ao=.45,aodist=.7)
if __name__=='__main__': main()
