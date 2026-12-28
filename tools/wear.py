"""The hero in pieces: a bare body, three faces, hair, beards, tilaks, and clothes for six places on the body.
Skin, hair and cloth are painted near white, so the game can tint them to any tone or dye."""
from characters import *
from mathutils.kdtree import KDTree
import bpy
W=(1,1,1); K=1.12
def H(x,y,z): return (x*K,1.58+(y-1.58)*K,z*K)
HW={'head':1}
SK=(.86,.86,.86); LT=(1,.97,.93); DK=(.7,.65,.63)
def fuse(m,vox,rounds,tris,colf):
    """Melts overlapping shapes into one skin, then carries the bone weights over from the nearest old points."""
    import bmesh
    me=bpy.data.meshes.new('f'); me.from_pydata([(x,-z,y) for x,y,z in m.v],[],[tuple(f) for f in m.f]); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
    o=bpy.data.objects.new('f',me); bpy.context.scene.collection.objects.link(o); bpy.context.view_layer.objects.active=o
    r=o.modifiers.new('r','REMESH'); r.mode='VOXEL'; r.voxel_size=vox; q=o.modifiers.new('s','SMOOTH'); q.factor=.5; q.iterations=rounds; d=o.modifiers.new('d','DECIMATE'); d.ratio=1
    dg=bpy.context.evaluated_depsgraph_get(); n=sum(len(p.vertices)-2 for p in o.evaluated_get(dg).data.polygons); d.ratio=min(1,tris/n); dg.update(); e=o.evaluated_get(dg).to_mesh()
    kd=KDTree(len(m.v)); [kd.insert(v,k) for k,v in enumerate(m.v)]; kd.balance(); out=M(); vs=[(v.co.x,v.co.z,-v.co.y) for v in e.vertices]; ws=[]
    for v in vs:
        t={}
        for co,k,dist in kd.find_n(v,5):
            f=1/(dist*dist+1e-5)
            for b,x in m.w[k].items(): t[b]=t.get(b,0)+x*f
        top=sorted(t.items(),key=lambda q:-q[1])[:4]; z=sum(x for _,x in top); ws.append({b:x/z for b,x in top})
    out.add(vs,[tuple(p.vertices) for p in e.polygons],W,colf=smooth(colf)); out.w=ws; bpy.data.objects.remove(o); return out
def body():
    m=M()
    m.loft([(0,.84,0,.12,.1),(0,.9,0,.165,.125),(0,.98,0,.158,.12),(0,1.08,.004,.146,.106),(0,1.18,.012,.166,.12),(0,1.29,.018,.2,.138),(0,1.37,.012,.214,.136),(0,1.44,0,.19,.108),(0,1.485,-.008,.125,.082),(0,1.53,-.004,.074,.068)],20,W,w=wtorso)
    for s in(-1,1):
        S='L' if s>0 else 'R'; m.ball((s*.088,1.335,.094),(.1,.07,.047),W,w={'chest':1},n=16,m=10); m.ball((s*.218,1.405,0),(.078,.082,.08),W,w={'arm'+S:.7,'chest':.3},n=14,m=10); m.ball((s*.1,1.46,-.02),(.1,.04,.05),W,w={'chest':1},n=12,m=8)
        for y in(1.1,1.165,1.23): m.ball((s*.036,y,.1+.012*(y-1.1)/.13),(.034,.03,.022),W,w={'spine':.5,'chest':.5} if y>1.15 else {'spine':1},n=8,m=6)
    m.loft([(0,1.46,-.004,.07,.066),(0,1.52,.002,.06,.06),(0,1.61,.012,.056,.058)],12,W,w={'neck':1})
    for s,x in(('L',1),('R',-1)):
        m.loft([(x*.232,1.44,0,.05,.055),(x*.24,1.38,0,.068,.07),(x*.245,1.29,.008,.068,.073),(x*.25,1.19,0,.054,.055),(x*.255,1.14,0,.049,.051),(x*.258,1.06,.004,.056,.057),(x*.262,.96,0,.042,.044),(x*.265,.9,0,.034,.038)],14,W,w=warm(s))
        m.ball((x*.267,.845,.004),(.04,.066,.05),W,w={'hand'+s:1},n=12,m=8); m.ball((x*.25,.862,.036),(.017,.036,.018),W,w={'hand'+s:1},n=8,m=6)
        m.loft([(x*.1,.92,0,.098,.108),(x*.105,.76,0,.095,.103),(x*.108,.62,0,.078,.08),(x*.114,.5,.008,.062,.066),(x*.115,.38,-.012,.063,.068),(x*.115,.2,-.008,.042,.046),(x*.115,.08,-.004,.044,.052),(x*.115,.03,-.004,.044,.052)],14,W,w=wleg(s))
        m.ball((x*.118,.045,.055),(.052,.045,.118),W,w={'foot'+s:1},n=12,m=8)
        for i in range(4): m.ball((x*(.118+(i-1.5)*.025),.026,.162-.008*abs(i-1)),(.015,.019,.024),W,w={'foot'+s:1},n=8,m=6)
    def c(p):
        q=mix(SK,LT,ss(1.05,1.42,p[1])); q=mix(q,DK,.8*(1-ss(.86,.93,p[1]))*(abs(p[0])>.2)); q=mix(q,DK,.7*(1-ss(.05,.14,p[1])))
        for s in(-1,1): q=mix(q,(.62,.46,.42),1-ss(.009,.019,math.dist(p,(s*.098,1.312,.152))))
        return q
    return fuse(m,.0105,5,5200,c)
