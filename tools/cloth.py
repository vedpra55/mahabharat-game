"""Clothes, armour and jewels, laid on the body they are worn on."""
from hair import *
MAN,WOM=body(),body(True); TRU={0:body(arms=False),1:body(True,arms=False)}
ARM={0:body(trunk=False),1:body(True,trunk=False)}
GD=lin('#f0ad2c'); GD2=lin('#c07a18'); WH=(1,1,1)
def trace(F,o,d,off,far=.34):
    """From outside along -d to `off` above the surface. o,d: (n,3)."""
    o=np.asarray(o,float); d=np.asarray(d,float); d=d/np.linalg.norm(d,axis=1,keepdims=True); t=np.full(len(o),far); off=np.broadcast_to(off,(len(o),))
    for _ in range(26): t-=np.clip(F(o+d*t[:,None])-off,-.02,.05)*.85; t=np.maximum(t,.01)
    return o+d*t[:,None]
def round_(F,y,off,n=40,arc=(0,2*math.pi),c=(0,-.004),far=.34,tilt=0):
    a=np.linspace(arc[0],arc[1],n,endpoint=arc[1]-arc[0]<6.28); d=np.stack([np.sin(a),np.zeros(n),np.cos(a)],1); o=np.stack([np.full(n,c[0]),np.full(n,y)+tilt*np.cos(a),np.full(n,c[1])],1); return trace(F,o,d,off,far)
def wf(p): h=ss(.62,.98,p[1]); return {'hips':h,'thighL':(1-h)*.5,'thighR':(1-h)*.5}
def limb(P,r,col,flag=METAL,w=None,m=None,sq=1.,n=5): # a ring through points
    P=np.asarray(P); c=P.mean(0); k=len(P); vs=[]
    for i,p in enumerate(P):
        d=p-c; d/=np.linalg.norm(d)+1e-9; t=P[(i+1)%k]-P[i-1]; t/=np.linalg.norm(t); u=np.cross(t,d)
        for j in range(n): b=2*math.pi*j/n; vs.append(tuple(p+d*math.cos(b)*r+u*math.sin(b)*r*sq))
    fs=[(i*n+j,((i+1)%k)*n+j,((i+1)%k)*n+(j+1)%n,i*n+(j+1)%n) for i in range(k) for j in range(n)]
    q=[Vector(vs[i]) for i in fs[0][:3]]; nr=(q[1]-q[0]).cross(q[2]-q[0]); out=nr.dot(q[0]-Vector(P[0]))>0; m.add(vs,fs if out else [tuple(reversed(f)) for f in fs],col,flag,w)
AX=lambda y,f=0:(.222+(1.41-y)/.26*.028 if y>1.15 else .25+(1.15-y)/.235*.015)-(.032 if f else 0)
def armring(m,y,off,r,col=GD,flag=METAL,f=0,sq=1.,n=13):
    F=ARM[f]
    for s in(-1,1):
        P=round_(F,y,off,n,c=(AX(y,f),0),far=.075); P[:,0]*=s; S='L' if s>0 else 'R'; limb(P if s>0 else P[::-1],r,col,flag,{('arm' if y>1.17 else 'fore')+S:1},m,sq)
def legring(m,y,off,r,col=GD,flag=METAL,f=0,sq=1.,n=16):
    for s in(-1,1): P=round_(WOM if f else MAN,y,off,n,c=(.115,-.006),far=.085); P[:,0]*=s; limb(P if s>0 else P[::-1],r,col,flag,{'shin'+('L' if s>0 else 'R'):1},m,sq)
