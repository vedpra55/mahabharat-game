"""Chapter 4: the king's arena. Platforms for the people, the royal theatre, the ladies' hall, the drummers, high tents, targets, chariots, the crowd."""
import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from nagar import *
from nagar import main
LAPIS='#1d3fa8'; PEARL='#fff4e4'; CRIM='#b01e2c'; SAFF='#ff9a1f'; INDI='#26408f'; GREEN='#1f7f5c'; MUD='#a8683c'; C0=24.6; PI=math.pi
def pol(a,r,y=0): return (math.sin(a)*r,y,math.cos(a)*r-C0)
def sect(m,r0,r1,y0,y1,a0,a1,n,col,flag=MATTE,colf=None,y2=None,y3=None):
    """A curved block: r0 is the side the arena sees. y2, y3 lift the far side of the bottom and the top."""
    b1=y0 if y2 is None else y2; t1=y1 if y3 is None else y3; vs=[]
    for i in range(n+1):
        a=a0+(a1-a0)*i/n; vs+=[pol(a,r0,y0),pol(a,r0,y1),pol(a,r1,t1),pol(a,r1,b1)]
    fs=[(0,3,2,1),(n*4,n*4+1,n*4+2,n*4+3)]
    for i in range(n):
        for k in range(4): a=i*4+k; b=i*4+(k+1)%4; fs.append((a,b,b+4,a+4))
    return m.add(vs,fs,col,flag,colf=colf)
def pbox(m,a,r,y,sz,col,flag=MATTE,**k): m.box(pol(a,r,y),sz,col,flag,ry=a,**k)
def bead(m,p,r,col,flag=MATTE): # the cheapest round thing there is
    x,y,z=p; m.add([(x,y+r,z),(x+r,y,z),(x,y,z+r),(x-r,y,z),(x,y,z-r),(x,y-r,z)],[(0,2,1),(0,3,2),(0,4,3),(0,1,4),(5,1,2),(5,2,3),(5,3,4),(5,4,1)],col,flag)
def swag(m,p,q,drop,n,r,cols,end=None): # a string of flowers or pearls from p to q
    for i in range(n+1): t=i/n; bead(m,(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t-drop*4*t*(1-t),p[2]+(q[2]-p[2])*t),r,cols[i%len(cols)])
    if end: x=(p[0]+q[0])/2; z=(p[2]+q[2])/2; y=(p[1]+q[1])/2-drop; bead(m,(x,y-r*2.6,z),r*1.7,end)
def cloth4(m,P,col,cols=None,n=1): # a sheet seen from both sides, cut into n stripes from left to right
    a,b,c,d=[Vector(p) for p in P]
    for i in range(n):
        s,t=i/n,(i+1)/n; Q=[a.lerp(b,s),a.lerp(b,t),d.lerp(c,t),d.lerp(c,s)]; m.add(Q,[(0,1,2,3),(3,2,1,0)],cols[i%len(cols)] if cols else col)
def teeth(m,p,q,h,n,cols,out=(0,0,0)): # hanging points along an edge
    a,b=Vector(p),Vector(q)
    for i in range(n): u,v=a.lerp(b,i/n),a.lerp(b,(i+1)/n); w=(u+v)/2; m.add([u,v,(w.x+out[0],w.y-h,w.z+out[2])],[(0,1,2),(2,1,0)],cols[i%len(cols)])
def kalash(m,c,k=1.0,flag=METAL,col=GOLD): x,y,z=c; m.loft([(x,y,z,.1*k,.1*k),(x,y+.1*k,z,.22*k,.22*k),(x,y+.24*k,z,.2*k,.2*k),(x,y+.34*k,z,.07*k,.07*k),(x,y+.42*k,z,.11*k,.11*k),(x,y+.66*k,z,.01,.01)],8,col,flag)
def pillar(m,c,h,r=.2,col='#9c2a24',n=10,top=None): # pot base, painted shaft, bell and bracket
    x,y,z=c; m.box((x,y+.1,z),(r*3.2,.2,r*3.2),'#e0b080',bev=.03); m.loft([(x,y+.2,z,r*1.1,r*1.1),(x,y+.36,z,r*1.6,r*1.6),(x,y+.52,z,r*1.05,r*1.05)],n,GOLD,METAL); m.loft([(x,y+.5,z,r,r),(x,y+h-.62,z,r*.82,r*.82)],n,col,colf=lambda p:lin(col) if ((p[1]-y)*1.15)%1>.12 else lin('#f0c860'))
    for t in(.32,.62): m.ring((x,y+h*t,z),r*.98,r*.22,GOLD,METAL,n=n,m=4)
    m.loft([(x,y+h-.66,z,r*.8,r*.8),(x,y+h-.5,z,r*1.5,r*1.5),(x,y+h-.36,z,r*1.1,r*1.1)],n,GOLD,METAL); m.box((x,y+h-.18,z),(r*4.6 if top is None else top,.3,r*2.6),'#7a2a1e',bev=.04)
def gable(m,c,w,h,ry=0,inner='#ff9d38',flag=GLOW): # the horseshoe window of old wooden halls, facing +z before the turn
    q=M(); n=14; P=[]
    for i in range(n+1): a=PI*(-.13+1.26*i/n); P.append((math.cos(a)*w/2,max(0,h*.42+math.sin(a)*h*.5)))
    q.add([(x*.86,y*.93+.02,.02) for x,y in P],[tuple(range(n+1))],inner,flag); q.tube([(x,y,.05) for x,y in P],w*.055,6,GOLD,METAL); q.tube([(x*1.13,y*1.08,.0) for x,y in P],w*.04,5,CRIM)
    for i in(-1,0,1): q.box((i*w*.2,h*.38,.05),(w*.03,h*.76,.04),DWOOD,bev=0)
    q.box((0,h*.42,.06),(w*.84,w*.035,.04),DWOOD,bev=0); q.loft([(0,h*.98,.03,w*.05,w*.05),(0,h*1.1,.03,w*.1,w*.06),(0,h*1.34,.03,.01,.01)],6,GOLD,METAL); m.join(q,c,ry=ry)
def fish(m,c,k=1,ry=0): # the fish of the Matsya kings
    q=M(); q.loft([(0,-.62,0,.02,.02),(0,-.5,0,.13,.09),(0,-.2,0,.27,.15),(0,.15,0,.26,.14),(0,.5,0,.12,.07),(0,.7,0,.07,.04)],10,GOLD,METAL); b=M(); b.join(q,rz=-PI/2)
    b.add([(.66,0,0),(1.05,.34,.02),(.94,0,0),(1.05,-.34,.02)],[(0,2,1),(1,2,0),(0,3,2),(2,3,0)],'#ffcf5a',METAL); b.add([(-.1,.24,0),(.3,.5,0),(.42,.14,0)],[(0,2,1),(1,2,0)],'#e0701f'); b.add([(.0,-.24,0),(.26,-.44,0),(.36,-.14,0)],[(0,1,2),(2,1,0)],'#e0701f')
    for i in range(4):
        for s in(-1,1): b.ring((-.12+i*.17,0,s*(.15-.02*i)),.09,.014,'#e8932a',MATTE,axis='z',n=8,m=4)
    m.join(b,c,ry=ry,sc=k); return m
def hathi(m,a,r,y,k,col): # a carved elephant on a wall that looks at the arena
    q=P(); q.ball((0,.34,0),(.36,.24,.07),col,n=8,m=5); q.ball((-.36,.42,0),(.17,.18,.08),col,n=7,m=5); q.tube([(-.48,.36,.0),(-.56,.18,0),(-.5,.04,0),(-.6,.0,0)],[.06,.05,.04,.03],5,col)
    for x in(-.22,-.08,.14,.28): q.box((x,.1,0),(.09,.26,.09),col)
    q.box((.02,.52,-.01),(.34,.12,.12),CRIM); q.ball((-.3,.44,-.06),(.1,.13,.03),mix(lin(col),lin('#5a3018'),.4),n=6,m=4); m.join(q,pol(a,r,y),ry=a,sc=k)
# ---------- the people's platforms ----------
TI=((20.4,1.25),(22.7,2.05),(25,2.85),(27.3,3.65),(29.6,4.45))
def parapet(m,A,n,h=1.12,col=CREAM,foot='#a8492c',r0=18.2):
    B=dirt(MUD,col,.9); sect(m,r0,r0+.5,0,h,-A,A,n,col,colf=B); sect(m,r0-.1,r0+.56,0,.24,-A,A,n,foot); sect(m,r0-.09,r0+.6,h-.02,h+.14,-A,A,n,foot); sect(m,r0-.02,r0+.4,.3,.36,-A,A,n,'#fff6df'); sect(m,r0-.02,r0+.4,h-.2,h-.12,-A,A,n,'#fff6df')
