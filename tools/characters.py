import sys,os; sys.path.insert(0,os.path.dirname(__file__))
from lib import *
BONES={ # name:(parent,(x,y,z))
'root':(None,(0,0,0)),'hips':('root',(0,.94,0)),'spine':('hips',(0,1.08,0)),'chest':('spine',(0,1.26,0)),'neck':('chest',(0,1.5,0)),'head':('neck',(0,1.58,.01)),
'armL':('chest',(.235,1.43,0)),'foreL':('armL',(.255,1.15,0)),'handL':('foreL',(.265,.89,0)),
'armR':('chest',(-.235,1.43,0)),'foreR':('armR',(-.255,1.15,0)),'handR':('foreR',(-.265,.89,0)),
'thighL':('hips',(.105,.9,0)),'shinL':('thighL',(.115,.5,0)),'footL':('shinL',(.115,.1,-.01)),
'thighR':('hips',(-.105,.9,0)),'shinR':('thighR',(-.115,.5,0)),'footR':('shinR',(-.115,.1,-.01)),
'sash':('chest',(.1,1.42,-.13))}
def armature():
    a=bpy.data.armatures.new('rig'); o=bpy.data.objects.new('rig',a); bpy.context.collection.objects.link(o)
    bpy.context.view_layer.objects.active=o; bpy.ops.object.mode_set(mode='EDIT')
    for n,(p,(x,y,z)) in BONES.items():
        b=a.edit_bones.new(n); b.head=(x,-z,y); b.tail=(x,-z,y+.1); b.roll=0
        if p: b.parent=a.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT'); return o
def ss(a,b,x): t=max(0,min(1,(x-a)/(b-a))); return t*t*(3-2*t)
def wtorso(p):
    y=p[1]; a=ss(1.0,1.12,y); b=ss(1.18,1.32,y); return {'hips':1-a,'spine':a*(1-b),'chest':b}
def warm(s):
    def f(p):
        y=p[1]; e=ss(1.2,1.1,y) if False else ss(1.09,1.21,y); h=ss(.94,.86,y) if False else 1-ss(.86,.92,y)
        return {'arm'+s:e,'fore'+s:(1-e)*(1-h),'hand'+s:(1-e)*h}
    return f
def wleg(s,hip=False):
    def f(p):
        y=p[1]; k=ss(.42,.58,y); a=1-ss(.09,.15,y); h=ss(.84,1.0,y) if hip else 0
        return {'hips':h,'thigh'+s:k*(1-h),'shin'+s:(1-k)*(1-a),'foot'+s:(1-k)*a}
    return f