# ---------------------------------------------------------------- lower clothes
def dhoti(hem=.3,trim=.045,amp=.055,fan=True,tail=True,sash='plain',torn=False,wide=1.,seed=1,gold=False):
    m=M(); r=R_(seed); top=1.012; ys=[top,.97,.9,.82,.73,.64,.55,.46,.38,.3,.22,.15]; ys=[y for y in ys if y>hem+trim+.03]+[hem+trim+.0015,hem+trim,hem]
    n=26
    for s in(-1,1):
        S='L' if s>0 else 'R'; P=[];tatter=[r.random() for _ in range(n)]
        for j,y in enumerate(ys):
            t=(top-y)/(top-hem); row=[]
            for i in range(n):
                a=2*math.pi*i/n; q=min(1,t*2.6); cx=.07+.05*q+.012*t; rx=(.104+.022*q-.004*t)*wide; rz=(.13+.016*q-.006*t)*wide
                ph=(top-y)*7*(1 if math.sin(a)>-.2 else .3); g=.62*math.sin(8*a+ph)+.38*math.sin(13*a-ph*.7+1.3); k=1+amp*g*ss(0,.35,t)*(1-.35*max(0,math.sin(a)))
                Y=y-(.012*math.sin(3*a+s) if j>=len(ys)-3 else 0)-(tatter[i]*.09-.0 if torn and j==len(ys)-1 else 0); row.append((cx+math.sin(a)*rx*k,Y,.002+math.cos(a)*rz*k))
            P.append(row)
        P=np.array(P); sh=P.shape; Q=P.reshape(-1,3); Q=TRU[0].lift(Q,.009,3); P=Q.reshape(sh)
        def c(t,u,p,rows=len(ys)):
            j=round(t*(rows-1)); a=u*2*math.pi; fold=.62*math.sin(8*a+(top-ys[j])*7*(1 if math.sin(a)>-.2 else .3))+.38*math.sin(13*a-(top-ys[j])*4.9+1.3); v=.86+.13*fold*ss(0,.3,t); v*=.8+.2*ss(0,.12,t)
            if math.sin(a)<-.6: v*=.8
            if torn: z=noise.noise(Vector((p[0]*9,p[1]*9,p[2]*9))); v*=.62 if z>.22 else 1
            return (v,v,v,TRIM if (j>=rows-2 and not torn) else CLOTH)
        P[:,:,0]*=s; hoop(m,P if s>0 else P[:,::-1],c,CLOTH,wleg(S,True)); k=max(0,len(ys)-6); L=P[k:]; hoop(m,L if s>0 else L[:,::-1],lambda t,u,p:(.55,.55,.55),CLOTH,wleg(S,True),inside=True)
    # the hips are one piece
    H=[round_(TRU[0],y,np.array([.02+.004*math.sin(9*a+y*20) for a in np.linspace(0,6.283,40,False)])*k+.004,40) for y,k in((.86,.9),(.93,1.),(1.0,.7),(1.03,.45))]; H=[h[::2] for h in H]; hoop(m,np.array(H),lambda t,u,p:tuple([.86+.1*math.sin(9*u*6.283+p[1]*20)]*3),CLOTH,{'hips':1})
    def pleats(x0,w0,w1,y0,y1,z,cols=13,depth=.012,sway=.0,rows=8):
        P=[]
        hs=[y0+(y1-y0)*t for t in np.linspace(0,1,rows-2)]; hs=hs[:-1]+[y1+trim*.95+.0015,y1+trim*.95,y1]
        for y in hs:
            t=(y0-y)/(y0-y1); row=[]
            for i in range(cols):
                u=i/(cols-1)-.5; w=w0+(w1-w0)*t**.8; row.append((x0+u*w+sway*t*t,y-abs(u)*.02*t,z+.026*math.sin(min(t*1.7,1)*1.57)-.012*t-abs(u)**2*.12+(depth*(.5+.7*t))*math.sin(u*(cols-1)*math.pi*.5)))
            P.append(row)
        P=np.array(P); P=TRU[0].lift(P.reshape(-1,3),.02).reshape(P.shape)
        sheet(m,P[::-1],lambda t,u,p,R=len(hs):(*([.8+.2*math.sin((u-.5)*(cols-1)*math.pi*.5)]*3),TRIM if (R-1-round(t*(R-1)))>=R-2 else CLOTH),CLOTH,wf,both=.005)
    if fan and not torn: pleats(0,.06,.155,1.01,hem-.012,.134); tail and pleats(.045,.05,.1,1.0,hem+(1-hem)*.36,.15,11,.01,.02,7)
    if sash: belt(m,sash,torn)
    return m
def belt(m,kind='plain',thin_=False,F=None):
    F=F or TRU[0]
    ys=[.972,.984,1.0,1.016,1.034,1.046] if not thin_ else [.988,.996,1.006,1.017,1.026,1.032]; P=[]
    for j,y in enumerate(ys): a=np.linspace(0,2*math.pi,34,False); P.append(round_(F,y,.012+.02*math.sin((j+.5)/6*math.pi)+.0035*np.sin(a*5+j*1.9),34,tilt=-.006))
    hoop(m,np.array(P),lambda t,u,p:tuple([.72+.28*abs(math.sin(t*7+u*12.6))]*3),EXTRA,{'hips':.75,'spine':.25})
    for q in range(3): a=-.62+.09*q; k=round_(F,1.004+.012*(q-1),.034,3,arc=(a,a+.1))[1]; m.ball(tuple(k),(.026-.004*q,.021,.017),(.86,.86,.86),EXTRA,{'hips':1},n=8,m=5)
    for x0,l,sw in((-.098,.36,-.012),(-.066,.27,.012)):
        rows=6; G=[[(x0+(i/4-.5)*(.028+.045*t)+sw*t,1.0-l*t,.142+.018*math.sin(t*2.4)+.007*math.sin(i*2.2)-.012*t) for i in range(5)] for t in np.linspace(0,1,rows)]; G=np.array(G); G=F.lift(G.reshape(-1,3),.032).reshape(G.shape); sheet(m,G[::-1],lambda t,u,p:(*([.78+.2*math.cos(u*8.8)]*3),TRIM if t<.12 else EXTRA),EXTRA,lambda p:{'hips':ss(.62,.95,p[1]),'thighR':1-ss(.62,.95,p[1])},both=.004)
    if kind=='gold':
        a=np.linspace(0,2*math.pi,34,False); limb(round_(F,1.02,.034,34),.0065,GD,METAL,{'hips':.75,'spine':.25},m,1.5); f=round_(F,1.012,.036,3,arc=(-.1,.1))[1]; m.ball(tuple(f),(.034,.03,.012),GD,METAL,{'hips':1},n=14,m=7); m.ball((f[0],f[1],f[2]+.01),(.015,.015,.007),'#c4162a',w={'hips':1},n=8,m=5)
        for i in range(-3,4): g=round_(F,.985,.036,3,arc=(i*.23-.1,i*.23+.1))[1]; m.ball((g[0],g[1]-.012,g[2]),(.007,.014,.006),GD,METAL,{'hips':1},n=6,m=5)
    return m
