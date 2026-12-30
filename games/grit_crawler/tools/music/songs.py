import sys;from band import *
def mel(s,name,ins,bar,txt,v=.75,pan=0,oc=0,vib=.16,slide=-1,gate=.96,every=None,tr=0):
    """'beat:note:beats' per bar, bars split by |. Marks: / slides in, ~ sings, ^ bends up a whole step, ' half a step, ! louder, . short"""
    for i,b in enumerate(txt.strip().split('|')):
        if every is not None and i not in every:continue
        for w in b.split():
            q,n,l=w.split(':');mk=l.lstrip('0123456789.');l=float(l[:len(l)-len(mk)] or 1);q=float(q);t0=s.t(bar+i,q);t1=s.t(bar+i+int((q+l)//s.bpb),(q+l)%s.bpb);acc=(.06 if q%1==0 else -.03)+(.12 if '!' in mk else 0)+s.rng.normal()*.03
            s.note(name,ins,mid(n)+12*oc+tr,t0,(t1-t0)*(.45 if ',' in mk else gate),min(1,max(.2,v+acc)),pan,slide=slide if '/' in mk else 0,vib=vib if '~' in mk else 0,bend=(2,.13,.05) if '^' in mk else (1,.1,.04) if "'" in mk else None,rel=.14)
def chords(s,name,ins,bar,seq,pat,v=.6,pan=0,**k):
    for i,c in enumerate(seq.split()):
        c2=c.split('/')
        for p in pat:
            b=p[0];ch=c2[min(len(c2)-1,int(b/(s.bpb/len(c2))))];s.strum(name,ins,ch,s.t(bar+i,b),up='u' in p[1],v=v*p[2],d=p[3]*s.B,pan=pan,top=p[4] if len(p)>4 else None,mute='m' in p[1],**k)
ROOT=lambda c:mid({'E':'E2','A':'A2','D':'D3','G':'G2','C':'C3','F':'F2','B':'B2'}[c[0]]+'') + (-1 if c.startswith('Bb') else 1 if c.startswith('Fs') else 0)
def third(c):return 3 if 'm' in c[1:3] and not c.startswith('Fmaj') else 4
def bass(s,ins,bar,seq,style,v=.8,name='bass'):
    q=[c for c in seq.split()];n=len(q)
    for i,c in enumerate(q):
        a=c.split('/')
        nx=q[(i+1)%n].split('/')[0];r=ROOT(a[0]);R=ROOT(nx);r2=ROOT(a[-1])
        lo=lambda m:m-12 if m>=mid('C3') and m-12>=28 else m
        r,R,r2=lo(r),lo(R),lo(r2);f=r+7 if r+7<=mid('C3') else r-5
        if style=='two':L=[(0,r,1.3,1),(2,f if len(a)==1 else r2,1.2,.88)]+([(3.5,R+(-1 if s.rng.random()<.5 else 2),.45,.7)] if R!=r and i%2 else [])
        elif style=='root8':L=[(0,r,1.4,1),(1.5,r,.45,.72),(2,f if len(a)==1 else r2,.9,.9),(3,r+(12 if r+12<=mid('E3') and i%4==3 else 0),.45,.75),(3.5,(r+R)//2 if abs(r-R)>3 else R-2 if R!=r else f,.45,.72)]
        elif style=='walk':
            t=third(c);W=[0,t,7,9] if i%2==0 else [12 if r+12<=mid('A3') else 10,10,7,t]
            if R!=r:W[3]=(R-1 if s.rng.random()<.6 else R+1)-r
            L=[(b,r+w,.92,.95 if b in(0,2) else .85) for b,w in enumerate(W)]
        elif style=='slow':L=[(0,r,2.4,1),(2.5,f,.9,.75)]+([(3.5,R+2 if R<r else R-1 if R!=r else r,.45,.65)] if i%2 else [])
        for b,m,l,g in L:s.note(name,ins,m,s.t(bar+i,b),l*s.B,v*g,0,rel=.09,cents=0)
def drums(s,bar,n,pat,v=1,fill=True,crash=False):
    for i in range(n):
        last=fill and i==n-1
        for b,k,g in pat:
            if last and b>=2.99 and k not in('kick','ride'):continue
            s.drum(k,s.t(bar+i,b)+(.006 if k in('snare','rim') else 0),max(.08,min(1,g*v*(1+s.rng.normal()*.07))),g=1)
        if last:
            F=[[(3,'snare',.5),(3.25,'ghost',.35),(3.5,'snare',.62),(3.75,'ltom',.6)],[(3,'htom',.55),(3.5,'ltom',.62)],[(3,'ghost',.3),(3.33,'ghost',.42),(3.67,'snare',.66)],[(3.5,'snare',.6)]][s.rng.integers(4)]
            for b,k,g in F:s.drum(k,s.t(bar+i,b),g*v)
        if crash and i==0:s.drum('crash',s.t(bar,0),.55*v,g=.55)
def clash(s,name):
    H=[e for e in s.log if e[0] in('ac','ac2','pick','str','rhy','org','chop','banjo','keys')];n=0
    for a,m,t,d in s.log:
        if a not in('lead','harp','gtr','fid') or d<.62:continue
        c={h%12 for _,h,q,l in H if q<t+min(d,.9)-.05 and q+min(l,1.2)>t+.12};x=m%12
        if c and x not in c and (x-1)%12 in c:n+=1;b=t/s.B/s.bpb;print('   rub:',a,m,'bar',round(b,2),'against',sorted(c))
def mixdown(s,name,title,lv,fx={},lufs=-16.5,air=3,shape=()):
    clash(s,name)
    M=np.zeros((2,s.N))
    for k,b in s.tr.items():
        x=b.astype(np.float64)
        if k in fx:x=fx[k](x)
        M+=lev(x,lv[k]);print('  ',k,end='')
    if shape:M*=10**(np.interp(np.arange(s.N)/SR/s.B/s.bpb,[p[0] for p in shape],[p[1] for p in shape])/20)
    print();master(M,name,title,lufs,air)
warm=lambda b:np.array([peak(flt(c,85,'high'),2600,1,-2) for c in b])
low=lambda b:comp(np.array([flt(peak(c,90,.8,2),3200,'low',2) for c in b]),-24,3)
kit=lambda b:verb(comp(b,-15,2.2,.012,.12),.8,.07,6000)
# ==================================================== 1. a dusty walk in E minor, with a low twanging guitar
def low_range():
    s=Song(100,66,.12,11);A='Em Em G D C G D Em';A2='Em Em G D C D Em Em';B='C C G G Am Am B7 B7'
    st=[(0,'d',1,1.6),(1.5,'u',.55,.5,3),(2,'d',.85,.9),(2.5,'u',.6,.5,4),(3,'d',.7,.5,4),(3.5,'u',.6,.5,3)]
    st2=[(0,'dm',.7,.1),(.5,'um',.4,.1,3),(1,'d',.9,.5),(1.5,'um',.4,.1,3),(2,'dm',.7,.1),(2.5,'um',.45,.1,3),(3,'d',.9,.5),(3.5,'u',.5,.4,3)]
    walk=[(0,'kick',.62),(2,'kick',.55),(2.5,'kick',.38),(1,'rim',.5),(3,'rim',.55)]+[(i*.5,'hh',.30+.14*(i%2==0)) for i in range(8)]
    full=[(0,'kick',.7),(2,'kick',.62),(2.5,'kick',.42),(1,'snare',.52),(3,'snare',.56),(1.75,'ghost',.16)]+[(i*.5,'ride',.42+.15*(i%2==0)) for i in range(8)]
    T='''0:E3:1.5/~ 1.5:G3:.5 2:A3:.5 2.5:B3:1.5~|0:B3:.5 .5:A3:.5 1:G3:1 2:E3:1.8~|0:G3:1.5 1.5:A3:.5 2:B3:.5 2.5:D4:1.5/~|0:A3:2.7~ 3:F#3:.5 3.5:A3:.5
|0:G3:1.5/ 1.5:E3:.5 2:C3:1.8~|0:B2:.5 .5:D3:.5 1:G3:1 2:B3:2~|0:A3:1 1:F#3:1 2:D3:.5 2.5:F#3:.5 3:G3:.5 3.5:F#3:.5|0:E3:3.6~'''
    T2='''0:E3:1.5/~ 1.5:G3:.5 2:A3:.5 2.5:B3:1.5~|.5:D4:.5 1:B3:.5 1.5:A3:.5 2:G3:.5 2.5:E3:1.4~|0:G3:1.5 1.5:A3:.5 2:B3:.5 2.5:D4:1.5/~|0:A3:1.5~ 1.5:D4:.5 2:C4:.5 2.5:A3:1.4
|0:G3:1.5/ 1.5:A3:.5 2:G3:.5 2.5:E3:1.4|0:F#3:1 1:A3:1 2:D4:1 3:F#4:1|0:E4:2.6/~ 3:B3:.5 3.5:G3:.5|0:E3:3.4~'''
    U='''0:E4:1.9/~ 2:G4:1.4 3.5:E4:.5|0:D4:1 1:C4:1 2:E4:1.9~|0:D4:1.9~ 2:B3:1.9|0:G3:1 1:B3:1 2:D4:1.9~|0:C4:1.9 2:E4:1.4/ 3.5:D4:.5|0:C4:1 1:A3:1 2:C4:1.9~|0:B3:2.8~ 3:D#4:.9|0:F#4:3.4/~'''
    H='''.5:B4:.5 1:D5:.5 1.5:E5:2.4/~|0:D5:.5 .5:B4:.5 1:A4:.5 1.5:B4:2~|1:D5:.5 1.5:B4:.5 2:G4:.5 2.5:B4:1.4|0:A4:2.6~ 3:B4:.5 3.5:D5:.5|0:E5:1.4/ 1.5:G5:.5 2:E5:1.9~|0:D5:1 1:B4:.5 1.5:G4:.5 2:D5:1.8~|0:F#4:.5 .5:A4:.5 1:D5:1 2:F#5:1.8/~|0:E5:3.6~'''
    b=0;chords(s,'ac','acoustic_guitar_steel',b,'Em Em Em Em',st2,.55,-.45);bass(s,'acoustic_bass',b+2,'Em Em','two',.8);drums(s,b+2,2,walk,.8,True)
    mel(s,'lead','electric_guitar_clean',b+3,'2.5:B2:.5 3:D3:.5 3.5:D#3:.5',.7,.12)
    for k,(at,t,c,sec) in enumerate([(4,T,A,'a'),(12,T2,A2,'a'),(20,U,B,'b'),(28,T2,A2,'a2'),(36,H,A,'h'),(44,U,B,'b'),(52,T2,A2,'z')]):
        chords(s,'ac','acoustic_guitar_steel',at,c,st if sec!='a' else st2,.55,-.45)
        if sec!='a':chords(s,'ac2','acoustic_guitar_steel',at,c,st,.5,.55)
        bass(s,'acoustic_bass',at,c,'two' if sec=='a' else 'root8',.82);drums(s,at,8,walk if sec in 'ah' else full,1,True,sec in('b','a2','z'))
        if sec=='h':
            mel(s,'harp','harmonica',at,t,.6,.1,0,.22,-1);mel(s,'lead','electric_guitar_clean',at,'0:E2:3|3:B2:.5 3.5:D3:.5|0:G2:3|3:A2:.5 3.5:B2:.5|0:C3:3|3:G2:.5 3.5:A2:.5|0:D3:3|0:E2:3.5~',.55,.12)
        else:mel(s,'lead','electric_guitar_clean',at,t,.78,.12)
        if sec=='b' and at>40:mel(s,'harp','harmonica',at,'0:G4:3.6~|0:G4:3.6|0:B4:3.6~|0:B4:3.6|0:A4:3.6~|0:C5:3.6|0:B4:3.6~|0:D#5:3.4~',.45,-.1,0,.2)
        if sec=='z':mel(s,'harp','harmonica',at,'|3:E4:.9|0:D4:1.9~|0:F#4:2.8~|0:G4:2.8~|0:A4:1.9 2:F#4:1.9|0:G4:3.4~|',.45,-.1,0,.2)
    chords(s,'ac','acoustic_guitar_steel',60,'C D Em',[(0,'d',1,3.4)],.6,-.45);chords(s,'ac2','acoustic_guitar_steel',60,'C D Em',[(0,'d',1,3.4)],.55,.55);bass(s,'acoustic_bass',60,'C D Em','two',.8)
    mel(s,'lead','electric_guitar_clean',60,'0:G3:1.5/ 1.5:E3:.5 2:G3:1.9|0:F#3:1 1:A3:1 2:F#3:1.9|0:E3:3.8~',.75,.12);drums(s,60,2,walk,.8,True);s.drum('kick',s.t(62,0),.6);s.drum('crash',s.t(62,0),.4,.5)
    tw=lambda b:verb(echo(trem(amp(b,1.5,4200,1),5.2,.28),.21,.25,.16),1.9,.26,3800,9,.03)
    mixdown(s,'low_range','Low Range',dict(ac=-25.5,ac2=-27,bass=-20.5,drums=-22.5,lead=-19.5,harp=-23),dict(ac=warm,ac2=warm,bass=low,drums=kit,lead=tw,harp=lambda b:verb(np.array([flt(c,4800,'low',1) for c in b]),1.8,.3,3500)),air=8,shape=((0,-2),(4,-1.5),(19.5,-1),(20,1),(27.5,1),(28,.5),(35.6,.5),(36,-3),(43,-2),(44,1.2),(52,1.8),(60,0)))
# ==================================================== 2. fingerpicked, by the water
def creekside():
    s=Song(88,58,.14,22);A='G Cadd G D Em Cadd D G';B='Em Bm C G Am C D D'
    PK={'G':[43,50,55,59,67,62],'Cadd':[48,52,55,62,67,60],'D':[50,57,62,66,69,62],'Em':[40,52,55,59,67,64],'Bm':[47,54,59,62,66,62],'C':[48,52,55,60,67,64],'Am':[45,52,57,60,64,69]}
    def pick(at,seq,v,name='pick',pan=-.3,oc=0):
        for i,c in enumerate(seq.split()):
            n=PK[c]
            for j,(b,k) in enumerate([(0,0),(.5,3),(1,2),(1.5,4),(2,1),(2.5,3),(3,2),(3.5,5 if i%2 else 3)]):
                if s.rng.random()<.06 and j%4:continue
                s.note(name,'acoustic_guitar_steel',n[k]+oc,s.t(at+i,b),(3.6-b if k<2 else 1.4)*s.B,v*(1 if k<2 else .8)*(1+s.rng.normal()*.07),pan,rel=.25)
            if i%4==0:s.note(name,'acoustic_guitar_steel',n[4]+oc,s.t(at+i,0),1.4*s.B,v*.75,pan,rel=.25)
    T='''1:B4:.5 1.5:D5:.5 2:D5:1.9~|0:E5:.9 1:D5:.5 1.5:C5:.5 2:G4:1.8~|1:B4:.5 1.5:A4:.5 2:G4:.9 3:B4:.9|0:A4:2.8~|1:G4:.5 1.5:B4:.5 2:E5:1.4/ 3.5:D5:.5|0:C5:.9 1:B4:.5 1.5:A4:.5 2:G4:.9 3:E4:.9|0:F#4:.9 1:A4:.9 2:B4:.5 2.5:A4:1.4~|0:G4:3.4~'''
    T2='''1:B4:.5 1.5:D5:.5 2:G5:1.4/~ 3.5:F#5:.5|0:E5:.9 1:D5:.5 1.5:C5:.5 2:D5:1.8~|.5:B4:.5 1:D5:.5 1.5:B4:.5 2:G4:.9 3:B4:.9|0:A4:1.8~ 2.5:B4:.5 3:C5:.5 3.5:D5:.5|0:E5:1.4 1.5:D5:.5 2:B4:1.8~|0:C5:.9 1:E5:.9 2:D5:.5 2.5:C5:.5 3:A4:.9|0:B4:.9 1:A4:.9 2:F#4:.9 3:A4:.9|0:G4:3.4~'''
    U='''0:G5:1.4/~ 1.5:F#5:.5 2:E5:1.8|0:D5:.9 1:F#5:.9 2:D5:1.8~|0:E5:1.4 1.5:D5:.5 2:C5:.9 3:E5:.9|0:D5:2.8~|0:C5:.9 1:E5:.9 2:A5:1.4/~ 3.5:G5:.5|0:E5:1.4 1.5:D5:.5 2:C5:1.8~|0:A4:.9 1:C5:.9 2:D5:.9 3:E5:.9|0:D5:3.2~'''
    G='''0:D4:.5 .5:G4:.5 1:B4:.5 1.5:A4:.5 2:G4:.5 2.5:B4:.5 3:D5:1|0:E5:.5 .5:D5:.5 1:C5:.5 1.5:E5:.5 2:D5:1 3:C5:.5 3.5:A4:.5|0:B4:.5 .5:D5:.5 1:G5:1/ 2:F#5:.5 2.5:D5:.5 3:B4:1|0:A4:1 1:F#4:.5 1.5:A4:.5 2:D5:1.9~|0:B4:.5 .5:E5:.5 1:G5:.5 1.5:E5:.5 2:B4:.5 2.5:G4:.5 3:B4:1|0:C5:.5 .5:E5:.5 1:G5:1 2:E5:.5 2.5:D5:.5 3:C5:1|0:A4:.5 .5:B4:.5 1:C5:.5 1.5:D5:.5 2:F#5:1 3:A5:1|0:G5:3.2~'''
    br=[(0,'kick',.5),(2.5,'kick',.32),(1,'rim',.34),(3,'rim',.36)];fl=br+[(i*.5,'hh',.22+.1*(i%2)) for i in range(8)]
    def shk(at,n,v=.5):
        for i in range(n):
            for k in range(8):s.drum('shakeD' if k%2==0 else 'shakeU',s.t(at+i,k*.5),v,g=(1,.55,.8,.6)[k%4]*.9)
    pick(0,'G Cadd G D',.62)
    for at,t,c,sec in [(4,T,A,1),(12,T2,A,2),(20,U,B,3),(28,G,A,4),(36,T2,A,3),(44,U,B,3)]:
        pick(at,c,.62)
        if sec>=2:bass(s,'acoustic_bass',at,c,'slow',.78);shk(at,8)
        if sec>=2:drums(s,at,8,br if sec==2 else fl,1,sec==3)
        if sec>=3:chords(s,'str','acoustic_guitar_steel',at,c,[(0,'d',.8,1.8),(2,'d',.6,.9,4),(2.5,'u',.45,.5,3),(3.5,'u',.45,.5,3)],.42,.5)
        if sec==4:mel(s,'gtr','acoustic_guitar_steel',at,t,.8,.15,0,.08)
        else:mel(s,'harp','harmonica',at,t,.62,.08,0,.24)
        if at==44:mel(s,'gtr','acoustic_guitar_steel',at,'0:B4:3|0:F#4:3|0:G4:3|2:B4:.5 2.5:D5:.5 3:G5:1|0:E4:3|0:G4:3|0:F#4:2 2:A4:2|0:F#4:3',.6,.25)
    pick(52,'G Cadd D',.58);mel(s,'harp','harmonica',52,'1:B4:.5 1.5:D5:.5 2:D5:1.8~|0:E5:.9 1:D5:.5 1.5:C5:.5 2:G4:1.8~|0:A4:1.8 2:F#4:1.8~|0:G4:3.4~',.55,.08,0,.24);s.strum('pick','acoustic_guitar_steel','G',s.t(55,0),v=.6,d=4*s.B,pan=-.3,gap=.05)
    mixdown(s,'creekside','Creekside',dict(pick=-21,str=-27,bass=-22.5,drums=-27.5,perc=-33,harp=-21.5,gtr=-20.5),dict(pick=lambda b:verb(warm(b),1.5,.16),str=warm,bass=low,drums=kit,perc=lambda b:verb(b,.7,.1),harp=lambda b:verb(np.array([flt(c,4300,'low',1) for c in b]),2.2,.3,3600,5,.025),gtr=lambda b:verb(warm(b),1.7,.2)),-17,air=2,shape=((0,-2),(4,-2),(12,-1),(19.5,0),(20,1.2),(27.5,1.2),(28,-1.5),(35.5,-1),(36,.5),(44,2),(52,-1.5)))
# ==================================================== 3. a shuffle in A
def red_rock():
    s=Song(116,84,.333,33);F='A D A A D D A A E D A E';L='A D A A D D A A E D A A'
    def boogie(at,seq,v=.7,name='rhy',pan=-.5):
        R={'A':45,'D':50,'E':40}
        for i,c in enumerate(seq.split()):
            r=R[c[0]]
            for j in range(8):
                x=(7,7,9,9,10,10,9,9)[j] if i%4==3 else (7,7,9,9)[j%4];b=j*.5;g=v*(1 if j%2==0 else .72)
                for m in(r,r+x):s.note(name,'overdriven_guitar',m,s.t(at+i,b),(.42 if j%2==0 else .2)*s.B,g*(1+s.rng.normal()*.05),pan,rel=.04,hum=.003)
    sh=[(0,'kick',.72),(2,'kick',.66),(1,'snare',.6),(3,'snare',.64),(1.5,'kick',.35),(3.5,'ghost',.2)]+[(b,'ride',.55 if b%1==0 else .4) for b in(0,1,1.5,2,3,3.5)];hs=[(b,'hh' if k!='ride' else 'hh',g*.8) if k=='ride' else (b,k,g) for b,k,g in sh]
    H='''.5:E4:.5 1:G4:.5' 1.5:A4:.9~ 3:C5:.5 3.5:A4:.5|0:F#4:.5 .5:A4:.4 1.5:D4:1.4~|.5:E4:.5 1:G4:.5' 1.5:A4:.9 2.5:E4:.5 3:C4:.5' 3.5:A3:.5|0:A3:1.4~|.5:F#4:.5 1:A4:.5 1.5:C5:.9~ 3:D5:.5 3.5:C5:.5|0:A4:.5 .5:F#4:.4 1.5:D4:1.4~|.5:E4:.5 1:G4:.5' 1.5:A4:.9 2.5:E4:.5 3:C4:.5' 3.5:A3:.5|0:A3:1.4~ 3:E4:.5 3.5:G4:.5|0:B4:1.4/~ 2:G#4:.5 2.5:E4:1.2|0:A4:1.4/~ 2:F#4:.5 2.5:D4:1.2|0:E4:.5 .5:C4:.5' 1:A3:1.4~|2:E4:.5 2.5:F#4:.5 3:G#4:.9'''
    HP='''1:E5:1.4/~ 2.5:C5:.5 3:A4:.9|0:F#4:.5 .5:A4:.5 1:C5:2.4~|1:E5:.5 1.5:G5:.9 2.5:E5:.5 3:C5:.9|0:A4:2.6~|.5:A4:.5 1:C5:.5 1.5:D5:1.9/~|0:F5:.5 .5:D5:.5 1:C5:.5 1.5:A4:1.9~|1:G4:.5 1.5:A4:.5 2:C5:.5 2.5:A4:1.4|0:E4:.5 .5:G4:.5 1:A4:2.4~|0:B4:1.9/~ 2:D5:1.4|0:C5:.9 1:A4:.9 2:F#4:1.4~|0:A4:.5 .5:C5:.5 1:E5:.9 2:G5:.5 2.5:E5:1.2|0:B4:1.9~ 2:D5:.9 3:G#4:.9'''
    SO='''0:A4:.5 .5:C5:.5 1:D5:.9^ 2:C5:.5 2.5:A4:.5 3:G4:.5 3.5:E4:.5|0:F#4:.5 .5:A4:.5 1:D5:1.4^~ 2.5:C5:.5 3:A4:.9|0:E5:1.4/~ 1.5:D5:.5 2:C5:.5 2.5:A4:.5 3:C5:.5' 3.5:A4:.5|0:E5:.5 .5:G5:.5 1:A5:1.9/~ 3:G5:.5 3.5:E5:.5|0:F#5:.9 1:D5:.5 1.5:A4:.5 2:C5:.5 2.5:D5:1.4~|0:F5:.5 .5:D5:.5 1:C5:.5 1.5:A4:.5 2:F#4:.5 2.5:A4:.5 3:D5:.9^|0:E5:.5 .5:C5:.5' 1:A4:.5 1.5:G4:.5 2:E4:.5 2.5:G4:.5 3:A4:.9~|1:A4:.5 1.5:C5:.5 2:D5:.5 2.5:D#5:.5 3:E5:.9|0:G#5:.9/ 1:E5:.5 1.5:D5:.5 2:B4:.5 2.5:D5:.5 3:B4:.9|0:F#5:.9/ 1:D5:.5 1.5:C5:.5 2:A4:.5 2.5:C5:.5 3:A4:.9|0:C5:.5' .5:A4:.5 1:G4:.5 1.5:E4:.5 2:G4:.5 2.5:A4:1.4~|0:E4:.5 .5:G#4:.5 1:B4:.5 1.5:D5:.5 2:E5:1.6~'''
    drums(s,0,4,[(0,'kick',.6),(1,'hh',.5),(2,'kick',.5),(3,'hh',.5),(1.5,'hh',.3),(3.5,'hh',.3)],.9,True);bass(s,'electric_bass_finger',0,'A A A A','walk',.8);boogie(2,'A A',.6)
    for at,t,c,k in [(4,H,F,'h'),(16,H,F,'h2'),(28,HP,F,'p'),(40,SO,F,'s'),(52,None,F,'k'),(64,H,L,'z')]:
        bass(s,'electric_bass_finger',at,c,'walk',.86);drums(s,at,12,hs if k in 'hpk' else sh,1 if k!='k' else .8,True,k in('h2','s','z'))
        if k!='k':boogie(at,c,.66)
        if k in('h2','s','z','p'):
            for i,x in enumerate(c.split()):
                for b in((1,2.5) if i%2 else (.5,2,3.5)):
                    for m in {'A':(61,64,67,69),'D':(60,62,66,69),'E':(59,62,64,68)}[x]:s.note('org','drawbar_organ',m,s.t(at+i,b),.35*s.B,.5,.45,rel=.05)
        if k=='p':mel(s,'harp','harmonica',at,t,.72,.1,0,.3)
        elif k=='k':
            for i,x in enumerate(c.split()):
                for b in(1,3):s.strum('chk','electric_guitar_muted',{'A':'A7','D':'D7','E':'E7'}[x],s.t(at+i,b),v=.6,d=.3*s.B,pan=.4,top=4)
            mel(s,'lead','electric_guitar_clean',at,H,.62,.1,-1,.12,-1,.8,(0,2,4,6,8,10));mel(s,'harp','harmonica',at,'|2:A4:.5 2.5:C5:.5 3:A4:.9||1:C5:.5 1.5:A4:1.4~||2:A4:.5 2.5:C5:.5 3:D5:.9||1:C5:.5 1.5:A4:1.4~||2:C5:.5 2.5:A4:1.2~||1:E5:.9 2:D5:.5 2.5:B4:1.2~',.6,-.1,0,.3)
        else:mel(s,'lead','electric_guitar_clean',at,t,.85 if k!='s' else .92,.1,0,.18)
        if k=='z':mel(s,'harp','harmonica',at,'|2:A4:.9 3:F#4:.9||1:E4:.5 1.5:A4:1.9~||2:D5:.9 3:C5:.9||1:E4:.5 1.5:A4:1.9~||2:F#4:1.4~||',.5,-.2,0,.25)
    boogie(76,'A',.7);bass(s,'electric_bass_finger',76,'A','walk',.86);mel(s,'lead','electric_guitar_clean',76,"0:E4:.5 .5:C4:.5' 1:A3:.5 1.5:G3:.5 2:A3:1.6~",.85,.1);drums(s,76,1,sh,1,True)
    s.strum('rhy','overdriven_guitar','A7',s.t(77,0),v=.8,d=2.6*s.B,pan=-.5,gap=.02);s.note('bass','electric_bass_finger',33,s.t(77,0),2.6*s.B,.9);s.drum('kick',s.t(77,0),.8);s.drum('crash',s.t(77,0),.7,.6)
    mixdown(s,'red_rock','Red Rock Shuffle',dict(rhy=-25,bass=-20,drums=-20.5,org=-29,harp=-21,lead=-20,chk=-27),dict(rhy=lambda b:verb(amp(b,1.3,3600,1),.7,.1),bass=low,drums=kit,org=lambda b:verb(b,1.2,.15),harp=lambda b:verb(echo(amp(b,1.8,3800,2),.14,.2,.12),1.3,.2,3200),lead=lambda b:verb(echo(amp(b,3.2,4300,3),.17,.2,.13),1.3,.18,3800),chk=lambda b:verb(b,.8,.12)),air=8,shape=((0,-2),(4,-1),(16,.5),(27.7,.5),(28,-1),(39,0),(40,1.5),(51.6,1.5),(52,-4),(62,-3),(64,2),(78,2)))
# ==================================================== 4. banjo rolls and a quick guitar
def hairpin():
    s=Song(104,66,.04,44);A='G G C G G G D G';B='Em C G D Em C D G'
    TN={'G':[50,55,59,62,67],'C':[52,55,60,64,67],'D':[50,57,62,66,69],'Em':[52,55,59,64,67]}
    def roll(at,seq,v=.62):
        for i,c in enumerate(seq.split()):
            n=TN[c]
            for k,x in enumerate([1,2,4,3,2,4,3,1, 2,3,4,2,3,4,1,2] if i%2==0 else [0,2,4,3,1,4,2,3, 1,2,4,3,2,4,1,0]):
                s.note('banjo','banjo',n[x],s.t(at+i,k*.25),.5*s.B,v*(1.12 if k%4==0 else .85 if x==4 else .95)*(1+s.rng.normal()*.06),-.35,rel=.08,hum=.003)
    chop=[(0,'d',.55,.35,3),(1,'d',1,.3),(2,'d',.55,.35,3),(3,'d',1,.3),(3.5,'u',.5,.25,3)]
    T='''0:G4:.5 .5:B4:.25 .75:C5:.25 1:D5:.5 1.5:B4:.5 2:G5:1/ 3:D5:.5 3.5:B4:.5|0:A4:.5 .5:B4:.5 1:G4:.5 1.5:E4:.5 2:D4:.5 2.5:E4:.5 3:G4:.5 3.5:A4:.5|0:C5:.5 .5:E5:.5 1:G5:.5 1.5:E5:.5 2:C5:.5 2.5:D5:.25 2.75:C5:.25 3:A4:.5 3.5:C5:.5|0:B4:.5 .5:D5:.5 1:B4:.5 1.5:G4:.5 2:B4:1.4~ 3.5:A4:.5
|0:G4:.5 .5:B4:.25 .75:C5:.25 1:D5:.5 1.5:B4:.5 2:G5:1/ 3:D5:.5 3.5:B4:.5|0:A4:.5 .5:G4:.5 1:E4:.5 1.5:G4:.5 2:B4:.5 2.5:D5:.5 3:E5:.5 3.5:D5:.5|0:F#5:.5 .5:E5:.25 .75:D5:.25 1:C5:.5 1.5:A4:.5 2:F#4:.5 2.5:A4:.5 3:C5:.5 3.5:A4:.5|0:G4:1.4 1.5:B4:.5 2:G4:1.4~'''
    U='''0:E5:1/ 1:G5:.5 1.5:E5:.5 2:B4:1 3:D5:.5 3.5:E5:.5|0:C5:1 1:E5:.5 1.5:C5:.5 2:G4:1 3:A4:.5 3.5:C5:.5|0:B4:.5 .5:D5:.5 1:G5:1~ 2:F#5:.5 2.5:G5:.5 3:D5:.5 3.5:B4:.5|0:A4:1.9~ 2:D5:.5 2.5:E5:.5 3:F#5:.5 3.5:D5:.5|0:E5:1/ 1:G5:.5 1.5:E5:.5 2:B4:1 3:D5:.5 3.5:E5:.5|0:C5:.5 .5:E5:.5 1:G5:.5 1.5:A5:.5 2:G5:.5 2.5:E5:.5 3:C5:.5 3.5:E5:.5|0:D5:.5 .5:C5:.5 1:A4:.5 1.5:F#4:.5 2:D4:.5 2.5:F#4:.5 3:A4:.5 3.5:C5:.5|0:B4:.5 .5:A4:.5 1:G4:2.4~'''
    FD='''0:D5:1.9~ 2:B4:.9 3:D5:.9|0:G5:2.8~ 3:F#5:.5 3.5:E5:.5|0:E5:1.9~ 2:C5:.9 3:E5:.9|0:D5:3.4~|0:B4:.9 1:D5:.9 2:G5:1.9~|0:E5:.9 1:D5:.9 2:B4:1.9~|0:A4:.9 1:C5:.9 2:F#5:.9 3:A5:.9|0:G5:3.4~'''
    tr=[(0,'kick',.6),(2,'kick',.58)]+[(k*.25,'ghost',.13+.05*(k%2==0)) for k in range(16) if k%4!=2]+[(b,'ghost',.36) for b in(.5,1.5,2.5,3.5)];lt=[(0,'kick',.5),(2,'kick',.48),(1,'rim',.4),(3,'rim',.42)]
    roll(0,'G G G G',.6);bass(s,'acoustic_bass',2,'G G','two',.8);drums(s,2,2,lt,1,True)
    for at,t,c,k in [(4,T,A,'a'),(12,T,A,'a2'),(20,U,B,'b'),(28,FD,A,'f'),(36,None,A,'j'),(44,U,B,'b'),(52,T,A,'z')]:
        bass(s,'acoustic_bass',at,c,'two' if k!='z' else 'root8',.84);chords(s,'chop','acoustic_guitar_steel',at,c,chop,.55,.45)
        roll(at,c,.62 if k!='j' else .85);drums(s,at,8,lt if k in('a','j') else tr,1,True,k in('b','z'))
        if t is T or t is U:mel(s,'gtr','acoustic_guitar_steel',at,t,.84,.1,0,.06)
        if k=='f':mel(s,'fid','fiddle',at,t,.62,.2,0,.2)
        if k in('b','z') and at>40:mel(s,'fid','fiddle',at,'0:G4:3.6~|0:E4:3.6~|0:D4:3.6~|0:F#4:3.6~|0:G4:3.6~|0:E4:3.6~|0:F#4:3.6~|0:G4:3.6~' if k=='b' else '0:B4:3.6~|0:B4:3.6|0:C5:3.6~|0:B4:3.6|0:D5:3.6~|0:B4:3.6|0:A4:3.6~|0:G4:3.6~',.5,.25,0,.2)
    roll(60,'C D',.62);bass(s,'acoustic_bass',60,'C D','two',.84);mel(s,'gtr','acoustic_guitar_steel',60,'0:E5:.5 .5:D5:.5 1:C5:.5 1.5:A4:.5 2:G4:.5 2.5:A4:.5 3:C5:.5 3.5:E5:.5|0:D5:.5 .5:C5:.5 1:A4:.5 1.5:F#4:.5 2:D4:.5 2.5:E4:.5 3:F#4:.5 3.5:A4:.5|0:G4:.5 1:G4:.4! 2:G4:2~',.85,.1);chords(s,'chop','acoustic_guitar_steel',60,'C D',chop,.55,.45);drums(s,60,2,tr,1,True)
    for b in(0,1,2):s.strum('chop','acoustic_guitar_steel','G',s.t(62,b),v=.7,d=(.4 if b<2 else 3)*s.B,pan=.45);s.note('bass','acoustic_bass',31,s.t(62,b),(.4 if b<2 else 3)*s.B,.9);s.drum('kick',s.t(62,b),.6)
    s.note('banjo','banjo',55,s.t(62,2),2*s.B,.7,-.35);s.note('banjo','banjo',62,s.t(62,2)+.02,2*s.B,.7,-.35);s.note('banjo','banjo',67,s.t(62,2)+.04,2*s.B,.7,-.35)
    mixdown(s,'hairpin','Hairpin',dict(banjo=-24,chop=-25.5,bass=-20.5,drums=-25,gtr=-19.5,fid=-23.5),dict(banjo=lambda b:verb(np.array([peak(flt(flt(c,180,'high'),6000,'low',1),2500,1,-3) for c in b]),.9,.12),chop=lambda b:verb(warm(b),.9,.1),bass=low,drums=kit,gtr=lambda b:verb(warm(b),1.1,.14),fid=lambda b:verb(np.array([flt(c,4200,'low',1) for c in b]),2.0,.3,3400)),air=3,shape=((0,-3),(4,-1.5),(12,0),(20,1),(28,-1),(35.6,0),(36,-3.5),(43,-2),(44,1.2),(52,2),(62,2)))
# ==================================================== 5. slow, for the lamps
def headlamps():
    s=Song(76,52,.10,55);A='Dm7 Dm7 Bb F Gm Dm7 Bb A7';B='F C Gm Bb F C Bb A7'
    V={'Dm7':[50,57,60,65,69],'Bb':[46,58,62,65,69],'F':[53,57,60,65,69],'Gm':[43,58,62,65,70],'A7':[45,55,61,64,69],'C':[48,55,60,64,67]}
    def keys(at,seq,v=.5):
        for i,c in enumerate(seq.split()):
            for j,m in enumerate(V[c][1:]):s.note('keys','electric_piano_1',m,s.t(at+i,0)+j*.012,2.3*s.B,v,-.2,rel=.4);s.note('keys','electric_piano_1',m,s.t(at+i,2.5)+j*.010,1.3*s.B,v*.7,-.2,rel=.4)
    def arp(at,seq,v=.5):
        for i,c in enumerate(seq.split()):
            n=V[c]
            for b,k in((0,1),(.5,2),(1,3),(1.5,4),(2,3),(2.5,2),(3,3),(3.5,2)):s.note('arp','electric_guitar_clean',n[k],s.t(at+i,b),1.5*s.B,v*(1+s.rng.normal()*.08)*(1 if b%2==0 else .8),.45,rel=.3)
    T='''1:A4:.5 1.5:C5:.5 2:D5:1.8/~|0:C5:.5 .5:A4:.5 1:F4:.5 1.5:G4:.5 2:A4:1.8~|1:D5:.5 1.5:F5:.5 2:D5:.9 3:C5:.9|0:A4:2.6~|1:Bb4:.5 1.5:D5:.5 2:G5:1.4/~ 3.5:F5:.5|0:D5:.9 1:C5:.5 1.5:A4:.5 2:F4:1.8~|0:D4:.5 .5:F4:.5 1:Bb4:.9 2:A4:.5 2.5:G4:.5 3:F4:.9|0:E4:1.4~ 2:G4:.5 2.5:A4:.5 3:C#5:.9'''
    U='''0:F5:1.9/~ 2:C5:.9 3:A4:.9|0:G4:1.4 1.5:C5:.5 2:E5:1.8~|0:D5:1.9 2:Bb4:.9 3:D5:.9|0:F5:1.4/ 1.5:D5:.5 2:Bb4:1.8~|0:A4:.9 1:C5:.9 2:F5:.9 3:A5:.9|0:G5:2.6/~ 3:E5:.9|0:F5:.9 1:D5:.9 2:Bb4:.9 3:G4:.9|0:A4:3.2~'''
    dr=[(0,'kick',.52),(2.5,'kick',.4),(1.75,'kick',.24),(2,'rim',.44)]+[(b*.5,'hh',.24+.1*(b%2==0)) for b in range(8)];dr2=[(0,'kick',.58),(2.5,'kick',.46),(1.75,'kick',.28),(2,'snare',.42),(3.25,'ghost',.14)]+[(b*.5,'ride',.34+.1*(b%2==0)) for b in range(8)]
    arp(0,'Dm7 Bb Dm7 A7',.5);keys(2,'Dm7 A7',.42)
    for at,t,c,k in [(4,T,A,'a'),(12,T,A,'a2'),(20,U,B,'b'),(28,None,A,'h'),(36,U,B,'b'),(44,T,A,'z')]:
        keys(at,c,.48);bass(s,'electric_bass_finger',at,c,'slow',.78);drums(s,at,8,dr if k in('a','h') else dr2,1,k!='a',k=='b' and at>30)
        if k!='a2':arp(at,c,.46)
        if t:mel(s,'lead','electric_guitar_jazz',at,t,.72,.05,0,.12)
        if k=='h':mel(s,'harp','harmonica',at,'0:D4:.5 .5:F4:.5 1:A4:2.6~|1:C5:.5 1.5:A4:2.2~|0:Bb4:.9 1:D5:.9 2:F5:1.8/~|0:E5:.5 .5:C5:.5 1:A4:2.6~|0:G4:.9 1:Bb4:.9 2:D5:1.8~|0:F5:.9 1:D5:.5 1.5:C5:.5 2:A4:1.8~|0:Bb4:1.4 1.5:A4:.5 2:G4:.9 3:F4:.9|0:E4:3.2~',.55,.1,0,.24)
        if k=='z' or (k=='b' and at>30):mel(s,'harp','harmonica',at,'0:F4:3.5~|0:G4:3.5~|0:G4:3.5~|0:F4:3.5~|0:A4:3.5~|0:G4:3.5~|0:F4:3.5~|0:E4:3.5~' if k=='b' else '0:F4:3.5~|0:A4:3.5~|0:F4:3.5~|0:C5:3.5~|0:Bb4:3.5~|0:A4:3.5~|0:F4:3.5~|0:E4:3.4~',.4,-.25,0,.2)
    for j,m in enumerate([50,57,60,65,69]):s.note('keys','electric_piano_1',m,s.t(52,0)+j*.03,2.9,.5,-.2,rel=.4)
    s.note('bass','electric_bass_finger',38,s.t(52,0),2.8,.75);s.note('lead','electric_guitar_jazz',74,s.t(52,.5),2.6,.6,.05,vib=.12)
    mixdown(s,'headlamps','Headlamps',dict(keys=-23.5,arp=-26,bass=-20.5,drums=-24.5,lead=-20,harp=-24),dict(keys=lambda b:verb(trem(b,4.6,.2),1.6,.18),arp=lambda b:verb(echo(b,.592,.4,.28),2.2,.25),bass=low,drums=kit,lead=lambda b:verb(echo(amp(b,1.1,4000,1),.395,.3,.2),2.4,.28,3800),harp=lambda b:verb(np.array([flt(c,3800,'low',1) for c in b]),2.6,.36,3200)),-17,air=7,shape=((0,-3),(4,-2),(12,-.5),(20,1.2),(27.6,1),(28,-3),(35,-2),(36,1.8),(43.6,1.5),(44,0),(52,-1.5)))
if __name__=='__main__':
    for n in sys.argv[1:]:globals()[n]()
