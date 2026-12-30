import sharp from 'sharp';import fs from 'fs';
const O='out/tex/';fs.mkdirSync(O,{recursive:true});const M='raw/models/',T='raw/textures/';
const w=(f,s,q,o)=>sharp(f).resize(s,s).webp({quality:q,effort:5}).toFile(O+o+'.webp');
// normal x,y with roughness in blue
async function nr(n,r,s,o,ch=0){const a=await sharp(n).resize(s,s).removeAlpha().raw().toBuffer(),b=await sharp(r).resize(s,s).removeAlpha().toColourspace('srgb').raw().toBuffer();const c=Buffer.alloc(s*s*3);for(let i=0;i<s*s;i++){c[i*3]=a[i*3];c[i*3+1]=a[i*3+1];c[i*3+2]=b[i*3+ch]}await sharp(c,{raw:{width:s,height:s,channels:3}}).webp({quality:88,effort:5}).toFile(O+o+'.webp')}
const set=(m)=>M+m+'/textures/'+m;
await Promise.all([w(set('rock_moss_set_01')+'_diff_4k.jpg',4096,80,'a'),w(set('rock_moss_set_02')+'_diff_4k.jpg',4096,80,'b'),w(set('boulder_01')+'_diff_2k.jpg',2048,82,'c'),w(set('dead_tree_trunk_02')+'_diff_2k.jpg',2048,82,'log'),w(set('tree_stump_01')+'_diff_2k.jpg',2048,82,'stump'),w(set('dry_branches_medium_01')+'_diff_1k.jpg',1024,82,'twig')]);
const pick=(m,k,r)=>{for(const e of['rough','arm'])for(const x of['jpg','png']){const f=`${set(m)}_${e}_${r}.${x}`;if(fs.existsSync(f))return[f,e==='arm'?1:0]}throw m};
for(const[m,o,r,s]of[['rock_moss_set_01','a','4k',2048],['rock_moss_set_02','b','4k',2048],['boulder_01','c','2k',2048],['dead_tree_trunk_02','log','2k',1024],['tree_stump_01','stump','2k',1024],['dry_branches_medium_01','twig','1k',512]]){const[f,c]=pick(m,o,r);let n=`${set(m)}_nor_gl_${r}`;n=fs.existsSync(n+'.jpg')?n+'.jpg':n+'.exr';await nr(n,f,s,o+'_n',c)}
for(const[t,o]of[['leaves_forest_ground','g0'],['forest_leaves_02','g1'],['forest_ground_04','g2'],['ganges_river_pebbles','g3']]){await w(T+t+'_Diffuse.jpg',2048,80,o);await nr(T+t+'_nor_gl.jpg',T+t+'_arm.jpg',2048,o+'_n',1);await sharp(T+t+'_Displacement.jpg').resize(1024,1024).grayscale().webp({quality:80}).toFile(O+o+'_h.webp')}
await sharp(T+'jolcham_oak_bark_01_Diffuse.jpg').resize(1024,2048,{fit:'fill'}).webp({quality:80}).toFile(O+'bark.webp');{const m=await sharp(T+'jolcham_oak_bark_01_Diffuse.jpg').metadata();console.log('bark',m.width,m.height)}
await sharp(T+'jolcham_oak_bark_01_nor_gl.jpg').resize(1024,2048,{fit:'fill'}).webp({quality:85}).toFile(O+'bark_n.webp');
