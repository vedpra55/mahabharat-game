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