def mancha(kind):
    m=P(); A=PI/20-.0012; r=random.Random(kind+4); cl=(CRIM,SAFF,INDI,GREEN,'#e0a020') if kind==0 else (SAFF,'#8a2f86',CRIM,'#1f7f8c','#d8481f'); parapet(m,A,6)
    for i in range(8): a=-A*.86+A*1.72*i/7; warli(m,*pol(a,18.17,.42),a+PI,1.05,'#a8321f' if i%2 else '#7a2a1a',.6 if i%3 else -.2)
    # garlands and pearls along the front, small oil lamps on the wall
    for i in range(4): a0=-A+2*A*i/4; a1=-A+2*A*(i+1)/4; swag(m,pol(a0,18.1,1.2),pol(a1,18.1,1.2),.3,9,.06,('#ff9a1f','#f6e04a','#ff7a1f'),'#4f8a2a')
    for i in range(3): a=-A*.66+A*.66*i; m.loft([(*pol(a,18.45,1.26),.05,.05),(*pol(a,18.45,1.34),.12,.12)],7,'#b5532c')
    sect(m,18.6,19.4,.0,.9,-A,A,5,'#c08a58')
    for j,(R,h) in enumerate(TI): # benches: boards on top, bright cloth in front
        sect(m,R-1.15,R+1.17,h-.17,h,-A,A,5,'#b98146',colf=lambda p,h=h:mix(lin('#8a5a2e'),lin('#d0a064'),((p[0]*3.1)%1)*.5+.2)); c=cl[j%5]; sect(m,R-1.1,R-1.02,h-.82,h-.16,-A,A,5,c); sect(m,R-1.13,R-1.06,h-.3,h-.2,-A,A,5,GOLD)
        for i in range(9): a=-A*.9+A*1.8*i/8; x,y,z=pol(a,R-1.14,h-.54); s=.11; ca,sa=math.cos(a),math.sin(a); m.add([(x-s*ca,y,z+s*sa),(x,y-s,z),(x+s*ca,y,z-s*sa),(x,y+s,z)],[(3,2,1,0)],'#fff1d2' if j%2 else '#ffd467')
    sect(m,30.7,30.9,.0,5.5,-A,A,5,'#c8783c',colf=lambda p:lin('#c8583a') if int((math.atan2(p[0],p[2]+C0)+1)*42)%2 else lin('#f0d8a8')); sect(m,30.6,31.0,5.4,5.6,-A,A,5,'#7a2a1e')
    for q in(-1,1): # the two ends, planked, with a hanging
        a=q*A
        for R,h in TI: sect(m,R-1.1,R+1.1,.0,h-.1,a-.004 if q>0 else a,a if q>0 else a+.004,1,'#9a6234')
    for a in(-A*.96,A*.96):
        for R,h in((19.4,1.9),(24,3.4),(30.4,6.2)): m.tube([pol(a,R,0),pol(a,R,h)],.07,6,'#6b3a20')
    if kind==1: # a high striped cover over the back benches
        n=8
        for i in range(n):
            a0=-A+2*A*i/n; a1=-A+2*A*(i+1)/n; col='#fff1d2' if i%2 else SAFF; L=[(22.1,5.7),(24.6,6.35),(27.6,7.15),(31.3,7.0)]
            for (r0,y0),(r1,y1) in zip(L,L[1:]): sag=.0; m.add([pol(a0,r0,y0),pol(a1,r0,y0),pol(a1,r1,y1),pol(a0,r1,y1)],[(0,1,2,3),(3,2,1,0)],col)
            teeth(m,pol(a0,22.1,5.7),pol(a1,22.1,5.7),.42,1,(CRIM,) if i%2 else (GOLD,))
        for a in(-A*.96,A*.96):
            m.tube([pol(a,22.2,1.6),pol(a,22.2,5.75)],.08,7,'#8a3a24'); m.tube([pol(a,31.0,0),pol(a,31.0,7.05)],.08,7,'#8a3a24'); m.tube([pol(a,22.2,5.7),pol(a,27.6,7.12),pol(a,31.1,7.0)],.05,5,'#8a3a24'); kalash(m,pol(a,22.2,5.75),.9)
        for i in range(3): a0=-A+2*A*i/3; a1=-A+2*A*(i+1)/3; swag(m,pol(a0,22.0,5.6),pol(a1,22.0,5.6),.42,8,.055,(PEARL,PEARL,LAPIS),GOLD)
    else: # round umbrellas for the old men, and long flags
        for a,R,h,c in((-A*.5,25,5.6,'#f6ead0'),(A*.52,27.3,6.4,CRIM)):
            m.tube([pol(a,R,2.8),pol(a,R,h+.5)],.04,6,GOLD); x,y,z=pol(a,R,h); N=12
            for i in range(N):
                u,v=2*PI*i/N,2*PI*(i+1)/N; T=(x,y+.55,z); s=lambda w,k,yy:(x+math.sin(w)*k,y+yy,z+math.cos(w)*k); m.add([T,s(u,.8,.38),s(v,.8,.38),s(u,1.35,0),s(v,1.35,0)],[(0,1,2),(2,1,0),(1,3,4,2),(2,4,3,1)],c if i%2 else GOLD); m.add([s(u,1.35,0),s(v,1.35,0),s((u+v)/2,1.36,-.26)],[(0,1,2),(2,1,0)],SAFF)
        for i in range(5): a=-A*.8+A*1.6*i/4; m.tube([pol(a,30.8,5.4),pol(a,30.8,7.6)],.035,5,'#8a3a24'); p=pol(a,30.8,7.55); ca,sa=math.cos(a),math.sin(a); m.add([p,(p[0]+1.0*ca,p[1]-.28,p[2]-1.0*sa+.1),(p[0],p[1]-.62,p[2])],[(0,1,2),(2,1,0)],cl[i])
    for i in range(3): a=r.uniform(-A*.7,A*.7); x,y,z=pol(a,19.1,.9); pot(m,x,y,z,.8,'#c9682c',False)
    return m
# ---------- the king's theatre ----------
def plinth(m,A,n,h,r1,base='#e6bf8a'):
    B=dirt('#b07848',base,.8); sect(m,18.2,r1,0,h,-A,A,n,base,colf=B); sect(m,18.05,18.6,0,.22,-A,A,n,'#a8492c'); sect(m,18.08,18.5,h-.16,h+.02,-A,A,n,'#f4dcae'); sect(m,18.02,18.5,h-.32,h-.17,-A,A,n,LAPIS); sect(m,18.12,18.5,.22,.32,-A,A,n,'#f4dcae')
    k=int(A*18/.36)
    for i in range(k): a=-A+(i+.5)*2*A/k; bead(m,pol(a,18.02,h-.245),.055,PEARL if i%2 else GOLD,MATTE if i%2 else METAL)
def hall(m,A,n,yb,yt,r0=18.7): # the painted beam that runs over the pillars, with pearls under it
    sect(m,r0-.25,r0+.75,yt,yt+.42,-A,A,n,CRIM); sect(m,r0-.32,r0+.8,yt+.4,yt+.56,-A,A,n,GOLD,METAL); sect(m,r0-.3,r0+.7,yt-.1,yt+.02,-A,A,n,GOLD,METAL); k=int(A*r0/.42)
    for i in range(k): a=-A+(i+.5)*2*A/k; x,y,z=pol(a,r0-.27,yt+.21); m.ring((x,y,z),.11,.03,'#ffe0a0',MATTE,axis='z',n=7,m=3); bead(m,(x,y,z-.02),.06,LAPIS if i%2 else '#1f8a7a')
    k=int(A*r0/.75)
    for i in range(k): a0=-A+2*A*i/k; a1=-A+2*A*(i+1)/k; swag(m,pol(a0,r0-.24,yt-.08),pol(a1,r0-.24,yt-.08),.42,8,.05,(PEARL,),LAPIS); bead(m,pol(a0,r0-.24,yt-.24),.08,GOLD,METAL)
def drape(m,a,r,y0,y1,w,col,side): # a curtain tied to a pillar
    n=6; H=[(y1,w),(y0+(y1-y0)*.62,w*.72),(y0+(y1-y0)*.4,w*.2),(y0+.05,w*.42)]; vs=[]
    for y,q in H:
        for i in range(n+1): b=a+side*q*i/n/r; vs.append(pol(b,r+(.07 if i%2 else -.03),y))
    fs=[]
    for j in range(3):
        for i in range(n): k=j*(n+1)+i; fs+=[(k,k+1,k+n+2,k+n+1),(k+n+1,k+n+2,k+1,k)]
    m.add(vs,fs,col,colf=lambda p:lin(GOLD) if p[1]<y0+.28 else lin(col)); m.ball(pol(a+side*w*.1/r,r-.05,y0+(y1-y0)*.4),(.12,.09,.09),GOLD,METAL,n=7,m=4)
def vault(m,a,r0,r1,y,w,h,col,rim): # a barrel roof that runs away from the arena, with a horseshoe window in front
    q=M(); n=10; L=r1-r0; S=[(math.cos(PI*i/n)*w/2,max(0.0,math.sin(PI*i/n))**.8*h) for i in range(n+1)]; vs=[(x,yy,z) for z in(0,L) for x,yy in S]; q.add(vs,[(i,i+1,i+n+2,i+n+1) for i in range(n)]+[(i+n+1,i+n+2,i+1,i) for i in range(n)],col,colf=lambda p:lin(col) if int(p[2]*1.6)%2 else mix(lin(col),lin('#fff0d0'),.22))
    q.add([(x*.98,yy*.98,L-.05) for x,yy in S],[tuple(range(n+1)),tuple(reversed(range(n+1)))],rim); q.tube([(x*1.03,yy*1.03,.0) for x,yy in S],.13,6,GOLD,METAL); q.add([(x*.98,yy*.98,.12) for x,yy in S],[tuple(range(n+1)),tuple(reversed(range(n+1)))],CREAM)
    for i in range(5): k=M(); kalash(k,(0,0,0),1.15); q.join(k,(0,h*.98,L*(i+.3)/5))
    g=M(); gable(g,(0,0,0),w*.62,h*.74); q.join(g,(0,.05,.06),ry=PI); m.join(q,pol(a,r0,y),ry=a)
