"""A small sculpting kit. A body is a soft blend of simple shapes (a distance field); it is cut into one skin, thinned, painted and given bone weights.
Clothes are laid on the same field, so they always follow the body under them. Game space: x, y up, z forward. Shapes are given for the left side and mirrored."""
import math, random, numpy as np, bpy
from skimage.measure import marching_cubes
from lib import *
A=lambda *v: np.array(v,float)
def ssn(a,b,x): t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def rot(rx=0,ry=0,rz=0):
    cx,sx,cy,sy,cz,sz=math.cos(rx),math.sin(rx),math.cos(ry),math.sin(ry),math.cos(rz),math.sin(rz)
    return (np.array([[cz,-sz,0],[sz,cz,0],[0,0,1]])@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]])@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]))
def smin(a,b,k): h=np.maximum(k-np.abs(a-b),0)/k; return np.minimum(a,b)-h*h*k*.25
class Clay:
    """An ordered list of soft adds and cuts."""
    def __init__(s,mirror=True): s.ops=[]; s.mirror=mirror
    def ell(s,c,r,k=.03,w=None,rx=0,ry=0,rz=0,cut=False):
        c,r=A(*c),A(*r); R=rot(rx,ry,rz) if (rx or ry or rz) else None
        def d(P):
            q=P-c; q=q@R if R is not None else q; a=np.linalg.norm(q/r,axis=1); b=np.linalg.norm(q/(r*r),axis=1); return a*(a-1)/np.maximum(b,1e-6)
        s.ops.append((d,k,w,cut)); return s
    def cone(s,a,b,ra,rb,k=.03,w=None,cut=False,sq=(1,1,1)):
        q=A(*sq); a,b=A(*a)/q,A(*b)/q; ab=b-a; L=ab@ab; m=min(sq)
        def d(P): p=P/q-a; t=np.clip(p@ab/L,0,1); return (np.linalg.norm(p-t[:,None]*ab,axis=1)-(ra+(rb-ra)*t))*m
        s.ops.append((d,k,w,cut)); return s
    def path(s,pts,rs,k=.01,w=None,k2=.006,**o):
        for i in range(len(pts)-1): s.cone(pts[i],pts[i+1],rs[i],rs[i+1],k if i==0 else k2,w,**o)
        return s
    def floor(s,y,k=.004): s.ops.append((lambda P: P[:,1]-y,k,None,True)); return s   # keeps what is above y
    def __call__(s,P,parts=False):
        P=np.asarray(P,float); Q=P.copy()
        if s.mirror: Q[:,0]=np.abs(Q[:,0])
        D=None; al=[]
        for d,k,w,cut in s.ops:
            v=d(Q)
            if cut: D=-smin(-D,v,k)
            else: D=v if D is None else smin(D,v,k)
            if parts and w is not None: al.append((v,w))
        return (D,al) if parts else D
    def grad(s,P,e=.002):
        P=np.asarray(P,float); return np.stack([s(P+np.eye(3)[i]*e)-s(P-np.eye(3)[i]*e) for i in range(3)],1)/(2*e)
    def onto(s,P,off=.006,steps=5,toward=None):
        """Slides points onto the surface, `off` above it."""
        P=np.asarray(P,float).copy(); off=np.broadcast_to(off,(len(P),))
        for _ in range(steps):
            g=s.grad(P); n=g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6); P-=n*(s(P)-off)[:,None]
        return P
    def lift(s,P,off=.006,steps=4):
        """Only pushes out what is under the surface."""
        P=np.asarray(P,float).copy(); off=np.broadcast_to(off,(len(P),))
        for _ in range(steps):
            g=s.grad(P); n=g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6); P+=n*np.maximum(off-s(P),0)[:,None]
        return P