FACES={1:dict(skull=(.096,.128,.108),jaw=(.066,.058,.066),jy=1.634,chin=.026,nose=(.0125,.03),hook=.0,brow=.1,bw=.045,mouth=.032,eye=.0195),
       2:dict(skull=(.1,.124,.108),jaw=(.08,.062,.07),jy=1.63,chin=.034,nose=(.0155,.03),hook=.004,brow=.2,bw=.05,mouth=.036,eye=.018),
       3:dict(skull=(.09,.13,.106),jaw=(.056,.062,.064),jy=1.626,chin=.022,nose=(.011,.036),hook=.007,brow=.0,bw=.042,mouth=.029,eye=.0205)}
def face(n):
    f=FACES[n]; m=M(); k=lambda r:tuple(q*K for q in r); B=lambda c,r,a=14,b=10: m.ball(H(*c),k(r),W,w=HW,n=a,m=b); nw,nl=f['nose']
    B((0,1.7,.012),f['skull'],24,18); B((0,f['jy'],.034),f['jaw'],18,12); B((0,1.588,.082),(f['chin'],.02,.026)); B((0,1.644,.098),(.034,.022,.02))
    m.tube([H(0,1.727,.114),H(0,1.705,.128+f['hook']),H(0,1.722-nl-.018,.147),H(0,1.722-nl-.028,.128)],[.0085*K,.0095*K,nw*K,nw*.8*K],10,W,w=HW)
    for s in(-1,1):
        B((s*nw*1.05,1.722-nl-.022,.128),(.0085,.0085,.012),10,8); B((s*.033,1.737,.1),(.027,.0095,.017)); B((s*.056,1.672,.07),(.032,.024,.034)); B((s*(f['skull'][0]+.002),1.69,-.002),(.012,.032,.021),10,8)
    def c(p):
        q=mix(SK,LT,ss(1.56,1.82,p[1])); x,y,z=p[0]/K,1.58+(p[1]-1.58)/K,p[2]/K
        if abs(x)>f['skull'][0]-.004: q=mix(q,DK,.5)
        for s in(-1,1): q=mix(q,(.93,.72,.68),.4*(1-ss(.012,.04,math.dist((x,y,z),(s*.055,1.67,.105)))))
        return q
    o=fuse(m,.0062,3,2300,c)
    for s in(-1,1):  # eyelids
        e=f['eye']; o.tube([H(s*(.037-e),1.7115,.1075),H(s*.031,1.7215,.1195),H(s*.043,1.7215,.1175),H(s*(.037+e),1.713,.1015)],[.0025*K,.0048*K,.0048*K,.0025*K],6,DK,w=HW)
    return o
def eyes(n):
    f=FACES[n]; m=M(); e=f['eye']
    for s in(-1,1): m.ball(H(s*.037,1.711,.1045),(e*K,.0105*K,.0125*K),'#fff6e6',w=HW,n=10,m=7); m.ball(H(s*.0365,1.711,.1125),(.0088*K,.0095*K,.0062*K),'#1c0e08',w=HW,n=9,m=6)
    q=f['mouth']; m.tube([H(-q,1.6455,.106),H(-q*.4,1.647,.1185),H(0,1.6455,.12),H(q*.4,1.647,.1185),H(q,1.6455,.106)],[.0015*K,.0042*K,.0038*K,.0042*K,.0015*K],6,'#7a3a2c',w=HW); m.tube([H(-q*.8,1.6415,.11),H(0,1.638,.119),H(q*.8,1.6415,.11)],[.0015*K,.005*K,.0015*K],6,'#a05442',w=HW); return m
def brow(n):
    f=FACES[n]; m=M()
    for s in(-1,1): y=f['brow']*.03; m.tube([H(s*.013,1.737-y,.1215),H(s*.032,1.7415,.12),H(s*(.018+f['bw']),1.739+y*.4,.103)],[.004*K,.0062*K,.002*K],6,W,w=HW,flat=.7)
    return m
back=lambda p:{'head':ss(1.45,1.7,p[1]),'chest':1-ss(1.45,1.7,p[1])}
def shell(m): m.ball(H(0,1.735,-.022),(.106*K,.108*K,.112*K),W,w=HW,n=14,m=8,bump=.12); m.ball(H(0,1.64,-.075),(.085*K,.085*K,.05*K),W,w={'head':.7,'neck':.3},n=10,m=6)
def hair(n):
    m=M(); shell(m)
    if n==2: m.loft([(0,1.76,-.06,.112,.06),(0,1.6,-.1,.122,.055),(0,1.44,-.135,.11,.04),(0,1.32,-.145,.05,.018)],12,W,w=back,fold=.05)
    if n==3: m.ball(H(0,1.862,-.03),(.052*K,.056*K,.052*K),W,w=HW,n=10,m=7); m.ring(H(0,1.828,-.028),.042*K,.011*K,(.35,.3,.28),MATTE,HW,n=12)
    if n==4:
        r=random.Random(4)
        for i in range(26):
            a=r.uniform(0,6.28); e=r.uniform(-.25,1.3); d=Vector((math.sin(a)*math.cos(e),math.sin(e),math.cos(a)*math.cos(e)))
            if d.z>.35 and d.y<.55: continue
            m.ball(H(d.x*.098,1.735+d.y*.1,-.022+d.z*.1),(.04*K,)*3,W,w=HW,n=7,m=5,bump=.2,seed=i)
    return m
def beard(n):
    m=M()
    for s in(-1,1): m.tube([H(s*.004,1.655,.122),H(s*.03,1.65,.118),H(s*.055,1.662 if n!=3 else 1.64,.1)],[.01*K,.009*K,.003*K],6,W,w=HW)
    if n>1:
        L=.045 if n==2 else .13; m.loft([(0,1.648,.062,.074,.066),(0,1.6,.075,.07,.062),(0,1.6-L*.5,.085,.05,.045),(0,1.6-L,.08,.012,.014)],12,W,w=HW)
        for s in(-1,1): m.ball(H(s*.075,1.66,.045),(.026*K,.05*K,.045*K),W,w=HW,n=7,m=5)
    return m