def singhasan(m,r,y): # the lion seat
    pbox(m,0,r,y+.24,(2.5,.48,1.9),GOLD,METAL,bev=.05); pbox(m,0,r,y+.5,(2.2,.1,1.6),CRIM,bev=.04)
    for s in(-1,1):
        x,_,z=pol(0,r-.95); q=M(); q.ball((0,.42,0),(.17,.24,.26),GOLD,METAL,n=8,m=6); q.ball((0,.78,-.16),(.17,.18,.17),GOLD,METAL,n=8,m=6,bump=.2); q.ball((0,.76,-.3),(.09,.08,.09),'#ffe08a',METAL,n=7,m=5); q.box((-.08,.15,-.2),(.1,.32,.12),GOLD,METAL,bev=.02); q.box((.08,.15,-.2),(.1,.32,.12),GOLD,METAL,bev=.02); m.join(q,(s*1.35,y,z)); m.ball((s*.95,y+.72,z+.95),(.18,.18,.42),'#1f6a8c',n=9,m=6)
    x,_,z=pol(0,r+.92); m.box((0,y+1.35,z),(2.3,1.9,.2),GOLD,METAL,bev=.08); m.box((0,y+1.3,z-.11),(1.7,1.45,.08),CRIM,bev=.05)
    for i in range(16): a=2*PI*i/16; m.add([(math.sin(a-.1)*.62,y+2.35+math.cos(a-.1)*.62,z),(math.sin(a+.1)*.62,y+2.35+math.cos(a+.1)*.62,z),(math.sin(a)*1.05,y+2.35+math.cos(a)*1.05,z)],[(0,1,2),(2,1,0)],GOLD,METAL)
    m.ball((0,y+2.35,z-.02),(.62,.62,.13),'#ffd25a',METAL,n=16,m=6); m.ball((0,y+2.35,z-.12),(.2,.2,.08),CRIM,n=10,m=5)
    m.tube([(0,y+1,z+.05),(0,y+3.75,z-.5)],.05,7,GOLD,METAL); N=16; T=(0,y+4.15,z-.8)
    for i in range(N):
        u,v=2*PI*i/N,2*PI*(i+1)/N; s=lambda w,k,yy:(math.sin(w)*k,y+yy,z-.8+math.cos(w)*k); m.add([T,s(u,.8,4.0),s(v,.8,4.0),s(u,1.5,3.55),s(v,1.5,3.55)],[(0,1,2),(2,1,0),(1,3,4,2),(2,4,3,1)],PEARL if i%2 else '#ffe6b0'); bead(m,s((u+v)/2,1.5,3.42),.06,LAPIS if i%2 else GOLD); bead(m,s(u,1.5,3.45),.045,PEARL)
    kalash(m,(0,y+4.1,z-.8),1.1)
def raja():
    m=M(); A=3*PI/20-.0012; H=1.4; plinth(m,A,18,H,31)
    for i in range(12): a=-A*.93+A*1.86*i/11; (hathi(m,a,18.14,.34,1.05,'#f6e0b4') if abs(a)>.115 else None)
    for i in range(5): h=H*(5-i)/5.5; pbox(m,0,18.0-.26*i,h/2,(3.6+.24*i,h,.62),'#f0cf9a',bev=.03)
    pbox(m,0,17.5,.72,(1.5,.03,1.9),CRIM,bev=.005,rx=.78)
    for s in(-1,1): x,_,z=pol(s*.125,17.7); m.loft([(x,0,z,.34,.34),(x,.5,z,.3,.3),(x,.56,z,.4,.4),(x,.7,z,.4,.4)],10,'#e0b080'); kalash(m,(x,.7,z),1.9); [m.add([(x,1.5,z),(x+math.sin(b)*.4,1.75,z+math.cos(b)*.4),(x+math.sin(b+.4)*.1,1.55,z+math.cos(b+.4)*.1)],[(0,1,2),(2,1,0)],'#3f8a2a') for b in (0,1.05,2.1,3.14,4.2,5.2)]
    sect(m,18.7,27.5,H,H+.03,-.07,.07,4,'#a3202e'); sect(m,18.7,27.5,H,H+.035,-.076,-.07,4,GOLD); sect(m,18.7,27.5,H,H+.035,.07,.076,4,GOLD); sect(m,19.1,26.8,H,H+.022,-A*.95,A*.95,18,'#7a2c3a',colf=lambda p:lin('#7a2436') if int(p[0]*1.3+40)%2 else lin('#a34a3a'))
    YT=6.1; cs=(.11,.235,.35,.455)
    for s in(-1,1):
        for a in cs: pillar(m,pol(s*a,19.0,H),YT-H,.21); pillar(m,pol(s*a,26.6,H),YT-H,.2,'#7a3a6a')
        for a,c in((.11,CRIM),(.235,'#1f6a8c'),(.35,'#d8841f'),(.455,'#8a2f6a')): drape(m,s*a,19.25,H,YT-.1,1.15,c,s); drape(m,s*a,19.25,H,YT-.1,.95,c,-s)
    sect(m,27.2,27.6,H,YT+.3,-A,A,18,'#f1dcb4',colf=lambda p:lin('#d98468') if p[1]<2.4 else lin('#f6e3bd')) # the painted wall behind
    for i in range(15): a=-A*.93+A*1.86*i/14; (arch(q:=P(),0,0,0,1,1.15,2.9,GOLD,['#a8321f','#26408f','#1f7f5c'][i%3]),m.join(q,pol(a,27.18,H+.5),ry=a+PI)) if abs(a)>.06 else None
    hall(m,A,18,0,YT); hall(m,A*.995,18,0,YT,26.3); singhasan(m,20.9,H)
    # rich seats, lamps, bowls of fruit beside the king
    for s in(-1,1):
        for a in(.17,.29,.40): pbox(m,s*a,21.6,H+.22,(1.7,.4,1.5),'#c98a3a',bev=.05); pbox(m,s*a,21.6,H+.47,(1.55,.14,1.35),['#1f6a8c','#b3202c','#7a2f86'][int(a*10)%3],bev=.05); m.ball(pol(s*a,22.2,H+.72),(.62,.2,.18),'#ffd467',n=9,m=5)
        x,y,z=pol(s*.075,19.3,H); m.tube([(x,y,z),(x,y+1.5,z)],[.09,.04],8,GOLD,METAL); m.ball((x,y+1.56,z),(.18,.07,.18),GOLD,METAL,n=9,m=4); m.ball((x,y+1.7,z),(.05,.11,.05),'#ffb040',GLOW,n=6,m=4)
        x,y,z=pol(s*.215,20.0,H); m.loft([(x,y,z,.16,.16),(x,y+.3,z,.1,.1),(x,y+.42,z,.4,.4)],10,GOLD,METAL); [m.ball((x+math.sin(b)*.2,y+.5,z+math.cos(b)*.2),.12,c,n=7,m=5) for b,c in((0,'#d8281f'),(1.6,'#ffb02e'),(3.1,'#7a9a2c'),(4.7,'#ff8a1f'))]
    # roof: a deep painted eave, then three great vaults with horseshoe windows
    n=22
    for i in range(n): a0=-A+2*A*i/n; a1=-A+2*A*(i+1)/n; c='#c8321f' if i%2 else '#e0701f'; m.add([pol(a0,17.5,6.25),pol(a1,17.5,6.25),pol(a1,20.2,7.35),pol(a0,20.2,7.35)],[(0,1,2,3),(3,2,1,0)],c); teeth(m,pol(a0,17.5,6.25),pol(a1,17.5,6.25),.4,1,('#fff1d2',) if i%2 else (LAPIS,)); bead(m,pol(a1,17.48,5.8),.07,GOLD,METAL)
    sect(m,20.0,28.4,6.6,7.4,-A,A,18,CREAM); sect(m,19.8,28.6,7.35,7.55,-A,A,18,TERRA)
    vault(m,0,19.7,28.6,7.5,6.6,3.6,'#b8321f',CREAM); [vault(m,s*.33,20.0,28.4,7.5,4.6,2.5,'#c8621f',CREAM) for s in(-1,1)]
    for s in(-1,1):
        for a in(.19,.455): kalash(m,pol(a*s,20.3,7.5),2.6); 
        for a in(.12,.21,.46): x,y,z=pol(a*s,28.2,7.5); m.tube([(x,y,z),(x,y+4.4,z)],.06,6,'#8a3a24'); m.add([(x,y+4.3,z),(x+1.7,y+3.9,z+.2),(x+1.2,y+3.5,z),(x+1.8,y+3.0,z+.2),(x,y+2.9,z)],[(0,1,2),(2,1,0),(0,2,4),(4,2,0),(2,3,4),(4,3,2)],[SAFF,CRIM,INDI][int(a*10)%3])
    fish(m,pol(0,19.75,11.95),1.5,0); m.tube([pol(0,19.75,10.9),pol(0,19.75,11.6)],.06,6,GOLD,METAL); o=M(); o.join(m,ry=PI); return o
