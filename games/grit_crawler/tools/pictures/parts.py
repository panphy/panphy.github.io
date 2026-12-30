import sys;import os;HERE=os.path.dirname(os.path.abspath(__file__));exec(open(os.path.join(HERE,'lib.py')).read())
from bpy_extras.object_utils import world_to_camera_view as w2c
W,H=1000,860;S=clear();root,O=truck(Matrix.Translation((0,0,.0875)))
def grp(o):
    g=o['g'];c=sum((Vector(v) for v in o.bound_box),Vector())/8
    if g=='body0':return 'body'
    if g=='body1':return 'frame'
    if g in('body2','body3'):return 'spare'
    if g.startswith('wheel'):return 'w'+('f' if c.y<0 else 'r')+('n' if c.x<0 else 'f')
    if g.startswith('axle') or g in('part3','part4'):return 'axf' if c.y<0 else 'axr'
    return 'links'
c=cam((-1.55*2,-1.75*2,1.0*2+.15),(0,0,.125),30);c.data.type='ORTHO';c.data.ortho_scale=.80
world((1,1,1),.8);area((-1.2,-1.6,2.2),(0,0,.1),.7,55);area((1.8,1.2,1.4),(0,0,.1),.8,30)
G={}
for o in O:G.setdefault(grp(o),[]).append(o)
print({k:len(v) for k,v in G.items()});ids={}
def col(n):
    import colorsys
    if n not in ids:ids[n]=colorsys.hsv_to_rgb(len(ids)*.381966%1,.55+.4*(len(ids)%2),.35+.6*((len(ids)*7%5)/4))
    return ids[n]
bpy.context.view_layer.update();S.render.resolution_x=W;S.render.resolution_y=H
def pr(v):q=w2c(S,c,Vector(v));return (q.x*W,(1-q.y)*H)
o0=pr((0,0,0));json.dump({a:[pr(v)[0]-o0[0],pr(v)[1]-o0[1]] for a,v in(('x',(1,0,0)),('y',(0,1,0)),('z',(0,0,1)))},open(D+'axes.json','w'))
for k in [*G,'all']:
    for g,L in G.items():
        for o in L:o.hide_render=not(k=='all' or g==k)
    render(f'k_{k}.png',W,H,24);flat(f'k_{k}',W,H,col)
    json.dump(ids,open(D+f'k_{k}.json','w'))
