import sys;from band import *
for f in sys.argv[1:]:
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','1','-ar','44100','-'],capture_output=True).stdout,np.float32);X=np.abs(np.fft.rfft(x))**2;fr=np.fft.rfftfreq(len(x),1/SR);E=[(20,80),(80,200),(200,500),(500,1500),(1500,4000),(4000,12000)];t=sum(X[(fr>=a)&(fr<b)].sum() for a,b in E)
    seg=[20*np.log10(np.sqrt((x[i:i+10*SR]**2).mean())+1e-9) for i in range(0,len(x)-5*SR,10*SR)]
    print(os.path.basename(f).ljust(18),'bands dB',[round(10*np.log10(X[(fr>=a)&(fr<b)].sum()/t),1) for a,b in E],'10 s levels',[round(v) for v in seg],'crest',round(20*np.log10(np.abs(x).max()/np.sqrt((x**2).mean())),1))