def langot():
    m=M(); H=[round_(TRU[0],y,.007,36) for y in(.9,.95,1.0,1.03)]; hoop(m,np.array(H),lambda t,u,p:tuple([.86+.12*math.sin(u*50)]*3),CLOTH,{'hips':1}); G=np.array([[(x*(.085-.03*t),.96-.16*t,.13-.05*t*t) for x in np.linspace(-1,1,5)] for t in np.linspace(0,1,6)]); G=TRU[0].lift(G.reshape(-1,3),.008).reshape(G.shape); sheet(m,G[::-1],lambda t,u,p:(.9,.9,.9),CLOTH,{'hips':1})
    G=np.array([[(x*(.085-.03*t),.96-.16*t,-.13+.07*t*t) for x in np.linspace(1,-1,5)] for t in np.linspace(0,1,6)]); G=TRU[0].lift(G.reshape(-1,3),.008).reshape(G.shape); sheet(m,G[::-1],lambda t,u,p:(.8,.8,.8),CLOTH,{'hips':1}); belt(m); 
    P=np.array([[((i/8-.5)*(.13+.02*t),1.0-.36*t,.15+.012*math.sin(t*2)+.007*math.sin(i*1.9)) for i in range(9)] for t in(0,.3,.6,.88,.885,1)]); P=TRU[0].lift(P.reshape(-1,3),.022).reshape(P.shape); sheet(m,P[::-1],lambda t,u,p:(*([.85+.15*math.sin(u*15)]*3),TRIM if t<.25 else CLOTH),CLOTH,wf); return m
def wskirt(T):
    def f(p): y=p[1]; h=ss(.6,.98,y); k=ss(.25,.6,y); r=ss(-.12,.12,p[0]); return {'hips':h,'thighL':(1-h)*k*r,'thighR':(1-h)*k*(1-r),'shinL':(1-h)*(1-k)*r,'shinR':(1-h)*(1-k)*(1-r)}
    return f
def skirt(hem=.05,trim=.075,flare=1.,amp=.04,n=46,belt_=True):
    """A sari below the waist: smooth over the hips, pleats in front."""
    m=M(); ys=[1.03,.99,.93,.85,.75,.63,.5,.37,.25,.15]; ys=[y for y in ys if y>hem+trim+.04]+[hem+trim+.0015,hem+trim,hem+.012,hem]; P=[]; F=WOM
    for y in ys:
        t=(1.03-y)/(1.03-hem); a=np.linspace(0,2*math.pi,n,False); fr=np.exp(-(((a+math.pi)%(2*math.pi)-math.pi)/.42)**2); g=fr*np.sin(a*26)*.9+(1-fr)*(.6*np.sin(a*9+t*2.2)+.4*np.sin(a*15-t*3))
        rx=(.118+.1*ss(-.02,.17,t)+.042*t*flare); rz=(.085+.105*ss(-.02,.2,t)+.046*t*flare); k=1+amp*g*ss(.03,.5,t); P.append(np.stack([np.sin(a)*rx*k,np.full(n,y)-.008*np.sin(a*3)*t,np.cos(a)*rz*k+.012*fr*t-.004],1))
    P=np.array(P); P=TRU[1].lift(P.reshape(-1,3),.01,3).reshape(P.shape); R=len(ys)
    def c(t,u,p):
        j=round(t*(R-1)); a=u*2*math.pi; fr=math.exp(-(((a+math.pi)%(2*math.pi)-math.pi)/.42)**2); g=fr*math.sin(a*26)+(1-fr)*(.6*math.sin(a*9+t*2.2)+.4*math.sin(a*15-t*3)); v=.87+.12*g*ss(.05,.4,t); return (v,v,v,TRIM if j>=R-3 else CLOTH)
    hoop(m,P,c,CLOTH,wskirt(hem)); hoop(m,P[-3:],lambda t,u,p:(.5,.5,.5),CLOTH,wskirt(hem),inside=True)
    if belt_: a=np.linspace(0,2*math.pi,34,False); hoop(m,np.array([round_(TRU[1],y,o,34) for y,o in((1.005,.012),(1.012,.02),(1.034,.02),(1.045,.01))]),lambda t,u,p:tuple([.8+.2*math.sin(t*9)]*3),EXTRA,{'hips':.7,'spine':.3})
    return m
