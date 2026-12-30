import sys;from songs import *
def riff(s,bar,txt,n=1,ins='overdriven_guitar',name='g',v=.75,power=True,wide=.62,oc=0,palm=.55):
    """'beat:note:beats' per bar. A chunk of low guitar, played twice, once for each side. Marks: . damped, ! dug in"""
    B=txt.strip().split('|')
    for k in range(n):
        for i,b in enumerate(B):
            for w in b.split():
                q,m,l=w.split(':');mk=l.lstrip('0123456789.')if not l.endswith('.') else '.';l=float(l.rstrip('.!') or 1);q=float(q);m=mid(m)+12*oc
                damp='.' in mk;d=l*s.B*(palm if damp else .97);g=v*(.8 if damp else 1.08 if '!' in mk else 1)
                for side in(-1,1):
                    for x in((0,7,12) if power and not damp else (0,7) if power else (0,)):s.note(f'{name}{"l" if side<0 else "r"}',ins,m+x,s.t(bar+k*len(B)+i,q),d,g*(1+s.rng.normal()*.05)*(1 if x!=12 else .7),side*wide,rel=.05,hum=.006,cents=s.rng.normal()*4+side*3)
ROCK=[(0,'kick',.85),(1,'snare',.85),(2,'kick',.8),(2.5,'kick',.62),(3,'snare',.88)]+[(b/2,'hh',.62 if b%2==0 else .42) for b in range(8)]
OPEN=[(0,'kick',.9),(1,'snare',.9),(1.5,'kick',.6),(2,'kick',.82),(2.5,'kick',.66),(3,'snare',.92)]+[(b,'crash' if b==0 else 'hhopen',.5) for b in range(4)]
RIDE=[(0,'kick',.85),(1,'snare',.85),(1.75,'kick',.5),(2,'kick',.8),(3,'snare',.88),(3.5,'kick',.55)]+[(b/2,'ride',.62 if b%2==0 else .45) for b in range(8)]
def eighths(s,bar,seq,ins='electric_bass_finger',v=.85):
    for i,c in enumerate(seq.split()):
        r=ROOT(c);r=r-12 if r>=48 else r
        for j in range(8):s.note('bass',ins,r+(12 if j==7 and i%2 else 0),s.t(bar+i,j*.5),.46*s.B,v*(1 if j%2==0 else .82),0,rel=.05,cents=0)
