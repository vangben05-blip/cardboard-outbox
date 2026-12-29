"""Original music and effects made from scratch, mixed under the narration. Usage: audio.py public/voice.wav public/mix.wav"""
import os, subprocess, sys
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, DUR = 48000, 69.2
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
B = 60/116
CH = {"G":(43,[59,62,67]),"D7":(50,[60,62,66]),"C":(48,[60,64,67]),"Em":(40,[59,64,67]),"A7":(45,[61,64,67]),"Cm":(48,[60,63,67]),"B7":(47,[59,63,69])}
# own tune: a cheerful company march, two beats per bar, four notes per bar
TUNE = [("G",[67,None,71,74]),("G",[79,None,74,None]),("C",[76,74,72,76]),("G",[74,None,None,71]),("D7",[72,None,69,72]),("G",[71,74,79,None]),("A7",[76,None,73,76]),("D7",[74,None,None,None]),
        ("Em",[79,None,76,79]),("B7",[78,None,75,None]),("C",[76,79,84,None]),("Cm",[79,None,75,None]),("G",[74,79,83,None]),("A7",[81,79,76,73]),("D7",[74,76,78,81]),("G",[79,None,67,None])]
def march(a, b, k=0, g=1., tr=0, mel=True, sp=1.):
    n = 0; t = a; bt = B*sp
    while t < b-.05:
        c, m = TUNE[(k+n//2)%16]; r, ch = CH[c]; lo = r if n%2 == 0 else (r-5 if r > 45 else r+7)
        add(mus,t,brass(lo+tr,.24),.17*g); add(mus,t,kick(),.16*g); add(mus,t+bt/2,snare(.08),.10*g)
        for q in (.75,.875): add(mus,t+bt*q,snare(.05),.05*g)
        if t+bt/2 < b-.03:
            for x in ch: add(mus,t+bt/2,piano(x+tr,.2),.09*g)
        if mel:
            for h in (0,1):
                x = m[(n%2)*2+h]
                if x and t+h*bt/2 < b-.03: add(mus,t+h*bt/2,brass(x+tr,bt*.55),.12*g); add(mus,t+h*bt/2,piano(x+tr,.4),.13*g)
        n += 1; t = a+n*bt
def tender(a, b, k=0, g=1., tr=0):                 # the same tune, slow, on piano and bells
    n = 0; t = a; bt = B*1.28
    while t < b-.05:
        c, m = TUNE[(k+n//2)%16]; r, ch = CH[c]
        for i,x in enumerate([r+12 if n%2 == 0 else ch[0]]+ch): add(mus,t+i*bt/4,piano(x+tr,.9),.10*g)
        for h in (0,1):
            x = m[(n%2)*2+h]
            if x and t+h*bt/2 < b-.03: add(mus,t+h*bt/2,piano(x+tr,1.1),.17*g); add(mus,t+h*bt/2,bell(x+12+tr,1.1),.045*g)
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
march(0,4.3); sneak(4.4,6.9,2); hit(7.03,(55,59,62,67,74)); march(7.1,9.6,8); sneak(9.7,13.0,0); tender(13.15,16.5,0); hit(17.5,(43,50,55,59)); march(17.6,20.9,0,1.05); sneak(21.1,23.9,-5); hit(24.0,(41,47,53,59)); hit(24.57,(56,59,62,65),.12); march(25.6,28.2,8,1.05)
march(28.35,31.4,0,1.); hit(31.55,(42,48,54,57)); sneak(32.7,34.5,0); hit(34.8,(55,59,62,67)); sneak(35.3,38.0,-2); march(38.1,43.9,0,1.05); hit(44.02,(31,38,43,46),.2)
for i in range(9): add(mus,44.4+i*.5,kick(.4),.22); add(mus,44.65+i*.5,snare(.07),.05)
for i,m in enumerate((55,58,62,61)): add(mus,44.4+i*1.0,brass(m-12,.95),.13); add(mus,44.4+i*1.0,brass(m-5,.95),.09)
hit(49.5,(55,59,62,67,71)); march(49.9,54.0,8,1.1); march(54.65,56.85,12,1.1); tender(56.95,61.7,8,.95); tender(62.4,66.1,0,1.); tender(66.15,68.0,4,1.15)
for i,m in enumerate([43,55,59,62,67,71,74,79]): add(mus,67.95+i*.07,piano(m,1.2),.15)
for m in (43,55,59,62): add(mus,67.95,brass(m,1.15),.09)
for s,g in [(0.9,.08),(1.9,.11),(4.35,.10),(5.35,.10),(6.98,.12),(7.45,.13),(8.7,.13),(9.65,.10),(10.4,.09),(11.6,.10),(13.1,.10),(13.8,.08),(15.1,.09),(15.9,.10),(17.0,.09),(18.0,.12),(18.55,.09),(19.45,.10),(20.2,.09),(21.8,.10),(23.0,.08),(24.1,.10),(24.55,.13),(25.7,.13),(27.05,.10),(28.3,.11),(29.2,.13),(30.5,.08),(31.2,.10),(32.7,.10),(34.35,.10),(35.28,.11),(36.0,.09),(37.2,.10),(37.7,.12),(38.95,.11),(39.6,.11),(42.6,.10),(43.3,.13),(43.98,.11),(45.0,.12),(45.85,.09),(47.5,.11),(48.75,.11),(49.9,.11),(51.7,.12),(52.5,.09),(53.05,.10),(54.6,.11),(55.3,.09),(56.9,.10),(57.8,.13),(59.85,.09),(61.4,.11),(62.35,.09),(63.1,.12),(64.1,.10),(65.6,.10),(66.1,.12),(68.4,.12)]: add(fx,s-.2,whoosh(.62),g*.8)
def clank(m=70): t=T(.3); return sum(np.sin(2*np.pi*hz(m)*r*t)*np.exp(-t*q) for r,q in [(1,14),(2.31,18),(3.87,25)])*.5
def paper(d=.14): t=T(d); return filt(noise(d),(1800,7000),"band")*np.sin(np.pi*t/d)**.6
def clip(n):                                    # natural recordings-style clips made with ElevenLabs sound effects
    r = subprocess.run(["ffmpeg","-v","error","-i",os.path.join(os.path.dirname(os.path.abspath(__file__)),"sfx",n+".mp3"),"-ac","1","-ar",str(SR),"-f","f32le","-"],capture_output=True,check=True).stdout
    return np.frombuffer(r,np.float32).astype(float)
CL = {n:clip(n) for n in ('bear', 'scream', 'ship', 'guns', 'small', 'crowd1')}
def play(n, a, d, db, off=0., fi=.12, fo=.5):   # db = loudness of the loudest half second
    x = CL[n][int(off*SR):int((off+d)*SR)].copy(); t = np.arange(len(x))/SR; D = len(x)/SR
    pk = np.sqrt(fftconvolve(x*x,np.ones(SR//2)/(SR//2),"full").max()); add(fx,a,x/pk*np.clip(t/fi,0,1)*np.sin(np.pi/2*np.clip((D-t)/fo,0,1))**2,10**(db/20))
def steps(a, b, f, g=.13):
    t=a
    while t<b: add(fx,t,filt(thud(.09),700,"low"),g); add(fx,t,paper(.05),g*.25); t+=np.pi/f
def slide(a, d, f0, f1, g=.07): t=T(d); add(fx,a,np.sin(2*np.pi*np.cumsum(f0+(f1-f0)*t/d+14*np.sin(2*np.pi*6*t))/SR)*np.hanning(len(t))**.4,g)
def crash(a, g=.4): add(fx,a,thud(.5),g*1.3); add(fx,a,filt(noise(.35),(300,2600),"band")*np.exp(-T(.35)*12),g)
def pop(a, m=84): add(fx,a,bell(m,.5),.09); add(fx,a,paper(.06),.15)
def grunt(a, d=.6, db=-23, off=1.72): play("bear",a,d,db,off,.05,.2)
for i in range(4): add(fx,4.86+i*.13,paper(.07),.18)
grunt(7.1,.7,-22); add(fx,7.06,boing(.3),.07); add(fx,8.2,bell(88,.7),.07); steps(9.7,10.4,8,.07)
for i in range(3): add(fx,11.4+i*.18,clank(80-i*3),.12)
add(fx,12.15,boing(.35),.07)
for i in range(4): add(fx,13.55+i*.35,filt(noise(.12),(400,1400),"band")*np.hanning(int(.12*SR)),.22)
pop(15.76,86); add(fx,15.86,bell(93,.9),.08)
for i,a in enumerate((16.75,17.15,17.5)): slide(a-.02,.2,300+i*160,650+i*220,.08); add(fx,a,thud(.3),.3+.15*i)
grunt(17.65,.8,-21,2.95); add(fx,18.7,filt(noise(.3),(200,900),"band")*np.hanning(int(.3*SR)),.2); add(fx,19.0,boing(.4),.10); slide(19.0,.35,400,1200,.06); add(fx,19.7,thud(.15),.3); add(fx,20.3,clank(92),.10)
for i in range(2): add(fx,20.72+i*.16,filt(noise(.1),(300,900),"band")*np.hanning(int(.1*SR)),.25)
for i in range(6): add(fx,21.45+i*.42,filt(thud(.09),700,"low"),.10); add(fx,21.45+i*.42,paper(.05),.03)
add(fx,24.0,thud(.35),.5); add(fx,24.02,boing(.4),.09); play("scream",24.55,1.35,-19,0,.02,.35); add(fx,24.62,thud(.25),.3); steps(25.5,26.1,12,.16); grunt(26.2,.6,-25)
add(fx,27.15,clank(92),.12); play("small",27.3,1.1,-26,.4,.15,.5)
play("ship",28.3,2.6,-22,.3,.1,.8); add(fx,31.55,boing(.3),.07); add(fx,31.6,thud(.2),.3); add(fx,33.0,thud(.25),.35); add(fx,33.55,bell(95,.5),.07); slide(34.6,.2,900,400,.05); add(fx,34.8,clank(64),.18); add(fx,34.98,thud(.3),.7); add(fx,34.68,paper(.2),.2)
add(fx,35.4,thud(.2),.3); add(fx,37.25,boing(.3),.07); add(fx,38.1,thud(.15),.3); add(fx,38.12,bell(91,.7),.09)
for a,m in ((40.4,84),(41.05,88),(42.05,91)): pop(a,m); add(fx,a+.08,thud(.15),.3)
steps(42.7,43.9,9,.18); play("ship",42.9,1.2,-28,.4,.1,.5)
play("guns",43.95,6.2,-20,.95,.03,2.0); play("guns",50.0,4.4,-31,6.0,.6,1.2)
steps(45.9,48.6,8,.09); grunt(48.85,.8,-20,2.95); add(fx,49.5,thud(.35),.6); steps(50.1,53.0,7,.17); add(fx,50.12,thud(.2),.35); add(fx,51.8,thud(.25),.5); add(fx,51.8,clank(58),.08)
add(fx,53.72,paper(.1),.1); crash(54.04,.5); add(fx,54.3,thud(.2),.2); pop(55.35,88); add(fx,55.4,bell(95,.9),.08); add(fx,56.0,clank(70),.12); add(fx,56.1,bell(91,1.),.09); play("crowd1",55.4,1.7,-24,.3,.2,.6)
play("small",60.0,1.3,-28,.4,.3,.5)
for a in (60.95,61.35): slide(a,.7,700,350,.035)
add(fx,61.72,paper(.08),.2); grunt(61.9,.5,-25); add(fx,64.65,paper(.08),.12); add(fx,65.0,bell(88,.9),.08); add(fx,66.9,thud(.3),.35); grunt(67.1,.7,-22,2.95); play("small",66.9,1.8,-26,.4,.3,.7)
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
