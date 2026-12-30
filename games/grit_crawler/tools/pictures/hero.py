import sys;import os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'lib.py')).read())
S=clear();random.seed(9)
def g(n,i,v,no):return mat(n,(.4,.4,.4),.93,img=i,nimg=no,val=v)
A,B_,C=g('moss','g1.png',1.5,'g1_n.png'),g('sand','ss.png',1.0,'ss_n.png'),mat('snow',(.86,.90,.95),.6)
soil=g('soil','g2.png',1.0,'g2_n.png');sd=g('sand2','ss.png',.8,'ss_n.png');sn=mat('snow2',(.70,.78,.88),.6)
MT['r_b']=mat('rock_b',(.4,.4,.4),.9,img='b.png',nimg='b_n.png');MT['r_a']=mat('rock_a',(.4,.4,.4),.9,img='a.png',nimg='a_n.png')
sm=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
def h(x,y):
    j=.03*fn(y,3,5,2);z=.012*fn(x,y,3,1);z+=.10*sm(-1.0,-.86,x+j)-.05*sm(-.62,-.5,x);z+=.115*sm(-.13+j,-.07+j,x)+.12*sm(.30+j,.36+j,x)-.02;z+=.03*fn(x,y,1.3,7)*sm(-1.3,-1,x);z+=.10*sm(.78,1.02,x)+.13*sm(1.05,1.35,x)+.02*fn(x*2,y,2,3);return z
o=slab(h,1,(A,soil),n=230,base=-.17,rx=1.62,ry=.46,shape='sq')
for m in(B_,C,sd,sn):o.data.materials.append(m)
for p in o.data.polygons:
    x=p.center.x+.05*fn(p.center.x,p.center.y,7,3);k=0 if x<-.40 else 1 if x<.74 else 2;side=p.material_index;p.material_index=[(0,2,3),(1,4,5)][side][k]
for q in((-1.36,-.22,.0,.26,'b4',.4),(-1.12,.25,.02,.42,'b3',1.2),(-.93,-.30,.0,.30,'b0',2),(-.74,.30,.05,.34,'b2',.2),(-.60,-.34,.02,.16,'b5',2),(-1.42,.2,-.02,.2,'b1',1),(-.30,.33,.0,.40,'n1',1.4),(-.02,-.33,.05,.22,'n4',2),(.28,.35,.07,.44,'n2',.5),(.56,-.31,.18,.2,'n1',2.5),(.72,.28,.18,.36,'n0',.3),(1.02,-.28,.22,.24,'b3',.8),(1.28,.22,.30,.46,'b4',1.7),(1.46,-.18,.36,.22,'b0',.4),(-.22,-.38,.0,.12,'n0',2)):rock(q[4],q[:3],q[3],(0,0,q[5]))
xa,xb=-.225,.085;r=.0595
def rest(x):return max(h(x+d,0)+math.sqrt(max(0,r*r-d*d)) for d in[i*r/8 for i in range(-8,9)])
za,zb=rest(xa),rest(xb);p=math.atan2(zb-za,xb-xa);cx,cz=(xa+xb)/2,(za+zb)/2;M=Matrix.Translation((cx-.028*math.sin(p),0,cz+.030*math.cos(p)))@Matrix.Rotation(-p,4,'Y')@Matrix.Rotation(math.pi/2,4,'Z');M=Matrix.Translation((0,-.06,0))@M;truck(M)
cam((-.25,-4.6,1.2),(-.02,0,.20),42,dof=4.35,fst=.35)
world((.80,.88,1),.6);area((-2.4,-2.4,3),(0,0,.1),.8,210,(1,.90,.76));area((3,1.6,1.8),(0,0,.1),1.2,110,(.75,.86,1))
render('hero.png',1600,720,48);ids={}
def col(n):
    import colorsys
    if n not in ids:ids[n]=colorsys.hsv_to_rgb(len(ids)*.381966%1,.55+.4*(len(ids)%2),.35+.6*((len(ids)*7%5)/4))
    return ids[n]
flat('hero',1600,720,col);json.dump(ids,open(D+'hero.json','w'))
