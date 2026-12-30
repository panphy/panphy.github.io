# A small band made of recordings: notes from the FluidR3 set, drums from Virtuosity Drums. Songs are written in songs.py.
import numpy as np, subprocess, re, base64, os, glob, pickle, scipy.signal as S
from scipy.ndimage import map_coordinates
SR=44100
NN={'C':0,'D':2,'E':4,'F':5,'G':7,'A':9,'B':11}
def mid(s):
    m=re.match(r'([A-G])([#b]?)(-?\d)$',s);return NN[m[1]]+{'#':1,'b':-1,'':0}[m[2]]+12*(int(m[3])+1)
def dec(data):
    r=subprocess.run(['ffmpeg','-v','error','-i','pipe:0','-f','f32le','-ac','1','-ar',str(SR),'-'],input=data,capture_output=True).stdout;return np.frombuffer(r,np.float32)
_I={}
def inst(n):
    if n in _I:return _I[n]
    c=f'fl/{n}.pkl'
    if os.path.exists(c):_I[n]=pickle.load(open(c,'rb'));return _I[n]
    t=open(f'fl/{n}.js').read();o={}
    for k,b in re.findall(r'"([A-G]b?\d)": "data:audio/mp3;base64,([^"]+)"',t):
        if 28<=mid(k)<=88:
            x=dec(base64.b64decode(b));a=np.abs(x);i=np.argmax(a>a.max()*.02);o[mid(k)]=x[max(0,i-60):]
    pickle.dump(o,open(c,'wb'));_I[n]=o;return o
def flt(x,fc,typ='low',o=2):
    return S.sosfilt(S.butter(o,np.array(fc)/(SR/2),typ,output='sos'),x)
def peak(x,f,q,db):
    A=10**(db/40);w=2*np.pi*f/SR;al=np.sin(w)/(2*q);b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A];return S.lfilter(np.array(b)/a[0],np.array(a)/a[0],x)