fz=lambda x,y,o=.004:.012+.108*math.sqrt(max(0,1-(x/.1)**2-((y-1.7)/.128)**2))+o
def tilak(n):
    m=M()
    if n==1: m.box(H(0,1.765,fz(0,1.765,.002)),(.012*K,.045*K,.012*K),'#d1281c',w=HW,bev=.003,rx=-.25)
    if n==2:
        for i in range(3): m.tube([H(x,1.752+i*.0165,fz(x,1.752+i*.0165)) for x in(-.045,-.03,-.015,0,.015,.03,.045)],.0045*K,5,'#f4eee0',w=HW)
        m.ball(H(0,1.768,fz(0,1.768,.006)),(.009*K,.011*K,.008*K),'#d1281c',w=HW,n=8,m=5)
    if n==3:
        for s in(-1,1): m.tube([H(s*q,y,fz(s*q,y)) for q,y in((.004,1.745),(.012,1.757),(.015,1.772),(.016,1.79))],.0045*K,5,'#fff3d8',w=HW)
        m.box(H(0,1.772,fz(0,1.772,.002)),(.007*K,.034*K,.01*K),'#d1281c',w=HW,bev=.002,rx=-.25)
    return m
# ---------- clothes ----------
def wfan(p): h=ss(.62,.98,p[1]); return {'hips':h,'thighL':(1-h)*.5,'thighR':(1-h)*.5}
def dhoti(hem=GOLD,sash='#d8c9a8',torn=False,gold=False):
    m=M(); hm=lin(hem); sh=(.62,.56,.5); r=random.Random(9); low=.53 if torn else .36
    def dc(p):
        if not torn: return hm if p[1]<.405 else mix(sh,W,ss(.4,.9,p[1]))
        c=mix(sh,(.95,.93,.9),ss(.5,.95,p[1])); return mix(c,(.42,.36,.3),.75) if noise.noise(Vector(p)*9)>.28 else c
    for s,x in(('L',1),('R',-1)):
        if torn:
            R0=[(x*.075,1.02,0,.1,.128,.2),(x*.092,.92,.002,.118,.146,.5),(x*.108,.78,.006,.122,.142,1),(x*.115,.66,.006,.116,.13,1)]; m.loft(R0,18,W,w=wleg(s,True),colf=dc,fold=.045,cap=False)
            vs=[];fs=[];n=18
            for i in range(n):  # ragged edge, longer here and shorter there
                a=2*math.pi*i/n; k=1+.045*(1 if i%2 else -1); X,Z=math.sin(a)*k,math.cos(a)*k; vs.append((x*.115+X*.116,.66,.006+Z*.13)); d=.03+.13*r.random(); vs.append((x*.118+X*.118,.66-d,.006+Z*.13))
            for i in range(n): a=2*i;b=2*((i+1)%n); fs.append((a+1,b+1,b,a))
            m.add(vs,fs,W,w=wleg(s,True),colf=dc); m.loft([(x*.115,.6,.006,.108,.122),(x*.108,.78,.006,.112,.132)],18,sh,w=wleg(s,True),cap=False)
        else:
            m.loft([(x*.075,1.02,0,.1,.128,.2),(x*.092,.92,.002,.118,.148,.5),(x*.108,.78,.006,.128,.15,1),(x*.118,.62,.006,.124,.138,1),(x*.122,.5,.004,.118,.128,1),(x*.124,.412,.002,.122,.13,1.1),(x*.124,.36,.002,.124,.132,1.2)],18,W,w=wleg(s,True),colf=dc,fold=.055,cap=False); m.loft([(x*.124,.36,.002,.118,.126),(x*.122,.5,.004,.11,.12)],18,sh,w=wleg(s,True),cap=False)
    if torn: m.loft([(0,1.02,0,.15,.12),(0,.93,.002,.155,.136),(0,.84,.004,.12,.13),(0,.77,.006,.06,.1)],16,W,w={'hips':1},colf=dc)
    if not torn:
        vs=[];fs=[];n=9
        for j,(y,wd,z) in enumerate(((1.0,.05,.128),(.85,.075,.158),(.65,.1,.166),(.46,.12,.16))):
            for i in range(n): vs.append(((i/(n-1)-.5)*2*wd,y,z+(.013 if i%2 else -.013)*(1+j*.35)))
        for j in range(3):
            for i in range(n-1): a=j*n+i; fs+=[(a,a+n,a+n+1,a+1),(a+1,a+n+1,a+n,a)]
        m.add(vs,fs,W,w=wfan,colf=lambda p:hm if p[1]<.52 else W)
    m.loft([(0,.965,0,.176,.142),(0,1.0,0,.182,.148),(0,1.045,0,.17,.134),(0,1.06,0,.155,.12)] if not torn else [(0,.99,0,.17,.136),(0,1.015,0,.178,.144),(0,1.045,0,.166,.13)],18,sash,w={'hips':.7,'spine':.3},fold=.02)
    m.ball((-.09,1.0,.135),(.04,.035,.025),sash,w={'hips':1},n=8,m=5)
    if not torn:
        for dx,l in((-.105,.4),(-.07,.32)): m.box((dx,1.0-l/2,.155),(.045,l,.012),sash,w=lambda p:{'hips':ss(.6,.95,p[1]),'thighR':1-ss(.6,.95,p[1])},bev=.004)
    if gold: m.ring((0,1.0,0),.184,.012,GOLD,w={'hips':.7,'spine':.3},n=20,sq=.8); m.ball((0,1.0,.152),(.03,.03,.016),GOLD,METAL,{'hips':1},n=10,m=6)
    return m