def drape(m,path,widths,F,flag=CLOTH,edge=TRIM,cols=9,off=.012,pl=3.,puff=.006,w=wtorso,both=.0045,sub=4,endcol=None):
    """A folded band of cloth along a path over the body."""
    P=np.array(path,float); n=len(P); t=np.linspace(0,1,(n-1)*sub+1); C=[];Wd=[]
    for x in t:
        i=min(int(x*(n-1)),n-2); u=x*(n-1)-i; a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,n-1)]; C.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3)); Wd.append(widths[i]+(widths[i+1]-widths[i])*u)
    C=F.onto(np.array(C),off); T=np.gradient(C,axis=0); T/=np.linalg.norm(T,axis=1,keepdims=True); N=F.grad(C); N/=np.linalg.norm(N,axis=1,keepdims=True); B=np.cross(N,T); B/=np.linalg.norm(B,axis=1,keepdims=True); G=[]
    for q in range(len(C)): G.append([C[q]+B[q]*(i/(cols-1)-.5)*Wd[q] for i in range(cols)])
    G=np.array(G); sh=G.shape; o=np.tile([off+puff*(.5+.5*math.cos((i/(cols-1))*pl*2*math.pi)) for i in range(cols)],sh[0]); G=F.onto(G.reshape(-1,3),o,4).reshape(sh)
    sheet(m,G[:,::-1],lambda t,u,p:(*([.82+.18*(.5+.5*math.cos(u*pl*2*math.pi))]*3),edge if (u<.02 or u>.98) else flag),flag,w,both=both); return G
def tailback(m,x,w0,w1,L,z=-.125,flag=CLOTH,cols=9,rows=9,top=1.462,F=MAN,bone='sash',trim=.07):
    """The loose end that falls down the back and swings when he runs."""
    G=[]
    hs=list(np.linspace(0,1,rows-2))[:-1]+[1-trim/L-.002,1-trim/L,1]
    for t in hs: G.append([(x+(i/(cols-1)-.5)*(w0+(w1-w0)*t),top-L*t-.012*abs(i/(cols-1)-.5)*t,z-.035*math.sin(min(1,t*1.4)*1.57)-.004+(.009+.004*t)*math.sin(i*2.3)) for i in range(cols)])
    G=np.array(G); G=F.lift(G.reshape(-1,3),.02).reshape(G.shape); R=len(hs); sheet(m,G,lambda t,u,p:(*([.8+.2*math.sin(u*(cols-1)*2.3)]*3),TRIM if round(t*(R-1))>=R-2 else flag),flag,lambda p:{'sash':1-ss(1.36,1.46,p[1]),'chest':ss(1.36,1.46,p[1])},both=.0045)
def upper(w=.115,tail=.62,F=0):
    m=M(); B=WOM if F else MAN; k=.86 if F else 1
    drape(m,[(.125*k,1.475,-.1),(.13*k,1.51,-.02),(.115*k,1.47,.07),(.05,1.36,.15),(-.045,1.22,.14),(-.12*k,1.1,.1),(-.15*k,1.035,.0),(-.1*k,1.08,-.1),(0,1.22,-.13),(.09*k,1.36,-.13),(.125*k,1.462,-.11)],[w*.8,w*.72,w*.8,w,w,w*.85,w*.7,w*.7,w*.8,w*.8,w*.8],TRU[F],w=wtorso); tailback(m,.125*k,w*.85,w*1.5,tail,z=-.095,top=1.488,F=B); return m
def shawl():   # over both shoulders, ends hanging in front: kings and elders
    m=M(); F=MAN
    drape(m,[(.1,1.225,.15),(.118,1.34,.13),(.135,1.45,.07),(.12,1.505,-.02),(.06,1.47,-.09),(0,1.45,-.1),(-.06,1.47,-.09),(-.12,1.505,-.02),(-.135,1.45,.07),(-.118,1.34,.13),(-.1,1.225,.15)],[.104,.107,.11,.115,.13,.14,.13,.115,.11,.107,.104],TRU[0],off=.014,w=wtorso)
    for s in(-1,1):
        G=[[(s*(.1+(i/6-.5)*(.095+.03*t)),1.235-.46*t,.125+.03*math.sin(t*2)+.006*math.sin(i*2.4)) for i in range(7)] for t in(0,.25,.5,.75,.88,.884,1)]; G=TRU[0].lift(np.array(G).reshape(-1,3),np.repeat(np.linspace(.0165,.045,7),7)).reshape(7,7,3); G=G[:,::-1] if s<0 else G; sheet(m,G[::-1],lambda t,u,p:(*([.82+.18*math.sin(u*14)]*3),TRIM if t<.2 else CLOTH),CLOTH,lambda p:{'chest':ss(1.05,1.2,p[1]),'hips':1-ss(1.05,1.2,p[1])})
    return m