def cut(field,lo,hi,vox,level=0.):
    n=[max(4,int(math.ceil((b-a)/vox))+1) for a,b in zip(lo,hi)]; ax=[lo[i]+np.arange(n[i])*vox for i in range(3)]
    g=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3); D=np.concatenate([field(c) for c in np.array_split(g,max(1,len(g)//200000))]).reshape(n)
    v,f,_,_=marching_cubes(D,level,spacing=(vox,)*3); return v+A(*lo),f
def thin(v,f,tris,dens=None,relax=0,pull=3):
    """Fewer triangles; `dens` (0..1 per point) says where to keep them."""
    if len(f)<=tris and not relax: return v,f
    me=bpy.data.meshes.new('t'); me.from_pydata([(x,-z,y) for x,y,z in v],[],f.tolist()); o=bpy.data.objects.new('t',me); bpy.context.scene.collection.objects.link(o)
    if relax: q=o.modifiers.new('s','SMOOTH'); q.factor=.5; q.iterations=relax
    d=o.modifiers.new('d','DECIMATE'); d.ratio=min(1,tris/len(f)); d.use_collapse_triangulate=True
    if dens is not None:
        g=o.vertex_groups.new(name='d'); lv=np.round(np.clip(dens,0,1)*12).astype(int)
        for L in range(13): i=np.nonzero(lv==L)[0]; i.size and g.add(i.tolist(),L/12,'REPLACE')
        d.vertex_group='d'; d.invert_vertex_group=True; d.vertex_group_factor=pull
    e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); V=np.array([(p.co.x,p.co.z,-p.co.y) for p in e.vertices]); F=np.array([tuple(p.vertices) for p in e.polygons]); bpy.data.objects.remove(o); return V,F
def even(field,v,f,rounds=6,hold=None):
    """Spreads the points evenly over the surface, so triangles are neat."""
    e=np.unique(np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),1),axis=0); n=np.bincount(e.ravel(),minlength=len(v))[:,None]; c=np.zeros(len(v),bool)
    q=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]); k,ct=np.unique(np.sort(q,1),axis=0,return_counts=True); c[k[ct==1].ravel()]=True   # open edges stay
    if hold is not None: c|=hold
    for _ in range(rounds):
        a=np.zeros_like(v); np.add.at(a,e[:,0],v[e[:,1]]); np.add.at(a,e[:,1],v[e[:,0]]); a/=np.maximum(n,1); g=field.grad(v); g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-6); d=(a-v)*.6; d-=g*(d*g).sum(1,keepdims=True); d[c]=0; v=v+d; v=np.where(c[:,None],v,field.onto(v,0,1))
    return v
def flood(v,f,keep):
    """Drops faces whose points are all outside `keep`."""
    q=keep[f].any(1); f=f[q]; u=np.unique(f); r=-np.ones(len(v),int); r[u]=np.arange(len(u)); return v[u],r[f]
def weigh(field,v,soft=.016):
    """Bone weights: each shape carries its own, blended by how near it is."""
    _,al=field(v,parts=True); D=np.stack([d for d,_ in al],1); W=np.exp(-(D-D.min(1,keepdims=True))/soft); W[W<.02]=0; out=[]
    for i,p in enumerate(v):
        t={}; S='L' if p[0]>=0 else 'R'
        for j in np.nonzero(W[i])[0]:
            w=al[j][1]; w=w((abs(p[0]),p[1],p[2])) if callable(w) else w
            for b,x in w.items(): b=b.replace('*',S); t[b]=t.get(b,0)+x*W[i,j]
        top=sorted(t.items(),key=lambda q:-q[1])[:4]; z=sum(x for _,x in top) or 1; out.append({b:x/z for b,x in top})
    return out
def paint(m,v,f,col,w,flag=1.0):
    """Adds a mesh with one colour per point. col: array (n,3) or (n,4)."""
    b=len(m.v); m.v+= [tuple(p) for p in v]; m.w+= w if isinstance(w,list) else [w(p) if callable(w) else w for p in v]; col=np.asarray(col,float)
    if col.shape[1]==3: col=np.concatenate([col,np.full((len(col),1),flag)],1)
    col=[tuple(c) for c in col]
    for t in f: k=len(m.f); m.f.append(tuple(int(i)+b for i in t)); m.c.append(col[t[0]]); m.cc[k]=[col[i] for i in t]
    return b