def upper(hem=GOLD):
    m=M(); P=[(.19,1.475,-.05),(.15,1.475,.07),(.05,1.36,.182),(-.06,1.2,.165),(-.15,1.08,.1),(-.17,1.03,0),(-.1,1.1,-.12),(.03,1.28,-.16),(.13,1.42,-.125),(.19,1.475,-.05)]
    m.tube(P,[.05,.055,.06,.055,.05,.05,.05,.055,.055,.05],8,W,w=wtorso,flat=.3,cap=False); vs=[];fs=[]
    for j in range(7):
        t=j/6
        for i in range(6): vs.append((.17+(i/5-.5)*(.13+.09*t),1.46-t*.62,-.135-.05*math.sin(t*2.5)-(.012 if i%2 else -.012)))
    for j in range(6):
        for i in range(5): a=j*6+i; fs+=[(a,a+1,a+7,a+6),(a+6,a+7,a+1,a)]
    m.add(vs,fs,W,w={'sash':1},colf=lambda p:lin(hem) if p[1]<.92 else W); return m
def cloak():  # a raider's dark shawl: over both shoulders and down the back
    m=M(); vs=[];fs=[]; n=15; rows=8; dark=lin('#3a2a2c'); red=lin('#7a241c')
    for j in range(rows):
        t=j/(rows-1)
        for i in range(n):
            a=(i/(n-1)-.5)*3.9; k=1+.035*(1 if i%2 else -1)*(.3+t); rx=(.13+.15*min(1,t*3.2)+.05*t)*k; rz=(.1+.085*min(1,t*3.2)+.09*t)*k; vs.append((math.sin(a)*rx,1.51-(.06*t if t<.2 else .02+t*.72),-math.cos(a)*rz-.01*t))
    for j in range(rows-1):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    def w(p):
        if p[1]>1.36: return wtorso(p)
        k=ss(.95,1.36,p[1]); return {'sash':1-k,'chest':k} if p[2]<-.02 else {'chest':.5+.5*k,'spine':.5-.5*k}
    m.add(vs,fs,W,w=w,colf=lambda p:red if p[1]<.88 else dark); m.ring((0,1.49,0),.125,.034,dark,MATTE,wtorso,n=16,sq=.85); m.ball((.05,1.46,.125),(.03,.03,.015),GOLD,METAL,{'chest':1},n=8,m=5); return m
def armour(col,trim,flag=METAL):
    m=M(); m.loft([(0,1.05,.004,.172,.134),(0,1.18,.014,.192,.148),(0,1.3,.022,.232,.172),(0,1.39,.014,.236,.164),(0,1.45,.0,.2,.13)],18,col,flag,wtorso)
    for y in(1.1,1.2,1.3): m.ring((0,y,.014),(.182 if y<1.15 else .2 if y<1.25 else .234),.009,trim,flag,w=wtorso,n=20,sq=.75)
    m.ring((0,1.3,.19),.045,.012,trim,flag,w={'chest':1},n=14,axis='z'); m.ball((0,1.3,.188),(.03,.03,.015),trim,flag,{'chest':1},n=8,m=5)
    for s,x in(('L',1),('R',-1)):
        for i in range(3): m.ball((x*(.24+.012*i),1.44-.045*i,0),((.105-.006*i),.045,.105-.006*i),col,flag,{'arm'+s:.8,'chest':.2},n=12,m=6)
    for i in range(7): an=(i-3)*.42; m.box((math.sin(an)*.19,.88,math.cos(an)*.162),(.062,.2,.018),'#5a2c14',w={'hips':1},bev=.006,ry=an)
    return m
def headband():
    m=M(); m.ring(H(0,1.768,-.004),.111*K,.014*K,W,MATTE,HW,n=18,sq=1.06,sy=1.7); m.ball(H(0,1.768,-.125),(.022*K,.02*K,.016*K),W,w=HW,n=8,m=5)
    for s,l in((-1,.17),(1,.13)): m.tube([H(s*.01,1.765,-.13),H(s*.03,1.7,-.16),H(s*.035,1.768-l,-.17)],[.012,.02,.012],6,W,w=HW,flat=.35)
    return m
def turban():
    m=M()
    for i,(y,r,t) in enumerate(((1.765,.1,.036),(1.8,.098,.038),(1.835,.075,.036))): m.ring(H(0,y,-.005+i*.004),r*K,t*K,(1-.1*i,)*3,MATTE,HW,n=16,m=8,sq=1.06)
    m.ball(H(0,1.85,0),(.06*K,.03*K,.06*K),W,w=HW,n=10,m=5); m.tube([H(.06,1.76,-.1),H(.08,1.66,-.13),H(.07,1.56,-.12)],[.02,.028,.014],6,W,w=HW,flat=.4); m.ball(H(0,1.8,.125),(.016*K,.02*K,.01*K),GOLD,METAL,HW,n=8,m=5); return m
def wraps():
    m=M()
    for s,x in(('L',1),('R',-1)):
        m.loft([(x*.263,.92,0,.048,.05),(x*.262,.96,0,.051,.053),(x*.259,1.06,.004,.066,.067),(x*.257,1.1,.002,.062,.063)],12,W,w={'fore'+s:1},cap=False)
        for i in range(4): m.ring((x*(.263-.0018*i),.94+.045*i,.002),.05+.0048*i,.009,(.72,.68,.62),MATTE,w={'fore'+s:1},n=12,m=5)
    return m
def bracers():
    m=M()
    for s,x in(('L',1),('R',-1)):
        m.loft([(x*.262,.93,0,.05,.052),(x*.259,1.06,.004,.068,.069)],12,'#6d3318',w={'fore'+s:1})
        for y,r in((.94,.052),(1.05,.068)): m.ring((x*.261,y,.002),r,.009,BRONZE,w={'fore'+s:1},n=12)
    return m