def pallu(veil=False,short=False):
    """The end of the sari: across the chest, over the left shoulder, down the back."""
    m=M(); F=TRU[1]
    drape(m,[(-.13,1.02,.03),(-.1,1.08,.09),(-.04,1.19,.12),(.02,1.3,.13),(.07,1.4,.1),(.1,1.475,.03),(.1,1.49,-.03),(.095,1.44,-.09)],[.12,.17,.215,.225,.17,.135,.125,.13],F,cols=13,off=.0145,pl=4,puff=.0055)
    if not veil: tailback(m,.095,.13,.23,.36 if short else .72,z=-.1,top=1.45,F=WOM)
    else:
        c=SKULL; P=[]  # over the hair, framing the face, down to the back
        for j,(y,o,ar) in enumerate(((.1,.02,1.0),(.112,.02,2.2))): pass
        rows=[]; n=21
        for j in range(12):
            t=j/11; row=[]
            for i in range(n):
                u=-1+2*i/(n-1)
                if t<.55: q=t/.55; th=1.02+q*2.02; d=A(math.sin(u*1.72)*(.75+.25*math.sin(th)),math.sin(th)*math.cos(u*1.72)*1.0+(-.3*abs(u)**2),math.cos(th)*math.cos(u*1.3)+.05); d/=np.linalg.norm(d); p=c.onto((A(0,.03,-.012)+d*.115)[None],.019+.003*math.sin(u*11),6)[0]; p=A(*W_(p)); row.append(p)
                else:
                    q=(t-.55)/.45; o=row_[i]; row.append(A(o[0]*(1+.55*q)+u*.045*q,o[1]-.40*q-.05*q*q,o[2]-.03*q-.012*math.sin(i*1.9)*q))
            if t<.55: row_=row
            rows.append(row)
        G=np.array(rows); k=G[:,:,1]<1.5; Q=WOM.lift(G.reshape(-1,3),.018,3).reshape(G.shape); G=np.where(k[...,None],Q,G); sheet(m,G[:,::-1],lambda t,u,p:(*([.84+.14*math.sin(u*(n-1)*1.9)]*3),TRIM if (t<.05 or t>.95) else CLOTH),CLOTH,lambda p:{'head':ss(1.5,1.66,p[1]),'chest':1-ss(1.5,1.66,p[1])},both=.004)
    return m
def blouse():
    m=M(); v,f,w,col=flesh(True); x=np.abs(v[:,0]); y=v[:,1]; z=v[:,2]; arm=x-(.128+(1.4-y)*.12)   # beyond this line it is the arm
    neck=1.452-.058*np.exp(-(x/.075)**2)*(z>-.01)-.03*np.exp(-(x/.07)**2)*(z<=-.01)-y; q=np.where((arm>0)&(y<1.36),y-1.222,np.minimum(y-1.142,neck)); V,F=split(v,f,q); n=WOM.grad(V); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-6); V=V+n*.0055; paint(m,V,F,np.array([(.95,.95,.95)]*len(V)),weigh(WOM,V),CLOTH); return m
def hems():  # neat edges for the blouse
    m=M(); F=TRU[1]; limb(round_(F,1.142,.0055,36),.0032,WH,TRIM,wtorso,m,2.); armring(m,1.238,.0065,.005,WH,TRIM,1,2.2)
    P=[]; 
    for i in range(40): a=2*math.pi*i/40; P.append((math.sin(a)*(.118),1.438+.012*abs(math.sin(a))-(.04*max(0,math.cos(a))**2)-.006*(math.cos(a)<0),-.012+math.cos(a)*.1))
    limb(WOM.onto(np.array(P),.004),.0042,WH,TRIM,lambda p:{'chest':1},m,1.5); return m
# ---------------------------------------------------------------- jewels
def jewels(f=0,rich=1):
    m=M(); F=WOM if f else MAN; armring(m,1.265 if not f else 1.215,.004,.0065,f=f,sq=1.6); 
    for q in range(1+rich): armring(m,.945-.014*q,.004,.0052,f=f)
    legring(m,.128,.004,.006,f=f)
    for k,(y0,dr,r) in enumerate(((1.468,.028,.0055),(1.45,.075,.0062),(1.44,.14,.0045))[:1+rich]):
        P=[(math.sin(a)*(.078+.022*k),y0-dr*max(0,math.cos(a))**1.5+.012*(math.cos(a)<0),-.012+math.cos(a)*(.075+.02*k)) for a in np.linspace(0,2*math.pi,26,False)]; P=(TRU[f]).onto(np.array(P),.006); limb(P,r,GD,METAL,{'chest':1},m)
        for i in range(-3,4): p=P[i%26]; m.ball((p[0],p[1]-.009,p[2]+.004),(.0075,.0095,.005),('#c4162a','#1f8a5a','#f0e6d0')[k] if i%2==0 else GD,METAL if i%2 else MATTE,{'chest':1},n=6,m=4)
    earrings(m); return m
def earrings(m):
    for s in(-1,1): p=W_((s*.083,-.036,-.002)); m.ring(p,.0125,.0036,GD,METAL,HW,n=12,m=5,axis='x'); m.ball((p[0],p[1]-.018,p[2]),(.006,.009,.006),GD,METAL,HW,n=6,m=5)