# ---- which part of the picture a colour belongs to: the game swaps these for the person's own colours
SKIN,HAIR,CLOTH,TRIM,EXTRA,LEATH,PLATE=.97,.94,.91,.88,.85,.82,.03
def lock(m,pts,r,col=(1,1,1),flag=HAIR,w=None,n=4,flat=.62,tip=.12,seg=None,shade=.72):
    """One tapering lock of hair along a soft curve, darker at the root."""
    P=np.array(pts,float); k=seg or max(3,len(P)*2-2); t=np.linspace(0,1,k+1); q=np.linspace(0,1,len(P))
    if len(P)>2:
        C=[]
        for x in t: # Catmull-Rom
            i=min(int(x*(len(P)-1)),len(P)-2); u=x*(len(P)-1)-i; a,b,c,d=P[max(i-1,0)],P[i],P[i+1],P[min(i+2,len(P)-1)]
            C.append(.5*((2*b)+(-a+c)*u+(2*a-5*b+4*c-d)*u*u+(-a+3*b-3*c+d)*u**3))
        P=np.array(C)
    else: P=np.stack([P[0]+(P[1]-P[0])*x for x in t])
    R=[r*(1-(1-tip)*max(0,(x-.35)/.65)**1.5)*(.8+.2*min(1,x*5)) for x in t]; c=np.array(col,float); z=len(P)-1
    v0=len(m.v); m.tube([tuple(p) for p in P],R,n,'#ffffff',flag,w,flat=flat,colf=None)
    ring=[(1-(1-shade)*(1-min(1,j/z*1.6)))*c for j in range(len(P))]+[c*shade,c]
    for fi in range(len(m.f)-1,-1,-1): # colour along its length
        t_=m.f[fi]
        if t_[0]<v0: break
        def cc(i): i-=v0; j=i//n if i<n*len(P) else len(P)+(i-n*len(P)); return (*ring[min(j,len(ring)-1)],flag)
        m.cc[fi]=[cc(i) for i in t_]; m.c[fi]=m.cc[fi][0]
def sheet(m,P,colf,flag,w,double=True,both=.0):
    """A cloth given as a grid of points [rows][cols]. Two-sided. colf(row t, col t, p) -> rgb or rgba."""
    P=np.asarray(P,float); R,C=P.shape[:2]; vs=[tuple(p) for r in P for p in r]; fs=[]
    for j in range(R-1):
        for i in range(C-1): a=j*C+i; fs.append((a,a+1,a+C+1,a+C))
    def col(k): j,i=divmod(k,C); c=colf(j/(R-1),i/(C-1),vs[k]); return (*c,flag) if len(c)==3 else tuple(c)
    cs=[col(k) for k in range(R*C)]; b=len(m.v); W=[w(p) if callable(w) else w for p in vs]; m.v+=vs; m.w+=W
    for f in fs: m.cc[len(m.f)]=[cs[i] for i in f]; m.c.append(cs[f[0]]); m.f.append(tuple(i+b for i in f))
    if double:
        g=np.gradient(P,axis=0); h=np.gradient(P,axis=1); n=np.cross(g,h); n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-9); b=len(m.v); m.v+=[tuple(p) for p in (P+n*(both or .004)).reshape(-1,3)]; m.w+=W
        for f in fs: g_=tuple(reversed(f)); m.cc[len(m.f)]=[tuple(x*.62 for x in cs[i][:3])+(cs[i][3],) for i in g_]; m.c.append(m.cc[len(m.f)][0]); m.f.append(tuple(i+b for i in g_))