def antahpur(): # the ladies' hall: carved lattices, rose curtains, two rows of seats
    m=M(); A=2*PI/20-.0012; H=1.4; plinth(m,A,12,H,31,'#eec0a4'); sect(m,22.0,31,H,2.2,-A,A,12,'#d9a074'); sect(m,21.95,22.05,H+.1,2.1,-A,A,12,'#8a2f6a')
    for i in range(14): a=-A*.94+A*1.88*i/13; bloom(m,*pol(a,18.14,.72),a+PI,1.5,'#fff1d2' if i%2 else '#ff8aa8',CRIM)
    k=26
    for i in range(k): # lattice rail
        a0=-A*.98+A*1.96*i/k; a1=-A*.98+A*1.96*(i+1)/k; m.tube([pol(a0,18.75,H),pol(a1,18.75,H+.72)],.03,4,'#7a3a20'); m.tube([pol(a1,18.75,H),pol(a0,18.75,H+.72)],.03,4,'#7a3a20')
    sect(m,18.65,18.85,H+.7,H+.82,-A,A,12,'#8a4426'); YT=5.7
    for i in range(6):
        a=-A*.95+A*1.9*i/5; pillar(m,pol(a,19.0,H),YT-H,.15,'#c8506a',8); pillar(m,pol(a,26.0,H),YT-H,.15,'#c8506a',8); c=['#e85a8a','#ffb8c8','#8a3aa8','#ff9a5a','#3aa89a','#e85a8a'][i]
        if i<5: drape(m,a,19.2,H,YT-.1,.95,c,1)
        if i: drape(m,a,19.2,H,YT-.1,.95,c,-1)
    hall(m,A,12,0,YT); sect(m,26.6,27.0,H,YT+.3,-A,A,12,'#f6d8c0')
    for i in range(9): a=-A*.9+A*1.8*i/8; q=P(); arch(q,0,0,0,1,1.1,2.6,'#fff1d2',['#a83a6a','#26708f'][i%2]); m.join(q,pol(a,26.58,2.3),ry=a+PI)
    n=16
    for i in range(n): a0=-A+2*A*i/n; a1=-A+2*A*(i+1)/n; m.add([pol(a0,17.6,5.85),pol(a1,17.6,5.85),pol(a1,20.0,6.8),pol(a0,20.0,6.8)],[(0,1,2,3),(3,2,1,0)],'#d8486a' if i%2 else '#fff1d2'); teeth(m,pol(a0,17.6,5.85),pol(a1,17.6,5.85),.34,1,(GOLD,) if i%2 else ('#8a2f6a',))
    sect(m,19.8,27.6,6.1,6.9,-A,A,12,CREAM); sect(m,19.6,27.8,6.85,7.02,-A,A,12,'#c8506a')
    for i in range(3): a=(i-1)*A*.64; vault(m,a,20.0,27.6,7.0,3.5,1.9,'#c84a5a' if i!=1 else '#a83a6a',CREAM)
    for s in(-1,1): kalash(m,pol(s*A*.32,20.0,7.0),1.8); kalash(m,pol(s*A*.96,20.0,7.0),1.8)
    return m
def nagada(m,c,k): # a great copper kettle drum
    x,y,z=c; m.loft([(x,y,z,.16*k,.16*k),(x,y+.14*k,z,.42*k,.42*k),(x,y+.4*k,z,.62*k,.62*k),(x,y+.62*k,z,.66*k,.66*k)],14,'#b8622a',METAL); m.loft([(x,y+.62*k,z,.66*k,.66*k),(x,y+.66*k,z,.6*k,.6*k)],14,'#f2e2c0'); m.ring((x,y+.62*k,z),.66*k,.045*k,CRIM,MATTE,n=14,m=4)
    for i in range(12): a=i*PI/6; u=(x+math.sin(a)*.67*k,y+.6*k,z+math.cos(a)*.67*k); v=(x+math.sin(a+.26)*.4*k,y+.14*k,z+math.cos(a+.26)*.4*k); m.tube([u,v],.014*k,3,'#fff1d2',cap=False)
    m.ring((x,y+.05,z),.4*k,.09*k,'#c99a45',MATTE,n=12,m=5)
def naubat():
    m=M(); A=2*PI/20-.0012; H=1.4; plinth(m,A,12,H,31,'#e0b070'); sect(m,23.8,31,H,2.4,-A,A,12,'#c98a50')
    for i in range(12): a=-A*.92+A*1.84*i/11; q=P(); q.ring((0,0,0),.24,.05,GOLD if i%2 else '#fff1d2',MATTE,axis='z',n=10,m=4); q.ball((0,0,0),(.16,.16,.05),CRIM if i%2 else LAPIS,n=8,m=4); m.join(q,pol(a,18.14,.72),ry=a)
    for a,k in((-.24,1.0),(-.12,1.15),(.02,1.15),(.13,1.0)): nagada(m,pol(a,20.0-.1,H),k)
    q=M(); T=q # the war drum on its frame: heard in all the city
    for s in(-1,1): q.tube([(s*1.7,0,-.6),(s*1.5,1.9,0)],.11,7,'#6b3a20'); q.tube([(s*1.7,0,.6),(s*1.5,1.9,0)],.11,7,'#6b3a20')
    q.tube([(-1.75,1.75,0),(1.75,1.75,0)],.08,7,'#6b3a20'); d=M(); d.loft([(0,-.85,0,.95,.95),(0,-.5,0,1.14,1.14),(0,.5,0,1.14,1.14),(0,.85,0,.95,.95)],18,'#a3261c',colf=lambda p:lin(GOLD) if abs(abs(p[1])-.62)<.1 else lin('#f2e2c0') if abs(p[1])>.84 else lin('#a3261c')); q.join(d,(0,1.75,0),rx=PI/2); [q.ball((math.sin(b)*.9,1.75+math.cos(b)*.9,-.86),(.05,.05,.04),GOLD,METAL,n=5,m=3) for b in [i*PI/8 for i in range(16)]]; m.join(q,pol(.0,26.2,2.4))
    for a in(-.22,.22): # long curved horns on stands, and a bronze gong
        x,y,z=pol(a,24.6,2.4); m.tube([(x,y,z),(x+.1,y+1.1,z),(x-.1,y+2.1,z-.1),(x-.7,y+2.8,z-.3),(x-1.2,y+2.9,z-.5)],[.03,.05,.08,.13,.24],9,GOLD,METAL)
        x,y,z=pol(a*1.25,22.4,H); m.tube([(x-.6,y,z),(x-.6,y+1.7,z),(x+.6,y+1.7,z),(x+.6,y,z)],.05,6,'#6b3a20'); m.join(DISC(),(x,y+1.0,z))
    YT=6.3
    for i in range(5): a=-A*.95+A*1.9*i/4; m.tube([pol(a,19.0,H),pol(a,19.0,YT)],[.12,.1],8,'#8a3a24'); m.ring(pol(a,19.0,3.6),.13,.05,GOLD,METAL,n=9,m=4); m.tube([pol(a,28.0,2.4),pol(a,28.0,YT+1.2)],[.12,.1],8,'#8a3a24'); kalash(m,pol(a,19.0,YT+.02),1.2)
    n=18; L=((18.3,6.1),(20.6,6.9),(23.8,8.3),(26.6,7.9),(28.8,7.2))
    for i in range(n):
        a0=-A+2*A*i/n; a1=-A+2*A*(i+1)/n; c=[INDI,'#fff1d2',SAFF][i%3]
        for (r0,y0),(r1,y1) in zip(L,L[1:]): m.add([pol(a0,r0,y0),pol(a1,r0,y0),pol(a1,r1,y1),pol(a0,r1,y1)],[(0,1,2,3),(3,2,1,0)],c)
        teeth(m,pol(a0,18.3,6.1),pol(a1,18.3,6.1),.45,1,(CRIM,GOLD,CRIM)[i%3:i%3+1])
    for i in range(6): a0=-A+2*A*i/6; a1=-A+2*A*(i+1)/6; swag(m,pol(a0,18.25,6.0),pol(a1,18.25,6.0),.5,9,.07,('#ff9a1f','#f6e04a'),'#4f8a2a')
    sect(m,28.4,28.7,2.4,7.2,-A,A,12,'#c8583a',colf=lambda p:lin('#26408f') if int(math.atan2(p[0],p[2]+C0)*40+60)%2 else lin('#e0a040')); return m
