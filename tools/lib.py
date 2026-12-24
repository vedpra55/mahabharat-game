"""Small modelling kit. All coordinates are game space: x, y up, z forward."""
import bpy, math, random
from mathutils import Vector, noise
from mathutils.bvhtree import BVHTree

def lin(h):
    h=h.lstrip('#'); c=[int(h[i:i+2],16)/255 for i in (0,2,4)]
    return tuple(x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4 for x in c)
def mix(a,b,t): return tuple(x+(y-x)*t for x,y in zip(a,b))
MATTE,GLOW,METAL=1.0,0.5,0.0

class M:
    """Mesh accumulator: verts, faces, per-face colour + material flag, per-vertex bone weights."""
    def __init__(s): s.v=[];s.f=[];s.c=[];s.w=[];s.n={};s.cc={}
    def add(s,vs,fs,col,flag=MATTE,w=None,colf=None):
        b=len(s.v)
        for p in vs:
            s.v.append(tuple(p)); s.w.append(w(p) if callable(w) else (w or {}))
        for f in fs:
            s.f.append(tuple(i+b for i in f))
            if colf and getattr(colf,'smooth',0): s.c.append((*colf(vs[f[0]]),flag)); s.cc[len(s.c)-1]=[(*colf(vs[i]),flag) for i in f]
            elif colf:
                q=[vs[i] for i in f]; m=[sum(p[k] for p in q)/len(q) for k in range(3)]
                s.c.append((*colf(m),flag))
            else: s.c.append((*(lin(col) if isinstance(col,str) else col),flag))
        return b
    def loft(s,rings,n,col,flag=MATTE,w=None,colf=None,cap=True,fold=0,phase=0):
        """rings: (cx,cy,cz,rx,rz) horizontal ellipses stacked along any path."""
        vs=[];fs=[]
        for r in rings:
            cx,cy,cz,rx,rz=r[:5]
            for i in range(n):
                a=2*math.pi*i/n+phase; k=1+(fold*(r[5] if len(r)>5 else 1))*(1 if i%2 else -1)
                vs.append((cx+math.sin(a)*rx*k,cy,cz+math.cos(a)*rz*k))
        for j in range(len(rings)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n; fs.append((a,b,b+n,a+n))
        if cap:
            for j,rev in ((0,1),(len(rings)-1,0)):
                r=rings[j]; vs.append((r[0],r[1],r[2])); c=len(vs)-1
                for i in range(n):
                    a=j*n+i;b=j*n+(i+1)%n; fs.append((c,b,a) if rev else (c,a,b))
        if rings[-1][1]<rings[0][1]: fs=[tuple(reversed(f)) for f in fs]
        return s.add(vs,fs,col,flag,w,colf)
    def tube(s,pts,rad,n,col,flag=MATTE,w=None,cap=True,colf=None,flat=1):
        """Tube along arbitrary points; rad = number or list."""
        P=[Vector(p) for p in pts]; vs=[];fs=[]; up=Vector((0,1,0))
        d0=(P[1]-P[0]).normalized()
        u=(Vector((1,0,0)) if abs(d0.x)<.9 else Vector((0,0,1))); u=(u-d0*u.dot(d0)).normalized()
        for j,p in enumerate(P):
            d=(P[min(j+1,len(P)-1)]-P[max(j-1,0)]).normalized(); u=(u-d*u.dot(d)).normalized(); t=d.cross(u)
            r=rad[j] if isinstance(rad,(list,tuple)) else rad
            for i in range(n):
                a=2*math.pi*i/n; vs.append(p+u*math.cos(a)*r+t*math.sin(a)*r*flat)
        for j in range(len(P)-1):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n; fs.append((a,b,b+n,a+n))
        if cap:
            for j,rev in ((0,1),(len(P)-1,0)):
                vs.append(P[j]); c=len(vs)-1
                for i in range(n):
                    a=j*n+i;b=j*n+(i+1)%n; fs.append((c,b,a) if rev else (c,a,b))
        return s.add(vs,fs,col,flag,w,colf)
    def ball(s,c,r,col,flag=MATTE,w=None,n=10,m=7,colf=None,bump=0,seed=0):
        r=r if isinstance(r,(tuple,list)) else (r,r,r); vs=[];fs=[]
        for j in range(m+1):
            t=math.pi*j/m
            for i in range(n):
                a=2*math.pi*i/n; d=Vector((math.sin(t)*math.sin(a),-math.cos(t),math.sin(t)*math.cos(a)))
                k=1+bump*noise.noise(d*1.7+Vector((seed,seed*2.3,0))) if bump else 1
                vs.append((c[0]+d.x*r[0]*k,c[1]+d.y*r[1]*k,c[2]+d.z*r[2]*k))
        for j in range(m):
            for i in range(n):
                a=j*n+i;b=j*n+(i+1)%n
                if j==0: fs.append((a,b+n,a+n))
                elif j==m-1: fs.append((a,b,a+n))
                else: fs.append((a,b,b+n,a+n))
        return s.add(vs,fs,col,flag,w,colf)
    def box(s,c,sz,col,flag=MATTE,w=None,bev=.02,ry=0,rz=0,rx=0,taper=1,colf=None):
        """Chamfered box; plain when bev is 0."""
        if not bev:
            P=[]
            for sx,sy,q in ((-1,-1,-1),(1,-1,-1),(1,-1,1),(-1,-1,1),(-1,1,-1),(1,1,-1),(1,1,1),(-1,1,1)): t=taper if sy>0 else 1; P.append([sx*sz[0]/2*t,sy*sz[1]/2,q*sz[2]/2*t])
            for p in P:
                for an,i,j in ((rx,1,2),(ry,2,0),(rz,0,1)):
                    if an: ca,sa=math.cos(an),math.sin(an); p[i],p[j]=p[i]*ca-p[j]*sa,p[i]*sa+p[j]*ca
            return s.add([(p[0]+c[0],p[1]+c[1],p[2]+c[2]) for p in P],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(2,6,7,3),(1,5,6,2),(3,7,4,0)],col,flag,w,colf)
        hx,hy,hz=[k/2 for k in sz]; b=min(bev,hx*.45,hy*.45,hz*.45)
        vs=[];fs=[];idx={}
        for sx in(-1,1):
            for sy in(-1,1):
                for sz_ in(-1,1):
                    t=taper if sy>0 else 1
                    for ax in range(3):
                        p=[sx*(hx-(0 if ax==0 else b))*t,sy*(hy-(0 if ax==1 else b)),sz_*(hz-(0 if ax==2 else b))*t]
                        idx[(sx,sy,sz_,ax)]=len(vs); vs.append(p)
        def q(*k):
            f=[idx[i] for i in k]; a,b_,c_=[Vector(vs[i]) for i in f[:3]]; nrm=(b_-a).cross(c_-a); m=sum((Vector(vs[i]) for i in f),Vector())/len(f)
            fs.append(tuple(f) if nrm.dot(m)>0 else tuple(reversed(f)))
        for sg in(-1,1):
            q((sg,-1,-1,0),(sg,1,-1,0),(sg,1,1,0),(sg,-1,1,0)); q((-1,sg,-1,1),(1,sg,-1,1),(1,sg,1,1),(-1,sg,1,1)); q((-1,-1,sg,2),(1,-1,sg,2),(1,1,sg,2),(-1,1,sg,2))
        for a in(-1,1):
            for b_ in(-1,1):
                q((a,b_,-1,0),(a,b_,1,0),(a,b_,1,1),(a,b_,-1,1)); q((a,-1,b_,0),(a,1,b_,0),(a,1,b_,2),(a,-1,b_,2)); q((-1,a,b_,1),(1,a,b_,1),(1,a,b_,2),(-1,a,b_,2))
                for d in(-1,1): q((a,b_,d,0),(a,b_,d,1),(a,b_,d,2))
        from mathutils import Euler
        R=Euler((rx,ry,rz),'YXZ').to_matrix()
        vs=[tuple(R@Vector(p)+Vector(c)) for p in vs]
        return s.add(vs,fs,col,flag,w,colf)
    def ring(s,c,R,r,col,flag=METAL,w=None,n=16,m=6,axis='y',sy=1,sq=1):
        vs=[];fs=[]
        for i in range(n):
            a=2*math.pi*i/n
            for j in range(m):
                b=2*math.pi*j/m; k=R+r*math.cos(b); x,z,y=math.sin(a)*k,math.cos(a)*k*sq,r*math.sin(b)*sy
                p={'y':(x,y,z),'x':(y,z,x),'z':(x,z,y)}[axis]; vs.append((c[0]+p[0],c[1]+p[1],c[2]+p[2]))
        for i in range(n):
            for j in range(m):
                a=i*m+j;b=i*m+(j+1)%m;d=((i+1)%n)*m+j;e=((i+1)%n)*m+(j+1)%m
                f=(a,d,e,b); 
                fs.append(f if axis=='y' else tuple(reversed(f)))
        return s.add(vs,fs,col,flag,w)
    def join(s,o,off=(0,0,0),ry=0,sc=1,rz=0,rx=0):
        from mathutils import Euler
        R=Euler((rx,ry,rz),'YXZ').to_matrix(); b=len(s.v); nb=len(s.f); s.cc.update({k+nb:v for k,v in o.cc.items()})
        for p,w in zip(o.v,o.w): s.v.append(tuple(R@(Vector(p)*sc)+Vector(off))); s.w.append(w)
        s.f+= [tuple(i+b for i in f) for f in o.f]; s.c+=o.c
        for k,v in o.n.items(): s.n[k+b]=R@v
        return s