def sandals():
    m=M()
    for s,x in(('L',1),('R',-1)):
        m.box((x*.118,.01,.055),(.122,.03,.275),'#5a3118',w={'foot'+s:1},bev=.012)
        m.tube([(x*.118-.056,.03,.04),(x*.118-.03,.088,.07),(x*.118,.098,.075),(x*.118+.03,.088,.07),(x*.118+.056,.03,.04)],.0115,6,'#8a4c22',w={'foot'+s:1}); m.tube([(x*.118,.096,.075),(x*.118,.07,.13),(x*.118-.01,.03,.165)],.009,6,'#8a4c22',w={'foot'+s:1}); m.ring((x*.115,.115,-.006),.052,.01,'#8a4c22',MATTE,w={'shin'+s:1},n=12,m=5)
    return m
# ---------- the city's cloth market ----------
def pagdi():  # a wide city turban with a jewel and a feather
    m=M()
    for i,(y,r,t) in enumerate(((1.76,.103,.04),(1.795,.112,.044),(1.835,.1,.044),(1.868,.07,.036))): m.ring(H(0,y,-.01+i*.004),r*K,t*K,W if i%2 else (.86,.84,.8),MATTE,HW,n=18,m=8,sq=1.06)
    m.ball(H(0,1.885,-.01),(.062*K,.035*K,.062*K),W,w=HW,n=10,m=5); m.tube([H(.05,1.76,-.12),H(.085,1.66,-.15),H(.1,1.52,-.15),H(.09,1.4,-.14)],[.02,.036,.04,.02],7,W,w={'head':1},flat=.35)
    m.ball(H(0,1.815,.128),(.022*K,.028*K,.012*K),GOLD,METAL,HW,n=10,m=6); m.ball(H(0,1.815,.139),(.011*K,.014*K,.006*K),'#d11f2e',w=HW,n=8,m=5)
    m.tube([H(0,1.84,.125),H(.004,1.92,.115),H(.012,2.0,.085),H(.02,2.04,.05)],[.004,.016,.013,.002],6,'#fff6e6',w=HW,flat=.3); return m
def silk():  # a silk cloth over both shoulders, gold at both ends
    m=M(); g=lin(GOLD)
    for s in(-1,1):
        P=[(s*.03,1.5,-.115),(s*.13,1.495,-.05),(s*.165,1.475,.06),(s*.13,1.36,.178),(s*.115,1.2,.17),(s*.112,1.05,.162),(s*.115,.9,.178),(s*.12,.76,.178)]
        m.tube(P,[.045,.055,.06,.056,.055,.055,.058,.06],8,W,w=lambda p:wtorso(p) if p[1]>1.05 else {'hips':ss(.7,1.05,p[1])*.6+.4,'thigh'+('L' if p[0]>0 else 'R'):.6-ss(.7,1.05,p[1])*.6},flat=.28,colf=lambda p:g if p[1]<.86 or .95<p[1]<.99 else W)
    m.tube([(-.13,1.49,-.06),(-.06,1.44,-.15),(.06,1.44,-.15),(.13,1.49,-.06)],[.045,.06,.06,.045],8,W,w=wtorso,flat=.3); return m
def zari():
    m=dhoti(hem=GOLD,sash=GOLD,gold=True)
    for i in range(5): m.ball((0,.52+i*.09,.172-.006*i),(.018,.018,.01),GOLD,METAL,lambda p:{'hips':ss(.62,.98,p[1]),'thighL':(1-ss(.62,.98,p[1]))*.5,'thighR':(1-ss(.62,.98,p[1]))*.5},n=7,m=4)
    return m
def armlet():
    m=M()
    for s,x in(('L',1),('R',-1)):
        w={'arm'+s:1}; m.ring((x*.246,1.31,.006),.084,.012,GOLD,METAL,w,n=16,sy=1.7); m.ball((x*.262,1.33,.084),(.03,.036,.014),GOLD,METAL,w,n=10,m=5); m.ball((x*.262,1.33,.096),(.013,.016,.008),'#d11f2e',w=w,n=8,m=4)
        for y in(.955,.99): m.ring((x*.262,y,.002),.053,.0085,GOLD,METAL,{'fore'+s:1},n=14)
    m.ring((0,1.46,.03),.112,.01,GOLD,METAL,{'chest':1},n=20,sq=.95); m.ball((0,1.36,.168),(.024,.028,.012),'#d11f2e',w={'chest':1},n=9,m=5); return m
def juti():  # shoes with a turned-up toe
    m=M()
    for s,x in(('L',1),('R',-1)):
        w={'foot'+s:1}; m.box((x*.118,.012,.055),(.118,.03,.28),'#4a2414',w=w,bev=.012); m.tube([(x*.118,.055,-.07),(x*.118,.06,.02),(x*.118,.055,.12),(x*.118,.06,.19),(x*.118,.1,.225),(x*.118,.125,.205)],[.052,.058,.054,.034,.014,.004],9,'#c8321f',w=w,colf=lambda p:lin(GOLD) if .02<p[2]<.06 or p[2]>.19 else lin('#b3202c'))
        m.ring((x*.116,.098,-.03),.05,.011,GOLD,MATTE,w=w,n=12,m=5)
    return m
def vest():  # a short quilted vest, open in front
    m=M(); vs=[];fs=[]; n=19; R=[(1.02,.172,.138),(1.1,.182,.144),(1.2,.198,.154),(1.3,.234,.174),(1.4,.236,.164),(1.47,.18,.125)]
    for y,rx,rz in R:
        for i in range(n): a=.38+(i/(n-1))*(2*math.pi-.76); vs.append((math.sin(a)*rx,y,math.cos(a)*rz+.014))
    for j in range(len(R)-1):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+1,a+n+1,a+n),(a+n,a+n+1,a+1,a)]
    g=lin(GOLD); m.add(vs,fs,W,w=wtorso,colf=lambda p:g if p[1]<1.06 or (p[2]>.1 and abs(p[0])<.085) else W if int(p[1]*22)%2 else (.8,.78,.74))
    for s,x in(('L',1),('R',-1)): m.ring((x*.225,1.44,0),.07,.016,GOLD,MATTE,{'arm'+s:.5,'chest':.5},n=12,m=5,axis='x')
    return m
