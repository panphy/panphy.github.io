import bpy, bmesh, math, os, sys
from mathutils import Vector, Matrix
bpy.ops.wm.read_factory_settings(use_empty=True); C=bpy.context; S=C.scene
# modelled in game axes: x left, y up, z forward -> blender (x, -z, y)
def B(p): return Vector((p[0],-p[2],p[1]))
MAT={}
def mat(n,c=(.5,.5,.5),m=0,r=.5,e=0,cc=0):
    if n not in MAT:
        k=bpy.data.materials.new(n); k.use_nodes=True; b=next(x for x in k.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*c,1); b.inputs['Metallic'].default_value=m; b.inputs['Roughness'].default_value=r
        if e: b.inputs['Emission Color'].default_value=(*c,1); b.inputs['Emission Strength'].default_value=e
        if cc: b.inputs['Coat Weight'].default_value=1
        MAT[n]=k
    return MAT[n]
mat('paint',(.72,.16,.03),.1,.32,0,1); mat('roof',(.82,.79,.70),0,.38,0,1); mat('glass',(.01,.012,.014),0,.05); mat('gap',(.006,.006,.006),0,.9); mat('plastic',(.018,.018,.019),0,.62); mat('metal',(.55,.55,.56),1,.36); mat('dark',(.07,.07,.075),1,.45); mat('rubber',(.016,.016,.017),0,.85); mat('lamp',(1,.93,.78),0,.15,2); mat('lens',(.8,.8,.8),1,.1); mat('red',(.55,.01,.01),0,.2); mat('amber',(1,.32,.02),0,.2); mat('brass',(.75,.52,.20),1,.33); mat('rope',(.75,.10,.05),0,.9); mat('gold',(.80,.50,.12),1,.3); mat('can',(.16,.20,.12),0,.55); mat('white',(.85,.85,.85),0,.5); mat('spring',(.72,.09,.03),.3,.35)
def new(n,me,m=None):
    o=bpy.data.objects.new(n,me); S.collection.objects.link(o)
    if m and not me.materials: me.materials.append(MAT[m])
    return o
def mesh(n,vs,fs,m):
    me=bpy.data.meshes.new(n); me.from_pydata([B(v) for v in vs],[],fs); me.validate(); bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free(); return new(n,me,m)
def loft(n,secs,m,cap=True):  # rings of points, all the same count
    k=len(secs[0]); vs=[p for s in secs for p in s]; fs=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(secs)-1) for j in range(k)]
    if cap: fs+=[tuple(range(k))[::-1],tuple((len(secs)-1)*k+j for j in range(k))]
    return mesh(n,vs,fs,m)
def box(c,s,m='plastic',bev=.0012,rot=None,n='box',seg=2):
    x,y,z=[v/2 for v in s]; o=mesh(n,[(a*x,b*y,d*z) for d in(-1,1) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))],[(0,1,2,3),(7,6,5,4),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],m)
    if rot: o.data.transform(Matrix.Rotation(rot[1],4,B({'x':(1,0,0),'y':(0,1,0),'z':(0,0,1)}[rot[0]])))
    o.data.transform(Matrix.Translation(B(c)))
    if bev: bevel(o,min(bev,min(s)*.45),seg)
    return o
def bevel(o,w,seg=2,ang=30):
    b=o.modifiers.new('b','BEVEL'); b.width=w; b.segments=seg; b.limit_method='ANGLE'; b.angle_limit=math.radians(ang); b.harden_normals=False; apply(o)
def apply(o):
    C.view_layer.objects.active=o; bpy.ops.object.select_all(action='DESELECT'); o.select_set(True)
    for md in list(o.modifiers): bpy.ops.object.modifier_apply(modifier=md.name)