def ao_colors(m,strength,ground,rays=28,dist=1.2):
    bv=BVHTree.FromPolygons([Vector(v) for v in m.v],m.f); rnd=random.Random(3)
    nrm=[Vector() for _ in m.v]
    for f in m.f:
        a,b,c=[Vector(m.v[i]) for i in f[:3]]; n=(b-a).cross(c-a)
        for i in f: nrm[i]+=n
    dirs=[]
    for _ in range(rays):
        while True:
            d=Vector((rnd.uniform(-1,1),rnd.uniform(-1,1),rnd.uniform(-1,1)))
            if .1<d.length<1: dirs.append(d.normalized()); break
    out=[]
    for i,p in enumerate(m.v):
        n=m.n.get(i,nrm[i]); n=n.normalized() if n.length>1e-9 else Vector((0,1,0)); hit=0; P=Vector(p)+n*.012
        for d in dirs:
            d=d if d.dot(n)>0 else -d
            if ground and d.y<-.02 and P.y/-d.y<dist: hit+=.8; continue
            h=bv.ray_cast(P,d,dist)
            if h[0] is not None: hit+=1-h[3]/dist*.7
        out.append(1-strength*hit/rays)
    return out

def build(m,name,ao=.75,ground=True,angle=42,arm=None,aodist=1.2,rays=28):
    me=bpy.data.meshes.new(name); me.from_pydata([(x,-z,y) for x,y,z in m.v],[],m.f); me.update()
    occ=ao_colors(m,ao,ground,rays,aodist) if ao else [1]*len(m.v)
    at=me.color_attributes.new('Col','FLOAT_COLOR','CORNER'); k=0
    for pi,p in enumerate(me.polygons):
        c=m.c[pi]
        for q,li in enumerate(p.loop_indices):
            c=m.cc[pi][q] if pi in m.cc else m.c[pi]
            o=occ[me.loops[li].vertex_index]
            # occlusion shifts slightly warm so creases never go grey
            at.data[li].color=(c[0]*(o*.93+.07),c[1]*o,c[2]*(o*.97+.03),c[3])
        p.use_smooth=True
    me.color_attributes.active_color=at; me.color_attributes.render_color_index=0
    me.set_sharp_from_angle(angle=math.radians(angle))
    if m.n:
        ns=[(0,0,0)]*len(m.v)
        for i,v in m.n.items(): ns[i]=(v.x,-v.z,v.y)
        me.normals_split_custom_set_from_vertices(ns)
    mat=bpy.data.materials.get('vc') or bpy.data.materials.new('vc'); me.materials.append(mat)
    o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o)
    if arm:
        gs={}
        for i,w in enumerate(m.w):
            for b,x in w.items():
                if x>0.001:
                    if b not in gs: gs[b]=o.vertex_groups.new(name=b)
                    gs[b].add([i],x,'REPLACE')
        o.parent=arm; md=o.modifiers.new('a','ARMATURE'); md.object=arm
    return o
def smooth(f): f.smooth=1; return f
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def export(path,**k):
    bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',export_yup=True,export_apply=False,export_animations=False,
        export_vertex_color='ACTIVE',export_all_vertex_colors=False,export_materials='PLACEHOLDER',export_texcoords=False,**k)