def DISC(): d=M(); q=M(); q.loft([(0,-.03,0,.5,.5),(0,.03,0,.5,.5),(0,.06,0,.2,.2),(0,.1,0,.14,.14)],16,'#c8862a',METAL); d.join(q,rx=-PI/2); return d
# ---------- the great gate of the arena ----------
def singh():
    m=M()
    for s in(-1,1):
        x=s*4.6; m.box((x,.25,0),(2.3,.5,2.3),'#a8492c',bev=.05); m.box((x,.62,0),(2.0,.26,2.0),'#e8c48c',bev=.04); m.box((x,3.9,0),(1.5,6.4,1.5),'#dba468',bev=.05,colf=dirt('#b07040','#edcb98',5))
        for z in(-1,1): # carved panels: lotus, dancers, elephant, sun
            for j,(y,c) in enumerate(((1.35,CRIM),(2.75,INDI),(4.15,'#1f7f5c'),(5.55,CRIM))): m.box((x,y,z*.76),(1.12,1.12,.06),c,bev=.02); m.box((x,y+.68,z*.77),(1.5,.1,.1),GOLD,METAL,bev=.02); (bloom(m,x,y,z*.8,0 if z>0 else PI,2.4,'#fff1d2',GOLD) if j%2 else [warli(m,x+q*.3,y-.36,z*.8,0 if z>0 else PI,1.9,'#fff1d2',.6 if q else -.2) for q in(-1,0,1)])
            m.box((x+s*z*0,7.05,0),(1.8,.24,1.8),CRIM,bev=.04)
        m.loft([(x,7.15,0,.7,.7),(x,7.5,0,1.0,1.0),(x,7.75,0,.75,.75)],12,GOLD,METAL)
        for z in(-1,1): q=M(); q.ball((0,.5,0),(.34,.46,.5),'#f0d8a8',n=9,m=6); q.ball((0,1.06,z*.34),(.36,.36,.34),'#e8b860',n=10,m=7,bump=.25); q.ball((0,1.02,z*.6),(.19,.17,.18),'#f6e6c0',n=8,m=5); [q.ball((e*.13,1.13,z*.63),(.035,.035,.03),'#2a140c',n=5,m=3) for e in(-1,1)]; [q.box((e*.16,.2,z*.42),(.18,.42,.2),'#f0d8a8',bev=.04) for e in(-1,1)]; m.join(q,(x,7.7,z*.42))
    for j,(y,L) in enumerate(((9.0,6.5),(10.35,6.1),(11.6,5.6))): # three curved beams, rolled at the ends
        n=14; P2=[(-L+2*L*i/n,y+.34*math.cos((i/n-.5)*PI)-.17) for i in range(n+1)]; vs=[];fs=[]
        for x,yy in P2: vs+=[(x,yy-.32,-.42),(x,yy-.32,.42),(x,yy+.32,.42),(x,yy+.32,-.42)]
        for i in range(n):
            for k in range(4): a=i*4+k; b=i*4+(k+1)%4; fs.append((a,a+4,b+4,b))
        m.add(vs,fs,'#e8c48c',colf=lambda p,j=j:lin([CRIM,INDI,CRIM][j]) if abs(p[2])>.4 else lin('#e8c48c'))
        for z in(-.43,.43):
            m.tube([(x,yy+.3,z) for x,yy in P2],.05,5,GOLD,METAL); m.tube([(x,yy-.3,z) for x,yy in P2],.05,5,GOLD,METAL)
            for i in range(2,n-1,1): x,yy=P2[i]; (hq:=P(),hathi2(hq,'#fff1d2' if j!=1 else '#ffd467')); m.join(hq,(x,yy-.24,z),sc=.62,ry=0 if z>0 else PI)
        for s in(-1,1): m.ring((s*(L+.05),y-.14,0),.3,.13,'#e8b860',MATTE,axis='z',n=12,m=5); m.ball((s*(L+.05),y-.14,0),(.16,.16,.46),GOLD,METAL,n=8,m=5)
        if j<2:
            for i in range(7): x=-3.6+i*1.2; m.box((x,y+.68,0),(.2,.74,.5),'#c98a50',bev=.03); (warli(m,x+.6,y+.4,.1,0,1.5,'#7a2a1a',.6) if i<6 else None)
    fish(m,(0,12.75,0),1.7); [kalash(m,(s*3.4,11.95,0),2.2) for s in(-1,1)]; m.ring((0,12.75,0),1.35,.08,GOLD,METAL,axis='z',n=22,m=5)
    for i in range(24): a=i*PI/12; m.add([(math.sin(a-.06)*1.4,12.75+math.cos(a-.06)*1.4,0),(math.sin(a+.06)*1.4,12.75+math.cos(a+.06)*1.4,0),(math.sin(a)*1.75,12.75+math.cos(a)*1.75,0)],[(0,1,2),(2,1,0)],SAFF)
    for i in range(6): x0=-3.8+i*7.6/6; x1=x0+7.6/6; [swag(m,(x0,8.55,z),(x1,8.55,z),.75,9,.1,('#ff9a1f','#f6e04a','#e0326a'),'#3f8a2a') for z in(-.3,.3)]
    for s in(-1,1):
        for z in(-.95,.95): m.tube([(s*4.0,7.0,z),(s*3.86,5,z),(s*3.84,3.2,z)],.09,5,SAFF); m.ball((s*3.84,3.1,z),(.15,.2,.15),CRIM,n=7,m=5)
    return m
def hathi2(q,col): q.ball((0,.34,0),(.36,.24,.09),col,n=7,m=4); q.ball((-.38,.42,0),(.17,.18,.1),col,n=6,m=4); q.tube([(-.5,.36,0),(-.56,.18,0),(-.5,.02,0)],[.06,.05,.04],4,col); [q.box((x,.1,0),(.1,.26,.12),col) for x in(-.2,.0,.2)]
# ---------- the fair ----------
def akhara(): # the wrestlers' pit: soft red earth, a climbing post, clubs and flags
    m=M(); R=5.6; m.loft([(0,0,0,R,R),(0,.05,0,R,R)],28,'#8a4a2a',colf=lambda p:mix(lin('#7a3c22'),lin('#a85c34'),(math.sin(p[0]*3.7)*math.cos(p[2]*4.3)+1)/2))
    for i in range(44): a=i*2*PI/44; m.box((math.sin(a)*R,.1,math.cos(a)*R),(.72,.24,.34),['#b8583a','#a84a30','#c8683f'][i%3],bev=.03,ry=a)
    m.tube([(-3.9,0,-3.2),(-3.9,2.9,-3.2)],[.15,.1],9,'#8a5a2e'); m.ball((-3.9,2.98,-3.2),(.13,.12,.13),'#6b3a20',n=8,m=5)
    for i in range(4):
        a=PI/4+i*PI/2; x,z=math.sin(a)*R*1.02,math.cos(a)*R*1.02; m.tube([(x,0,z),(x,3.6,z)],[.08,.05],7,'#8a3a24'); kalash(m,(x,3.6,z),.8); m.add([(x,3.45,z),(x,2.7,z),(x+.95,3.05,z+.1)],[(0,1,2),(2,1,0)],[SAFF,CRIM,INDI,GREEN][i])
        b=a+PI/2; u=(math.sin(b)*R*1.02,3.3,math.cos(b)*R*1.02); (swag(m,(x,3.3,z),u,.55,20,.06,('#ff9a1f','#4f8a2a','#f6e04a')) if i!=3 else None)
    m.box((4.3,.3,-3.2),(1.5,.6,.9),'#c8683f',bev=.05); m.box((4.3,.64,-3.2),(1.6,.1,1.0),'#fff1d2',bev=.02); m.loft([(4.3,.68,-3.3,.12,.12),(4.3,1.1,-3.3,.2,.2),(4.3,1.4,-3.3,.14,.14),(4.3,1.66,-3.3,.03,.03)],10,'#e0701f'); [m.ball((4.3+i*.3,.75,-2.95),(.08,.08,.08),MARI[i%3],n=6,m=4) for i in(-2,-1,0,1,2)]
    for i in range(5): pot(m,-1.6+i*.55,0,-5.05,.95,['#c9682c','#a34a22','#d98a4a'][i%3],False)
    return m
def gadas(): # clubs and stone weights
    m=M()
    for i,(x,z,h,k) in enumerate(((-.5,-.2,1.25,.26),(.0,-.35,1.45,.32),(.55,-.15,1.2,.24))): m.loft([(x,0,z,k*.7,k*.7),(x,k*.6,z,k,k),(x,k*1.5,z,k*.8,k*.8),(x,k*2.1,z,.05,.05),(x,h,z,.035,.035),(x,h+.08,z,.06,.06)],10,'#8a5a2e' if i!=1 else BRONZE,MATTE if i!=1 else METAL); m.ring((x,k*1.1,z),k*.94,.03,GOLD if i==1 else '#5a3018',MATTE,n=10,m=4)
    for x,z,a in((-.3,.45,.5),(.42,.4,-.4)): q=M(); q.ring((0,0,0),.27,.12,'#8d8479',MATTE,axis='z',n=12,m=6); q.box((0,0,0),(.48,.07,.07),DWOOD,bev=.02); m.join(q,(x,.38,z),ry=a)
    return m
def shastra(): # the hall of arms: "a stage furnished with all kinds of weapons"
    import props as Q
    m=M(); W,D=8.6,4.4; m.box((0,.2,0),(W+.4,.4,D+.4),'#c98a5a',bev=.05); m.box((0,.42,0),(W,.06,D),'#8a2a30',bev=.02); m.box((0,1.9,-D/2+.1),(W,3.0,.2),'#d98a50',bev=.02)
    for i in range(5): x=-W/2+.2+i*(W-.4)/4; pillar(m,(x,.4,D/2-.2),3.1,.13,'#9c2a24',8,.62); pillar(m,(x,.4,-D/2+.25),3.1,.13,'#9c2a24',8,.62)
    vs=[(-W/2-.5,3.45,D/2+.7),(W/2+.5,3.45,D/2+.7),(W/2+.1,4.9,0),(-W/2-.1,4.9,0),(-W/2-.5,3.45,-D/2-.6),(W/2+.5,3.45,-D/2-.6)]; n=16
    for i in range(n): s,t=i/n,(i+1)/n; L=lambda a,b,k:tuple(vs[a][j]+(vs[b][j]-vs[a][j])*k for j in range(3)); c='#b8442a' if i%2 else '#d0603a'; m.add([L(0,1,s),L(0,1,t),L(3,2,t),L(3,2,s)],[(0,1,2,3),(3,2,1,0)],c); m.add([L(4,5,s),L(4,5,t),L(3,2,t),L(3,2,s)],[(3,2,1,0),(0,1,2,3)],c); teeth(m,L(0,1,s),L(0,1,t),.32,1,('#fff1d2',LAPIS)[i%2:i%2+1])
    m.tube([(-W/2-.2,4.95,0),(W/2+.2,4.95,0)],.12,7,GOLD,METAL); [kalash(m,(x,5.0,0),1.3) for x in(-4,-2,0,2,4)]; [m.add([(s*(W/2+.1),4.85,0),(s*(W/2+.1),3.4,D/2),(s*(W/2+.1),3.4,-D/2)],[(0,1,2),(2,1,0)],CREAM) for s in(-1,1)]
    sw,sp,sh,mc,bw=Q.sword(),Q.spear(),Q.shield(),Q.mace(),Q.bow()
    for i in range(4): x=-3.3+i*2.2; m.join(sh,(x,2.35,-D/2+.32),sc=1.15); m.join(sw,(x-.62,2.35,-D/2+.3),rz=.55,sc=1.05); m.join(sw,(x+.62,2.35,-D/2+.3),rz=-.55,sc=1.05)
    m.box((-2.5,.85,.0),(2.6,.12,.5),WOOD,bev=.02); m.box((-2.5,1.25,-.1),(2.6,.1,.1),DWOOD,bev=.02); [m.box((x,.6,0),(.12,.5,.5),DWOOD,bev=.02) for x in(-3.6,-1.4)]
    for i in range(6): m.join(sw,(-3.55+i*.42,1.35,.12),rx=-.14)
    for i in range(7): x=1.0+i*.42; m.join(sp,(x,1.65,-.5),rx=-.1)
    m.box((2.26,1.5,-.42),(3.1,.1,.1),DWOOD,bev=.02); [m.box((x,.95,-.42),(.1,1.2,.1),DWOOD,bev=.02) for x in(.8,3.75)]
    for i in range(3): m.join(mc,(-.7+i*.55,1.15,.75),rx=.2)
    m.join(bw,(-4.0,1.5,1.5),ry=.6); m.join(bw,(4.0,1.5,1.5),ry=-.6); [m.loft([(x,.45,1.5,.09,.09),(x,1.15,1.5,.12,.12)],8,'#6b2d17') for x in(3.4,3.7)]; [m.tube([(3.4+.3*(i%2)+math.sin(i)*.05,1.0,1.5+math.cos(i)*.05),(3.4+.3*(i%2)+math.sin(i)*.09,1.5,1.5+math.cos(i)*.09)],.012,4,'#f3efe2') for i in range(8)]; return m
