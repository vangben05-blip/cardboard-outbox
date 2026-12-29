"""Original music and effects made from scratch, mixed under the narration. Usage: audio.py public/voice.wav public/mix.wav"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile
SR, DUR = 48000, 60.0
N = int(SR*DUR); rng = np.random.default_rng(7)
mus, fx = np.zeros(N), np.zeros(N)
T = lambda d: np.arange(int(d*SR))/SR
def filt(x, f, kind): return sosfilt(butter(2, f, kind, fs=SR, output="sos"), x)
def add(b, t, x, g=1.0):
    i = int(t*SR); x = x[:max(0, N-i)]; b[i:i+len(x)] += x*g
hz = lambda m: 440*2**((m-69)/12)
def pluck(m, d=.35, br=6):
    t = T(d); return sum(np.sin(2*np.pi*hz(m)*k*t)*np.exp(-t*br*k**.7)/k**1.3 for k in range(1,7))*np.minimum(1,t*300)
def brass(m, d):
    t = T(d); f = hz(m)*(1+.005*np.sin(2*np.pi*5.5*t)*np.minimum(1,t*3)); p = 2*np.pi*np.cumsum(f)/SR
    x = sum(np.sin(p*k)/k**1.1 for k in range(1,9)); return filt(x,1500,"low")*np.minimum(1,t*25)*np.minimum(1,(d-t)*14)*.5
def bell(m, d=1.2):
    t = T(d); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q)*a for r,q,a in [(1,3,1),(2.76,5,.5),(5.4,8,.25)])
def noise(d): return rng.normal(size=int(d*SR))
def snare(d=.12): t=T(d); return filt(noise(d),1200,"high")*np.exp(-t*34)*.5+np.sin(2*np.pi*190*t)*np.exp(-t*40)*.5
def kick(d=.25): t=T(d); return np.sin(2*np.pi*(48*t+3.2*(1-np.exp(-t*30))))*np.exp(-t*13)
def whoosh(d=.75):
    t=T(d); n=noise(d); e=np.sin(np.pi*t/d)**2; lo=filt(n,(300,1200),"band"); hi=filt(n,(1200,5000),"band"); return (lo*(1-t/d)+hi*(t/d)*.7)*e
def thud(d=.35): t=T(d); return kick(d)+filt(noise(d),400,"low")*np.exp(-t*25)
def boing(d=.5): t=T(d); return np.sin(2*np.pi*np.cumsum(300+260*np.exp(-t*5)*np.sin(2*np.pi*9*t)+180*t)/SR)*np.exp(-t*6)
def piano(m, d=.5, v=1.):                       # slightly out-of-tune saloon upright
    t = T(d); x = 0
    for det in (.9985, 1.0022): x = x+sum(np.sin(2*np.pi*hz(m)*det*k*(1+.0004*k*k)*t+k)*np.exp(-t*(3.2+k*1.5))/k**1.15 for k in range(1,9))
    return (x*.5+filt(noise(d),(900,3500),"band")*np.exp(-t*90)*.12)*np.minimum(1,t*500)*np.minimum(1,(d-t)*30)*v
B = 60/196                                       # one beat (two sixteenth pairs)
CH = {"C":(48,[60,64,67]),"C7":(48,[60,64,70]),"F":(41,[60,65,69]),"Fm":(41,[60,65,68]),"G7":(43,[59,65,67]),"A7":(45,[61,64,67]),"D7":(50,[60,66,69]),"Am":(45,[60,64,69]),"E7":(40,[59,62,68]),"Dm":(50,[62,65,69])}
# own tune: ragged right hand over a striding left hand, 8 half-beats per bar
RAG = [("C",[76,79,None,76,79,None,84,None]),("C",[83,81,None,79,76,None,79,None]),("A7",[73,76,None,81,79,None,76,None]),("Dm",[77,76,None,74,69,None,74,None]),("D7",[78,81,None,78,74,None,78,None]),("G7",[79,77,None,74,71,None,74,None]),("C",[72,76,None,79,84,None,79,76]),("G7",[74,71,None,67,None,None,None,None]),
       ("F",[77,81,None,84,81,None,77,None]),("Fm",[80,84,None,80,77,None,None,None]),("C",[76,79,None,84,88,None,84,None]),("A7",[85,81,None,79,76,None,73,None]),("D7",[74,78,None,81,84,None,81,None]),("G7",[83,79,None,77,74,None,71,None]),("C",[72,None,76,None,79,None,84,None]),("G7",[79,77,76,74,71,None,None,None])]
def rag(a, b, k=0, g=1., tr=0, mel=True, sp=1.):
    bt = B*sp; n = 0; t = a
    while t < b-.05:
        c, m = RAG[(k+n//4)%16]; r, ch = CH[c]; q = n%4
        if q%2 == 0: lo = r+(0 if q == 0 else (-5 if r > 44 else 7)); add(mus,t,piano(lo+tr,.42),.24*g); add(mus,t,piano(lo-12+tr,.42),.16*g); add(mus,t,kick(),.10*g)
        else:
            for x in ch: add(mus,t,piano(x+tr,.2),.10*g)
            add(mus,t,snare(.05),.045*g)
        if mel:
            for h in (0,1):
                x = m[q*2+h]
                if x and t+h*bt/2 < b-.03: add(mus,t+h*bt/2,piano(x+tr,.42),.19*g); add(mus,t+h*bt/2,piano(x-12+tr,.3),.07*g)
        n += 1; t = a+n*bt
def sneak(a, b, k=0, g=1.):                    # tiptoe pizzicato
    n = 0; t = a
    while t < b-.05:
        add(mus,t,pluck([45,52,51,52,45,53,52,48][n%8]+k,.4,6),.30*g)
        if n%4 == 2: add(mus,t,bell([76,75,72,71][n//4%4]+k,1.1),.04*g)
        if n%2: add(mus,t,snare(.04),.05*g)
        n += 1; t = a+n*.27
def hit(t, ms, g=.16):
    for m in ms: add(mus,t,piano(m,1.2),g)
rag(0,3.95); rag(4.05,8.55,8); sneak(8.62,13.1,-2,.95); sneak(14.1,16.5,-5,.85); rag(16.64,18.3,0); sneak(18.35,19.3,3); rag(19.9,22.6,2); rag(22.72,24.5,8,.9); sneak(24.7,25.9,-7,.8)
rag(25.92,27.4,0,1.05); rag(27.55,29.6,12,1.1,3,True,.8); rag(29.66,35.0,0,1.05); rag(36.82,40.2,8,.95); rag(41.18,41.95,4,.8,0,False); rag(42.9,44.4,14,.95); sneak(44.58,47.25,-3); sneak(47.3,50.2,-5,.9)
rag(50.28,52.6,8,1.05); sneak(52.7,53.1,2,.7); rag(53.4,55.5,0,1.05,0,True,.92); rag(55.62,58.4,8,1.05)
for t,ms in [(13.18,(43,49,55,58)),(19.4,(42,48,54,57)),(24.62,(44,50,56,59)),(35.25,(43,49,55,61)),(36.3,(41,47,53,59)),(42.12,(36,43,48)),(49.4,(40,46,52,58)),(53.15,(72,76,79,84)),(52.2,(60,64,67,72)),(54.98,(60,65,69,77)),(58.55,(43,50,59,65))]: hit(t,ms)
for i,m in enumerate([48,60,64,67,72,76,84]): add(mus,59.15+i*.05,piano(m,.95),.16)
# whooshes on every dive, pull-out and cut
for s,g in [(1.1,.13),(2.02,.11),(2.5,.10),(4.0,.08),(4.8,.09),(5.65,.09),(6.6,.13),(8.62,.09),(9.7,.07),(11.8,.13),(13.16,.12),(14.05,.07),(15.45,.08),(16.7,.12),(18.35,.07),(19.4,.10),(19.95,.09),(21.8,.09),(23.7,.09),(24.05,.06),(25.3,.10),(25.95,.08),(27.55,.13),(28.8,.13),(29.75,.13),(31.55,.09),(32.4,.13),(33.62,.08),(35.0,.13),(36.1,.13),(36.85,.11),(38.7,.10),(40.05,.10),(41.2,.08),(42.2,.13),(42.9,.12),(44.6,.09),(46.5,.10),(47.85,.09),(48.45,.09),(49.35,.10),(50.3,.08),(51.25,.10),(51.95,.13),(52.64,.09),(53.95,.10),(54.7,.12),(55.65,.12),(56.5,.13),(58.42,.13),(59.15,.12)]: add(fx,s-.2,whoosh(.62),g*.8)
def clank(m=70): t=T(.3); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q) for r,q in [(1,14),(2.31,18),(3.87,25)])*.5
def paper(d=.14): t=T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
def clip(n):                                    # natural recordings-style clips made with ElevenLabs sound effects
    r = subprocess.run(["ffmpeg","-v","error","-i",os.path.join(os.path.dirname(os.path.abspath(__file__)),"sfx",n+".mp3"),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
CL = {n:clip(n) for n in ("crowd1","crowd2","small","dogs","car")}
def play(n, a, d, db, off=0., fi=.12, fo=.5):   # db = loudness of the loudest half second
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = np.arange(len(x))/SR; D = len(x)/SR
    pk = np.sqrt(np.convolve(x*x,np.ones(SR//2)/(SR//2),"same").max()); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
_e = np.sqrt(np.convolve(CL["dogs"]**2,np.ones(960)/960,"same")); _hi = _e>.12*_e.max(); ON = [i for i in np.flatnonzero(_hi[1:]&~_hi[:-1])]; ON = [o for k,o in enumerate(ON) if k==0 or o-ON[k-1]>SR*.3]
def steps(a, b, f, g=.13):
    t=a
    while t<b: add(fx,t,filt(thud(.09),700,"low"),g); add(fx,t,paper(.05),g*.25); t+=np.pi/f
def engine(a, d, db=-30, off=2.): play("car",a,d,db,off,.15,.3)
def horn(a, g=.13):
    for i,(o,d) in enumerate([(0,.13),(.18,.24)]): t=T(d); add(fx,a+o,filt(np.sign(np.sin(2*np.pi*311*t))+np.sign(np.sin(2*np.pi*392*t)),1500,"low")*np.minimum(1,t*60)*np.minimum(1,(d-t)*30)*.5,g)
def bark(a, db, k): play("dogs",a,.5,db,max(0,ON[k%len(ON)]/SR-.03),.01,.2)
def slide(a, d, f0, f1, g=.07): t=T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*t/d+14*np.sin(2*np.pi*6*t))/SR)*np.hanning(len(t))**.4,g)
play("crowd2",0,2.6,-27,.9,.05,.9); steps(0,1.0,10); add(fx,1.0,bell(91,.6),.08); engine(2.02,2.0); horn(3.35); steps(9.75,11.2,8); engine(9.7,1.0,-32,5); bark(6.0,-28,1)
for t in (10.62,10.85,11.05): add(fx,t,filt(noise(.12),(500,1700),"band")*np.exp(-T(.12)*22),.30)
slide(8.75,.65,320,980,.06); add(fx,9.42,bell(96,.6),.11); add(fx,11.35,clank(60),.12); add(fx,13.22,thud(),.35)
for i in range(9): add(fx,14.3+i*.25,paper(.09),.07)
steps(16.64,18.3,9)
for i in range(6): add(fx,18.45+i*.085,clank(86-i),.13); add(fx,18.45+i*.085,filt(thud(.05),900,"low"),.2)
slide(19.4,.42,700,240,.08); add(fx,19.25,paper(.3),.16); engine(19.95,.9,-28,7); horn(20.25,.10)
for i in range(3): add(fx,20.98+i*.3,paper(.09),.22); add(fx,21.03+i*.3,clank(92),.10)
add(fx,21.75,boing(.4),.10); steps(22.72,24.0,9); add(fx,24.12,filt(noise(.12),(900,4500),"band")*np.exp(-T(.12)*24),.42); add(fx,24.3,filt(noise(.1),(900,4500),"band")*np.exp(-T(.1)*28),.3); slide(24.8,.45,420,170,.08)
t=T(.6); add(fx,25.35,filt(noise(.6),(180,420),"band")*np.hanning(len(t))*(1+.7*np.sin(2*np.pi*24*t)),.5); steps(25.95,27.4,10); steps(27.5,29.5,13,.10)
for i,x in enumerate((27.6,28.05,28.4,28.95,29.35)): bark(x,-23 if i<3 else -28,i)
steps(29.7,31.4,9); play("crowd1",30.7,5.0,-22,.1,.5,1.6); add(fx,33.75,bell(98,.8),.10); add(fx,34.1,bell(103,.8),.07); add(fx,36.28,boing(.4),.11); steps(36.82,37.2,9); add(fx,37.25,filt(noise(.35),(500,1500),"band")*np.hanning(int(.35*SR)),.16)
engine(38.12,2.25,-29,9); horn(38.6,.10); add(fx,40.38,thud(.5),.55); add(fx,40.38,filt(noise(.35),(300,2600),"band")*np.exp(-T(.35)*12),.4); add(fx,40.42,filt(noise(.75),(3000,8000),"band")*np.hanning(int(.75*SR)),.10)
for i in range(3): add(fx,40.62+i*.17,clank(58-i*3),.13)
add(fx,42.15,thud(),.75); add(fx,42.15,clank(50),.16); add(fx,43.3,bell(91,.9),.10); slide(45.0,.9,500,380,.045); add(fx,46.2,thud(),.42); steps(46.4,46.95,12)
for t,m in ((47.34,88),(47.97,79),(48.62,64)): add(fx,t+.08,clank(m),.17); add(fx,t+.08,thud(.15),.25)
slide(49.45,.22,1500,2300,.05); slide(49.72,.18,1700,2400,.04); steps(50.3,51.7,9); play("crowd2",51.3,1.9,-24,.5,.3,.6); steps(53.95,54.6,12); play("small",54.7,1.2,-26,.4,.1,.4); engine(55.62,.86,-29,11); horn(56.05,.10); steps(56.5,57.9,11); play("crowd1",57.1,2.9,-25,.2,.4,.5); play("small",57.9,2.0,-29,.4,.2,.5); add(fx,57.95,bell(91,.8),.10)
for x in (58.6,58.8,58.99,59.18): add(fx,x,filt(thud(.11),800,"low"),.5)
horn(59.45,.09)
raw = subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
v = np.zeros(N); x = np.frombuffer(raw,np.float32)[:N]; v[:len(x)] = x
env = np.convolve(np.abs(v),np.ones(SR//8)/(SR//8),"same"); duck = 1-.5*np.clip(env/.05,0,1)
mix = v + mus*duck*.62 + fx*(1-.25*np.clip(env/.05,0,1))*.9
echo = np.zeros_like(mus); d=int(.021*SR); echo[d:] = mus[:-d]
L, Rr = mix+echo*.12, mix-echo*.12
out = np.stack([L,Rr],1); f = np.ones(N); f[-SR//2:] = np.linspace(1,0,SR//2); out *= f[:,None]
wavfile.write("/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True)
rms=lambda a,m:20*np.log10(np.sqrt(np.mean(a[m]**2))+1e-9); m=env>.03
print("voice dB",rms(v,m).round(1),"bed dB",rms(mix-v,m).round(1))
