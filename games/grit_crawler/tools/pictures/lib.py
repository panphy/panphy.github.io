# Shared by the picture scripts: the truck and rocks in Blender, the camera, the light and the color masks.
import bpy,json,gzip,math,sys,os,random
from mathutils import Vector,Matrix,noise,Euler
D=os.getcwd()+'/'
TR=json.load(gzip.open(os.path.join(HERE,'truck.json.gz')));RK=json.load(open(D+'rocks.json'))
def clear():
    bpy.ops.wm.read_factory_settings(use_empty=True);S=bpy.context.scene;S.render.engine='CYCLES';S.cycles.device='CPU';S.cycles.use_denoising=True;S.cycles.denoiser='OPENIMAGEDENOISE';S.render.film_transparent=True;S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.render.threads_mode='AUTO';S.cycles.use_adaptive_sampling=True;S.cycles.adaptive_threshold=.03;S.cycles.max_bounces=5;return S
MT={}
def mat(n,c,r=.5,m=0,cc=0,bump=0,scale=60,dirt=0,img=None,nimg=None,e=0,val=1.25):
    k=bpy.data.materials.new(n);k.use_nodes=True;t=k.node_tree;b=next(x for x in t.nodes if x.type=='BSDF_PRINCIPLED');b.inputs['Base Color'].default_value=(*c,1);b.inputs['Roughness'].default_value=r;b.inputs['Metallic'].default_value=m
    if cc:b.inputs['Coat Weight'].default_value=cc;b.inputs['Coat Roughness'].default_value=.06
    if e:b.inputs['Emission Color'].default_value=(*c,1);b.inputs['Emission Strength'].default_value=e
    if img:
        i=t.nodes.new('ShaderNodeTexImage');i.image=bpy.data.images.load(D+img,check_existing=True);hs=t.nodes.new('ShaderNodeHueSaturation');hs.inputs['Saturation'].default_value=c[1] if len(c)>1 and c[0]<0 else 1.05;hs.inputs['Value'].default_value=val;t.links.new(i.outputs[0],hs.inputs['Color']);t.links.new(hs.outputs[0],b.inputs['Base Color'])
        if nimg:
            j=t.nodes.new('ShaderNodeTexImage');j.image=bpy.data.images.load(D+nimg,check_existing=True);j.image.colorspace_settings.name='Non-Color';q=t.nodes.new('ShaderNodeNormalMap');q.inputs[0].default_value=1.2;t.links.new(j.outputs[0],q.inputs['Color']);t.links.new(q.outputs[0],b.inputs['Normal'])
    if bump:
        nz=t.nodes.new('ShaderNodeTexNoise');nz.inputs['Scale'].default_value=scale;nz.inputs['Detail'].default_value=8;bp=t.nodes.new('ShaderNodeBump');bp.inputs['Strength'].default_value=bump;bp.inputs['Distance'].default_value=.01;t.links.new(nz.outputs[0],bp.inputs['Height']);t.links.new(bp.outputs[0],b.inputs['Normal'])
        rp=t.nodes.new('ShaderNodeValToRGB');rp.color_ramp.elements[0].color=(*[v*.62 for v in c],1);rp.color_ramp.elements[1].color=(*[min(1,v*1.35) for v in c],1);rp.color_ramp.elements[0].position=.32;rp.color_ramp.elements[1].position=.68;t.links.new(nz.outputs[0],rp.inputs[0]);t.links.new(rp.outputs[0],b.inputs['Base Color'])
    k['id']=n;return k
TC=dict(paint=((.72,.13,.012),.32,0,1),roof=((.80,.77,.68),.4,0,1),glass=((.012,.016,.02),.05,0,0),gap=((.004,.004,.004),.9,0,0),plastic=((.022,.022,.024),.5,0,0),metal=((.62,.62,.64),.3,1,0),dark=((.07,.07,.078),.4,1,0),rubber=((.026,.025,.024),.78,0,0),lamp=((.75,.78,.8),.08,0,0),red=((.5,.012,.008),.2,0,0),amber=((.85,.24,.01),.2,0,0),brass=((.7,.45,.14),.32,1,0),rope=((.55,.045,.03),.8,0,0),gold=((.78,.47,.1),.28,1,0),can=((.12,.17,.07),.5,0,0),white=((.75,.75,.72),.5,0,0),spring=((.62,.05,.02),.3,.3,0))
def tm(n):
    n='rubber' if n.startswith('tire') else n
    if n not in TC:n='dark'
    if n not in MT:MT[n]=mat('t_'+n,*TC[n])
    return MT[n]
