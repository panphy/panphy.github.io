import numpy as np,json,sys
from PIL import Image,ImageFilter
from scipy import ndimage as nd
def rd(f):return np.asarray(Image.open(f).convert('RGBA')).astype(float)/255
BASE=dict(paint='#ea6a1e',roof='#f6ecd2',rubber='#26282b',glass='#24434a',plastic='#2f3235',metal='#c9ccc6',dark='#555b5e',gap='#1a1c1e',lamp='#fff3c4',red='#c8321e',amber='#f2a51d',brass='#d9a441',gold='#e0a93c',rope='#c33a26',can='#5f7a45',white='#fbf6e6',spring='#c8321e',moss='#7f9a3d',soil='#7a5238',sand='#e2985c',sand2='#c4703f',snow='#f4f7f5',snow2='#b9d0da',rock_a='#8d9490',rock_b='#8d9490',rock_n1='#bf6a40',rock_n2='#bf6a40',rock_n4='#bf6a40',rock_n0='#bf6a40',wood='#a9713f',pipe='#33383d')
hx=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255
def masks(k):
    I=rd(k+'_id.png');ids=json.load(open(k+'.json'));names=list(ids);C=np.array([ids[n] for n in names]);A=I[...,3]
    C2=np.where(C<=.0031308,C*12.92,1.055*np.clip(C,0,1)**(1/2.4)-.055);best=None
    for T in(C,C2):
        d=((I[...,None,:3]-T)**2).sum(-1);m=d.argmin(-1);e=d.min(-1)[A>.9].mean()
        if best is None or e<best[0]:best=(e,m)
    return names,best[1],A
def edges(k,lab,A,t=.32,big=1.3):
    N=rd(k+'_n.png')[...,:3];N=nd.gaussian_filter(N,(.7,.7,0));g=sum(np.hypot(nd.sobel(N[...,i],0),nd.sobel(N[...,i],1)) for i in range(3))/4
    e=np.clip((g-t)/t,0,1)*(A>.5);l=np.where(A>.5,lab,-1);b=(l!=np.roll(l,1,0))|(l!=np.roll(l,1,1));b=nd.gaussian_filter(b.astype(float),.6)*1.7
    o=(A>.5);ol=nd.binary_dilation(o,iterations=1)^nd.binary_erosion(o,iterations=1);return np.clip(np.maximum(e*.85,b),0,1),nd.gaussian_filter(ol.astype(float),big*.6)*1.2,o
def printstyle(k,dots=6,light=(-.55,.25,.8)):
    names,lab,A=masks(k);n8=[n[2:] if n.startswith('t_') else n for n in names];P=np.array([hx(BASE.get(n,'#8d9490')) for n in n8]);col=P[lab];Y=rd(k+'.png');lum=nd.gaussian_filter((Y[...,:3]@[.3,.59,.11]),1.2);
    # shade relative to each material's own brightness
    sh=np.ones(lum.shape);
    for i in range(len(names)):
        m=(lab==i)&(A>.5)
        if m.sum()<30:continue
        lo,hi=np.percentile(lum[m],[6,94]);sh[m]=np.clip((lum[m]-lo)/(hi-lo+.02),0,1)
    h,w=lum.shape;y,x=np.mgrid[:h,:w];a=.4;u=(x*np.cos(a)+y*np.sin(a))/dots*np.pi;v=(-x*np.sin(a)+y*np.cos(a))/dots*np.pi;scr=(np.cos(u)*np.cos(v)+1)/2
    dk=1/(1+np.exp(-((.42-sh)*2.2+.5-scr)*18*(dots/6)**0));hl=(sh>.93)
    inkc=hx('#23303a');out=col*(1-dk[...,None]*.42)+inkc*(dk[...,None]*.42);out=np.where(hl[...,None],out*.45+hx('#fff6dd')*.55,out)
    e,ol,o=edges(k,lab,A);ink=np.clip(e,0,1)[...,None];out=out*(1-ink)+hx('#1d2529')*ink;al=np.clip(o+ol,0,1);out=out*(1-np.clip(ol,0,1)[...,None])+hx('#1d2529')*np.clip(ol,0,1)[...,None]
    r=np.random.default_rng(3);out*=1-.05*nd.gaussian_filter(r.random(lum.shape),.8)[...,None];return Image.fromarray((np.dstack([np.clip(out,0,1),al])*255).astype('uint8'))