def vedi(): # the altar where the priests begin the day
    m=M(); q=.0
    for R,y,h,c in((2.0,.08,.16,'#b8583a'),(1.55,.2,.14,'#c8683f'),(.95,.3,.16,'#a84a30')):
        for i in range(4): a=i*PI/2; k=R-.28; m.box((math.sin(a)*k,y,math.cos(a)*k),(R*2 if i%2 else R*2-1.13,h,.56),c,bev=.03,ry=a)
    m.box((0,.1,0),(1.5,.12,1.5),'#2a1a14',bev=.01); [m.tube([(math.sin(a)*.34,.18,math.cos(a)*.34),(-math.sin(a)*.3,.3,-math.cos(a)*.3)],.06,6,'#4a2a18') for a in(0,1,2.1)]
    for sx in(-1,1):
        for sz in(-1,1):
            x,z=sx*1.72,sz*1.72; m.loft([(x,.16,z,.1,.1),(x,.3,z,.22,.22),(x,.46,z,.2,.2),(x,.56,z,.1,.1),(x,.62,z,.14,.14)],10,GOLD,METAL); m.ball((x,.76,z),(.13,.15,.13),'#8a5a2e',n=8,m=5); [m.add([(x,.62,z),(x+math.sin(b)*.3,.8,z+math.cos(b)*.3),(x+math.sin(b+.5)*.12,.68,z+math.cos(b+.5)*.12)],[(0,1,2),(2,1,0)],'#3f8a2a') for b in(0,1.05,2.1,3.14,4.2,5.2)]
            m.tube([(x*1.12,0,z*1.12),(x*1.12,3.0,z*1.12)],[.08,.06],7,'#7a9a3a'); [m.add([(x*1.12,2.9,z*1.12),(x*1.12+math.sin(b)*.5,3.35,z*1.12+math.cos(b)*.5),(x*1.12+math.sin(b)*1.0,2.95,z*1.12+math.cos(b)*1.0),(x*1.12+math.sin(b+.35)*.5,3.2,z*1.12+math.cos(b+.35)*.5)],[(0,1,2,3),(3,2,1,0)],'#5a9a34') for b in [k*1.05 for k in range(6)]]
    e=1.93
    for i in range(4): a=i*PI/2+PI/4; b=a+PI/2; k=e*math.sqrt(2); swag(m,(math.sin(a)*k,2.75,math.cos(a)*k),(math.sin(b)*k,2.75,math.cos(b)*k),.35,14,.07,('#ff9a1f','#f6e04a','#e0326a'),'#3f8a2a')
    for i in range(16): a=i*.4; m.ball((math.sin(a)*1.22,.3,math.cos(a)*1.22),(.07,.05,.07),MARI[i%3],n=5,m=3)
    m.tube([(2.5,0,-1.4),(2.5,2.4,-1.4)],[.13,.11],8,'#8a5a2e'); m.ring((2.5,2.3,-1.4),.14,.06,CRIM,MATTE,n=9); m.ring((2.5,1.3,-1.4),.14,.05,CRIM,MATTE,n=9); return m
def shamiana(kind): # a high tent of a rich family, open in front
    m=P(); c,d,e=((CRIM,'#fff1d2',GOLD),(INDI,'#ffd98a',CRIM),(SAFF,'#fff6df','#1f7f5c'))[kind]; W=2.8; H=3.3; n=8; T=(0,5.9,0)
    m.box((0,.06,0),(W*2+.2,.12,W*2+.2),'#a8683c'); m.box((0,.14,0),(W*1.8,.05,W*1.8),mix(lin(c),lin('#2a0f14'),.35)); m.box((0,.17,0),(W*1.5,.03,W*1.5),d); m.box((0,.19,0),(W*1.4,.03,W*1.4),mix(lin(c),lin('#2a0f14'),.2))
    for s in range(4):
        a=s*PI/2; R=lambda x,y,z:(x*math.cos(a)+z*math.sin(a),y,-x*math.sin(a)+z*math.cos(a))
        for i in range(n):
            u,v=-1+2*i/n,-1+2*(i+1)/n; col=c if i%2 else d; ry=lambda t,k:H+.0-.1*math.cos(t*PI/2)*k
            m.add([R(u*W*1.1,ry(u,1),W*1.1),R(v*W*1.1,ry(v,1),W*1.1),R(v*W*.52,4.15,W*.52),R(u*W*.52,4.15,W*.52)],[(0,1,2,3),(3,2,1,0)],col); m.add([R(u*W*.52,4.15,W*.52),R(v*W*.52,4.15,W*.52),R(v*W*.4,4.55,W*.4),R(u*W*.4,4.55,W*.4)],[(0,1,2,3),(3,2,1,0)],e); m.add([R(u*W*.4,4.55,W*.4),R(v*W*.4,4.55,W*.4),R(0,5.9,0)],[(0,1,2),(2,1,0)],d if i%2 else c); teeth(m,R(u*W*1.1,ry(u,1),W*1.1),R(v*W*1.1,ry(v,1),W*1.1),.42,1,(e if i%2 else GOLD,))
            if s: m.add([R(u*W,.1,W),R(v*W,.1,W),R(v*W,H+.05,W),R(u*W,H+.05,W)],[(0,1,2,3),(3,2,1,0)],d if i%2 else c)
        for x in(-1,1): m.tube([R(x*W*1.06,0,W*1.06),R(x*W*1.06,H+.1,W*1.06)],.07,6,'#8a3a24'); kalash(m,R(x*W*1.06,H+.08,W*1.06),1.0)
    for s in(-1,1): # curtains tied back
        vs=[(s*W,H,W),(s*W*.42,H,W+.05),(s*W*.78,1.5,W+.08),(s*W,1.5,W),(s*W*.7,.12,W+.12),(s*W,.12,W)]; m.add(vs,[(0,1,2,3),(3,2,1,0),(3,2,4,5),(5,4,2,3)],c); m.ball((s*W*.88,1.5,W+.06),(.22,.1,.1),GOLD,n=7,m=4)
    m.box((0,.42,-1.3),(3.4,.44,1.4),'#8a5a2e'); m.box((0,.68,-1.3),(3.3,.14,1.3),e); [m.ball((x,.9,-1.7),(.55,.2,.2),k,n=8,m=5) for x,k in((-1.0,c),(0,d),(1.0,e))]; m.box((1.0,.38,.5),(1.0,.1,.7),WOOD); m.loft([(1.0,.43,.5,.12,.12),(1.0,.6,.5,.3,.3)],9,GOLD,METAL); [m.ball((1.0+math.sin(b)*.13,.68,.5+math.cos(b)*.13),.1,k,n=6,m=4) for b,k in((0,'#d8281f'),(2.1,'#ffb02e'),(4.2,'#7a9a2c'))]
    m.tube([(0,5.7,0),(0,7.2,0)],.045,5,GOLD,METAL); m.add([(0,7.15,0),(1.25,6.85,.1),(.9,6.65,0),(1.3,6.3,.1),(0,6.35,0)],[(0,1,2),(2,1,0),(0,2,4),(4,2,0),(2,3,4),(4,3,2)],e); return m
# ---------- targets ----------
def laksha(): # painted straw: 3 in the middle, 2 in the red, 1 outside. Faces +z, middle at the origin
    m=M(); q=M(); q.loft([(0,-.2,0,.94,.94),(0,-.12,0,1.0,1.0),(0,0,0,1.0,1.0)],24,'#d9b45c',cap=True); m.join(q,rx=PI/2)
    for r0,r1,z,c in((.62,.98,.012,'#fff6df'),(.27,.62,.016,'#d8281f'),(0,.27,.02,'#ffc62e')):
        n=24; vs=[(math.sin(2*PI*i/n)*r,math.cos(2*PI*i/n)*r,z) for r in(r0,r1) for i in range(n)]; m.add(vs,[(i,i+n,(i+1)%n+n,(i+1)%n) if r0 else (0,i+n,(i+1)%n+n) for i in range(n)],c); m.add(vs,[((i+1)%n,(i+1)%n+n,i+n,i) if r0 else ((i+1)%n+n,i+n,0) for i in range(n)],c)
    for r in(.62,.27,.985): m.ring((0,0,.02),r,.018 if r<.9 else .05,'#3a1a10' if r<.9 else '#8f6228',MATTE,axis='z',n=24,m=4)
    m.ball((0,0,.03),(.05,.05,.03),'#3a1a10',n=8,m=4); [m.ball((math.sin(a)*.98,math.cos(a)*.98,.06),(.07,.07,.07),MARI[i%3],n=5,m=3) for i,a in enumerate([k*PI/8 for k in range(16)])]; return m
def tikhat(): # the three legs under it
    m=M(); [m.tube([(s*.62,-1.42,.12),(s*.2,.75,-.24)],.06,6,DWOOD) for s in(-1,1)]; m.tube([(0,-1.42,-.95),(0,.8,-.26)],.06,6,DWOOD); m.tube([(-.56,-.98,.06),(.56,-.98,.06)],.05,6,WOOD); return m