# ---------- the champion's dress ----------
def patka():  # a broad sash of honour over one shoulder, gold flowers on it, tail behind
    m=M(); g=lin(GOLD); P=[(.18,1.49,-.05),(.15,1.495,.07),(.05,1.37,.198),(-.06,1.21,.185),(-.155,1.08,.115),(-.185,1.02,0),(-.1,1.1,-.14),(.03,1.28,-.18),(.13,1.43,-.14),(.18,1.49,-.05)]
    m.tube(P,[.07,.075,.08,.075,.07,.066,.066,.075,.075,.07],10,W,w=wtorso,flat=.24,cap=False)
    for i in range(1,5): a,b=Vector(P[i]),Vector(P[i+1]) if i<4 else Vector(P[i]); c=a.lerp(b,.5); m.ball((c.x,c.y+.004,c.z+.02),(.026,.026,.012),GOLD,METAL,wtorso,n=8,m=4)
    vs=[];fs=[]
    for j in range(8):
        t=j/7
        for i in range(6): vs.append((.17+(i/5-.5)*(.16+.12*t),1.47-t*.78,-.15-.06*math.sin(t*2.5)-(.012 if i%2 else -.012)))
    for j in range(7):
        for i in range(5): a=j*6+i; fs+=[(a,a+1,a+7,a+6),(a+6,a+7,a+1,a)]
    m.add(vs,fs,W,w={'sash':1},colf=lambda p:g if p[1]<.8 or .86<p[1]<.89 else W); m.ball((.165,1.49,.0),(.05,.03,.05),GOLD,METAL,{'chest':1},n=10,m=5); m.ball((.165,1.515,.0),(.02,.016,.02),'#d11f2e',w={'chest':1},n=7,m=4); return m
def kada():  # heavy gold rings on both arms, with red stones
    m=M()
    for s,x in(('L',1),('R',-1)):
        w={'arm'+s:1}; m.ring((x*.246,1.32,.006),.088,.017,GOLD,METAL,w,n=18,sy=2.1); m.ring((x*.246,1.285,.006),.084,.009,'#b3202c',MATTE,w,n=16); m.ball((x*.285,1.33,.066),(.038,.05,.022),GOLD,METAL,w,n=10,m=6); m.ball((x*.292,1.335,.082),(.018,.024,.012),'#d11f2e',w=w,n=8,m=4)
        for i in range(3): a=(i-1)*.5; m.add([(x*.27+math.sin(a-.2)*.03,1.36,.07),(x*.27+math.sin(a+.2)*.03,1.36,.07),(x*.27+math.sin(a)*.075,1.36+math.cos(a)*.075,.066)],[(0,1,2),(2,1,0)],GOLD,METAL,w)
        f={'fore'+s:1}; m.loft([(x*.264,.92,.002,.05,.054),(x*.262,.98,.002,.057,.06),(x*.26,1.05,.004,.068,.07)],14,GOLD,METAL,f); m.ring((x*.264,.925,.002),.052,.012,GOLD,METAL,f,n=14); m.ring((x*.26,1.05,.004),.069,.012,GOLD,METAL,f,n=14); m.ring((x*.262,.985,.002),.06,.009,'#b3202c',MATTE,f,n=14)
    m.ring((0,1.455,.03),.118,.014,GOLD,METAL,{'chest':1},n=22,sq=.95); [m.ball((math.sin(a)*.125,1.44-.09*math.cos(a)**2,.03+math.cos(a)*.135),(.016,.02,.01),'#fff4e4' if i%2 else GOLD,MATTE if i%2 else METAL,{'chest':1},n=6,m=4) for i,a in enumerate([(k-4)*.24 for k in range(9)])]; return m
def kavach():  # golden scale armour with a sun on the chest
    m=M(); g=lin(GOLD); L=[(0,1.03,.004,.178,.142),(0,1.1,.006,.182,.146),(0,1.18,.014,.2,.156),(0,1.3,.022,.24,.18),(0,1.39,.014,.243,.17),(0,1.45,0,.2,.132),(0,1.475,-.002,.15,.108)]
    m.loft(L,20,'#d99a2c',METAL,wtorso,cap=False)
    for j,y in enumerate((1.08,1.14,1.2,1.26,1.32,1.38)): # rows of small leaf-shaped plates
        t=next(k for k in range(len(L)-1) if L[k+1][1]>=y); a,b=L[t],L[t+1]; q=(y-a[1])/(b[1]-a[1]); rx,rz,z=[a[k]+(b[k]-a[k])*q for k in(3,4,2)]; n=20
        for i in range(n):
            u=2*math.pi*(i+.5*(j%2))/n; w0=.155; p=lambda v,yy,o:(math.sin(v)*(rx+o),yy,z+math.cos(v)*(rz+o)); m.add([p(u-w0,y+.026,.004),p(u+w0,y+.026,.004),p(u+w0*.8,y-.02,.013),p(u,y-.044,.015),p(u-w0*.8,y-.02,.013)],[(4,3,2,1,0)],'#f0b53c' if (i+j)%2 else '#c8862a',METAL,wtorso)
    m.ball((0,1.31,.2),(.062,.062,.02),GOLD,METAL,{'chest':1},n=14,m=6); m.ball((0,1.31,.217),(.026,.026,.012),'#d11f2e',w={'chest':1},n=9,m=5)
    for i in range(12): u=i*math.pi/6; m.add([(math.sin(u-.2)*.06,1.31+math.cos(u-.2)*.06,.204),(math.sin(u+.2)*.06,1.31+math.cos(u+.2)*.06,.204),(math.sin(u)*.096,1.31+math.cos(u)*.096,.2)],[(0,2,1),(0,1,2)],GOLD,METAL,{'chest':1})
    m.ring((0,1.475,.0),.15,.016,GOLD,METAL,{'chest':1},n=20,sq=.75); m.ring((0,1.035,.004),.184,.018,'#8a2a1c',MATTE,wtorso,n=22,sq=.8)
    for s,x in(('L',1),('R',-1)):
        for i in range(4): m.ball((x*(.246+.012*i),1.455-.042*i,0),(.112-.006*i,.045,.112-.006*i),'#d99a2c' if i%2 else GOLD,METAL,{'arm'+s:.8,'chest':.2},n=14,m=6)
        m.ball((x*.25,1.5,0),(.04,.03,.04),'#d11f2e',w={'arm'+s:.7,'chest':.3},n=8,m=5)
    for i in range(9): # skirt plates
        a=(i-4)*.36; m.box((math.sin(a)*.196,.9,math.cos(a)*.168),(.066,.2,.02),'#8a2a1c',w={'hips':1},bev=.006,ry=a); m.box((math.sin(a)*.204,.84,math.cos(a)*.176),(.05,.05,.016),GOLD,METAL,{'hips':1},bev=.006,ry=a)
    return m