# ==================================================== against the clock: fast road rock in A
def full_send():
    s=Song(158,86,0,71)
    R='0:A2:.5. .5:A2:.5. 1:C3:.5! 1.5:A2:.5. 2:D3:.5! 2.5:A2:.5. 3:E3:.5! 3.5:D3:.5|0:A2:.5. .5:A2:.5. 1:C3:.5! 1.5:A2:.5. 2:G2:1! 3:G2:.5. 3.5:G#2:.5'
    C='0:F2:1.5! 1.5:F2:.5. 2:F2:.5 2.5:F2:.5. 3:F2:.5 3.5:F#2:.5|0:G2:1.5! 1.5:G2:.5. 2:G2:.5 2.5:G2:.5. 3:G2:.5 3.5:G#2:.5|0:A2:1.5! 1.5:A2:.5. 2:A2:.5 2.5:A2:.5. 3:G2:.5 3.5:A2:.5|0:A2:.5. .5:A2:.5. 1:C3:.5! 1.5:A2:.5. 2:D3:.5! 2.5:A2:.5. 3:C3:.5! 3.5:A2:.5'
    P='0:D3:3.4!|0:D3:1.5! 1.5:C3:.5 2:D3:1.4|0:A2:3.4!|0:A2:1.5! 1.5:G2:.5 2:A2:1.4|0:D3:3.4!|0:F3:1.4! 1.5:E3:.5 2:D3:1.4|0:E3:3.6!|0:E3:.5 .5:E3:.5. 1:E3:.5 1.5:E3:.5. 2:E3:.5! 2.5:E3:.5! 3:E3:.5! 3.5:E3:.5!'
    H="0:E5:.9/ 1:D5:.5 1.5:C5:.5 2:A4:1.4~|1:G4:.5 1.5:A4:.5 2:C5:.5 2.5:D5:.5 3:C5:.5 3.5:A4:.5|0:E5:.9/ 1:G5:.5 1.5:E5:.5 2:D5:1.4~|1:C5:.5 1.5:D5:.5 2:C5:.5 2.5:A4:.5 3:G4:.5 3.5:A4:.5|0:E5:.9/ 1:D5:.5 1.5:C5:.5 2:A4:1.4~|1:G4:.5 1.5:A4:.5 2:C5:.5 2.5:D5:.5 3:E5:.5 3.5:G5:.5|0:A5:1.9/~ 2:G5:.5 2.5:E5:.5 3:D5:.5 3.5:C5:.5|0:A4:2.4~"
    K="0:C5:1.4/ 1.5:A4:.5 2:C5:.9 3:F5:.9|0:D5:1.4/ 1.5:B4:.5 2:D5:.9 3:G5:.9|0:E5:1.9/~ 2:C5:.5 2.5:D5:.5 3:E5:.9|0:A5:1.4~ 1.5:G5:.5 2:E5:.9 3:D5:.9|0:C5:1.4/ 1.5:A4:.5 2:C5:.9 3:F5:.9|0:D5:1.4/ 1.5:G5:.5 2:B5:.9 3:G5:.9|0:A5:3.4/~|1:E5:.5 1.5:G5:.5 2:A5:1.4~"
    S="0:A4:.5 .5:C5:.5 1:D5:.5^ 1.5:C5:.5 2:A4:.5 2.5:G4:.5 3:A4:.5 3.5:C5:.5|0:D5:.5 .5:E5:.5 1:G5:1.4^~ 2.5:E5:.5 3:D5:.5 3.5:C5:.5|0:E5:.5 .5:G5:.5 1:A5:.5 1.5:G5:.5 2:E5:.5 2.5:D5:.5 3:C5:.5 3.5:A4:.5|0:C5:.5' .5:A4:.5 1:G4:.5 1.5:A4:1.9~ 3.5:E5:.5|0:A5:.5! .5:E5:.5 1:A5:.5! 1.5:E5:.5 2:G5:.5! 2.5:D5:.5 3:G5:.5! 3.5:D5:.5|0:E5:.5! .5:C5:.5 1:E5:.5! 1.5:C5:.5 2:D5:.5! 2.5:A4:.5 3:C5:.5! 3.5:G4:.5|0:A4:.5 .5:C5:.5 1:D5:.5 1.5:E5:.5 2:G5:.5 2.5:A5:.5 3:C6:.9^|0:A5:3.2~"
    X=lambda n:' '.join(['A A']*(n//2));cho='F G A A F G A A'
    drums(s,0,2,[(b,'hh',.6) for b in range(4)],.8,True);riff(s,0,R,2,v=.6);drums(s,2,2,ROCK,.85,True);eighths(s,2,'A A')
    for at,mel1 in((4,None),(12,H)):
        riff(s,at,R,4);eighths(s,at,X(8));drums(s,at,8,ROCK,1,True,True)
        if mel1:mel(s,'lead','electric_guitar_clean',at,mel1,.86,.05,0,.2)
    def chorus(at,k=1):
        riff(s,at,C,2,v=.8);eighths(s,at,cho,v=.92);drums(s,at,8,OPEN,1,True,True);mel(s,'lead','electric_guitar_clean',at,K,.9,.05,0,.22)
        for i,c in enumerate(cho.split()):
            for m in {'F':(60,65,69),'G':(62,67,71),'A':(61,64,69)}[c]:s.note('org','drawbar_organ',m,s.t(at+i,0),3.7*s.B,.55,-.3 if i%2 else .3,rel=.1)
    chorus(20);riff(s,28,R,4);eighths(s,28,X(8));drums(s,28,8,RIDE,1,True,True);mel(s,'lead','electric_guitar_clean',28,H,.86,.05,0,.2);chorus(36)
    # half-time breath, then the solo
    riff(s,44,P,1,v=.8);bass(s,'electric_bass_finger',44,'D D A A D D E E','slow',.9);drums(s,44,7,[(0,'kick',.85),(2,'snare',.9),(3.5,'kick',.5)]+[(b,'ride',.55) for b in range(4)],1,False,True)
    for j in range(16):s.drum('snare',s.t(51,j*.25),.25+.6*j/16)
    riff(s,52,R,4,v=.72);eighths(s,52,X(8));drums(s,52,8,RIDE,1,True,True);mel(s,'lead','electric_guitar_clean',52,S,.95,.05,0,.22)
    riff(s,60,R,2,v=.6);drums(s,60,4,[(0,'kick',.8),(1,'kick',.7),(2,'kick',.8),(3,'kick',.75)]+[(b+.5,'hhopen',.45) for b in range(4)],.95,True,True);eighths(s,60,X(4),v=.8)
    chorus(64);chorus(72);riff(s,80,R,2,v=.8);eighths(s,80,X(4));drums(s,80,4,ROCK,1,True,True);mel(s,'lead','electric_guitar_clean',80,"|2:C5:.5 2.5:D5:.5 3:C5:.5 3.5:A4:.5||0:E5:.5 .5:G5:.5 1:A5:2.4/~",.88,.05)
    riff(s,84,'0:A2:3.6!',1,v=.9);s.note('bass','electric_bass_finger',33,s.t(84,0),3.4*s.B,.95);s.drum('kick',s.t(84,0),.95);s.drum('crash',s.t(84,0),.85,.8);s.note('lead','electric_guitar_clean',81,s.t(84,0),3.2*s.B,.8,.05,vib=.25)
    g=lambda b:verb(amp(b,2.6,4300,3),.6,.07)
    mixdown(s,'full_send','Full Send',dict(gl=-24,gr=-24,bass=-20.5,drums=-18.5,lead=-19.5,org=-29),dict(gl=g,gr=g,bass=low,drums=kit,org=lambda b:verb(amp(b,1.4,4200,1),1.0,.15),lead=lambda b:verb(echo(amp(b,3.6,4600,4),.285,.25,.16),1.1,.15,4200)),-15.2,3)
# ==================================================== three trucks: slow, heavy and uneasy, in D
def dig_in():
    s=Song(88,60,0,83)
    R='0:D2:.75! .75:D2:.25. 1:D2:.5. 1.5:F2:.5! 2:D#2:.5! 2.5:D2:.5. 3:D2:.5. 3.5:C2:.5!|0:D2:.75! .75:D2:.25. 1:D2:.5. 1.5:G#2:.5! 2:G2:.5! 2.5:F2:.5! 3:D#2:1!'
    Q='0:A#1:1.5! 1.5:A#1:.25. 1.75:A#1:.25. 2:A#1:1.5! 3.5:B1:.5|0:C2:1.5! 1.5:C2:.25. 1.75:C2:.25. 2:C2:1.5! 3.5:C#2:.5|0:D2:1.5! 1.5:D2:.25. 1.75:D2:.25. 2:F2:1! 3:D#2:1!|0:D2:.75! .75:D2:.25. 1:D2:.5. 1.5:D2:.5. 2:C2:1! 3:C#2:1!'
    HV=[(0,'kick',.95),(.75,'kick',.55),(1.5,'kick',.8),(2,'snare',.95),(3.5,'kick',.75)]+[(b,'hhopen' if b in(0,2) else 'hhhalf',.5) for b in range(4)]
    HF=[(0,'kick',.95),(.75,'kick',.6),(1.5,'kick',.82),(2,'snare',1),(2.75,'kick',.5),(3.5,'kick',.8)]+[(b,'crash' if b==0 else 'ride',.6) for b in range(4)]
    def pulse(at,n,v=.5,seq='D2 D2 D2 D#2'):
        N=seq.split()
        for i in range(n):
            for j in range(16):s.note('cel','cello',mid(N[i%len(N)])+(12 if j%8==6 else 0),s.t(at+i,j*.25),.2*s.B,v*(1 if j%4==0 else .68),-.15,rel=.05,hum=.004)
    def taiko(at,n,v=.8):
        for i in range(n):
            for b,g in((0,1),(1.5,.6),(2.5,.7),(3.25,.45),(3.5,.55)):s.note('tai','taiko_drum',36 if b in(0,2.5) else 41,s.t(at+i,b),1.6*s.B,v*g,.1 if b in(0,2.5) else -.25,rel=.3,cents=0)
    def drone(at,n,m,v=.4):s.note('str','tremolo_strings',mid(m),s.t(at,0),(n*4-.3)*s.B,v,.25,rel=.5);s.note('str','tremolo_strings',mid(m)+7,s.t(at,0),(n*4-.3)*s.B,v*.8,-.35,rel=.5)
    def lows(at,seq):
        for i,c in enumerate(seq.split()):
            m=mid(c)
            for b,l,g in((0,.7,1),(.75,.6,.75),(1.5,.45,.9),(2,1.3,.95),(3.5,.45,.85)):s.note('bass','electric_bass_finger',m if m>=28 else m+12,s.t(at+i,b),l*s.B,.92*g,0,rel=.06,cents=0)
    HA="0:A4:2.4/~ 2.5:G#4:.5 3:A4:.9|0:D5:1.4/~ 1.5:C5:.5 2:A4:1.9~|0:F5:1.9^~ 2:D#5:.5 2.5:D5:.5 3:C5:.9|0:D5:3.4~|0:A4:1.4/~ 1.5:C5:.5 2:D5:1.4~ 3.5:D#5:.5|0:F5:1.4/~ 1.5:D#5:.5 2:D5:1.9~|0:C5:.9 1:A4:.9 2:G#4:.9 3:G4:.9|0:F4:.9 1:D#4:.9 2:D4:1.9~"
    LD="0:D5:.5! .5:F5:.5 1:G5:.9^ 2:F5:.5 2.5:D5:.5 3:C5:.5 3.5:D5:.5|0:G#5:1.4!~ 1.5:G5:.5 2:F5:.5 2.5:D5:.5 3:D#5:.9|0:D5:.25 .25:F5:.25 .5:A5:.9/~ 1.5:C6:.5 2:A5:1.4~ 3.5:G5:.5|0:A5:2.4^~ 2.5:F5:.5 3:D#5:.5 3.5:D5:.5|0:D6:1.4/~ 1.5:C6:.5 2:A5:.9 3:F5:.9|0:G#5:.9/ 1:G5:.5 1.5:F5:.5 2:D5:1.4~ 3.5:C5:.5|0:D5:.5 .5:D#5:.5 1:F5:.5 1.5:G5:.5 2:G#5:.5 2.5:A5:.5 3:C6:.9^|0:D6:3.4~"
    drone(0,4,'D3',.35);taiko(0,4,.7);pulse(2,2,.4)
    riff(s,4,R,1,'distortion_guitar',v=.7,palm=.42);taiko(4,4,.8);riff(s,6,R,1,'distortion_guitar',v=.72,palm=.42);lows(6,'D2 D2');drums(s,7,1,[(2,'htom',.6),(2.5,'htom',.65),(3,'ltom',.7),(3.5,'ltom',.8)],1,False)
    for at in(8,12):riff(s,at,R,2,'distortion_guitar',v=.8,palm=.42);lows(at,'D2 D2 D2 D2');drums(s,at,4,HV,1,True,True)
    # the harmonica, over a pulse that will not let go
    pulse(16,8,.62);drone(16,8,'D3',.3);lows(16,'D2 D2 D2 D2 D2 D2 D2 D2');drums(s,16,8,[(0,'kick',.8),(1.5,'kick',.5),(2,'stick',.6),(3.5,'kick',.55)]+[(b/2,'hh',.42 if b%2==0 else .28) for b in range(8)],1,True,False);mel(s,'harp','harmonica',16,HA,.8,.05,0,.35)
    for at in(24,28):riff(s,at,Q,1,'distortion_guitar',v=.82,palm=.42);lows(at,'A#1 C2 D2 D2');drums(s,at,4,HF,1,True,True);drone(at,4,'D4' if at==24 else 'F4',.32)
    # nearly nothing: a clock, a heartbeat
    pulse(32,8,.42,'D2 D2 D#2 D2');taiko(32,8,.5);drone(32,4,'D4',.22);drone(36,4,'D#4',.28)
    for i in range(8):
        for b in range(4):s.drum('stick' if i>3 else 'hh',s.t(32+i,b),.2+.03*i)
    mel(s,'harp','harmonica',32,"|2:G#4:1.8/~||2:D#5:1.8/~||1:A4:.9 2:G#4:1.8~||0:D5:.9 1:D#5:2.4~",.62,-.1,0,.4)
    for j in range(16):s.drum('ltom' if j<8 else 'snare',s.t(39,j*.25),.3+.6*j/16)
    for at in(40,44):riff(s,at,R,2,'distortion_guitar',v=.86,palm=.42);lows(at,'D2 D2 D2 D2');drums(s,at,4,HF,1,True,True)
    pulse(40,8,.6);mel(s,'lead','electric_guitar_clean',40,LD,.95,.05,0,.28)
    for at in(48,52):riff(s,at,Q,1,'distortion_guitar',v=.88,palm=.42);lows(at,'A#1 C2 D2 D2');drums(s,at,4,HF,1,True,True);drone(at,4,'F4' if at==48 else 'A4',.36);taiko(at,4,.6)
    mel(s,'harp','harmonica',48,"0:D5:3.2/~|0:E5:3.2/~|0:F5:1.9~ 2:D#5:1.8~|0:D5:3.2~|0:F5:3.2/~|0:G5:3.2/~|0:A5:1.9/~ 2:G#5:1.8~|0:A5:3.2~",.78,.05,0,.35)
    riff(s,56,'0:D2:.75! .75:D2:.25. 1:D2:.5. 1.5:F2:.5! 2:D#2:.5! 2.5:D2:.5. 3:D2:.5. 3.5:C2:.5!|0:D2:3.6!',1,'distortion_guitar',v=.9,palm=.42);lows(56,'D2');drums(s,56,1,HV,1,False,True);s.note('bass','electric_bass_finger',38,s.t(57,0),3.4*s.B,.95);s.drum('kick',s.t(57,0),1);s.drum('crash',s.t(57,0),.9,.8);taiko(57,1,.9);drone(57,1,'D3',.4)
    g=lambda b:verb(np.array([peak(flt(c,70,'high'),1500,.8,-2) for c in amp(b,1.6,4000,2)]),.7,.08)
    mixdown(s,'dig_in','Dig In',dict(gl=-22.5,gr=-22.5,bass=-19.5,drums=-18.5,cel=-26,str=-29,tai=-22,harp=-21.5,lead=-20.5),dict(gl=g,gr=g,bass=low,drums=kit,cel=lambda b:verb(b,1.2,.15),str=lambda b:verb(b,2.4,.3),tai=lambda b:verb(b,1.8,.25),harp=lambda b:verb(echo(amp(b,2.4,3600,2),.34,.35,.22),2.2,.28,3200),lead=lambda b:verb(echo(amp(b,4,4300,4),.34,.3,.2),1.6,.2,3800)),-15.2,3)
# ==================================================== against the clock: a galloping surf-rock run in E minor
def last_gate():
    s=Song(172,88,0,97)
    G='0:E2:.5! .5:E2:.25. .75:E2:.25. 1:E2:.5. 1.5:E2:.25. 1.75:E2:.25. 2:G2:.5! 2.5:G2:.25. 2.75:G2:.25. 3:A2:.5! 3.5:B2:.5|0:E2:.5! .5:E2:.25. .75:E2:.25. 1:E2:.5. 1.5:E2:.25. 1.75:E2:.25. 2:D2:.5! 2.5:D2:.25. 2.75:D2:.25. 3:D#2:.5! 3.5:D#2:.5'
    C='0:C2:1.5! 1.5:C2:.5. 2:C2:.5. 2.5:C2:.5. 3:C2:.5! 3.5:C#2:.5|0:D2:1.5! 1.5:D2:.5. 2:D2:.5. 2.5:D2:.5. 3:D2:.5! 3.5:D#2:.5|0:E2:1.5! 1.5:E2:.5. 2:E2:.5. 2.5:E2:.5. 3:E2:.5! 3.5:E2:.5|0:G2:1! 1:F#2:1! 2:E2:1! 3:D2:1!'
    H="0:E4:.5 .5:G4:.5 1:B4:1.4/~ 2.5:A4:.5 3:G4:.5 3.5:A4:.5|0:B4:1.4~ 1.5:D5:.5 2:B4:.5 2.5:A4:.5 3:G4:.9|0:E4:.5 .5:G4:.5 1:B4:1.4/~ 2.5:D5:.5 3:E5:.5 3.5:D5:.5|0:B4:2.9~|0:E5:.9/ 1:D5:.5 1.5:B4:.5 2:A4:.5 2.5:B4:.5 3:D5:.9|0:B4:.9 1:A4:.5 1.5:G4:.5 2:E4:1.4~|0:G4:.5 .5:A4:.5 1:B4:.5 1.5:D5:.5 2:E5:.5 2.5:G5:.5 3:F#5:.5 3.5:D5:.5|0:E5:2.9/~"
    K="0:G5:1.4/ 1.5:E5:.5 2:C5:.9 3:E5:.9|0:F#5:1.4/ 1.5:D5:.5 2:A4:.9 3:D5:.9|0:E5:2.4/~ 3:B4:.5 3.5:D5:.5|0:E5:.5 .5:D5:.5 1:B4:.9 2:G4:.9 3:F#4:.9|0:G5:1.4/ 1.5:E5:.5 2:C5:.9 3:G5:.9|0:A5:1.4/ 1.5:F#5:.5 2:D5:.9 3:F#5:.9|0:G5:1.4/ 1.5:F#5:.5 2:E5:.9 3:D5:.9|0:B4:.9 1:D5:.9 2:E5:1.8~"
    TR="".join(f"{b/4}:{n}:.25 " for b,n in enumerate(("B4 "*4+"D5 "*4+"E5 "*4+"D5 "*4).split()))
    SURF=[(0,'kick',.85),(1,'snare',.85),(1.5,'kick',.55),(2,'kick',.8),(2.5,'kick',.55),(3,'snare',.9),(3.5,'ghost',.3)]+[(b/2,'ride',.6 if b%2==0 else .42) for b in range(8)]
    TOM=[(0,'kick',.8),(0,'ltom',.7),(.5,'ltom',.45),(1,'htom',.65),(1.5,'ltom',.5),(2,'kick',.8),(2,'ltom',.7),(2.5,'htom',.5),(3,'htom',.7),(3.5,'htom',.55)]
    X=lambda n:' '.join(['E']*n);cho='C D E E C D E E'
    drums(s,0,4,TOM,.85,True);eighths(s,2,'E E',v=.8);mel(s,'lead','electric_guitar_clean',0,'|'.join([TR]*2),.6,.05,0,0)
    riff(s,4,G,4);eighths(s,4,X(8));drums(s,4,8,ROCK,1,True,True)
    def verse(at,r=1):
        riff(s,at,G,4,v=.68);eighths(s,at,X(8));drums(s,at,8,SURF,1,True,True);mel(s,'lead','electric_guitar_clean',at,H,.88,.05,0,.24)
    def chorus(at):
        riff(s,at,C,2,v=.82);eighths(s,at,cho,v=.92);drums(s,at,8,OPEN,1,True,True);mel(s,'lead','electric_guitar_clean',at,K,.92,.05,0,.24)
        for i,c in enumerate(cho.split()):
            for m in {'C':(60,64,67),'D':(62,66,69),'E':(59,64,67)}[c]:s.note('org','drawbar_organ',m,s.t(at+i,0),3.7*s.B,.55,-.3 if i%2 else .3,rel=.1)
    verse(12);chorus(20);verse(28);chorus(36)
    # toms and a low guitar, then it all comes back
    drums(s,44,8,TOM,.95,True,True);eighths(s,44,'E E E E E E E E',v=.75);mel(s,'lead','electric_guitar_clean',44,"0:E4:3.4/~|0:G4:1.9~ 2:F#4:1.8|0:E4:3.4~|0:D4:1.9 2:D#4:1.8~|0:E4:1.9 2:G4:1.8|0:B4:3.4/~",.8,.05,0,.3);mel(s,'lead','electric_guitar_clean',50,'|'.join([TR]*2),.75,.05,0,0)
    riff(s,52,G,4,v=.75);eighths(s,52,X(8));drums(s,52,8,SURF,1,True,True)
    mel(s,'harp','harmonica',52,"0:E5:1.4/~ 1.5:D5:.5 2:B4:1.4~|1:A4:.5 1.5:B4:.5 2:D5:1.4~|0:E5:.5 .5:G5:.5 1:E5:1.4/~ 3:D5:.9|0:B4:2.4~|0:G5:1.4/~ 1.5:E5:.5 2:D5:.5 2.5:B4:.5 3:D5:.9|0:E5:1.9~ 2.5:D5:.5 3:B4:.9|0:A4:.5 .5:B4:.5 1:D5:.5 1.5:E5:.5 2:G5:1.4/~|0:E5:2.9~",.82,.05,0,.3)
    chorus(60);chorus(68);riff(s,76,G,4,v=.8);eighths(s,76,X(8));drums(s,76,8,ROCK,1,True,True);mel(s,'lead','electric_guitar_clean',76,"0:E5:.5 .5:D5:.5 1:B4:1.4~||0:E5:.5 .5:D5:.5 1:B4:1.4~||0:E5:.5 .5:G5:.5 1:A5:1.4~||"+TR,.85,.05,0,.2)
    riff(s,84,'0:E2:3.6!',1,v=.9);s.note('bass','electric_bass_finger',28,s.t(84,0),3.4*s.B,.95);s.drum('kick',s.t(84,0),.95);s.drum('crash',s.t(84,0),.85,.8);s.note('lead','electric_guitar_clean',76,s.t(84,0),3.2*s.B,.8,.05,vib=.25)
    g=lambda b:verb(amp(b,2.4,4200,3),.6,.07)
    mixdown(s,'last_gate','Last Gate',dict(gl=-24,gr=-24,bass=-20.5,drums=-18.5,lead=-19.5,org=-29,harp=-20.5),dict(gl=g,gr=g,bass=low,drums=kit,org=lambda b:verb(amp(b,1.4,4200,1),1.0,.15),harp=lambda b:verb(echo(amp(b,2.2,3700,2),.26,.25,.15),1.2,.18,3200),lead=lambda b:verb(trem(echo(amp(b,2.2,4800,3),.26,.28,.18),7.6,.18),1.8,.24,4600)),-15.2,3)
# ==================================================== against the clock: a hard shuffle in G, harmonica out front
def flat_out():
    s=Song(148,80,.333,111)
    R='0:G2:.5! .5:G2:.5. 1:A#2:.5! 1.5:C3:.5. 2:G2:.5! 2.5:G2:.5. 3:F2:.5! 3.5:F#2:.5|0:G2:.5! .5:G2:.5. 1:A#2:.5! 1.5:C3:.5. 2:D3:.5! 2.5:C3:.5. 3:A#2:.5! 3.5:F2:.5'
    U='0:C3:.5! .5:C3:.5. 1:D#3:.5! 1.5:F3:.5. 2:C3:.5! 2.5:C3:.5. 3:A#2:.5! 3.5:B2:.5|0:G2:.5! .5:G2:.5. 1:A#2:.5! 1.5:C3:.5. 2:G2:.5! 2.5:G2:.5. 3:F2:.5! 3.5:F#2:.5|0:D3:1.4! 1.5:D3:.5. 2:C3:1.4! 3.5:C#3:.5|0:G2:.5! .5:G2:.5. 1:A#2:.5! 1.5:B2:.5. 2:C3:.5! 2.5:C#3:.5. 3:D3:.9!'
    SH=[(0,'kick',.88),(1,'snare',.85),(1.5,'kick',.45),(2,'kick',.82),(2.5,'kick',.5),(3,'snare',.9)]+[(b/2,'hh',.62 if b%2==0 else .40) for b in range(8)]
    RS=[(0,'kick',.88),(1,'snare',.88),(1.5,'kick',.5),(2,'kick',.82),(3,'snare',.92),(3.5,'kick',.5)]+[(b/2,'ride',.64 if b%2==0 else .42) for b in range(8)]
    H="0:D5:.9/ 1:C5:.5 1.5:A#4:.5 2:G4:1.4~|1.5:F4:.5 2:G4:.5 2.5:A#4:.5 3:C5:.9'|0:D5:.9/ 1:F5:.5 1.5:D5:.5 2:C5:.5 2.5:A#4:.5 3:G4:.9~|0:G4:2.4~|0:G5:1.4/~ 1.5:F5:.5 2:D#5:.5 2.5:C5:.5 3:A#4:.9|0:D5:.9/ 1:C5:.5 1.5:A#4:.5 2:G4:1.4~|0:A4:.9 1:C5:.5 1.5:D5:.5 2:F5:.9^ 3:D5:.9|0:G4:2.4~"
    S="0:G4:.5 .5:A#4:.5 1:C5:.5^ 1.5:A#4:.5 2:G4:.5 2.5:F4:.5 3:G4:.9~|0:A#4:.5 .5:C5:.5 1:D5:1.4/~ 2.5:F5:.5 3:D5:.5 3.5:C5:.5|0:G5:.5! .5:D5:.5 1:F5:.5! 1.5:D5:.5 2:C5:.5! 2.5:A#4:.5 3:C5:.5 3.5:D5:.5|0:G4:1.9~ 2.5:F4:.5 3:G4:.5 3.5:A#4:.5|0:C5:.5 .5:D#5:.5 1:G5:1.4/~ 2.5:F5:.5 3:D#5:.5 3.5:C5:.5|0:D5:.9^ 1:A#4:.5 1.5:G4:.5 2:A#4:.5 2.5:C5:.5 3:D5:.9~|0:F5:.5 .5:D5:.5 1:A5:.9^ 2:G5:.5 2.5:F5:.5 3:D5:.5 3.5:C5:.5|0:G5:2.9/~"
    def twelve(at,m,ins,name,pat,v=.86,vib=.24):
        riff(s,at,R,2,v=.74);riff(s,at+4,U,1,v=.76);eighths(s,at,'G G G G C G D G',v=.86);drums(s,at,8,pat,1,True,True)
        if m:mel(s,name,ins,at,m,v,.05,0,vib)
    drums(s,0,1,[(b,'stick',.5) for b in range(4)],1,False);riff(s,1,R,1,v=.6);drums(s,3,1,[(2,'snare',.6),(2.5,'htom',.6),(3,'htom',.7),(3.5,'ltom',.8)],1,False);eighths(s,3,'G',v=.8)
    twelve(4,None,None,None,SH);twelve(12,H,'harmonica','harp',SH,.84,.3);twelve(20,S,'electric_guitar_clean','lead',RS,.94);twelve(28,H,'harmonica','harp',OPEN,.88,.3)
    # stop and go
    for k in range(4):
        riff(s,36+2*k,'0:G2:.45! 1.5:A#2:.45! 3:C3:.45!|',1,v=.9);s.note('bass','electric_bass_finger',31,s.t(36+2*k,0),.5*s.B,.95);s.note('bass','electric_bass_finger',34,s.t(36+2*k,1.5),.5*s.B,.9);s.note('bass','electric_bass_finger',36,s.t(36+2*k,3),.5*s.B,.9)
        for b in(0,1.5,3):s.drum('kick',s.t(36+2*k,b),.9);s.drum('snare',s.t(36+2*k,b),.75)
        for b in range(8):s.drum('hh',s.t(37+2*k,b*.5),.35+.04*b)
    mel(s,'harp','harmonica',36,"|0:D5:.5 .5:F5:.5 1:G5:.9/ 2:F5:.5 2.5:D5:.5 3:C5:.9||0:D5:.5 .5:C5:.5 1:A#4:.9 2:G4:1.4~||0:G5:.5 .5:F5:.5 1:D5:.5 1.5:F5:.5 2:G5:1.4/~||0:A#4:.5 .5:C5:.5 1:D5:.5 1.5:F5:.5 2:G5:.5 2.5:A5:.5 3:A#5:.9",.88,.05,0,.3)
    twelve(44,S,'electric_guitar_clean','lead',OPEN,.96);twelve(52,H,'electric_guitar_clean','lead',RS,.9);twelve(60,H,'harmonica','harp',OPEN,.92,.3)
    for i,c in enumerate('G G G G C G D G'.split()*2):
        for m in {'G':(62,65,67),'C':(60,64,70),'D':(60,66,69)}[c]:s.note('org','drawbar_organ',m,s.t(52+i,0),3.6*s.B,.55,-.3 if i%2 else .3,rel=.1)
    riff(s,68,R,4,v=.8);eighths(s,68,'G G G G G G G G',v=.88);drums(s,68,8,SH,1,True,True);mel(s,'harp','harmonica',68,"|2:D5:.5 2.5:F5:.5 3:D5:.9||2:D5:.5 2.5:C5:.5 3:A#4:.9||2:D5:.5 2.5:F5:.5 3:G5:.9||0:G5:.5 .5:F5:.5 1:D5:.5 1.5:C5:.5 2:A#4:.5 2.5:C5:.5 3:D5:.9",.84,.05,0,.3)
    riff(s,76,'0:G2:3.6!',1,v=.9);s.note('bass','electric_bass_finger',31,s.t(76,0),3.4*s.B,.95);s.drum('kick',s.t(76,0),.95);s.drum('crash',s.t(76,0),.85,.8);s.note('harp','harmonica',79,s.t(76,0),3.0*s.B,.8,.05,vib=.3)
    g=lambda b:verb(amp(b,2.6,4200,3),.6,.07)
    mixdown(s,'flat_out','Flat Out',dict(gl=-24,gr=-24,bass=-20.5,drums=-18.5,lead=-19.5,org=-29,harp=-19.8),dict(gl=g,gr=g,bass=low,drums=kit,org=lambda b:verb(amp(b,1.4,4200,1),1.0,.15),harp=lambda b:verb(echo(amp(b,2.6,3700,2),.2,.25,.14),1.1,.16,3300),lead=lambda b:verb(echo(amp(b,3.6,4500,4),.3,.25,.15),1.1,.15,4200)),-15.2,3)
if __name__=='__main__':
    for n in sys.argv[1:]:globals()[n]()