def gadi(): # a low cart that carries a target from side to side
    m=M(); m.box((0,-1.12,-.15),(1.9,.14,.8),WOOD,bev=.03); [m.tube([(s*.7,-1.08,-.15),(s*.25,-.1,-.22)],.06,6,DWOOD) for s in(-1,1)]; [m.ring((s*.66,-1.2,z-.15),.17,.045,'#5a3018',MATTE,axis='z',n=12,m=5) for s in(-1,1) for z in(-.42,.42)]; [m.box((s*.66,-1.2,z-.15),(.05,.3,.04),DWOOD,bev=.01) for s in(-1,1) for z in(-.42,.42)]; m.box((0,-1.02,.28),(1.9,.24,.04),CRIM,bev=.01); teeth(m,(-.95,-.92,.31),(.95,-.92,.31),.2,8,(GOLD,'#fff1d2')); return m
def jhula(): # the tall frame the swinging targets hang from: top at 6.4
    m=M()
    for s in(-1,1): m.tube([(s*6.6,0,-1.1),(s*6.2,6.4,0)],.15,8,'#8a3a24'); m.tube([(s*6.6,0,1.1),(s*6.2,6.4,0)],.15,8,'#8a3a24'); m.tube([(s*6.5,2.4,-.68),(s*6.5,2.4,.68)],.09,6,'#8a3a24'); kalash(m,(s*6.2,6.45,0),1.8); m.add([(s*6.2,7.6,0),(s*6.2,6.7,0),(s*7.5,7.2,.1)],[(0,1,2),(2,1,0)],SAFF)
    m.tube([(-6.5,6.4,0),(6.5,6.4,0)],.15,9,'#7a2a1e'); [m.ring((x,6.4,0),.17,.05,GOLD,METAL,axis='x',n=9,m=4) for x in(-5,-2.6,0,2.4,5)]; [swag(m,(-6+i*2,6.3,.05),(-4+i*2,6.3,.05),.4,9,.075,('#ff9a1f','#f6e04a','#e0326a'),'#3f8a2a') for i in range(6)]; return m
def rassi(): m=M(); [m.tube([(s*.5,.75,0),(s*.42,1.0,0)],.03,5,'#e8d8b0') for s in(-1,1)]; [m.tube([(s*.45,.9,-.02),(s*.45,1.0,-.02)],.05,5,GOLD) for s in(-1,1)]; return m
def yantra(): # the post of the fish wheel, over a bowl of water. The wheel sits at 2.1
    m=M(); m.loft([(0,0,0,1.5,1.5),(0,.16,0,1.5,1.5)],20,'#c8683f'); m.loft([(0,.16,0,1.1,1.1),(0,.42,0,1.25,1.25),(0,.46,0,1.14,1.14),(0,.34,0,1.08,1.08)],20,BRONZE,METAL,cap=False); m.loft([(0,.36,0,1.12,1.12),(0,.37,0,1.12,1.12)],20,'#2f7f9a'); m.tube([(0,.3,0),(0,2.15,0)],[.16,.1],10,'#8a3a24'); [m.ring((0,y,0),.16,.05,GOLD,METAL,n=10) for y in(.8,1.4,1.9)]; [m.ball((math.sin(a)*.8,.4,math.cos(a)*.8),(.12,.04,.12),'#ff8aa8',n=7,m=4) for a in(0,1.3,2.6,4,5.2)]; return m
def chakra(): # the wheel itself, flat, turning round y
    m=M(); m.ring((0,0,0),1.42,.055,GOLD,METAL,n=30,m=6); m.ring((0,0,0),1.2,.03,CRIM,MATTE,n=26,m=5); m.ball((0,0,0),(.2,.12,.2),GOLD,METAL,n=12,m=6)
    for i in range(12): a=i*PI/6; m.tube([(math.sin(a)*.15,0,math.cos(a)*.15),(math.sin(a)*1.42,0,math.cos(a)*1.42)],.028,5,'#8a3a24' if i%2 else GOLD,MATTE if i%2 else METAL); bead(m,(math.sin(a)*1.42,-.12,math.cos(a)*1.42),.06,LAPIS if i%2 else PEARL)
    return m
def matsya(): # the fish target: its eye is at the origin. Faces +z, looks to -x
    m=M(); q=M(); fish(q,(0,0,0),1.12); m.join(q,(.3,0,-.16)); m.ball((0,.02,.02),(.2,.2,.05),PEARL,n=14,m=6); m.ball((0,.02,.055),(.13,.13,.035),'#d8281f',n=12,m=5); m.ball((0,.02,.08),(.06,.06,.03),'#120806',n=9,m=4); m.ring((0,.02,.03),.21,.03,'#3a1a10',MATTE,axis='z',n=16,m=4); return m
def rangoli(): # a great drawing of coloured powder on the sand
    m=M(); y=.045
    def band(r0,r1,c,n=48): vs=[(math.sin(2*PI*i/n)*r,y,math.cos(2*PI*i/n)*r) for r in(r0,r1) for i in range(n)]; m.add(vs,[(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)],c)
    def petal(a,r0,r1,w,c,dy=.004): v=lambda r,s:(math.sin(a)*r+math.cos(a)*s,y+dy,math.cos(a)*r-math.sin(a)*s); q=(r0+r1)/2; P=[v(r0,0),v(q-(r1-r0)*.2,w),v(q+(r1-r0)*.15,w*.95),v(r1,0),v(q+(r1-r0)*.15,-w*.95),v(q-(r1-r0)*.2,-w)]; m.add(P,[(0,1,2,3,4,5)],c)
    W0='#fff4dc'
    for r0,r1,c in((9.55,9.75,W0),(9.0,9.1,'#d8281f'),(6.5,6.62,W0),(6.2,6.28,'#ffb02e'),(3.6,3.72,W0),(1.2,1.32,W0)): band(r0,r1,c)
    for i in range(36): a=i*PI/18; petal(a,8.42,8.95,.2,'#ff9a1f' if i%2 else '#d8281f'); petal(a+PI/36,9.12,9.5,.12,W0)
    for i in range(16): a=i*PI/8; petal(a,6.7,8.35,.5,W0); petal(a,6.85,8.0,.33,'#b01e5a',.008); petal(a,7.0,7.6,.16,'#ffd23a',.012); petal(a+PI/16,6.7,7.5,.2,'#2f8a5c')
    for i in range(12): a=i*PI/6; petal(a,3.8,6.1,.52,W0); petal(a,4.0,5.8,.36,'#e0701f',.008); petal(a,4.2,5.2,.17,'#ffe08a',.012); petal(a+PI/12,4.6,6.0,.16,'#26708f')
    for i in range(8): a=i*PI/4; petal(a,1.35,3.5,.5,W0); petal(a,1.5,3.2,.35,'#d8281f',.008); petal(a,1.7,2.6,.16,'#ffd23a',.012); petal(a+PI/8,2.2,3.4,.2,'#2f8a5c')
    for i in range(8): petal(i*PI/4,.3,1.12,.15,'#ff9a1f' if i%2 else '#fff4dc',.004)
    band(0.001,.24,'#d8281f',16)
    return m
def mitti4(): # the wrestling ring: dark soft earth inside a rope of flowers
    m=M(); n=40; vs=[(0,.05,0)]; r=random.Random(3)
    for R in(1,2,3,4,5,5.7,6.3): vs+=[(math.sin(2*PI*i/n)*R,.05+r.uniform(-.02,.025),math.cos(2*PI*i/n)*R) for i in range(n)]
    fs=[(0,1+i,1+(i+1)%n) for i in range(n)]
    for k in range(6): fs+=[(1+k*n+i,1+(k+1)*n+i,1+(k+1)*n+(i+1)%n,1+k*n+(i+1)%n) for i in range(n)]
    m.add(vs,fs,'#7a4024',colf=lambda p:mix(lin('#5a2c18'),lin('#96532e'),.5+.2*math.sin(math.hypot(p[0],p[2])*2.1+1.4*math.sin(math.atan2(p[0],p[2])*3))+.14*math.sin(p[0]*2.3+p[2]*1.7))); m.ring((0,.08,0),6.35,.13,'#c8683f',MATTE,n=44,m=5)
    for i in range(64): a=i*2*PI/64; bead(m,(math.sin(a)*6.35,.24,math.cos(a)*6.35),.1,MARI[i%3])
    return m
# ---------- the king's chariot and the enemy's ----------
def rathwheel(): # 12 turned spokes, bronze tyre; axle along x, radius .82
    m=M(); q=M(); q.ring((0,0,0),.76,.065,'#6b3a20',MATTE,n=24,m=6,sy=1.1); q.ring((0,0,0),.82,.028,BRONZE,METAL,n=24,m=5,sy=2.2); q.loft([(0,-.2,0,.09,.09),(0,-.13,0,.16,.16),(0,.13,0,.16,.16),(0,.2,0,.09,.09)],12,GOLD,METAL)
    for i in range(12): a=i*PI/6; s,c=math.sin(a),math.cos(a); q.tube([(s*.12,0,c*.12),(s*.36,0,c*.36),(s*.44,0,c*.44),(s*.52,0,c*.52),(s*.73,0,c*.73)],[.032,.03,.055,.03,.028],6,GOLD if i%3==0 else '#a3261c',METAL if i%3==0 else MATTE)
    m.join(q,rz=PI/2); return m
