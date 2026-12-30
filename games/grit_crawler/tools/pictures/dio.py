import sys;sys.argv=sys.argv[-2:];import os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'lib.py')).read())
which=sys.argv[-1];W=int(sys.argv[-2]);S=clear();random.seed(4)
moss=mat('moss',(.4,1.15,.4),.95,img='g1.png',nimg='g1_n.png',val=1.5);soil=mat('soil',(.4,.4,.4),.95,img='g2.png',nimg='g2_n.png',val=1.1);sand=mat('sand',(.4,.4,.4),.9,img='ss.png',nimg='ss_n.png',val=1.0);wood=mat('wood',(.5,.4,.3),.75,img='wood.png',nimg='wood_n.png');MT['r_b']=mat('rock_b',(.4,.4,.4),.9,img='b.png',nimg='b_n.png');MT['r_a']=mat('rock_a',(.4,.4,.4),.9,img='a.png',nimg='a_n.png')
Z=-.0875 # chassis height over the ground is .0875
def place(x,z,pitch=0,roll=0,yaw=0):return Matrix.Translation((x,0,z))@Matrix.Rotation(yaw,4,'Z')@Matrix.Rotation(-pitch,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z')@Matrix.Rotation(roll,4,'Y')
if which=='step':
    H=.155;sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
    slab(lambda x,y:H*sm(.035,.075,x+.02*fn(y,1,5,2))+.012*fn(x,y,4,1),.44,(moss,soil),base=-.075)
    for a in((.075,-.26,-.05,.30,'b0',.4),(.09,.22,-.05,.34,'b4',2.2),(.10,-.02,-.075,.27,'b3',1.2),(-.30,-.28,-.02,.13,'b1',1),(-.36,.2,-.02,.10,'b5',2),(.33,-.2,H-.02,.12,'b2',3),(.05,.40,-.03,.2,'b5',.3)):rock(a[4],a[:3],a[3],(0,0,a[5]))
    truck(place(-.045,.182,pitch=.56))
elif which=='seesaw':
    slab(lambda x,y:.010*fn(x,y,4,1)-.05*math.exp(-(x/.16)**2)*0,.44,(sand,sand),base=-.075)
    a=.21;L=.80;piv=.092;T=Matrix.Translation((0,0,piv))@Matrix.Rotation(-a,4,'Y')
    for i in(-1,0,1):box((L,.094,.022),T@Matrix.Translation((0,i*.098,0)),wood)
    for x in(-.30,.30):box((.04,.31,.018),T@Matrix.Translation((x,0,-.02)),wood)
    o=rock('b3',(0,.0,-.05),.40,(0,0,1.57));o.scale=(.40,.30,.36)
    for q in((.30,-.27,-.02,.16,'b1',1),(-.31,.25,-.02,.14,'b5',2),(.22,.31,-.02,.11,'b2',3),(-.12,-.34,-.02,.08,'b0',.3)):rock(q[4],q[:3],q[3],(0,0,q[5]))
    M=T@Matrix.Translation((-.05,0,.011+.0875))@Matrix.Rotation(math.pi/2,4,'Z');truck(M)
else:
    slab(lambda x,y:.09*max(0,abs(y)-.13)*3+.012*fn(x,y,4,1),.44,(moss,soil),base=-.075)
    V=[];F=[];n=96;prof=[];rib=.046;Rr=.205;LN=.50;c=int(LN/rib)
    for i in range(c):
        x0=-LN/2+i*LN/c;w=LN/c;prof+=[(Rr+.012,x0),(Rr+.012,x0+w*.28),(Rr+.034,x0+w*.42),(Rr+.034,x0+w*.82),(Rr+.012,x0+w*.96)]
    prof+=[(Rr+.012,LN/2),(Rr,LN/2),(Rr,-LN/2),(Rr+.012,-LN/2)]
    for r,x in prof:
        for j in range(n):t=j/n*2*math.pi;V.append((x-.06,r*math.cos(t),r*math.sin(t)+Rr-.02))
    for i in range(len(prof)-1):
        for j in range(n):F.append((i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j))
    me=bpy.data.meshes.new('pipe');me.from_pydata(V,[],F);me.materials.append(mat('pipe',(.03,.031,.034),.42));me.shade_smooth();me.set_sharp_from_angle(angle=.7);o=bpy.data.objects.new('pipe',me);S.collection.objects.link(o)
    for q in((.24,-.30,-.02,.15,'b1',1),(.10,.33,.03,.2,'b4',2),(-.05,-.36,.02,.22,'b0',3),(.36,.16,-.02,.08,'b5',.3)):rock(q[4],q[:3],q[3],(0,0,q[5]))
    truck(place(.14,.0875+.004))
if which=='pipe':cam((1.80,-.85,.55),(.02,0,.15),28)
elif which=='step':cam((-.55,-1.95,.62),(0,0,.12),28)
else:cam((-.35,-2.0,.55),(0,0,.11),28)
world((.75,.85,1),.55);area((-1.2,-1.6,2.2),(0,0,.1),.55,62,(1,.93,.82));area((1.8,1.2,1.4),(0,0,.1),.8,34,(.8,.9,1));area((1.6,-1.6,.6),(0,0,.1),1.4,9,(1,.9,.8))
render(f'd_{which}.png',W,W,24)
ids={};
def col(n):
    import colorsys
    if n not in ids:ids[n]=colorsys.hsv_to_rgb(len(ids)*.381966%1,.55+.4*(len(ids)%2),.35+.6*((len(ids)*7%5)/4))
    return ids[n]
flat(f'd_{which}',W,W,col);json.dump(ids,open(D+f'd_{which}.json','w'))