def hoop(m,P,colf,flag,w,inner=.0,inside=False):
    """A closed cloth tube: grid [rows][cols], last column joins the first."""
    P=np.asarray(P,float); R,C=P.shape[:2]; vs=[tuple(p) for r in P for p in r]; cs=[]
    for k in range(R*C): j,i=divmod(k,C); c=colf(j/(R-1),i/C,vs[k]); cs.append((*c,flag) if len(c)==3 else tuple(c))
    b=len(m.v); W=[w(p) if callable(w) else w for p in vs]; m.v+=vs; m.w+=W; fs=[(j*C+i,j*C+(i+1)%C,(j+1)*C+(i+1)%C,(j+1)*C+i) for j in range(R-1) for i in range(C)]
    up=(P[-1,:,1].mean()>P[0,:,1].mean())!=inside
    for f in fs: f=f if up else tuple(reversed(f)); m.cc[len(m.f)]=[cs[i] for i in f]; m.c.append(cs[f[0]]); m.f.append(tuple(i+b for i in f))
    if inner:
        c0=P.mean(1,keepdims=True); d=P-c0; d[...,1]=0; Q=P-d/np.maximum(np.linalg.norm(d,axis=2,keepdims=True),1e-6)*inner; b=len(m.v); m.v+=[tuple(p) for p in Q.reshape(-1,3)]; m.w+=W
        for f in fs: f=tuple(reversed(f)) if up else f; m.cc[len(m.f)]=[tuple(x*.5 for x in cs[i][:3])+(cs[i][3],) for i in f]; m.c.append(m.cc[len(m.f)][0]); m.f.append(tuple(i+b for i in f))

def memo(fn):
    """Keeps a finished sculpt on disk (when SCULPT_CACHE names a folder), so that only what changed is made again."""
    import os,pickle,hashlib,functools
    d=os.environ.get('SCULPT_CACHE'); here=os.path.dirname(os.path.abspath(__file__))
    if not d: return fn
    k0=hashlib.sha1(b''.join(open(os.path.join(here,f),'rb').read() for f in('sculpt.py','flesh.py','lib.py'))).hexdigest()
    @functools.wraps(fn)
    def g(*a,**k):
        p=os.path.join(d,hashlib.sha1((k0+fn.__name__+repr(a)+repr(k)).encode()).hexdigest()+'.pkl')
        if os.path.exists(p): return pickle.load(open(p,'rb'))
        o=fn(*a,**k); os.makedirs(d,exist_ok=True); pickle.dump(o,open(p+str(os.getpid()),'wb')); os.replace(p+str(os.getpid()),p); return o
    return g

def outward(m):
    """Turns every separate closed-looking piece (tube, ball, lock) the right way out: the game does not draw the back of a face."""
    par=list(range(len(m.v)))
    def find(a):
        while par[a]!=a: par[a]=par[par[a]]; a=par[a]
        return a
    for f in m.f:
        for i in f[1:]: a,b=find(f[0]),find(i); par[a]=b
    gs={}
    for k,f in enumerate(m.f): gs.setdefault(find(f[0]),[]).append(k)
    V=np.array(m.v); n=0
    for g in gs.values():
        e={}
        for k in g:
            f=m.f[k]
            for i in range(len(f)): q=(min(f[i],f[i-1]),max(f[i],f[i-1])); e[q]=e.get(q,0)+1
        if sum(1 for c in e.values() if c==1)>0: continue   # open: someone made it that way on purpose
        c=V[list({i for k in g for i in m.f[k]})].mean(0); vol=0
        for k in g:
            f=m.f[k]; a=V[f[0]]-c
            for i in range(1,len(f)-1): vol+=np.dot(a,np.cross(V[f[i]]-c,V[f[i+1]]-c))
        if vol<0:
            n+=1
            for k in g:
                m.f[k]=tuple(reversed(m.f[k]))
                if k in m.cc: m.cc[k]=list(reversed(m.cc[k]))
    return n