def mukut():  # the champion's gold crown, open at the top so that hair shows
    m=M(); m.ring(H(0,1.762,0),.112*K,.014*K,GOLD,METAL,HW,n=22,sq=1.06,sy=2.2); m.ring(H(0,1.785,0),.114*K,.006*K,'#fff4e4',MATTE,HW,n=20,sq=1.06)
    for i in range(9):
        a=(i-4)*.36; h=.125-.017*abs(i-4); s,c=math.sin(a),math.cos(a); o=lambda d,y,q=0:H(s*(.114+q)+c*d,y,(c*(.12+q)-s*d)); w=.021
        m.add([o(-w,1.78),o(w,1.78),o(w*1.15,1.78+h*.5,.006),o(0,1.78+h,.012),o(-w*1.15,1.78+h*.5,.006)],[(0,1,2,3,4),(4,3,2,1,0)],GOLD,METAL,HW); m.ball(o(0,1.78+h*.42,.009),(.009*K,.013*K,.007*K),'#d11f2e' if i%2==0 else '#1d6fa8',w=HW,n=7,m=4)
    m.ball(H(0,1.785,.13),(.02*K,.024*K,.012*K),'#d11f2e',w=HW,n=9,m=5); m.tube([H(0,1.9,.13),H(.004,1.97,.12),H(.012,2.05,.09),H(.02,2.09,.05)],[.005,.02,.016,.002],6,'#1f8a7a',w=HW,flat=.3); m.ball(H(.01,2.03,.1),(.012*K,.016*K,.006*K),'#26408f',w=HW,n=7,m=4)
    for s in(-1,1): m.ring(H(s*.104,1.645,.004),.024*K,.007*K,GOLD,METAL,HW,n=12,m=5,axis='x')
    return m
def varma():  # a warrior's full armour: steel scales, gold edges, a blue skirt, lions on the shoulders
    m=M(); L=[(0,1.03,.004,.182,.146),(0,1.1,.006,.186,.15),(0,1.18,.014,.206,.162),(0,1.3,.022,.248,.188),(0,1.39,.014,.252,.178),(0,1.45,0,.206,.138),(0,1.49,-.002,.13,.1)]
    m.loft(L,20,'#aeb9c6',METAL,wtorso,cap=False)
    for j,y in enumerate((1.07,1.12,1.17,1.22,1.27,1.32,1.37)):
        t=next(k for k in range(len(L)-1) if L[k+1][1]>=y); a,b=L[t],L[t+1]; q=(y-a[1])/(b[1]-a[1]); rx,rz,z=[a[k]+(b[k]-a[k])*q for k in(3,4,2)]; n=22
        for i in range(n):
            u=2*math.pi*(i+.5*(j%2))/n; w0=.14; p=lambda v,yy,o:(math.sin(v)*(rx+o),yy,z+math.cos(v)*(rz+o)); m.add([p(u-w0,y+.024,.004),p(u+w0,y+.024,.004),p(u+w0,y-.012,.013),p(u,y-.036,.016),p(u-w0,y-.012,.013)],[(4,3,2,1,0)],'#dfe7ef' if (i+j)%2 else '#8794a4',METAL,wtorso)
    for sx in(-1,1): m.tube([(sx*.2,1.46,.06),(sx*.1,1.34,.205),(0,1.2,.212)],[.018,.022,.018],6,GOLD,METAL,wtorso); m.tube([(sx*.2,1.46,-.06),(sx*.1,1.34,-.19),(0,1.2,-.16)],[.018,.022,.018],6,GOLD,METAL,wtorso)
    m.ball((0,1.3,.215),(.075,.075,.024),GOLD,METAL,{'chest':1},n=16,m=6); m.ball((0,1.3,.236),(.034,.034,.014),'#2f62b8',w={'chest':1},n=10,m=5)
    for i in range(10): u=i*math.pi/5; m.ball((math.sin(u)*.055,1.3+math.cos(u)*.055,.236),(.01,.01,.008),'#fff4e4',w={'chest':1},n=6,m=4)
    m.ring((0,1.49,.0),.14,.02,GOLD,METAL,{'chest':1},n=20,sq=.78); m.ring((0,1.03,.004),.19,.024,GOLD,METAL,wtorso,n=22,sq=.8); m.ball((0,1.03,.165),(.05,.045,.025),'#d11f2e',w={'spine':.5,'hips':.5},n=9,m=5)
    for s,x in(('L',1),('R',-1)):
        for i in range(5): m.ball((x*(.25+.013*i),1.47-.042*i,0),(.12-.006*i,.047,.12-.006*i),GOLD if i%2==0 else '#aeb9c6',METAL,{'arm'+s:.8,'chest':.2},n=14,m=6)
        m.ball((x*.27,1.5,.055),(.05,.05,.05),GOLD,METAL,{'arm'+s:.7,'chest':.3},n=10,m=6); m.tube([(x*.26,1.52,-.02),(x*.3,1.6,-.05),(x*.31,1.66,-.02)],[.03,.018,.003],6,GOLD,METAL,{'arm'+s:.7,'chest':.3})
        m.loft([(x*.262,.93,0,.056,.058),(x*.26,1.0,.003,.066,.066),(x*.259,1.08,.004,.074,.074)],12,'#aeb9c6',METAL,w={'fore'+s:1},colf=lambda p:lin(GOLD) if p[1]<.95 or p[1]>1.06 else lin('#aeb9c6'))
        wl={'shin'+s:1}; m.loft([(x*.115,.16,0,.055,.06),(x*.115,.36,0,.074,.082),(x*.113,.52,.012,.072,.08)],12,'#aeb9c6',METAL,w=wl,colf=lambda p:lin(GOLD) if p[1]<.19 or p[1]>.49 else lin('#aeb9c6')); m.ball((x*.113,.55,.07),(.05,.055,.035),GOLD,METAL,wl,n=10,m=5)
    for i in range(11):
        a=(i-5)*.34; w={'hips':1}; m.box((math.sin(a)*.205,.9,math.cos(a)*.175),(.066,.23,.02),'#2f62b8' if i%2==0 else '#26408f',w=w,bev=.006,ry=a); m.box((math.sin(a)*.213,.94,math.cos(a)*.183),(.05,.05,.014),'#dfe7ef',METAL,w,bev=.005,ry=a); m.box((math.sin(a)*.215,.8,math.cos(a)*.185),(.056,.05,.016),GOLD,METAL,w,bev=.006,ry=a)
    return m
