"""Part 2, Chapter 2: Hastinapur. The great gate and its falling bars, the palace, tall houses, stone elephants, the boats, the iron chariot, the dice, Karna's sun."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from vivah import *
from vivah import main
NIGHTB='#23305e'; ROSEW='#f3cfa6'; PALE='#fbe6c2'; COALR='#2b1a22'; LOHA='#4c535f'; EMBER='#ff7a1a'; TEAL='#1d7f78'
def hstone(m,q,k=1,cloth=CRIM,col='#d9c3a0'): # a carved elephant facing +z, feet at q, 2.6 high for k=1
    x,y,z=q; C=lambda p:mix(lin('#8d7354'),lin(col),max(0,min(1,(p[1]-y)/(2.1*k)))); e=lambda a,r,**o: m.ball((x+a[0]*k,y+a[1]*k,z+a[2]*k),tuple(v*k for v in r),col,colf=C,**o); t=lambda P,r,n=7,**o: m.tube([(x+a*k,y+b*k,z+c*k) for a,b,c in P],[v*k for v in r],n,o.pop('col',col),**({'colf':C} if 'flag' not in o else {}),**o)
    e((0,1.62,-.35),(.78,.72,1.12),n=12,m=8); e((0,2.02,.82),(.52,.56,.5),n=10,m=7); e((0,2.32,.72),(.36,.3,.32),n=8,m=5)
    for s in(-1,1):
        for b in(-.95,.38): t([(s*.42,1.3,b),(s*.43,.6,b+.02),(s*.43,0,b+.04)],[.3,.24,.29],8); [e((s*.43+(j-1)*.14,.06,b+.27),(.06,.06,.05),n=5,m=3) for j in range(3)]
        m.add([(x+s*.42*k,y+2.4*k,z+.72*k),(x+s*1.0*k,y+2.46*k,z+.5*k),(x+s*1.1*k,y+1.95*k,z+.42*k),(x+s*.84*k,y+1.5*k,z+.5*k),(x+s*.46*k,y+1.72*k,z+.74*k)],[(0,1,2,3,4),(4,3,2,1,0)],mix(lin(col),lin('#9c7c58'),.35)); t([(s*.24,1.72,1.14),(s*.3,1.46,1.42),(s*.26,1.48,1.72)],[.075,.06,.015],6,col=PALE,flag=MATTE); m.ring((x+s*.28*k,y+1.54*k,z+1.34*k),.085*k,.025*k,GOLD,METAL,n=8,m=4,axis='z'); e((s*.37,2.12,1.14),(.045,.05,.03),n=5,m=3)
    t([(0,1.9,1.2),(0,1.4,1.46),(0,.8,1.44),(0,.42,1.6),(0,.52,1.86),(0,.72,1.88)],[.24,.19,.14,.11,.09,.07],8)
    m.box((x,y+2.0*k,z-.35*k),(1.66*k,.75*k,1.3*k),cloth,bev=.1*k); m.box((x,y+1.66*k,z-.35*k),(1.72*k,.12*k,1.36*k),GOLD,METAL,bev=.02*k); m.box((x,y+2.36*k,z-.35*k),(.9*k,.12*k,.9*k),GOLD,METAL,bev=.04*k); m.add([(x-.3*k,y+2.55*k,z+.95*k),(x+.3*k,y+2.55*k,z+.95*k),(x,y+2.0*k,z+1.36*k)],[(0,2,1),(1,2,0)],cloth); m.ball((x,y+2.36*k,z+1.12*k),(.09*k,.1*k,.05*k),GOLD,METAL,n=7,m=4)
def airavat(): # on a painted stone block, 4.4 high
    m=M(); m.box((0,.2,0),(2.7,.4,3.5),'#a8583a',bev=.05); m.box((0,.8,0),(2.4,.9,3.2),'#e6c594',bev=.04,colf=lambda p:mix(lin('#a8744a'),lin('#f0d6a6'),p[1])); m.box((0,1.3,0),(2.6,.16,3.4),CRIM,bev=.03); m.box((0,.46,0),(2.5,.08,3.3),GOLD,METAL,bev=.01)
    for s in(-1,1): [lotus(m,(x,.84,s*1.615),.3,-s,'#d8485a') for x in(-.7,0,.7)]; [m.box((s*1.21,.84,z),(.03,.5,.5),TEAL if i%2 else '#d8481f',bev=.01) for i,z in enumerate((-1.05,-.35,.35,1.05))]
    hstone(m,(0,1.38,0),1.12); return m
def tower(m,x,z,w,d,H,base=PALE): # one tower of a wall, painted
    C=lambda p:mix(lin('#94603c'),lin(base),max(0,min(1,(p[1]+.3)/6))); m.box((x,.6,z),(w+.5,1.2,d+.5),'#8a4a30',bev=.06); m.loft([(x,1.1,z,w*.707,d*.707),(x,H,z,w*.64,d*.64)],4,base,colf=C,phase=PI/4)
    for y in(1.3,H*.36,H*.68): m.box((x,y,z),(w*1.0,.3,d*1.0),CRIM if y>2 else GOLD,MATTE if y>2 else METAL,bev=.03)
def mahadwar(): # the great gate, towers 17 high, a way 10.6 wide between them. The falling bars run in the slot in the middle
    m=M(); H=15.5
    for s in(-1,1):
        x=s*9; tower(m,x,0,7.2,5.8,H); m.box((x,H+.2,0),(7.4,.5,6.2),CRIM,bev=.05); m.box((x,H-.35,0),(6.9,.5,5.7),GOLD,METAL,bev=.03)
        for a in(-1,1):
            for b in(-1,1): m.tube([(x+a*2.4,H+.4,b*1.9),(x+a*2.4,H+2.4,b*1.9)],.2,7,'#9c2a24')
        m.box((x,H+2.5,0),(6.6,.35,5.4),'#7a2a1e',bev=.05); m.loft([(x,H+2.6,0,2.9,2.4),(x,H+3.3,0,3.1,2.6),(x,H+4.4,0,2.0,1.7),(x,H+5.2,0,.4,.4),(x,H+6.4,0,.02,.02)],16,GOLD,METAL)
        for q in(-1,1):
            z=q*2.84; gable(m,(x,7.3,z),2.7,2.9,0 if q>0 else PI); gable(m,(x,11.2,q*2.76),2.1,2.5,0 if q>0 else PI); m.box((x,4.3,q*2.86),(4.6,3.9,.24),'#b0402c',bev=.03); m.box((x,4.3,q*2.99),(4.0,3.3,.06),'#f2dcae',bev=.02); m.box((x,7.0,q*2.8),(4.8,.24,.6),GOLD,METAL,bev=.02)
            h=M(); hstone(h,(0,0,0),1); h.v=[(a,b,c*.34) for a,b,c in h.v]; m.join(h,(x,2.72,q*3.0),ry=0 if q>0 else PI,sc=1.16) # half a carved elephant comes out of the wall
        for y in(1.8,3.6,5.4,7.2,9): m.box((s*5.36,y,0),(.34,.16,4.6),GOLD,METAL,bev=.02)
    m.box((0,10.9,0),(11.6,3.4,3.2),PALE,bev=.06); m.box((0,9.3,0),(11.2,.34,3.7),CRIM,bev=.04); m.box((0,12.7,0),(12,.34,3.9),CRIM,bev=.04)
    for q in(-1,1):
        z=q*1.64; [lotus(m,(x,11.0,z),.62,-q,'#c8323f') for x in(-4.4,-2.9,2.9,4.4)]; m.ball((0,11.1,z),(1.25,1.25,.16),GOLD,METAL,n=20,m=8); [m.add([(math.sin(a-.14)*1.2,11.1+math.cos(a-.14)*1.2,z),(math.sin(a+.14)*1.2,11.1+math.cos(a+.14)*1.2,z),(math.sin(a)*1.75,11.1+math.cos(a)*1.75,z)],[(0,1,2),(2,1,0)],GOLD if i%2 else '#ff9a1f') for i,a in enumerate([k*PI/8 for k in range(16)])]
        swag(m,(-5.3,9.1,q*1.9),(5.3,9.1,q*1.9),1.0,30,.13,MARI,'#c8321f')
    for i in range(9): m.box((-4.8+i*1.2,13.3,0),(.7,.9,.7),PALE if i%2 else CRIM,bev=.04)
    for i in range(3): x=-2.8+i*2.8; m.loft([(x,13.0,0,.9,.9),(x,14.0,0,1.0,1.0),(x,14.9,0,.5,.5),(x,15.4,0,.1,.1),(x,16.2,0,.01,.01)],12,GOLD,METAL)
    return m
def jali7(): # the bars that fall: 10.5 wide, 9.3 high, iron points at the bottom (y=0)
    m=M()
    for i in range(11): x=-5+i*1.0; m.box((x,4.9,0),(.17,8.8,.2),LOHA,METAL,bev=.03); m.loft([(x,.62,0,.13,.13),(x,.5,0,.17,.17),(x,0,0,.01,.01)],6,'#8c96a6',METAL)
    for y in(1.1,3.0,4.9,6.8,8.7): m.box((0,y,0),(10.6,.24,.28),'#5a3420',bev=.03); [m.ball((-5+i*1.0,y,q*.17),(.075,.075,.04),BRONZE,METAL,n=6,m=3) for i in range(11) for q in(-1,1)]
    m.box((0,9.3,0),(10.8,.5,.5),'#5a3420',bev=.05); [m.ring((s*4,9.75,0),.24,.07,LOHA,METAL,axis='z',n=10,m=5) for s in(-1,1)]; return m
def prasad(): # the palace of the Kurus: 46 wide, three floors, a great tower. Steps towards +z
    m=P(); C=lambda a,b,h0,h1:(lambda p:mix(lin(a),lin(b),max(0,min(1,(p[1]-h0)/(h1-h0)))))
    m.box((0,1.3,0),(46,2.6,17),'#b8744a',colf=C('#8a4c30','#d89a64',0,2.6)); m.box((0,2.65,0),(46.6,.3,17.6),GOLD,METAL)
    for i in range(8): m.box((0,.17+i*.33,11.2-i*.42),(13-i*.2,.34,.8),'#e8c594')
    for s in(-1,1): m.box((s*7.4,1.5,10.0),(1.5,3.0,4.0),'#c98a5a'); kalash(m,(s*7.4,3.0,11.2),2.2)
    for i in range(18):
        x=-21.4+i*2.52
        if abs(x)>8.4: lotus(m,(x,1.35,8.53),.62,-1,('#e8628a','#fff0d8')[i%2])
    def floor(y,w,d,h,n,zf): # one floor: wall, lit windows, pillars in front, a red eave with gold points
        m.box((0,y+h/2,-1.2),(w,h,d),ROSEW,colf=C('#dca274','#fff0d2',y,y+h))
        for i in range(n):
            x=-w/2+w*(i+.5)/n; mid=abs(x)<w/n*.6
            arch(m,x,y+.1,-1.2+d/2,1,w/n*(.62 if not mid else .74),h*(.7 if not mid else .84),CRIM if i%2 else TEAL,'#ffb04a',GLOW); m.box((x,y+h*.36,-1.2+d/2+.12),(.09,h*.7,.06),DWOOD); m.box((x,y+h*.4,-1.2+d/2+.12),(w/n*.6,.08,.06),DWOOD)
        for i in range(n+1): x=-w/2+w*i/n; m.loft([(x,y,zf,.42,.42),(x,y+.35,zf,.5,.5),(x,y+.6,zf,.3,.3),(x,y+h-.7,zf,.25,.25),(x,y+h-.4,zf,.5,.5),(x,y+h-.1,zf,.34,.34)],8,CRIM,colf=lambda p,y=y,h=h:lin(GOLD) if p[1]<y+.6 or p[1]>y+h-.75 else lin('#a8262c'))
        m.box((0,y+h+.12,-1.2+(zf-(-1.2+d/2))/2),(w+2,.34,d+(zf-(-1.2+d/2))+1.6),'#8a2a20'); m.box((0,y+h+.36,-1.2+(zf-(-1.2+d/2))/2),(w+2.4,.16,d+(zf-(-1.2+d/2))+2),GOLD,METAL); m.box((0,y+h+.46,-1.2+(zf-(-1.2+d/2))/2),(w+1.7,.08,d+(zf-(-1.2+d/2))+1.3),'#b0603c'); teeth(m,(-w/2-1,y+h-.05,zf+.85),(w/2+1,y+h-.05,zf+.85),.55,int(w*1.1),('#ffb52a','#c8182a',TEAL))
    floor(2.8,43,11,5.4,13,6.4); floor(8.9,31,9,4.6,9,5.0); floor(14.2,18,7,4.0,5,3.8)
    def dome(x,y,z,k,flag=METAL,col=GOLD): m.loft([(x,y,z,k,k),(x,y+k*.5,z,k*1.14,k*1.14),(x,y+k*1.1,z,k*.84,k*.84),(x,y+k*1.6,z,k*.2,k*.2),(x,y+k*1.75,z,k*.26,k*.26),(x,y+k*2.4,z,.02,.02)],16,col,flag)
    for x,y,z,k in((-19.5,8.7,-1,2.0),(19.5,8.7,-1,2.0),(-13,14.0,-1,1.7),(13,14.0,-1,1.7),(-6.6,18.7,-1,1.5),(6.6,18.7,-1,1.5)): m.box((x,y+.5,z),(k*2.2,1.0,k*2.2),CRIM); dome(x,y+1.0,z,k)
    for i in range(6): k=1-i*.13; m.box((0,19.2+i*1.15,-1.2),(6.4*k,1.0,6.0*k),ROSEW if i%2==0 else CRIM); m.box((0,19.75+i*1.15,-1.2),(6.9*k,.16,6.5*k),GOLD,METAL)
    dome(0,26.2,-1.2,1.5); gable(m,(0,19.0,1.9),3.4,3.6); [cloth4(m,[(x-.8,y,z),(x+.8,y,z),(x+.8,y-h,z+.1),(x-.8,y-h,z+.1)],'#c8182a',[GOLD,'#b8202c','#c8323f','#b8202c',GOLD],5) or teeth(m,(x-.8,y-h,z+.1),(x+.8,y-h,z+.1),.5,3,(GOLD,'#b8202c')) for x,y,h,z in((-9.9,7.9,3.6,6.95),(9.9,7.9,3.6,6.95),(-5.2,13.2,2.9,5.5),(5.2,13.2,2.9,5.5))]; return m
def bhavan(k): # a tall house of the rich city, 8.7 square, both long faces alike
    m=P(); base=('#f7dcae','#eba982')[k]; trim=(CRIM,TEAL)[k]; hh=((3.9,3.4,3.0),(4.2,3.6))[k]; y=0; w=8.5
    m.box((0,.45,0),(8.75,.9,8.75),'#9c5434'); m.box((0,.93,0),(8.8,.1,8.8),PALE)
    for f,h in enumerate(hh):
        W=w-f*.9; m.box((0,y+h/2,0),(W,h,W),base,colf=lambda p,y=y,h=h,f=f:mix(lin('#b87448') if f==0 else lin('#e0a878'),lin(base),max(0,min(1,(p[1]-y)/h*1.6)))); m.box((0,y+h-.1,0),(W+.9,.26,W+.9),trim); m.box((0,y+h+.08,0),(W+1.1,.1,W+1.1),GOLD,METAL); m.box((0,y+h+.14,0),(W+.8,.04,W+.8),'#c07a50')
        for s in(-1,1):
            z=s*W/2; n=3 if f==0 else 4
            for i in range(n):
                x=-W/2+W*(i+.5)/n
                if f==0 and i==1: arch(m,x,.1,z,s,1.7,2.7,GOLD,'#4a2214'); [m.box((x+q*.3,1.3,z+s*.1),(.06,2.4,.05),GOLD) for q in(-1,0,1)]; [m.box((x,.32-.12*j,z+s*(.3+.3*j)),(2.4+.3*j,.24,.6),'#e0b080') for j in range(2)]
                else: arch(m,x,y+(1.3 if f==0 else .7),z,s,1.15 if f==0 else .95,1.7,trim,'#ffab44',PANE); m.box((x,y+(1.2 if f==0 else .62),z+s*.16),(1.5 if f==0 else 1.2,.1,.32),PALE); m.box((x,y+(2.0 if f==0 else 1.4),z+s*.1),(.05,1.4,.05),DWOOD)
            if f: # a balcony with cloth and a striped shade
                m.box((0,y+.12,z+s*.62),(W+.2,.16,1.1),WOOD); m.box((0,y+.78,z+s*1.12),(W+.2,.09,.1),DWOOD); [m.box((-W/2+i*W/9,y+.45,z+s*1.12),(.09,.6,.09),trim if i%2 else GOLD) for i in range(10)]
                for i in range(8): a,b=-W/2+W*i/8,-W/2+W*(i+1)/8; m.add([(a,y+h-.2,z+s*.1),(b,y+h-.2,z+s*.1),(b,y+h-.75,z+s*1.35),(a,y+h-.75,z+s*1.35),((a+b)/2,y+h-1.0,z+s*1.37)],[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],('#c8182a','#ffcf6a')[i%2] if k==0 else ('#1d7f78','#ffe9c0')[i%2])
                m.box(((-1.9,1.7)[f%2],y+.5,z+s*1.18),(1.1,.75,.03),('#e01f62','#2f62b8')[f%2]); m.box(((-1.9,1.7)[f%2],y+.18,z+s*1.185),(1.1,.09,.035),GOLD)
            else: swag(m,(-3.9,y+h-.35,z+s*.28),(0,y+h-.35,z+s*.28),.4,12,.075,MARI,None); swag(m,(0,y+h-.35,z+s*.28),(3.9,y+h-.35,z+s*.28),.4,12,.075,MARI,None)
        for s in(-1,1): [lotus2(m,(s*(W/2+.01),y+h*.55,z),.5,s,('#c8323f','#2f7f86')[(i+f)%2]) for i,z in enumerate((-2.4,0,2.4))]
        y+=h
    W=w-(len(hh)-1)*.9
    y+=.1
    if k==0: [m.tube([(a*1.5,y,b*1.5),(a*1.5,y+1.7,b*1.5)],.13,6,CRIM) for a in(-1,1) for b in(-1,1)]; m.box((0,y+1.8,0),(3.9,.2,3.9),trim); m.loft([(0,y+1.9,0,1.7,1.7),(0,y+2.5,0,1.8,1.8),(0,y+3.3,0,1.0,1.0),(0,y+3.7,0,.2,.2),(0,y+4.4,0,.01,.01)],12,GOLD,METAL)
    else:
        for i in range(8): [m.box((-W/2+.3+i*(W-.6)/7,y+.4,s*(W/2+.3)),(.55,.7,.24),base if i%2 else trim) for s in(-1,1)]
        [m.box((s*(W/2+.3),y+.4,-W/2+.3+i*(W-.6)/7),(.24,.7,.55),base if i%2 else trim) for s in(-1,1) for i in range(8)]; pot(m,-2,y,1.4,1.3,'#c9682c',False); pot(m,-1.2,y,2.0,1.1,'#a34a22',False); [m.box((1.8,y+.7+.02*j,-1+j*1.3),(2.2,.03,.9),('#ff8a1f','#d81f5a')[j]) for j in range(2)]
    return m
def lotus2(m,c,r,sx,col): # a painted flower on a side wall
    x,y,z=c; x+=.02*sx
    for i in range(8): a=i*PI/4; q=[(x,y,z),(x,y+math.cos(a-.3)*r*.62,z+math.sin(a-.3)*r*.62),(x,y+math.cos(a)*r,z+math.sin(a)*r),(x,y+math.cos(a+.3)*r*.62,z+math.sin(a+.3)*r*.62)]; m.add(q,[(3,2,1,0) if sx<0 else (0,1,2,3)],col if i%2 else '#fff0d8')
def chattri(): # four posts and a frame of flowers and cloth over the dice table, open above
    m=M(); q=2.5; h=3.1
    for a in(-1,1):
        for b in(-1,1): pillar(m,(a*q,0,b*q),h,.15,'#1d3f7a'); kalash(m,(a*q,h+.02,b*q),.7)
    for a,b in(((-q,-q),(q,-q)),((q,-q),(q,q)),((q,q),(-q,q)),((-q,q),(-q,-q))): m.tube([(a[0],h-.2,a[1]),(b[0],h-.2,b[1])],.07,6,GOLD,METAL); teeth(m,(a[0],h-.22,a[1]),(b[0],h-.22,b[1]),.55,10,('#1d3f7a','#ffb52a')); [swag(m,(a[0]+(b[0]-a[0])*i/2,h-.3,a[1]+(b[1]-a[1])*i/2),(a[0]+(b[0]-a[0])*(i+1)/2,h-.3,a[1]+(b[1]-a[1])*(i+1)/2),.4,9,.07,MARI,'#c8321f') for i in(0,1)]
    m.box((0,.03,0),(5.6,.06,5.6),'#7a1f2a',bev=.01); m.box((0,.065,0),(5.1,.02,5.1),'#c98a2a',bev=0); m.box((0,.08,0),(4.8,.02,4.8),'#8e2434',bev=0); m.box((0,.3,0),(2.1,.36,1.5),'#5c3018',bev=.05); m.box((0,.5,0),(2.24,.07,1.64),GOLD,METAL,bev=.02); m.box((0,.54,0),(2.0,.03,1.4),'#1d5a3a',bev=0)
    for i in range(3): [m.box((-.82+i*.13,.557,s*(.1+j*.1)),(.11,.01,.08),('#fff0d8','#c8323f')[(i+j)%2],bev=0) for s in(-1,1) for j in range(5)]
    for x,z,c in((.78,.42,8),(-.0,-.55,5)): [m.loft([(x+(i%3)*.09-.08,.56+.02*(i//3),z+(i%2)*.06,.045,.045),(x+(i%3)*.09-.08,.58+.02*(i//3),z+(i%2)*.06,.045,.045)],8,GOLD,METAL) for i in range(c)]
    for a in(.6,2.2,3.7,5.4): m.ball((math.sin(a)*1.85,.17,math.cos(a)*1.5),(.38,.12,.34),('#d8485a','#1d7f78','#e8932a','#5a3a8a')[int(a)%4],n=10,m=5)
    return m
def pasa(): # one die, .16 wide: 1 on top, 6 below, 2 right, 5 left, 3 front, 4 back
    m=M(); h=.08; m.box((0,0,0),(h*2,h*2,h*2),'#f6e8cc',bev=.014); D={1:[(0,0)],2:[(-1,-1),(1,1)],3:[(-1,-1),(0,0),(1,1)],4:[(-1,-1),(1,1),(-1,1),(1,-1)],5:[(-1,-1),(1,1),(-1,1),(1,-1),(0,0)],6:[(-1,-1),(1,1),(-1,1),(1,-1),(-1,0),(1,0)]}; e=.04; o=h+.001
    for n,f in((1,lambda u,v:(u,o,v)),(6,lambda u,v:(u,-o,v)),(2,lambda u,v:(o,u,v)),(5,lambda u,v:(-o,u,v)),(3,lambda u,v:(u,v,o)),(4,lambda u,v:(u,v,-o))):
        for u,v in D[n]: c=f(u*e,v*e); r=.021 if n==1 else .015; m.ball(c,tuple(.004 if abs(abs(q)-o)<1e-6 else r for q in c),'#a3141e',n=8,m=4)
    return m
def hull(m,w,l,y0,col,rim,n=14,pr=1.0,ph=1.5): # a boat along z, deck at y=0. The bow is at -z and rises
    sec=[]; 
    for i in range(n+1):
        t=i/n; z=-l-1.3*pr+(2*l+2.0*pr)*t; e=min(1,t/.2,(1-t)/.12); W=w*(1.06*max(.04,math.sin(min(1,e)*PI/2)**.7)); up=ph*max(0,1-t/.2)**2+.5*max(0,(t-.88)/.12)**2; sec.append((z,W,up))
    vs=[]
    for z,W,up in sec: vs+=[(-W,.34+up,z),(-W*.96,-.15+up*.8,z),(-W*.62,y0*.8+up*.5,z),(0,y0+up*.45,z),(W*.62,y0*.8+up*.5,z),(W*.96,-.15+up*.8,z),(W,.34+up,z)]
    fs=[]
    for i in range(n):
        for j in range(6): a=i*7+j; fs+=[(a,a+1,a+8,a+7),(a+7,a+8,a+1,a)]
    m.add(vs,fs,col,colf=lambda p:mix(lin('#2a1610'),lin(col),max(0,min(1,(p[1]-y0)/(-y0+.2))))); 
    for q in(0,6): m.tube([(vs[i*7+q][0],vs[i*7+q][1]+.03,vs[i*7+q][2]) for i in range(n+1)],.075,6,rim[0],rim[1]); m.tube([(vs[i*7+(1 if q==0 else 5)][0]*1.02,vs[i*7+1][1]+.12,vs[i*7+1][2]) for i in range(n+1)],.05,5,rim[2])
    for z,W,up in(sec[0],sec[-1]): m.tube([(0,y0+up*.45-.05,z+(.25 if z<0 else -.25)),(0,-.1+up*.8,z),(0,.45+up,z-(.12 if z<0 else -.12))],[.12,W+.09,W+.07],7,rim[0],rim[1])
    return sec
def planks(m,w,l,a,b,n=11): 
    for i in range(n): z=-l+2*l*(i+.5)/n; m.box((0,-.05,z),(2*w,.1,2*l/n-.03),a if i%2 else b,bev=.012)
def naav7(): # Krishna's boat: gold and blue, a peacock at the bow (-z), an awning rail and lamps. Deck at y=0, 4.6 by 12.4
    m=M(); w,l=2.3,6.2; s=hull(m,w+.12,l+.2,-1.35,'#2456a8',(GOLD,METAL,'#ffcf6a')); planks(m,w,l,'#b0743c','#9c6230',15); z=-l-1.45
    m.tube([(0,1.2,z+.5),(0,2.1,z-.1),(0,2.9,z+.05),(0,3.3,z-.35)],[.34,.22,.15,.13],10,'#1d7fae'); m.ball((0,3.38,z-.45),(.18,.18,.24),'#1d7fae',n=9,m=6); m.add([(-.05,3.36,z-.66),(.05,3.36,z-.66),(0,3.42,z-.66),(0,3.3,z-.98)],[(0,2,3),(2,1,3),(1,0,3)],GOLD,METAL); [m.tube([(0,3.5,z-.4),(q*.12,3.86,z-.32)],.012,4,GOLD,METAL) or m.ball((q*.12,3.9,z-.32),(.04,.05,.03),'#1f9a6c',n=6,m=4) for q in(-1,0,1)]
    for q in(-1,1): m.ball((q*.15,3.42,z-.52),(.03,.035,.03),'#ffffff',n=5,m=3)
    for i in range(6):
        zz=-4.4+i*1.9
        for q in(-1,1): m.ball((q*(w+.21),.02,zz),(.05,.17,.17),GOLD,METAL,n=9,m=5); m.ball((q*(w+.24),.02,zz),(.04,.08,.08),'#1f9a6c',n=7,m=4)
    for q in(-1,1): # lamps on short posts and flower strings, low enough to see over
        for zz in(-5.6,0,5.6): m.tube([(q*(w+.02),.2,zz),(q*(w+.02),1.05,zz)],.045,6,GOLD,METAL); m.ball((q*(w+.02),1.2,zz),(.12,.14,.12),'#ffc04a',GLOW,n=8,m=5); m.ring((q*(w+.02),1.08,zz),.12,.03,GOLD,METAL,n=8,m=4)
        for a,b in((-5.6,0),(0,5.6)): swag(m,(q*(w+.02),1.0,a),(q*(w+.02),1.0,b),.42,17,.07,MARI,'#c8321f')
    m.tube([(1.5,1.5,5.3),(2.0,.7,6.3),(2.5,-.5,7.7),(2.7,-1.1,8.4)],[.05,.05,.05,.05],6,'#8a5a34'); m.box((2.66,-.98,8.25),(.08,.9,.6),'#8a5a34',bev=.02,rx=-.8); m.tube([(0,0,6.6),(0,3.6,6.9)],.05,6,GOLD,METAL); m.add([(0,3.55,6.95),(0,2.7,6.9),(.1,2.9,7.9),(-.1,3.4,7.8),(.05,3.1,8.7)],[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],'#ffb52a'); return m
def naavk(): # a war boat of Kaalketu: black and red, a snake at the bow. Deck at y=0, 3.5 by 8.6
    m=M(); w,l=1.75,4.3; hull(m,w+.1,l+.15,-1.2,'#4a1a1c',('#1c1216',MATTE,'#a8202a'),ph=1.2); planks(m,w,l,'#6a4630','#573822',11); z=-l-1.2
    m.tube([(0,.9,z+.4),(0,1.7,z-.1),(0,2.2,z+.1),(0,2.5,z-.3)],[.26,.18,.14,.12],8,'#221418'); m.loft([(0,2.3,z+.1,.38,.05),(0,2.75,z+.0,.46,.07),(0,3.05,z-.12,.2,.05)],10,'#8c1a1f'); [m.ball((q*.09,2.62,z-.3),(.035,.045,.03),'#ffb030',GLOW,n=6,m=4) for q in(-1,1)]
    for q in(-1,1):
        for i in range(4): zz=-2.9+i*1.9; m.ball((q*(w+.14),.12,zz),(.07,.36,.36),'#231619',n=10,m=5); m.ball((q*(w+.2),.12,zz),(.05,.12,.12),BRONZE,METAL,n=7,m=4)
    m.tube([(0,0,3.9),(0,3.9,4.0)],.055,6,'#2a1a16'); m.add([(0,3.85,4.05),(0,2.3,4.02),(.15,2.5,5.2),(-.05,3.6,5.3),(.1,3.0,6.1)],[(0,1,2,3),(3,2,1,0),(3,2,4),(4,2,3)],'#a8141c',colf=lambda p:lin('#1a1014') if p[2]>5.1 else lin('#a8141c')); return m
def agninaav(): # a small old boat packed with hay and oil pots. The water line is at y=0
    m=M(); h=M(); hull(h,.95,1.9,-.55,'#5a3420',('#3a2014',MATTE,'#6a4024'),n=10,pr=.6,ph=.5); m.join(h,(0,.35,0)); r=random.Random(5)
    for i in range(7): m.ball((r.uniform(-.35,.35),.55+.1*(i%3),-1.3+i*.42),(.42,.36,.42),'#c98a2c',n=8,m=5,bump=.5,seed=i)
    for i in range(5): m.tube([(r.uniform(-.5,.5),.5,-1.2+i*.5),(r.uniform(-.5,.5),1.25,-1.0+i*.5+r.uniform(-.3,.3))],.05,5,'#3a2014')
    for x,z in((-.4,.7),(.4,-.6)): pot(m,x,.55,z,.9,'#2a1a16',False)
    [m.ball((r.uniform(-.4,.4),.86,-1.1+i*.5),(.16,.1,.18),EMBER,GLOW,n=6,m=4) for i in range(5)]; return m
def lohrath(): # the iron chariot of Kaalketu, faces +z, floor at .98, without its two wheels
    m=M(); m.box((0,.9,-.2),(2.1,.2,2.7),'#2c2a34',METAL,bev=.05); m.box((0,1.01,-.2),(1.9,.03,2.5),'#4a1018',bev=.01); m.tube([(-1.6,.95,-.5),(1.6,.95,-.5)],.11,8,LOHA,METAL); m.box((0,.76,-.2),(1.5,.16,2.4),'#1c1a22',METAL,bev=.03)
    n=13; S=[]
    for i in range(n+1): t=i/n*2-1; a=t*2.3; x=math.sin(a)*1.1 if abs(a)<1.57 else math.copysign(1.1,a); z=.15+math.cos(a)*1.0 if abs(a)<1.57 else .15-(abs(a)-1.57)*1.9; S.append((x,z,.75+.6*max(0,math.cos(a*.6))**1.5))
    for i in range(n):
        (x0,z0,h0),(x1,z1,h1)=S[i],S[i+1]; b=.96; q=.93; m.add([(x0,b,z0),(x1,b,z1),(x1,b+h1,z1),(x0,b+h0,z0),(x0*q,b,z0*q),(x1*q,b,z1*q),(x1*q,b+h1,z1*q),(x0*q,b+h0,z0*q)],[(0,1,2,3),(7,6,5,4),(3,2,1,0),(4,5,6,7)],LOHA if i%2 else '#343845',METAL)
        cx,cz=(x0+x1)/2,(z0+z1)/2; [m.ball((cx*1.02,b+(h0+h1)/2*k,cz*1.02),(.045,.045,.045),BRONZE,METAL,n=6,m=4) for k in(.2,.85)]
        d=Vector((cx,0,cz-.15)).normalized(); m.tube([(cx,b+(h0+h1)*.27,cz),(cx+d.x*.36,b+(h0+h1)*.27+.06,cz+d.z*.36)],[.07,.004],6,'#aab4c2',METAL) if i%2==0 else None
    m.tube([(x,.96+h,z) for x,z,h in S],.07,7,'#8c1a1f'); m.tube([(x*1.02,1.0,z*1.02) for x,z,h in S],.06,6,BRONZE,METAL)
    f=(0,1.62,1.2) # his mask on the front: half black, half gold
    m.ball(f,(.4,.5,.18),'#14101a',METAL,n=14,m=9,colf=lambda p:lin(GOLD) if p[0]>0 else lin('#14101a')); [m.ball((q*.15,1.72,1.36),(.075,.04,.04),'#ff5a1a',GLOW,n=7,m=4) for q in(-1,1)]; m.box((0,1.42,1.37),(.26,.04,.04),'#5a0c12',bev=.01); [m.tube([(q*.3,1.98,1.18),(q*.55,2.25,1.1),(q*.5,2.55,1.15)],[.08,.06,.005],6,'#1a1620',METAL) for q in(-1,1)]
    m.tube([(0,.84,.9),(0,.72,1.9),(0,.95,2.7),(0,1.35,3.2)],[.1,.09,.07,.06],8,LOHA,METAL); m.tube([(-1.35,1.34,2.95),(0,1.28,3.0),(1.35,1.34,2.95)],.07,8,'#1c1a22',METAL); m.tube([(0,1.33,3.2),(0,1.5,3.8)],[.12,.004],7,'#aab4c2',METAL)
    m.tube([(0,.95,-1.5),(0,5.0,-1.5)],[.07,.045],8,'#1c1a22',METAL); m.add([(0,4.9,-1.55),(0,3.3,-1.55),(.12,3.4,-2.6),(0,4.6,-2.6),(-.1,4.1,-3.6),(.05,3.7,-3.7)],[(0,1,2,3),(3,2,1,0),(3,2,5,4),(4,5,2,3)],'#8c1a1f',colf=lambda p:lin('#8c1a1f') if p[2]>-2.5 else lin('#120c12')); [m.tube([(q*.95,1.6,-1.2),(q*.95,2.2,-1.2)],.05,6,BRONZE,METAL) or m.ball((q*.95,2.32,-1.2),(.13,.18,.13),EMBER,GLOW,n=7,m=5) for q in(-1,1)]; return m
def lohwheel(): # an iron wheel with knives, axle along x, radius .98
    m=M(); q=M(); q.ring((0,0,0),.9,.1,'#3a3e4a',METAL,n=22,m=6,sy=1.3); q.ring((0,0,0),.98,.035,'#8c96a6',METAL,n=22,m=5,sy=2.6); q.loft([(0,-.24,0,.12,.12),(0,-.14,0,.24,.24),(0,.14,0,.24,.24),(0,.24,0,.12,.12)],10,BRONZE,METAL)
    for i in range(8): a=i*PI/4; s,c=math.sin(a),math.cos(a); q.tube([(s*.2,0,c*.2),(s*.86,0,c*.86)],[.075,.06],6,'#8c1a1f' if i%2 else LOHA,MATTE if i%2 else METAL)
    q.loft([(0,.22,0,.08,.08),(0,.62,0,.003,.003)],6,'#c3ccd6',METAL); q.loft([(0,-.22,0,.08,.08),(0,-.62,0,.003,.003)],6,'#c3ccd6',METAL); m.join(q,rz=PI/2); return m
def surya7(): # Karna's sun drawn in the stone floor, 10.6 across the rays
    m=M(); y=.09; n=48
    def ringf(r0,r1,c,h): vs=[(math.sin(2*PI*i/n)*R,h,math.cos(2*PI*i/n)*R) for R in(r0,r1) for i in range(n)]; m.add(vs,[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],c)
    ringf(.01,11.6,'#d8ab74',y-.02); ringf(11.0,11.6,'#8e2a30',y); ringf(10.7,11.0,GOLD,y); ringf(3.1,3.5,GOLD,y+.004); ringf(.01,3.1,'#e8932a',y+.002); ringf(1.0,1.2,'#8e2a30',y+.004)
    for i in range(24):
        a=i*PI/12; R=10.2 if i%2==0 else 7.4; w=.115; m.add([(math.sin(a-w)*3.6,y,math.cos(a-w)*3.6),(math.sin(a+w)*3.6,y,math.cos(a+w)*3.6),(math.sin(a+.02)*R,y,math.cos(a+.02)*R)],[(0,1,2)],('#c8481f','#f0b04a')[i%2])
    for i in range(8): a=i*PI/4; m.add([(math.sin(a-.3)*1.3,y+.006,math.cos(a-.3)*1.3),(math.sin(a+.3)*1.3,y+.006,math.cos(a+.3)*1.3),(math.sin(a)*2.9,y+.006,math.cos(a)*2.9)],[(0,1,2)],'#fff0d0')
    return m
def khamb7(): # a pillar of the Kuru court: night blue and gold, 5.2 high, a lion ring
    m=M(); H=5.2; m.box((0,.18,0),(1.3,.36,1.3),'#7a2a1e',bev=.05); m.loft([(0,.36,0,.56,.56),(0,.56,0,.66,.66),(0,.78,0,.4,.4)],16,GOLD,METAL); m.loft([(0,.74,0,.36,.36),(0,H-1,0,.3,.3)],16,NIGHTB,colf=lambda p:lin(GOLD) if abs(((p[1]*.8+math.atan2(p[0],p[2])/PI)%1)-.5)<.07 else lin('#27408a'))
    for y in(1.6,2.7,3.8): m.ring((0,y,0),.35,.06,GOLD,METAL,n=16,m=5)
    m.loft([(0,H-1.06,0,.3,.3),(0,H-.8,0,.6,.6),(0,H-.55,0,.4,.4)],16,GOLD,METAL); m.box((0,H-.36,0),(1.7,.34,.9),'#7a2a1e',bev=.05); m.box((0,H-.12,0),(2.1,.2,1.2),GOLD,METAL,bev=.03); return m
def gaddi(): # a low seat of a lord, faces +z
    m=M(); m.box((0,.22,0),(2.7,.36,2.0),'#5c2418',bev=.06); m.box((0,.42,0),(2.8,.07,2.1),GOLD,METAL,bev=.02); m.box((0,.54,.05),(2.4,.2,1.7),'#a3222a',bev=.08); m.box((0,1.05,-.8),(2.4,.95,.3),'#27408a',bev=.1); m.tube([(-1.2,.6,-.84),(-1.2,1.5,-.84),(0,1.85,-.84),(1.2,1.5,-.84),(1.2,.6,-.84)],.07,7,GOLD,METAL); [m.ball((q*1.0,.75,0),(.2,.17,.6),'#e8932a',n=9,m=6) for q in(-1,1)]; return m
def charkhi(): # the winch of a gate chain, a man high
    m=M(); [m.box((q*.7,.8,0),(.2,1.6,.3),DWOOD,bev=.03) or m.box((q*.7,.1,0),(.36,.2,1.3),WOOD,bev=.03) for q in(-1,1)]; m.tube([(-.62,1.1,0),(.62,1.1,0)],.22,10,'#8a5a34'); [m.ring((x,1.1,0),.27,.05,LOHA,METAL,axis='x',n=10,m=5) for x in(-.4,-.28,-.16,-.04,.08,.2,.32,.44)]; q=M(); [q.tube([(0,0,0),(math.sin(a)*.62,0,math.cos(a)*.62)],.035,5,WOOD) for a in[i*PI/3 for i in range(6)]]; m.join(q,(.95,1.1,0),rz=PI/2)
    [m.ring((.0,1.0+i*.24,-.26-.02*i),.09,.03,LOHA,METAL,axis='z' if i%2 else 'x',n=8,m=4) for i in range(0)]; m.tube([(0,1.28,.0),(0,2.4,-.5)],.05,5,LOHA,METAL); m.ball((0,2.45,-.52),(.1,.1,.1),LOHA,METAL,n=7,m=4); m.add([(.72,1.7,0),(.72,2.3,0),(1.3,2.05,.1)],[(0,1,2),(2,1,0)],'#ffb52a'); return m
def kiwad(): # the open double door of a yard, a way 8.4 wide along x; the leaves stand open to +z
    m=M()
    for s in(-1,1):
        x=s*4.4; m.box((x,1.7,0),(.6,3.4,.6),'#a8583a',bev=.05); m.box((x,3.45,0),(.8,.16,.8),GOLD,METAL,bev=.03); kalash(m,(x,3.5,0),.9); [m.box((x-s*.02,1.4,.45+i*.55),(.12,2.6,.52),WOOD if i%2 else '#8a5a34',bev=.02) for i in range(5)]; [m.box((x-s*.02,y,1.6),(.2,.2,2.7),LOHA,METAL,bev=.02) for y in(.5,1.5,2.4)]; [m.ball((x+q*.12,y,.5+i*.55),(.05,.07,.07),GOLD,METAL,n=6,m=4) for y in(1.0,2.0) for i in range(5) for q in(-1,1)]
    return m
def mashal(): # a hand torch, grip at the origin; the game draws the flame at .62
    m=M(); m.loft([(0,-.25,0,.02,.02),(0,.4,0,.03,.03)],7,DWOOD); m.loft([(0,.36,0,.05,.05),(0,.5,0,.075,.075),(0,.6,0,.05,.05)],8,'#c9a878'); m.ring((0,.38,0),.05,.014,BRONZE,METAL,n=8,m=4); m.ball((0,.62,0),(.06,.07,.06),EMBER,GLOW,n=7,m=5); return m
def surya8(): # the third bronze sun, not finished: half its rays are missing
    m=M(); m.ball((0,0,0),(.3,.3,.09),BRONZE,METAL,n=18,m=8); m.ring((0,0,.02),.3,.035,GOLD,METAL,axis='z',n=22,m=6); [m.add([(math.sin(a-.16)*.31,math.cos(a-.16)*.31,.0),(math.sin(a+.16)*.31,math.cos(a+.16)*.31,.0),(math.sin(a)*.52,math.cos(a)*.52,0),(math.sin(a)*.36,math.cos(a)*.36,.06)],[(0,3,2),(3,1,2),(0,2,1)],GOLD,METAL) for a in[i*PI/6 for i in range(6)]]; m.ball((-.1,.06,.08),(.035,.045,.02),'#5a2f14',n=7,m=4); return m
for n,f,a,d,r in (('airavat',airavat,.5,.7,16),('mahadwar',mahadwar,.45,1.4,14),('prasad',prasad,.4,1.6,12),('bhavan0',lambda:bhavan(0),.45,1,12),('bhavan1',lambda:bhavan(1),.45,1,12),('chattri',chattri,.4,.6,12),('khamb7',khamb7,.45,.7,12),('gaddi',gaddi,.45,.5,12),('charkhi',charkhi,.4,.4,12),('kiwad',kiwad,.45,.6,12)): reg(n,f(),ao=a,aodist=d,rays=r)
for n,f in (('jali7',jali7),('naav7',naav7),('naavk',naavk),('agninaav',agninaav),('lohrath',lohrath),('lohwheel',lohwheel),('mashal',mashal),('surya8',surya8)): reg(n,f(),ground=False,ao=.4,aodist=.5,rays=12)
reg('pasa',pasa(),ground=False,ao=.15,aodist=.03,rays=8); reg('surya7',surya7(),ao=0,ground=False,rays=1)
if __name__=='__main__': main()
