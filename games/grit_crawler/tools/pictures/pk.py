from sty import *
import json
O=['wrf','wff','spare','axr','links','frame','axf','wrn','wfn','body'];ax=json.load(open(__import__('os').path.join(__import__('os').path.dirname(__import__('os').path.abspath(__file__)),'axes.json'));out={}
D=dict(body=(0,0,.185),spare=(0,.30,.08),wfn=(-.23,-.08,-.03),wrn=(-.23,.08,-.03),wff=(.23,-.08,-.03),wrf=(.23,.08,-.03),axf=(0,-.13,-.12),axr=(0,.12,-.12),links=(0,0,-.09),frame=(0,0,0))
al=Image.new('RGBA',(1000,860));ex=Image.new('RGBA',(1700,1500),(243,234,210,255))
for k in O+['all']:
    im=linestyle('k_'+k);b=im.getbbox();im=im.crop(b)
    if k=='all':im.save('../out/img/k_all.webp',quality=88,method=6);out['all']=[*b[:2],im.width,im.height];im.save('all.png');continue
    im.save(f'../out/img/k_{k}.webp',quality=88,method=6);d=D[k];e=[round(sum(d[i]*ax['xyz'[i]][j] for i in range(3))) for j in(0,1)];out[k]=[*b[:2],im.width,im.height,*e];al.alpha_composite(im,b[:2]);ex.alpha_composite(im,(max(0,b[0]+e[0]+350),max(0,b[1]+e[1]+380)))
json.dump(out,open('parts.json','w'));print(json.dumps(out))
bg=Image.new('RGBA',al.size,(243,234,210,255));bg.alpha_composite(al);c=Image.new('RGBA',al.size,(243,234,210,255));c.alpha_composite(Image.open('all.png'),tuple(out['all'][:2]));w=Image.new('RGB',(2700,860));w.paste(ex.resize((700,618)).convert('RGB'),(0,0));w.paste(bg.convert('RGB'),(700,0));w.paste(c.convert('RGB'),(1700,0));w.save('t.jpg')