GOLD='#f0ad2c'; BRONZE='#b8772e'; STEEL='#b9c2cc'
def human(skin='#a8693f',hair='#1c1412',dhoti='#efe3c8',hem='#c5321f',sash='#d8481f',head='bare',beard=None,must=True,armor=None,jewel=True,upper=None,quiver=False,bracer=None,bulk=1.0,old=False,face_paint=None,sari=None,blouse='#a8321f',hemy=.09,tuft=False,apron=None,calm=False,amulet=False,langot=False,cords=None):
    m=M(); sk=lin(skin); dk=mix(sk,lin('#3a1a10'),.42); lt=mix(sk,lin('#ffd9a8'),.16); B=bulk
    big=max(0,B-1.15); xa=.15*big # broad men: the arms sit further out, and muscle runs from the neck to the shoulder
    # torso with a lighter front/upper plane so it reads from above
    @smooth
    def tc(p): return mix(sk,lt,ss(1.12,1.42,p[1]))
    m.loft([(0,.9,0,.165,.125),(0,.98,0,.16,.12),(0,1.08,.004,.148*B,.108*B),(0,1.18,.012,.168*B,.122*B),(0,1.29,.02,.208*B,.146*B),(0,1.37,.014,.222*B,.142*B),(0,1.44,0,.196*B,.112),(0,1.485,-.005,.12,.085),(0,1.52,0,.066,.066)],16,skin,w=wtorso,colf=None if sari else tc) if not sari else m.loft([(0,.9,0,.165,.125),(0,.98,0,.162,.122),(0,1.08,.006,.158*B,.12*B),(0,1.18,.014,.182*B,.138*B),(0,1.29,.024,.212*B,.158*B if not tuft else .146*B),(0,1.37,.014,.222*B,.146*B),(0,1.44,0,.198*B,.116),(0,1.49,-.004,.125,.09)],18,blouse,w=wtorso)
    if sari: m.loft([(0,1.482,-.004,.118,.085),(0,1.52,0,.066,.066)],14,skin,w={'chest':1})
    if sari:
        for q in(-1,1): m.ball((q*.222*B,1.41,0),(.094*B,.088,.09),blouse,w={'arm'+('L' if q>0 else 'R'):.75,'chest':.25},n=12,m=8)
    else:
      for s in(-1,1): # pecs + shoulder blades
          m.ball((s*.092*B,1.325,.088*B),(.108,.072,.066),lt,w={'chest':1},n=14,m=9,colf=tc)
          m.ball((s*(.225*min(B,1.15)+xa*.8),1.415-.02*big,0),(.092*min(B,1.15)+.03*big,.088+.05*big,.088+.07*big),lt,w={'arm'+('L' if s>0 else 'R'):.75,'chest':.25},n=12,m=8,colf=tc)
    if big>.05 and not sari:
        for s in(-1,1): m.ball((s*.105*B,1.462,-.012),(.125*B,.052+.1*big,.092),lt,w={'chest':1},n=12,m=7,colf=tc)
    m.loft([(0,1.48,0,.062+.1*big,.062+.09*big),(0,1.6,.012,.056+.07*big,.058+.07*big)],10,dk,w={'neck':1})
    for s,x in(('L',1),('R',-1)):
        w=warm(s)
        m.loft([(x*(.235+xa),1.45,0,.05,.055),(x*(.24+xa),1.38,0,.072*B,.074*B),(x*(.245+xa*.8),1.29,.008,.07*B,.074*B),(x*(.25+xa*.4),1.19,0,.055+.05*big,.056+.05*big),(x*.255,1.14,0,.05,.052),(x*.258,1.06,.004,.057,.058),(x*.262,.96,0,.042,.044),(x*.265,.9,0,.034,.038)],10,skin,w=w,colf=tc)
        m.ball((x*.267,.845,.004),(.044,.066,.052),dk,w={'hand'+s:1},n=8,m=6)
        m.ball((x*.25,.86,.034),(.018,.036,.018),dk,w={'hand'+s:1},n=6,m=4)
        if jewel:
            m.ring((x*.246,1.27,.006),.074*B,.013,GOLD,w={'arm'+s:1},sy=1.5); m.ring((x*.263,.945,0),.047,.012,GOLD,w={'fore'+s:1},sy=1.6)
        if bracer:
            m.loft([(x*.262,.93,0,.05,.052),(x*.259,1.06,.004,.066,.067)],10,bracer,METAL if armor else MATTE,w={'fore'+s:1})
        # calf + foot
        wl=wleg(s)
        m.loft([(x*.108,.62,0,.078,.08),(x*.114,.5,.006,.062,.064),(x*.115,.38,-.012,.064,.068),(x*.115,.2,-.008,.042,.046),(x*.115,.08,-.004,.044,.052)],10,skin,w=wl)
        m.ball((x*.118,.045,.055),(.055,.045,.125),dk,w={'foot'+s:1},n=10,m=6)
        m.box((x*.118,.012,.055),(.115,.024,.26),'#4a2a18',w={'foot'+s:1},bev=.01); m.ring((x*.118,.07,.05),.05,.011,'#6b3c1e',MATTE,{'foot'+s:1},n=10,m=4,axis='z')
        if jewel: m.ring((x*.115,.13,-.006),.054,.01,GOLD,w={'shin'+s:1})
        # draped dhoti leg
        cl=lin(dhoti); hm=lin(hem); sh=mix(cl,lin('#7a5a3a'),.35)
        def dc(p,cl=cl,hm=hm,sh=sh): return hm if p[1]<.405 else mix(sh,cl,ss(.4,.9,p[1]))
        if langot: # bare strong legs and a tight wrestler's cloth
            m.loft([(x*.088,.98,0,.085,.12),(x*.1,.88,.004,.108,.125),(x*.108,.76,.008,.105,.115),(x*.112,.62,.004,.084,.09),(x*.114,.53,.008,.068,.072),(x*.115,.46,0,.06,.064)],12,skin,w=wleg(s,True),colf=tc); continue
        if sari: continue
        m.loft([(x*.075,1.02,0,.1,.128,.2),(x*.092,.92,.002,.118,.148,.5),(x*.108,.78,.006,.128,.15,1),(x*.118,.62,.006,.124,.138,1),(x*.122,.5,.004,.118,.128,1),(x*.124,.412,.002,.122,.13,1.1),(x*.124,.36,.002,.124,.132,1.2)],18,dhoti,w=wleg(s,True),colf=dc,fold=.055,cap=False)
        m.loft([(x*.124,.36,.002,.118,.126),(x*.122,.5,.004,.11,.12)],18,sh,w=wleg(s,True),cap=False)
    def wfan(p): h=ss(.62,.98,p[1]); return {'hips':h,'thighL':(1-h)*.5,'thighR':(1-h)*.5}
    # front pleat fan
    vs=[];fs=[];n=9
    for j,(y,wd,z) in enumerate(((1.0,.05,.128),(.85,.075,.158),(.65,.1,.166),(.46,.12,.16))):
        for i in range(n): vs.append(((i/(n-1)-.5)*2*wd,y,z+(.013 if i%2 else -.013)*(1+j*.35)))
    for j in range(3):
        for i in range(n-1): a=j*n+i; fs+=[(a,a+n,a+n+1,a+1),(a+1,a+n+1,a+n,a)]
    if langot:
        m.loft([(0,.8,.01,.05,.09),(0,.86,.004,.13,.14),(0,.95,0,.185,.155),(0,1.02,0,.186,.152)],18,dhoti,w=lambda p:{'hips':1}); vs=[(-.075,1.0,.165),(.075,1.0,.165),(.085,.62,.17),(-.085,.62,.17)]; m.add(vs,[(0,3,2,1),(1,2,3,0)],dhoti,w=wfan,colf=lambda p:lin(hem) if p[1]<.7 else lin(dhoti))
    elif not sari: m.add(vs,fs,dhoti,w=wfan,colf=lambda p:lin(hem) if p[1]<.52 else lin(dhoti))
    else:
        cl=lin(sari); hm=lin(hem); sh=mix(cl,lin('#4a1a20'),.32)
        def wsk(p):
            y=p[1]; h=ss(.62,1.0,y); k=ss(.25,.6,y); r=ss(-.12,.12,p[0]); return {'hips':h,'thighL':(1-h)*k*r,'thighR':(1-h)*k*(1-r),'shinL':(1-h)*(1-k)*r,'shinR':(1-h)*(1-k)*(1-r)}
        T=hemy; L=[(0,1.03,0,.152,.125,.2),(0,.96,0,.178,.15,.5),(0,.86,.004,.2,.172,.8),(0,.6+T*.3,.006,.212,.19,1),(0,.3+T*.6,.006,.225,.205,1.1),(0,.13+T,.006,.24,.222,1.2),(0,.05+T,.006,.246,.228,1.2),(0,T-.03,.006,.25,.232,1.2)]
        m.loft(L,26,sari,w=wsk,colf=lambda p:hm if p[1]<.1+T else mix(sh,cl,ss(.2,.9,p[1])),fold=.05,cap=False); m.loft([(0,T-.03,.006,.238,.22),(0,.6+T*.3,.006,.2,.18)],26,sh,w=wsk,cap=False)
        for q in(-1,1):
            a='L' if q>0 else 'R'
            m.loft([(q*.235,1.46,0,.06,.066),(q*.24,1.38,0,.079*B,.081*B),(q*.247,1.26,.008,.076*B,.08*B)],12,blouse,w={'arm'+a:.9,'chest':.1})
    # waist sash with knot and tails
    m.loft([(0,.965,0,.176,.142),(0,1.0,0,.182,.148),(0,1.045,0,.17,.134),(0,1.06,0,.155,.12)],18,sash,w={'hips':.7,'spine':.3},fold=.02)
    m.ball((-.09,1.0,.135),(.04,.035,.025),sash,w={'hips':1},n=8,m=5)
    for dx,l in((-.105,.4),(-.07,.32)): m.box((dx,1.0-l/2,.155),(.045,l,.012),sash,w=lambda p:{'hips':ss(.6,.95,p[1]),'thighR':1-ss(.6,.95,p[1])},bev=.004)
    if jewel: m.ring((0,1.0,0),.182,.013,GOLD,w={'hips':.7,'spine':.3},n=20,sq=.8)
    # head
    hw={'head':1}; k=1.12
    def H(x,y,z): return (x*k,1.58+(y-1.58)*k,z*k)
    m.ball(H(0,1.7,.012),(.096*k,.128*k,.108*k),skin,w=hw,n=14,m=10,colf=smooth(lambda p:mix(sk,lt,ss(1.6,1.8,p[1]))))
    m.ball(H(0,1.632,.038),(.07*k,.06*k,.07*k),skin,w=hw,n=10,m=6)
    m.ball(H(0,1.685,.12),(.016*k,.032*k,.024*k),lt,w=hw,n=6,m=5)
    for s in(-1,1):
        m.ball(H(s*.096,1.69,0),(.014*k,.032*k,.02*k),dk,w=hw,n=6,m=5)
        m.ball(H(s*.037,1.712,.104),(.019*k,.012*k,.012*k),'#fff6e6',w=hw,n=8,m=5); m.ball(H(s*.037,1.712,.113),(.009*k,.011*k,.007*k),'#140a08',w=hw,n=6,m=4)
        m.box(H(s*.038,1.738,.108),(.045*k,.01*k,.016*k),hair,w=hw,bev=.003,rz=s*(.02 if calm else .24))
        if jewel: m.ring(H(s*.102,1.645,.004),.017*k,.006*k,GOLD,w=hw,n=10,m=5,axis='x')
    if calm: m.tube([H(-.034,1.645,.1),H(-.016,1.636,.109),H(.016,1.636,.109),H(.034,1.645,.1)],[.003*k,.0065*k,.0065*k,.003*k],5,'#8c3324',w=hw)
    else: m.box(H(0,1.638,.107),(.045*k,.009*k,.014*k),'#7c2f24',w=hw,bev=.003)
    if must:
        for s in(-1,1): m.tube([H(s*.004,1.655,.122),H(s*.03,1.65,.118),H(s*.055,1.662,.1)],[.01*k,.009*k,.003*k],5,hair,w=hw)
    if face_paint: m.box(H(0,1.757,.112),(.012*k,.036*k,.01*k),face_paint,w=hw,bev=.003)
    if beard:
        L=beard; m.loft([(0,1.655*1,.062,.075,.07),(0,1.6,.075,.07,.062),(0,1.6-L*.5,.085,.05,.045),(0,1.6-L,.08,.012,.014)],10,hair,w=lambda p:{'head':1})
        for s in(-1,1): m.ball(H(s*.075,1.66,.045),(.026*k,.05*k,.045*k),hair,w=hw,n=6,m=5)
    # hair shell
    if head!='helm':
        m.ball(H(0,1.735,-.022),(.106*k,.108*k,.112*k),hair,w=hw,n=14,m=8,bump=.12)
        m.ball(H(0,1.64,-.075),(.085*k,.085*k,.05*k),hair,w={'head':.7,'neck':.3},n=10,m=6)
    if head=='long':
        m.loft([(0,1.72,-.07,.1,.05),(0,1.58,-.105,.11,.045),(0,1.42,-.135,.095,.032),(0,1.32,-.14,.04,.015)],10,hair,w=lambda p:{'head':ss(1.45,1.7,p[1]),'chest':1-ss(1.45,1.7,p[1])},fold=.05)
        m.ring(H(0,1.762,0),.107*k,.012*k,sash,MATTE,hw,n=16,sq=1.06,sy=1.4)
    if head=='crown':
        m.loft([(0,1.58+.19*k,.002,.112*k,.12*k),(0,1.58+.235*k,.002,.116*k,.123*k),(0,1.58+.25*k,.0,.1*k,.106*k),(0,1.58+.31*k,-.01,.075*k,.08*k),(0,1.58+.37*k,-.012,.04*k,.042*k),(0,1.58+.4*k,-.012,.012,.012)],16,GOLD,METAL,hw)
        m.ball((0,1.58+.415*k,-.012),.022,GOLD,METAL,hw,n=8,m=5); m.ball(H(0,1.792,.128),(.02,.028,.012),'#e01b2a',w=hw,n=8,m=5)
        m.box(H(0,1.85,.112),(.05,.11,.014),GOLD,METAL,hw,bev=.006,rx=-.25,taper=.35)
        m.loft([(0,1.72,-.07,.1,.05),(0,1.58,-.105,.112,.045),(0,1.44,-.13,.09,.03)],10,hair,w=lambda p:{'head':ss(1.45,1.7,p[1]),'chest':1-ss(1.45,1.7,p[1])},fold=.05)
    if head=='turban':
        for i,(y,r,t) in enumerate(((1.765,.1,.036),(1.8,.098,.038),(1.835,.075,.036))):
            m.ring(H(0,y,-.005+i*.004),r*k,t*k,mix(lin(sash),lin('#1a0a06'),.1*i),MATTE,hw,n=14,m=7,sq=1.06)
        m.ball(H(0,1.85,0),(.06*k,.03*k,.06*k),sash,w=hw,n=8,m=5)
        m.tube([H(.06,1.76,-.1),H(.08,1.66,-.13),H(.07,1.56,-.12)],[.02,.028,.014],6,sash,w={'head':1},flat=.4)
    if head=='bun':
        m.ball(H(0,1.7,-.135),(.062*k,.06*k,.055*k),hair,w=hw,n=12,m=8); m.ring(H(0,1.7,-.105),.05*k,.014*k,'#fff3d8',MATTE,hw,n=12,axis='z'); m.ball(H(.03,1.72,-.17),(.018*k,.018*k,.014*k),'#ff9a1f',w=hw,n=6,m=4)
        m.box(H(0,1.81,.075),(.012*k,.05*k,.05*k),'#c4261a',w=hw,bev=.003,rx=-.6)
    if head=='veil':
        m.ball(H(0,1.738,-.03),(.122*k,.122*k,.122*k),sari,w=hw,n=16,m=9); m.loft([(0,1.76,-.06,.125,.085),(0,1.62,-.09,.13,.08),(0,1.48,-.11,.17,.075),(0,1.34,-.13,.18,.05),(0,1.2,-.14,.17,.03)],14,sari,w=lambda p:{'head':ss(1.45,1.7,p[1]),'chest':1-ss(1.45,1.7,p[1])},fold=.03,colf=lambda p:lin(hem) if p[1]<1.24 else lin(sari))
    if tuft:
        for q in(-1,1): m.ball(H(q*.085,1.8,-.05),(.045*k,.045*k,.045*k),hair,w=hw,n=10,m=7); m.ring(H(q*.07,1.785,-.04),.026*k,.01*k,'#ff5a7a',MATTE,hw,n=10)
    if head=='band':
        m.ring(H(0,1.762,0),.109*k,.014*k,sash,MATTE,hw,n=16,sq=1.06,sy=1.6)
        m.ball(H(0,1.86,-.06),(.045*k,.05*k,.045*k),hair,w=hw,n=8,m=6)
        m.tube([H(-.05,1.76,-.11),H(-.08,1.69,-.15),H(-.07,1.6,-.17)],[.012,.018,.008],5,sash,w=hw,flat=.4)
    if amulet: # a bronze sun on a black thread
        m.ring((0,1.46,.03),.105,.007,'#1a1210',MATTE,{'chest':1},n=18,sq=.95); m.ball((0,1.39,.15),(.034,.036,.012),'#ffc23a',METAL,{'chest':1},n=12,m=6); m.ring((0,1.39,.155),.036,.008,'#d98a1c',METAL,{'chest':1},n=12,axis='z')
    if head=='boy':
        for i,(q,y,z) in enumerate(((-.05,1.8,.05),(0,1.815,.055),(.05,1.8,.05),(-.08,1.76,0),(.08,1.76,0),(.02,1.84,-.03),(-.04,1.83,-.04))): m.ball(H(q,y,z),(.042*k,.036*k,.042*k),hair,w=hw,n=8,m=5,bump=.25,seed=i)
    if head=='jata':
        m.ball(H(0,1.86,-.02),(.055*k,.06*k,.055*k),hair,w=hw,n=10,m=6); m.ring(H(0,1.83,-.02),.045*k,.012*k,'#c9772a',MATTE,hw,n=12)
        m.loft([(0,1.7,-.07,.1,.05),(0,1.55,-.11,.12,.045),(0,1.38,-.14,.1,.03),(0,1.25,-.14,.03,.012)],10,hair,w=lambda p:{'head':ss(1.45,1.7,p[1]),'chest':1-ss(1.45,1.7,p[1])},fold=.06)
    if head=='helm':
        m.ball(H(0,1.745,-.004),(.118*k,.115*k,.126*k),BRONZE,METAL,hw,n=16,m=9); m.ring(H(0,1.748,0),.118*k,.012*k,GOLD,METAL,hw,n=18,sq=1.06)
        m.loft([(0,1.58+.265*k,0,.03,.03),(0,1.58+.3*k,0,.018,.018),(0,1.58+.36*k,0,.006,.006)],8,GOLD,METAL,hw)
        for s in(-1,1): m.box(H(s*.105,1.665,.02),(.018,.12,.09),BRONZE,METAL,hw,bev=.008)
        m.box(H(0,1.63,-.105),(.19,.13,.018),BRONZE,METAL,{'head':1},bev=.006,rx=.25)
    if jewel:
        for r,y,z,t in((.082,1.485,.012,.012),(.115,1.445,.03,.011)): m.ring((0,y,z),r,t,GOLD,w={'chest':1},n=18,sq=.92)
        m.ball((0,1.4,.158),(.022,.026,.012),'#d11f2e',w={'chest':1},n=8,m=5)
    if cords: # black threads with charms round the arms, and a sacred thread
        for q,a in((1,'L'),(-1,'R')): m.ring((q*.246,1.24,.006),.074*B,.01,cords,w={'arm'+a:1},sy=1.4); m.ball((q*.262,1.24,.075*B),(.022,.028,.014),GOLD,METAL,{'arm'+a:1},n=7,m=4)
        m.ring((0,1.455,.03),.115,.009,cords,MATTE,{'chest':1},n=18,sq=.95); m.ball((0,1.36,.17),(.034,.03,.014),GOLD,METAL,{'chest':1},n=9,m=5)
    if armor:
        a=lin(armor)
        m.loft([(0,1.05,.004,.172*B,.134*B),(0,1.18,.014,.192*B,.148*B),(0,1.3,.022,.232*B,.172*B),(0,1.39,.014,.236*B,.164*B),(0,1.45,.0,.2*B,.13)],18,armor,METAL,wtorso)
        for y in(1.1,1.2,1.3): m.ring((0,y,.014),(.182 if y<1.15 else .2 if y<1.25 else .234)*B,.009,GOLD,w=wtorso,n=20,sq=.75)
        m.ring((0,1.3,.19*B),.045,.012,GOLD,w={'chest':1},n=14,axis='z'); m.ball((0,1.3,.188*B),(.03,.03,.015),'#e8c35a',METAL,{'chest':1},n=8,m=5)
        for s,x in(('L',1),('R',-1)):
            for i in range(3): m.ball((x*(.24+.012*i)*B,1.44-.045*i,0),((.105-.006*i),.045,.105-.006*i),armor,METAL,{'arm'+s:.8,'chest':.2},n=12,m=6)
        for i in range(7): # leather tassets
            an=(i-3)*.42; m.box((math.sin(an)*.186,.88,math.cos(an)*.158),(.062,.2,.018),'#6d3318',w={'hips':1},bev=.006,ry=an)
    if upper: # angavastra: shoulder cloth crossing the chest, tail on the sash bone
        P=[(.19,1.475,-.05),(.15,1.475,.07),(.05,1.36,.182),(-.06,1.2,.165),(-.15,1.08,.1),(-.17,1.03,0),(-.1,1.1,-.12),(.03,1.28,-.16),(.13,1.42,-.125),(.19,1.475,-.05)]
        m.tube(P,[.05,.055,.06,.055,.05,.05,.05,.055,.055,.05],8,upper,w=wtorso,flat=.3,cap=False)
        vs=[];fs=[]
        for j in range(7):
            t=j/6
            for i in range(6): vs.append((.17+(i/5-.5)*(.13+.09*t),1.46-t*.62,-.135-.05*math.sin(t*2.5)-(.012 if i%2 else -.012)))
        for j in range(6):
            for i in range(5): a=j*6+i; fs+=[(a,a+1,a+7,a+6),(a+6,a+7,a+1,a)]
        m.add(vs,fs,upper,w={'sash':1},colf=lambda p:lin(GOLD) if p[1]<.92 else lin(upper))
    if apron:
        vs=[];fs=[]
        for j,(y,wd,z) in enumerate(((1.36,.1,.172),(1.2,.15,.15),(1.04,.17,.16),(.85,.17,.188),(.62,.165,.19))):
            for i in range(7): t=i/6-.5; vs.append((t*2*wd,y,z-abs(t)**2*.2))
        for j in range(4):
            for i in range(6): a=j*7+i; fs+=[(a,a+7,a+8,a+1),(a+1,a+8,a+7,a)]
        m.add(vs,fs,apron,w=lambda p:wtorso(p) if p[1]>1 else wfan(p))
    if quiver:
        q=M(); q.loft([(0,-.28,0,.05,.05),(0,.2,0,.066,.066)],10,'#6b2d17'); q.ring((0,.19,0),.068,.012,GOLD); q.ring((0,-.2,0),.056,.01,GOLD)
        for i in range(6):
            a=i*1.05; x,z=math.sin(a)*.036,math.cos(a)*.036; q.tube([(x,.1,z),(x*1.4,.34,z*1.4)],.006,5,'#d8b071')
            for r in range(3): q.box((x*1.4,.33,z*1.4),(.034,.075,.004),'#f3efe2' if i%2 else '#d13b22',bev=.001,ry=r*1.05)
        n0=len(m.v); m.join(q,(-.06,1.3,-.2),rz=.42,rx=.1)
        for i in range(n0,len(m.v)): m.w[i]={'chest':1}
        m.tube([(-.19,1.46,-.04),(-.13,1.42,.12),(.02,1.28,.18),(.16,1.12,.11),(.17,1.08,-.02),(.08,1.18,-.14)],.018,6,'#6b2d17',w=wtorso,flat=.5)
    return m