def b3(V):return [(V[i],-V[i+2],V[i+1]) for i in range(0,len(V),3)]
def truck(M=Matrix(),twist=0,steer=0):
    """the game's own truck; M places it (Blender axes: front looks along -Y, up is Z, origin at the chassis)"""
    root=bpy.data.objects.new('truck',None);bpy.context.scene.collection.objects.link(root);root.matrix_world=M;O=[]
    for i,x in enumerate(TR):
        P=b3(x['V']);I=x['I'] or list(range(len(P)));F=[tuple(I[j:j+3]) for j in range(0,len(I),3)]
        if x['f']:F=[f[::-1] for f in F]
        me=bpy.data.meshes.new(x['g']);me.from_pydata(P,[],F);me.validate();n=x['m']
        if n=='spare':n='rubber' if x['g']=='body2' else ('metal' if len(P)>400 else 'gold')
        me.materials.append(tm(n))
        import bmesh
        bm=bmesh.new();bm.from_mesh(me);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00002);bm.to_mesh(me);bm.free();me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(38))
        o=bpy.data.objects.new(x['g'],me);bpy.context.scene.collection.objects.link(o);o.parent=root
        c=sum((Vector(v) for v in o.bound_box),Vector())/8;gg=x['g'];ax=gg.startswith('wheel') or gg.startswith('axle') or gg in('part3','part4')
        if ax and (twist or steer):
            f=c.y<0;C=Vector((0,-.162 if f else .162,-.026));o.matrix_local=Matrix.Translation(C)@Matrix.Rotation(twist if f else -twist,4,'Y')@Matrix.Translation(-C)
            if f and gg.startswith('wheel') and steer:o.matrix_local=o.matrix_local@Matrix.Translation(c)@Matrix.Rotation(steer,4,'Z')@Matrix.Translation(-c)
        o['g']=x['g'];o['m']=n;O.append(o)
    return root,O
def rock(n,loc,s,rot=(0,0,0),kind=None):
    k=RK[n];P=k['P'];me=bpy.data.meshes.new(n);me.from_pydata(b3(P),[],[tuple(k['I'][j:j+3]) for j in range(0,len(k['I']),3)]);u=me.uv_layers.new();U=k['U']
    for l in me.loops:u.data[l.index].uv=(U[l.vertex_index*2],1-U[l.vertex_index*2+1])
    f=n[0] if n[0] in 'ab' else n;key='r_'+f
    if key not in MT:MT[key]=mat('rock_'+f,(.4,.4,.4),.9,img=f+'.png' if os.path.exists(D+f+'.png') else 'b.png',nimg=(f+'_n.png' if os.path.exists(D+f+'_n.png') else None))
    me.materials.append(MT[key]);me.shade_smooth();o=bpy.data.objects.new(n,me);bpy.context.scene.collection.objects.link(o);o.location=loc;o.scale=(s,s,s);o.rotation_euler=rot;return o
def fn(x,y,s=1,o=0):return noise.fractal(Vector((x*s+o,y*s-o,o)),1,2,5)
def slab(h,R,m,n=150,base=-.16,shape='round',rx=None,ry=None,pool=None):
    """a cut-out piece of ground: h(x,y) is its top"""
    V=[];F=[];rx=rx or R;ry=ry or R;rings=n//2;seg=n*2
    V.append((0,0,h(0,0)))
    def edge(a):
        c,s=math.cos(a),math.sin(a);p=2 if shape=='round' else 7;q=(abs(c)**p+abs(s)**p)**(-1/p);return c*q*rx,s*q*ry
    for i in range(1,rings+1):
        for j in range(seg):
            ex,ey=edge(j/seg*2*math.pi);k=i/rings;x,y=ex*k,ey*k;V.append((x,y,h(x,y)))
    for j in range(seg):F.append((0,1+j,1+(j+1)%seg))
    for i in range(rings-1):
        for j in range(seg):a=1+i*seg+j;b=1+i*seg+(j+1)%seg;F.append((a,a+seg,b+seg,b))
    top=len(F);L=8;st=1+(rings-1)*seg;prev=[st+j for j in range(seg)]
    for l in range(1,L+1):
        cur=[]
        for j in range(seg):
            x,y,z=V[st+j];k=l/L;w=1-.035*k+.012*fn(j/seg*20,k*3,1,4);V.append((x*w,y*w,z+(base-z)*k));cur.append(len(V)-1)
        for j in range(seg):F.append((prev[j],cur[j],cur[(j+1)%seg],prev[(j+1)%seg]))
        prev=cur
    V.append((0,0,base));c=len(V)-1
    for j in range(seg):F.append((prev[(j+1)%seg],prev[j],c)) 
    me=bpy.data.meshes.new('ground');me.from_pydata(V,[],F)
    for q in m:me.materials.append(q)
    for i,p in enumerate(me.polygons):p.material_index=(2 if pool and pool(p.center.x,p.center.y) else 0) if i<top else 1
    u=me.uv_layers.new()
    for i,p in enumerate(me.polygons):
        for li in p.loop_indices:
            v=me.vertices[me.loops[li].vertex_index].co;steep=abs(p.normal.z)<.55
            u.data[li].uv=((v.x*.55+.1,v.y*.55+.2) if not steep else ((v.x+v.y if i<top else math.atan2(v.y,v.x)*rx*.9)*.8,v.z*.8+.4))
    me.shade_smooth();me.set_sharp_from_angle(angle=math.radians(50));o=bpy.data.objects.new('ground',me);bpy.context.scene.collection.objects.link(o);return o