SOFT=dict(paint='#f08a43',roof='#fffaf0',red='#dc5a45',rope='#dc5a45',spring='#dc5a45',can='#8fa877',brass='#e8c06a',gold='#e8c06a',amber='#f2b84b',rubber='#565c60',glass='#8fb9bd',plastic='#6f7578',dark='#949b9c',gap='#3a3f42',metal='#dfe2dc',lamp='#fff6d8',white='#fffaf0',moss='#a9c46c',soil='#a87c54',sand='#f3bd83',sand2='#d8925d',snow='#eef6f8',snow2='#b4d1dd',rock_a='#aab1ae',rock_b='#aab1ae',rock_n1='#d2875a',rock_n2='#d2875a',rock_n4='#d2875a',wood='#c99762',log='#b98052',cut='#f0cf9a',slabst='#bcc0b8',tyre='#4a5054',mud='#8a6240',ice='#a8dbe8',crack='#ffffff',gapl='#6b4a30',pipe='#59636a')
def linestyle(k,t=.26):
    names,lab,A=masks(k);n8=[n[2:] if n.startswith('t_') else n for n in names];P=np.array([hx(SOFT.get(n,'#e8e2d0')) for n in n8]);out=P[lab];Y=rd(k+'.png');lum=nd.gaussian_filter(Y[...,:3]@[.3,.59,.11],1.6);sh=np.zeros(lum.shape)
    for i,n in enumerate(n8):
        m=(lab==i)&(A>.5)
        if m.sum()<60:continue
        lo,hi=np.percentile(lum[m],[4,96]);v=(lum-lo)/(hi-lo+.03);sh=np.where(m,np.clip((.36-v)*9+.5,0,1),sh)
    if 't_paint' in names:sh=np.where(lab==names.index('t_paint'),sh*(.42 if k.startswith('k_') else .75),sh)
    out=out*(1-sh[...,None]*np.array([.27,.24,.15]));e,ol,o=edges(k,lab,A,t=t);ink=np.clip(np.maximum(e,ol),0,1)[...,None];out=out*(1-ink)+hx('#22303a')*ink;return Image.fromarray((np.dstack([out,np.clip(o+ol,0,1)])*255).clip(0,255).astype('uint8'))
def sticker(im,px,shadow=True,col=(255,255,255)):
    p=px*3;W,H=im.size;c=Image.new('RGBA',(W+2*p,H+2*p));c.paste(im,(p,p));a=np.asarray(c)[...,3]/255;a=nd.binary_fill_holes(nd.gaussian_filter(a,1)>.35);d=nd.distance_transform_edt(~a);m=np.clip(px+.5-d,0,1);m=nd.gaussian_filter(m,px*.35);m=np.clip((m-.5)*px*.7+.5,0,1);b=np.zeros((*a.shape,4));b[...,:3]=np.array(col)/255;b[...,3]=m;B=Image.fromarray((b*255).astype('uint8'));out=Image.new('RGBA',B.size)
    if shadow:
        s=np.zeros_like(b);s[...,3]=nd.shift(nd.gaussian_filter(m,px*.5),(px*.45,px*.12))*.38;out=Image.fromarray((s*255).astype('uint8'))
    out.alpha_composite(B);out.alpha_composite(c);return out.crop(out.getbbox())
if __name__=='__main__':
    for k in('d_step','d_seesaw','d_pipe','hero'):printstyle(k,7 if k!='hero' else 6).save(f'p_{k}.png')
    for k in('x_a','x_b','x_c','d_step','d_seesaw','d_pipe'):linestyle(k).save(f'l_{k}.png')
