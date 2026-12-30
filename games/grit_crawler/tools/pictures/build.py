import sys;import os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'lib.py')).read())
E_=float(sys.argv[1]);tag=sys.argv[2];S=clear();root,O=truck(Matrix.Translation((0,0,.0875)))
import collections
for o in O:
    g=o['g'];c=sum((Vector(v) for v in o.bound_box),Vector())/8;d=Vector((0,0,0))
    if g=='body0':d=Vector((0,0,.20)) if o['m'] in('paint','roof','glass','gap','white','amber','red','lamp','rope','can') or c.z>.03 else Vector((0,0,.09))
    elif g=='body1':d=Vector((0,0,0))
    elif g in('body2','body3'):d=Vector((0,.20,.10))
    elif g.startswith('wheel'):s=1 if c.x>0 else -1;f=-1 if c.y<0 else 1;d=Vector((s*(.17 if o['m']!='x' else 0),f*.05,-.03))
    elif g.startswith('axle') or g in('part3','part4'):d=Vector((0,(-1 if c.y<0 else 1)*.05,-.115))
    else:d=Vector(((1 if c.x>0 else -1)*.05,0,-.055)) if abs(c.x)>.02 else Vector((0,0,-.06))
    o.location=d*E_
cam((-1.55,-1.75,1.0),(0,0,.15),27)
world((1,1,1),.8);area((-1.2,-1.6,2.2),(0,0,.1),.7,55);area((1.8,1.2,1.4),(0,0,.1),.8,30)
render(f'x_{tag}.png',900,700,40);ids={}
def col(n):
    import colorsys
    if n not in ids:ids[n]=colorsys.hsv_to_rgb(len(ids)*.381966%1,.55+.4*(len(ids)%2),.35+.6*((len(ids)*7%5)/4))
    return ids[n]
flat(f'x_{tag}',900,700,col);json.dump(ids,open(D+f'x_{tag}.json','w'))
