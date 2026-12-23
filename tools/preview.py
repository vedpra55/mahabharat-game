import bpy,sys,math
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]; src,out,gap,cx,cy,cz,tz,lens=a[0],a[1],*map(float,a[2:8]); names=a[8].split(',') if len(a)>8 else None
bpy.ops.wm.read_factory_settings(use_empty=True); bpy.ops.import_scene.gltf(filepath=src)
mat=bpy.data.materials.new('p'); mat.use_nodes=True; nt=mat.node_tree; b=nt.nodes['Principled BSDF']; c=nt.nodes.new('ShaderNodeVertexColor'); nt.links.new(c.outputs['Color'],b.inputs['Base Color'])
mt=nt.nodes.new('ShaderNodeMath'); mt.operation='LESS_THAN'; mt.inputs[1].default_value=.25; nt.links.new(c.outputs['Alpha'],mt.inputs[0]); nt.links.new(mt.outputs[0],b.inputs['Metallic']); b.inputs['Roughness'].default_value=.55
ob=[o for o in bpy.data.objects if o.type=='MESH' and not o.name.startswith('Icosphere') and (not names or o.name in names)]
for o in bpy.data.objects:
    if o.type=='MESH' and o not in ob: o.hide_render=True
if names: ob.sort(key=lambda o:names.index(o.name))
for i,o in enumerate(ob):
    for m in list(o.modifiers): o.modifiers.remove(m)
    if o.parent: o.parent=None
    o.location=((i-(len(ob)-1)/2)*gap,0,0)
    c.layer_name=o.data.color_attributes[0].name; o.data.materials.clear(); o.data.materials.append(mat)
s=bpy.context.scene; w=bpy.data.worlds.new('w'); s.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.45,.6,.85,1); w.node_tree.nodes['Background'].inputs[1].default_value=.7
L=bpy.data.lights.new('s','SUN'); L.energy=4; L.color=(1,.88,.7); L.angle=.03; lo=bpy.data.objects.new('s',L); lo.rotation_euler=(.8,.25,-.6); s.collection.objects.link(lo)
bpy.ops.mesh.primitive_plane_add(size=200); g=bpy.context.object; gm=bpy.data.materials.new('g'); gm.use_nodes=True; gm.node_tree.nodes['Principled BSDF'].inputs[0].default_value=(.42,.3,.16,1); g.data.materials.append(gm)
C=bpy.data.cameras.new('c'); C.lens=lens; co=bpy.data.objects.new('c',C); s.collection.objects.link(co); co.location=(cx,cy,cz); co.rotation_euler=(Vector((0,0,tz))-co.location).to_track_quat('-Z','Y').to_euler(); s.camera=co
s.render.engine='CYCLES'; s.cycles.samples=10; s.cycles.use_denoising=True; s.render.resolution_x=1500; s.render.resolution_y=640; s.view_settings.view_transform='AgX'; s.view_settings.look='AgX - Medium High Contrast'; s.render.filepath=out; bpy.ops.render.render(write_still=True)