if __name__=='__main__':
    out=sys.argv[-1]; reset(); arm=armature()
    C={'bandit':dict(skin='#8a5230',dhoti='#5c4a3a',hem='#3a2a22',sash='#2f6a5c',head='turban',beard=.05,jewel=False,bracer='#4a2a18'),
       'shield':dict(skin='#9c5f39',dhoti='#8c2a22',hem='#d9a02a',sash='#3a2430',head='helm',armor='#a8692f',jewel=False,bracer=BRONZE,bulk=1.1,beard=.04),
       'archer':dict(skin='#96593a',dhoti='#3f5a34',hem='#c9a545',sash='#c9a02c',head='band',jewel=False,bracer='#5c3018',quiver=True,bulk=.93),
       'student':dict(calm=True,skin='#b5774a',dhoti='#efb24a',hem='#c5571f',sash='#f3e3bd',head='long',jewel=False,must=False),
       'guru':dict(calm=True,skin='#b27a50',hair='#efe9dc',dhoti='#f7f1e2',hem='#e58a1f',sash='#e8932a',head='jata',beard=.24,jewel=False,upper='#ef8f24',bulk=.94,face_paint='#d1331f'),
       'farmer':dict(calm=True,skin='#80492a',dhoti='#dcc79a',hem='#8a5a2a',sash='#4f7a34',head='turban',jewel=False,must=True),
       'smith':dict(calm=True,skin='#75412a',dhoti='#5a4334',hem='#2e211c',sash='#a8501f',head='band',jewel=False,must=True,beard=.07,bulk=1.16,bracer='#4a2a18',apron='#5c3420'),
       'trader':dict(calm=True,skin='#b27a4c',dhoti='#fff1d2',hem='#b3261c',sash='#6a2a8a',head='turban',must=True,upper='#8a3aa8',bulk=1.1),
       'healer':dict(calm=True,skin='#a8693f',sari='#2f8a5c',hem='#f0c23c',sash='#f0c23c',blouse='#e0701f',head='bun',must=False,upper='#2f8a5c',bulk=.84,jewel=True),
       'cowherd':dict(calm=True,skin='#8a5230',dhoti='#f0b83c',hem='#c5571f',sash='#2f6fa8',head='long',jewel=False,must=False,bulk=.95),
       'priest':dict(calm=True,skin='#b98256',hair='#e9e2d2',dhoti='#fff6e6',hem='#e0701f',sash='#ffb52a',head='jata',beard=.16,jewel=False,upper='#ffb52a',bulk=.92,face_paint='#d1331f'),
       'potter':dict(calm=True,skin='#94572f',sari='#c9562a',hem='#f6dfae',sash='#f6dfae',blouse='#5c2a6a',head='bun',must=False,upper='#c9562a',bulk=.86,jewel=False),
       'boatman':dict(calm=True,skin='#6d3d24',dhoti='#3d6f8a',hem='#d8e0d0',sash='#d8c39a',head='band',jewel=False,must=True,bulk=1.06),
       'headman':dict(calm=True,skin='#a56a42',hair='#efe9dc',dhoti='#fff4da',hem='#c4261a',sash='#c4261a',head='turban',beard=.1,must=True,upper='#f0ad2c',bulk=1.04),
       'guard':dict(calm=True,skin='#8f5634',dhoti='#a83a24',hem='#f0ad2c',sash='#f0ad2c',head='helm',armor='#8a5a2c',jewel=False,must=True,bracer=BRONZE,bulk=1.06),
       'mother':dict(calm=True,skin='#9c5f39',sari='#c8285a',hem='#ffd467',sash='#ffd467',blouse='#7a1f5a',head='veil',must=False,upper='#c8285a',bulk=.86),
       'yatri':dict(calm=True,skin='#b27a50',sari='#8f9bb8',hem='#5a2030',sash='#d9d2c0',blouse='#4a3a5e',head='bun',must=False,upper='#8f9bb8',bulk=.84,jewel=False),
       'vanik':dict(calm=True,skin='#a86d44',dhoti='#fff1d2',hem='#1f7a78',sash='#d99a1c',head='turban',must=True,upper='#1f7a78',bulk=1.02,beard=.05),
       'nayak':dict(skin='#8a5432',dhoti='#2e2436',hem='#c9a545',sash='#b3261c',head='helm',armor='#5a6472',jewel=True,must=True,beard=.09,bracer='#5a6472',bulk=1.16),
       'vanya':dict(calm=True,skin='#7d4a2c',sari='#5a7a34',hem='#d98a2c',sash='#f0b83c',blouse='#e0701f',head='bun',must=False,upper='#f0b83c',bulk=.84,jewel=False,hemy=.42,quiver=True,bracer='#5c3018'),
       'father':dict(calm=True,skin='#86512f',hair='#8f857a',dhoti='#8a7a56',hem='#4a3a26',sash='#6b7a3a',head='long',jewel=False,must=True,beard=.1,upper='#6b7a3a',bulk=1.0),
       'sardar':dict(skin='#7a4628',dhoti='#4a1a1c',hem='#d9a02a',sash='#d9a02a',head='long',armor='#7a4a24',jewel=True,must=True,beard=.16,bracer=BRONZE,bulk=1.34,face_paint='#d1331f'),
       'aruna':dict(calm=True,skin='#b06f42',dhoti='#f2c14a',hem='#c5321f',sash='#d8481f',head='boy',must=False,jewel=False,bulk=.84,amulet=True),
       'king':dict(calm=True,skin='#b9804f',hair='#8f857a',dhoti='#fff1d2',hem='#f0ad2c',sash='#c4261a',head='crown',jewel=True,must=True,beard=.13,upper='#c4261a',bulk=1.1,bracer=GOLD),
       'granthik':dict(calm=True,skin='#8f5632',dhoti='#4f7a6a',hem='#e0b84a',sash='#e8d8b0',head='long',jewel=False,must=True,upper='#d8c39a',bulk=1.05,bracer='#5c3018'),
       'ballav':dict(calm=True,skin='#9a5f38',dhoti='#fff1d2',hem='#c4261a',sash='#c4261a',head='band',jewel=False,must=True,beard=.05,bulk=1.34,upper='#f3e3bd'),
       'chor':dict(skin='#7a4628',dhoti='#4a4438',hem='#2a2420',sash='#7a2a2a',head='band',jewel=False,must=False,bulk=.9,upper='#8a3aa8'),
       'savar':dict(skin='#7d4a2c',dhoti='#1f1a26',hem='#c4261a',sash='#c4261a',head='turban',armor='#3a2a34',jewel=True,must=True,beard=.07,bulk=1.08,bracer=BRONZE),
       'seth':dict(calm=True,skin='#8a5432',dhoti='#3a2a5a',hem='#f0ad2c',sash='#f0ad2c',head='turban',jewel=True,must=True,beard=.09,upper='#6a2a4a',bulk=1.14),
       'jimuta':dict(skin='#6b3a22',dhoti='#b3202c',hem='#f0ad2c',sash='#f0ad2c',head='bun',jewel=False,must=True,beard=.07,bulk=1.5,langot=True,cords='#14100e',face_paint='#ffb52a',bracer='#b8772e'),
       'malla':dict(calm=True,skin='#8a5230',dhoti='#e0701f',hem='#fff1d2',sash='#fff1d2',head='band',jewel=False,must=True,bulk=1.22,langot=True,cords='#a8321f'),
       'mallb':dict(calm=True,skin='#9c5f39',dhoti='#26408f',hem='#f0ad2c',sash='#f0ad2c',head='bun',jewel=False,must=True,beard=.05,bulk=1.26,langot=True,cords='#14100e'),
       'drummer':dict(calm=True,skin='#8f5634',dhoti='#fff1d2',hem='#c4261a',sash='#ffb52a',head='turban',jewel=False,must=True,upper='#c4261a',bulk=1.05),
       'acharya':dict(calm=True,skin='#b98256',hair='#f6f2ea',dhoti='#fffaf0',hem='#fff1d2',sash='#fffaf0',head='long',beard=.22,jewel=False,upper='#fffaf0',bulk=1.04,face_paint='#ffb52a',must=True),
       'chapal':dict(skin='#a8693f',dhoti='#1f7a78',hem='#ffd467',sash='#ffb52a',head='band',jewel=True,must=False,bulk=.95,bracer='#c98a45',cords='#1f7a78'),
       'dhaal':dict(skin='#7d4a2c',dhoti='#5a2a6a',hem='#f0ad2c',sash='#2a1a3a',head='helm',armor='#c8963c',jewel=False,must=True,beard=.12,bracer=BRONZE,bulk=1.22),
       'bhaal':dict(skin='#96593a',dhoti='#d86a1c',hem='#7a1f2c',sash='#7a1f2c',head='turban',armor='#8a4a24',jewel=True,must=True,beard=.05,bracer='#5c3018',bulk=1.06),
       'yodha':dict(skin='#a8663c',dhoti='#2f62b8',hem='#f0ad2c',sash='#ff9a1f',head='helm',armor='#d99a2c',jewel=False,must=True,bracer=GOLD,bulk=1.07),
       'trig':dict(skin='#8a5230',dhoti='#8c1a1f',hem='#b8772e',sash='#2a2026',head='helm',armor='#59616e',jewel=False,must=True,beard=.05,bracer='#59616e',bulk=1.05),
       'trigs':dict(skin='#9c5f39',dhoti='#2a2026',hem='#c4261a',sash='#c4261a',head='helm',armor='#6e3a2a',jewel=False,must=True,beard=.09,bracer=BRONZE,bulk=1.15),
       'trigb':dict(skin='#96593a',dhoti='#5a1a24',hem='#b8772e',sash='#c4261a',head='turban',jewel=False,must=True,bracer='#2a2026',quiver=True,bulk=.96),
       'trigart':dict(skin='#8a5432',hair='#2a201c',dhoti='#5a0f1a',hem='#f0ad2c',sash='#2a2026',head='crown',armor='#4a4450',jewel=True,must=True,beard=.15,bracer=GOLD,bulk=1.2,face_paint='#d1331f'),
       'child':dict(calm=True,skin='#a8693f',sari='#ffb02e',hem='#d62b5a',sash='#d62b5a',blouse='#d62b5a',head='bare',tuft=True,must=False,bulk=.86,jewel=False,hemy=.3)}
    only=os.environ.get('ONLY')
    if only: C={k:v for k,v in C.items() if k in only.split(',')}
    for n,k in C.items():
        m=human(**k); o=build(m,n,ao=.6,ground=False,arm=arm,angle=55,aodist=.35,rays=24); print('CHAR',n,sum(len(f)-2 for f in m.f))
    import wear
    for n,m in wear.PIECES.items():
        if only and n not in only.split(','): continue
        o=build(m,n,ao=.6,ground=False,arm=arm,angle=55,aodist=.3,rays=24); print('CHAR',n,sum(len(f)-2 for f in m.f))
    export(out,export_skins=True)
