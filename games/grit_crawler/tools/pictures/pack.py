from sty import *
O=['logs','garden','roller','seesaw','ditch','ledge','sidehill','spine','scree','dome','bog0','bog1','bog2','slabs','sleepers','twister','planks','squeeze','pipe','tippy','drop','tires','boulder','broken','shelf','swing','spin','turn','keys','twosaw','drum','ford','raft','hairpin','notch','stumps','twist','crate']
C=256
for lv,col,name in((1,(255,255,255),'t1'),):
    At=Image.new('RGBA',(C*5,C*8))
    for i,k in enumerate(O):
        im=linestyle('d_'+k);im=im.crop(im.getbbox());s=(C-26)/max(im.size);im2=sticker(im,int(round(8/s)),shadow=False,col=col);s=(C-6)/max(im2.size);im2=im2.resize((round(im2.width*s),round(im2.height*s)),Image.LANCZOS);At.alpha_composite(im2,(i%5*C+(C-im2.width)//2,i//5*C+(C-im2.height)//2))
    At.save(f'{name}.webp',quality=86,method=6);At.save(f'{name}.png')
