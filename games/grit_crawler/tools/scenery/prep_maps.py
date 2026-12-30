import bpy,os,numpy as np,json
from mathutils import Matrix
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components as CC
def start():
    bpy.ops.wm.read_factory_settings(use_empty=True)
def load(n):
    b=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=f'raw2/models/{n}/{n}.gltf');new=sorted([o for o in bpy.data.objects if o not in b and o.type=='MESH'],key=lambda o:o.name);wm=[o.matrix_world.copy() for o in new]
    for o,w in zip(new,wm):o.parent=None;o.data=o.data.copy();o.data.transform(w);o.matrix_world=Matrix.Identity(4)
    for o in list(bpy.data.objects):
        if o not in b and o not in new:bpy.data.objects.remove(o)
    return new
def sel(*L):
    bpy.ops.object.select_all(action='DESELECT')
    for o in L:o.select_set(True)
    bpy.context.view_layer.objects.active=L[0]
def join(L,n):
    sel(*L)
    if len(L)>1:bpy.ops.object.join()
    o=L[0];o.name=o.data.name=n;return o
def dec(o,k):
    if len(o.data.polygons)<=k:return
    sel(o);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.remove_doubles(threshold=1e-5);bpy.ops.object.mode_set(mode='OBJECT')
    try:bpy.ops.mesh.customdata_custom_splitnormals_clear()
    except Exception:pass
    bpy.ops.object.shade_smooth();m=o.modifiers.new('d','DECIMATE');m.ratio=k/len(o.data.polygons);bpy.ops.object.modifier_apply(modifier='d')
def V(o):v=np.empty(len(o.data.vertices)*3);o.data.vertices.foreach_get('co',v);return v.reshape(-1,3)
def put(o,v):o.data.vertices.foreach_set('co',v.ravel());o.data.update()
def seat(o,unit=False):
    v=V(o);lo,hi=v.min(0),v.max(0);c=np.array([(lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2]]);s=max(hi[0]-lo[0],hi[1]-lo[1]) if unit else 1;put(o,(v-c)/s);return[round(float(q),3) for q in (hi-lo)/s]
def tri(o,f):
    me=o.data;me.calc_loop_triangles();t=np.empty(len(me.loop_triangles)*3,int);me.loop_triangles.foreach_get('vertices',t);(V(o)[t][:,[0,2,1]]*np.array([1,1,-1])).astype('f4').tofile(f)
def prune(o,slot,keep,grow):
    # thin foliage: keep some of the needles, make the kept ones wider
    me=o.data;n=len(me.vertices);e=np.empty(len(me.edges)*2,int);me.edges.foreach_get('vertices',e);e=e.reshape(-1,2);k,l=CC(coo_matrix((np.ones(len(e)),(e[:,0],e[:,1])),(n,n)),directed=False);ps=np.empty(len(me.polygons),int);me.polygons.foreach_get('material_index',ps);fv=np.array([p.vertices[0] for p in me.polygons]);isl=l[fv];leaf=np.zeros(k,bool);leaf[isl[ps==slot]]=True;rng=np.random.default_rng(3);kill=leaf&(rng.random(k)>keep);v=V(o);cnt=np.bincount(l,minlength=k);c=np.stack([np.bincount(l,v[:,i],k)/cnt for i in range(3)],1);g=np.where(leaf,grow,1.0);v=c[l]+(v-c[l])*g[l][:,None];put(o,v)
    import bmesh;bm=bmesh.new();bm.from_mesh(me);bm.verts.ensure_lookup_table();bmesh.ops.delete(bm,geom=[x for x in bm.verts if kill[l[x.index]]],context='VERTS');bm.to_mesh(me);bm.free();print('  islands',k,'leafy',leaf.sum(),'faces',len(me.polygons))
def out(f):bpy.ops.export_scene.gltf(filepath=f'work/{f}.glb',export_format='GLB',export_image_format='NONE',export_yup=True,export_tangents=False)
def info():print({o.name:(len(o.data.polygons),[round(x,2) for x in o.dimensions],[m.name[-12:] for m in o.data.materials]) for o in bpy.data.objects})
start()
for i,n in enumerate(('namaqualand_boulder_02','namaqualand_boulder_03','namaqualand_boulder_04','namaqualand_boulder_05','namaqualand_boulder_06')):
    o=join(load(n),f'n{i}');dec(o,11000);print(n,seat(o,True));tri(o,f'work/n{i}.tri')
o=join(load('dead_quiver_trunk'),'qlog0');v=V(o);put(o,v[:,[2,1,0]]*[1,1,-1]);dec(o,8000);print('trunk',seat(o,True));tri(o,'work/qlog0.tri')
for n,s,k in(('quiver_tree_01','qa',16000),('quiver_tree_02','qb',14000)):o=join(load(n),s);dec(o,k);seat(o)
for j,o in enumerate(load('shrub_02')):o.name=o.data.name=f'bush{j}';seat(o)
for o in load('shrub_04')[:1]:
    sel(o);bpy.ops.mesh.separate(type='LOOSE');print('shrub4 parts',len(bpy.context.selected_objects))
    for q in list(bpy.context.selected_objects):bpy.data.objects.remove(q)
info();out('desert')
start()
for j,o in enumerate(load('fir_sapling')):o.name=o.data.name=f'fir{j}';prune(o,1,.25,2.1);seat(o)
info();out('snow')
start()
for n,s in(('metal_toolbox','toolbox'),('metal_tool_chest','chest'),('old_tyre','tyre'),('cardboard_box_01','carton'),('wooden_crate_01','crate1'),('wooden_crate_02','crate2'),('metal_jerrycan_green','can'),('pipe_wrench','wrench'),('cross_pein_hammer','hammer'),('book_encyclopedia_set_01','books'),('hanging_industrial_lamp','lamp'),('industrial_wall_lamp','wlamp'),('barrel_03','barrel'),('tool_cart','cart'),('metal_stool_01','stool'),('spray_paint_bottles','spray')):
    L=load(n)
    if s=='books':L,x=[L[0]],[bpy.data.objects.remove(q) for q in L[1:]]
    o=join(L,s)
    if s in('wrench','hammer','tyre','books'):# lay flat
        v=V(o);d=v.max(0)-v.min(0);a=int(np.argmin(d))
        if a==0:v=v[:,[2,1,0]]*[1,1,-1]
        if a==1:v=v[:,[0,2,1]]*[1,-1,1]
        put(o,v)
    dec(o,9000);print(s,seat(o))
info();out('shop')