def tube(pts,r,m='plastic',k=10,closed=False,n='tube'):
    P=[B(p) for p in pts]; 
    cu=bpy.data.curves.new(n,'CURVE'); cu.dimensions='3D'; cu.bevel_depth=r; cu.bevel_resolution=max(1,k//4); cu.use_fill_caps=True; sp=cu.splines.new('POLY'); sp.points.add(len(P)-1)
    for q,p in zip(sp.points,P): q.co=(*p,1)
    sp.use_cyclic_u=closed; o=bpy.data.objects.new(n,cu); S.collection.objects.link(o); C.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear(); return new(n,me,m)
def rnd(pts,r,k=5):  # round the corners of a path
    out=[]
    for i,p in enumerate(pts):
        if i in(0,len(pts)-1): out.append(p); continue
        p=Vector(p); a=(Vector(pts[i-1])-p); b=(Vector(pts[i+1])-p); a=p+a.normalized()*min(r,a.length*.45); b=p+b.normalized()*min(r,b.length*.45)
        for t in range(k+1): t/=k; out.append(tuple(a*(1-t)**2+p*2*t*(1-t)+b*t*t))
    return out
def cyl(a,b,r,m='metal',k=24,r2=None,bev=0,n='cyl'):
    a,b=Vector(a),Vector(b); d=b-a; bpy.ops.mesh.primitive_cone_add(vertices=k,radius1=r,radius2=r if r2 is None else r2,depth=d.length); o=C.object; o.data.materials.clear(); o.data.materials.append(MAT[m]); o.name=n
    q=(B(b)-B(a)).to_track_quat('Z','Y'); o.data.transform(q.to_matrix().to_4x4()); o.data.transform(Matrix.Translation(B((a+b)/2)))
    if bev: bevel(o,bev,2)
    return o
def cut(o,cs):
    for c in cs:
        md=o.modifiers.new('x','BOOLEAN'); md.operation='DIFFERENCE'; md.solver='EXACT'; md.object=c
        try: md.material_mode='TRANSFER'
        except Exception: pass
        apply(o); bpy.data.objects.remove(c)
def join(name,objs,smooth=35):
    objs=[o for o in objs if o]; bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    C.view_layer.objects.active=objs[0]; bpy.ops.object.join(); o=C.object; o.name=o.data.name=name
    bpy.ops.object.shade_smooth_by_angle(angle=math.radians(smooth)); return o
def text(s,c,size,m,face='z',depth=.0004):
    cu=bpy.data.curves.new('t','FONT'); cu.body=s; cu.size=size; cu.extrude=depth; cu.align_x='CENTER'; cu.align_y='CENTER'; cu.resolution_u=3; o=bpy.data.objects.new('t',cu); S.collection.objects.link(o); C.view_layer.update(); me=bpy.data.meshes.new_from_object(o.evaluated_get(C.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
    R={'z':Matrix.Rotation(math.pi/2,4,'X'),'-z':Matrix.Rotation(math.pi,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'),'x':Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X'),'-x':Matrix.Rotation(-math.pi/2,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')}[face]; me.transform(R); me.transform(Matrix.Translation(B(c))); return new('t',me,m)
L=.162
# ---------------------------------------------------------------- body shell
def ring(z,w0,w1,y0,y1,top=0):  # cross-section, slightly rounded sides
    return [(w0,y0,z),(w0*1.012,(y0+y1)*.5,z),(w1,y1,z),(-w1,y1,z),(-w0*1.012,(y0+y1)*.5,z),(-w0,y0,z)]
tub=loft('tub',[ring(-.206,.084,.0825,.004,.088),ring(-.200,.087,.0845,.002,.090),ring(.062,.087,.0845,.002,.090),ring(.075,.087,.083,.002,.0885),ring(.196,.0855,.079,.004,.0815),ring(.205,.082,.076,.006,.079)],'paint'); bevel(tub,.0052,4,25)
def arch(z,x):  # squared-off wheel openings, as on a trail truck
    r=.0735; pr=[(-r-.004,-.03),(-r,.028),(-r*.62,.0585),(.030,.0585),(.0475,.0445),(.0475,-.03)]; e=1 if z>0 else -1; vs=[(x+s*.045,y,z+q*e) for s in(-1,1) for q,y in pr]; k=len(pr); return mesh('arch',vs,[tuple(range(k)),tuple(range(2*k-1,k-1,-1))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)],'gap')
cut(tub,[arch(z,x) for z in(L,-L) for x in(.075,-.075)])
G=.0009
def groove(c,s): return box(c,s,'gap',0,n='g')
gr=[]
for s in(1,-1):
    X=s*.0875
    for z in(.066,-.018,-.089): gr.append(groove((X,.052,z),(.004,.084,G)))
    gr+= [groove((X,.0125,-.011),(.004,G,.155))]
gr+=[groove((0,.088,.071),(.17,.012,G))]+[groove((s*.0675,.086,.135),(G,.012,.128)) for s in(1,-1)]
cut(tub,gr)
cab=loft('cab',[[(w*s*(1 if y<.12 else .885),y,z) for s,y,z in((1,.0885,zb),(1,.150,zt),(-1,.150,zt),(-1,.0885,zb))] for w,zb,zt in((.083,-.203,-.194),(.0845,-.196,-.188),(.0845,.050,.024),(.083,.058,.0305))],'paint'); bevel(cab,.0045,4,25)
def side(z0,z1,s,y0=.0965,y1=.1395,sl0=0,sl1=0):
    vs=[]; 
    for off in(.0028,-.02):
        for y,a,b in((y0,z0,z1),(y1,z0+sl0,z1+sl1)):
            w=.0845*(1-(.115)*(y-.0885)/.0615)+.0006; 
            for z in(a,b): vs.append((s*(w-off),y,z))
    o=mesh('w',vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],'glass'); bevel(o,.0035,3); return o
wins=[side(-.012,.042,s,sl1=-.0185) for s in(1,-1)]+[side(-.083,-.022,s) for s in(1,-1)]+[side(-.182,-.093,s,sl0=.004) for s in(1,-1)]
def screen(z0,z1,d,w0,w1):
    y0,y1=.0965,.1405; vs=[(x,y,z+o) for o in(d,-d*8) for y,z,w in((y0,z0,w0),(y1,z1,w1)) for x in(w,-w)]; o=mesh('w',vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],'glass'); bevel(o,.0035,3); return o
ws=screen(.0545-.0025,.0345-.0025,-.0,.0735,.0655)
def slab(z0,z1,t,w0,w1):
    y0,y1=.0965,.1405; vs=[(x,y,z+o) for o in(0,t) for y,z,w in((y0,z0,w0),(y1,z1,w1)) for x in(w,-w)]; o=mesh('w',vs,[(0,1,3,2),(4,6,7,5),(0,4,5,1),(2,3,7,6),(0,2,6,4),(1,5,7,3)],'glass'); bevel(o,.0035,3); return o
bpy.data.objects.remove(ws); wins+=[slab(.0520,.0322,.03,.0725,.0655),slab(-.1985,-.1925,-.03,.0705,.0645)]
cut(cab,wins)
roof=loft('roof',[[(.0745*k,y,z),(.0755*k,y+.004,z),(.069*k,y+.0085,z),(-.069*k,y+.0085,z),(-.0755*k,y+.004,z),(-.0745*k,y,z)] for k,y,z in((.955,.1485,-.197),(1,.1485,-.189),(1,.1485,.020),(.955,.1480,.031))],'roof'); bevel(roof,.0028,3,25)
parts=[tub,cab,roof]
P=lambda *a: parts.extend(a)
# hood: power bulge, vents, latches
P(loft('b',[[(x*k,y,z) for x,y in((.036,.0845),(.030,.0905+d),(-.030,.0905+d),(-.036,.0845))] for z,k,d in((.078,1,0),(.10,1,.001),(.178,.92,-.0048),(.190,.86,-.0095))],'paint'))
for s in(1,-1):
    for i in range(5): P(box((s*.051,.0868-.00055*i,.150-i*.006),(.020,.0016,.0026),'gap',.0004))
    P(box((s*.074,.0846,.150),(.0045,.004,.013),'plastic',.0008))
# wheel arch flares
# they stop at the nose and the tail, where the body stops
for z in(L,-L):
    for s in(1,-1):
        r=.0735; e=1 if z>0 else -1; o_=[(-r-.0035,.004),(-r+.0005,.028),(-r*.62,.0585),(.029,.0585),(.0415,.0480)]; o_=[(a*e,b) for a,b,_ in rnd([(a,b,0) for a,b in o_],.013,4)]
        n=len(o_); secs=[]
        for a,b in o_:
            l=math.hypot(a,b-.0) or 1; ux,uy=a/l,(b)/l; secs.append([(s*(.0845),b,z+a),(s*.0985,b+uy*.0005,z+a+ux*.0005),(s*.0985,b+uy*.0035,z+a+ux*.0035),(s*.0955,b+uy*.0075,z+a+ux*.0075),(s*.0845,b+uy*.0095,z+a+ux*.0095)])
        P(loft('fl',secs,'plastic'))
        for i in range(2,n-1,3): a,b=o_[i]; l=math.hypot(a,b); P(cyl((s*.0945,b+b/l*.0068,z+a+a/l*.0068),(s*.0972,b+b/l*.0068,z+a+a/l*.0068),.0014,'dark',10))
# a lens: part of a sphere, so its normals say how far out from the middle a point is
def dome(c,R,tilt=.5,k=40,m='lens'):
    S9=R/tilt; rs=[1,.97,.9,.8,.68,.55,.42,.29,.16,.06]; zc=math.sqrt(1-tilt*tilt)
    return loft('lens',[[(c[0]+math.cos(6.283185*j/k)*R*q,c[1]+math.sin(6.283185*j/k)*R*q,c[2]+S9*(math.sqrt(1-(tilt*q)**2)-zc)) for j in range(k)] for q in rs],m)
# face
P(box((0,.0575,.2055),(.152,.036,.006),'plastic',.002))
for i in range(7): P(box(((i-3)*.0098,.0565,.2092),(.0052,.028,.004),'dark',.0012))
for s in(1,-1):
    P(cyl((s*.0565,.0575,.204),(s*.0565,.0575,.2112),.0172,'dark',48,.0164,.0010)); P(cyl((s*.0565,.0575,.2100),(s*.0565,.0575,.2126),.0156,'metal',48,.0149,.0006)); P(dome((s*.0565,.0575,.2114),.0143))
    P(box((s*.0790,.0575,.2005),(.006,.013,.010),'amber',.002)); P(box((s*.0765,.0695,-.2050),(.0095,.020,.005),'red',.0015)); P(box((s*.0765,.0530,-.2050),(.0095,.010,.005),'amber',.0015))
P(text('PANPHY',(0,.0762,.2082),.0085,'white','z',.0006))
# a stubby steel bumper that keeps clear of the tires: folded plate, winch in a cradle, low hoop, skid plate below
P(loft('bp',[[(x,y0,.201),(x,y1,.201),(x,y1,z1-.004),(x,y1-.004,z1),(x,ym,z1),(x,y0,z2)] for x,y0,ym,y1,z1,z2 in((-.0675,.0200,.0215,.0310,.2150,.2110),(-.0480,.0070,.0140,.0310,.2300,.2220),(.0480,.0070,.0140,.0310,.2300,.2220),(.0675,.0200,.0215,.0310,.2150,.2110))],'dark')); bevel(parts[-1],.0011,2)
P(loft('sk',[[(x,.0085,.2235),(x,.0100,.2235),(x,-.0190,.1960),(x,-.0205,.1960)] for x in(-.027,.027)],'metal'))
for x in(-.018,0,.018): P(cyl((x,-.0040,.2130),(x,-.0052,.2142),.0019,'dark',10))
for s in(1,-1): P(box((s*.0335,.0010,.1990),(.0045,.030,.016),'dark',.001))
P(cyl((-.019,.0425,.2165),(.019,.0425,.2165),.0074,'rope',28,None,.001))
for i in range(9): P(cyl((-.0180+i*.0041,.0425,.2165),(-.0154+i*.0041,.0425,.2165),.0082,'rope',24))
for s in(1,-1): P(cyl((s*.0190,.0425,.2165),(s*.0215,.0425,.2165),.0108,'metal',28,None,.0008),box((s*.0275,.0425,.2160),(.0125,.0195,.0195),'dark',.0030,seg=3))
P(box((0,.0318,.2160),(.066,.0022,.0230),'dark',.0006),cyl((-.021,.0508,.2165),(.021,.0508,.2165),.0013,'metal',10))
P(box((0,.0225,.2310),(.034,.0100,.0036),'metal',.0014),box((0,.0225,.2326),(.022,.0044,.0022),'gap',.0008),tube([(0,.0232,.230),(0,.0225,.2360),(.003,.0195,.2372)],.0011,'rope',8),tube(rnd([(.003,.0200,.2372),(.0070,.0165,.2380),(.0060,.0105,.2380),(.0012,.0112,.2380),(.0008,.0140,.2380)],.003),.0014,'red',8))
for s in(1,-1):
    P(box((s*.0385,.0190,.2325),(.0036,.0120,.0095),'metal',.0010),tube(rnd([(s*.0345,.0185,.2350),(s*.0345,.0065,.2372),(s*.0425,.0065,.2372),(s*.0425,.0185,.2350)],.0040),.0015,'red',8),cyl((s*.0325,.0185,.2350),(s*.0445,.0185,.2350),.0012,'metal',10))
    P(box((s*.0545,.0362,.2130),(.0125,.0088,.0085),'dark',.0014),box((s*.0545,.0362,.2175),(.0102,.0066,.0012),'lamp',.0004))
P(tube(rnd([(-.0375,.0295,.2235),(-.0345,.0605,.2215),(.0345,.0605,.2215),(.0375,.0295,.2235)],.011,6),.0026,'dark',12))
# rear: bumper, spare wheel bracket, ladder, plate
P(loft('rb',[[(s,.006,-.202),(s,.026,-.202),(s,.026,z1),(s,.006,z1+.003)] for s,z1 in((-.070,-.212),(-.054,-.2235),(.054,-.2235),(.070,-.212))],'dark')); bevel(parts[-1],.0016,2)
P(cyl((.012,.066,-.206),(.012,.066,-.2145),.012,'dark',20)); P(box((-.052,.0335,-.2255),(.034,.0095,.0015),'white',.0006),text('TRX 1:10' if 0 else 'PP 10',(-.052,.0335,-.2266),.0075,'gap','-z',.0002))
for x in(-.060,-.040): P(tube(rnd([(x,.030,-.207),(x,.040,-.2115),(x,.140,-.2055),(x,.158,-.196),(x,.1585,-.185)],.008),.0015,'plastic',8))
for i in range(5): P(cyl((-.060,.052+i*.021,-.2110+i*.0012),(-.040,.052+i*.021,-.2110+i*.0012),.0013,'plastic',8))
# sliders
for s in(1,-1):
    P(tube(rnd([(s*.084,-.004,.088),(s*.092,-.0055,.080),(s*.092,-.0055,-.080),(s*.084,-.004,-.088)],.010),.0042,'plastic',12)); 
    for z in(.055,0,-.055): P(cyl((s*.092,-.0055,z),(s*.040,-.012,z),.0028,'plastic',10))
    P(box((s*.0895,.0002,0),(.012,.0012,.150),'dark',.0004))
    # mirrors, handles, hinges
    P(tube(rnd([(s*.082,.0985,.046),(s*.096,.1015,.050),(s*.098,.106,.050)],.004),.0013,'plastic',8),box((s*.0995,.1115,.050),(.0135,.0185,.0060),'plastic',.0022),box((s*.0995,.1115,.0467),(.0112,.0160,.0010),'metal',.0004))
    for z in(-.008,-.078): P(box((s*.0888,.078,z),(.0030,.0036,.0135),'plastic',.0010))
    for z in(.0625,-.0215):
        for y in(.030,.070): P(box((s*.0882,y,z),(.0026,.0048,.0070),'dark',.0008))
P(cyl((-.0872,.070,-.130),(-.0888,.070,-.130),.0085,'plastic',24,None,.0006))
# snorkel on the right
P(tube(rnd([(-.079,.072,.118),(-.0915,.074,.116),(-.0915,.088,.090),(-.0875,.100,.062),(-.0790,.152,.036),(-.0790,.166,.036)],.010,6),.0048,'plastic',14),box((-.0790,.1705,.0385),(.0135,.0125,.0165),'plastic',.0030)); 
for i in range(3): P(box((-.0790,.1672+i*.0032,.0470),(.0100,.0014,.0008),'gap',0))
# roof rack with a light bar and gear
ry=.1655
P(tube(rnd([(-.062,ry,-.180),(-.062,ry,.008),(.062,ry,.008),(.062,ry,-.180),(-.0621,ry,-.180)],.012),.0022,'plastic',10),tube(rnd([(-.062,ry+.011,-.180),(-.062,ry+.011,-.02),(-.062,ry+.002,.006),(.062,ry+.002,.006),(.062,ry+.011,-.02),(.062,ry+.011,-.180),(-.0621,ry+.011,-.180)],.012),.0018,'plastic',10))
for i in range(9): P(box((0,ry,-.170+i*.0205),(.124,.0014,.0070),'plastic',.0005))
for s in(1,-1):
    for z in(-.165,-.09,-.02): P(cyl((s*.062,ry+.011,z),(s*.062,ry,z),.0014,'plastic',8),cyl((s*.062,ry,z),(s*.066,.1535,z),.0018,'plastic',8))
P(box((0,ry+.0065,.0125),(.100,.0125,.0105),'dark',.0022)); 
for i in range(8): P(cyl((-.0420+i*.0120,ry+.0065,.0165),(-.0420+i*.0120,ry+.0065,.0186),.0056,'dark',24,.0053),dome((-.0420+i*.0120,ry+.0065,.0182),.0049,k=24))
def can(c):
    a=box(c,(.034,.012,.046),'can',.0035,seg=3); b=box((c[0],c[1]+.0062,c[2]),(.020,.0015,.030),'can',.0006); return [a,b,box((c[0],c[1]-.001,c[2]+.0245),(.022,.0035,.0035),'can',.001),cyl((c[0]+.011,c[1],c[2]+.022),(c[0]+.011,c[1],c[2]+.0275),.0036,'metal',14)]
P(*can((.036,ry+.0095,-.132))); P(*can((-.002,ry+.0095,-.132)))
P(cyl((-.052,ry+.0125,-.160),(-.052,ry+.0125,-.060),.0115,'rope',24,None,.003)); 
for z in(-.145,-.110,-.075): P(cyl((-.052,ry+.0125,z-.002),(-.052,ry+.0125,z+.002),.0121,'plastic',24))
P(box((.012,ry+.0085,-.062),(.060,.014,.036),'plastic',.0030,seg=3),box((.012,ry+.0160,-.062),(.062,.0024,.038),'dark',.0010)); P(box((.012,ry+.009,-.0435),(.010,.005,.002),'metal',.0006))
P(tube([(.078,.090,.060),(.0785,.160,.0545),(.079,.235,.040),(.0795,.290,.018)],.0006,'gap',6))
P(text('28',(.0892,.050,-.052),.026,'white','x',.0002),text('28',(-.0892,.050,-.052),.026,'white','-x',.0002)) if 0 else None
body=join('body',parts)
# ---------------------------------------------------------------- frame under the body
parts=[]
for s in(1,-1): P(box((s*.032,-.012,0),(.0045,.020,.40),'dark',.0010)); [P(cyl((s*.0345,-.012,z),(s*.0362,-.012,z),.0020,'metal',10)) for z in(-.18,-.14,-.10,-.05,.05,.10,.14,.18)]
P(box((0,-.0425,0),(.074,.0035,.128),'plastic',.0010),box((0,-.030,-.004),(.050,.024,.070),'plastic',.0030),cyl((0,-.006,.045),(0,-.006,.105),.0180,'dark',32,None,.0015),cyl((0,-.006,.105),(0,-.006,.110),.0165,'gold',28),box((0,-.004,.020),(.044,.044,.040),'plastic',.0040),box((0,.006,-.120),(.047,.030,.130),'can',.0030),box((0,.0245,-.120),(.060,.0030,.020),'plastic',.0010),box((0,-.004,.150),(.022,.038,.040),'plastic',.0016),cyl((0,.015,.142),(0,.022,.142),.0100,'metal',24))
for z in(L-.030,-L+.030):
    for s in(1,-1): P(box((s*.043,.050,z),(.0050,.060,.026),'plastic',.0012))
    P(box((0,.074,z),(.090,.0045,.012),'plastic',.0010))
for z in(.190,-.190): P(box((0,-.012,z),(.066,.014,.012),'dark',.0010))
for z in(L,-L):
    e=1 if z>0 else -1
    for s in(1,-1): P(loft('in',[[(s*.045,y,z+a*e),(s*.084,y-.002,z+a*e),(s*.084,y+.0010,z+a*e),(s*.045,y+.0030,z+a*e)] for a,y in((-.0715,.020),(-.058,.050),(-.03,.0600),(.028,.0600),(.0400,.0500))],'plastic'))
frame=join('frame',parts)
# ---------------------------------------------------------------- axles (origin at the axle's own centre; the wheels sit 13 mm lower through portal gears)
def axle(name,front):
    global parts; parts=[]; s0=1 if front else -1
    P(cyl((-.070,0,0),(.070,0,0),.0078,'plastic',24,None,.0008)); 
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32,ring_count=20,radius=.0235); g=C.object; g.data.materials.append(MAT['plastic']); g.data.transform(Matrix.Diagonal((.78,1,1,1))); g.data.transform(Matrix.Translation(B((.012,-.001,0)))); P(g)
    P(cyl((.012,-.001,s0*.012),(.012,-.001,s0*.0265),.0190,'plastic',28,None,.0012),cyl((.012,-.001,s0*.0250),(.012,-.001,s0*.0285),.0175,'metal',28,None,.0010)); [P(cyl((.012+math.cos(a)*.0145,-.001+math.sin(a)*.0145,s0*.0280),(.012+math.cos(a)*.0145,-.001+math.sin(a)*.0145,s0*.0300),.0016,'dark',6)) for a in [i*math.pi/4 for i in range(8)]]
    P(cyl((.012,.004,-s0*.018),(.012,.004,-s0*.034),.0078,'dark',20,.0055),box((0,.0245,-s0*.004),(.042,.007,.014),'plastic',.0015),cyl((-.0155,.030,-s0*.004),(.0155,.030,-s0*.004),.0042,'metal',14))
    for s in(1,-1):
        P(box((s*.056,-.010,-s0*.006),(.010,.014,.018),'plastic',.0015),box((s*.062,.003,-s0*.014),(.008,.020,.010),'plastic',.0015))
        if not front: P(box((s*.0795,-.0075,0),(.017,.040,.027),'plastic',.0050,seg=3),cyl((s*.0885,-.013,0),(s*.094,-.013,0),.0085,'brass',20))
        else: P(box((s*.074,.001,0),(.010,.030,.022),'plastic',.0040,seg=3))
    if front: P(box((-.018,.0225,.0300),(.041,.021,.020),'dark',.0015),cyl((-.030,.033,.030),(-.030,.0405,.030),.0065,'gold',16),box((-.030,.0405,.0365),(.006,.003,.020),'metal',.0010))
    return join(name,parts)
axF=axle('axleF',True); axR=axle('axleR',False)
def knuckle():
    global parts; parts=[]; P(box((.0055,-.0065+.013,0),(.014,.041,.026),'plastic',.0055,seg=3),cyl((.011,0,0),(.0150,0,0),.0098,'brass',24,None,.0008),box((0,.022,.020),(.007,.005,.024),'dark',.0012),cyl((0,.0245,.030),(0,.0285,.030),.0030,'metal',12)); [P(cyl((.0120,.006+math.sin(a)*.0145,math.cos(a)*.0095),(.0138,.006+math.sin(a)*.0145,math.cos(a)*.0095),.0013,'metal',6)) for a in(.8,2.3,4,5.4)]; return join('knuckle',parts)
kn=knuckle()
# ---------------------------------------------------------------- wheel: x is outward
R0,W2=.0552,.0225
def tire():
    global parts; parts=[]; prof=[(-.0165,.0262),(-.0205,.0285),(-.0222,.0360),(-.0228,.0440),(-.0212,.0505),(-.0170,.0540),(-.0090,.0552),(0,.0555),(.0090,.0552),(.0170,.0540),(.0212,.0505),(.0228,.0440),(.0222,.0360),(.0205,.0285),(.0165,.0262)]; n=96
    vs=[(x,r*math.cos(a),r*math.sin(a)) for a in [i/n*2*math.pi for i in range(n)] for x,r in prof]; k=len(prof); fs=[(i*k+j,i*k+j+1,((i+1)%n)*k+j+1,((i+1)%n)*k+j) for i in range(n) for j in range(k-1)]; P(mesh('t',vs,fs,'rubber'))
    N=22
    def lug(a,pts,h0,h1,sk=0):  # pts: outline in (x, along), bent round the tire
        m=len(pts); vs=[]
        for h,sc in((h0,1.0),(h1-.0006,1.0),(h1,.86)):
            cx=sum(p[0] for p in pts)/m; cy=sum(p[1] for p in pts)/m
            for x,y in pts:
                x=cx+(x-cx)*sc; y=cy+(y-cy)*sc; r=h-.0021*(abs(x)/.0190)**3; t=a+y/.0575; vs.append((x,r*math.cos(t),r*math.sin(t)))
        return mesh('l',vs,[tuple(range(2*m,3*m))]+[(j*m+i,j*m+(i+1)%m,(j+1)*m+(i+1)%m,(j+1)*m+i) for j in(0,1) for i in range(m)],'rubber')
    for i in range(N):
        a=i/N*2*math.pi; q=2*math.pi/N
        for s,o in((1,0),(-1,.5)):
            t=a+o*q; f=lambda p:[(s*x,y) for x,y in p]
            P(lug(t,f([(.0012,-.0052),(.0088,-.0036),(.0098,.0016),(.0052,.0052),(.0010,.0036)]),.0540,.0596))
            P(lug(t+q*.5,f([(.0062,-.0020),(.0118,-.0046),(.0122,.0006),(.0082,.0034)]),.0540,.0594))
            P(lug(t+q*.18,f([(.0126,-.0046),(.0208,-.0050),(.0212,.0006),(.0136,.0014)]),.0520,.0598)); 
            # shoulder lugs run down the sidewall
            for d,w,dn in((.18,.0052,.0415),(.66,.0040,.0450)):
                t2=t+q*d; vs=[]; 
                for x,r in((.0196,.0582),(.0243,.0535),(.0252,.0470),(.0236,dn)):
                    for e in(-1,1): u=t2+e*w*.5/r-.0022/.0575*(1 if d<.5 else 0); vs.append((s*x,r*math.cos(u),r*math.sin(u)))
                for x,r in((.0190,.0530),(.0208,.0505),(.0220,.0460),(.0222,dn-.001)):
                    for e in(-1,1): u=t2+e*w*.5/r-.0022/.0575*(1 if d<.5 else 0); vs.append((s*x,r*math.cos(u),r*math.sin(u)))
                P(mesh('s',vs,[(0,1,3,2),(2,3,5,4),(4,5,7,6),(0,2,10,8),(2,4,12,10),(4,6,14,12),(1,9,11,3),(3,11,13,5),(5,13,15,7),(6,7,15,14),(0,8,9,1)],'rubber'))
    for r,x in((.0335,.0226),(.0400,.0232)): 
        for s in(1,-1): P(tube([(s*x,r*math.cos(i/64*2*math.pi),r*math.sin(i/64*2*math.pi)) for i in range(64)],.0004,'rubber',6,True))
    return join('tire',parts,32)
tr=tire()
def rim():
    global parts; parts=[]; prof=[(-.0170,.0268),(-.0170,.0225),(-.0140,.0212),(.0100,.0212),(.0135,.0222),(.0180,.0245),(.0196,.0262),(.0196,.0284),(.0172,.0284),(.0168,.0268)]; n=72; vs=[(x,r*math.cos(a),r*math.sin(a)) for a in [i/n*2*math.pi for i in range(n)] for x,r in prof]; k=len(prof); P(mesh('r',vs,[(i*k+j,i*k+j+1,((i+1)%n)*k+j+1,((i+1)%n)*k+j) for i in range(n) for j in range(k-1)],'metal'))
    for i in range(16): a=i/16*2*math.pi; P(cyl((.0194,.0273*math.cos(a),.0273*math.sin(a)),(.0208,.0273*math.cos(a),.0273*math.sin(a)),.0010,'dark',6))
    d=cyl((.0050,0,0),(.0090,0,0),.0222,'dark',48); cs=[]
    for i in range(6):
        a=(i+.5)/6*2*math.pi; c=cyl((0,.0142*math.cos(a),.0142*math.sin(a)),(.02,.0142*math.cos(a),.0142*math.sin(a)),.0046,'dark',18); cs.append(c)
    cut(d,cs); bevel(d,.0007,2); P(d)
    for i in range(6): a=i/6*2*math.pi; P(loft('sp',[[(.0088,r*math.cos(a+e/r),r*math.sin(a+e/r)) for e in(-w,w)]+[(.0088+h,r*math.cos(a+e/r),r*math.sin(a+e/r)) for e in(w*.6,-w*.6)] for r,w,h in((.0065,.0036,.0040),(.0140,.0028,.0030),(.0215,.0034,.0050))],'metal'))
    P(cyl((-.006,0,0),(.0135,0,0),.0075,'metal',28,None,.0008),cyl((.0135,0,0),(.0175,0,0),.0044,'gold',6,None,.0004)); return join('rim',parts,30)
rm=rim()
# parts the game stretches between moving points: along +z, one unit long
def unit():
    global parts; parts=[]; P(cyl((0,0,.0),(0,0,1),.0031,'metal',14)); a=join('rod',parts); parts=[]; P(cyl((0,0,0),(0,0,1),.0072,'gold',24)); b=join('damper',parts); parts=[]; P(cyl((0,0,0),(0,0,1),.0021,'metal',12)); c=join('shaft',parts)
    parts=[]; T=7.5; P(tube([(.0098*math.cos(i/16*2*math.pi),.0098*math.sin(i/16*2*math.pi),i/(16*T)) for i in range(int(16*T)+1)],.0012,'spring',6)); d=join('coil',parts); parts=[]
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14,ring_count=10,radius=.0048); g=C.object; g.data.materials.append(MAT['plastic']); P(g); e=join('ball',parts); parts=[]; P(cyl((0,0,0),(0,0,1),.0034,'plastic',14)); f=join('prop',parts); parts=[]; P(cyl((0,0,-.004),(0,0,.004),.0112,'plastic',24,None,.001)); h=join('seat',parts); return [a,b,c,d,e,f,h]
unit()
for o in bpy.data.objects: print(o.name,len(o.data.polygons),[round(v,3) for v in o.dimensions])
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('work/truck.blend'))
bpy.ops.export_scene.gltf(filepath='work/truck.glb',export_format='GLB',export_yup=True,export_texcoords=False,export_apply=True)