def shira():  # the tall warrior's helmet with a saffron crest
    m=M(); hs=[(0,1.735,-.012,.118,.128),(0,1.79,-.014,.116,.126),(0,1.85,-.016,.094,.104),(0,1.9,-.016,.055,.062),(0,1.94,-.016,.026,.028),(0,2.01,-.016,.004,.004)]
    m.loft([(*H(x,y,z),a*K,b*K) for x,y,z,a,b in hs],20,'#aeb9c6',METAL,HW,colf=lambda p:lin(GOLD) if p[1]>H(0,1.915,0)[1] else lin('#c6d0db')); m.ring(H(0,1.742,-.012),.124*K,.016*K,GOLD,METAL,HW,n=24,sq=1.08,sy=1.6)
    m.loft([(*H(0,1.735,-.03),.121*K,.12*K),(*H(0,1.66,-.05),.126*K,.11*K),(*H(0,1.585,-.066),.136*K,.104*K)],18,'#8794a4',METAL,{'head':.75,'neck':.25},cap=False,colf=lambda p:lin(GOLD) if p[1]<H(0,1.6,0)[1] else lin('#8794a4')) if False else None
    for s in(-1,1): # cheek plates and wings
        m.add([H(s*.112,1.735,.05),H(s*.122,1.735,-.03),H(s*.116,1.62,-.02),H(s*.106,1.6,.03),H(s*.106,1.67,.066)],[(0,1,2,3,4),(4,3,2,1,0)],'#c6d0db',METAL,HW); m.tube([H(s*.112,1.735,.05),H(s*.106,1.67,.066),H(s*.106,1.6,.03),H(s*.116,1.62,-.02)],.007*K,5,GOLD,METAL,HW)
        for i in range(3): m.add([H(s*.12,1.76+.02*i,-.01-.02*i),H(s*(.15+.02*i),1.86+.035*i,-.06-.025*i),H(s*.115,1.79+.022*i,-.05-.02*i)],[(0,1,2),(2,1,0)],GOLD,METAL,HW)
    for i in range(6): # guard at the back of the neck
        a=math.pi+(i-2.5)*.42; m.box(H(math.sin(a)*.12,1.655,math.cos(a)*.125-.012),(.052*K,.15*K,.014*K),'#8794a4' if i%2 else '#c6d0db',METAL,HW,bev=.004,ry=a)
    m.ball(H(0,1.775,.118),(.03*K,.036*K,.016*K),GOLD,METAL,HW,n=12,m=6); m.ball(H(0,1.775,.132),(.015*K,.019*K,.009*K),'#d11f2e',w=HW,n=8,m=5)
    for i in range(7): t=i/6; a=-.35+t*2.0; m.box(H(0,1.865+math.cos(a)*.125,.02-math.sin(a)*.14),(.022*K,.1*K,.06*K),'#ff9a1f' if i%2 else '#f2601a',w=HW,bev=.006,rx=-a)
    return m
PIECES={'w_varma':varma(),'w_shira':shira(),'w_patka':patka(),'w_kada':kada(),'w_kavach':kavach(),'w_mukut':mukut(),'h_body':body(),'w_cloak':cloak(),**{f'h_face{i}':face(i) for i in(1,2,3)},**{f'h_eyes{i}':eyes(i) for i in(1,2,3)},**{f'h_brow{i}':brow(i) for i in(1,2,3)},**{f'h_hair{i}':hair(i) for i in(1,2,3,4)},**{f'h_beard{i}':beard(i) for i in(1,2,3)},**{f'h_tilak{i}':tilak(i) for i in(1,2,3)},
 'w_torn':dhoti(torn=True,sash='#7a6448'),'w_dhoti':dhoti(gold=True,sash='#f3e3bd'),'w_upper':upper(),'w_leather':armour('#7a3d1c','#c98a4a',MATTE),'w_band':headband(),'w_turban':turban(),'w_wraps':wraps(),'w_bracers':bracers(),'w_sandals':sandals(),'w_pagdi':pagdi(),'w_silk':silk(),'w_zari':zari(),'w_armlet':armlet(),'w_juti':juti(),'w_vest':vest()}
