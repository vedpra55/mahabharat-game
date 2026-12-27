"""The village: homes with painted walls and thick thatch, and everything that stands in a yard."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from props import *
from props import main
PANE=.42 # a window: dark by day, lit from inside at night
MARI=('#ff9a1f','#ffc62e','#f2601a')
class B(M):  # plain boxes: small things that repeat many times
    def box(s,*a,**k): k['bev']=0; return M.box(s,*a,**k)
def at(m,x,y,z,ry,sz,col,rz=0): # a flat painted mark on a wall that faces ry
    c,sn=math.cos(ry),math.sin(ry); a,b=math.cos(rz),math.sin(rz); P=[]
    for u,v in((-1,-1),(1,-1),(1,1),(-1,1)): p,q=u*sz[0]/2,v*sz[1]/2; p,q=p*a-q*b,p*b+q*a; P.append((x+p*c+.008*sn,y+q,z-p*sn+.008*c))
    m.add(P,[(0,1,2,3)],col)
def warli(m,x,y,z,ry,s=1,col=WHITE,arm=.5): # a small dancing figure, as village walls are painted
    c,sn=math.cos(ry),math.sin(ry); P=lambda u,v:(x+u*c*s,y+v*s,z-u*sn*s)
    for v,w in((.17,.13),(.13,.08),(.09,.04),(.05,.05),(.01,.1),(-.03,.14)): at(m,*P(0,v),ry,(w*s,.04*s),col)
    at(m,*P(0,.25),ry,(.075*s,.075*s),col,.78)
    for q in(-1,1): at(m,*P(q*.05,-.12),ry,(.022*s,.16*s),col,q*.22); at(m,*P(q*.125,.17+.04*arm),ry,(.15*s,.02*s),col,q*arm)
def bloom(m,x,y,z,ry,s=1,a='#ff9a1f',b=RED,k=8): # a big painted flower
    c,sn=math.cos(ry),math.sin(ry)
    for i in range(k): t=i*2*math.pi/k; u,v=math.cos(t)*.17*s,math.sin(t)*.17*s; at(m,x+u*c,y+v,z-u*sn,ry,(.17*s,.075*s),a,t)
    at(m,x,y,z,ry,(.15*s,.15*s),b,.78); at(m,x,y,z,ry,(.15*s,.15*s),b)
def frieze(m,x0,x1,y,z,ry,col,step=.24): # a row of painted triangles between two lines
    c,sn=math.cos(ry),math.sin(ry); n=max(1,int(abs(x1-x0)/step))
    for i in range(n): u=x0+(i+.5)*(x1-x0)/n; at(m,u*c+z*sn,y,z*c-u*sn,ry,(.11,.11),col,.785)
def roof(m,hx,hz,y0,y1,ov,ridge,seed=1,top='#e8bc62',low='#a87830'):
    """Thick straw in many layers, ragged at the eaves, tied down with bamboo at the ridge."""
    r=random.Random(seed); k=9
    def ringp(t,lift,out=1):
        t=min(t,1); ax=(hx+ov)*(1-t)+ridge*t; az=(hz+ov)*(1-t)+.07*t; y=y0+(y1-y0)*(.82*t+.18*t*t)+lift; P=[]; nx,nz=13,10; cr=.16*(1-t)
        for a,b,n in(((-ax,-az),(ax,-az),nx),((ax,-az),(ax,az),nz),((ax,az),(-ax,az),nx),((-ax,az),(-ax,-az),nz)):
            for i in range(n): u=i/n; q=1-cr*max(0,1-min(u,1-u)*7); P.append(((a[0]+(b[0]-a[0])*u)*q*out,y,(a[1]+(b[1]-a[1])*u)*q*out))
        return P
    for j in range(k):
        A=ringp(j/k,.13);C=ringp((j+1.4)/k,.03);n=len(A); A=[(x*(1+.018*r.uniform(-1,1)),y-r.uniform(0,.10),z*(1+.018*r.uniform(-1,1))) for x,y,z in A]; U=[(x*.975,y-.13,z*.975) for x,y,z in A]
        vs=A+C+U; fs=[]
        for i in range(n): b=(i+1)%n; fs+=[(i,i+n,b+n,b),(i+2*n,i,b,b+2*n)]
        base=mix(lin(low),lin(top),j/(k-1)); pal=[mix(mix(base,lin('#7c5420'),r.random()**2*.55),lin('#fbe0a0'),r.random()**3*.35) for _ in fs]; it=iter(pal); m.add(vs,fs,THATCH,colf=lambda p:next(it))
    E=ringp(0,.05,.99)
    for i in range(len(E)): # loose straw hanging from the eaves
        a,b=Vector(E[i]),Vector(E[(i+1)%len(E)])
        for t in(.15,.5,.85): p=a.lerp(b,t); d=(b-a).normalized()*.07; L=r.uniform(.14,.34); m.add([tuple(p-d),tuple(p+d),(p.x*1.012,p.y-L,p.z*1.012)],[(0,1,2),(2,1,0)],mix(lin('#8f6428'),lin('#dcae58'),r.random()))
    m.tube([(-ridge-.3,y1+.1,0),(0,y1+.2,0),(ridge+.3,y1+.1,0)],[.15,.2,.15],8,'#94682c')
    for i in range(5):
        x=(-1+i*.5)*(ridge+.12)
        for s in(-1,1): m.tube([(x-.05,y1-.34,s*.52),(x,y1+.22,0),(x+.05,y1+.46,-s*.2)],.03,5,'#6b4418')
    for s in(-1,1): m.tube([(-hx*.72,y0+(y1-y0)*.42,s*(hz+ov)*.62),(hx*.72,y0+(y1-y0)*.42,s*(hz+ov)*.62)],.035,5,'#7a5222')
def toran(m,x0,x1,y,z,drop=.16,seed=0): # mango leaves and marigolds over a door
    r=random.Random(seed); n=max(4,int((x1-x0)/.13)); m.tube([(x0,y,z),((x0+x1)/2,y-.05,z),(x1,y,z)],.014,4,'#7a4a26')
    for i in range(n+1):
        x=x0+(x1-x0)*i/n
        if i%2: m.add([(x-.04,y-.02,z),(x+.04,y-.02,z),(x,y-.02-drop*r.uniform(1.1,1.5),z+.03)],[(0,1,2),(2,1,0)],'#4f8a2a')
        else: m.ball((x,y-.05,z),(.05,.05,.05),MARI[i//2%3],n=6,m=4)
def pot(m,x,y,z,s,c,band=True):
    m.loft([(x,y,z,.13*s,.13*s),(x,y+.17*s,z,.27*s,.27*s),(x,y+.33*s,z,.24*s,.24*s),(x,y+.45*s,z,.11*s,.11*s),(x,y+.52*s,z,.17*s,.17*s)],10,c)
    if band: m.ring((x,y+.26*s,z),.262*s,.014,WHITE,MATTE,n=12,m=4)
def bed(m,x0,x1,z,n,seed,y=0): # marigolds in a row
    r=random.Random(seed)
    for i in range(n):
        x=x0+(x1-x0)*r.random(); q=z+r.uniform(-.13,.13); h=r.uniform(.16,.36); m.ball((x,y+h*.45,q),(.13,h*.5,.12),mix(lin('#2c6420'),lin('#5f9a34'),r.random()),n=6,m=4,bump=.4,seed=i)
        for _ in range(3): m.ball((x+r.uniform(-.11,.11),y+h+r.uniform(-.03,.07),q+r.uniform(-.1,.1)),(.05,.042,.05),r.choice(MARI),n=6,m=3)
PAL=(('#efc083','#c2502e','#fbe7c0'),('#f3e3c0','#2f6f86','#fff8e6'),('#e2a05a','#8a2f4a','#ffe6b0'))
def shell(m,hx,hz,h,y,k,door,seed): # painted walls: a dark foot, a bright band, dancers, flowers and lines
    base,foot,line=PAL[k]; zf=hz+.022
    for s in(-1,1):
        ry=s*math.pi/2; X=s*(hx+.022); z=-hz+.35
        while z<hz-.3: warli(m,X,y+1.32,z,ry,1.05,foot if k==1 else WHITE,.6 if int(z*3)%2 else -.2); z+=.42
        frieze(m,-hz+.1,hz-.1,y+.76,s*(hx+.022),ry,line) if s>0 else frieze(m,-hz+.1,hz-.1,y+.76,hx+.022,-math.pi/2,line)
        bloom(m,X,y+1.72,0,ry,1.1,'#ff9a1f' if k!=2 else '#ffd24a',foot)
    ry=math.pi; x=-hx+.3
    while x<hx-.2: warli(m,x,y+1.3,-hz-.022,ry,1.05,foot if k==1 else WHITE,.6 if int(x*3)%2 else -.2); x+=.42
    for s in(-1,1): frieze(m,s*door,s*(hx-.08),y+.76,zf,0,line); bloom(m,s*(hx-.32),y+1.28,zf,0,.85,'#ff9a1f' if k!=2 else '#ffd24a',foot)
def window(m,x,y,z,w,h,col): # carved frame, dark inside, open shutters
    m.box((x,y,z),(w+.2,h+.2,.1),DWOOD,bev=.03); m.box((x,y,z+.03),(w,h,.06),'#ff9d38',PANE,bev=0)
    for i in(-1,0,1): m.box((x+i*w*.28,y,z+.075),(.035,h+.04,.03),WOOD,bev=0)
    for j in(-1,1): m.box((x,y+j*h*.22,z+.08),(w+.02,.03,.025),WOOD,bev=0)
    for s in(-1,1): m.box((x+s*(w/2+.2),y,z+.1),(.26,h+.06,.04),col,bev=.01,ry=-s*.5)
    m.box((x,y-h/2-.13,z+.08),(w+.34,.07,.2),WOOD,bev=.015); m.box((x,y+h/2+.14,z+.1),(w+.4,.06,.26),DWOOD,bev=.015)
def hut(k=0,w=4.6,d=3.6,h=2.25):
    m=M(); hx,hz=w/2,d/2; base,foot,line=PAL[k]; r=random.Random(k)
    m.box((0,.15,.1),(w+1.2,.30,d+1.7),'#b0764a',bev=.07,colf=lambda p:mix(lin('#8f5a36'),lin('#d09a64'),ss(0,.3,p[1]))); m.box((0,.31,hz+.55),(w+.9,.03,.95),'#dcae78',bev=0)
    for i in range(3): m.box((0,.22-i*.08,hz+1.12+i*.28),(1.5,.09,.34),'#c08a5a',bev=.03)
    for i in range(8): a=i*math.pi/4; m.box((math.sin(a)*.2,.331,hz+.62+math.cos(a)*.2),(.07,.006,.17),WHITE,bev=0,ry=a)
    m.box((0,.2+h/2,0),(w,h,d),base,bev=.12,colf=smooth(lambda p:lin(foot) if p[1]<.92 else mix(mix(lin(base),lin('#a86a3c'),.35*ss(1.5,.9,p[1])),lin(line),.35*ss(1.2,2.4,p[1])))); m.box((0,.93,0),(w+.03,.055,d+.03),line,bev=0)
    shell(m,hx,hz,h,.32,k,.72,k)
    m.box((0,1.24,hz+.01),(1.12,1.95,.12),DWOOD,bev=.03); m.box((0,1.2,hz+.06),(.86,1.78,.05),foot,bev=.01)
    for i in(-1,0,1): m.box((i*.27,1.2,hz+.09),(.03,1.72,.03),DWOOD,bev=0)
    for y in(.75,1.6): m.box((0,y,hz+.1),(.84,.09,.03),'#3a2014',bev=0); [m.ball((x,y,hz+.12),(.03,.03,.02),GOLD,METAL,n=6,m=3) for x in(-.3,0,.3)]
    m.box((0,2.24,hz+.08),(1.5,.17,.2),WOOD,bev=.03); toran(m,-.72,.72,2.13,hz+.2,seed=k)
    for s in(-1,1):
        window(m,s*1.42,1.52,hz+.02,.5,.52,('#2f7a78','#c2502e','#3f6a34')[k])
        x=s*(hx+.2); m.tube([(x,.3,hz+.86),(x,2.3,hz+.86)],[.1,.08],8,WOOD); m.box((x,.4,hz+.86),(.28,.2,.28),STONE,bev=.03); m.box((x,2.24,hz+.86),(.42,.12,.2),DWOOD,bev=.03)
        for y,c in((2.0,GOLD),(1.1,foot),(.98,line)): m.ring((x,y,hz+.86),.095,.026,c,MATTE,n=9,m=4)
    m.box((0,2.36,hz+.86),(w+.9,.12,.15),WOOD,bev=.02)
    # the veranda is lived in
    pot(m,-hx+.05,.31,hz+.42,.95,'#b5532c'); pot(m,-hx+.5,.31,hz+.3,.7,'#d07b45'); pot(m,-hx+.12,.8,hz+.42,.6,'#c96a38'); m.box((hx-.45,.62,hz+.42),(.95,.06,.42),WOOD,bev=.01)
    for a,b in((-.85,.26),(-.05,.26),(-.85,.58),(-.05,.58)): m.box((hx+a,.46,hz+b),(.06,.3,.06),DWOOD,bev=0)
    m.loft([(hx-.6,.65,hz+.42,.15,.15),(hx-.6,.78,hz+.42,.21,.21),(hx-.6,.8,hz+.42,.17,.17)],10,'#c99a45',fold=.05); m.ball((hx-.6,.8,hz+.42),(.17,.09,.17),('#e8452a','#f2b01e','#5f9a34')[k],n=8,m=4,bump=.5)
    bed(m,-hx-.3,-1.0,hz+1.5,7,k+3); bed(m,1.0,hx+.3,hz+1.5,7,k+9)
    roof(m,hx,hz+.3,2.25,4.15,.74,w*.2,k+1); return m
for k in range(3): reg('hut'+(str(k) if k else ''),hut(k),aodist=.8,ao=.4)
def house():
    m=M(); hx,hz=HW/2,HD/2; base,foot,line=PAL[0]; m.box((0,.02,0),(HW+.9,.05,HD+1.5),'#b98050',bev=.01); m.box((0,.035,0),(HW-.5,.05,HD-.5),'#c99762',bev=.01)
    for i in range(6): a=i*math.pi/3; m.box((math.sin(a)*.62,.062,.35+math.cos(a)*.62),(.13,.006,.42),WHITE,bev=0,ry=a)
    m.ring((0,.058,.35),1.02,.02,WHITE,MATTE,n=26,sy=.3); m.ball((0,.055,.35),(.17,.015,.17),RED,n=12,m=4)
    W=smooth(lambda p:lin(foot) if p[1]<.62 else mix(mix(lin(base),lin('#a86a3c'),.35*ss(1.3,.6,p[1])),lin(line),.35*ss(1,2.2,p[1])))
    def wall(cx,cz,w,d):
        m.box((cx,HH/2,cz),(w,HH,d),base,bev=.05,colf=W); m.box((cx,.63,cz),(w+.03,.055,d+.03),line,bev=0); m.box((cx,HH-.04,cz),(w+.04,.1,d+.04),WOOD,bev=.02)
    wall(0,-hz+TW/2,HW,TW); wall(-hx+TW/2,0,TW,HD-.1); wall(hx-TW/2,0,TW,HD-.1); D=.9; L=hx-D
    shell(m,hx,hz,HH,0,0,1.15,5)
    for s in(-1,1):
        wall(s*(D+L/2),hz-TW/2,L,TW); m.box((s*(D+.02),1.0,hz-TW/2),(.16,2.0,TW+.14),DWOOD,bev=.02); window(m,s*(D+L/2+.02),1.42,hz-.01,.58,.6,'#2f7a78')
        for y in(.5,1.0,1.5): m.ball((s*(D-.05),y,hz+.03),(.05,.05,.05),GOLD,METAL,n=6,m=4)
        x=s*(hx+.2); m.tube([(x,.03,hz+.62),(x,2.2,hz+.62)],[.11,.09],8,WOOD); m.box((x,.12,hz+.62),(.32,.22,.32),STONE,bev=.03); m.box((x,2.14,hz+.62),(.46,.13,.22),DWOOD,bev=.03)
        for y,c in((1.95,GOLD),(1.0,foot),(.88,line)): m.ring((x,y,hz+.62),.105,.028,c,MATTE,n=10,m=4)
    m.box((0,2.08,hz-TW/2),(2*D+.36,.28,TW+.12),DWOOD,bev=.03); toran(m,-.95,.95,1.97,hz+.07,seed=2); toran(m,-hx-.1,hx+.1,2.2,hz+.64,.2,seed=4)
    m.box((0,1.45,-hz+TW+.16),(2.6,.06,.32),WOOD,bev=.01) # inside: a shelf with pots and two lamps
    for i,(x,c) in enumerate(((-1.0,'#b5532c'),(-.5,'#d07b45'),(.05,BRONZE),(.55,'#a3441f'),(1.0,'#c96a38'))): m.loft([(x,1.48,-hz+.46,.07,.07),(x,1.56,-hz+.46,.13,.13),(x,1.66,-hz+.46,.12,.12),(x,1.72,-hz+.46,.06,.06),(x,1.75,-hz+.46,.08,.08)],10,c,METAL if c==BRONZE else MATTE)
    for s in(-1,1): m.box((s*(hx-TW-.02),1.35,-.6),(.05,.42,.34),'#7a3a20',bev=.02); m.ball((s*(hx-TW-.06),1.25,-.6),(.05,.06,.05),'#ffb347',GLOW,n=7,m=5)
    return m
def houseroof():
    m=M(); hx,hz=HW/2,HD/2; m.box((0,HH+.06,hz+.62),(HW+.9,.13,.16),WOOD,bev=.02)
    for x in(-2.2,0,2.2): m.box((x,HH+.03,0),(.14,.12,HD+1.1),DWOOD,bev=.02)
    roof(m,hx+.05,hz+.3,HH-.02,4.75,.75,HW*.24,7); return m
reg('house',house(),aodist=.8,ao=.4); reg('houseroof',houseroof(),aodist=1.4,ground=False)
# ---------- what stands in a yard ----------
def tulsi():  # the holy plant in its painted pillar
    m=M()
    for i,(s,h,c) in enumerate(((1.15,.16,STONE),(.86,.16,'#d8b98a'),(.56,.62,'#f3e3c0'),(.72,.12,RED))): y=[0,.16,.32,.94][i]; m.box((0,y+h/2,0),(s,h,s),c,bev=.03)
    for k in range(4): ry=k*math.pi/2; bloom(m,.287*math.sin(ry),.64,.287*math.cos(ry),ry,.9,'#ff9a1f',RED)
    r=random.Random(4)
    for i in range(16): a=i*2.4; d=.2*math.sqrt(i/16); m.ball((math.sin(a)*d,1.2+r.uniform(0,.42)-d*.6,math.cos(a)*d),(.13,.12,.13),mix(lin('#2a6a2a'),lin('#7fb84a'),r.random()),n=6,m=4,bump=.5,seed=i)
    m.tube([(0,1.0,0),(0,1.5,0)],.03,5,'#5b3d26'); m.loft([(.34,.32,.34,.05,.05),(.34,.36,.34,.08,.08)],8,'#b5532c'); m.ball((.34,.41,.34),(.025,.05,.025),'#ffb347',GLOW,n=6,m=4); return m
def cot():  # a string bed with a folded quilt
    m=M()
    for x in(-.42,.42):
        m.tube([(x,.44,-.95),(x,.44,.95)],.04,6,WOOD)
        for z in(-.95,.95): m.loft([(x,0,z,.05,.05),(x,.2,z,.065,.065),(x,.5,z,.05,.05),(x,.56,z,.06,.06)],7,RED)
    for z in(-.95,.95): m.tube([(-.42,.44,z),(.42,.44,z)],.04,6,WOOD)
    m.box((0,.43,0),(.8,.03,1.86),'#e8d3a2',bev=0,colf=lambda p:lin('#e8d3a2'))
    for i in range(9): m.box((0,.452,-.84+i*.21),(.8,.012,.05),'#c9a868',bev=0)
    m.box((0,.52,.62),(.7,.13,.42),'#c2306a',bev=.04); m.box((0,.52,.62),(.72,.05,.44),'#ffc62e',bev=.01); m.tube([(-.3,.52,-.72),(.3,.52,-.72)],[.1,.1],8,'#f3e3c0'); return m
def line(k):  # washing between two bamboo poles, along x
    m=M(); r=random.Random(k)
    for x in(-1.6,1.6): m.tube([(x,0,0),(x*1.02,2.25,0)],[.05,.04],6,'#a98a4a')
    m.tube([(-1.6,2.1,0),(0,1.98,0),(1.6,2.1,0)],.014,4,'#e8d8b0')
    for i,(c,t) in enumerate(((('#d81f5a','#ffc62e'),('#1f8a7a','#ffe6a0'),('#ff8a1f','#a3203a')),(('#3a58b8','#ffd24a'),('#f3e3c0','#c2502e'),('#a3307a','#ffc62e')))[k]):
        x0=-1.46+i*1.0; L=(1.55,1.15,1.35)[i]; n,q=6,7; vs=[];fs=[]
        for j in range(q):
            for u in range(n): vs.append((x0+u*.17,2.06-.09*(1-abs(x0+u*.17)/1.6)-j*L/(q-1),(.07*math.sin(u*2.1+i)+.03*math.sin(j+u))*(.3+j/q)))
        for j in range(q-1):
            for u in range(n-1): a=j*n+u; fs+=[(a,a+n,a+n+1,a+1),(a+1,a+n+1,a+n,a)]
        lo=2.02-L; m.add(vs,fs,c,colf=lambda p,c=c,t=t,lo=lo:lin(t) if p[1]<lo+.22 else lin(c))
    return m
def kela(seed):  # a banana plant
    m=M(); r=random.Random(seed)
    for q in range(2):
        ox,oz,H=(0,0,1.9) if q==0 else (.45,.3,1.2); m.tube([(ox,0,oz),(ox+.03,H*.5,oz),(ox,H,oz)],[.15,.12,.07],8,'#8fa04a',colf=lambda p:mix(lin('#6a5a2c'),lin('#a9bf5c'),r.uniform(.3,1)))
        for i in range(8 if q==0 else 6):
            a=i*2.4+seed; L=r.uniform(1.3,1.9)*H/1.9; d=Vector((math.sin(a),0,math.cos(a))); s=Vector((d.z,0,-d.x)); P=[]
            for j in range(7): t=j/6; c=Vector((ox,H,oz))+d*L*t*(1-.18*t)+Vector((0,L*(.75*t-1.15*t*t),0)); w=.27*math.sin(math.pi*min(1,.08+t*.92))**.6*H/1.9; P+=[c-s*w+Vector((0,.07*w,0)),c,c+s*w+Vector((0,.07*w,0))]
            f=[]
            for j in range(6): b=j*3; f+=[(b,b+1,b+4,b+3),(b+1,b+2,b+5,b+4)]
            g=mix(lin('#3f8a2a'),lin('#a6cf4a'),r.random()); i0=m.add(P,f,g,colf=lambda p,g=g:mix(g,lin('#d8e88a'),.25*r.random()))
            for j,p in enumerate(P): m.n[i0+j]=(Vector((0,1,0))+d*.5*(j//3/6)).normalized()
    for i in range(3):
        for a in range(7): t=a*.9; m.tube([(.12+math.sin(t)*.07,1.55-i*.13,.16+math.cos(t)*.07),(.12+math.sin(t)*.14,1.66-i*.13,.16+math.cos(t)*.14)],.03,5,'#e8c83a')
    return m
def mitti():  # three metres of low painted mud wall, along x
    m=B(); r=random.Random(2); m.box((0,.45,0),(3.04,.9,.3),'#d9a066',colf=smooth(lambda p:mix(lin('#8f5230'),lin('#e2ad72'),ss(0,.7,p[1])))); m.tube([(-1.52,.92,0),(0,.95,0),(1.52,.92,0)],[.17,.18,.17],8,'#c98a54'); m.box((0,.2,0),(3.05,.05,.32),WHITE)
    for s in(1,-1):
        for i in range(6): warli(m,-1.25+i*.5,.52,s*.158,0 if s>0 else math.pi,.95,WHITE,.6 if i%2 else -.2)
    return m
def gate():  # a flower gate over the street, eight metres wide: poles, marigold strings, leaves
    m=M()
    for s in(-1,1):
        m.tube([(s*4.1,0,0),(s*4.1,4.3,0)],[.1,.07],8,'#a98a4a'); m.ball((s*4.1,4.4,0),(.13,.18,.13),GOLD,METAL,n=8,m=5)
        for i in range(12): a=i*.9; m.ball((s*4.1+.1*math.sin(a),.4+i*.32,.1*math.cos(a)),(.075,.075,.075),MARI[i%3],n=6,m=4)
        m.add([(s*4.1,4.1,0),(s*4.1,3.5,0),(s*5.1,3.75,.1)],[(0,1,2),(2,1,0)],RED)
    for t in range(4):
        for i in range(17): u=i/16; x=-4.1+t*2.05+u*2.05; y=4.15-.62*math.sin(math.pi*u); m.ball((x,y,0),(.075,.075,.075),MARI[(i//2)%3],n=5,m=4)
    for i in range(40):
        x=-4+i*.205; y=4.18
        m.add([(x-.06,y,0),(x+.06,y,0),(x,y-.26,.03)],[(0,1,2),(2,1,0)],'#4f8a2a' if i%2 else '#6fa838')
    m.tube([(-4.1,4.18,0),(0,4.14,0),(4.1,4.18,0)],.02,5,'#e8d8b0')
    for i in range(3): x=-2.05+i*2.05; m.tube([(x,4.15,0),(x,3.6,0)],.01,3,GOLD); m.loft([(x,3.36,0,.13,.13),(x,3.5,0,.1,.1),(x,3.6,0,.03,.03)],8,GOLD,METAL)
    return m
def deep():  # a stone tower of lamps by the shrine
    m=M()
    for s,y,h in((1.7,0,.25),(1.25,.25,.25)): m.box((0,y+h/2,0),(s,h,s),STONE,bev=.04)
    m.loft([(0,.5,0,.42,.42),(0,.8,0,.32,.32),(0,4.3,0,.2,.2),(0,4.45,0,.34,.34),(0,4.6,0,.3,.3),(0,4.9,0,.05,.05)],10,'#dcb983')
    for j in range(5):
        y=1.15+j*.66; m.ring((0,y,0),.32-.024*j,.05,'#c79f6a',MATTE,n=12)
        for i in range(6): a=i*1.047+j*.5; q=.47-.025*j; x,z=math.sin(a)*q,math.cos(a)*q; m.tube([(x*.6,y,z*.6),(x,y+.02,z)],.03,4,'#c79f6a'); m.loft([(x,y,z,.05,.05),(x,y+.05,z,.085,.085)],7,BRONZE,METAL); m.ball((x,y+.11,z),(.03,.06,.03),'#ffb347',GLOW,n=5,m=4)
    m.ball((0,4.98,0),(.1,.16,.1),GOLD,METAL,n=8,m=5); return m
def phool():  # a flower bed with a stone edge, two metres along x
    m=M(); r=random.Random(6)
    for i in range(9):
        for s in(-1,1): m.ball((-1.05+i*.26,.04,s*.34),(.13,.09,.1),mix(lin('#a08a70'),lin('#d8c0a0'),r.random()),n=6,m=4,bump=.4,seed=i+s)
    for q in(-.15,.13): bed(m,-1.0,1.0,q,11,int(q*100)+20)
    return m
def tokri():  # baskets of fruit, grain and flowers
    m=M(); r=random.Random(8)
    for x,z,s,c in((0,0,1,'#e8452a'),(.62,.2,.85,'#ffc62e'),(.25,.62,.9,'#7fb84a'),(-.45,.5,.7,'#ff8a1f')):
        m.loft([(x,0,z,.22*s,.22*s),(x,.28*s,z,.34*s,.34*s),(x,.31*s,z,.3*s,.3*s)],12,'#c99a45',fold=.04); m.ring((x,.29*s,z),.335*s,.03,'#8f6228',MATTE,n=12,m=4)
        for i in range(12): a=i*2.4; d=.24*s*math.sqrt(i/12); m.ball((x+math.sin(a)*d,.34*s+.07*(1-i/12),z+math.cos(a)*d),(.075*s,)*3,mix(lin(c),lin('#fff0c0'),r.random()*.3),n=6,m=4)
    return m
reg('tulsi',tulsi(),aodist=.6); reg('cot',cot(),aodist=.5); reg('line0',line(0),ao=.3,aodist=.4); reg('line1',line(1),ao=.3,aodist=.4); reg('kela',kela(1),angle=60,ao=.35,rays=12); reg('mitti',mitti(),aodist=.5,ao=.35); reg('gate',gate(),ao=.3,aodist=.4); reg('deep',deep(),aodist=.7); reg('phool',phool(),aodist=.4,ao=.6); reg('tokri',tokri(),aodist=.5)
if __name__=='__main__': main()
