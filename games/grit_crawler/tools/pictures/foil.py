# The Pure Grit trophy: the sticker (grit_t.webp) and where its foil shows (grit_m.webp)
import json,numpy as np
from sty import *
import scipy.ndimage as nd
art=linestyle('d_grit');px=20
# where the foil shows: all of it on the white edge and the rock, a little on the truck
I=np.asarray(Image.open('d_grit_id.png').convert('RGBA')).astype(float)/255;ids=json.load(open('d_grit.json'));N=list(ids);C=np.array([ids[n] for n in N]);d=((I[...,None,:3]-C)**2).sum(-1);lab=d.argmin(-1);tr=np.array([n.startswith('t_') for n in N])[lab]&(I[...,3]>.5);tr=nd.binary_closing(tr,iterations=4)
im=np.asarray(art);keep=Image.fromarray((np.dstack([np.zeros_like(im[...,:3]),im[...,3]])).astype('uint8'))
S=sticker(art,px,shadow=False)
# same framing for the mask: paint the truck red in a copy, then cut the sticker the same way
c=im.copy();c[tr]=[255,0,0,255];c[~tr,:3]=[0,255,0];T=np.asarray(sticker(Image.fromarray(c),px,shadow=False,col=(0,0,255))).astype(float)/255
a=T[...,3];t=T[...,0]*a;m=a*(1-.78*nd.gaussian_filter(t,1.2));M=Image.fromarray(np.dstack([np.full(m.shape,255)]*3+[(m*255)]).astype('uint8'))
k=560/max(S.size);z=(round(S.width*k),round(S.height*k));S=S.resize(z,Image.LANCZOS);M=M.resize(z,Image.LANCZOS);S.save('grit_t.webp',quality=90,method=6);M.save('grit_m.webp',quality=80,method=6);S.save('grit_t.png');print(z,tr.mean())