def beads(): # rudraksha
    m=M(); P=[(math.sin(a)*.088,1.462-.13*max(0,math.cos(a))**1.4+.008*(math.cos(a)<0),-.012+math.cos(a)*.085) for a in np.linspace(0,2*math.pi,34,False)]; P=TRU[0].onto(np.array(P),.0145); limb(P,.004,(.2,.1,.06),MATTE,{'chest':1},m)
    for i,p in enumerate(P): m.ball(tuple(p),(.0078,.0072,.0078),'#5a2c18' if i%2 else '#6e3a20',w={'chest':1},n=5,m=3)
    return m
def thread(): # the sacred thread
    m=M(); P=[(.1,1.49,-.02),(.075,1.42,.09),(0,1.28,.13),(-.1,1.1,.1),(-.145,1.02,.0),(-.1,1.12,-.1),(0,1.3,-.13),(.08,1.44,-.1)]; q=[]
    for i in range(8):
        a,b,c,d=[A(*P[(i+k)%8]) for k in(-1,0,1,2)]
        for u in(0,.25,.5,.75): q.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
    limb(TRU[0].onto(np.array(q),.0055),.003,(.93,.88,.76),MATTE,wtorso,m); return m
def sun(): # a bronze sun on a black thread
    m=M(); P=TRU[0].onto(np.array([(math.sin(a)*.075,1.468-.075*max(0,math.cos(a))**1.5,-.012+math.cos(a)*.075) for a in np.linspace(0,2*math.pi,26,False)]),.006); limb(P,.0028,(.05,.035,.03),MATTE,{'chest':1},m); p=P[0]; m.ball((0,p[1]-.022,p[2]+.004),(.021,.021,.006),'#ffc23a',METAL,{'chest':1},n=14,m=6)
    for i in range(8): a=i*math.pi/4; m.box((math.sin(a)*.026,p[1]-.022+math.cos(a)*.026,p[2]+.003),(.006,.011,.005),'#d98a1c',METAL,{'chest':1},bev=0,rz=-a)
    return m
def cords(): m=M(); armring(m,1.24,.003,.0045,(1,1,1),EXTRA); return m
# ---------------------------------------------------------------- feet and arms
def sandal():
    m=M()
    for s in(-1,1):
        S='L' if s>0 else 'R'; O=[(.1,-.068),(.132,-.068),(.147,-.05),(.152,-.02),(.158,.05),(.172,.108),(.158,.15),(.118,.17),(.09,.158),(.086,.09),(.093,.02),(.085,-.02)]; k=len(O); vs=[(s*x,y,z) for y in(-.006,.008) for x,z in O]+[(s*.122,.008,.05),(s*.122,-.006,.05)]
        fs=[(i,(i+1)%k,(i+1)%k+k,i+k) for i in range(k)]+[(i+k,(i+1)%k+k,2*k) for i in range(k)]+[((i+1)%k,i,2*k+1) for i in range(k)]; fs=fs if s<0 else [tuple(reversed(f)) for f in fs]; m.add(vs,fs,(.8,.8,.8),LEATH,{'foot'+S:1})
        G=[[MAN.onto(np.array([(.118+math.sin(a)*.05,.03+math.cos(a)*.04,z)]),.004,6)[0] for a in np.linspace(-1.75,1.75,9)] for z in(.066,.084)]; G=np.array(G); G[...,0]*=s; sheet(m,G if s<0 else G[:,::-1],lambda t,u,p:(1,1,1),LEATH,{'foot'+S:1})
        P=MAN.onto(np.array([(.1165+math.sin(a)*.04,.105+.012*math.cos(a),-.008+math.cos(a)*.04) for a in np.linspace(0,2*math.pi,14,False)]),.003); P[:,0]*=s; limb(P if s>0 else P[::-1],.0045,(1,1,1),LEATH,{'foot'+S:.5,'shin'+S:.5},m,1.8)
    return m
def shoe():
    m=M()
    for s in(-1,1):
        S='L' if s>0 else 'R'; R=[]
        for z,x,w,h in((-.074,.117,.02,.05),(-.05,.117,.038,.072),(-.01,.118,.04,.07),(.04,.121,.046,.056),(.09,.126,.05,.044),(.135,.128,.044,.034),(.165,.128,.026,.028),(.18,.128,.01,.04)):
            R.append([(s*(x+math.sin(a)*w),max(-.006,h*.5+math.cos(a)*h*.55),z) for a in np.linspace(0,2*math.pi,14,False)])
        R=[[tuple(np.mean(R[0],0))]*14]+R+[[tuple(np.mean(R[-1],0)+A(0,.008,.006))]*14]; G=np.array(R)[:,::-1] if s>0 else np.array(R); b=len(m.f); hoop(m,G,lambda t,u,p:(1,1,1,TRIM if t>.8 else LEATH),LEATH,{'foot'+S:1})
        a=[Vector(m.v[i]) for i in m.f[b+34][:3]]; nr=(a[1]-a[0]).cross(a[2]-a[0]); cen=Vector((s*.12,.025,a[0].z))
        if nr.dot(a[0]-cen)<0:
            for i in range(b,len(m.f)): m.f[i]=tuple(reversed(m.f[i])); m.cc[i]=list(reversed(m.cc[i]))
        m.ball((s*.128,.05,.184),(.007,.007,.007),WH,TRIM,{'foot'+S:1},n=6,m=4)
    return m
