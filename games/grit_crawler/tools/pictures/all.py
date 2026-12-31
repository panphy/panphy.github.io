import sys;import os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'lib.py')).read())
WH=sys.argv[1].split(',');W=int(sys.argv[2])
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
R=.0595;bx=lambda v,a,b,e:sm(a-e,a,v)*sm(b+e,b,v)
def go(k):
    global MT;MT.clear();S=clear();random.seed(hash(k)%999 if 0 else len(k)*7+ord(k[0]))
    G=dict(w=(mat('moss',(.3,.4,.1),.95,img='g1.png',nimg='g1_n.png',val=1.5),mat('soil',(.3,.2,.1),.95,img='g2.png',nimg='g2_n.png')),c=(mat('sand',(.8,.5,.3),.9,img='ss.png',nimg='ss_n.png',val=1),mat('sand2',(.6,.3,.2),.9,img='ss.png',nimg='ss_n.png',val=.8)),s=(mat('snow',(.86,.9,.95),.6),mat('snow2',(.6,.7,.8),.6)))
    wood=mat('wood',(.5,.35,.2),.75,img='wood.png',nimg='wood_n.png');log=mat('log',(.35,.22,.12),.85,bump=.7,scale=20);cut=mat('cut',(.7,.5,.3),.8);stone=mat('slabst',(.45,.45,.43),.9,bump=.6,scale=14);tire=mat('tyre',(.05,.05,.055),.85);mud=mat('mud',(.12,.07,.035),.25);ice=mat('ice',(.55,.75,.85),.08)
    for n,f in(('b','b'),('a','a'),('n1','n1'),('n2','n2')):MT['r_'+n]=mat('rock_'+n,(.4,.4,.4),.9,img=f+'.png',nimg=None)
    def ground(h,b,**q):m=G[b];return slab(h,.44,(m[0],m[1],q.pop('pm',mud)),base=q.pop('base',-.075),**q)
    def rk(*L):
        for n,x,y,z,s,a in L:rock(n,(x,y,z),s,(0,0,a))
    def rest(H,x,y):return max(H(x+d,y)+math.sqrt(max(0,R*R-d*d)) for d in[i*R/8 for i in range(-8,9)])
    def sit(H,x,yaw=0,sink=0,steer=0,tw=None,lift=0):
        c,s=math.cos(yaw),math.sin(yaw);P={}
        for f in(1,-1):
            for l in(1,-1):lx=f*.162;ly=l*.103;P[f,l]=rest(H,x+lx*c-ly*s,lx*s+ly*c)
        zf=(P[1,1]+P[1,-1])/2;zb=(P[-1,1]+P[-1,-1])/2;p=math.asin(max(-.9,min(.9,(zf-zb)/.324)));rf=math.atan2(P[1,1]-P[1,-1],.206);rb=math.atan2(P[-1,1]-P[-1,-1],.206);ro=(rf+rb)/2;t=(rf-rb)/2 if tw is None else tw
        z=(zf+zb)/2+.0285*math.cos(p)-sink+lift
        M=Matrix.Translation((x-.028*math.sin(p),0,z))@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(-p,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(ro,4,'Y');truck(M,twist=t,steer=steer)
    def cyl(x,z,r,L,m,ang=0,y=0):
        bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=L,location=(x,y,z),rotation=(math.pi/2,0,ang));o=bpy.context.object;o.data.materials.append(m);o.data.materials.append(cut)
        for p in o.data.polygons:p.material_index=1 if len(p.vertices)>8 else 0
        o.data.shade_smooth();o.data.set_sharp_from_angle(angle=.6)
        for r2 in(.72,.42):
            bpy.ops.mesh.primitive_torus_add(major_radius=r*r2,minor_radius=.0022,location=(x+math.sin(ang)*L/2,y-math.cos(ang)*L/2-.001,z),rotation=(math.pi/2,0,ang));bpy.context.object.data.materials.append(m)
    def bump(x0,z0,r):return lambda x,y:z0+math.sqrt(max(0,r*r-(x-x0)**2)) if abs(x-x0)<r else -9
    nz=lambda x,y:.010*fn(x,y,4,1);V='side'
    if k=='logs':
        ground(nz,'w');LG=[(.25,.040,.050,.62,.42),(.05,.050,.058,.66,-.46),(-.17,.038,.050,.62,.50),(-.33,.046,.052,.44,-.34)]
        for x,z,r,l,a in LG:cyl(x,z,r,l,log,a)
        H=lambda x,y:max(nz(x,y),*(bump(x0-math.tan(a)*y,z,r)(x,y) for x0,z,r,l,a in LG));sit(H,-.02);rk(('b1',.36,-.30,-.02,.11,1),('b5',-.10,.36,-.02,.12,2))
    elif k=='garden':
        ground(nz,'w');L=[]
        random.seed(12)
        for i in range(24):
            a=random.random()*6.28;d=.40*math.sqrt(random.random());L.append((d*math.cos(a),d*math.sin(a),.12+random.random()*.09))
        for x,y,s in L:rock(random.choice(['b0','b1','b5','b2']),(x,y,-.025),s,(0,0,random.random()*6.28))
        H=lambda x,y:max(nz(x,y),max((-.03+.42*s*max(0,1-(((x-a)**2+(y-b)**2)/(.45*s)**2)**2) for a,b,s in L)));sit(H,0)
    elif k=='roller':
        ground(nz,'c');cyl(.20,.095,.105,.56,log,.05);H=lambda x,y:max(nz(x,y),bump(.20,.095,.105)(x,y));sit(H,-.05);rk(('n1',-.30,.28,-.02,.15,1),('n1',.02,-.36,-.02,.09,2))
    elif k=='ditch':
        h=lambda x,y:nz(x,y)-.13*sm(.085,.030,abs(y+.012*math.sin(x*9)));ground(h,'c',base=-.17);sit(lambda x,y:nz(x,y),.05);V='head';rk(('n1',.30,.30,-.02,.13,1),('n1',.28,-.33,-.02,.10,2))
    elif k=='ledge':
        A=.155;h=lambda x,y:A*sm(.035,.075,x+.02*fn(y,1,5,2))+.012*fn(x,y,4,1);ground(h,'w');rk(('b0',.075,-.26,-.05,.30,.4),('b4',.09,.22,-.05,.34,2.2),('b3',.10,-.02,-.075,.27,1.2),('b1',-.30,-.28,-.02,.13,1),('b2',.33,-.2,A-.02,.12,3));truck(Matrix.Translation((-.045,0,.182))@Matrix.Rotation(-.56,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'))
    elif k=='sidehill':
        h=lambda x,y:.20+.50*y+nz(x,y);ground(h,'w',base=-.09);sit(h,.03,tw=0);V='front';rk(('b1',-.26,.26,.30,.16,1),('b5',.33,-.12,.12,.10,2))
    elif k=='spine':
        h=lambda x,y:.20*sm(.21,.135,abs(y+.02*math.sin(x*7)))+nz(x,y);ground(h,'c');sit(lambda x,y:.20+nz(x,y),.05,tw=0);V='head';rk(('n1',.18,.33,-.02,.15,1),('n1',.24,-.32,-.02,.12,2))
    elif k=='scree':
        h=lambda x,y:.30*(x+.3)*.55+nz(x,y);ground(h,'s');L=[];random.seed(5)
        for i in range(34):
            a=random.random()*6.28;d=.39*math.sqrt(random.random());x,y=d*math.cos(a),d*math.sin(a);s=.10+random.random()*.07;rock(random.choice(['b0','b1','b5','b3']),(x,y,h(x,y)-.01),s,(random.random(),random.random(),random.random()*6));L.append((x,y,s))
        H=lambda x,y:h(x,y)+max([0]+[.38*s*max(0,1-(((x-a)**2+(y-b)**2)/(.45*s)**2)**2) for a,b,s in L]);sit(H,0)
    elif k=='dome':
        h=lambda x,y:.27*sm(-.26,.32,x)*(1-.25*sm(.2,.5,abs(y)))+.35*nz(x,y);ground(h,'c');sit(h,.03,tw=0);rk(('n1',-.33,-.22,-.02,.13,1),('n1',-.30,.27,-.02,.15,2))
    elif k=='bog0':
        pl=lambda x,y:math.hypot(x/1.15,y)+.03*fn(x,y,5,3)<.33;h=lambda x,y:-.012+.004*math.sin(math.hypot(x-.1,y)*90)*0 if pl(x,y) else nz(x,y)+.012;ground(h,'w',pool=pl,pm=mud);sit(lambda x,y:-.012,0,sink=.036,tw=0,yaw=.12);rk(('b1',.34,-.20,-.01,.13,1),('b0',-.35,.18,-.01,.16,2))
        for x,y,s in((.23,-.17,.05),(.27,-.12,.032),(-.10,-.19,.04),(-.05,-.23,.026)):bpy.ops.mesh.primitive_uv_sphere_add(radius=s,location=(x,y,-.02),scale=(1,1,.55));bpy.context.object.data.materials.append(mud);bpy.context.object.data.shade_smooth()
    elif k=='bog1':
        h=lambda x,y:.020*abs(math.sin(x*17+y*7+.8*fn(x,y,3,2)))+.05*fn(x,y,2,4);ground(h,'c');sit(lambda x,y:.02+.05*fn(x,y,2,4),0,sink=.022,tw=0,yaw=.1);rk(('n1',.32,.20,-.02,.16,1),)
    elif k=='bog2':
        pl=lambda x,y:math.hypot(x/1.12,y)+.025*fn(x,y,5,3)<.35;h=lambda x,y:-.008 if pl(x,y) else nz(x,y)+.02;ground(h,'s',pool=pl,pm=ice);sit(lambda x,y:-.008,0,yaw=.62,tw=0,steer=-.5)
        cr=mat('crack',(.95,.98,1),.5)
        for a,b in(((-.25,-.18),(-.12,-.24)),((-.12,-.24),(.02,-.21)),((-.12,-.24),(-.08,-.30)),((.02,-.21),(.12,-.27)),((.24,-.05),(.31,.05))):
            d=Vector((*b,0))-Vector((*a,0));box((d.length,.007,.002),Matrix.Translation(((a[0]+b[0])/2,(a[1]+b[1])/2,-.0065))@Matrix.Rotation(math.atan2(d.y,d.x),4,'Z'),cr,.0005)
        rk(('b3',-.36,.10,-.01,.15,1),('b1',.36,-.12,-.0,.10,2))
    elif k=='slabs':
        ground(nz,'c');A=.21
        for x,s in((-.19,1),(.19,-1)):box((.36,.44,.045),Matrix.Translation((x,0,.075))@Matrix.Rotation(-s*A,4,'Y'),stone,.008);rock('n1',(x,0,-.02),.17,(0,0,1))
        H=lambda x,y:.1+(math.tan(A)*(x+.19) if x<0 else -math.tan(A)*(x-.19)) if abs(abs(x)-.19)<.19 else nz(x,y);sit(H,-.02,tw=0);rk(('n1',.02,-.36,-.02,.10,2),)
    elif k=='sleepers':
        T=.42;h=lambda x,y:T*(max(-.40,min(.40,x))+.40)+.4*nz(x,y);ground(h,'w');LG=[(-.33,.10),(-.19,-.13),(-.05,.12),(.09,-.10),(.23,.13),(.37,-.08)]
        for x,a in LG:box((.062,.56,.060),Matrix.Translation((x,0,h(x,0)+.004))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(-.22,4,'Y'),wood,.005)
        H=lambda x,y:max(h(x,y),*(h(a,0)+.036 if abs(x-a+math.tan(t)*y)<.032 else -9 for a,t in LG));sit(H,.03);rk(('b1',-.36,-.34,-.01,.11,1),)
    elif k=='twister':
        h=lambda x,y:.075*math.cos((x)/.162*math.pi/2+0)*0+.062*(1+math.sin(x*9.7)*(1 if y>0 else -1)*sm(0,.07,abs(y)))+.5*nz(x,y);ground(h,'s');sit(h,0)
    elif k=='planks':
        h=lambda x,y:nz(x,y)-.17*bx(x,-.10,.20,.05);ground(h,'c',base=-.25)
        for s in(-1,1):box((.66,.095,.024),Matrix.Translation((.04,s*.104,.016)),wood)
        sit(lambda x,y:.028,.05,tw=0);V='front34'
    elif k=='squeeze':
        ground(nz,'w');rk(('b4',.03,.265,-.03,.40,.6),('a3',.02,-.265,-.03,.30,2.2),('b1',.32,.22,-.02,.12,1));sit(nz,.04,tw=0);V='front'
    elif k=='tippy':
        ground(nz,'s');T=Matrix.Translation((.02,0,.115))@Matrix.Rotation(.24,4,'X')
        for i in range(4):box((.76,.098,.022),T@Matrix.Translation((0,(i-1.5)*.101,0)),wood)
        for x in(-.26,.28):box((.045,.42,.02),T@Matrix.Translation((x,0,-.021)),wood)
        cyl(-.0,.045,.055,.05,log) if 0 else None;rock('b3',(.02,0,-.04),.34,(0,0,0));truck(T@Matrix.Translation((.03,0,.011+.0875))@Matrix.Rotation(math.pi/2,4,'Z'));V='front34'
    elif k=='drop':
        h=lambda x,y:.235*sm(.045,-.02,x+.02*fn(y,1,5,2))+nz(x,y);ground(h,'c');truck(Matrix.Translation((.050,0,.212))@Matrix.Rotation(.80,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'));rk(('n1',.33,-.18,-.02,.14,1),('n1',.10,.33,-.02,.18,2))
    elif k=='tires':
        ground(nz,'w');Q=[(-.19,-.16),(-.02,-.22),(.17,-.15),(-.10,.03),(.12,.04),(.28,.10),(-.24,.18),(.02,.25),(.22,.27)]
        for x,y in Q:
            for m,(a,b,z) in((tire,(.082,.036,.034)),):bpy.ops.mesh.primitive_torus_add(major_radius=a,minor_radius=b,major_segments=48,location=(x,y,z),rotation=(random.random()*.12,random.random()*.12,0));o=bpy.context.object;o.data.materials.append(m);o.data.shade_smooth()
        H=lambda x,y:max([nz(x,y)]+[.034+math.sqrt(max(0,.036**2-(math.hypot(x-a,y-b)-.082)**2)) for a,b in Q if abs(math.hypot(x-a,y-b)-.082)<.036]);sit(H,.0)
    elif k=='boulder':
        ground(nz,'c');o=rock('n2',(0,0,-.05),.62,(0,0,.4));o.scale=(.74,.62,.36);sit(lambda x,y:.192-.10*x,0,tw=.10,yaw=.1);rk(('n1',.34,-.22,-.02,.12,1),('n1',-.36,.05,-.02,.12,2))
    elif k=='broken':
        h=lambda x,y:nz(x,y)-.17*bx(x,-.24,.24,.05);ground(h,'w',base=-.25)
        for i,(x,l,z,t) in enumerate(((-.31,.16,.012,0),(-.125,.13,.020,.05),(.045,.11,.010,-.04),(.20,.12,.024,.06),(.345,.11,.012,0))):
            for j in range(3):box((l-random.random()*.02,.115,.022),Matrix.Translation((x,(j-1)*.12,z))@Matrix.Rotation(t,4,'Y'),wood)
            if 0<i<4:
                for y in(-.15,.15):box((.032,.032,.22),Matrix.Translation((x,y,-.105)),wood)
        sit(lambda x,y:.026,-.03,tw=0,lift=.003)
    elif k=='hairpin':
        h=lambda x,y:.21*sm(.185,.125,abs(y-.115*math.sin(x*8.5+.25)))+nz(x,y);ground(h,'c');sit(lambda x,y:.21+nz(x,y),.03,yaw=.52,steer=-.35,tw=0);V='head';rk(('n1',.26,-.31,-.02,.12,1),('n1',-.20,.33,-.02,.11,2))
    elif k=='notch':
        h=lambda x,y:.13*sm(-.34,.30,x)+min(.23,max(0,abs(y+.012*math.sin(x*7))-.018)*1.05)+.035*sm(.10,.02,abs(x-.16*(1 if y>0 else -1)))*sm(.03,.09,abs(y))+.6*nz(x,y);ground(h,'s');sit(h,.03);V='head'
    elif k=='stumps':
        h=lambda x,y:nz(x,y)-.13*bx(x,-.30,.30,.03)*bx(y,-.27,.27,.03);ground(h,'w',base=-.22);ST=[(-.27,-.11,.030),(-.20,.115,.0),(.02,-.12,-.010),(.09,.11,.045),(.29,-.10,.020)]
        for x,y,t in ST:
            bpy.ops.mesh.primitive_cylinder_add(vertices=44,radius=.122,depth=.20,location=(x,y,t-.10));o=bpy.context.object;o.data.materials.append(log);o.data.materials.append(cut)
            for p in o.data.polygons:p.material_index=1 if len(p.vertices)>8 else 0
            o.data.shade_smooth();o.data.set_sharp_from_angle(angle=.6)
            for r2 in(.76,.48,.22):bpy.ops.mesh.primitive_torus_add(major_radius=.122*r2,minor_radius=.0022,location=(x,y,t+.0008));bpy.context.object.data.materials.append(log)
        sit(lambda x,y:max([nz(x,y)-.13]+[t for a,b,t in ST if math.hypot(x-a,y-b)<.122]),-.02)
    elif k=='twist':
        h=lambda x,y:nz(x,y)-.17*bx(x,-.22,.22,.05);ground(h,'c',base=-.25);A=lambda x:.30*math.sin(x*4.6)
        for i in range(10):x=-.36+i*.08;box((.070,.44,.022),Matrix.Translation((x,0,.045))@Matrix.Rotation(A(x),4,'X'),wood,.002)
        for x in(-.12,.12):
            for y in(-.14,.14):box((.030,.030,.22),Matrix.Translation((x,y,-.085)),wood)
        sit(lambda x,y:.058+math.tan(A(x))*y,0)
    elif k=='crate':
        ground(nz,'w');CR=[(-.17,.02,.085,.05),(.05,-.025,.165,-.06),(.27,.02,.245,.04)]
        for x,y,t,a in CR:
            M9=Matrix.Translation((x,y,t/2-.01))@Matrix.Rotation(a,4,'Z');box((.205,.44,t),M9,wood,.002)
            for sx in(-1,1):
                for e in(-1,1):box((.026,.030,t+.010),M9@Matrix.Translation((sx*.094,e*.208,.002)),wood,.002)
                box((.018,.45,.024),M9@Matrix.Translation((sx*.100,0,t/2-.006)),wood,.002)
        sit(lambda x,y:max([nz(x,y)]+[t-.006 for a,b,t,r in CR if abs(x-a)<.103]),.02,tw=0);rk(('b1',-.33,.27,-.02,.10,1),)
    elif k=='shelf':
        h=lambda x,y:.17*sm(-.135,-.115,y+.01*fn(x,1,6,2))+.24*sm(.15,.19,y+.012*fn(x,2,6,5))+nz(x,y);ground(h,'s');sit(lambda x,y:.17+nz(x,y),.05,tw=0);V='front';rk(('b1',.25,-.30,-.02,.13,1),('b0',-.1,.32,.39,.14,2))
    elif k=='swing':
        h=lambda x,y:nz(x,y)-.19*bx(x,-.20,.20,.06);ground(h,'w',base=-.26);A=.16;L9=.40;T=Matrix.Translation((0,0,L9+.02))@Matrix.Rotation(A,4,'X')@Matrix.Translation((0,0,-L9))
        for i in range(9):box((.078,.36,.022),T@Matrix.Translation((-.34+i*.085,0,0)),wood,.002)
        for s in(-1,1):box((.76,.022,.034),T@Matrix.Translation((0,s*.175,.024)),wood,.002)
        rp=log
        for e in(-1,1):
            for s in(-1,1):
                box((.036,.036,.56),Matrix.Translation((e*.405,s*.235,.215)),wood,.004)
                a=T@Vector((e*.36,s*.175,.03));b=Vector((e*.405,0,L9+.05));d=b-a;box((.011,.011,d.length),Matrix.Translation((a+b)/2)@d.to_track_quat('Z','Y').to_matrix().to_4x4(),rp,.0005)
            box((.040,.56,.036),Matrix.Translation((e*.405,0,L9+.065)),wood,.004)
        truck(T@Matrix.Translation((.0,0,.011+.0875))@Matrix.Rotation(math.pi/2,4,'Z'));V='front34'
    elif k=='spin':
        h=lambda x,y:nz(x,y)-.06*bx(x,-.26,.26,.03);ground(h,'c')
        for i in range(6):cyl(-.225+i*.090,.012,.042,.50,log)
        for s in(-1,1):box((.60,.032,.085),Matrix.Translation((0,s*.275,.010)),wood,.004)
        sit(lambda x,y:max([nz(x,y)]+[bump(-.225+i*.09,.012,.042)(x,y) for i in range(6)]),-.02,tw=0);rk(('n1',.34,-.20,-.02,.10,1),)
    elif k=='turn':
        ground(nz,'s');bpy.ops.mesh.primitive_cylinder_add(vertices=72,radius=.375,depth=.036,location=(0,0,.030));o=bpy.context.object;o.data.materials.append(wood)
        for i in range(-4,5):box((2*math.sqrt(.372**2-(i*.080)**2),.0045,.002),Matrix.Rotation(.5,4,'Z')@Matrix.Translation((0,i*.080,.0488)),mat('gapl',(.05,.03,.02),.9),.0002)
        rock('b1',(.0,.0,.03),.13,(0,0,1));sit(lambda x,y:.048,.0,yaw=.62,tw=0,lift=.02,steer=.4);rk(('b0',-.37,-.22,-.02,.15,1),('b5',.36,.24,-.02,.17,2))
    elif k=='keys':
        ground(nz,'w');A=.24
        for i in range(8):s=1 if i%2 else -1;box((.074,.50,.026),Matrix.Translation((-.32+i*.092,0,.085))@Matrix.Rotation(s*A,4,'X'),wood,.004)
        H=lambda x,y:max(nz(x,y),.098+(abs(y)*.18) if abs(x)<.36 else 0);sit(H,.02,tw=.16);V='front34'
    elif k=='twosaw':
        ground(nz,'c');A=.30
        for x,s in((-.20,1),(.215,-1)):
            box((.40,.40,.024),Matrix.Translation((x,0,.075))@Matrix.Rotation(s*A,4,'Y'),wood,.004);cyl(x,.030,.034,.44,log)
        H=lambda x,y:max(nz(x,y),.088-math.tan(A)*(x+.20) if abs(x+.20)<.19 else 0,.088+math.tan(A)*(x-.215) if abs(x-.215)<.19 else 0);truck(Matrix.Translation((-.205,0,.175))@Matrix.Rotation(A,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z'));rk(('n1',.02,-.34,-.02,.12,2),)
    elif k=='drum':
        ground(nz,'w')
        for x,a in((.13,.10),(-.27,-.12)):
            M=Matrix.Translation((x,0,.108))@Matrix.Rotation(a,4,'Z')@Matrix.Rotation(math.pi/2,4,'X')
            for z,r,d,m in((0,.062,.36,wood),(.165,.108,.026,wood),(-.165,.108,.026,wood),(.182,.020,.012,cut),(-.182,.020,.012,cut)):
                bpy.ops.mesh.primitive_cylinder_add(vertices=48,radius=r,depth=d,location=(0,0,0));o=bpy.context.object;o.matrix_world=M@Matrix.Translation((0,0,z));o.data.materials.append(m);o.data.shade_smooth();o.data.set_sharp_from_angle(angle=.6)
        H=lambda x,y:max(nz(x,y),bump(.13,.108,.108)(x,y),bump(-.27,.108,.108)(x,y));sit(H,-.07,tw=0);rk(('b1',.36,-.24,-.02,.11,1),)
    elif k in('ford','raft'):
        water=ice;w8=.235 if k=='ford' else .27;pl=lambda x,y:abs(x+.03*math.sin(y*6))<w8;h=lambda x,y:-.050 if pl(x,y) else nz(x,y)+.015*0;ground(h,'w',pool=pl,pm=water,base=-.12)
        if k=='ford':
            L=[(-.17,-.10,.15),(.02,-.15,.18),(.17,-.09,.14),(-.08,.10,.17),(.13,.12,.16),(-.16,.22,.12),(.04,.25,.14),(-.05,-.30,.13),(.15,-.28,.11)]
            for i,(x,y,s) in enumerate(L):rock(['b0','b1','b5','b2'][i%4],(x,y,-.055),s,(0,0,i*1.7))
            sit(lambda x,y:max(h(x,y),max(-.055+.42*s*max(0,1-(((x-a)**2+(y-b)**2)/(.45*s)**2)**2) for a,b,s in L)),.03)
        else:
            T=Matrix.Translation((0,0,.012))@Matrix.Rotation(-.10,4,'X')
            for i in range(8):box((.056,.36,.022),T@Matrix.Translation((-.213+i*.061,0,.012)),wood,.002)
            for s in(-1,1):
                cyl(0,-.028,.040,.46,log) if 0 else None;M=T@Matrix.Translation((0,s*.125,-.032))@Matrix.Rotation(math.pi/2,4,'Y');bpy.ops.mesh.primitive_cylinder_add(vertices=32,radius=.040,depth=.47);o=bpy.context.object;o.matrix_world=M;o.data.materials.append(log);o.data.shade_smooth();o.data.set_sharp_from_angle(angle=.6)
            for x in(-.33,.33):
                for s in(-1,1):box((.030,.030,.15),Matrix.Translation((x,s*.23,.05)),wood,.003)
            truck(T@Matrix.Translation((0,0,.023+.0875))@Matrix.Rotation(math.pi/2,4,'Z'))
        V='front34'
    elif k in('seesaw','pipe'):return False
    if k=='broken':cam((-.50,-1.95,.62),(0,0,.045),29)
    elif V=='side':cam((-.50,-1.95,.62),(0,0,.10),28)
    elif V=='head':cam((1.95,-.42,.62),(.02,0,.10),28)
    elif V=='front':cam((1.85,-.72,.58),(.02,0,.10),28)
    else:cam((1.55,-1.25,.66),(.02,0,.05),28)
    world((.75,.85,1),.55);area((-1.2,-1.6,2.2),(0,0,.1),.5,62);area((1.8,-.6,1.4),(0,0,.1),.8,26)
    if V!='side':area((1.5,-1.7,2.0),(0,0,.1),.5,40)
    render(f'd_{k}.png',W,W,24);ids={}
    def col(n):
        import colorsys
        if n not in ids:ids[n]=colorsys.hsv_to_rgb(len(ids)*.381966%1,.55+.4*(len(ids)%2),.35+.6*((len(ids)*7%5)/4))
        return ids[n]
    flat(f'd_{k}',W,W,col);json.dump(ids,open(D+f'd_{k}.json','w'))
for k in WH:
    try:go(k)
    except Exception as e:
        import traceback;print('FAIL',k,e);traceback.print_exc()