def rath(k): # faces +z, floor at .98, the horses stand 2.6 in front
    m=M(); w1,w2,tr,cl,fl=(('#a8321f','#d8841f',GOLD,CRIM,SAFF) if k==0 else ('#3a2420','#5a2c22',BRONZE,'#2a1a2a','#7a1418')); m.box((0,.9,-.1),(1.55,.14,1.9),WOOD,bev=.03); m.box((0,.985,-.1),(1.4,.03,1.75),cl,bev=.01); m.tube([(-1.12,.82,-.15),(1.12,.82,-.15)],.07,8,DWOOD); m.box((0,.8,-.1),(1.2,.12,1.7),DWOOD,bev=.03)
    n=15; S=[]
    for i in range(n+1): # the curved front board, high in the middle, sweeping down to the open back
        t=i/n*2-1; a=t*2.45; x=math.sin(a)*.84 if abs(a)<1.57 else math.copysign(.84,a); z=math.cos(a)*.86 if abs(a)<1.57 else -(abs(a)-1.57)*1.02; h=.62+.42*max(0,math.cos(a*.62))**1.5; S.append((x,z,h))
    for i in range(n):
        (x0,z0,h0),(x1,z1,h1)=S[i],S[i+1]; b=.96; c=w1 if i%2 else w2; q=.94; m.add([(x0,b,z0),(x1,b,z1),(x1,b+h1,z1),(x0,b+h0,z0),(x0*q,b,z0*q),(x1*q,b,z1*q),(x1*q,b+h1,z1*q),(x0*q,b+h0,z0*q)],[(0,1,2,3),(7,6,5,4),(3,2,1,0),(4,5,6,7)],c)
        cx,cz=(x0+x1)/2,(z0+z1)/2; y=b+(h0+h1)*.25; m.ball((cx*1.02,y,cz*1.02),(.09,.09,.09),tr,METAL,n=8,m=5); m.ball((cx*1.06,y,cz*1.06),(.05,.05,.05),LAPIS if k==0 else '#c4261a',n=6,m=4)
    m.tube([(x,.96+h,z) for x,z,h in S],.055,7,tr,METAL); m.tube([(x*1.02,1.02,z*1.02) for x,z,h in S],.045,6,tr,METAL); m.tube([(x*1.03,.96+h*.8,z*1.03) for x,z,h in S],.02,5,PEARL if k==0 else tr)
    m.tube([(0,.82,.6),(0,.72,1.7),(0,.95,2.6),(0,1.32,3.1),(0,1.55,3.3)],[.075,.07,.06,.05,.05],8,w1); m.ball((0,1.62,3.36),(.11,.14,.12),tr,METAL,n=8,m=6); m.tube([(-1.35,1.34,2.95),(-.8,1.42,3.0),(0,1.28,3.0),(.8,1.42,3.0),(1.35,1.34,2.95)],.055,8,DWOOD); [m.ring((s*.8,1.3,3.0),.17,.045,tr,METAL,axis='z',n=10,m=5) for s in(-1,1)]
    for s in(-1,1): m.tube([(s*.7,1.55,.35),(s*.8,1.5,1.6),(s*.8,1.45,2.9)],.014,4,'#3a2014'); m.loft([(s*.93,.98,-.35,.085,.085),(s*.93,1.62,-.35,.11,.11)],9,'#6b2d17',colf=lambda p:lin(GOLD) if p[1]>1.5 or p[1]<1.05 else lin('#8a3018')); [m.tube([(s*.93+math.sin(i)*.05,1.5,-.35+math.cos(i)*.05),(s*.93+math.sin(i)*.08,1.95,-.35+math.cos(i)*.08)],.01,4,'#f3efe2' if i%2 else '#e0b050') for i in range(7)]
    m.tube([(0,.95,-.92),(0,4.7,-.92)],[.055,.035],8,tr,METAL); m.ball((0,4.78,-.92),(.08,.12,.08),tr,METAL,n=8,m=5)
    if k==0: # white umbrella with pearls, fish above
        N=16; T=(0,3.5,-.35); m.tube([(0,1.0,-.88),(0,3.5,-.4)],.04,7,GOLD,METAL)
        for i in range(N): u,v=2*PI*i/N,2*PI*(i+1)/N; s=lambda w,r,y:(math.sin(w)*r,y,-.35+math.cos(w)*r); m.add([T,s(u,.6,3.38),s(v,.6,3.38),s(u,1.1,3.05),s(v,1.1,3.05)],[(0,1,2),(2,1,0),(1,3,4,2),(2,4,3,1)],PEARL if i%2 else '#ffdf9a'); bead(m,s(u,1.1,2.95),.05,PEARL if i%2 else LAPIS)
        fish(m,(0,5.05,-.92),.5)
    for a,b in((4.6,3.5),): m.add([(0,a,-.95),(0,b,-.95),(.12,b+.1,-1.7),(.0,a-.25,-1.7),(-.1,a-.5,-2.4),(.05,b+.3,-2.5)],[(0,1,2,3),(3,2,1,0),(3,2,5,4),(4,5,2,3)],fl,colf=lambda p:lin(fl) if p[2]>-1.7 else lin(CRIM if k==0 else '#1a1016'))
    return m
# ---------- people who fill the benches ----------
def jan(i): # one simple person; 0-6 sit, 7-11 stand and shout. Faces -z, like the platforms
    m=P(); r=random.Random(i*7+3); skin=['#a8663c','#c08552','#8a5230','#b57546','#9a5c36'][i%5]; cl=['#e0326a','#ffb02e','#1f8a7a','#fff1d2','#8a3aa8','#ee6a1c','#2f62b8','#d8281f','#f6d04a','#3aa06a','#ff7a5a','#fff6df']; c=cl[i]; d=cl[(i*5+3)%12]; w=i in(1,3,5,8,10); st=i>6; H=.42 if not st else .92; hair='#1c100c'; up=i in(4,6,7,8,9,11)
    if st: m.loft([(0,0,0,.2,.17),(0,.45,0,.17,.14),(0,.94,0,.16,.12)],7,c,colf=lambda p:lin(d) if p[1]<.12 else lin(c)) if w else (m.loft([(0,.28,0,.18,.15),(0,.6,0,.17,.14),(0,.94,0,.16,.12)],7,c),[m.tube([(q*.08,0,0),(q*.08,.4,0)],.05,5,skin) for q in(-1,1)])
    else: m.ball((0,.16,-.12),(.34,.17,.3),c,n=8,m=4); m.loft([(0,.12,0,.2,.17),(0,.46,0,.15,.12)],7,c)
    top=d if w or i%3==0 else skin; m.loft([(0,H,0,.145,.11),(0,H+.22,0,.16,.115),(0,H+.44,0,.2,.12),(0,H+.55,0,.06,.06),(0,H+.66,0,.05,.05)],7,top,colf=lambda p:lin(skin) if p[1]>H+.52 else lin(top))
    if top==skin: m.tube([(-.18,H+.48,-.03),(0,H+.28,-.13),(.16,H+.04,-.08)],.045,4,d)
    y=H+.71; m.ball((0,y,0),(.095,.125,.105),skin,n=7,m=5); m.ball((0,y-.02,-.11),(.02,.03,.02),skin,n=4,m=3)
    for q in(-1,1): bead(m,(q*.036,y+.02,-.098),.014,hair)
    if up: m.box((0,y-.065,-.092),(.05,.035,.02),'#5a1414')
    if w: m.ball((0,y+.03,.025),(.11,.118,.11),hair if i%2 else d,n=7,m=4); m.ball((0,y-.02,.13),(.065,.065,.055),hair,n=6,m=4); bead(m,(0,y+.045,-.1),.013,CRIM)
    elif i%3!=1: m.ball((0,y+.085,.0),(.13,.075,.135),d if i!=9 else '#fff1d2',n=8,m=4); m.ball((0,y+.13,-.09),(.03,.04,.03),GOLD,n=5,m=3)
    else: m.ball((0,y+.04,.03),(.108,.11,.112),hair,n=7,m=4)
    for q in(-1,1):
        if up: el=(q*.34,H+.62+r.uniform(-.08,.08),-.04); ha=(q*(.24+r.uniform(-.05,.1)),H+.98+r.uniform(-.05,.1),-.08)
        elif i in(2,5): el=(q*.27,H+.26,-.14); ha=(q*.05,H+.36,-.3)
        else: el=(q*.27,H+.2,-.06); ha=(q*.15,H+.0,-.26)
        m.tube([(q*.19,H+.46,0),el,ha],[.05,.042,.034],5,skin); m.ball(ha,(.04,.05,.04),skin,n=5,m=3); m.ring(tuple(.75*u+.25*v for u,v in zip(ha,el)),.045,.014,GOLD,MATTE,n=5,m=3)
    return m
for n,f,a,d in (('mancha0',lambda:mancha(0),.4,.8),('mancha1',lambda:mancha(1),.4,.8),('raja',raja,.45,1.3),('antahpur',antahpur,.45,1.2),('naubat',naubat,.45,1.2),('singh',singh,.5,1.2),('akhara',akhara,.5,.5),('gadas',gadas,.7,.4),('shastra',shastra,.5,.9),('vedi',vedi,.6,.5),('shamiana0',lambda:shamiana(0),.45,1),('shamiana1',lambda:shamiana(1),.45,1),('shamiana2',lambda:shamiana(2),.45,1),('jhula',jhula,.4,.4),('yantra',yantra,.6,.4)): reg(n,f(),ao=a,aodist=d,rays=16)
for n,f in (('laksha',laksha),('tikhat',tikhat),('gadi',gadi),('rassi',rassi),('chakra',chakra),('matsya',matsya),('rathwheel',rathwheel),('rathk',lambda:rath(0)),('rathu',lambda:rath(1))): reg(n,f(),ground=False,ao=.4,aodist=.35)
for n,f in (('rangoli',rangoli),('mitti4',mitti4)): reg(n,f(),ground=False,ao=0)
for i in range(12): reg(f'jana{i}',jan(i),ao=.5,aodist=.25,ground=False,angle=70,rays=12)
if __name__=='__main__': main()
