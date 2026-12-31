from sty import *
O=['logs','garden','roller','seesaw','ditch','ledge','sidehill','spine','scree','dome','bog0','bog1','bog2','slabs','sleepers','twister','planks','squeeze','pipe','tippy','drop','tires','boulder','broken','shelf','swing','spin','turn','keys','twosaw','drum','ford','raft','hairpin','notch','stumps','twist','crate']
C=256
for lv,col,name in((1,(255,255,255),'t1'),):
    At=Image.new('RGBA',(C*5,C*8))
    for i,k in enumerate(O):
        im=linestyle('d_'+k);im=im.crop(im.getbbox());s=(C-26)/max(im.size);im2=sticker(im,int(round(8/s)),shadow=False,col=col);s=(C-6)/max(im2.size);im2=im2.resize((round(im2.width*s),round(im2.height*s)),Image.LANCZOS);At.alpha_composite(im2,(i%5*C+(C-im2.width)//2,i//5*C+(C-im2.height)//2))
    At.save(f'{name}.webp',quality=86,method=6);At.save(f'{name}.png')
# where foil shimmers: all of the white edge, and a little of the drawing inside it. Only the alpha counts
A=np.asarray(Image.open('t1.png').convert('RGBA')).astype(float)/255;a=A[...,3];white=(A[...,:3].min(-1)>.93)&(a>.3)
lab,n=nd.label(white|(a<=.3));out=np.unique(lab[a<=.02]);edge=np.isin(lab,out[out>0])&(a>.02);m=np.where(edge,1,.34);m=nd.gaussian_filter(m,.8)*a
Image.fromarray(np.dstack([np.full(m.shape,255)]*3+[m*255]).astype('uint8')).resize((640,1024),Image.LANCZOS).save('t1_m.webp',quality=70,method=6)
