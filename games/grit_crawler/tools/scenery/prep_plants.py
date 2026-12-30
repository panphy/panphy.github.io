import bpy,os
from mathutils import Matrix
bpy.ops.wm.read_factory_settings(use_empty=True);keep=[]
for n,sh in(('fern_02','fern'),('nettle_plant','nettle'),('shrub_sorrel_01','sorrel'),('weed_plant_02','weed'),('moss_01','moss')):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'raw/models/{n}/{n}.gltf');new=sorted([o for o in bpy.data.objects if o not in b and o.type=='MESH'],key=lambda o:o.name);mats=set()
    for j,o in enumerate(new):
        for m in o.data.materials: mats.add((m.name,m.surface_render_method if hasattr(m,'surface_render_method') else ''))
        w=o.matrix_world.copy();o.parent=None;o.data=o.data.copy();w.translation=(0,0,0);o.data.transform(w);o.matrix_world=Matrix.Identity(4);o.name=o.data.name=f'{sh}{j}';keep.append(o)
    print('PLANT',sh,len(new),mats,[len(o.data.polygons) for o in new])
for o in list(bpy.data.objects):
    if o not in keep:bpy.data.objects.remove(o)
bpy.ops.export_scene.gltf(filepath='work/plants.glb',export_format='GLB',export_image_format='NONE')
