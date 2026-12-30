import bpy, glob, os, numpy as np, json
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True)
SRC=[('rock_moss_set_01',None),('rock_moss_set_02',None),('boulder_01',15000),('dead_tree_trunk_02',16000),('tree_stump_01',13000),('dry_branches_medium_01',None)]
info=[];keep=[]
for name,dec in SRC:
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'raw/models/{name}/{name}.gltf')
    new=[o for o in bpy.data.objects if o not in before and o.type=='MESH']; new.sort(key=lambda o:o.name)
    for j,o in enumerate(new):
        bpy.context.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
        w=o.matrix_world.copy(); o.parent=None; o.data=o.data.copy(); o.data.transform(w); o.matrix_world=Matrix.Identity(4)
        if dec and len(o.data.polygons)>dec:
            bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=1e-5); bpy.ops.object.mode_set(mode='OBJECT')
            try: bpy.ops.mesh.customdata_custom_splitnormals_clear()
            except Exception: pass
            bpy.ops.object.shade_smooth()
            m=o.modifiers.new('d','DECIMATE'); m.ratio=dec/len(o.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
        v=np.empty(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',v); v=v.reshape(-1,3); lo,hi=v.min(0),v.max(0); size=max(hi[0]-lo[0],hi[1]-lo[1])
        v=(v-np.array([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]]))/size; o.data.vertices.foreach_set('co',v.ravel()); o.data.update()
        short={'rock_moss_set_01':'a','rock_moss_set_02':'b','boulder_01':'c','dead_tree_trunk_02':'log','tree_stump_01':'stump','dry_branches_medium_01':'twig'}[name]; o.name=o.data.name=f'{short}{j}'
        info.append((o.name,round(float(size),2),[round(float(x),2) for x in (hi-lo)/size],len(o.data.polygons))); keep.append(o)
        # triangles for the collision grid, y up
        me=o.data; me.calc_loop_triangles(); t=np.empty(len(me.loop_triangles)*3,int); me.loop_triangles.foreach_get('vertices',t); p=v[t][:,[0,2,1]]*np.array([1,1,-1]); p.reshape(-1,3,3).astype('f4').tofile(f'work/{o.name}.tri')
for i in info: print(i)
for o in list(bpy.data.objects):
    if o not in keep: bpy.data.objects.remove(o)
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/rocks.blend'))
bpy.ops.export_scene.gltf(filepath='work/rocks.glb',export_format='GLB',export_image_format='NONE',export_yup=True,export_tangents=False)
json.dump([i[0] for i in info],open('work/rocks.json','w'))
