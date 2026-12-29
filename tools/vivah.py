"""Part 2, Chapter 1: the wedding. The palace hall, the canopy and the holy fire, the practice ring, flower frames, the river steps, the axe and the two swords."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from yuddh import *
from yuddh import main
MAROON='#7a1f2a'; LOTUS='#e8628a'
def axe(): # parashu: a long haft, a wide crescent blade to +x, a small one behind
    m=M(); m.loft([(0,-.3,0,.024,.024),(0,.86,0,.02,.02)],9,'#5c2c14'); m.ball((0,-.32,0),(.036,.04,.036),GOLD,METAL,n=9,m=6)
    for y in(-.2,-.04,.12,.52): m.ring((0,y,0),.026,.009,GOLD,n=10,m=5)
    m.loft([(0,.6,0,.034,.034),(0,.7,0,.045,.045),(0,.82,0,.034,.034)],9,GOLD,METAL); m.loft([(0,.84,0,.03,.03),(0,.94,0,.018,.018),(0,1.04,0,.002,.002)],7,STEEL,METAL)
    n=9; top=[]; 
    for s,x0,L,hh,bow in((1,.03,.23,.25,.07),(-1,.03,.1,.075,.02)):
        vs=[];
        for i in range(n+1): t=i/n*2-1; y=.71+t*hh; x=x0+L*(1-abs(t)**2.4*.28)+bow*0; r=.71+t*hh*.3; vs+=[(s*(x0-.01),r,.022),(s*(x0-.01),r,-.022),(s*(x0+L*.6*(1-.2*t*t)),.71+t*hh*.72,.012),(s*(x0+L*.6*(1-.2*t*t)),.71+t*hh*.72,-.012),(s*x,y,0)]
        fs=[]
        for i in range(n):
            a=i*5; b=a+5; q=[(a,b,b+2,a+2),(a+2,b+2,b+4,a+4),(b+1,a+1,a+3,b+3),(b+3,a+3,a+4,b+4)]; fs+=q if s>0 else [tuple(reversed(k)) for k in q]
        m.add(vs,fs,STEEL,METAL,colf=lambda p,s=s:lin('#eef4fa') if abs(p[0])>.2 else mix(lin('#8a96a4'),lin(STEEL),min(1,abs(p[0])*5)))
    m.ball((.03,.71,.028),(.02,.03,.01),'#e01b2a',n=7,m=5); m.ball((.03,.71,-.028),(.02,.03,.01),'#e01b2a',n=7,m=5); m.tube([(0,.56,.02),(.03,.44,.05),(.01,.3,.06)],[.014,.02,.004],5,'#c8321f'); return m
def twin(): # one of the pair: short, light, curved a little forward
    m=M(); m.loft([(0,-.08,0,.019,.019),(0,.08,0,.017,.017)],8,'#3a1a2a'); m.ball((0,-.1,0),(.03,.024,.03),GOLD,METAL,n=9,m=6); m.box((0,.095,0),(.17,.026,.045),GOLD,METAL,bev=.01); m.ball((0,.1,.026),(.02,.02,.01),'#1f9a6c',n=7,m=5)
    P=[(.11,.03,0),(.26,.03,.006),(.42,.036,.02),(.56,.042,.045),(.68,.034,.075),(.8,.003,.12)]; vs=[]; fs=[]
    for y,w,x in P: vs+=[(x-w,y,0),(x+w*.2,y,.01),(x+w,y,0),(x+w*.2,y,-.01)]
    for j in range(len(P)-1):
        for i in range(4): a=j*4+i; b=j*4+(i+1)%4; fs.append((a,b,b+4,a+4))
    m.add(vs,fs,STEEL,METAL,colf=lambda p:lin('#f2f6fa') if p[0]>.03 else lin(STEEL)); m.box((.0,.27,0),(.01,.26,.024),GOLD,METAL,bev=.003); return m
def lotus(m,c,r,ax,col=LOTUS,n=8,rim=True): # flat painted flower on a wall that faces +-z
    x,y,z=c
    for i in range(n): a=i*2*PI/n; q=[(x,y,z),(x+math.sin(a-.3)*r*.62,y+math.cos(a-.3)*r*.62,z),(x+math.sin(a)*r,y+math.cos(a)*r,z),(x+math.sin(a+.3)*r*.62,y+math.cos(a+.3)*r*.62,z)]; m.add(q,[(0,1,2,3) if ax<0 else (3,2,1,0)],col if i%2 else '#fff0d8')
    m.ball((x,y,z),(r*.24,r*.24,.03),GOLD,METAL,n=8,m=4)
def bhitti(): # six metres of the palace wall, painted on both sides, with little lamps in the niches
    m=P(); H=4.3; m.box((0,H/2,0),(6.02,H,.72),CREAM,colf=lambda p:mix(lin('#dcae7c'),lin('#f6e2bc'),min(1,p[1]/3.6))); m.box((0,.5,0),(6.06,1.0,.84),MAROON,colf=lambda p:mix(lin('#521420'),lin('#8e2a30'),min(1,p[1]))); m.box((0,1.04,0),(6.06,.1,.94),GOLD,METAL)
    m.box((0,H-.16,0),(6.08,.34,1.0),'#7a2a1e',bev=.04); m.box((0,H+.06,0),(6.08,.12,1.16),GOLD,METAL); m.box((0,3.42,0),(6.04,.66,.78),LAPIS)
    for s in(-1,1):
        z=s*.365; f=s*.405
        for i in range(-3,3): x=i+.5; lotus(m,(x,3.42,f),.27,-s)
        for y in(3.05,3.8): m.box((0,y,s*.38),(6.04,.07,.07),GOLD,METAL)
        for x in(-1.5,1.5): # a niche with a lamp in it
            m.box((x,2.0,z+s*.01),(.78,1.2,.05),'#8a4a2a'); m.box((x,2.0,z+s*.03),(.6,1.02,.04),'#3a1712'); m.ball((x,2.52,z+s*.03),(.34,.28,.05),'#3a1712',n=9,m=5); m.tube([(x-.38,1.5,z+s*.06),(x-.38,2.5,z+s*.06),(x,2.95,z+s*.07),(x+.38,2.5,z+s*.06),(x+.38,1.5,z+s*.06)],.035,5,GOLD,METAL); m.box((x,1.46,z+s*.1),(.9,.08,.24),GOLD,METAL); m.ball((x,1.56,z+s*.12),(.11,.05,.09),BRONZE,METAL,n=7,m=4); m.ball((x,1.7,z+s*.12),(.035,.09,.035),'#ffc04a',GLOW,n=6,m=5)
        for x in(-3,0,3): m.box((x,2.05,s*.4),(.34,2.0,.16),'#a83a2c'); m.box((x,2.98,s*.42),(.5,.16,.22),GOLD,METAL); m.box((x,1.2,s*.42),(.46,.2,.22),GOLD,METAL); m.box((x,2.05,s*.49),(.08,1.7,.02),'#f0c860')
        for x in(-1.5,1.5): swag(m,(x-1.3,2.98,s*.5),(x+1.3,2.98,s*.5),.34,11,.07,MARI,'#c8321f')
    for i in range(-2,3): m.loft([(i*1.2,H+.1,0,.16,.16),(i*1.2,H+.34,0,.22,.16),(i*1.2,H+.62,0,.02,.02)],6,'#f0c860')
    return m
def farsh(): # the hall floor: dark red and cream stone, a border of lotus, a red carpet from the door to the king
    m=M(); y=.03; W,D=17,18; r=random.Random(4)
    def q(x0,z0,x1,z1,c,h=y): m.add([(x0,h,z0),(x0,h,z1),(x1,h,z1),(x1,h,z0)],[(0,1,2,3)],c)
    for i in range(17):
        for j in range(18):
            x,z=-W+i*2,-D+j*2; e=i in(0,16) or j in(0,17); k=r.uniform(-.08,.08); base='#6e2420' if (i+j)%2 else '#e2bd88'; c=mix(lin('#8a3a28') if e else lin(base),lin('#3a1410' if (i+j)%2 else '#fff0d0'),abs(k)*2); m.add([(x+.02,y,z+.02),(x+.02,y,z+1.98),(x+1.98,y,z+1.98),(x+1.98,y,z+.02)],[(0,1,2,3)],c)
            if not e and (i+j)%2==0: [m.add([(x+1+math.sin(a-.35)*.3,y+.004,z+1+math.cos(a-.35)*.3),(x+1,y+.004,z+1),(x+1+math.sin(a+.35)*.3,y+.004,z+1+math.cos(a+.35)*.3),(x+1+math.sin(a)*.62,y+.004,z+1+math.cos(a)*.62)],[(1,0,3,2)],'#c0603a') for a in(0,PI/2,PI,3*PI/2)]
    for s in(-1,1): q(s*15.02-.05,-D+2,s*15.02+.05,D-2,GOLD,y+.004); q(-15,s*15.9-.05,15,s*15.9+.05,GOLD,y+.004)
    for a,b,c in((-1.7,1.7,GOLD),(-1.58,1.58,'#a01c28'),(-1.1,1.1,'#b8262e')): q(a,4.2,b,D+3,c,y+.006+(1.7-b)*.004); q(a,-12.4,b,-4.2,c,y+.006+(1.7-b)*.004)
    for i in range(18):
        z=5+i*.95
        if z<D+2.6: m.ball((0,y+.012,z),(.2,.004,.2),'#ffb52a',n=6,m=4); [bead(m,(s*1.34,y+.02,z),.05,MARI[i%3]) for s in(-1,1)]
    n=56 # the ring round the canopy
    for r0,r1,c in((3.9,4.2,GOLD),(3.5,3.9,LAPIS),(0,3.5,'#c98a54')): 
        vs=[(math.sin(2*PI*i/n)*R,y+.012,math.cos(2*PI*i/n)*R) for R in(r0,r1) for i in range(n)]; m.add(vs,[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],c)
    for i in range(24): a=i*PI/12; bead(m,(math.sin(a)*3.7,y+.03,math.cos(a)*3.7),.07,'#fff4dc' if i%2 else '#ffb52a')
    for i in range(12):
        a=i*PI/6; L=[(1.3,0),(2.0,.36),(2.7,.3),(3.3,0),(2.7,-.3),(2.0,-.36)]; m.add([(math.sin(a)*r+math.cos(a)*s,y+.018,math.cos(a)*r-math.sin(a)*s) for r,s in L],[(0,1,2,3,4,5)],'#d8281f' if i%2 else '#fff4dc')
    return m
def mandap(): # the wedding canopy: four flower-wound posts, cloth and strings of flowers to a gold pot in the middle. Open above, so the fire is always seen
    m=M(); q=2.75; h=3.5
    for sx in(-1,1):
        for sz in(-1,1):
            x,z=sx*q,sz*q; m.box((x,.14,z),(.62,.28,.62),'#e0b080',bev=.04); m.loft([(x,.28,z,.17,.17),(x,.42,z,.24,.24),(x,.56,z,.13,.13)],10,GOLD,METAL); m.tube([(x,.5,z),(x,h,z)],.09,9,'#b8262e'); kalash(m,(x,h+.04,z),.62)
            for i in range(30): a=i*.9; bead(m,(x+math.sin(a)*.12,.62+i*.093,z+math.cos(a)*.12),.075,MARI[i%3] if i%5 else '#fff4dc')
            for k in range(4): m.loft([(x+sx*.34,.02+k*.24,z+sz*.34,.15-.03*k,.15-.03*k),(x+sx*.34,.2+k*.24,z+sz*.34,.17-.03*k,.17-.03*k),(x+sx*.34,.24+k*.24,z+sz*.34,.08,.08)],9,('#c8683c','#e8a04a')[k%2],METAL if k%2 else MATTE)
    for a,b in(((-q,-q),(q,-q)),((q,-q),(q,q)),((q,q),(-q,q)),((-q,q),(-q,-q))):
        A,B=Vector((a[0],h-.05,a[1])),Vector((b[0],h-.05,b[1])); m.tube([A,B],.06,6,GOLD,METAL); o=Vector(((a[0]+b[0])/2,0,(a[1]+b[1])/2)).normalized()*.05
        for i in range(3): u,v=A.lerp(B,i/3),A.lerp(B,(i+1)/3); swag(m,u,v,.42,9,.075,MARI,'#c8321f')
        for i in range(12): u,v=A.lerp(B,i/12),A.lerp(B,(i+1)/12); w=(u+v)/2; m.add([u+o,v+o,v+o-Vector((0,.2,0)),w+o-Vector((0,.42,0)),u+o-Vector((0,.2,0))],[(0,1,2,3,4),(4,3,2,1,0)],('#c8182a','#ffb52a')[i%2])
    for sx in(-1,1):
        for sz in(-1,1): # cloth ribbons to the middle
            for j in range(6):
                t0,t1=j/6,(j+1)/6; f=lambda t:Vector((sx*q*(1-t),h-.05+.95*t-.62*math.sin(PI*t)*.6,sz*q*(1-t))); s=Vector((sx*.7071,0,-sz*.7071)); w=lambda t:.5-.38*t; c=('#d8283a','#ffb030','#fff0d8'); 
                for k in range(3): a0,a1=(k/3-.5)*2,((k+1)/3-.5)*2; m.add([f(t0)+s*w(t0)*a0,f(t0)+s*w(t0)*a1,f(t1)+s*w(t1)*a1,f(t1)+s*w(t1)*a0],[(0,1,2,3),(3,2,1,0)],c[k])
    m.ring((0,h+.88,0),.2,.05,GOLD,METAL,n=12,m=5); kalash(m,(0,h+.86,0),.8); [m.tube([(math.sin(a)*.18,h+.86,math.cos(a)*.18),(math.sin(a)*.2,h+.3+.1*(i%2),math.cos(a)*.2)],.02,4,MARI[i%3]) for i,a in enumerate([k*PI/3 for k in range(6)])]
    return m
def agnikund(): # the brick fire pit, three steps, logs in a square, ghee pots at the corners
    m=M()
    for w,y,c in((1.9,.1,'#a8432a'),(1.5,.26,'#c9603a'),(1.12,.42,'#a8432a')): m.box((0,y,0),(w,.2,w),c,bev=.02); m.box((0,y+.1,0),(w+.04,.03,w+.04),'#fff0d8',bev=.004)
    m.box((0,.535,0),(.84,.02,.84),'#2a1410',bev=0); m.ball((0,.53,0),(.36,.09,.36),'#ff7a1a',GLOW,n=9,m=4,bump=.3)
    for k in range(4):
        y=.56+.085*k; 
        for s in(-1,1): m.tube([(-.4,y,s*.24),(.4,y,s*.24)] if k%2==0 else [(s*.24,y,-.4),(s*.24,y,.4)],.045,6,'#5a3018' if k<2 else '#7a4a26')
    for sx in(-1,1):
        for sz in(-1,1): x,z=sx*.78,sz*.78; m.loft([(x,.2,z,.07,.07),(x,.3,z,.12,.12),(x,.4,z,.05,.05),(x,.44,z,.08,.08)],9,GOLD,METAL)
    for i in range(4):
        a=i*PI/2; [bead(m,(math.sin(a)*.97+math.cos(a)*(j*.2-.8),.23,math.cos(a)*.97-math.sin(a)*(j*.2-.8)),.055,MARI[j%3]) for j in range(9)]
    return m
def akhada2(): # the practice ring: raked sand, a rope of flowers, and the maze of the Chakravyuh drawn in white
    m=M(); n=52; Rr=(1.2,2.6,4,5.4,6.8,8.2,9.6); vs=[(0,.045,0)]+[(math.sin(2*PI*i/n)*R,.045,math.cos(2*PI*i/n)*R) for R in Rr for i in range(n)]; fs=[(0,1+i,1+(i+1)%n) for i in range(n)]
    for k in range(len(Rr)-1): fs+=[(1+k*n+i,1+(k+1)*n+i,1+(k+1)*n+(i+1)%n,1+k*n+(i+1)%n) for i in range(n)]
    m.add(vs,fs,SAND,colf=lambda p:mix(lin('#c98f56'),lin('#f0c88c'),.5+.35*math.sin(math.hypot(p[0],p[2])*3.1)+.1*math.sin(p[0]*2)))
    for k in range(5): # broken rings with one door in each: the maze
        R=2+k*1.45; gap=k*2.3; N_=30+k*8
        for i in range(N_):
            a0=2*PI*i/N_; a1=2*PI*(i+.72)/N_
            if abs(((a0-gap+PI)%(2*PI))-PI)<.42/R*1.7: continue
            m.add([(math.sin(a0)*(R-.06),.056,math.cos(a0)*(R-.06)),(math.sin(a0)*(R+.06),.056,math.cos(a0)*(R+.06)),(math.sin(a1)*(R+.06),.056,math.cos(a1)*(R+.06)),(math.sin(a1)*(R-.06),.056,math.cos(a1)*(R-.06))],[(0,1,2,3)],'#fff8ea')
    m.ring((0,.1,0),9.7,.13,'#a8432a',MATTE,n=56,m=5); [bead(m,(math.sin(i*2*PI/84)*9.7,.26,math.cos(i*2*PI/84)*9.7),.11,MARI[i%3] if i%7 else '#fff4dc') for i in range(84)]
    for i in range(8): a=i*PI/4+PI/8; x,z=math.sin(a)*9.95,math.cos(a)*9.95; m.tube([(x,0,z),(x,1.15,z)],.045,6,'#b8262e'); m.ball((x,1.2,z),(.09,.1,.09),GOLD,METAL,n=7,m=5); m.add([(x,1.12,z),(x+.5,.96,z+.06),(x,.8,z)],[(0,1,2),(2,1,0)],('#ff9a1f','#c8182a')[i%2])
    return m
def jhar(): # a flower frame, 9.4 wide between its posts: strings of marigold you walk under
    m=P(); h=3.6
    for s in(-1,1): m.box((s*4.7,.15,0),(.5,.3,.5),'#e0b080'); m.tube([(s*4.7,.2,0),(s*4.7,h+.2,0)],.08,7,'#b8262e'); m.ball((s*4.7,h+.3,0),(.13,.15,.13),GOLD,METAL,n=7,m=5); [bead(m,(s*4.7+math.sin(i*.9)*.1,.5+i*.17,math.cos(i*.9)*.1),.085,MARI[i%3]) for i in range(18)]
    m.tube([(-4.7,h,0),(4.7,h,0)],.05,6,GOLD,METAL)
    for i in range(5): a,b=-4.7+i*1.88,-4.7+(i+1)*1.88; swag(m,(a,h-.04,0),(b,h-.04,0),.5,10,.085,MARI,'#c8321f')
    for i in range(1,24):
        x=-4.7+i*9.4/24; L=.42+.5*abs(math.cos(i*1.31))+(.5 if abs(x)>2.6 else 0); [bead(m,(x,h-.12-j*.15,.02),.06,(MARI[i%3],'#fff4dc')[j%4==3]) for j in range(int(L/.15))]
    return m
def sthambh(): # a pillar of the hall, 4.3 high: lotus foot, painted shaft, lions' bracket
    m=M(); H=4.3; m.box((0,.12,0),(1.0,.24,1.0),'#e0b080',bev=.04); m.loft([(0,.24,0,.4,.4),(0,.4,0,.52,.52),(0,.56,0,.34,.34)],14,LOTUS,colf=lambda p:lin('#fff0d8') if math.sin(math.atan2(p[0],p[2])*10)>0 else lin(LOTUS)); m.loft([(0,.54,0,.3,.3),(0,H-.8,0,.25,.25)],14,CRIM,colf=lambda p:lin(GOLD) if (p[1]*.9+math.atan2(p[0],p[2])/PI*.5)%.9<.12 else lin('#a3222a'))
    for y in(.6,1.5,2.5,3.4): m.ring((0,y,0),.28,.055,GOLD,METAL,n=14,m=5)
    m.loft([(0,H-.86,0,.25,.25),(0,H-.66,0,.46,.46),(0,H-.5,0,.32,.32)],14,GOLD,METAL); m.box((0,H-.34,0),(1.3,.3,.62),'#7a2a1e',bev=.05); m.box((0,H-.1,0),(1.6,.2,.9),GOLD,METAL,bev=.03)
    for i in range(20): a=i*2*PI/20; bead(m,(math.sin(a)*.34,2.0-.16*math.sin(a*5)**2,math.cos(a)*.34),.075,MARI[i%3])
    return m
def toota6(): # what the giant leaves of a pillar
    m=M(); r=random.Random(6); m.box((0,.12,0),(1.0,.24,1.0),'#e0b080',bev=.04); m.loft([(0,.24,0,.4,.4),(0,.4,0,.52,.52),(0,.56,0,.34,.34)],14,LOTUS); m.loft([(0,.54,0,.3,.3),(.02,.95,0,.29,.28),(.06,1.2,.03,.16,.2)],9,'#a3222a',colf=lambda p:lin('#d8b48a') if p[1]>.94 else lin('#a3222a'))
    q=M(); q.loft([(0,0,0,.28,.28),(0,1.7,0,.25,.25)],10,'#a3222a'); [q.ring((0,y,0),.27,.05,GOLD,METAL,n=10,m=4) for y in(.3,1.2)]; m.join(q,(.5,.28,.5),rz=-1.5,ry=.7)
    for i in range(12): a=r.uniform(0,6.28); d=r.uniform(.6,1.7); s=r.uniform(.12,.34); m.box((math.sin(a)*d,s*.4,math.cos(a)*d),(s,s*.8,s*.9),r.choice(('#d8b48a','#a3222a','#e0b080','#c89a6a')),bev=.03,ry=r.uniform(0,3),rz=r.uniform(-.4,.4))
    return m
def deepak(): # a tall bronze lamp stand, seven little bowls: the fire is drawn by the game at 1.75
    m=M(); m.loft([(0,0,0,.34,.34),(0,.08,0,.32,.32),(0,.16,0,.14,.14),(0,.24,0,.18,.18),(0,.3,0,.06,.06)],16,GOLD,METAL); m.loft([(0,.28,0,.045,.045),(0,1.5,0,.04,.04)],10,BRONZE,METAL)
    for y in(.55,.95,1.3): m.loft([(0,y-.05,0,.05,.05),(0,y,0,.1,.1),(0,y+.05,0,.05,.05)],10,GOLD,METAL)
    m.loft([(0,1.48,0,.06,.06),(0,1.54,0,.26,.26),(0,1.62,0,.33,.33),(0,1.6,0,.24,.24)],16,GOLD,METAL); m.loft([(0,1.6,0,.05,.05),(0,1.8,0,.03,.03),(0,1.92,0,.06,.06),(0,2.04,0,.004,.004)],8,GOLD,METAL)
    for i in range(7): a=i*2*PI/7; m.ball((math.sin(a)*.3,1.65,math.cos(a)*.3),(.05,.025,.05),BRONZE,METAL,n=7,m=4)
    return m
def sopan(): # broad stone steps into the river, going down to -z, small shrines at the sides
    m=P(); r=random.Random(2); W=15
    for i in range(7): y=.6-.15*i; z=3.4-1.05*i; m.box((0,y-.3,z),(W,.6,1.12),'#c9a878',bev=.03,colf=lambda p,y=y:mix(lin('#5a4634'),lin('#dcbc8c'),max(0,min(1,(p[1]-y+.32)*3))))
    for i in range(7):
        for k in range(6): x=-W/2+(k+.5)*W/6+(i%2)*.7; m.box((x,.6-.15*i+.002,3.4-1.05*i),(.03,.012,1.1),'#7a5a3c',bev=0)
    for s in(-1,1):
        x=s*(W/2+.5); m.box((x,.3,1.2),(1.0,1.5,5.2),'#b8906a',bev=.05); m.box((x,1.1,1.2),(1.2,.14,5.4),'#e0c090',bev=.03); m.loft([(x,1.16,-.9,.42,.42),(x,1.9,-.9,.38,.38),(x,2.2,-.9,.5,.5),(x,3.0,-.9,.16,.16)],8,'#d8a878'); kalash(m,(x,2.96,-.9),.5); m.box((x-s*.36,1.5,-.9),(.1,.5,.34),'#2a1410'); m.ball((x-s*.42,1.36,-.9),(.05,.08,.05),'#ffb347',GLOW,n=6,m=4)
        for j in range(4): m.ball((x,1.22,.3+j*.9),(.1,.05,.1),'#c8683c',n=7,m=4); m.ball((x,1.31,.3+j*.9),(.03,.07,.03),'#ffc04a',GLOW,n=5,m=4)
    return m
def mithai(): # a low table and a tray of laddus
    m=M(); m.box((0,.5,0),(1.3,.08,.9),'#8a5a34',bev=.02); [m.tube([(sx*.55,0,sz*.35),(sx*.5,.48,sz*.32)],.045,6,'#6b3a1e') for sx in(-1,1) for sz in(-1,1)]; m.box((0,.545,0),(1.36,.02,.96),'#c8182a',bev=0); teeth(m,(-.68,.54,.48),(.68,.54,.48),.18,9,('#ffb52a','#c8182a')); teeth(m,(-.68,.54,-.48),(.68,.54,-.48),.18,9,('#ffb52a','#c8182a'))
    m.loft([(0,.56,0,.3,.3),(0,.6,0,.44,.38),(0,.63,0,.46,.4),(0,.61,0,.4,.34)],18,GOLD,METAL); k=0
    for R,y,n in((.3,.67,10),(.17,.67,6),(.2,.77,7),(.07,.77,3),(.08,.86,3),(0,.94,1)):
        for i in range(n): a=i*2*PI/max(1,n)+y*3; m.ball((math.sin(a)*R,y,math.cos(a)*R*.86),.066,('#f0a02a','#ffb83c','#e8902a')[k%3],n=7,m=5); k+=1
    return m
def latkan(): # a hanging clay lamp on a string of flowers, for Vanya's game. The middle of the bowl is at the origin
    m=M(); [bead(m,(0,.2+j*.13,0),.05,MARI[j%3]) for j in range(6)]; [m.tube([(math.sin(a)*.2,.05,math.cos(a)*.2),(0,.24,0)],.012,4,GOLD,METAL) for a in(0,2.1,4.2)]; m.loft([(0,-.16,0,.06,.06),(0,-.1,0,.19,.19),(0,.04,0,.25,.25),(0,.03,0,.19,.19)],12,'#c8683c'); m.ring((0,.0,0),.25,.02,'#fff0d8',MATTE,n=12,m=4); m.ball((0,.1,0),(.1,.16,.1),'#ffc04a',GLOW,n=8,m=6); m.ball((0,-.22,0),(.04,.08,.04),'#c8182a',n=6,m=4); return m
def rassi6(): # the rope the lamps hang from, 15 m, between two painted poles
    m=M()
    for s in(-1,1): m.tube([(s*7.5,0,0),(s*7.5,3.5,0)],.09,8,'#b8262e'); m.ball((s*7.5,3.6,0),(.15,.17,.15),GOLD,METAL,n=8,m=5); [m.ring((s*7.5,y,0),.1,.03,GOLD,METAL,n=8,m=4) for y in(.5,1.6,2.7)]
    m.tube([(-7.5+i*1.25,3.36-.2*math.sin(PI*i/12),0) for i in range(13)],.028,5,'#e8d8b0'); return m
for n,f in (('axe',axe),('twin',twin)): reg(n,f(),ao=.3,ground=False,aodist=.15,angle=35)
for n,f,a,d in (('bhitti',bhitti,.5,.7),('mandap',mandap,.35,.6),('agnikund',agnikund,.5,.4),('jhar',jhar,.3,.4),('sthambh',sthambh,.45,.7),('toota6',toota6,.5,.6),('deepak',deepak,.35,.4),('sopan',sopan,.5,.8),('mithai',mithai,.45,.3),('rassi6',rassi6,.3,.4)): reg(n,f(),ao=a,aodist=d,rays=14)
reg('farsh',farsh(),ao=0,ground=False,rays=1); reg('akhada2',akhada2(),ao=.2,ground=False,aodist=.3,rays=8); reg('latkan',latkan(),ao=.3,ground=False,aodist=.2)
if __name__=='__main__': main()