def bracer(metal=False):
    m=M(); fl=PLATE if metal else LEATH; col=(1,1,1)
    for s in(-1,1):
        S='L' if s>0 else 'R'; P=np.array([round_(ARM[0],y,o,16,c=(AX(y),0),far=.075) for y,o in((.925,.004),(.927,.009),(.97,.0065),(1.03,.0065),(1.078,.0075),(1.08,.004))]); P[:,:,0]*=s; hoop(m,P if s>0 else P[:,::-1],lambda t,u,p:tuple([.8+.2*(abs(t-.5)>.35)]*3) if not metal else tuple(x*(.85+.15*(abs(t-.5)<.3)) for x in col),fl,{'fore'+S:1})
        for y in((.945,1.005,1.062) if not metal else (.932,1.074)): Q=round_(ARM[0],y,.0085,16,c=(AX(y),0),far=.075); Q[:,0]*=s; limb(Q if s>0 else Q[::-1],.0035,(.5,.42,.36) if not metal else GD,LEATH if not metal else METAL,{'fore'+S:1},m)
    return m
# ---------------------------------------------------------------- armour
def plate(m,ys,off,colf,flag,n=44,F=None,w=wtorso,arc=(0,2*math.pi)): P=np.array([round_(F or TRU[0],y,o,n,arc) for y,o in zip(ys,off)]); hoop(m,P,colf,flag,w)
def pads(m,col,flag,edge=GD,k=3,big=1.,scallop=0):
    for s in(-1,1):
        S='L' if s>0 else 'R'
        for i in range(k):
            t=i/max(1,k-1); G=[]
            for v in(0,.55,.96,1.):
                row=[]
                for q in range(11):
                    a=-1.75+3.5*q/10; y=1.478-.045*i*big-.058*v-(.012*abs(math.sin(q*math.pi/2))*scallop if v==1 else 0); rad=(.026+.062*math.sin(min(1.45,v*1.2+.25+.35*t)))*big; row.append((s*(.198+.018*t+math.cos(a)*rad*.98),y,math.sin(a)*rad*1.12))
                G.append(row)
            G=np.array(G); sh=G.shape; G=MAN.lift(G.reshape(-1,3),.011-.002*i,3).reshape(sh); sheet(m,G[:,::-1] if s>0 else G,lambda t,u,p:((*edge,METAL) if t>.9 else (*(c*(.8+.25*t) for c in col),flag)),flag,{'arm'+S:.8,'chest':.2},both=.004)
def kavach(kind='metal'):
    m=M(); base=(1,1,1); fl=LEATH if kind=='leather' else PLATE; ed=GD
    ys=[];off=[];mk=[]; lam=[1.05,1.095,1.14,1.185,1.23,1.275]
    for i,y in enumerate(lam): ys+=[y,y+.004,y+.043]; off+=[.017,.021,.0115]; mk+=[1,0,0]
    ys+=[1.32,1.324,1.37,1.41,1.437,1.442]; off+=[.018,.021,.018,.016,.0155,.011]; mk+=[1,0,0,0,1,1]
    plate(m,ys,off,lambda t,u,p:((*ed,METAL) if mk[round(t*(len(ys)-1))] and kind!='leather' else (*(c*(.82+.2*math.sin(t*len(lam)*6.28+1)*.5+.1) for c in base),fl)),fl)
    f=round_(TRU[0],1.345,.021,3,arc=(-.05,.05))[1]; m.ball(tuple(f),(.034,.034,.012),ed if kind!='leather' else '#b8772e',METAL,{'chest':1},n=16,m=6)
    if kind!='leather':
        for i in range(10): a=i*math.pi/5; m.box((f[0]+math.sin(a)*.044,f[1]+math.cos(a)*.044,f[2]-.004),(.007,.018,.008),ed,METAL,{'chest':1},bev=0,rz=-a)
        m.ball((f[0],f[1],f[2]+.01),(.011,.011,.006),'#c4162a',w={'chest':1},n=8,m=5)
    else:
        for y in(1.12,1.21,1.3):
            for a in np.linspace(-1.2,1.2,7): p=round_(TRU[0],y,.017,3,arc=(a-.02,a+.02))[1]; m.ball(tuple(p),(.0055,.0055,.0035),'#c98a45',METAL,wtorso(p),n=6,m=4)
    pads(m,base,fl,ed if kind!='leather' else lin('#b8772e'),3 if kind!='leather' else 2)
    for i in range(11): # the skirt of straps
        a=(i-5)*.5; p=round_(TRU[0],.93,.05,3,arc=(a-.05,a+.05))[1]; m.box((p[0],.905,p[2]),(.066,.17,.012),(.62,.55,.5) if kind=='leather' else lin('#5c2c18'),LEATH if kind=='leather' else MATTE,{'hips':1},bev=.004,ry=math.atan2(p[0],p[2])); m.box((p[0]*1.03,.835,p[2]*1.03),(.05,.02,.014),ed if kind!='leather' else '#b8772e',METAL,{'hips':1},bev=0,ry=math.atan2(p[0],p[2]))
    return m