class Song:
    def __init__(s,bpm,bars,swing=0,seed=1,beats=4):
        s.B=60/bpm;s.bars=bars;s.bpb=beats;s.N=int((bars*beats*s.B+4.5)*SR);s.rng=np.random.default_rng(seed);s.tr={};s.swing=swing;s.rr={}
    def t(s,bar,beat):
        f=beat%1
        if s.swing:  # eighths lean on the beat
            f=f*(1+s.swing) if f<=.5 else .5*(1+s.swing)+(f-.5)*(1-s.swing)
        return ((bar*s.bpb)+int(beat//1)+f)*s.B
    def buf(s,n):
        return s.tr.setdefault(n,np.zeros((2,s.N),np.float32))
    def add(s,name,x,t,g=1,pan=0):
        b=s.buf(name);i=int(max(0,t)*SR);n=min(len(x),s.N-i)
        if n<=0:return
        a=(pan+1)*np.pi/4;b[0,i:i+n]+=x[:n]*g*np.cos(a)*1.2;b[1,i:i+n]+=x[:n]*g*np.sin(a)*1.2
    def note(s,name,ins,m,t,d,v=.8,pan=0,slide=0,vib=0,cents=None,rel=.12,hum=.005,bend=None,dark=1):
        """d in seconds; slide: starts that many semitones off; vib: depth in semitones; bend: (semitones, seconds to get there)"""
        s.log=getattr(s,'log',[]);s.log.append((name,m+(bend[0] if bend else 0),t,d));I=inst(ins);k=min(I,key=lambda q:abs(q-m));x=I[k];c=s.rng.normal()*3 if cents is None else cents
        n=int((d+rel)*SR);tt=np.arange(n)/SR;p=np.full(n,float(m-k)+c/100)
        if slide:p+=slide*np.exp(-tt/.035)*(tt<.4)
        if bend:p+=bend[0]*np.clip((tt-bend[2] if len(bend)>2 else tt)/bend[1],0,1)
        if vib:p+=vib*np.sin(2*np.pi*(5.0+.3*s.rng.random())*tt)*np.clip((tt-.22)/.35,0,1)
        pos=np.cumsum(2**(p/12))-1;ok=pos<len(x)-2;pos=pos[ok];y=map_coordinates(x,[pos],order=3,mode='nearest').astype(np.float32)
        e=np.ones(len(y));r=int(rel*SR);q=int(d*SR)
        if len(y)>q:e[q:]=np.linspace(1,0,len(y)-q)**1.6
        f=len(y);e[-min(200,f):]*=np.linspace(1,0,min(200,f));y=y*e
        if dark and v<.95:y=flt(y,min(16000,1400+9000*v**1.5+m*14),'low',1)
        s.add(name,y,t+abs(s.rng.normal())*hum,(v**1.4),pan)
    # ---- drums
    def drum(s,kind,t,v=.7,g=1,pan=0):
        """v picks how hard it was hit; every hit takes another recording"""
        V='vd/Samples/';key=(kind,);n=s.rr[key]=s.rr.get(key,0)+1;q=lambda L:min(L,max(1,int(np.ceil(v*L))));mics=dict(oh=.75,mid=.55,room=.35)
        def f(pat):
            c=sorted(glob.glob(pat));return c[n%len(c)] if c else None
        out=None;L=[]
        if kind=='kick':L=[(f(f'{V}{m}/kick/*_kick_snon_vl{q(4)}_rr*'),a) for m,a in(('kickmic',1.15),('oh',.35),('mid',.5),('room',.3))]
        elif kind in('snare','rim','stick','ghost'):
            nm={'snare':('center',36),'ghost':('offcenter',36),'rim':('crossstick',16),'stick':('rimshot',12)}[kind];k=min(nm[1],max(1,int(v*nm[1])+(n%3)-1)) 
            L=[(f(f'{V}{m}/snare/*_snare_{nm[0]}_vl{k}.*'),a) for m,a in(('snaremic',.9),('oh',.6),('mid',.5),('room',.4))]
        elif kind in('hh','hhopen','hh34','hhhalf'):
            nm={'hh':'closed','hhopen':'open','hh34':'34','hhhalf':'half'}[kind];L=[(f(f'{V}{m}/hh/*_hh_{nm}_vl{q(4)}_rr*'),a) for m,a in(('oh',.8),('mid',.35),('room',.2))]
        elif kind in('ride','bell'):L=[(f(f'{V}{m}/ride/*_ride_{kind}_vl{q(3)}_rr*'),a) for m,a in(('oh',.8),('mid',.35),('room',.2))]
        elif kind=='crash':L=[(f(f'{V}{m}/crash/*_crash_crash_vl{q(3)}_rr*'),a) for m,a in(('oh',.7),('mid',.3),('room',.25))]
        elif kind in('htom','ltom'):L=[(f(f'{V}{m}/{kind}/*_{kind}_center_vl{max(1,int(v*16))}.*'),a) for m,a in(('oh',.8),('mid',.6),('room',.3))]
        elif kind in('shakeD','shakeU'):L=[(f(f'{V}perc/close/shaker/LShaker_Shake1{kind[-1]}_rr*'),.9)]
        elif kind=='tamb':L=[(f(f'{V}perc/close/tambourine/*'),.8)]
        for p,a in L:
            if not p:continue
            x=wav(p)
            if out is None:out=np.zeros((2,0))
            if x.shape[1]>out.shape[1]:out=np.pad(out,((0,0),(0,x.shape[1]-out.shape[1])))
            out[:,:x.shape[1]]+=x*a
        if out is None:raise SystemExit('no recording for '+kind)
        b=s.buf('drums' if kind not in('shakeD','shakeU','tamb') else 'perc');i=int(max(0,t+s.rng.normal()*.003)*SR);m=min(out.shape[1],s.N-i)
        if m>0:b[0,i:i+m]+=out[0,:m]*g*(1-max(0,pan));b[1,i:i+m]+=out[1,:m]*g*(1+min(0,pan))
    # ---- guitar strums
    def strum(s,name,ins,ch,t,up=False,v=.7,d=1.2,pan=0,gap=.013,top=None,mute=False,cap=0):
        fr=SHAPES[ch];st=[40,45,50,55,59,64];N=[a+int(f,16)+cap for a,f in zip(st,fr) if f!='x']
        if up:N=N[::-1][:top or 4]
        elif top:N=N[-top:]
        for i,m in enumerate(N):s.note(name,ins,m,t+i*gap*(1+.25*s.rng.normal()*.5),(.07 if mute else d),v*(1-.05*i)*(1+.06*s.rng.normal()),pan,rel=.05 if mute else .15,hum=.002)
_W={}
def wav(p):
    if p not in _W:
        r=subprocess.run(['ffmpeg','-v','error','-i',p,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout;x=np.frombuffer(r,np.float32).reshape(-1,2).T.copy();n=x.shape[1];f=min(2000,n);x[:,-f:]*=np.linspace(1,0,f);_W[p]=x
    return _W[p]
SHAPES=dict(Em='022000',Em7='022030',G='320033',G7='320001',D='xx0232',Dsus='xx0233',D7='xx0212',C='x32010',Cadd='x32033',C7='x32310',Am='x02210',Am7='x02010',A='x02220',A7='x02020',E='022100',E7='020100',B7='x21202',Bm='x24432',Fsm='244222',Dm='xx0231',Dm7='xx0211',F='133211',Bb='x13331',Gm='355333',A9='x02423',Asus='x02230',Fmaj='xx3210',D9='x54555',E9='076777')
# ---- effects
def ir(sec,dark,seed,pre=.012,low=180):
    r=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;o=[]
    for c in(0,1):
        x=r.normal(size=n)*np.exp(-t*6.9/sec);x=flt(x,dark,'low',1);x=flt(x,low,'high',1);p=int(pre*SR);x=np.concatenate([np.zeros(p),x])
        for k in range(7):x[p+int(r.uniform(.002,.045)*SR)]+=r.choice([-1,1])*6*np.exp(-k*.3)
        o.append(x/np.sqrt((x**2).sum()))
    return np.array(o)
def verb(b,sec=1.4,wet=.2,dark=4500,seed=3,pre=.012):
    h=ir(sec,dark,seed,pre);w=np.array([S.fftconvolve(b[c],h[c])[:b.shape[1]] for c in(0,1)]);return b+w*wet
def echo(b,t,fb=.35,wet=.25,dark=2600):
    d=int(t*SR);o=np.zeros_like(b);x=b.copy();g=wet
    for k in range(1,6):
        x=np.array([flt(np.concatenate([np.zeros(d),x[c]])[:b.shape[1]],dark,'low',1) for c in(0,1)]);o+=x[::(-1 if k%2 else 1)]*g;g*=fb
    return b+o
def amp(b,drive=2,cab=4600,mids=2):
    p=np.percentile(np.abs(b),99.7)+1e-9;x=b/p;x=np.tanh(x*drive+.12)-np.tanh(.12);x=np.array([peak(flt(flt(c,95,'high'),cab,'low',3),900,.8,mids) for c in x]);return x*p/np.tanh(drive)*1.1
def trem(b,hz,depth):
    t=np.arange(b.shape[1])/SR;return b*(1-depth*(.5+.5*np.sin(2*np.pi*hz*t)))
def comp(b,th=-18,ratio=3,att=.008,rel=.14,make=0):
    e=np.abs(b).max(0);k=64;e=e[:len(e)//k*k].reshape(-1,k).max(1);o=np.zeros_like(e);a,r=np.exp(-k/SR/att),np.exp(-k/SR/rel);y=0
    for i,v in enumerate(e):
        y=a*y+(1-a)*v if v>y else r*y+(1-r)*v;o[i]=y
    db=20*np.log10(o+1e-9);g=np.where(db>th,(th-db)*(1-1/ratio),0);g=np.interp(np.arange(b.shape[1])/k,np.arange(len(g)),g);return b*10**((g+make)/20)
def rms(b):
    x=np.abs(b).max(0);x=x[x>x.max()*.03];return np.sqrt((x**2).mean())+1e-9
def lev(b,db):return b*10**(db/20)/rms(b)
def shelf(x,f,db):
    return x+np.array([flt(c,f,'high',1) for c in x])*(10**(db/20)-1)
def master(mix,name,title,lufs=-16.5,air=0):
    x=np.array([flt(c,32,'high') for c in mix]);x=shelf(x,4500,air);x=comp(x,20*np.log10(rms(x))+5,1.6,.02,.2);x=x/np.abs(x).max();x=np.tanh(x*1.25)/np.tanh(1.25)*.89
    n=x.shape[1];k=int(.5*SR);q=np.where(np.abs(x).max(0)>.0015)[0][-1];x=x[:,:min(n,q+k)];x[:,-k:]*=np.linspace(1,0,k)
    os.makedirs('out',exist_ok=True);p=f'out/{name}.wav';subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ac','2','-ar',str(SR),'-i','-',p],input=x.T.astype(np.float32).tobytes())
    r=subprocess.run(['ffmpeg','-hide_banner','-i',p,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,text=True).stderr;I=float(re.findall(r'I:\s+(-?[\d.]+) LUFS',r)[-1]);LRA=re.findall(r'LRA:\s+([\d.]+)',r)[-1];g=lufs-I
    subprocess.run(['ffmpeg','-y','-v','error','-i',p,'-af',f'volume={g}dB,alimiter=limit=0.89','-metadata',f'title={title}','-metadata','artist=PanPhy Games','-c:a','libmp3lame','-b:a','128k',f'out/{name}.mp3'])
    print(f'{title}: {x.shape[1]/SR:.0f} s, {I:.1f} LUFS before, range {LRA}, {os.path.getsize(f"out/{name}.mp3")/1e6:.1f} MB')