def box(sz,M,m,bev=.003):
    import bmesh
    bm=bmesh.new();bmesh.ops.create_cube(bm,size=1);bmesh.ops.scale(bm,vec=sz,verts=bm.verts);bmesh.ops.bevel(bm,geom=bm.edges,offset=bev,segments=2,affect='EDGES');me=bpy.data.meshes.new('box');bm.to_mesh(me);bm.free();me.materials.append(m);o=bpy.data.objects.new('box',me);bpy.context.scene.collection.objects.link(o);o.matrix_world=M;u=me.uv_layers.new()
    for l in me.loops:
        v=me.vertices[l.vertex_index].co;u.data[l.index].uv=(v.y*2.2+.3,v.x*2.2+v.z*2.2+random.random()*0)
    me.shade_smooth();me.set_sharp_from_angle(angle=.6);return o
def cam(loc,to,fov=30,dof=None,fst=2.8,shift=(0,0)):
    c=bpy.data.cameras.new('c');o=bpy.data.objects.new('c',c);S=bpy.context.scene;S.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();c.angle=math.radians(fov);S.camera=o;c.shift_x,c.shift_y=shift
    if dof:c.dof.use_dof=True;c.dof.focus_distance=dof;c.dof.aperture_fstop=fst
    c.clip_start=.01;return o
def area(loc,to,size,power,col=(1,1,1)):
    l=bpy.data.lights.new('a','AREA');l.size=size;l.energy=power;l.color=col;o=bpy.data.objects.new('a',l);bpy.context.scene.collection.objects.link(o);o.location=loc;o.rotation_euler=(Vector(to)-Vector(loc)).to_track_quat('-Z','Y').to_euler();return o
def world(c=(1,1,1),s=.5):
    w=bpy.data.worlds.new('w');bpy.context.scene.world=w;w.use_nodes=True;b=w.node_tree.nodes['Background'];b.inputs[0].default_value=(*c,1);b.inputs[1].default_value=s
def render(f,w,h,spp=48):
    S=bpy.context.scene;S.render.resolution_x=w;S.render.resolution_y=h;S.render.resolution_percentage=100;S.cycles.samples=spp;S.render.filepath=D+f;S.render.image_settings.file_format='PNG';S.render.image_settings.color_mode='RGBA';bpy.ops.render.render(write_still=True)
def flat(f,w,h,colf):
    """the same picture as plain areas of color: one per material, and one of surface direction"""
    S=bpy.context.scene;S.view_settings.view_transform='Raw' if 'Raw' in [i.identifier for i in S.view_settings.bl_rna.properties['view_transform'].enum_items] else 'Standard';S.view_settings.look='None';sv=[];S.cycles.use_denoising=False
    for m in bpy.data.materials:
        if not m.use_nodes:continue
        t=m.node_tree;out=next((x for x in t.nodes if x.type=='OUTPUT_MATERIAL'),None)
        if not out:continue
        old=out.inputs[0].links[0].from_socket;e=t.nodes.new('ShaderNodeEmission');e.inputs[0].default_value=(*colf(m.name),1);t.links.new(e.outputs[0],out.inputs[0]);sv.append((t,out,old,e))
    d=[c for c in bpy.data.cameras];us=[c.dof.use_dof for c in d]
    for c in d:c.dof.use_dof=False
    render(f+'_id.png',w,h,8)
    for t,out,old,e in sv:
        g=t.nodes.new('ShaderNodeNewGeometry');v=t.nodes.new('ShaderNodeVectorMath');v.operation='MULTIPLY_ADD';v.inputs[1].default_value=(.5,.5,.5);v.inputs[2].default_value=(.5,.5,.5);t.links.new(g.outputs['Normal'],v.inputs[0]);t.links.new(v.outputs[0],e.inputs[0])
    render(f+'_n.png',w,h,8)
    for t,out,old,e in sv:t.links.new(old,out.inputs[0])
    for c,u in zip(d,us):c.dof.use_dof=u
    S.view_settings.view_transform='AgX';S.view_settings.look='AgX - Medium High Contrast';S.cycles.use_denoising=True
