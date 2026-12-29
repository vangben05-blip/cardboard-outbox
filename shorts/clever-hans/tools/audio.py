"""Original music and effects made from scratch, mixed under the narration. Usage: audio.py public/voice.wav public/mix.wav"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 63.6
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
B = 60/138
CH = {"F":(41,[57,60,65]),"Bb":(46,[58,62,65]),"C7":(48,[58,64,67]),"D7":(50,[57,60,66]),"Gm":(43,[58,62,67]),"Bbm":(46,[58,61,65])}
# own tune: a proud little courtyard polka, two beats per bar, four notes per bar
TUNE = [("F",[72,None,69,72]),("F",[77,76,77,None]),("Bb",[74,None,70,74]),("Bb",[79,77,74,None]),("C7",[76,None,72,76]),("C7",[79,78,79,None]),("F",[81,79,77,76]),("F",[77,None,None,None]),
        ("F",[84,None,81,77]),("D7",[78,None,81,None]),("Gm",[79,82,81,79]),("Bbm",[77,73,77,None]),("F",[72,77,81,None]),("D7",[78,74,78,None]),("C7",[79,76,74,72]),("F",[77,None,65,None])]
def polka(a, b, k=0, g=1., tr=0, mel=True, sp=1.):
    n = 0; t = a; bt = B*sp
    while t < b-.05:
        c, m = TUNE[(k+n//2)%16]; r, ch = CH[c]; lo = r if n%2 == 0 else (r-5 if r > 43 else r+7)
        add(mus,t,piano(lo+tr,.4),.22*g); add(mus,t,brass(lo+tr,.18),.11*g); add(mus,t,kick(),.10*g)
        if t+bt/2 < b-.03:
            for x in ch: add(mus,t+bt/2,piano(x+tr,.18),.10*g)
            add(mus,t+bt/2,snare(.05),.05*g)
        if mel:
            for h in (0,1):
                x = m[(n%2)*2+h]
                if x and t+h*bt/2 < b-.03: add(mus,t+h*bt/2,piano(x+tr,.4),.19*g); add(mus,t+h*bt/2,bell(x+12+tr,.5),.035*g)
        n += 1; t = a+n*bt
def hit(t, ms, g=.16):
    for m in ms: add(mus,t,piano(m,1.2),g)
def sneak(a, b, k=0, g=1.):                    # tiptoe pizzicato
    n = 0; t = a
    while t < b-.05:
        add(mus,t,pluck([45,48,52,51,45,57,53,52][n%8]+k,.4,6),.30*g)
        if n%4 == 2: add(mus,t,bell([72,75,76,71][n//4%4]+k,1.1),.04*g)
        if n%2: add(mus,t,snare(.04),.05*g)
        n += 1; t = a+n*.27
polka(0,2.85); hit(2.95,(43,49,55,58)); sneak(3.7,4.75,0); polka(4.85,10.7,8); polka(12.5,14.9,0,1.,2); sneak(15.0,17.6,2); hit(18.5,(60,65,69,77)); sneak(18.95,23.4,-4); hit(23.95,(44,50,56,59),.13)
sneak(24.75,27.4,-2); hit(28.07,(41,47,53,59)); sneak(29.1,31.0,3); polka(31.15,34.3,0); hit(35.4,(36,43,48)); sneak(35.7,37.5,-5,.9); sneak(37.6,40.4,-3); hit(40.52,(72,76,79)); sneak(42.35,44.7,0); polka(44.8,46.0,8,.8,0,False); hit(47.8,(43,49,55,61)); polka(48.5,51.3,8,.95)
hit(51.5,(42,48,54,57)); polka(53.35,55.95,0,1.15,2); polka(56.05,58.7,8,.9,0,False); sneak(58.75,60.4,2); polka(60.5,62.9,12,1.05)
for i,m in enumerate([53,60,65,69,72,77,81,89]): add(mus,62.72+i*.045,piano(m,.85),.15)
for s,g in [(0.8,.13),(1.5,.11),(1.9,.09),(3.7,.10),(4.82,.12),(5.3,.13),(6.05,.10),(7.9,.10),(9.5,.08),(10.75,.10),(12.05,.11),(12.45,.09),(13.45,.10),(14.95,.08),(16.6,.10),(17.72,.10),(18.5,.12),(18.92,.09),(21.45,.10),(22.4,.09),(24.0,.12),(25.2,.12),(27.45,.09),(28.0,.12),(29.1,.10),(31.1,.09),(34.35,.09),(35.62,.12),(36.3,.10),(38.0,.13),(38.45,.10),(40.0,.10),(41.3,.09),(42.9,.10),(43.85,.09),(44.3,.10),(45.4,.09),(47.7,.10),(48.45,.09),(51.35,.11),(52.9,.09),(53.35,.12),(55.2,.13),(56.0,.09),(57.4,.10),(58.75,.10),(60.45,.10),(61.2,.12),(62.9,.13)]: add(fx,s-.2,whoosh(.62),g*.8)
def clank(m=70): t=T(.3); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q) for r,q in [(1,14),(2.31,18),(3.87,25)])*.5
def paper(d=.14): t=T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
def clip(n):                                    # natural recordings-style clips made with ElevenLabs sound effects
    r = subprocess.run(["ffmpeg","-v","error","-i",os.path.join(os.path.dirname(os.path.abspath(__file__)),"sfx",n+".mp3"),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
CL = {n:clip(n) for n in ('hoof', 'whinny', 'crowd1', 'crowd2', 'small')}
def play(n, a, d, db, off=0., fi=.12, fo=.5):   # db = loudness of the loudest half second
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = np.arange(len(x))/SR; D = len(x)/SR
    pk = np.sqrt(fftconvolve(x*x,np.ones(SR//2)/(SR//2),"full").max()); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
def steps(a, b, f, g=.13):
    t=a
    while t<b: add(fx,t,filt(thud(.09),700,"low"),g); add(fx,t,paper(.05),g*.25); t+=np.pi/f
def slide(a, d, f0, f1, g=.07): t=T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*t/d+14*np.sin(2*np.pi*6*t))/SR)*np.hanning(len(t))**.4,g)
def crash(a, g=.4): add(fx,a,thud(.5),g*1.3); add(fx,a,filt(noise(.35),(300,2600),"band")*np.exp(-T(.35)*12),g)
_e = np.sqrt(np.maximum(0,fftconvolve(CL["hoof"]**2,np.ones(480)/480,"same"))); _hi = _e>.25*_e.max(); ON = [i for i in np.flatnonzero(_hi[1:]&~_hi[:-1])]; ON = [o for k,o in enumerate(ON) if k==0 or o-ON[k-1]>SR*.2]; print("hoof hits",[round(o/SR,2) for o in ON])
def tap(a, db=-22, k=0): play("hoof",a-.02,.28,db-6,max(0,ON[k%len(ON)]/SR-.02),.008,.16)
def neigh(a, d=1.7, db=-23, off=.55): play("whinny",a,d,db,off,.05,.35)
def pop(a, m=84): add(fx,a,bell(m,.5),.09); add(fx,a,paper(.06),.15)
neigh(.62,.95,-25); add(fx,3.0,boing(.35),.09); pop(8.7,86); steps(1.5,2.3,9,.07)
for i,a in enumerate((11.0,11.27,11.54,11.81,12.08)): tap(a,-20,i); add(fx,a,clank(76+i*2),.07)
add(fx,12.15,bell(89,.8),.10); add(fx,12.24,bell(96,.8),.08); pop(12.5,81)
for i in range(4): add(fx,12.7+i*.2,clank(98-(i%2)*4),.08)
add(fx,13.5,paper(.2),.25); pop(13.55,84); add(fx,15.4,paper(.12),.2)
for i,a in enumerate((17.76,17.83,17.9,17.97,18.04,18.11,18.18,18.25,18.32,18.39,18.46)): tap(a,-23,i); add(fx,a,clank(74+i),.05)
add(fx,18.5,bell(91,1),.11); add(fx,18.58,bell(98,1),.09); steps(18.95,20.4,8,.16); add(fx,21.5,bell(95,.5),.07); add(fx,22.45,boing(.3),.07); slide(23.9,.5,520,300,.07); play("small",24.0,.8,-31,.4,.1,.3)
pop(26.4,93); add(fx,25.72,bell(100,.6),.07); slide(27.5,.35,500,900,.05); crash(28.07,.4); neigh(28.2,.85,-26,.7)
for i,a in enumerate((29.25,29.47,29.69,29.91,30.13,30.35,30.57,30.79,31.0)): tap(a,-21,i); add(fx,a,clank(70-i),.06)
add(fx,30.3,boing(.45),.10)
for i in range(13): add(fx,32.95+i*.05,clank(72+i*1.5),.05)
add(fx,33.62,bell(91,1),.12); add(fx,33.7,bell(96,1),.09); slide(34.98,.42,1100,300,.05); crash(35.42,.5); add(fx,35.75,thud(.2),.2)
for i in range(2): add(fx,36.6+i*.25,filt(noise(.2),(1800,5000),"band")*np.hanning(int(.2*SR)),.12)
slide(36.78,.55,700,300,.05); add(fx,37.37,thud(.2),.25); add(fx,37.6,boing(.3),.07)
for i,a in enumerate((38.75,39.1,39.45,39.8,40.15)): tap(a,-22,i)
for a in (40.5,41.45,41.95): slide(a,.14,500,1050,.07)
add(fx,42.35,bell(88,.6),.06); add(fx,43.95,boing(.3),.07); steps(44.8,45.3,8,.06); add(fx,46.1,thud(.15),.2)
for i in range(14): add(fx,46.4+i*.1,clank(66+(i%2)),.018+.003*i)
for a in (47.8,49.75,50.4,51.0): slide(a,.14,480,1100,.07)
add(fx,47.82,boing(.45),.11); add(fx,51.5,thud(.3),.35); slide(52.55,.4,420,190,.06)
for i,a in enumerate((53.7,54.0,54.3,54.6,54.9,55.2,55.5)): tap(a,-26,i)
play("crowd2",53.2,3.0,-21,.7,.25,.7); play("crowd1",54.0,2.2,-24,.3,.4,.7)
for i in range(6): add(fx,56.4+i*.2,filt(noise(.06),(2500,7000),"band")*np.exp(-T(.06)*40),.10)
add(fx,57.7,bell(93,.8),.08); add(fx,58.9,paper(.25),.2); add(fx,59.7,boing(.35),.07); add(fx,60.55,paper(.2),.2); add(fx,61.15,thud(.2),.3); add(fx,62.1,bell(98,.8),.10); neigh(62.45,1.1,-25,.6)
raw = subprocess.run(["ffmpeg","-v","error","-i",sys.argv[1],"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
v = np.zeros(N); x = np.frombuffer(raw,np.float32)[:N]; v[:len(x)] = x
env = fftconvolve(np.abs(v),np.ones(SR//8)/(SR//8),"same"); duck = 1-.5*np.clip(env/.05,0,1)
mix = v + mus*duck*.62 + fx*(1-.25*np.clip(env/.05,0,1))*.9
echo = np.zeros_like(mus); d=int(.021*SR); echo[d:] = mus[:-d]
L, Rr = mix+echo*.12, mix-echo*.12
out = np.stack([L,Rr],1); f = np.ones(N); f[-SR//2:] = np.linspace(1,0,SR//2); out *= f[:,None]
wavfile.write("/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],SR,out.astype(np.float32))
subprocess.run(["ffmpeg","-v","error","-y","-i","/tmp/pre.wav" if len(sys.argv)<4 else sys.argv[3],"-af","loudnorm=I=-14:TP=-1.5:LRA=9","-ar","48000",sys.argv[2]],check=True)
rms=lambda a,m:20*np.log10(np.sqrt(np.mean(a[m]**2))+1e-9); m=env>.03
print("voice dB",rms(v,m).round(1),"bed dB",rms(mix-v,m).round(1))