def greaves(col=(1,1,1)):
    m=M()
    for s in(-1,1): P=np.array([round_(MAN,y,o,14,c=(.115,-.004),far=.085) for y,o in((.16,.006),(.162,.012),(.3,.01),(.43,.012),(.47,.018),(.475,.008))]); P[:,:,0]*=s; hoop(m,P if s>0 else P[:,::-1],lambda t,u,p:((*GD,METAL) if t<.1 or t>.78 else (*col,PLATE)),PLATE,{'shin'+('L' if s>0 else 'R'):1})
    return m
def quiver():
    m=M(); q=M(); q.loft([(0,-.28,0,.046,.046),(0,.18,0,.06,.06)],12,'#6b2d17'); q.ring((0,.17,0),.062,.01,GD); q.ring((0,-.02,0),.056,.007,GD); q.ring((0,-.24,0),.05,.009,GD)
    for i in range(8):
        a=i*.8; x,z=math.sin(a)*.034,math.cos(a)*.034; q.tube([(x,.1,z),(x*1.4,.33,z*1.4)],.0045,5,'#d8b071')
        for r in range(3): q.box((x*1.4,.315,z*1.4),(.028,.07,.003),'#f3efe2' if i%2 else '#d13b22',bev=0,ry=r*1.05)
    n0=len(m.v); m.join(q,(-.05,1.3,-.185),rz=.42,rx=.1)
    for i in range(n0,len(m.v)): m.w[i]={'chest':1}
    drape(m,[(-.14,1.5,-.02),(-.12,1.42,.09),(0,1.28,.13),(.12,1.13,.1),(.15,1.08,.0),(.08,1.16,-.1)],[.03]*6,TRU[0],LEATH,LEATH,cols=3,off=.014,pl=1,puff=0); return m
def apron():
    m=M(); G=[[( (i/8-.5)*w,y,z-abs(i/8-.5)**2*.3) for i in range(9)] for y,w,z in((1.37,.19,.14),(1.28,.25,.15),(1.16,.3,.15),(1.02,.34,.17),(.86,.36,.19),(.7,.36,.19),(.58,.35,.185))]; G=np.array(G); G=MAN.lift(G.reshape(-1,3),.03).reshape(G.shape); sheet(m,G[::-1],lambda t,u,p:tuple([.8+.15*math.sin(p[0]*40+p[1]*17)]*3),LEATH,lambda p:wtorso(p) if p[1]>1 else wf(p)); 
    P=[(math.sin(a)*.09,1.475-.1*max(0,math.cos(a))**2,-.012+math.cos(a)*.09) for a in np.linspace(0,2*math.pi,24,False)]; limb(TRU[0].onto(np.array(P),.01),.006,(.7,.7,.7),LEATH,{'chest':1},m); return m
def cloak(col=CLOTH):   # over both shoulders and down the back
    m=M(); n=23; rows=13; G=[]
    for j in range(rows):
        t=j/(rows-1); row=[]
        for i in range(n):
            u=(i/(n-1)-.5)*2; a=u*2.0; k=1+.05*math.sin(i*1.7+t*1.5)*t; rx=(.085+.15*min(1,t*4)+.085*t)*k; rz=(.075+.07*min(1,t*4)+.11*t)*k; row.append((math.sin(a)*rx,1.515-(.05*min(1,t*4))-max(0,t-.1)*1.12,-.012-math.cos(a)*rz))
        G.append(row)
    G=np.array(G); G=MAN.lift(G.reshape(-1,3),.02,3).reshape(G.shape)
    def w(p):
        if p[1]>1.4: return shw(p)
        k=ss(1.0,1.4,p[1]); return {'sash':1-k,'chest':k} if p[2]<.03 else {'chest':.4+.6*k,'spine':.6-.6*k}
    def shw(p): q=ss(.13,.24,abs(p[0])); return {'chest':1-.55*q,'arm'+('L' if p[0]>0 else 'R'):.55*q}
    sheet(m,G[:,::-1],lambda t,u,p:(*([.8+.2*math.sin(u*(n-1)*1.7+t*1.5)]*3),TRIM if (t>.94 or u<.03 or u>.97) else col),col,w,both=.006); f=TRU[0].onto(np.array([(0,1.45,.08)]),.012)[0]; m.ball(tuple(f),(.018,.018,.008),GD,METAL,{'chest':1},n=10,m=6); m.tube([(-.12,1.485,.03),(-.05,1.462,.075),(0,1.45,f[2]),(.05,1.462,.075),(.12,1.485,.03)],.005,6,GD,METAL,{'chest':1}); return m
